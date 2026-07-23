import mongoose from 'mongoose';

const { Schema } = mongoose;

const RESET_CODE_TTL_MS = 2 * 60 * 1000;
const MAX_ATTEMPTS = 5;

const passwordResetSchema = new Schema({});

passwordResetSchema.statics.defaultExpiresAt = function defaultExpiresAt() {
  return new Date(Date.now() + RESET_CODE_TTL_MS);
};

export { RESET_CODE_TTL_MS, MAX_ATTEMPTS };
