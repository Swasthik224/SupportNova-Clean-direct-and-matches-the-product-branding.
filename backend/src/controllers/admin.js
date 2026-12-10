import { z } from 'zod';
import { User, Conversation, KnowledgeBase } from '../models/index.js';
import { bus } from '../services/socket/bus.js';
import { httpError } from '../utils/httpError.js';

const article = z.object({ title: z.string().trim().min(3).max(150), content: z.string().trim().min(10).max(50000) });

export const listArticles = async (req, res) => res.json(await KnowledgeBase.find().sort('-createdAt'));
export const addArticle = async (req, res) => res.status(201).json(await KnowledgeBase.create(article.parse(req.body)));
export async function removeArticle(req, res) {
  await KnowledgeBase.findByIdAndDelete(req.params.id);
  res.status(204).end();
}
export const listUsers = async (req, res) => res.json(await User.find().sort('-createdAt'));
export async function updateUser(req, res) {
  const data = z.object({ role: z.enum(['customer', 'admin', 'superadmin']), active: z.boolean() }).partial().strict().parse(req.body);
  if (req.params.id === req.user.id) throw httpError(400, 'You cannot change your own account');
  const user = await User.findByIdAndUpdate(req.params.id, data, { new: true });
  if (!user) throw httpError(404, 'User not found');
  bus.io.in(`user:${user.id}`).disconnectSockets(); // drop old permissions at once
  res.json(user);
}
export async function analytics(req, res) {
  const [total, resolved, aiResolved, escalated, waiting, users] = await Promise.all([
    Conversation.countDocuments(),
    Conversation.countDocuments({ status: 'resolved' }),
    Conversation.countDocuments({ status: 'resolved', assignedTo: null }),
    Conversation.countDocuments({ escalationReason: { $ne: null } }),
    Conversation.countDocuments({ status: 'waiting' }),
    User.countDocuments(),
  ]);
  res.json({
    'Total conversations': total, Resolved: resolved,
    'Resolution rate': `${total ? Math.round((resolved / total) * 100) : 0}%`,
    'Resolved without a human': aiResolved, Escalated: escalated, 'Waiting for an agent': waiting, Users: users,
  });
}
