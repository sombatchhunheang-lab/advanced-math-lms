import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest, clearTokens, getAccessToken, setTokens } from '../lib/api';

export type UserRole = 'admin' | 'teacher' | 'student';

export interface UserProfile {
  id: string;
  email: string;
  role: UserRole;
  fullName: string;
  fullNameKm: string;
  gradeLevel: number | null;
  preferredLanguage: 'en' | 'km';
}

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (payload: {
    email: string;
    password: string;
    fullName: string;
    fullNameKm?: string;
    role?: 'student' | 'teacher';
    gradeLevel?: number | null;
    preferredLanguage?: 'en' | 'km';
  }) => Promise<UserProfile>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  login: async () => {
    throw new Error('Not initialized');
  },
  register: async () => {
    throw new Error('Not initialized');
  },
  logout: async () => {},
  refreshUser: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    if (!getAccessToken()) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await apiRequest<{ user: UserProfile }>('/auth/me');
      setUser(data.user);
    } catch {
      clearTokens();
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (email: string, password: string) => {
    const data = await apiRequest<{ accessToken: string; refreshToken: string; user: UserProfile }>('/auth/login', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ email, password }),
    });
    setTokens(data.accessToken, data.refreshToken);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload: {
    email: string;
    password: string;
    fullName: string;
    fullNameKm?: string;
    role?: 'student' | 'teacher';
    gradeLevel?: number | null;
    preferredLanguage?: 'en' | 'km';
  }) => {
    const data = await apiRequest<{ accessToken: string; refreshToken: string; user: UserProfile }>('/auth/register', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify(payload),
    });
    setTokens(data.accessToken, data.refreshToken);
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      if (getAccessToken()) {
        await apiRequest('/auth/logout', { method: 'POST' });
      }
    } catch {
      // ignore logout network errors
    } finally {
      clearTokens();
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
