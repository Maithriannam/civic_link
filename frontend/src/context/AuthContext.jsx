import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('gramaconnect_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const refreshUnreadCount = useCallback(async () => {
    const token = localStorage.getItem('gramaconnect_token');
    if (!token) {
      setUnreadNotifications(0);
      return;
    }
    try {
      const res = await api.get('/notifications?limit=1');
      setUnreadNotifications(res.data?.data?.unreadCount || 0);
    } catch {
      // ignore background badge failure
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('gramaconnect_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/auth/me');
      const currentUser = res.data?.data?.user || null;
      setUser(currentUser);
      if (currentUser) {
        localStorage.setItem('gramaconnect_user', JSON.stringify(currentUser));
        refreshUnreadCount();
      }
    } catch {
      localStorage.removeItem('gramaconnect_token');
      localStorage.removeItem('gramaconnect_user');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [refreshUnreadCount]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const saveSession = (token, userData) => {
    localStorage.setItem('gramaconnect_token', token);
    localStorage.setItem('gramaconnect_user', JSON.stringify(userData));
    setUser(userData);
    refreshUnreadCount();
  };

  const updateUser = (userData) => {
    localStorage.setItem('gramaconnect_user', JSON.stringify(userData));
    setUser(userData);
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore
    } finally {
      localStorage.removeItem('gramaconnect_token');
      localStorage.removeItem('gramaconnect_user');
      setUser(null);
      setUnreadNotifications(0);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        unreadNotifications,
        setUnreadNotifications,
        refreshUnreadCount,
        refreshUser,
        saveSession,
        updateUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
