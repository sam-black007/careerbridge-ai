import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.js';
import {
  authRateLimiter,
  loginRateLimiter,
  passwordRateLimiter,
} from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import {
  loginSchema,
  registerSchema,
  updatePasswordSchema,
} from '../validators/auth.validator.js';

const router = Router();

router.post('/register', authRateLimiter, validate({ body: registerSchema }), authController.register);
router.post('/login', loginRateLimiter, validate({ body: loginSchema }), authController.login);
router.post('/logout', authenticate, authController.logout);
router.get('/me', authenticate, authController.getMe);
router.patch(
  '/password',
  authenticate,
  passwordRateLimiter,
  validate({ body: updatePasswordSchema }),
  authController.updatePassword
);

export default router;
