// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop Backend — Contrôleur Utilisateurs (MySQL)
// ─────────────────────────────────────────────────────────────────────────────

const bcrypt = require('bcryptjs');
const { query } = require('../../config/database');
const { formatUser } = require('./authController');

/** GET /users/me */
const getMe = async (req, res) => {
  try {
    const rows = await query('SELECT * FROM users WHERE id = ?', [req.userId]);
    if (!rows.length) return res.status(404).json({ success: false, error: 'Utilisateur introuvable.' });
    return res.json({ success: true, user: formatUser(rows[0]) });
  } catch (err) {
    console.error('getMe:', err);
    return res.status(500).json({ success: false, error: 'Erreur lors de la récupération du profil.' });
  }
};

/** PATCH /users/me */
const updateMe = async (req, res) => {
  try {
    const { firstName, lastName, city, email, avatar, language, notifPush, currentPin, newPin } = req.body;

    const setClauses = [];
    const values     = [];

    if (firstName !== undefined) { setClauses.push('first_name = ?');  values.push(firstName); }
    if (lastName  !== undefined) { setClauses.push('last_name = ?');   values.push(lastName); }
    if (city      !== undefined) { setClauses.push('city = ?');        values.push(city); }
    if (email     !== undefined) { setClauses.push('email = ?');       values.push(email); }
    if (avatar    !== undefined) { setClauses.push('avatar = ?');      values.push(avatar); }
    if (language  !== undefined) { setClauses.push('language = ?');    values.push(language); }
    if (notifPush !== undefined) { setClauses.push('notif_push = ?');  values.push(notifPush ? 1 : 0); }

    if (newPin) {
      if (!currentPin) return res.status(400).json({ success: false, error: 'Ancien PIN requis.' });
      const userRows = await query('SELECT pin_hash FROM users WHERE id = ?', [req.userId]);
      const valid = await bcrypt.compare(currentPin, userRows[0].pin_hash);
      if (!valid) return res.status(400).json({ success: false, error: 'Ancien PIN incorrect.' });
      setClauses.push('pin_hash = ?');
      values.push(await bcrypt.hash(newPin, 12));
    }

    if (!setClauses.length) return res.status(400).json({ success: false, error: 'Aucune donnée à mettre à jour.' });

    values.push(req.userId);
    await query(`UPDATE users SET ${setClauses.join(', ')} WHERE id = ?`, values);

    const updated = await query('SELECT * FROM users WHERE id = ?', [req.userId]);
    return res.json({ success: true, user: formatUser(updated[0]) });
  } catch (err) {
    console.error('updateMe:', err);
    return res.status(500).json({ success: false, error: 'Erreur lors de la mise à jour.' });
  }
};

/** DELETE /users/me — RGPD */
const deleteMe = async (req, res) => {
  try {
    const { pin } = req.body;
    if (!pin) return res.status(400).json({ success: false, error: 'PIN requis pour supprimer le compte.' });

    const rows = await query('SELECT pin_hash FROM users WHERE id = ?', [req.userId]);
    const valid = await bcrypt.compare(pin, rows[0].pin_hash);
    if (!valid) return res.status(401).json({ success: false, error: 'PIN incorrect.' });

    // Anonymisation au lieu de suppression physique (conservation des stats)
    await query(`
      UPDATE users SET
        first_name = 'Utilisateur', last_name = 'Supprimé',
        phone = CONCAT('deleted_', id), email = NULL,
        pin_hash = 'DELETED', is_active = 0, referral_code = NULL
      WHERE id = ?
    `, [req.userId]);

    return res.json({ success: true, message: 'Compte supprimé avec succès.' });
  } catch (err) {
    console.error('deleteMe:', err);
    return res.status(500).json({ success: false, error: 'Erreur lors de la suppression.' });
  }
};

module.exports = { getMe, updateMe, deleteMe };
