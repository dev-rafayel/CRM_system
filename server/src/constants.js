export const TOKEN_ERRORS = {
  access: {
    EXPIRED: 'Access token is expired',
    INVALID: 'Invalid access token',
    REQUIRED: 'Access token is required',
    MISSING: 'No token provided',
    MALFORMED: 'Access token is malformed',
  },
  refresh: {
    INV_OR_EXP: 'Invalid or expired refresh',
    INVALID: 'Invalid refresh token',
    EXPIRED: 'Refresh token is expired',
    NOT_FOUND: 'Refresh token revoked or not found',
  },
};

export const RoleNames = {
  ADMIN: 'admin',
  STAFF: 'staff',
};

export const RoleNamesArray = Object.values(RoleNames);

export const UserStatuses = {
  INVITED: 'invited',
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  SUSPENDED: 'suspended',
  ARCHIVED: 'archived',
};

export const UserStatusesArray = Object.values(UserStatuses);

export const VERIFICATION_ERRORS = {
  WRONG_CREDENTIALS: 'Check the information you have provided for accuracy',
  EMAIL_VERIFY_FAILURE:
    'Failed to send verification email. Check mail settings and try again',
  INV_OR_EXP_CODE: 'Invalid or expired verification code',
};

export const PASSWORD_ERRORS = {
  INVALID: 'Check the information you have provided for accuracy',
  MISSING_PASSWORD: 'Password not set. Please enter a password',
};

export const USER_ERRORS = {
  NOT_FOUND: 'User not found',
  INACTIVE: 'User is not active',
};

export const DB_ERRORS = {
  ECONNREFUSED: {
    status: 503,
    message:
      "We're having trouble connecting to our database right now. Please try again in a few moments.",
  },
  ETIMEDOUT: {
    status: 504,
    message: 'Your request took too long to process. Please try again.',
  },
};

export const INVITATION_ERRORS = {
  INV_OR_EXP: 'Invalid or expired invitation',
  EMAIL: 'Failed to send invitation email. Please check mail settings and try again',
  MISSING_PASSWORD: 'Password not set. Complete your invite first',
  USER_EXISTS: 'User with such email already exists',
  USED: 'This invitation has already been used',
};

export const USER_PROFILE_IMAGE = null;
