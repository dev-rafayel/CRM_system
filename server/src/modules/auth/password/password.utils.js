import crypto from 'crypto';

export function normalizeEmail(email) {
  return email.toLowerCase().trim();
}

export function hashCode(code, email) {
  return crypto.createHash('sha256').update(`${code}:${email}`).digest('hex');
}

export function generateCode() {
  return String(crypto.randomInt(100000, 1000000));
}
