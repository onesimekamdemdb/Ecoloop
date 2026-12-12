// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop Backend — Contrôleur Agent
// Routes : /auth/agent/login, /auth/agent/me, /agent/queue, /agent/history, /agent/stats
// ─────────────────────────────────────────────────────────────────────────────

const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const { query } = require('../../config/database');
const { generateAccessToken, generateRefreshToken } = require('../middleware/auth');

// ── Format Agent pour les réponses JSON ────────────────────────────────────────
const formatAgent = (a) => ({
  id: a.id,
  name: a.name,
  phone: a.phone,
  badge: a.badge || `AGT-${String(a.id).substring(0, 6).toUpperCase()}`,
  zone: a.zone || 'Non définie',
  rating: parseFloat(a.rating) || 5.0,
  todayDone: a.today_done || 0,
  todayTotal: a.today_total || 0,
  totalValidated: a.total_validated || 0,
  isAvailable: a.is_active === 1 || a.is_active === true,
});

// ── Format Request pour l'agent (avec infos utilisateur) ──────────────────────
const formatRequestForAgent = (r) => ({
  id:          r.id,
  userId:      r.user_id,
  userName:    r.first_name ? `${r.first_name} ${r.last_name}` : r.user_id,
  userPhone:   r.user_phone || '',
  agentId:     r.agent_id,
  wasteType:   r.waste_type,
  quality:     r.quality,
  status:      r.status,
  mode:        r.mode,
  estimatedKg: parseFloat(r.estimated_kg) || 0,
  weightKg:    parseFloat(r.weight_kg) || 0,
  points:      r.points || 0,
  imageUrl:    r.image_url,
  imageEmoji:  r.image_emoji || '♻️',
  location:    r.location || '',
  qrCode:      r.qr_code,
  pickupDate:  r.pickup_date,
  pickupTime:  r.pickup_time,
  date:        formatDate(r.created_at),
  time:        formatTime(r.created_at),
  createdAt:   r.created_at,
  validatedAt: r.validated_at,
});

