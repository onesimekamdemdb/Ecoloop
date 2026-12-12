// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop Backend — Contrôleur Demandes de Recyclage (MySQL)
// ─────────────────────────────────────────────────────────────────────────────

const { v4: uuidv4 }   = require('uuid');
const { query, withTransaction } = require('../../config/database');
const { calculatePoints, calculateLevel, getLevelName, updateStreak } = require('../services/ecopoints');

// ── Helpers ───────────────────────────────────────────────────────────────────
const generateQR = () => `ECO-QR-${Date.now()}-${Math.floor(Math.random() * 9999)}`;

const formatDate = (date) => {
  const d = new Date(date);
  const today = new Date();
  const yesterday = new Date(today); yesterday.setDate(yesterday.getDate() - 1);
  if (d.toDateString() === today.toDateString())     return "Aujourd'hui";
  if (d.toDateString() === yesterday.toDateString()) return 'Hier';
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
};

const formatTime = (date) =>
  new Date(date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', 'h');

const formatRequest = (r) => ({
  id:              r.id,
  userId:          r.user_id,
  agentId:         r.agent_id,
  wasteType:       r.waste_type,
  quality:         r.quality,
  status:          r.status,
  mode:            r.mode,
  estimatedKg:     parseFloat(r.estimated_kg) || 0,
  weightKg:        parseFloat(r.weight_kg)    || 0,
  points:          r.points,
  imageUrl:        r.image_url,
  imageEmoji:      r.image_emoji || '♻️',
  location:        r.location,
  qrCode:          r.qr_code,
  pickupDate:      r.pickup_date,
  pickupTime:      r.pickup_time,
  date:            formatDate(r.created_at),
  time:            formatTime(r.created_at),
  createdAt:       r.created_at,
  updatedAt:       r.updated_at,
  validatedAt:     r.validated_at,
});

// ── Controllers ───────────────────────────────────────────────────────────────

/** GET /requests */
const getRequests = async (req, res) => {
  try {
    const { status, limit = 20, offset = 0 } = req.query;

    let sql    = 'SELECT * FROM requests WHERE user_id = ?';
    let params = [req.userId];

    if (status) { sql += ' AND status = ?'; params.push(status); }

    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const rows = await query(sql, params);

    let countSql    = 'SELECT COUNT(*) AS total FROM requests WHERE user_id = ?';
    let countParams = [req.userId];
    if (status) { countSql += ' AND status = ?'; countParams.push(status); }
    const countRows = await query(countSql, countParams);

    return res.json({ success: true, requests: rows.map(formatRequest), total: countRows[0].total });
  } catch (err) {
    console.error('getRequests:', err);
    return res.status(500).json({ success: false, error: 'Erreur lors de la récupération des demandes.' });
  }
};

/** POST /requests */
const createRequest = async (req, res) => {
  try {
    const {
      imageUri, wasteType, quality = 'moyen', mode,
      estimatedKg = 1.0, location, pickupDate, pickupTime,
      collectionPointId, imageEmoji,
    } = req.body;

    const validTypes = ['plastique','metal','verre','autre'];
    const validModes = ['depot','collecte'];
    if (!validTypes.includes(wasteType)) return res.status(400).json({ success: false, error: 'Type de déchet invalide.' });
    if (!validModes.includes(mode))      return res.status(400).json({ success: false, error: 'Mode invalide.' });

    // Anti-fraude : max 10 demandes/jour
    const todayCount = await query(
      'SELECT COUNT(*) AS cnt FROM requests WHERE user_id = ? AND DATE(created_at) = CURDATE()',
      [req.userId]
    );
    if (todayCount[0].cnt >= 10) {
      return res.status(429).json({ success: false, error: 'Limite de 10 demandes par jour atteinte.', code: 'DAILY_LIMIT_REACHED' });
    }

    const emojiMap  = { plastique: '🧴', metal: '🥫', verre: '🍶', autre: '♻️' };
    const emoji     = imageEmoji || emojiMap[wasteType] || '♻️';
    const qrCode    = generateQR();
    const newId     = uuidv4();

    let locationLabel = location || '';
    if (collectionPointId) {
      const cpRows = await query('SELECT name FROM collection_points WHERE id = ?', [collectionPointId]);
      if (cpRows.length) locationLabel = cpRows[0].name;
    } else if (mode === 'collecte') {
      locationLabel = location || 'Domicile';
    }

    await query(`
      INSERT INTO requests
        (id, user_id, waste_type, quality, status, mode, estimated_kg, image_url, image_emoji,
         qr_code, location, pickup_date, pickup_time, collection_point_id)
      VALUES (?, ?, ?, ?, 'en_attente', ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [newId, req.userId, wasteType, quality, mode, parseFloat(estimatedKg), imageUri || null, emoji, qrCode, locationLabel, pickupDate || null, pickupTime || null, collectionPointId || null]);

    await query(`
      INSERT INTO notifications (id, user_id, title, body, type, icon, color, data_json)
      VALUES (?, ?, 'Demande soumise ✅', ?, 'request', 'recycle', '#1B6B3A', ?)
    `, [uuidv4(), req.userId, `Votre recyclage ${wasteType} est en attente de traitement.`, JSON.stringify({ requestId: newId })]);

    const rows = await query('SELECT * FROM requests WHERE id = ?', [newId]);
    return res.status(201).json({ success: true, request: formatRequest(rows[0]), qrCode, message: 'Demande créée avec succès !' });
  } catch (err) {
    console.error('createRequest:', err);
    return res.status(500).json({ success: false, error: 'Erreur lors de la création de la demande.' });
  }
};

/** GET /requests/:id */
const getRequest = async (req, res) => {
  try {
    const rows = await query('SELECT * FROM requests WHERE id = ? AND user_id = ?', [req.params.id, req.userId]);
    if (!rows.length) return res.status(404).json({ success: false, error: 'Demande introuvable.' });
    return res.json({ success: true, request: formatRequest(rows[0]) });
  } catch (err) {
    console.error('getRequest:', err);
    return res.status(500).json({ success: false, error: 'Erreur serveur.' });
  }
};

/** PATCH /requests/:id/validate — Agent */
const validateRequest = async (req, res) => {
  try {
    const { quality, weightKg = 0 } = req.body;
    const agentId = req.role === 'agent' ? req.userId : (req.body.agentId || null);

    const reqRows = await query('SELECT * FROM requests WHERE id = ?', [req.params.id]);
    if (!reqRows.length) return res.status(404).json({ success: false, error: 'Demande introuvable.' });

    const request = reqRows[0];
    if (!['en_attente','en_cours'].includes(request.status)) {
      return res.status(400).json({ success: false, error: `Impossible de valider une demande "${request.status}".` });
    }

    const userRows = await query('SELECT * FROM users WHERE id = ?', [request.user_id]);
    const user     = userRows[0];
    const finalQuality = quality || request.quality;

    const points   = calculatePoints({
      mode: request.mode, quality: finalQuality,
      weightKg: parseFloat(weightKg),
      actionsLast30Days: user.monthly_recyclings,
      streak: user.streak,
    });
    const co2Saved     = parseFloat(weightKg) * 0.5;
    const newStreak    = updateStreak(user.last_recycling_date, user.streak);
    const newTotal     = user.total_points + points;
    const newLevel     = calculateLevel(newTotal);
    const newLevelName = getLevelName(newLevel);

    await withTransaction(async (conn) => {
      await conn.execute(
        "UPDATE requests SET status = 'validee', quality = ?, weight_kg = ?, points = ?, agent_id = ?, validated_at = NOW() WHERE id = ?",
        [finalQuality, weightKg, points, agentId || null, request.id]
      );

      await conn.execute(`
        UPDATE users SET
          total_points = total_points + ?, total_recyclings = total_recyclings + 1,
          monthly_recyclings = monthly_recyclings + 1, total_kg = total_kg + ?,
          co2_saved = co2_saved + ?, streak = ?, last_recycling_date = CURDATE(),
          level = ?, level_name = ?
        WHERE id = ?
      `, [points, weightKg, co2Saved, newStreak, newLevel, newLevelName, request.user_id]);

      await conn.execute(`
        INSERT INTO transactions (id, user_id, type, points, balance_after, description, ref_id)
        VALUES (?, ?, 'earn', ?, ?, ?, ?)
      `, [uuidv4(), request.user_id, points, newTotal, `Recyclage ${request.waste_type} validé (${finalQuality})`, request.id]);

      await conn.execute(`
        INSERT INTO notifications (id, user_id, title, body, type, icon, color, data_json)
        VALUES (?, ?, ?, 'Votre recyclage a été validé. Continuez comme ça !', 'points', 'star', '#1B6B3A', ?)
      `, [uuidv4(), request.user_id, `${points} EcoPoints crédités ! 🎉`, JSON.stringify({ points, requestId: request.id })]);

      if (newLevel > user.level) {
        await conn.execute(`
          INSERT INTO notifications (id, user_id, title, body, type, icon, color)
          VALUES (?, ?, ?, ?, 'system', 'trophy', '#F0A500')
        `, [uuidv4(), request.user_id, `Niveau ${newLevel} atteint ! 🏆`, `Félicitations, vous êtes maintenant "${newLevelName}" !`]);
      }
    });

    return res.json({ success: true, message: `Demande validée — ${points} EcoPoints crédités.`, points });
  } catch (err) {
    console.error('validateRequest:', err);
    return res.status(500).json({ success: false, error: 'Erreur lors de la validation.' });
  }
};

/** PATCH /requests/:id/reject — Agent */
const rejectRequest = async (req, res) => {
  try {
    const { reason } = req.body;
    const rows = await query('SELECT * FROM requests WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, error: 'Demande introuvable.' });

    await query("UPDATE requests SET status = 'rejetee', rejection_reason = ? WHERE id = ?", [reason || 'Déchet non conforme', req.params.id]);

    await query(`
      INSERT INTO notifications (id, user_id, title, body, type, icon, color)
      VALUES (?, ?, 'Demande rejetée', ?, 'request', 'close', '#C0392B')
    `, [uuidv4(), rows[0].user_id, `Rejetée : ${reason || 'Déchet non conforme'}.`]);

    return res.json({ success: true, message: 'Demande rejetée.' });
  } catch (err) {
    console.error('rejectRequest:', err);
    return res.status(500).json({ success: false, error: 'Erreur lors du rejet.' });
  }
};

module.exports = { getRequests, createRequest, getRequest, validateRequest, rejectRequest };
