import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';
import { TOKEN_ERRORS } from '../../constants.js';

export function signAccessToken(payload) {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
  });
}

export function signRefreshToken(payload) {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN,
  });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.JWT_ACCESS_SECRET);
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, env.JWT_REFRESH_SECRET);
}

export function getTokenExpiryDate(token) {
  const decoded = jwt.decode(token);
  if (!decoded?.exp) {
    throw new AppError(TOKEN_ERRORS.access.INVALID, 401);
  }

  return new Date(decoded.exp * 1000);
}

export function isAuthError(err) {
  const isAuthError = err.code === 'EAUTH';
  if (isAuthError) {
    console.error(
      'Gmail rejected SMTP login. Use a Google App Password in SMTP_PASS',
    );
  }
}
