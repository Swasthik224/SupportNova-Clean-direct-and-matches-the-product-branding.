// Holds the Socket.io server and decides who receives what.
export const bus = { io: null };

export async function emitConversation(conv) {
  await conv.populate([{ path: 'customer', select: 'name email' }, { path: 'assignedTo', select: 'name' }]);
  const full = conv.toObject();
  const { escalationReason, ...safe } = full;
  bus.io.to(`user:${full.customer._id}`).emit('conversation:update', safe);
  bus.io.to('staff').emit('conversation:update', full);
}
export function emitMessage(customerId, message) {
  const full = message.toObject();
  bus.io.to('staff').emit('message:new', full);
  const { trace, ...safe } = full;
  if (!full.internal) bus.io.to(`user:${customerId}`).emit('message:new', safe);
}
