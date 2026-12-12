// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop Backend — Configuration base de données MySQL (mysql2)
// ─────────────────────────────────────────────────────────────────────────────

const mysql = require('mysql2/promise');

// Pool de connexions — réutilise les connexions existantes pour la performance
const pool = mysql.createPool({
  host:               process.env.DB_HOST     || 'localhost',
  port:               parseInt(process.env.DB_PORT || '3306'),
  database:           process.env.DB_NAME     || 'ecoloop_db',
  user:               process.env.DB_USER     || 'root',
  password:           process.env.DB_PASSWORD || '',
  waitForConnections: true,
  connectionLimit:    20,
  queueLimit:         0,
  timezone:           '+00:00',          // stocker en UTC
  charset:            'utf8mb4',         // support emoji complet
  decimalNumbers:     true,              // retourner les DECIMAL comme number JS
});

/**
 * Exécute une requête SQL
 * Retourne [rows, fields]
 */
const query = async (sql, params = []) => {
  const [rows, fields] = await pool.execute(sql, params);
  return rows;
};

/**
 * Exécute plusieurs requêtes dans une transaction atomique
 * callback reçoit une connexion dédiée
 */
const withTransaction = async (callback) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await callback(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

/**
 * Test de connexion au démarrage
 */
const testConnection = async () => {
  try {
    await query('SELECT 1');
    console.log('  ✅ MySQL connecté avec succès');
    return true;
  } catch (err) {
    console.error('  ❌ Impossible de se connecter à MySQL :', err.message);
    return false;
  }
};

module.exports = { pool, query, withTransaction, testConnection };