const formatDate = (date) => {
  const d = new Date(date);
  const today = new Date();
  const yesterday = new Date(today); yesterday.setDate(yesterday.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Aujourd'hui";
  if (d.toDateString() === yesterday.toDateString()) return 'Hier';
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
};

const formatTime = (date) =>
  new Date(date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', 'h');

// ── POST /auth/agent/login ────────────────────────────────────────────────────
// ── POST /auth/agent/login ────────────────────────────────────────────────────
const loginAgent = async (req, res) => {
  try {
    const { phone, pin } = req.body;

    // Vérification des données reçues
    if (!phone || !pin) {
      return res.status(400).json({
        success: false,
        error: 'Téléphone et PIN requis.',
      });
    }

    // Recherche de l'agent
    const rows = await query(
      `SELECT id, name, phone, zone, rating, current_load,
              is_active, pin_hash
       FROM agents
       WHERE phone = ?`,
      [phone]
    );

    if (!rows.length) {
      return res.status(401).json({
        success: false,
        error: 'Compte agent introuvable.',
      });
    }

    const agent = rows[0];

    // Vérification du statut du compte
    if (!agent.is_active) {
      return res.status(403).json({
        success: false,
        error: 'Compte agent désactivé.',
      });
    }

    // Vérification de la présence du PIN hashé
    if (!agent.pin_hash) {
      console.error(
        `PIN hash absent pour l'agent ${agent.id}`
      );

      return res.status(500).json({
        success: false,
        error: 'PIN non configuré pour ce compte.',
      });
    }

    // Vérification du PIN
    const valid = await bcrypt.compare(
      String(pin),
      agent.pin_hash
    );

    if (!valid) {
      return res.status(401).json({
        success: false,
        error: 'PIN incorrect.',
      });
    }

    // Statistiques du jour
    const todayStats = await query(
      `SELECT COUNT(*) AS done
       FROM requests
       WHERE agent_id = ?
         AND DATE(validated_at) = CURDATE()
         AND status = 'validee'`,
      [agent.id]
    );

    agent.today_done = todayStats[0]?.done || 0;
    agent.today_total = 10;

    // Total des demandes traitées
    const totalStats = await query(
      `SELECT COUNT(*) AS total
       FROM requests
       WHERE agent_id = ?
         AND status IN ('validee', 'rejetee')`,
      [agent.id]
    );

    agent.total_validated = totalStats[0]?.total || 0;

    // Génération des tokens
    const accessToken = generateAccessToken(
      agent.id,
      'agent'
    );

    const refreshToken = generateRefreshToken(agent.id, 'agent');

    const tokenHash = crypto
      .createHash('sha256')
      .update(refreshToken)
      .digest('hex');

    const expiresAt = new Date(
      Date.now() + 30 * 24 * 60 * 60 * 1000
    );

    await query(
      `INSERT INTO refresh_tokens
       (id, user_id, token_hash, expires_at)
       VALUES (?, ?, ?, ?)`,
      [
        uuidv4(),
        agent.id,
        tokenHash,
        expiresAt,
      ]
    );

    return res.json({
      success: true,
      agent: formatAgent(agent),
      token: accessToken,
      refreshToken,
    });
  } catch (err) {
    console.error('loginAgent:', err);

    return res.status(500).json({
      success: false,
      error: 'Erreur lors de la connexion.',
    });
  }
};

// ── GET /auth/agent/me ────────────────────────────────────────────────────────
const getAgentMe = async (req, res) => {
  try {
    const rows = await query('SELECT * FROM agents WHERE id = ?', [req.userId]);
    if (!rows.length) return res.status(404).json({ success: false, error: 'Agent introuvable.' });

    const agent = rows[0];
    const [todayStats, totalStats] = await Promise.all([
      query("SELECT COUNT(*) as done FROM requests WHERE agent_id = ? AND DATE(validated_at) = CURDATE() AND status = 'validee'", [agent.id]),
      query("SELECT COUNT(*) as total FROM requests WHERE agent_id = ? AND status IN ('validee','rejetee')", [agent.id]),
    ]);
    agent.today_done      = todayStats[0].done;
    agent.today_total     = 10;
    agent.total_validated = totalStats[0].total;

    return res.json({ success: true, agent: formatAgent(agent) });
  } catch (err) {
    console.error('getAgentMe:', err);
    return res.status(500).json({ success: false, error: 'Erreur serveur.' });
  }
};

// ── GET /agent/queue ──────────────────────────────────────────────────────────
// Retourne TOUTES les demandes en_attente et en_cours
// avec les infos de l'utilisateur qui a soumis
const getQueue = async (req, res) => {
  try {
    const rows = await query(`
      SELECT r.*, u.first_name, u.last_name, u.phone as user_phone
      FROM requests r
      LEFT JOIN users u ON r.user_id = u.id
      WHERE r.status IN ('en_attente', 'en_cours')
      ORDER BY r.created_at ASC
    `);

    return res.json({
      success:  true,
      requests: rows.map(formatRequestForAgent),
      total:    rows.length,
    });
  } catch (err) {
    console.error('getQueue:', err);
    return res.status(500).json({ success: false, error: 'Erreur lors de la récupération de la file.' });
  }
};

// ── GET /agent/history ────────────────────────────────────────────────────────
// Historique des demandes traitées par cet agent
const getHistory = async (req, res) => {
  try {
    const { limit = 50, offset = 0 } = req.query;

    const rows = await query(`
      SELECT r.*, u.first_name, u.last_name, u.phone as user_phone
      FROM requests r
      LEFT JOIN users u ON r.user_id = u.id
      WHERE r.agent_id = ? AND r.status IN ('validee', 'rejetee')
      ORDER BY r.validated_at DESC
      LIMIT ? OFFSET ?
    `, [req.userId, parseInt(limit), parseInt(offset)]);

    return res.json({
      success:  true,
      requests: rows.map(formatRequestForAgent),
      total:    rows.length,
    });
  } catch (err) {
    console.error('getHistory:', err);
    return res.status(500).json({ success: false, error: 'Erreur lors de la récupération de l\'historique.' });
  }
};

// ── GET /agent/stats ──────────────────────────────────────────────────────────
const getStats = async (req, res) => {
  try {
    const [today, week, month, rating] = await Promise.all([
      query("SELECT COUNT(*) as n FROM requests WHERE agent_id = ? AND DATE(validated_at) = CURDATE() AND status = 'validee'", [req.userId]),
      query("SELECT COUNT(*) as n FROM requests WHERE agent_id = ? AND YEARWEEK(validated_at) = YEARWEEK(NOW()) AND status = 'validee'", [req.userId]),
      query("SELECT COUNT(*) as n FROM requests WHERE agent_id = ? AND MONTH(validated_at) = MONTH(NOW()) AND status = 'validee'", [req.userId]),
      query('SELECT rating FROM agents WHERE id = ?', [req.userId]),
    ]);

    return res.json({
      success: true,
      stats: {
        todayDone:  today[0].n,
        todayTotal: 10,
        weekTotal:  week[0].n,
        monthTotal: month[0].n,
        rating:     parseFloat(rating[0]?.rating) || 5.0,
      },
    });
  } catch (err) {
    console.error('getStats:', err);
    return res.status(500).json({ success: false, error: 'Erreur serveur.' });
  }
};

module.exports = { loginAgent, getAgentMe, getQueue, getHistory, getStats };
