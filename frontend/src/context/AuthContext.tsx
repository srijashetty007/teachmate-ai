import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi, TOKEN_STORAGE_KEY } from '../services/api';
import type { TeacherProfile } from '../types';

interface AuthContextValue {
  teacher: TeacherProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (payload: {
    full_name: string;
    email: string;
    password: string;
    confirm_password: string;
    school_institution?: string;
    subject_specialty?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [teacher, setTeacher] = useState<TeacherProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) {
      setTeacher(null);
      setIsLoading(false);
      return;
    }
    try {
      const profile = await authApi.me();
      setTeacher(profile);
    } catch {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      setTeacher(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = async (email: string, password: string) => {
    const res = await authApi.login({ email, password });
    localStorage.setItem(TOKEN_STORAGE_KEY, res.access_token);
    setTeacher(res.teacher);
  };

  const signup = async (payload: {
    full_name: string;
    email: string;
    password: string;
    confirm_password: string;
    school_institution?: string;
    subject_specialty?: string;
  }) => {
    const res = await authApi.signup(payload);
    localStorage.setItem(TOKEN_STORAGE_KEY, res.access_token);
    setTeacher(res.teacher);
  };

  const logout = async () => {
    await authApi.logout();
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setTeacher(null);
  };

  return (
    <AuthContext.Provider
      value={{
        teacher,
        isAuthenticated: Boolean(teacher),
        isLoading,
        login,
        signup,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
