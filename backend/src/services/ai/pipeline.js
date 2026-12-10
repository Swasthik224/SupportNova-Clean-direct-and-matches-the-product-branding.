import { Conversation, Message } from '../../models/index.js';
import { bus, emitConversation } from '../socket/bus.js';
import { addMessage } from '../conversation.js';
import * as agents from './agents.js';

const queues = new Map(); // one AI run at a time per conversation

export function enqueue(id, content) {
  const key = String(id);
  const job = (queues.get(key) || Promise.resolve())
    .then(() => run(key, content))
    .catch((e) => console.error(e));
  queues.set(key, job);
  job.finally(() => queues.get(key) === job && queues.delete(key));
}

async function run(id, content) {
  const conv = await Conversation.findById(id);
  if (conv?.status !== 'ai') return;
  const trace = [];
  const step = (agent, detail) => {
    trace.push({ agent, detail });
    bus.io.to('staff').emit('agent:step', { conversationId: id, agent, detail });
  };
  const typing = (on) => bus.io.to(`user:${conv.customer}`).emit('ai:typing', { conversationId: id, on });

  typing(true);
  try {
    const recent = await Message.find({ conversation: id, internal: false }).sort({ createdAt: -1 }).limit(8).lean();
    const history = recent.reverse().map((m) => ({ role: m.sender === 'customer' ? 'user' : 'assistant', content: m.content }));

    step('Intent Classifier', 'Reading the message');
    const intent = await agents.classifyIntent(history);
    step('Intent Classifier', `${intent.intent}, ${intent.sentiment}${intent.offline ? ' (rule-based)' : ''}`);

    step('Knowledge Retrieval', 'Searching articles');
    const docs = await agents.retrieveKnowledge(content);
    step('Knowledge Retrieval', docs.map((d) => d.title).join(', ') || 'No match');

    step('Response Generation', 'Drafting a reply');
    const result = await agents.generateResponse(history, intent.intent, docs);
    step('Response Generation', result.answered ? 'Answer ready' : 'Cannot answer confidently');

    const reason = agents.decideEscalation(intent, result);
    step('Escalation', reason ? `Escalating: ${reason}` : 'No escalation needed');

    // Atomic check: drop the draft if a human took over while we were working.
    const fresh = await Conversation.findOneAndUpdate(
      { _id: id, status: 'ai' },
      { intent: intent.intent, ...(reason && { status: 'waiting', escalationReason: reason }) },
      { returnDocument: 'after' },
    );
    if (!fresh) return;
    const reply = reason ? `${result.reply}\n\nI have asked a human agent to join this chat.` : result.reply;
    await addMessage(fresh, { sender: 'ai', content: reply, trace });
    await emitConversation(fresh);
  } finally {
    typing(false);
  }
}