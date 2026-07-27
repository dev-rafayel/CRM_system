import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { validate } from '../../middleware/middleware.js';
import { loginSchema, logoutSchema, refreshSchema } from './auth.validator.js';
import * as authService from './auth.service.js';
import { authenticate, authorize } from './auth.middleware.js';
import { findUserById } from '../users/users.service.js';
import { USER_ERRORS } from '../../constants.js';
import inviteRouter from './invite/invite.router.js';

const router = Router();

router.post(
  '/login',
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { accessToken, refreshToken, user } = await authService.login(
      req.body.email,
      req.body.password,
    );

    // sending refresh token to cookie
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    const data = { accessToken, user };
    // sending access token to client
    res.json({ success: true, data });
  }),
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const user = await findUserById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: USER_ERRORS.NOT_FOUND });
    }
    res.json({ success: true, data: user });
  }),
);

router.post(
  '/refresh',
  validate(refreshSchema),
  asyncHandler(async (req, res) => {
    const data = await authService.refresh(req.body.refreshToken);
    res.json({ success: true, data });
  }),
);

router.post(
  '/logout',
  validate(logoutSchema),
  asyncHandler(async (req, res) => {
    const data = await authService.logout(req.body.refreshToken);
    res.json({ success: true, message: 'Logged out' });
  }),
);

router.use(inviteRouter);

export default router;
