import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api.js';

const Ctx = createContext();
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const logout = () => { localStorage.removeItem('token'); setUser(null); };
  const signIn = async (path, body) => {
    const data = await api(`/auth/${path}`, 'POST', body);
    localStorage.setItem('token', data.token);
    setUser(data.user);
  };
  useEffect(() => {
    if (!localStorage.getItem('token')) return setReady(true);
    api('/auth/me').then((d) => setUser(d.user)).catch(logout).finally(() => setReady(true));
  }, []);
  return <Ctx.Provider value={{ user, ready, signIn, logout }}>{children}</Ctx.Provider>;
}
