import { useSupport } from '../hooks/useSupport.js';
import ConversationList, { statusText } from '../components/ConversationList.jsx';
import ChatWindow from '../components/ChatWindow.jsx';

export default function Chat() {
  const s = useSupport();
  return (
    <div className="grid h-full grid-rows-[auto_1fr] gap-3 md:grid-cols-[18rem_1fr] md:grid-rows-1">
      <aside className="flex min-h-0 flex-col gap-2">
        <button className="btn" onClick={() => s.select(null)}>Start new conversation</button>
        <ConversationList items={s.list} activeId={s.activeId} onSelect={s.select} loading={s.loading} />
      </aside>
      <section className="panel flex min-h-0 flex-col">
        <div className="flex items-center justify-between border-b border-line p-3">
          <b>{s.active ? statusText[s.active.status] : 'New conversation'}</b>
          {s.active?.status === 'ai' && <button className="btn-alt" onClick={() => s.act('escalate')}>Talk to a human</button>}
        </div>
        {s.error && <p role="alert" className="px-3 py-1 text-red-700">{s.error}</p>}
        <ChatWindow key={s.activeId} own="customer" messages={s.messages} onSend={s.send} typing={s.typing}
          disabled={s.active?.status === 'resolved'} hint="Ask a question to get started." />
      </section>
    </div>
  );
}
