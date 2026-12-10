import { createContext, useCallback, useEffect, useState } from 'react';
import authService from '../services/authService.js';
import firebaseAuth from '../services/firebaseAuth.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('tf_user')); } catch { return null; }
  });
  const [token, setToken] = useState(() => localStorage.getItem('tf_token'));
  const [refresh, setRefresh] = useState(() => localStorage.getItem('tf_refresh'));

  const save = useCallback((tok, u, refreshTok) => {
    const rt = refreshTok || localStorage.getItem('tf_refresh');
    setToken(tok); setUser(u); setRefresh(rt);
    localStorage.setItem('tf_token', tok);
    localStorage.setItem('tf_user', JSON.stringify(u));
    if (rt) localStorage.setItem('tf_refresh', rt);
    else localStorage.removeItem('tf_refresh');
  }, []);

  const logout = useCallback(async () => {
    try { await authService.logout(localStorage.getItem('tf_refresh')); }
    catch { }
    try { await firebaseAuth.logout(); }
    catch { }
    setToken(null); setUser(null); setRefresh(null);
    localStorage.removeItem('tf_token');
    localStorage.removeItem('tf_refresh');
    localStorage.removeItem('tf_user');
  }, []);

  useEffect(() => {
    if (token && !user) authService.me().then((r) => setUser(r.data)).catch(logout);
  }, [token, user, logout]);

  return (
    <AuthContext.Provider value={{ user, token, refresh, isOwner: ['owner', 'admin'].includes(user?.role), save, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}
