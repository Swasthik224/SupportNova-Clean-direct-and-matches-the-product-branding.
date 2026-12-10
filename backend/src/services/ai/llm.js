import OpenAI from 'openai';

const client = process.env.AI_API_KEY
  ? new OpenAI({ apiKey: process.env.AI_API_KEY, baseURL: process.env.AI_BASE_URL || undefined, timeout: 20000, maxRetries: 1 })
  : null;

/** Asks for JSON and validates it. Returns the fallback if there is no key or the call fails. */
export async function askJSON(schema, messages, fallback) {
  if (!client) return { ...fallback, offline: true };
  try {
    const res = await client.chat.completions.create({
      model: process.env.AI_MODEL, messages, temperature: 0.2, response_format: { type: 'json_object' },
    });
    return schema.parse(JSON.parse(res.choices[0].message.content));
  } catch (err) {
    console.error('AI call failed:', err.message);
    return { ...fallback, offline: true };
  }
}
