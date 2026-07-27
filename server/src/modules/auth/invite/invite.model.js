import mongoose from 'mongoose';

const { Schema } = mongoose;

const INVITE_TTL_MS = 48 * 60 * 60 * 1000;

const inviteSchema = new Schema({});

inviteSchema.statics.defaultExpiresAt = function defaultExpiresAt() {
  return new Date(Date.now() + INVITE_TTL_MS);
};

export default mongoose.model('Invite', inviteSchema);
