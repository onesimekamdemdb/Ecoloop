// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop Backend — Récompenses, Notifications, Carte (MySQL)
// ─────────────────────────────────────────────────────────────────────────────

const { v4: uuidv4 } = require('uuid');
const { query, withTransaction } = require('../../config/database');

// Numéros camerounais : +237 suivi de 9 chiffres, ou 9 chiffres locaux commençant par 6
const isValidCameroonPhone = (phone) => /^(\+237)?6\d{8}$/.test(String(phone || '').replace(/\s/g, ''));

// ═══════════════════════════════════════════════════════════════════════════════
// RÉCOMPENSES
// ═══════════════════════════════════════════════════════════════════════════════

/** GET /rewards */
const getRewards = async (req, res) => {
  try {
    const { category } = req.query;
    let sql = 'SELECT * FROM rewards WHERE is_active = 1';
    const params = [];
    if (category) { sql += ' AND category = ?'; params.push(category); }
    sql += ' ORDER BY points_cost ASC';

    const rows = await query(sql, params);
    const rewards = rows.map(r => ({
      id:          r.id,
      name:        r.name,
      description: r.description,
      category:    r.category,
      pointsCost:  r.points_cost,
      minLevel:    r.min_level,
      stock:       r.stock,
      emoji:       r.emoji,
      bgColor:     r.bg_color,
    }));
    return res.json({ success: true, rewards });
  } catch (err) {
    console.error('getRewards:', err);
    return res.status(500).json({ success: false, error: 'Erreur lors de la récupération des récompenses.' });
  }
};

/** POST /rewards/redeem */
const redeemReward = async (req, res) => {
  try {
    const { rewardId, phoneNumber, storeId } = req.body;
    if (!rewardId) return res.status(400).json({ success: false, error: 'ID de récompense requis.' });

    const rewardRows = await query('SELECT * FROM rewards WHERE id = ? AND is_active = 1', [rewardId]);
    if (!rewardRows.length) return res.status(404).json({ success: false, error: 'Récompense introuvable.' });
    const reward = rewardRows[0];

    // Validation spécifique selon la catégorie de récompense
    let finalPhone = null;
    let finalStoreId = null;
    let storeName = null;

    if (reward.category === 'Services') {
      if (!phoneNumber || !isValidCameroonPhone(phoneNumber)) {
        return res.status(400).json({ success: false, error: 'Numéro de téléphone invalide. Format attendu : 6XXXXXXXX ou +2376XXXXXXXX.' });
      }
      finalPhone = String(phoneNumber).replace(/\s/g, '');
    }

    if (reward.category === "Bons d'achat") {
      if (!storeId) {
        return res.status(400).json({ success: false, error: 'Veuillez sélectionner un supermarché partenaire.' });
      }
      const storeRows = await query('SELECT * FROM partner_stores WHERE id = ? AND is_active = 1', [storeId]);
      if (!storeRows.length) return res.status(404).json({ success: false, error: 'Supermarché introuvable ou indisponible.' });
      finalStoreId = storeRows[0].id;
      storeName = storeRows[0].name;
    }

    const userRows = await query('SELECT * FROM users WHERE id = ?', [req.userId]);
    const user = userRows[0];

    if (user.total_points < reward.points_cost) {
      return res.status(400).json({ success: false, error: `Points insuffisants. Vous avez ${user.total_points} pts, il en faut ${reward.points_cost}.` });
    }
    if (user.level < reward.min_level) {
      return res.status(400).json({ success: false, error: `Niveau insuffisant. Niveau ${reward.min_level} requis.` });
    }
    if (reward.stock === 0) {
      return res.status(400).json({ success: false, error: 'Cette récompense est épuisée.' });
    }

    // Anti-abus : délai 48h pour les échanges >= 1000 pts
    if (reward.points_cost >= 1000) {
      const recent = await query(`
        SELECT r.id FROM redemptions r
        JOIN rewards rw ON rw.id = r.reward_id
        WHERE r.user_id = ? AND r.created_at > DATE_SUB(NOW(), INTERVAL 48 HOUR) AND rw.points_cost >= 1000
      `, [req.userId]);
      if (recent.length) {
        return res.status(429).json({ success: false, error: 'Délai de 48h requis entre deux échanges de grande valeur.' });
      }
    }

    // Message et notification adaptés au type de récompense
    let notifBody, redemptionId;
    if (reward.category === 'Services') {
      notifBody = `Votre recharge sera envoyée par SMS au ${finalPhone} dans environ 2 minutes.`;
    } else if (reward.category === "Bons d'achat") {
      notifBody = `Votre bon d'achat est valable chez ${storeName}. Présentez ce code en caisse, traité sous 48h.`;
    } else {
      notifBody = 'Votre récompense sera traitée sous 48h.';
    }

    await withTransaction(async (conn) => {
      await conn.execute('UPDATE users SET total_points = total_points - ? WHERE id = ?', [reward.points_cost, req.userId]);
      if (reward.stock > 0) {
        await conn.execute('UPDATE rewards SET stock = stock - 1 WHERE id = ?', [reward.id]);
      }
      redemptionId = uuidv4();
      await conn.execute(
        'INSERT INTO redemptions (id, user_id, reward_id, points_spent, phone_number, partner_store_id) VALUES (?, ?, ?, ?, ?, ?)',
        [redemptionId, req.userId, reward.id, reward.points_cost, finalPhone, finalStoreId]
      );
      const newBalance = user.total_points - reward.points_cost;
      await conn.execute(
        'INSERT INTO transactions (id, user_id, type, points, balance_after, description, ref_id) VALUES (?, ?, "redeem", ?, ?, ?, ?)',
        [uuidv4(), req.userId, -reward.points_cost, newBalance, `Échange : ${reward.name}`, reward.id]
      );
      await conn.execute(
        'INSERT INTO notifications (id, user_id, title, body, type, icon, color) VALUES (?, ?, ?, ?, "reward", "gift", "#F0A500")',
        [uuidv4(), req.userId, `${reward.emoji} ${reward.name} obtenu !`, notifBody]
      );
    });

    return res.json({
      success: true,
      message: `${reward.name} obtenu avec succès !`,
      pointsSpent: reward.points_cost,
      info: notifBody,
    });
  } catch (err) {
    console.error('redeemReward:', err);
    return res.status(500).json({ success: false, error: 'Erreur lors de l\'échange.' });
  }
};


