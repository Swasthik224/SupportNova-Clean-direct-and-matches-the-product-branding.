import { z } from 'zod';
import { askJSON } from './llm.js';
import { KnowledgeBase } from '../../models/index.js';

const intentSchema = z.object({
  intent: z.enum(['greeting', 'question', 'complaint', 'billing', 'technical', 'other']),
  sentiment: z.enum(['positive', 'neutral', 'angry']),
  wantsHuman: z.boolean(),
});

export function classifyIntent(history) {
  const text = history.at(-1)?.content || '';
  return askJSON(intentSchema, [
    { role: 'system', content: 'Classify the latest customer message. Reply as JSON: {"intent":"greeting|question|complaint|billing|technical|other","sentiment":"positive|neutral|angry","wantsHuman":boolean}' },
    ...history,
  ], {
    intent: /^(hi|hello|hey)\b/i.test(text) ? 'greeting' : /refund|bill|payment|charge/i.test(text) ? 'billing' : 'question',
    sentiment: /angry|worst|terrible|useless/i.test(text) ? 'angry' : 'neutral',
    wantsHuman: /\b(human|real person|live agent|representative)\b/i.test(text),
  });
}

export const retrieveKnowledge = (query) =>
  KnowledgeBase.find({ $text: { $search: query } }, { score: { $meta: 'textScore' } })
    .sort({ score: { $meta: 'textScore' } }).limit(3).lean();

export function generateResponse(history, intent, docs) {
  const context = docs.map((d) => `## ${d.title}\n${d.content.slice(0, 3000)}`).join('\n\n') || 'No matching articles.';
  const fallback = intent === 'greeting'
    ? { reply: 'Hello! How can I help you today?', answered: true }
    : docs.length ? { reply: docs[0].content.slice(0, 1500), answered: true }
    : { reply: 'I could not find an answer to that.', answered: false };
  return askJSON(z.object({ reply: z.string().min(1), answered: z.boolean() }), [
    { role: 'system', content: `You are SupportNova's support agent. Be concise and polite. State company facts only from the knowledge below; never invent policies. Reply as JSON: {"reply":string,"answered":boolean}. Set answered=false if the knowledge cannot resolve the request.\n\nKnowledge:\n${context}` },
    ...history,
  ], fallback);
}

export function decideEscalation({ wantsHuman, sentiment }, { answered }) {
  if (wantsHuman) return 'Customer asked for a human';
  if (sentiment === 'angry') return 'Customer appears upset';
  if (!answered) return 'Knowledge base could not answer';
  return null;
}
