// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop Backend — Routes (MISE À JOUR avec routes agent)
// Ajoutez ces routes à votre fichier src/routes/index.js existant
// ─────────────────────────────────────────────────────────────────────────────

const express = require('express');
const router  = express.Router();
const { authenticate } = require('../middleware/auth');

// Controllers existants
const authController     = require('../controllers/authController');
const usersController    = require('../controllers/usersController');
const requestsController = require('../controllers/requestsController');
const aiController       = require('../controllers/aiController');
const miscControllers    = require('../controllers/miscControllers');

// ── Nouveau controller agent ──────────────────────────────────────────────────
const agentController = require('../controllers/agentController');

// ── AUTH (commun User + Agent) ────────────────────────────────────────────────
router.post('/auth/send-otp',   authController.sendOTP);
router.post('/auth/verify-otp', authController.verifyOTP);
router.post('/auth/register',   authController.register);
router.post('/auth/login',      authController.login);
router.post('/auth/refresh',    authController.refreshToken);
router.post('/auth/logout',     authController.logout);

// ── AUTH AGENT (nouvelles routes) ─────────────────────────────────────────────
router.post('/auth/agent/login', agentController.loginAgent);
router.get( '/auth/agent/me',    authenticate, agentController.getAgentMe);

// ── USERS ─────────────────────────────────────────────────────────────────────
router.get(   '/users/me',  authenticate, usersController.getMe);
router.patch( '/users/me',  authenticate, usersController.updateMe);
router.delete('/users/me',  authenticate, usersController.deleteMe);

// ── REQUESTS (User + Agent) ───────────────────────────────────────────────────
router.get( '/requests',          authenticate, requestsController.getRequests);
router.post('/requests',          authenticate, requestsController.createRequest);
router.get( '/requests/:id',      authenticate, requestsController.getRequest);
router.patch('/requests/:id/validate', authenticate, requestsController.validateRequest);
router.patch('/requests/:id/reject',   authenticate, requestsController.rejectRequest);

// ── AGENT (file d'attente + historique + stats) ────────────────────────────────
router.get('/agent/queue',   authenticate, agentController.getQueue);
router.get('/agent/history', authenticate, agentController.getHistory);
router.get('/agent/stats',   authenticate, agentController.getStats);

// ── IA ─────────────────────────────────────────────────────────────────────────
router.post('/ai/analyze', authenticate, aiController.analyzeImage);

// ── MISC (notifications, map, rewards) ────────────────────────────────────────
router.get('/notifications',           authenticate, miscControllers.getNotifications);
router.patch('/notifications/:id/read',authenticate, miscControllers.markNotificationRead);
router.patch('/notifications/read-all',authenticate, miscControllers.markAllRead);
router.get('/map/points',  miscControllers.getCollectionPoints);
router.get( '/rewards',          authenticate, miscControllers.getRewards);
router.post('/rewards/redeem',   authenticate, miscControllers.redeemReward);
router.post('/rewards/cashout',  authenticate, miscControllers.cashout);
router.get( '/partner-stores',   authenticate, miscControllers.getPartnerStores);

module.exports = router;
