import { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function Manage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [form, setForm] = useState({ title: '', content: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => Promise.all([api('/analytics'), api('/knowledge'), api('/users')])
    .then(([stats, articles, users]) => setData({ stats, articles, users })).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const run = async (...args) => {
    setBusy(true); setError('');
    try { await api(...args); await load(); return true; }
    catch (e) { setError(e.message); return false; }
    finally { setBusy(false); }
  };
  const upload = async (e) => {
    const file = e.target.files[0];
    if (file) setForm({ title: file.name.replace(/\.\w+$/, ''), content: await file.text() });
  };
  const add = async (e) => {
    e.preventDefault();
    if (await run('/knowledge', 'POST', form)) setForm({ title: '', content: '' });
  };
  if (!data) return <p className="p-4">{error || 'Loading…'}</p>;

  return (
    <div className="mx-auto h-full max-w-4xl space-y-4 overflow-y-auto">
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {Object.entries(data.stats).map(([k, v]) => <div key={k} className="panel p-3"><dt className="text-sm">{k}</dt><dd className="text-2xl font-extrabold">{v}</dd></div>)}
      </dl>
      <section className="panel space-y-2 p-4">
        <h2 className="text-xl font-extrabold">Knowledge base</h2>
        <form onSubmit={add} className="space-y-2">
          <label className="block text-sm">Upload a .txt or .md file, or type below <input type="file" accept=".txt,.md" onChange={upload} /></label>
          <input className="field" placeholder="Title or FAQ question" required minLength={3} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <textarea className="field" rows={4} placeholder="Answer or article text" required minLength={10} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
          <button className="btn" disabled={busy}>Add article</button>
        </form>
        {data.articles.map((a) => (
          <div key={a._id} className="flex justify-between gap-2 border-t border-line pt-2">
            <span>{a.title}</span>
            <button className="btn-alt" disabled={busy} onClick={() => run(`/knowledge/${a._id}`, 'DELETE')}>Delete</button>
          </div>
        ))}
      </section>
      <section className="panel space-y-2 p-4">
        <h2 className="text-xl font-extrabold">Users</h2>
        {data.users.map((u) => (
          <div key={u._id} className="flex flex-wrap items-center gap-2 border-t border-line pt-2">
            <span className="mr-auto break-all">{u.name} ({u.email})</span>
            <select aria-label={`Role for ${u.name}`} className="rounded border border-line p-1" value={u.role} disabled={busy || u._id === user._id}
              onChange={(e) => run(`/users/${u._id}`, 'PATCH', { role: e.target.value })}>
              <option value="customer">Customer</option><option value="admin">Support Admin</option><option value="superadmin">Super Admin</option>
            </select>
            <button className="btn-alt" disabled={busy || u._id === user._id} onClick={() => run(`/users/${u._id}`, 'PATCH', { active: !u.active })}>{u.active ? 'Deactivate' : 'Activate'}</button>
          </div>
        ))}
      </section>
    </div>
  );
}
