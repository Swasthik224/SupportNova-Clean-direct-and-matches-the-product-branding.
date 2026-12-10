import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Auth() {
  const { signIn } = useAuth();
  const [isNew, setNew] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try { await signIn(isNew ? 'register' : 'login', Object.fromEntries(new FormData(e.target))); }
    catch (err) { setError(err.message); setBusy(false); }
  };
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <form onSubmit={submit} className="panel w-full max-w-sm space-y-3 p-6">
        <h1 className="text-3xl font-extrabold">SupportNova</h1>
        <p>{isNew ? 'Create a customer account.' : 'Sign in to continue.'}</p>
        {isNew && <input className="field" name="name" placeholder="Name" required minLength={2} />}
        <input className="field" name="email" type="email" placeholder="Email" required />
        <input className="field" name="password" type="password" placeholder="Password (8+ characters)" required minLength={8} />
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? 'Please wait…' : isNew ? 'Create account' : 'Sign in'}</button>
        <button type="button" className="underline" onClick={() => setNew(!isNew)}>{isNew ? 'I already have an account' : 'Create an account'}</button>
      </form>
    </main>
  );
}
