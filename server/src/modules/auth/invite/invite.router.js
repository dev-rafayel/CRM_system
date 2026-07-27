import { Router } from 'express';
import { validate } from '../../../middleware/middleware.js';
import { authenticate, authorize } from '../auth.middleware.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { RoleNames } from '../../../constants.js';
import { inviteSchema, registerByInviteSchema } from '../auth.validator.js';
import * as inviteService from './invite.service.js';

const router = Router();

router.get(
  '/invites',
  authenticate,
  asyncHandler(async (req, res) => {
    const data = await inviteService.listPendingInvites();
    res.json({ success: true, data });
  }),
);

router.post(
  '/invite',
  authenticate,
  validate(inviteSchema),
  authorize(RoleNames.ADMIN),
  asyncHandler(async (req, res) => {
    const data = await inviteService.createInvite(req.body);
    res.status(201).json({ success: true, data });
  }),
);

router.post(
  '/register-by-invite',
  validate(registerByInviteSchema),
  asyncHandler(async (req, res) => {
    const data = await inviteService.registerByInvite(req.body);
    return res.status(201).json({ success: true, data });
  }),
);

export default router;