import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { api, BASE } from '../services/api.js';

const merge = (a, b) => [...new Map([...a, ...b].map((x) => [x._id, x])).values()]
  .sort((x, y) => x.createdAt.localeCompare(y.createdAt));

/** All real-time conversation state, shared by the customer and staff screens. */
export function useSupport() {
  const [list, setList] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [live, setLive] = useState({});
  const [typing, setTyping] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sync, setSync] = useState(0); // bumps on every (re)connect
  const socket = useRef(null);
  const current = useRef(null);
  current.current = activeId;
  const fail = (e) => setError(e.message);

  useEffect(() => {
    const s = (socket.current = io(BASE, { auth: { token: localStorage.getItem('token') } }));
    s.on('connect', () => { setError(''); setSync((n) => n + 1); });
    s.on('connect_error', () => setError('Live connection failed. Check that the server is running.'));
    s.on('disconnect', (why) => why === 'io server disconnect' && setError('Your access changed. Reload the page.'));
    s.on('conversation:update', (c) => setList((l) => {
      const old = l.find((x) => x._id === c._id);
      return [{ ...old, ...c }, ...l.filter((x) => x._id !== c._id)];
    }));
    s.on('message:new', (m) => {
      if (m.conversation === current.current) setMessages((x) => merge(x, [m]));
      if (m.sender === 'ai') setLive((x) => ({ ...x, [m.conversation]: [] }));
    });
    s.on('agent:step', ({ conversationId: id, ...step }) => setLive((x) => ({ ...x, [id]: [...(x[id] || []), step] })));
    s.on('ai:typing', ({ conversationId: id, on }) => setTyping((x) => ({ ...x, [id]: on })));
    return () => s.disconnect();
  }, []);

  useEffect(() => { api('/conversations').then(setList).catch(fail).finally(() => setLoading(false)); }, [sync]);
  useEffect(() => {
    if (!activeId) return;
    let stale = false;
    api(`/conversations/${activeId}/messages`).then((d) => !stale && setMessages((x) => merge(x, d))).catch(fail);
    return () => { stale = true; };
  }, [activeId, sync]);

  const select = (id) => {
    if (id === current.current) return;
    current.current = id; setActiveId(id); setMessages([]); setError('');
  };
  const send = async (content) => {
    try {
      const res = await socket.current.timeout(8000).emitWithAck('message:send', { conversationId: activeId, content });
      if (res.error) throw new Error(res.error);
      setError(''); select(res.conversationId);
      return true;
    } catch (e) { fail(e); return false; }
  };
  const act = (action, body) => api(`/conversations/${activeId}/${action}`, 'POST', body).then(() => true).catch((e) => { fail(e); return false; });

  return { list, active: list.find((c) => c._id === activeId), activeId, select, messages, send, act, loading, error,
    live: live[activeId] || [], typing: typing[activeId] };
}
