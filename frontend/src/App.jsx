import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Auth from './pages/Auth.jsx';
import Chat from './pages/Chat.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Manage from './pages/Manage.jsx';

export default function App() {
  const { user, ready, logout } = useAuth();

  if (!ready) {
    return <p className="p-8">Loading…</p>;
  }

  if (!user) {
    return <Auth />;
  }

  const isCustomer = user.role === 'customer';
  const isSuperAdmin = user.role === 'superadmin';
  const home = isCustomer ? '/chat' : '/dashboard';

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center gap-4 bg-ink px-4 py-3 text-white">
        <b className="text-lg font-extrabold">SupportNova</b>
        <nav className="flex gap-3">
          <NavLink to={home} className="aria-[current=page]:text-nova">
            {isCustomer ? 'Chat' : 'Live desk'}
          </NavLink>
          {isSuperAdmin && (
            <NavLink to="/manage" className="aria-[current=page]:text-nova">
              Manage
            </NavLink>
          )}
        </nav>
        <span className="ml-auto hidden sm:inline">
          {user.name} ({user.role})
        </span>
        <button
          type="button"
          onClick={logout}
          className="ml-auto underline sm:ml-0"
        >
          Sign out
        </button>
      </header>

      <main className="min-h-0 flex-1 p-3">
        <Routes>
          <Route path="/chat" element={<Chat />} />
          <Route path="/dashboard" element={<Dashboard />} />
          {isSuperAdmin && <Route path="/manage" element={<Manage />} />}
          <Route path="*" element={<Navigate to={home} replace />} />
        </Routes>
      </main>
    </div>
  );
}