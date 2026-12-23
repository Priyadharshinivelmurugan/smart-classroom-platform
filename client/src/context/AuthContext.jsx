import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(
    () => localStorage.getItem('lectio_token') || sessionStorage.getItem('lectio_token') || ''
  );
  const [loading, setLoading] = useState(true);
  const [emailServiceConfigured, setEmailServiceConfigured] = useState(null);
  const [emailVerificationRequired, setEmailVerificationRequired] = useState(false);

  const persistToken = (newToken, rememberMe = true) => {
    localStorage.removeItem('lectio_token');
    sessionStorage.removeItem('lectio_token');
    if (newToken) {
      if (rememberMe) localStorage.setItem('lectio_token', newToken);
      else sessionStorage.setItem('lectio_token', newToken);
    }
    setToken(newToken || '');
  };

  const refreshUser = useCallback(async () => {
    const activeToken = localStorage.getItem('lectio_token') || sessionStorage.getItem('lectio_token');
    if (!activeToken) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setEmailServiceConfigured(Boolean(data.emailServiceConfigured));
      setEmailVerificationRequired(Boolean(data.emailVerificationRequired));
    } catch {
      persistToken('');
      setUser(null);
      setEmailVerificationRequired(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async ({ identifier, password, role, rememberMe = true }) => {
    const { data } = await api.post('/auth/login', { identifier, password, role, rememberMe });
    persistToken(data.token, rememberMe);
    setUser(data.user);
    if (typeof data.emailServiceConfigured === 'boolean') {
      setEmailServiceConfigured(data.emailServiceConfigured);
    }
    setEmailVerificationRequired(data.emailVerificationRequired === true);
    return data;
  };

  const registerStudent = async (payload) => {
    const { data } = await api.post('/auth/register/student', payload);
    if (data.token) {
      persistToken(data.token, true);
      setUser(data.user);
    }
    return data;
  };

  const registerTeacher = async (payload) => {
    const { data } = await api.post('/auth/register/teacher', payload);
    if (data.token) {
      persistToken(data.token, true);
      setUser(data.user);
    }
    return data;
  };

  const logout = () => {
    persistToken('');
    setUser(null);
    setEmailVerificationRequired(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        token,
        loading,
        login,
        registerStudent,
        registerTeacher,
        logout,
        refreshUser,
        emailServiceConfigured,
        emailVerificationRequired,
        isAuthenticated: Boolean(user && token),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
