import { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      authAPI.getMe()
        .then(res => setUser(res.data))
        .catch(() => { logout(); })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [token]);

  const storeSession = (session) => {
    const { token: t, user: u } = session;
    localStorage.setItem('token', t);
    localStorage.setItem('user', JSON.stringify(u));
    setToken(t);
    setUser(u);
    return u;
  };

  const login = async (email, password) => {
    const res = await authAPI.login({ email, password });
    return storeSession(res.data);
  };

  const directLogin = async (userId) => {
    const res = await authAPI.directLogin({ userId });
    return storeSession(res.data);
  };

  const getDemoAccess = async () => {
    const res = await authAPI.getDemoAccess();
    return res.data;
  };

  const registerFirst = async (data) => {
    const res = await authAPI.registerFirst(data);
    return storeSession(res.data);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  };

  const hasRole = (...roles) => roles.includes(user?.role);

  return (
    <AuthContext.Provider value={{ user, token, loading, login, directLogin, getDemoAccess, registerFirst, logout, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
