import { useEffect, useRef, useState } from 'react';
import Trace from './Trace.jsx';

export default function ChatWindow({ messages, own, onSend, disabled, hint, typing, live = [], staff }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const end = useRef(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [messages.length, live.length, typing]);

  const submit = async (e) => {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    if (await onSend(text)) setText('');
    setBusy(false);
  };
  const who = { customer: 'Customer', ai: 'AI agent', agent: 'Support agent' };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {!messages.length && <p className="text-center">{hint}</p>}
        {messages.map((m) => (
          <div key={m._id} className={`max-w-[85%] ${m.sender === own ? 'ml-auto' : ''}`}>
            <div className="text-xs opacity-70">{m.internal ? 'Internal note' : who[m.sender]}</div>
            <p className={`whitespace-pre-wrap break-words rounded-xl px-3 py-2 ${m.internal ? 'border border-dashed border-nova' : m.sender === own ? 'bg-ink text-white' : 'bg-mist'}`}>{m.content}</p>
            {staff && m.trace?.length > 0 && <details className="text-xs"><summary>Agent reasoning</summary><Trace steps={m.trace} /></details>}
          </div>
        ))}
        {staff && live.length > 0 && <Trace steps={live} />}
        {typing && <p role="status" className="animate-pulse text-sm">AI agents are working…</p>}
        <div ref={end} />
      </div>
      <form onSubmit={submit} className="flex gap-2 border-t border-line p-3">
        <input className="field" aria-label="Message" maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} disabled={disabled} placeholder="Type a message" />
        <button className="btn" disabled={disabled || busy}>{busy ? 'Sending…' : 'Send'}</button>
      </form>
    </div>
  );
}
