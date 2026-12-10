import { Server } from 'socket.io';
import { bus } from './bus.js';
import { userFromToken } from '../../middleware/auth.js';
import { sendMessage } from '../conversation.js';

export function initSocket(server) {
  const io = (bus.io = new Server(server, { cors: { origin: process.env.CLIENT_URL } }));
  io.use(async (socket, next) => {
    try { socket.user = await userFromToken(socket.handshake.auth.token); next(); }
    catch { next(new Error('Not authorised')); }
  });
  io.on('connection', (socket) => {
    socket.join(`user:${socket.user.id}`);
    if (socket.user.role !== 'customer') socket.join('staff');
    socket.on('message:send', async (payload, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {};
      try { reply({ conversationId: await sendMessage(socket.user, payload) }); }
      catch (err) {
        if (!err.status) console.error(err);
        reply({ error: err.status ? err.message : 'Could not send. Use 1 to 2000 characters.' });
      }
    });
  });
}
