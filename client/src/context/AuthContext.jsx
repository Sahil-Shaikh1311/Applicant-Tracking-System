import { createContext, useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  // Configure axios
  axios.defaults.baseURL = 'http://localhost:5000';
  
  // Add token to headers if it exists and decode user info
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['x-auth-token'] = token;
      localStorage.setItem('token', token);
      
      try {
        const decoded = jwtDecode(token);
        setUser({ id: decoded.id });
        setRole(decoded.role);
      } catch (err) {
        setToken(null);
        setUser(null);
        setRole(null);
      }
    } else {
      delete axios.defaults.headers.common['x-auth-token'];
      localStorage.removeItem('token');
      setUser(null);
      setRole(null);
    }
    setLoading(false);
  }, [token]);

  // Register user
  const register = async (formData) => {
    try {
      setLoading(true);
      console.log('Sending registration data:', formData); // Log what's being sent
      const res = await axios.post('/api/auth/register', formData);
      console.log('Registration response:', res.data); // Log the response
      setToken(res.data.token);
      setError(null);
      navigate('/dashboard');
    } catch (err) {
      console.error('Registration error:', err); // Log detailed error
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  // Login user
  const login = async (formData) => {
    try {
      setLoading(true);
      const res = await axios.post('/api/auth/login', formData);
      setToken(res.data.token);
      setRole(res.data.role);
      setError(null);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  // Logout user
  const logout = () => {
    setToken(null);
    setUser(null);
    setRole(null);
    navigate('/');
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        role,
        loading,
        error,
        register,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};