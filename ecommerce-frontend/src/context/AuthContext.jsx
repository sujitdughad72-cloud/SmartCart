import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { API_BASE_URL, AUTH_ENDPOINTS } from '../config';
import api, { setAuthToken } from '../services/api';

const AuthContext = createContext(null);

function readToken(response) {
  if (typeof response?.data !== 'string' || !response.data.trim()) {
    throw new Error('The authentication service did not return a valid token.');
  }
  return response.data.trim();
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  const clearAuth = useCallback(() => {
    setAuthToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    window.addEventListener('smartcart:unauthorized', clearAuth);
    return () => window.removeEventListener('smartcart:unauthorized', clearAuth);
  }, [clearAuth]);

  const authenticateWithToken = useCallback(async (token) => {
    setAuthToken(token);
    try {
      const { data } = await api.get(AUTH_ENDPOINTS.me);
      if (!data?.username || !data?.role) {
        throw new Error('The user profile response is incomplete.');
      }
      setUser(data);
      return data;
    } catch (error) {
      clearAuth();
      throw error;
    }
  }, [clearAuth]);

  const login = useCallback(async (credentials) => {
    const response = await api.post(AUTH_ENDPOINTS.login, credentials);
    return authenticateWithToken(readToken(response));
  }, [authenticateWithToken]);

  const register = useCallback(async (details) => {
    const { data } = await api.post(AUTH_ENDPOINTS.register, details);
    return data;
  }, []);

  const startGoogleLogin = useCallback(() => {
    window.location.assign(`${API_BASE_URL}${AUTH_ENDPOINTS.googleStart}`);
  }, []);

  const completeGoogleLogin = useCallback(async () => {
    const csrfResponse = await api.get(AUTH_ENDPOINTS.googleCsrf, { withCredentials: true });
    const csrf = csrfResponse.data;
    if (!csrf?.token || !csrf?.headerName) {
      throw new Error('The Google login security token could not be loaded.');
    }
    const response = await api.post(AUTH_ENDPOINTS.googleExchange, null, {
      withCredentials: true,
      headers: { [csrf.headerName]: csrf.token },
    });
    return authenticateWithToken(readToken(response));
  }, [authenticateWithToken]);

  const value = useMemo(() => ({
    user,
    isAuthenticated: Boolean(user),
    isAdmin: user?.role === 'ADMIN',
    login,
    register,
    logout: clearAuth,
    startGoogleLogin,
    completeGoogleLogin,
  }), [user, login, register, clearAuth, startGoogleLogin, completeGoogleLogin]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}
