import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [userToken, setUserToken] = useState(localStorage.getItem("access_token"));
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("user");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const loadProfile = async () => {
    const response = await api.get("/auth/profile/");
    localStorage.setItem("user", JSON.stringify(response.data));
    setUser(response.data);
    return response.data;
  };

  const login = async (email, password) => {
    const response = await api.post("/auth/login/", {
      email,
      password,
    });

    localStorage.setItem("access_token", response.data.access);
    localStorage.setItem("refresh_token", response.data.refresh);
    setUserToken(response.data.access);

    const profile = await loadProfile();

    return {
      tokens: response.data,
      user: profile,
    };
  };

  const register = async (payload) => {
    const response = await api.post("/auth/register/", payload);
    return response.data;
  };

  const logout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user");
    setUserToken(null);
    setUser(null);
  };

  useEffect(() => {
    if (userToken) {
      loadProfile().catch(() => logout());
    }
  }, []);

  return (
    <AuthContext.Provider value={{ userToken, user, login, register, logout, loadProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
