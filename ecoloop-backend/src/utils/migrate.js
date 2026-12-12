// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop Backend — Migration complète (CORRIGÉE)
// Usage : node src/utils/migrate.js
// ─────────────────────────────────────────────────────────────────────────────

require('dotenv').config();
const mysql = require('mysql2/promise');

async function migrate() {
  console.log('\n🚀 Migration EcoLoop (VERSION COMPLÈTE)\n');

  const conn = await mysql.createConnection({
    host:               process.env.DB_HOST     || 'localhost',
    port:               process.env.DB_PORT     || 3306,
    user:               process.env.DB_USER     || 'root',
    password:           process.env.DB_PASSWORD || '',
    charset:            'utf8mb4',
    multipleStatements: true,
  });

  try {
    const db = process.env.DB_NAME || 'ecoloop_db';

    // ── DATABASE
    await conn.query(`
      CREATE DATABASE IF NOT EXISTS \`${db}\`
      CHARACTER SET utf8mb4
      COLLATE utf8mb4_unicode_ci
    `);
    await conn.query(`USE \`${db}\``);
    console.log(`📦 Database OK: ${db}\n`);

    // ── USERS
    await conn.query(`
      CREATE TABLE IF NOT EXISTS users (
        id                  CHAR(36)       NOT NULL,
        first_name          VARCHAR(100)   NOT NULL,
        last_name           VARCHAR(100)   NOT NULL,
        phone               VARCHAR(20)    NOT NULL UNIQUE,
        email               VARCHAR(255)   DEFAULT NULL,
        city                VARCHAR(100)   DEFAULT 'Maroua',
        pin_hash            VARCHAR(255)   NOT NULL,
        avatar              VARCHAR(10)    DEFAULT '🌱',
        level               INT            DEFAULT 1,
        level_name          VARCHAR(100)   DEFAULT 'Eco Débutant',
        total_points        INT            DEFAULT 0,
        streak              INT            DEFAULT 0,
        last_recycling_date DATE           DEFAULT NULL,
        referral_code       VARCHAR(20)    UNIQUE DEFAULT NULL,
        referred_by         CHAR(36)       DEFAULT NULL,
        total_recyclings    INT            DEFAULT 0,
        monthly_recyclings  INT            DEFAULT 0,
        total_kg            DECIMAL(8,2)   DEFAULT 0,
        co2_saved           DECIMAL(8,2)   DEFAULT 0,
        trust_score         DECIMAL(3,2)   DEFAULT 1.00,
        is_active           TINYINT(1)     DEFAULT 1,
        language            VARCHAR(10)    DEFAULT 'fr',
        notif_push          TINYINT(1)     DEFAULT 1,
        created_at          DATETIME       DEFAULT CURRENT_TIMESTAMP,
        updated_at          DATETIME       DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ users');

    // ── OTP CODES
    await conn.query(`
      CREATE TABLE IF NOT EXISTS otp_codes (
        id         CHAR(36)    NOT NULL,
        phone      VARCHAR(20) NOT NULL,
        code       VARCHAR(6)  NOT NULL,
        purpose    VARCHAR(20) DEFAULT 'register',
        attempts   INT         DEFAULT 0,
        is_used    TINYINT(1)  DEFAULT 0,
        expires_at DATETIME    NOT NULL,
        created_at DATETIME    DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        INDEX idx_phone (phone)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ otp_codes');

    // ── REFRESH TOKENS
    await conn.query(`
      CREATE TABLE IF NOT EXISTS refresh_tokens (
        id         CHAR(36)     NOT NULL,
        user_id    CHAR(36)     NOT NULL,
        token_hash VARCHAR(255) NOT NULL UNIQUE,
        expires_at DATETIME     NOT NULL,
        created_at DATETIME     DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        INDEX idx_user (user_id),
        CONSTRAINT fk_refresh_user
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ refresh_tokens');

    // ── AGENTS
    await conn.query(`
      CREATE TABLE IF NOT EXISTS agents (
        id           CHAR(36)      NOT NULL,
        name         VARCHAR(200)  NOT NULL,
        phone        VARCHAR(20)   NOT NULL UNIQUE,
        zone         VARCHAR(100)  DEFAULT NULL,
        current_load INT           DEFAULT 0,
        rating       DECIMAL(3,2)  DEFAULT 5.00,
        is_active    TINYINT(1)    DEFAULT 1,
        created_at   DATETIME      DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ agents');

    // ── COLLECTION POINTS
    await conn.query(`
      CREATE TABLE IF NOT EXISTS collection_points (
        id             CHAR(36)      NOT NULL,
        name           VARCHAR(200)  NOT NULL,
        address        VARCHAR(300)  DEFAULT NULL,
        city           VARCHAR(100)  DEFAULT NULL,
        latitude       DECIMAL(10,7) DEFAULT NULL,
        longitude      DECIMAL(10,7) DEFAULT NULL,
        types_accepted JSON          DEFAULT NULL,
        hours          VARCHAR(100)  DEFAULT NULL,
        capacity       VARCHAR(50)   DEFAULT 'disponible',
        rating         DECIMAL(3,2)  DEFAULT 5.00,
        is_active      TINYINT(1)    DEFAULT 1,
        created_at     DATETIME      DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ collection_points');

    // ── REWARDS
    await conn.query(`
      CREATE TABLE IF NOT EXISTS rewards (
        id          CHAR(36)      NOT NULL,
        name        VARCHAR(200)  NOT NULL,
        description TEXT          DEFAULT NULL,
        category    VARCHAR(100)  DEFAULT NULL,
        points_cost INT           NOT NULL,
        min_level   INT           DEFAULT 1,
        stock       INT           DEFAULT -1,
        emoji       VARCHAR(10)   DEFAULT '🎁',
        bg_color    VARCHAR(20)   DEFAULT '#E8F5E9',
        is_active   TINYINT(1)    DEFAULT 1,
        created_at  DATETIME      DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ rewards');

    // ── PARTNER STORES (supermarchés partenaires pour les bons d'achat)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS partner_stores (
        id         CHAR(36)      NOT NULL,
        name       VARCHAR(200)  NOT NULL,
        city       VARCHAR(100)  DEFAULT NULL,
        address    VARCHAR(300)  DEFAULT NULL,
        logo_emoji VARCHAR(10)   DEFAULT '🏬',
        is_active  TINYINT(1)    DEFAULT 1,
        created_at DATETIME      DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ partner_stores');

    // ── REDEMPTIONS (suivi des échanges de récompenses)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS redemptions (
        id               CHAR(36)      NOT NULL,
        user_id          CHAR(36)      NOT NULL,
        reward_id        CHAR(36)      NOT NULL,
        points_spent     INT           NOT NULL,
        status           ENUM('en_cours','traitee','echouee') DEFAULT 'en_cours',
        phone_number     VARCHAR(20)   DEFAULT NULL,
        partner_store_id CHAR(36)      DEFAULT NULL,
        code             VARCHAR(40)   DEFAULT NULL,
        created_at       DATETIME      DEFAULT CURRENT_TIMESTAMP,
        processed_at      DATETIME      DEFAULT NULL,
        PRIMARY KEY (id),
        INDEX idx_user (user_id),
        INDEX idx_reward (reward_id),
        CONSTRAINT fk_redemptions_user
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_redemptions_reward
          FOREIGN KEY (reward_id) REFERENCES rewards(id) ON DELETE RESTRICT,
        CONSTRAINT fk_redemptions_store
          FOREIGN KEY (partner_store_id) REFERENCES partner_stores(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ redemptions');

    // ── REQUESTS
    await conn.query(`
      CREATE TABLE IF NOT EXISTS requests (
        id                  CHAR(36)    NOT NULL,
        user_id             CHAR(36)    NOT NULL,
        agent_id            CHAR(36)    DEFAULT NULL,
        collection_point_id CHAR(36)    DEFAULT NULL,
        waste_type          ENUM('plastique','metal','verre','autre') NOT NULL,
        quality             ENUM('bon','moyen','mauvais') DEFAULT 'moyen',
        status              ENUM('en_attente','en_cours','validee','rejetee','expiree') DEFAULT 'en_attente',
        mode                ENUM('depot','collecte') NOT NULL,
        estimated_kg        DECIMAL(6,2) DEFAULT 1.00,
        weight_kg           DECIMAL(6,2) DEFAULT 0.00,
        points              INT          DEFAULT NULL,
        image_url           VARCHAR(500) DEFAULT NULL,
        image_emoji         VARCHAR(10)  DEFAULT NULL,
        location            VARCHAR(200) DEFAULT NULL,
        qr_code             VARCHAR(100) DEFAULT NULL,
        created_at          DATETIME     DEFAULT CURRENT_TIMESTAMP,
        updated_at          DATETIME     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        INDEX idx_user (user_id),
        INDEX idx_agent (agent_id),
        CONSTRAINT fk_requests_user
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_requests_agent
          FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ requests');

    // ── TRANSACTIONS
    await conn.query(`
      CREATE TABLE IF NOT EXISTS transactions (
        id            CHAR(36)     NOT NULL,
        user_id       CHAR(36)     NOT NULL,
        type          ENUM('earn','redeem','bonus','referral','adjustment') NOT NULL,
        points        INT          NOT NULL,
        balance_after INT          NOT NULL,
        description   VARCHAR(200) DEFAULT NULL,
        ref_id        CHAR(36)     DEFAULT NULL,
        created_at    DATETIME     DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        INDEX idx_user (user_id),
        CONSTRAINT fk_transactions_user
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ transactions');

    // ── NOTIFICATIONS
    await conn.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id         CHAR(36)     NOT NULL,
        user_id    CHAR(36)     NOT NULL,
        title      VARCHAR(200) NOT NULL,
        body       TEXT         DEFAULT NULL,
        type       VARCHAR(50)  DEFAULT 'info',
        icon       VARCHAR(50)  DEFAULT NULL,
        color      VARCHAR(20)  DEFAULT NULL,
        is_read    TINYINT(1)   DEFAULT 0,
        created_at DATETIME     DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        INDEX idx_user (user_id),
        CONSTRAINT fk_notifications_user
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ notifications');

    console.log('\n🎉 MIGRATION TERMINÉE AVEC SUCCÈS !\n');
    console.log('👉 Lancez maintenant : node src/utils/seed.js\n');

  } catch (err) {
    console.error('\n❌ ERREUR:', err.message);
    process.exit(1);
  } finally {
    await conn.end();
  }
}

migrate();
// ── TABLE : cashout_requests ──────────────────────────────────────────────────
/*
CREATE TABLE IF NOT EXISTS cashout_requests (
  id           VARCHAR(36)  PRIMARY KEY,
  user_id      VARCHAR(36)  NOT NULL,
  points_spent INT          NOT NULL,
  fcfa_amount  INT          NOT NULL,
  phone_number VARCHAR(20)  NOT NULL,
  account_name VARCHAR(100) NOT NULL,
  operator     ENUM('orange','mtn') NOT NULL,
  status       ENUM('pending','processing','completed','rejected') DEFAULT 'pending',
  created_at   TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_cashout_user (user_id),
  INDEX idx_cashout_status (status),
  INDEX idx_cashout_created (created_at)
);
*/
