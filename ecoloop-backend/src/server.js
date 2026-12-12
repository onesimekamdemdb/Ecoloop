// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop Backend — Serveur Express (MySQL + Node.js)
// ─────────────────────────────────────────────────────────────────────────────

require('dotenv').config();

const express   = require('express');
const helmet    = require('helmet');
const cors      = require('cors');
const morgan    = require('morgan');
const rateLimit = require('express-rate-limit');

const routes           = require('./routes/index');
const { testConnection } = require('../config/database');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Sécurité & Middlewares de base ──────────────────────────────────────────

// Helmet aide à sécuriser vos en-têtes HTTP
app.use(helmet({
  crossOriginResourcePolicy: false, // Nécessaire pour afficher des images si besoin
}));

// Configuration du CORS (Très important pour ton test Navigateur/Mobile)
const allowedOrigins = (process.env.CORS_ORIGINS || '').split(',').filter(Boolean);

app.use(cors({
  origin: (origin, cb) => {
    // En développement, on autorise souvent tout pour tester facilement
    if (!origin || process.env.NODE_ENV !== 'production') return cb(null, true);
    if (allowedOrigins.includes(origin)) return cb(null, true);
    return cb(new Error(`Origine CORS non autorisée : ${origin}`));
  },
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
  credentials: true,
}));

// Logs des requêtes
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

// Parsing JSON (Augmenté à 10MB pour les images base64 de l'IA)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── Rate limiting global : 100 req/min par IP ────────────────────────────────
app.use('/api', rateLimit({
  windowMs: 60 * 1000, 
  max: 100,
  standardHeaders: true, 
  legacyHeaders: false,
  message: { success: false, error: 'Trop de requêtes. Veuillez patienter une minute.' },
}));

// ── Routes API ────────────────────────────────────────────────────────────────
app.use('/api/v1', routes);

// ── Route racine ──────────────────────────────────────────────────────────────
app.get('/', (req, res) => res.json({
  name: 'EcoLoop API', 
  version: '1.0.0', 
  by: 'EcoVision',
  stack: 'Node.js + MySQL + Gemini IA', 
  status: 'running',
  docs: '/api/v1/health',
}));

// ── Gestion 404 ───────────────────────────────────────────────────────────────
app.use('*', (req, res) => res.status(404).json({ success: false, error: `Route ${req.originalUrl} introuvable.` }));

// ── Gestion globale des erreurs ───────────────────────────────────────────────
app.use((err, req, res, _next) => {
  if (err.message?.includes('CORS')) return res.status(403).json({ success: false, error: err.message });
  console.error('❌ Erreur:', err);
  return res.status(500).json({
    success: false,
    error: process.env.NODE_ENV === 'production' ? 'Erreur interne du serveur.' : err.message,
  });
});

// ── Démarrage ─────────────────────────────────────────────────────────────────
async function start() {
  console.log('\n  ♻️  EcoLoop Backend v1.0.0 — Node.js + MySQL');
  console.log('  ──────────────────────────────────────────────');

  const dbOk = await testConnection();
  if (!dbOk) {
    console.error('  ❌ Impossible de démarrer sans base de données.');
    process.exit(1);
  }

// Remplace ton app.listen actuel par celui-ci :
app.listen(PORT, '0.0.0.0', () => { // <--- Ajout de '0.0.0.0' ici
    console.log(`  🚀 Serveur       : http://localhost:${PORT}`);
    console.log(`  📡 Réseau (Tél)  : http://192.168.43.77:${PORT}/api/v1`);
    console.log(`  🤖 IA            : Gemini 1.5 Flash (Google)`);
    console.log(`  🗄️  Base           : MySQL — ${process.env.DB_NAME || 'ecoloop_db'}`);
    console.log(`  🌍 Environnement : ${process.env.NODE_ENV || 'development'}\n`);
});
}

start();

module.exports = app;