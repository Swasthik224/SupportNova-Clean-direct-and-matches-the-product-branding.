import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import { httpError } from '../utils/httpError.js';

export async function userFromToken(token) {
  let id;
  try { ({ id } = jwt.verify(token, process.env.JWT_SECRET)); } catch { throw httpError(401, 'Please sign in again'); }
  const user = await User.findById(id);
  if (!user?.active) throw httpError(401, 'Account unavailable');
  return user;
}
export const auth = async (req, res, next) => {
  req.user = await userFromToken(req.headers.authorization?.split(' ')[1]);
  next();
};
export const allow = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) throw httpError(403, 'You do not have access to this');
  next();
};
