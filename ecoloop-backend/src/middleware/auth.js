// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop Backend — Middleware JWT
// ─────────────────────────────────────────────────────────────────────────────

const jwt = require('jsonwebtoken');
const { query } = require('../../config/database');

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, error: 'Token d\'authentification manquant.', code: 401 });
    }

    const token = authHeader.split(' ')[1];
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ success: false, error: 'Session expirée. Veuillez vous reconnecter.', code: 'TOKEN_EXPIRED' });
      }
      return res.status(401).json({ success: false, error: 'Token invalide.', code: 401 });
    }

    const role = decoded.role || 'user';

    if (role === 'agent') {
      const rows = await query('SELECT id, name, phone, zone, is_active FROM agents WHERE id = ?', [decoded.userId]);
      if (!rows.length || !rows[0].is_active) {
        return res.status(401).json({ success: false, error: 'Compte agent introuvable ou désactivé.', code: 401 });
      }
      req.agent  = rows[0];
      req.userId = rows[0].id;
      req.role   = 'agent';
      return next();
    }

    const rows = await query('SELECT id, first_name, last_name, phone, level, total_points, is_active FROM users WHERE id = ?', [decoded.userId]);
    if (!rows.length || !rows[0].is_active) {
      return res.status(401).json({ success: false, error: 'Compte introuvable ou désactivé.', code: 401 });
    }

    req.user   = rows[0];
    req.userId = rows[0].id;
    req.role   = 'user';
    next();
  } catch (err) {
    console.error('Auth middleware error:', err);
    return res.status(500).json({ success: false, error: 'Erreur serveur.', code: 500 });
  }
};

const generateAccessToken = (userId, role = 'user') =>
  jwt.sign({ userId, role, type: 'access' }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1h' });

const generateRefreshToken = (userId, role = 'user') =>
  jwt.sign({ userId, role, type: 'refresh' }, process.env.JWT_REFRESH_SECRET, { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d' });

module.exports = { authenticate, generateAccessToken, generateRefreshToken };
