import crypto from 'crypto';
import User from '../users/users.model.js';
import RefreshToken from './auth.model.js';
import { AppError } from '../../utils/AppError.js';
import {
  signAccessToken,
  signRefreshToken,
  getTokenExpiryDate,
  verifyRefreshToken,
} from './auth.utils.js';
import { TOKEN_ERRORS, USER_ERRORS, UserStatuses } from '../../constants.js';
import { comparePassword, sanitizeUser } from '../users/users.utils.js';
import { findUserByEmail, findUserById } from '../users/users.service.js';
import { PASSWORD_ERRORS, VERIFICATION_ERRORS } from '../../constants.js';

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

async function saveRefreshToken(userId, token) {
  await RefreshToken.create({
    user: userId,
    tokenHash: hashToken(token),
    expiresAt: getTokenExpiryDate(token),
  });
}

async function issueTokenPair(user) {
  const payload = {
    sub: user._id.toString(),
    email: user.email,
    role: user.role,
  };

  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  await saveRefreshToken(user._id, refreshToken);
  // console.log(accessToken);
  // console.log('\n\n',refreshToken);
  return {
    accessToken,
    refreshToken,
    user: sanitizeUser(user),
  };
}

export async function login(email, password) {
  const user = await findUserByEmail(email, { withPassword: true });
  if (!user) {
    throw new AppError(VERIFICATION_ERRORS.WRONG_CREDENTIALS, 401);
  }
  if (user.status !== UserStatuses.ACTIVE) {
    console.log('status not ok')
    throw new AppError(`Account is ${user.status}`, 403);
  }
  
  if (!user.password) {
    throw new AppError(PASSWORD_ERRORS.MISSING_PASSWORD, 401);
  }
  const validPassword = await comparePassword(password, user.password);
  if (!validPassword) {
    throw new AppError(VERIFICATION_ERRORS.WRONG_CREDENTIALS, 401);
  }

  return await issueTokenPair(user);
}

export async function refresh(token) {
  try {
    verifyRefreshToken(token);
  } catch (error) {
    console.error(error.message);
    throw new AppError(TOKEN_ERRORS.refresh.INV_OR_EXP, 401);
  }

  const stored = await RefreshToken.findOne({ tokenHash: hashToken(token) });
  if (!stored) {
    throw new AppError(TOKEN_ERRORS.refresh.NOT_FOUND, 401);
  }

  await RefreshToken.deleteOne({ _id: stored._id });

  const user = await User.findById(stored.user);
  if (!user || user.status !== UserStatuses.ACTIVE) {
    throw new AppError(USER_ERRORS.INACTIVE, 422)    
  }

  return issueTokenPair(user);
}

export async function logout(token) {
  await RefreshToken.deleteOne({ tokenHash: hashToken(token) });
}