import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [family, setFamily] = useState(null);

  const API_URL = process.env.REACT_APP_BACKEND_URL;

  const checkAuth = async () => {
    try {
      const response = await fetch(`${API_URL}/api/auth/me`, {
        credentials: 'include'
      });
      
      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
        // Fetch family data
        await fetchFamily();
      } else {
        setUser(null);
        setFamily(null);
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      setUser(null);
      setFamily(null);
    } finally {
      setLoading(false);
    }
  };

  const fetchFamily = async () => {
    try {
      const response = await fetch(`${API_URL}/api/families/me`, {
        credentials: 'include'
      });
      
      if (response.ok) {
        const familyData = await response.json();
        setFamily(familyData);
      }
    } catch (error) {
      console.error('Family fetch failed:', error);
    }
  };

  const login = (userData) => {
    setUser(userData);
    fetchFamily();
  };

  const logout = async () => {
    try {
      await fetch(`${API_URL}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include'
      });
    } catch (error) {
      console.error('Logout failed:', error);
    }
    setUser(null);
    setFamily(null);
  };

  useEffect(() => {
    checkAuth();
  }, []);

  return (
    <AuthContext.Provider value={{ 
      user, 
      loading, 
      family, 
      login, 
      logout, 
      checkAuth, 
      fetchFamily,
      setFamily 
    }}>
      {children}
    </AuthContext.Provider>
  );
};
