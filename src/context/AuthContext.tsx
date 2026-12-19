import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { SystemSettings, User } from '../types';
import { apiRequest, getAuthToken, setAuthToken } from '../utils/api';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  cartCount: number;
  settings: SystemSettings;
  loginWithToken: (token: string, user: User) => void;
  refreshUser: () => Promise<User | null>;
  refreshCartCount: () => Promise<void>;
  refreshSettings: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [cartCount, setCartCount] = useState(0);
  const [settings, setSettings] = useState<SystemSettings>({});

  const refreshSettings = useCallback(async () => {
    try {
      const res = await apiRequest<{ settings: SystemSettings }>('/api/settings', { auth: false });
      setSettings(res.settings ?? {});
    } catch {
      // ignore initial settings load error
    }
  }, []);

  const refreshCartCount = useCallback(async () => {
    if (!getAuthToken()) {
      setCartCount(0);
      return;
    }
    try {
      const res = await apiRequest<{ items: Array<{ quantity: number }> }>('/api/cart');
      const total = (res.items ?? []).reduce((sum, i) => sum + Number(i.quantity || 0), 0);
      setCartCount(total);
    } catch {
      // ignore
    }
  }, []);

  const refreshUser = useCallback(async (): Promise<User | null> => {
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      setCartCount(0);
      setLoading(false);
      return null;
    }
    try {
      const res = await apiRequest<{ user: User }>('/api/auth/me');
      setUser(res.user);
      await refreshCartCount();
      return res.user;
    } catch {
      setAuthToken(null);
      setUser(null);
      setCartCount(0);
      return null;
    } finally {
      setLoading(false);
    }
  }, [refreshCartCount]);

  useEffect(() => {
    void refreshUser();
    void refreshSettings();
  }, [refreshUser, refreshSettings]);

  const loginWithToken = useCallback(
    (token: string, nextUser: User) => {
      setAuthToken(token);
      setUser(nextUser);
      void refreshCartCount();
    },
    [refreshCartCount]
  );

  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    setCartCount(0);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        cartCount,
        settings,
        loginWithToken,
        refreshUser,
        refreshCartCount,
        refreshSettings,
        setUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
