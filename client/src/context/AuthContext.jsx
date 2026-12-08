import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      const savedUser = localStorage.getItem('shesecure_user');
      if (savedUser) {
        try {
          setUser(JSON.parse(savedUser));
        } catch (e) {}
      }

      const token = localStorage.getItem('token');
      if (token) {
        try {
          const res = await authAPI.getProfile();
          setUser(res.data);
          localStorage.setItem('shesecure_user', JSON.stringify(res.data));
        } catch (err) {
          // If offline or network issue, don't remove token if user is stored
          if (err?.response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('shesecure_user');
            setUser(null);
          }
        }
      }
      setLoading(false);
    };
    fetchProfile();
  }, []);

  const login = async (phone) => {
    const res = await authAPI.login({ phone });
    localStorage.setItem('token', res.data.token);
    localStorage.setItem('shesecure_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data;
  };

  const signup = async (data) => {
    const res = await authAPI.signup(data);
    localStorage.setItem('token', res.data.token);
    localStorage.setItem('shesecure_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('shesecure_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, signup, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
