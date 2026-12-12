// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop Backend — Contrôleur Authentification (MySQL + Email OTP)
// ─────────────────────────────────────────────────────────────────────────────

const bcrypt  = require('bcryptjs');
const crypto  = require('crypto');
const { v4: uuidv4 } = require('uuid');
const nodemailer = require('nodemailer');
const { query, withTransaction } = require('../../config/database');
const { generateAccessToken, generateRefreshToken } = require('../middleware/auth');

// ── Helpers ───────────────────────────────────────────────────────────────────
const generateOTP          = () => String(Math.floor(100000 + Math.random() * 900000));
const generateReferralCode = (firstName) =>
  `ECO-${firstName.toUpperCase().replace(/[^A-Z]/g,'').substring(0,4)}${Math.floor(1000+Math.random()*9000)}`;

// ── Transporteur Email (Nodemailer) ───────────────────────────────────────────
const createTransporter = () => nodemailer.createTransport({
  host:   process.env.EMAIL_HOST   || 'smtp.gmail.com',
  port:   parseInt(process.env.EMAIL_PORT || '587'),
  secure: process.env.EMAIL_SECURE === 'true',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

/** Envoi du code OTP par email */
const sendEmailOTP = async (email, code) => {
  if (process.env.NODE_ENV === 'development') {
    console.log(`\n📧 [DEV] OTP pour ${email} : ${code}\n`);
    return;
  }
  const transporter = createTransporter();
  await transporter.sendMail({
    from:    `"EcoLoop" <${process.env.EMAIL_USER}>`,
    to:      email,
    subject: '🌱 Votre code de vérification EcoLoop',
    html: `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:32px;background:#f8faf8;border-radius:12px">
        <h2 style="color:#1B6B3A;margin:0 0 8px">EcoLoop ♻️</h2>
        <p style="color:#444;font-size:15px">Voici votre code de vérification :</p>
        <div style="background:#1B6B3A;color:#fff;font-size:36px;font-weight:700;letter-spacing:10px;text-align:center;padding:20px;border-radius:10px;margin:16px 0">
          ${code}
        </div>
        <p style="color:#666;font-size:13px">Ce code expire dans <strong>5 minutes</strong>.<br>Ne le partagez jamais.</p>
        <hr style="border:none;border-top:1px solid #ddd;margin:20px 0">
        <p style="color:#aaa;font-size:11px">EcoVision — Maroua, Cameroun</p>
      </div>
    `,
  });
};

// ── Format User pour les réponses JSON ────────────────────────────────────────
const formatUser = (u) => ({
  id:                u.id,
  firstName:         u.first_name,
  lastName:          u.last_name,
  phone:             u.phone,
  email:             u.email,
  city:              u.city,
  avatar:            u.avatar || '🌱',
  level:             u.level || 1,
  levelName:         u.level_name || 'Eco Débutant',
  totalPoints:       u.total_points || 0,
  streak:            u.streak || 0,
  referralCode:      u.referral_code,
  totalRecyclings:   u.total_recyclings || 0,
  monthlyRecyclings: u.monthly_recyclings || 0,
  totalKg:           parseFloat(u.total_kg) || 0,
  co2Saved:          parseFloat(u.co2_saved) || 0,
  createdAt:         u.created_at,
});

// ── Controllers ───────────────────────────────────────────────────────────────

/**
 * POST /auth/send-otp
 * Corps : { phone, email, purpose? }
 * - En dev : affiche le code dans la console
 * - En prod : envoie par email si email fourni, sinon SMS
 */
const sendOTP = async (req, res) => {
  try {
    const { phone, email, purpose = 'register' } = req.body;

    if (!phone) return res.status(400).json({ success: false, error: 'Numéro de téléphone requis.' });
    if (!email) return res.status(400).json({ success: false, error: 'Email requis pour recevoir le code.' });

    if (purpose === 'register') {
      const rows = await query('SELECT id FROM users WHERE phone = ?', [phone]);
      if (rows.length) return res.status(409).json({ success: false, error: 'Ce numéro est déjà associé à un compte.' });
    }

    // Invalider les anciens OTP
    await query('UPDATE otp_codes SET is_used = 1 WHERE phone = ? AND is_used = 0', [phone]);

    const code      = generateOTP();
// Supprimer cette ligne :
const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

// Et changer l'INSERT en :
await query(
  'INSERT INTO otp_codes (id, phone, code, purpose, expires_at) VALUES (?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL 5 MINUTE))',
  [uuidv4(), phone, code, purpose]  // plus de expiresAt ici
);

    await sendEmailOTP(email, code);

    return res.json({
      success:   true,
      message:   'Code envoyé par email.',
      expiresIn: 300,
      // En dev on renvoie le code pour faciliter les tests
      ...(process.env.NODE_ENV === 'development' && { devCode: code }),
    });
  } catch (err) {
    console.error('sendOTP:', err);
    return res.status(500).json({ success: false, error: "Erreur lors de l'envoi du code OTP." });
  }
};

/** POST /auth/verify-otp */
const verifyOTP = async (req, res) => {
  try {
    const { phone, code } = req.body;
    if (!phone || !code) return res.status(400).json({ success: false, error: 'Téléphone et code requis.' });

    const rows = await query(
      'SELECT * FROM otp_codes WHERE phone = ? AND is_used = 0 AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1',
      [phone]
    );
    if (!rows.length) return res.status(400).json({ success: false, error: 'Code OTP expiré ou invalide.' });

    const otp = rows[0];
    await query('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?', [otp.id]);

    if (otp.attempts >= 5) {
      await query('UPDATE otp_codes SET is_used = 1 WHERE id = ?', [otp.id]);
      return res.status(400).json({ success: false, error: 'Trop de tentatives. Demandez un nouveau code.' });
    }
    if (otp.code !== code) return res.status(400).json({ success: false, error: 'Code incorrect. Réessayez.' });

    await query('UPDATE otp_codes SET is_used = 1 WHERE id = ?', [otp.id]);
    return res.json({ success: true, message: 'Code vérifié avec succès.' });
  } catch (err) {
    console.error('verifyOTP:', err);
    return res.status(500).json({ success: false, error: 'Erreur lors de la vérification.' });
  }
};

/** POST /auth/register */
const register = async (req, res) => {
  try {
    const { firstName, lastName, phone, pin, city, email, referralCode } = req.body;

    if (!firstName || !lastName || !phone || !pin) {
      return res.status(400).json({ success: false, error: 'Prénom, nom, téléphone et PIN sont requis.' });
    }
    if (pin.length < 4 || pin.length > 6) {
      return res.status(400).json({ success: false, error: 'Le PIN doit contenir 4 à 6 chiffres.' });
    }

    const existing = await query('SELECT id FROM users WHERE phone = ?', [phone]);
    if (existing.length) return res.status(409).json({ success: false, error: 'Ce numéro est déjà associé à un compte.' });

    const newUser = await withTransaction(async (conn) => {
      const pinHash   = await bcrypt.hash(pin, 12);
      const myRefCode = generateReferralCode(firstName);
      const newId     = uuidv4();

      let referredById = null;
      if (referralCode) {
        const [ref] = await conn.execute('SELECT id FROM users WHERE referral_code = ?', [referralCode]);
        if (ref.length) referredById = ref[0].id;
      }

      await conn.execute(`
        INSERT INTO users (id, first_name, last_name, phone, pin_hash, city, email, referral_code, referred_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [newId, firstName, lastName, phone, pinHash, city || 'Maroua', email || null, myRefCode, referredById]);

      await conn.execute(`
        INSERT INTO notifications (id, user_id, title, body, type, icon, color)
        VALUES (?, ?, 'Bienvenue sur EcoLoop ! 🌱', 'Votre compte est créé. Commencez à recycler !', 'system', 'leaf', '#1B6B3A')
      `, [uuidv4(), newId]);

      const [rows] = await conn.execute('SELECT * FROM users WHERE id = ?', [newId]);
      return rows[0];
    });

    // Email de bienvenue (silencieux, non bloquant)
    if (email && process.env.NODE_ENV !== 'development') {
      const transporter = createTransporter();
      transporter.sendMail({
        from:    `"EcoLoop" <${process.env.EMAIL_USER}>`,
        to:      email,
        subject: '🌱 Bienvenue sur EcoLoop !',
        html:    `<p>Bonjour ${firstName}, votre compte EcoLoop est créé avec succès. Commencez à recycler et gagnez des EcoPoints !</p>`,
      }).catch(() => {}); // silencieux
    }

    const accessToken  = generateAccessToken(newUser.id);
    const refreshToken = generateRefreshToken(newUser.id);

    const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await query('INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)',
      [uuidv4(), newUser.id, tokenHash, expiresAt]);

    return res.status(201).json({ success: true, user: formatUser(newUser), token: accessToken, refreshToken });
  } catch (err) {
    console.error('register:', err);
    return res.status(500).json({ success: false, error: "Erreur lors de l'inscription." });
  }
};

/** POST /auth/login */
const login = async (req, res) => {
  try {
    const { phone, pin } = req.body;
    if (!phone || !pin) return res.status(400).json({ success: false, error: 'Téléphone et PIN requis.' });

    const rows = await query('SELECT * FROM users WHERE phone = ?', [phone]);
    if (!rows.length) return res.status(401).json({ success: false, error: 'Compte introuvable. Vérifiez votre numéro.', code: 401 });

    const user = rows[0];
    if (!user.is_active) return res.status(403).json({ success: false, error: 'Compte désactivé. Contactez le support.', code: 403 });

    const valid = await bcrypt.compare(pin, user.pin_hash);
    if (!valid) return res.status(401).json({ success: false, error: 'PIN incorrect. Veuillez réessayer.', code: 401 });

    const accessToken  = generateAccessToken(user.id);
    const refreshToken = generateRefreshToken(user.id);

    const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await query('INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)',
      [uuidv4(), user.id, tokenHash, expiresAt]);

    return res.json({ success: true, user: formatUser(user), token: accessToken, refreshToken });
  } catch (err) {
    console.error('login:', err);
    return res.status(500).json({ success: false, error: 'Erreur lors de la connexion.' });
  }
};

/** POST /auth/refresh */
const refreshToken = async (req, res) => {
  try {
    const { refreshToken: token } = req.body;
    if (!token) return res.status(400).json({ success: false, error: 'Refresh token manquant.' });

    const jwt = require('jsonwebtoken');
    let decoded;
    try { decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET); }
    catch { return res.status(401).json({ success: false, error: 'Token invalide ou expiré.' }); }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const rows = await query('SELECT * FROM refresh_tokens WHERE token_hash = ? AND expires_at > NOW()', [tokenHash]);
    if (!rows.length) return res.status(401).json({ success: false, error: 'Session expirée. Reconnectez-vous.' });

    return res.json({ success: true, token: generateAccessToken(decoded.userId, decoded.role || 'user') });
  } catch (err) {
    console.error('refreshToken:', err);
    return res.status(500).json({ success: false, error: 'Erreur serveur.' });
  }
};

/** POST /auth/logout */
const logout = async (req, res) => {
  try {
    const { refreshToken: token } = req.body;
    if (token) {
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
      await query('DELETE FROM refresh_tokens WHERE token_hash = ?', [tokenHash]);
    }
    return res.json({ success: true, message: 'Déconnexion réussie.' });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Erreur lors de la déconnexion.' });
  }
};

module.exports = { sendOTP, verifyOTP, register, login, refreshToken, logout, formatUser };