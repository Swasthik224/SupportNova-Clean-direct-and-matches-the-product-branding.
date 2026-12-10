import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { User } from '../models/index.js';
import { httpError } from '../utils/httpError.js';

const login = z.object({ email: z.string().email().toLowerCase(), password: z.string().min(8).max(72) });
const signup = login.extend({ name: z.string().trim().min(2).max(60) });
const session = (u) => ({
  token: jwt.sign({ id: u.id }, process.env.JWT_SECRET, { expiresIn: '1d' }),
  user: { _id: u.id, name: u.name, email: u.email, role: u.role },
});

export async function register(req, res) {
  const { password, ...data } = signup.parse(req.body);
  const user = await User.create({ ...data, password: await bcrypt.hash(password, 12) });
  res.status(201).json(session(user));
}
export async function signIn(req, res) {
  const { email, password } = login.parse(req.body);
  const user = await User.findOne({ email }).select('+password');
  if (!user?.active || !(await bcrypt.compare(password, user.password))) throw httpError(401, 'Wrong email or password');
  res.json(session(user));
}
export const me = (req, res) => res.json(session(req.user));
