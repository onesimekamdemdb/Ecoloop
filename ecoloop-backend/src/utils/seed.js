// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop Backend — Seed MySQL : données initiales
// Usage : node src/utils/seed.js
// ─────────────────────────────────────────────────────────────────────────────

require('dotenv').config();
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { query, pool } = require('../../config/database');

async function seed() {
  console.log('\n🌱 Chargement des données initiales EcoLoop (MySQL)...\n');

  // ── Récompenses ────────────────────────────────────────────────────────────
  const rewards = [
    { name: "Bon d'achat Supermarché 500F", description: 'Valable dans tous les supermarchés partenaires', category: "Bons d'achat", points_cost: 500, min_level: 5, stock: 100, emoji: '🛒', bg_color: '#D6EAD7' },
    { name: 'Crédit téléphonique 200F',     description: 'Orange, MTN, Camtel — valable immédiatement',  category: 'Services',        points_cost: 300, min_level: 5, stock: -1,  emoji: '📱', bg_color: '#E8F4FD' },
    { name: 'Forfait Internet 1Go',          description: 'Valable 7 jours sur tous les réseaux',         category: 'Services',        points_cost: 450, min_level: 5, stock: -1,  emoji: '📶', bg_color: '#E8F4FD' },
    { name: 'Sac réutilisable EcoLoop',      description: 'Sac en coton bio avec logo EcoLoop',           category: 'Produits physiques', points_cost: 800, min_level: 10, stock: 50, emoji: '👜', bg_color: '#FFF3E0' },
    { name: 'Gourde en inox 500ml',          description: 'Gourde isotherme EcoVision',                   category: 'Produits physiques', points_cost: 1200, min_level: 10, stock: 30, emoji: '🍶', bg_color: '#FFF3E0' },
    { name: 'Planter 1 arbre',               description: 'Un arbre planté en votre nom au Cameroun',     category: 'Don caritatif',   points_cost: 600, min_level: 15, stock: -1, emoji: '🌳', bg_color: '#E8F5E9' },
    { name: 'Don école locale',              description: 'Contribution aux fournitures scolaires',        category: 'Don caritatif',   points_cost: 1000, min_level: 15, stock: -1, emoji: '📚', bg_color: '#E8F5E9' },
    { name: 'Cashback Mobile Money 1000F',   description: 'Virement MTN MoMo ou Orange Money',            category: 'Cashback',        points_cost: 2000, min_level: 20, stock: -1, emoji: '💸', bg_color: '#FCE4EC' },
  ];

  for (const r of rewards) {
    await query(`
      INSERT IGNORE INTO rewards (id, name, description, category, points_cost, min_level, stock, emoji, bg_color)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [uuidv4(), r.name, r.description, r.category, r.points_cost, r.min_level, r.stock, r.emoji, r.bg_color]);
  }
  console.log('  ✅ Récompenses insérées');

  // ── Points de collecte ─────────────────────────────────────────────────────
  const collectPoints = [
    { name: 'Centre de collecte Domayo',     address: 'Quartier Domayo Centre',          city: 'Maroua',      lat: 10.5967, lng: 14.3246, types: ['plastique','metal','verre'],        hours: 'Lun–Sam 7h–18h',    capacity: 'disponible', rating: 4.8 },
    { name: 'Point EcoLoop Marché Central',  address: 'Marché Central de Maroua',        city: 'Maroua',      lat: 10.5917, lng: 14.3151, types: ['plastique','verre'],               hours: 'Lun–Dim 6h–20h',    capacity: 'disponible', rating: 4.5 },
    { name: 'Collecte Kousseri Nord',         address: 'Avenue de la Liberté',           city: 'Kousseri',    lat: 12.0736, lng: 15.0293, types: ['plastique','metal','verre','autre'], hours: 'Lun–Ven 8h–17h',    capacity: 'plein',      rating: 4.2 },
    { name: 'EcoPoint Garoua Centre',         address: 'Rond-point de la Préfecture',    city: 'Garoua',      lat: 9.2974,  lng: 13.3972, types: ['plastique','metal'],               hours: 'Lun–Sam 7h30–17h30', capacity: 'disponible', rating: 4.6 },
    { name: 'Collecte Ngaoundéré Sud',        address: 'Quartier Baladji',               city: 'Ngaoundéré',  lat: 7.3261,  lng: 13.5820, types: ['plastique','verre','autre'],        hours: 'Mar–Sam 8h–16h',    capacity: 'disponible', rating: 4.4 },
  ];

  for (const p of collectPoints) {
    await query(`
      INSERT IGNORE INTO collection_points (id, name, address, city, latitude, longitude, types_accepted, hours, capacity, rating)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [uuidv4(), p.name, p.address, p.city, p.lat, p.lng, JSON.stringify(p.types), p.hours, p.capacity, p.rating]);
  }
  console.log('  ✅ Points de collecte insérés');

  // ── Supermarchés partenaires (pour les bons d'achat) ──────────────────────
  const partnerStores = [
    { name: 'Super U Maroua',        city: 'Maroua',      address: 'Avenue Ahmadou Ahidjo',     logo: '🛒' },
    { name: 'Mahima Market Maroua',  city: 'Maroua',      address: 'Quartier Domayo',            logo: '🏬' },
    { name: 'Score Garoua',          city: 'Garoua',      address: 'Rond-point de la Préfecture', logo: '🛒' },
    { name: 'Santa Lucia Ngaoundéré', city: 'Ngaoundéré', address: 'Quartier Baladji',           logo: '🏪' },
    { name: 'Sonelgaz Market Kousseri', city: 'Kousseri', address: 'Avenue de la Liberté',        logo: '🏬' },
  ];

  for (const st of partnerStores) {
    await query(`
      INSERT IGNORE INTO partner_stores (id, name, city, address, logo_emoji)
      VALUES (?, ?, ?, ?, ?)
    `, [uuidv4(), st.name, st.city, st.address, st.logo]);
  }
  console.log('  ✅ Supermarchés partenaires insérés');

  // ── Agent de démo ──────────────────────────────────────────────────────────
  const agentId = uuidv4();
  await query(`
    INSERT IGNORE INTO agents (id, name, phone, zone, rating)
    VALUES (?, 'Ibrahim Moussa', '+237677001122', 'Maroua Centre', 4.9)
  `, [agentId]);
  console.log('  ✅ Agent de démo inséré');

  // ── Utilisateur de démo ────────────────────────────────────────────────────
  const userId = uuidv4();
  const pinHash = await bcrypt.hash('1234', 12);

  await query(`
    INSERT IGNORE INTO users (
      id, first_name, last_name, phone, pin_hash, city, avatar,
      level, level_name, total_points, streak, total_recyclings,
      monthly_recyclings, total_kg, co2_saved, referral_code
    ) VALUES (?, 'Amadou', 'Diallo', '+237612345678', ?, 'Maroua', '🌱',
              3, 'Eco Engagé', 1240, 7, 34, 12, 8.60, 4.30, 'ECO-AMAD')
  `, [userId, pinHash]);

  // Quelques demandes de démo
  const cpRows = await query('SELECT id FROM collection_points LIMIT 1');
  const cpId = cpRows[0]?.id;

  const demoRequests = [
    { waste_type: 'plastique', quality: 'bon',    status: 'validee',    mode: 'depot',   estimated_kg: 1.5, weight_kg: 1.4, points: 42,   location: 'Point Domayo Centre', qr_code: 'ECO-QR-1001', image_emoji: '🧴' },
    { waste_type: 'metal',     quality: 'moyen',  status: 'en_cours',   mode: 'collecte', estimated_kg: 2.0, weight_kg: 0,   points: null, location: 'Domicile',            qr_code: 'ECO-QR-1002', image_emoji: '🥫' },
    { waste_type: 'verre',     quality: 'bon',    status: 'en_attente', mode: 'depot',    estimated_kg: 0.8, weight_kg: 0,   points: null, location: 'Marché Central',      qr_code: 'ECO-QR-1003', image_emoji: '🍶' },
  ];

  for (const r of demoRequests) {
    await query(`
      INSERT IGNORE INTO requests
        (id, user_id, agent_id, waste_type, quality, status, mode, estimated_kg, weight_kg, points, location, qr_code, image_emoji, collection_point_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [uuidv4(), userId, agentId, r.waste_type, r.quality, r.status, r.mode, r.estimated_kg, r.weight_kg, r.points, r.location, r.qr_code, r.image_emoji, cpId]);
  }

  // Notifications de démo
  const notifs = [
    { title: '42 EcoPoints crédités !', body: 'Votre recyclage plastique a été validé. Continuez !', type: 'points', icon: 'star', color: '#1B6B3A' },
    { title: 'Agent assigné',            body: 'Ibrahim Moussa prend en charge votre collecte.',       type: 'request', icon: 'agent', color: '#1A4A8A' },
    { title: 'Streak 7 jours 🔥',        body: 'Bonus +25% actif pour ce recyclage !',                 type: 'streak', icon: 'streak', color: '#F0A500' },
  ];
  for (const n of notifs) {
    await query(`
      INSERT IGNORE INTO notifications (id, user_id, title, body, type, icon, color)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [uuidv4(), userId, n.title, n.body, n.type, n.icon, n.color]);
  }

  console.log('  ✅ Utilisateur, demandes et notifications de démo insérés');
  console.log('\n  📱 Connexion démo : +237612345678 / PIN : 1234\n');
  console.log('🎉 Seed terminé avec succès !\n');

  await pool.end();
}

seed().catch(err => { console.error('❌', err.message); process.exit(1); });
