import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name });
const opts = { timestamps: true };

export const User = model('User', new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['customer', 'admin', 'superadmin'], default: 'customer' },
  active: { type: Boolean, default: true },
}, opts));

export const Conversation = model('Conversation', new Schema({
  customer: { ...ref('User'), required: true, index: true },
  title: String,
  status: { type: String, enum: ['ai', 'waiting', 'human', 'resolved'], default: 'ai' },
  assignedTo: ref('User'),
  intent: String,
  escalationReason: String,
}, opts));

export const Message = model('Message', new Schema({
  conversation: { ...ref('Conversation'), required: true, index: true },
  sender: { type: String, enum: ['customer', 'ai', 'agent'], required: true },
  author: ref('User'),
  content: { type: String, required: true },
  internal: { type: Boolean, default: false }, // staff-only note
  trace: [{ _id: false, agent: String, detail: String }],
}, opts));

const kb = new Schema({ title: { type: String, required: true }, content: { type: String, required: true } }, opts);
kb.index({ title: 'text', content: 'text' }, { weights: { title: 3 } });
export const KnowledgeBase = model('KnowledgeBase', kb);
