import { z } from 'zod';
import { Conversation, Message } from '../models/index.js';
import { addMessage } from '../services/conversation.js';
import { emitConversation } from '../services/socket/bus.js';
import { httpError } from '../utils/httpError.js';

const mine = (user) => (user.role === 'customer' ? { customer: user._id } : {});
// A support admin cannot act on a colleague's chat; the super admin can.
const free = (user) => (user.role === 'superadmin' ? {} : { assignedTo: { $in: [null, user._id] } });

async function change(res, filter, update, afterUpdate) {
  const conv = await Conversation.findOneAndUpdate(filter, update, { returnDocument: 'after' });
  if (!conv) throw httpError(409, 'This action is no longer available for the conversation');
  if (afterUpdate) await afterUpdate(conv);
  await emitConversation(conv);
  res.json(conv);
  return conv;
}

export async function list(req, res) {
  res.json(
    await Conversation.find(mine(req.user))
      .sort('-updatedAt')
      .limit(200)
      .populate('customer', 'name email')
      .populate('assignedTo', 'name')
      .select(req.user.role === 'customer' ? '-escalationReason' : '')
  );
}

export async function messages(req, res) {
  const customer = req.user.role === 'customer';
  if (!(await Conversation.exists({ _id: req.params.id, ...mine(req.user) }))) {
    throw httpError(404, 'Conversation not found');
  }
  res.json(
    await Message.find({ conversation: req.params.id, ...(customer && { internal: false }) })
      .sort('createdAt')
      .select(customer ? '-trace' : '')
  );
}

export async function escalate(req, res) {
  await change(
    res,
    { _id: req.params.id, customer: req.user._id, status: 'ai' },
    { status: 'waiting', escalationReason: 'Customer asked for a human' },
    (conv) =>
      addMessage(conv, {
        sender: 'ai',
        content: 'A human agent has been requested. Please stay in this chat.',
      })
  );
}

export const takeover = (req, res) =>
  change(
    res,
    { _id: req.params.id, status: { $ne: 'resolved' }, ...free(req.user) },
    { status: 'human', assignedTo: req.user._id }
  );

export const resolve = (req, res) =>
  change(
    res,
    { _id: req.params.id, status: { $ne: 'resolved' }, ...free(req.user) },
    { status: 'resolved' }
  );

export async function note(req, res) {
  const { content } = z.object({ content: z.string().trim().min(1).max(2000) }).parse(req.body);
  const conv = await Conversation.findById(req.params.id);
  if (!conv) throw httpError(404, 'Conversation not found');
  await addMessage(conv, { sender: 'agent', author: req.user._id, content, internal: true });
  res.status(201).end();
}