/** GET /partner-stores */
const getPartnerStores = async (req, res) => {
  try {
    const { city } = req.query;
    let sql = 'SELECT * FROM partner_stores WHERE is_active = 1';
    const params = [];
    if (city) { sql += ' AND city = ?'; params.push(city); }
    sql += ' ORDER BY city ASC, name ASC';

    const rows = await query(sql, params);
    const stores = rows.map(s => ({
      id:      s.id,
      name:    s.name,
      city:    s.city,
      address: s.address,
      logo:    s.logo_emoji,
    }));
    return res.json({ success: true, stores });
  } catch (err) {
    console.error('getPartnerStores:', err);
    return res.status(500).json({ success: false, error: 'Erreur lors de la récupération des supermarchés partenaires.' });
  }
};


// ═══════════════════════════════════════════════════════════════════════════════
// NOTIFICATIONS
// ═══════════════════════════════════════════════════════════════════════════════

const formatNotifTime = (date) => {
  const diffMs    = Date.now() - new Date(date).getTime();
  const diffMins  = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays  = Math.floor(diffMs / 86400000);
  if (diffMins < 1)   return "À l'instant";
  if (diffMins < 60)  return `il y a ${diffMins}min`;
  if (diffHours < 24) return `il y a ${diffHours}h`;
  if (diffDays === 1) return 'Hier';
  return new Date(date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
};

/** GET /notifications */
const getNotifications = async (req, res) => {
  try {
    const { limit = 30, offset = 0 } = req.query;
    const rows = await query(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [req.userId, parseInt(limit), parseInt(offset)]
    );
    const countRows = await query(
      'SELECT COUNT(*) AS cnt FROM notifications WHERE user_id = ? AND is_read = 0',
      [req.userId]
    );
    const notifications = rows.map(n => ({
      id:        n.id,
      title:     n.title,
      body:      n.body,
      type:      n.type,
      icon:      n.icon,
      color:     n.color,
      isRead:    !!n.is_read,
      data:      n.data_json ? (typeof n.data_json === 'string' ? JSON.parse(n.data_json) : n.data_json) : null,
      createdAt: n.created_at,
      time:      formatNotifTime(n.created_at),
    }));
    return res.json({ success: true, notifications, unreadCount: countRows[0].cnt });
  } catch (err) {
    console.error('getNotifications:', err);
    return res.status(500).json({ success: false, error: 'Erreur serveur.' });
  }
};

/** PATCH /notifications/:id/read */
const markRead = async (req, res) => {
  try {
    await query('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [req.params.id, req.userId]);
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Erreur serveur.' });
  }
};

/** PATCH /notifications/read-all */
const markAllRead = async (req, res) => {
  try {
    await query('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0', [req.userId]);
    return res.json({ success: true, message: 'Toutes les notifications ont été lues.' });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Erreur serveur.' });
  }
};


// ═══════════════════════════════════════════════════════════════════════════════
// CARTE — POINTS DE COLLECTE
// ═══════════════════════════════════════════════════════════════════════════════

/** GET /map/points?lat=&lng=&radius=&type= */
const getCollectionPoints = async (req, res) => {
  try {
    const { lat, lng, radius = 5000, type } = req.query;

    let sql    = 'SELECT * FROM collection_points WHERE is_active = 1';
    const params = [];

    if (type) {
      // Recherche dans le champ JSON types_accepted
      sql += ' AND JSON_CONTAINS(types_accepted, ?)';
      params.push(JSON.stringify(type));
    }

    // Tri par distance si coordonnées fournies (formule Haversine en SQL)
    if (lat && lng) {
      const latF = parseFloat(lat);
      const lngF = parseFloat(lng);
      const rad  = parseFloat(radius);
      sql += ` AND (
        6371000 * ACOS(
          COS(RADIANS(?)) * COS(RADIANS(latitude)) *
          COS(RADIANS(longitude) - RADIANS(?)) +
          SIN(RADIANS(?)) * SIN(RADIANS(latitude))
        )
      ) <= ?`;
      params.push(latF, lngF, latF, rad);
      sql += ` ORDER BY (
        6371000 * ACOS(
          COS(RADIANS(${latF})) * COS(RADIANS(latitude)) *
          COS(RADIANS(longitude) - RADIANS(${lngF})) +
          SIN(RADIANS(${latF})) * SIN(RADIANS(latitude))
        )
      ) ASC`;
    } else {
      sql += ' ORDER BY rating DESC';
    }
    sql += ' LIMIT 20';

    const rows = await query(sql, params);

    const points = rows.map(p => ({
      id:            p.id,
      name:          p.name,
      address:       p.address,
      city:          p.city,
      latitude:      parseFloat(p.latitude),
      longitude:     parseFloat(p.longitude),
      typesAccepted: p.types_accepted
        ? (typeof p.types_accepted === 'string' ? JSON.parse(p.types_accepted) : p.types_accepted)
        : [],
      hours:         p.hours,
      capacity:      p.capacity,
      rating:        parseFloat(p.rating),
    }));

    return res.json({ success: true, points });
  } catch (err) {
    console.error('getCollectionPoints:', err);
    return res.status(500).json({ success: false, error: 'Erreur lors de la récupération des points de collecte.' });
  }
};

// (exports moved to end of file)

// ═══════════════════════════════════════════════════════════════════════════════
// RETRAIT MOBILE MONEY (Cashout)
// ═══════════════════════════════════════════════════════════════════════════════

const CASH_RATE  = 0.7;   // 1 EcoPoint = 0.70 FCFA en retrait (vs 1 FCFA en bon d'achat)
const MIN_POINTS = 100;   // Minimum 100 pts pour un retrait

/** POST /rewards/cashout */
const cashout = async (req, res) => {
  try {
    const { points, phoneNumber, accountName, operator } = req.body;

    // ── Validation des champs ───────────────────────────────────────────────
    if (!points || isNaN(points) || parseInt(points) < MIN_POINTS) {
      return res.status(400).json({ success: false, error: `Minimum ${MIN_POINTS} EcoPoints requis pour un retrait.` });
    }
    if (!phoneNumber || !isValidCameroonPhone(phoneNumber)) {
      return res.status(400).json({ success: false, error: 'Numéro de téléphone invalide. Format attendu : 6XXXXXXXX.' });
    }
    if (!accountName || !String(accountName).trim()) {
      return res.status(400).json({ success: false, error: 'Le nom du compte Mobile Money est requis.' });
    }
    if (!['orange', 'mtn'].includes(operator)) {
      return res.status(400).json({ success: false, error: "Opérateur invalide. Choisissez 'orange' ou 'mtn'." });
    }

    const pointsInt  = parseInt(points, 10);
    const fcfaAmount = Math.floor(pointsInt * CASH_RATE);
    const cleanPhone = String(phoneNumber).replace(/\s/g, '');

    // ── Vérification du solde utilisateur ──────────────────────────────────
    const userRows = await query('SELECT * FROM users WHERE id = ?', [req.userId]);
    if (!userRows.length) return res.status(404).json({ success: false, error: 'Utilisateur introuvable.' });
    const user = userRows[0];

    if (user.total_points < pointsInt) {
      return res.status(400).json({
        success: false,
        error: `Points insuffisants. Vous avez ${user.total_points} pts, vous essayez d'en convertir ${pointsInt}.`,
      });
    }

    // ── Anti-abus : max 1 retrait toutes les 24h ───────────────────────────
    const recentCashout = await query(
      `SELECT id FROM cashout_requests
       WHERE user_id = ? AND created_at > DATE_SUB(NOW(), INTERVAL 24 HOUR) AND status != 'rejected'`,
      [req.userId]
    );
    if (recentCashout.length) {
      return res.status(429).json({ success: false, error: 'Un seul retrait est autorisé toutes les 24 heures.' });
    }

    // ── Transaction : débit points + création demande cashout ──────────────
    let cashoutId;
    await withTransaction(async (conn) => {
      // Débit des points
      await conn.execute(
        'UPDATE users SET total_points = total_points - ? WHERE id = ?',
        [pointsInt, req.userId]
      );

      // Enregistrement de la demande de retrait
      cashoutId = uuidv4();
      await conn.execute(
        `INSERT INTO cashout_requests
           (id, user_id, points_spent, fcfa_amount, phone_number, account_name, operator, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
        [cashoutId, req.userId, pointsInt, fcfaAmount, cleanPhone, String(accountName).trim(), operator]
      );

      // Enregistrement dans les transactions
      const newBalance = user.total_points - pointsInt;
      await conn.execute(
        `INSERT INTO transactions (id, user_id, type, points, balance_after, description, ref_id)
         VALUES (?, ?, 'cashout', ?, ?, ?, ?)`,
        [uuidv4(), req.userId, -pointsInt, newBalance, `Retrait ${operator === 'orange' ? 'Orange Money' : 'MTN MoMo'} : ${fcfaAmount} FCFA`, cashoutId]
      );

      // Notification
      const operatorLabel = operator === 'orange' ? 'Orange Money' : 'MTN MoMo';
      await conn.execute(
        `INSERT INTO notifications (id, user_id, title, body, type, icon, color)
         VALUES (?, ?, ?, ?, 'reward', 'cash', '#F0A500')`,
        [
          uuidv4(), req.userId,
          `💸 Retrait de ${fcfaAmount.toLocaleString('fr-FR')} FCFA en cours`,
          `Votre retrait vers ${operatorLabel} (${cleanPhone}) est en cours de traitement. Vous recevrez votre argent sous 5 à 30 minutes.`,
        ]
      );
    });

    return res.json({
      success:   true,
      message:   `Retrait de ${fcfaAmount} FCFA en cours de traitement.`,
      reference: cashoutId,
      info:      `Votre argent sera envoyé sur votre ${operator === 'orange' ? 'Orange Money' : 'MTN MoMo'} (${cleanPhone}) sous 5 à 30 minutes.`,
    });

  } catch (err) {
    console.error('cashout:', err);
    return res.status(500).json({ success: false, error: 'Erreur lors du traitement du retrait.' });
  }
};

module.exports = {
  getRewards, redeemReward, getPartnerStores,
  getNotifications, markRead, markAllRead,
  getCollectionPoints, cashout,
};
