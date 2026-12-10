export const statusText = { ai: 'AI handling', waiting: 'Needs a human', human: 'With an agent', resolved: 'Resolved' };

export default function ConversationList({ items, activeId, onSelect, loading, showCustomer }) {
  return (
    <ul className="panel max-h-48 overflow-y-auto md:max-h-none">
      {loading && <li className="p-4">Loading conversations…</li>}
      {!loading && !items.length && <li className="p-4">No conversations yet.</li>}
      {items.map((c) => (
        <li key={c._id}>
          <button onClick={() => onSelect(c._id)} className={`w-full border-b border-line p-3 text-left ${c._id === activeId ? 'bg-mist' : ''}`}>
            <span className="block truncate font-semibold">{showCustomer ? c.customer?.name : c.title}</span>
            {showCustomer && <span className="block truncate text-sm">{c.title}</span>}
            <span className={`mt-1 inline-block rounded px-2 text-xs ${c.status === 'waiting' ? 'bg-nova' : 'bg-line'}`}>{statusText[c.status]}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
