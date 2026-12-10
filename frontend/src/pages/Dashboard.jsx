import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useSupport } from '../hooks/useSupport.js';
import ConversationList, { statusText } from '../components/ConversationList.jsx';
import ChatWindow from '../components/ChatWindow.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const s = useSupport();
  const [resolved, setResolved] = useState(false);
  const [note, setNote] = useState('');
  const c = s.active;
  const mine = c?.status === 'human' && c.assignedTo?._id === user._id;
  const locked = user.role !== 'superadmin' && c?.assignedTo && c.assignedTo._id !== user._id;
  const addNote = async (e) => {
    e.preventDefault();
    if (note.trim() && (await s.act('notes', { content: note }))) setNote('');
  };
  return (
    <div className="grid h-full grid-rows-[auto_1fr] gap-3 md:grid-cols-[20rem_1fr] md:grid-rows-1">
      <aside className="flex min-h-0 flex-col gap-2">
        <label><input type="checkbox" checked={resolved} onChange={(e) => setResolved(e.target.checked)} /> Show resolved</label>
        <ConversationList items={s.list.filter((x) => resolved || x.status !== 'resolved')} activeId={s.activeId} onSelect={s.select} loading={s.loading} showCustomer />
      </aside>
      <section className="panel flex min-h-0 flex-col">
        {s.error && <p role="alert" className="px-3 py-1 text-red-700">{s.error}</p>}
        {!c ? <p className="p-6">Select a conversation to watch it live.</p> : (
          <>
            <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
              <div className="mr-auto">
                <b>{c.customer?.name}</b>: {statusText[c.status]}{c.assignedTo && ` (${c.assignedTo.name})`}
                {c.escalationReason && <div className="text-sm">Escalation: {c.escalationReason}</div>}
              </div>
              {c.status !== 'resolved' && !locked && (
                <>
                  {!mine && <button className="btn" onClick={() => s.act('takeover')}>Take over</button>}
                  <button className="btn-alt" onClick={() => s.act('resolve')}>Mark resolved</button>
                </>
              )}
            </div>
            <ChatWindow key={s.activeId} own="agent" staff messages={s.messages} onSend={s.send} live={s.live} typing={s.typing} disabled={!mine} hint="No messages yet." />
            <form onSubmit={addNote} className="flex gap-2 border-t border-line p-3">
              <input className="field" aria-label="Internal note" maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Internal note (customers cannot see this)" />
              <button className="btn-alt">Add note</button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
