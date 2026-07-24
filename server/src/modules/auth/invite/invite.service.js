import crypto from 'crypto';
import Invite from './invite.model.js';
import User from '../../users/users.model.js';
import { AppError } from '../../../utils/AppError.js';
import {
  INVITATION_ERRORS,
  RoleNames,
  UserStatuses,
} from '../../../constants.js';
import { sendInviteEmail } from '../../email/email.service.js';
import { hashPassword, sanitizeUser } from '../../users/users.utils.js';

export async function createInvite({ email, role }) {
  const normalizedEmail = email.toLowerCase().trim();

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new AppError(INVITATION_ERRORS.USER_EXISTS, 409);
  }

  const pendingInvite = await Invite.findOne({
    email: normalizedEmail,
    isUsed: false,
    expiresAt: { $gt: new Date() },
  });

  if (pendingInvite) {
    throw new AppError('An active invite already exists for this email', 409);
  }

  const token = crypto.randomBytes(32).toString('hex');
  const invite = await Invite.create({
    email: normalizedEmail,
    token,
    role: role || RoleNames.STAFF,
    expiresAt: Invite.defaultExpiresAt(),
  });

  try {
    await sendInviteEmail({ to: normalizedEmail, token });
  } catch (err) {
    console.error(err);
    await Invite.deleteOne({ _id: invite._id });
    const isAuthError = err.code === 'EAUTH';
    if (isAuthError) {
      console.error(
        'Gmail rejected SMTP login. Use a Google App Password (not your account password) in SMTP_PASS',
      );
    }
    throw new AppError(INVITATION_ERRORS.EMAIL, 502);
  }

  return {
    email: invite.email,
    role: invite.role,
    expiresAt: invite.expiresAt,
  };
}

export async function registerByInvite({
  token,
  firstName,
  lastName,
  phone,
  password,
}) {
  const invite = await Invite.findOne({ token });

  if (!invite) {
    throw new AppError(INVITATION_ERRORS.INV_OR_EXP, 400);
  }

  if (invite.isUsed) {
    throw new AppError(INVITATION_ERRORS.USED, 400);
  }

  if (invite.expiresAt <= new Date()) {
    throw new AppError(INVITATION_ERRORS.INV_OR_EXP, 400);
  }

  const existingUser = await User.findOne({ email: invite.email });
  if (existingUser) {
    throw new AppError(INVITATION_ERRORS.USER_EXISTS, 409);
  }

  const passwordHash = await hashPassword(password);

  const user = await User.create({
    firstName,
    lastName,
    email: invite.email,
    password: passwordHash,
    phone,
    role: invite.role,
    status: UserStatuses.ACTIVE,
  });

  invite.isUsed = true;

  await invite.save();
  return sanitizeUser(user);
}

export async function listPendingInvites() {
  const invites = await Invite.find({
    isUsed: false,
    expiresAt: { $gt: new Date() },
  })
    .sort({ createdAt: -1 })
    .lean();

  return invites.map((invite) => ({
    id: invite._id.toString(),
    email: invite.email,
    role: invite.role,
    createdAt: invite.createdAt,
    expiresAt: invite.expiresAt,
  }));
}
