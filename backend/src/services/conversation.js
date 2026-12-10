import { z } from 'zod';
import { Conversation, Message } from '../models/index.js';
import { emitConversation, emitMessage } from './socket/bus.js';
import { enqueue } from './ai/pipeline.js';
import { httpError } from '../utils/httpError.js';

const input = z.object({
  conversationId: z.string().regex(/^[a-f\d]{24}$/i).nullish(),
  content: z.string().trim().min(1).max(2000),
});

export async function addMessage(conv, data) {
  const message = await Message.create({ ...data, conversation: conv._id });
  await Conversation.updateOne({ _id: conv._id }, { updatedAt: new Date() });
  emitMessage(conv.customer._id ?? conv.customer, message);
}

export async function sendMessage(user, payload) {
  const { conversationId, content } = input.parse(payload);
  const isCustomer = user.role === 'customer';
  let conv;
  if (conversationId) {
    conv = await Conversation.findOne({ _id: conversationId, ...(isCustomer && { customer: user._id }) });
  } else if (isCustomer) {
    conv = await Conversation.create({ customer: user._id, title: content.slice(0, 60) });
    await emitConversation(conv);
  }
  if (!conv) throw httpError(404, 'Conversation not found');
  if (conv.status === 'resolved') throw httpError(400, 'This conversation is resolved. Start a new one.');
  const owner = conv.assignedTo?._id ?? conv.assignedTo;
  if (!isCustomer && (conv.status !== 'human' || String(owner) !== user.id)) throw httpError(403, 'Take over the conversation first');

  await addMessage(conv, { sender: isCustomer ? 'customer' : 'agent', author: user._id, content });
  const id = String(conv._id);
  if (isCustomer && conv.status === 'ai') enqueue(id, content);
  return id;
}
