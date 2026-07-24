import { generateCode, hashCode, normalizeEmail } from './password.utils.js';
import PasswordReset, { MAX_ATTEMPTS } from './password-reset.model.js';
import RefreshToken from '../auth.model.js';
import { findUserByEmail } from '../../users/users.service.js';
import {
  VERIFICATION_ERRORS,
  UserStatuses,
  USER_ERRORS,
} from '../../../constants.js';
import { AppError } from '../../../utils/AppError.js';
import { sendPasswordResetEmail } from '../../email/email.service.js';
import { isAuthError } from '../auth.utils.js';
import { hashPassword } from '../../users/users.utils.js';

async function findValidReset(normalizedEmail) {
  const reset = await PasswordReset.findOne({ email: normalizedEmail });

  if (!reset || reset.expiresAt <= new Date()) {
    throw new AppError(VERIFICATION_ERRORS.INV_OR_EXP_CODE, 400);
  }

  if (reset.attempts >= MAX_ATTEMPTS) {
    await PasswordReset.deleteOne({ _id: reset._id });
    throw new AppError('Too many attempts. Request a new code', 429);
  }

  return reset;
}

async function assertValidCode(reset, code, normalizedEmail) {
  const codeHash = hashCode(String(code).trim(), normalizedEmail);
  if (codeHash !== reset.codeHash) {
    reset.attempts += 1;
    await reset.save();
    throw new AppError(VERIFICATION_ERRORS.INV_OR_EXP_CODE, 400);
  }
}

export async function requestPasswordResetCode(email) {
  const normalizedEmail = normalizeEmail(email);
  const user = await findUserByEmail(normalizedEmail, { withPassword: true });

  // Avoid leaking whether the account exists
  const canReset = user && user.status === UserStatuses.ACTIVE && user.password;

  if (canReset) {
    const code = generateCode();
    await PasswordReset.deleteMany({ email: normalizedEmail });
    await PasswordReset.create({
      email: normalizedEmail,
      codeHash: hashCode(code, normalizedEmail),
      expiresAt: PasswordReset.defaultExpiresAt(),
    });

    try {
      await sendPasswordResetEmail({ to: normalizedEmail, code });
    } catch (err) {
      console.error(err);
      await PasswordReset.deleteMany({ email: normalizedEmail });
      isAuthError(err);
      throw new AppError(VERIFICATION_ERRORS.EMAIL_VERIFY_FAILURE, 502);
    }
  }

  return {
    message:
      'If an account exists for this email, a verification code has been sent',
  };
}

export async function verifyCode({ email, code }) {
  const normalizedEmail = normalizeEmail(email);
  const reset = await findValidReset(normalizedEmail);
  await assertValidCode(reset, code, normalizedEmail);

  return { message: 'Verification code is valid' };
}

export async function resetPasswordWithCode({ email, code, password }) {
  const normalizedEmail = normalizeEmail(email);
  const reset = await findValidReset(normalizedEmail);
  await assertValidCode(reset, code, normalizedEmail);

  const user = await findUserByEmail(normalizedEmail, { withPassword: true });
  if (!user || user.status !== UserStatuses.ACTIVE) {
    await PasswordReset.deleteOne({ _id: reset._id });
    throw new AppError(USER_ERRORS.INACTIVE, 403);
  }

  user.password = await hashPassword(password);
  await user.save();
  await PasswordReset.deleteOne({ _id: reset._id });
  await RefreshToken.deleteMany({ user: user._id });

  return { message: 'Password has been updated successfully' };
}
