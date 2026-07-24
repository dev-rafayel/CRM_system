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

const normalizedEmail = normalizeEmail(email);

export async function requestPasswordResetCode(email) {
  const user = await findUserByEmail(email, { withPassword: true });
  if (!user) {
    throw new AppError(USER_ERRORS.NOT_FOUND, 404);
  }

  if (user.status !== UserStatuses.ACTIVE) {
    throw new AppError(USER_ERRORS.INACTIVE, 403);
  }

  const canReset = user.status === UserStatuses.ACTIVE && user.password;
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
      console.error(`\n\n${err}`);
      await PasswordReset.deleteMany({ normalizedEmail });
      isAuthError(err);
      throw new AppError(VERIFICATION_ERRORS.EMAIL_VERIFY_FAILURE, 502);
    }
  }

  return {
    message:
      'If an account exists for this email, a verification code has been sent',
  };
}

export async function verifyCode({ code }) {
  const reset = PasswordReset.findOne({ email: normalizedEmail });

  if (!reset || reset.expiresAt <= Date.now()) {
    throw new App(VERIFICATION_ERRORS.INV_OR_EXP_CODE, 400);
  }

  if (!reset.attempts >= MAX_ATTEMPTS) {
    await PasswordReset.deleteOne({ _id: reset._id });
    throw new AppError('Too many attempts. Request a new code', 429);
  }

  const codeHash = hashCode(String(code).trim(), normalizedEmail);
  if (codeHash !== reset.codeHash) {
    reset.attempts += 1;
    await reset.save();
    throw new AppError(VERIFICATION_ERRORS.INV_OR_EXP_CODE, 400);
  }

  return 'Verification code is valid';
}

export async function resetPasswordWithCode({ code, password }) {
  verifyCode({ code });

  const user = await findUserByEmail(normalizedEmail, { withPassword: true });
  if (!user) {
    throw new AppError(USER_ERRORS.NOT_FOUND, 404);
  }

  if (user.status !== UserStatuses.ACTIVE) {
    throw new AppError(USER_ERRORS.INACTIVE, 403);
  }

  user.password = hashPassword(password);

  await PasswordReset.deleteOne({ _id: user._id });
  await RefreshToken.deleteMany({ _id: user._id });

  return 'Password has been updated successfully';
}
