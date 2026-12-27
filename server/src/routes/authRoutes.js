import { Router } from 'express';
import { getMe, login, logout, signup } from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import requireDatabase from '../middleware/dbCheck.js';
import { authRateLimiter } from '../middleware/rateLimit.js';
import { validateLogin, validateSignup } from '../middleware/validateAuth.js';

const router = Router();

router.post('/signup', authRateLimiter, requireDatabase, validateSignup, signup);
router.post('/login', authRateLimiter, requireDatabase, validateLogin, login);
router.post('/logout', logout);
router.get('/me', requireDatabase, authenticate, getMe);

export default router;
