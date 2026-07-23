import { AppError } from '../../utils/AppError.js';
import { verifyAccessToken } from './auth.utils.js';
import { TOKEN_ERRORS } from '../../constants.js';

export function authenticate(req, _res, next) {
  const header = req.headers.authorization;

  if (!header?.startsWith('Bearer ')) {
    return next(new AppError(TOKEN_ERRORS.access.REQUIRED, 401));
  }

  const token = header.slice(7);

  try {
    const payload = verifyAccessToken(token);
    req.user = {
      id: payload.sub,
      role: payload.role,
      email: payload.email,
    };
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(new AppError(TOKEN_ERRORS.access.EXPIRED, 401));
    }
    return next(new AppError(TOKEN_ERRORS.access.INVALID, 401));
  }
}

export function authorize(...roles) {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new AppError('Forbidden', 403));
    }
    next();
  };
}
