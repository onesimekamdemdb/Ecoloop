// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop Backend — Routeur principal (toutes les routes)
// ─────────────────────────────────────────────────────────────────────────────

const express    = require('express');
const rateLimit  = require('express-rate-limit');
const router     = express.Router();

const { authenticate }  = require('../middleware/auth');
const auth   = require('../controllers/authController');
const agentController = require('../controllers/agentController');
const users  = require('../controllers/usersController');
const req_   = require('../controllers/requestsController');
const ai     = require('../controllers/aiController');
const misc   = require('../controllers/miscControllers');

// ── Rate limiters spécifiques ─────────────────────────────────────────────────
const otpLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, max: 3,
  message: { success: false, error: 'Trop de demandes OTP. Réessayez dans 10 minutes.' },
  standardHeaders: true, legacyHeaders: false,
});
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 10,
  message: { success: false, error: 'Trop de tentatives. Réessayez dans 15 minutes.' },
  standardHeaders: true, legacyHeaders: false,
});

// ─────────────────────────────────────────────────────────────────────────────
// AUTH — Public
// ─────────────────────────────────────────────────────────────────────────────
router.post('/auth/send-otp',    otpLimiter,   auth.sendOTP);
router.post('/auth/verify-otp',               auth.verifyOTP);
router.post('/auth/register',                 auth.register);
router.post('/auth/login',       loginLimiter, auth.login);
router.post('/auth/refresh',                  auth.refreshToken);
router.post('/auth/logout',                   auth.logout);
router.post('/auth/agent/login', agentController.loginAgent);
router.get('/auth/agent/me',     authenticate, agentController.getAgentMe);

// ─────────────────────────────────────────────────────────────────────────────
// USERS — JWT
// ─────────────────────────────────────────────────────────────────────────────
router.get   ('/users/me', authenticate, users.getMe);
router.patch ('/users/me', authenticate, users.updateMe);
router.delete('/users/me', authenticate, users.deleteMe);

// ─────────────────────────────────────────────────────────────────────────────
// REQUESTS — JWT
// ─────────────────────────────────────────────────────────────────────────────
router.get  ('/requests',                authenticate, req_.getRequests);
router.post ('/requests',                authenticate, req_.createRequest);
router.get  ('/requests/:id',            authenticate, req_.getRequest);
router.patch('/requests/:id/validate',   authenticate, req_.validateRequest);
router.patch('/requests/:id/reject',     authenticate, req_.rejectRequest);

// ─────────────────────────────────────────────────────────────────────────────
// IA — JWT  (100% Node.js via Anthropic API)
// ─────────────────────────────────────────────────────────────────────────────
router.post('/ai/analyze', ai.analyzeImage);

// ─────────────────────────────────────────────────────────────────────────────
// REWARDS — JWT
// ─────────────────────────────────────────────────────────────────────────────
router.get ('/rewards',        authenticate, misc.getRewards);
router.post('/rewards/redeem', authenticate, misc.redeemReward);
router.get ('/partner-stores', authenticate, misc.getPartnerStores);

// ─────────────────────────────────────────────────────────────────────────────
// NOTIFICATIONS — JWT
// ─────────────────────────────────────────────────────────────────────────────
router.get  ('/notifications',          authenticate, misc.getNotifications);
router.patch('/notifications/read-all', authenticate, misc.markAllRead);      // avant /:id
router.patch('/notifications/:id/read', authenticate, misc.markRead);

// ─────────────────────────────────────────────────────────────────────────────
// CARTE — JWT
// ─────────────────────────────────────────────────────────────────────────────
router.get('/map/points', authenticate, misc.getCollectionPoints);

// ─────────────────────────────────────────────────────────────────────────────
// HEALTH CHECK — Public
// ─────────────────────────────────────────────────────────────────────────────
router.get('/health', (req, res) => res.json({
  success: true, status: 'ok', version: '1.0.0',
  stack: 'Node.js + MySQL', ia: 'Anthropic Claude Vision',
  timestamp: new Date().toISOString(),
}));

router.get('/agent/queue',   authenticate, agentController.getQueue);
router.get('/agent/history', authenticate, agentController.getHistory);
router.get('/agent/stats',   authenticate, agentController.getStats);

module.exports = router;
