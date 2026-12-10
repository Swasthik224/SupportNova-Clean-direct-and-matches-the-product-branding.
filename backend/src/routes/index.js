import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { auth, allow } from '../middleware/auth.js';
import * as a from '../controllers/auth.js';
import * as c from '../controllers/conversations.js';
import * as admin from '../controllers/admin.js';

const router = Router();
const limit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30 });
const staff = allow('admin', 'superadmin');
const owner = allow('superadmin');

router.post('/auth/register', limit, a.register);
router.post('/auth/login', limit, a.signIn);
router.use(auth);
router.get('/auth/me', a.me);
router.get('/conversations', c.list);
router.get('/conversations/:id/messages', c.messages);
router.post('/conversations/:id/escalate', allow('customer'), c.escalate);
router.post('/conversations/:id/takeover', staff, c.takeover);
router.post('/conversations/:id/resolve', staff, c.resolve);
router.post('/conversations/:id/notes', staff, c.note);
router.get('/knowledge', owner, admin.listArticles);
router.post('/knowledge', owner, admin.addArticle);
router.delete('/knowledge/:id', owner, admin.removeArticle);
router.get('/users', owner, admin.listUsers);
router.patch('/users/:id', owner, admin.updateUser);
router.get('/analytics', owner, admin.analytics);
export default router;
