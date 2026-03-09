import { createContext, useContext, useEffect, useMemo, useState } from "react";
import api, { setAuthToken } from "../api/client";
import { connectSocket, disconnectSocket } from "../sockets/socket";

const AuthContext = createContext(null);

const TOKEN_KEY = "smart-campus-token";
const USER_KEY = "smart-campus-user";

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  });
  const [loading, setLoading] = useState(true);

  const persistAuth = (nextToken, nextUser) => {
    setToken(nextToken);
    setUser(nextUser);

    if (nextToken) {
      localStorage.setItem(TOKEN_KEY, nextToken);
      setAuthToken(nextToken);
      connectSocket(nextToken);
    } else {
      localStorage.removeItem(TOKEN_KEY);
      setAuthToken(null);
      disconnectSocket();
    }

    if (nextUser) {
      localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    } else {
      localStorage.removeItem(USER_KEY);
    }
  };

  const login = async ({ email, password }) => {
    const response = await api.post("/auth/login", { email, password });
    const payload = response.data.data;
    persistAuth(payload.token, payload.user);
    return payload.user;
  };

  const register = async ({ fullName, email, password, role }) => {
    const response = await api.post("/auth/register", {
      fullName,
      email,
      password,
      role
    });

    const payload = response.data.data;
    persistAuth(payload.token, payload.user);
    return payload.user;
  };

  const logout = () => {
    persistAuth(null, null);
  };

  const refreshMe = async () => {
    const response = await api.get("/auth/me");
    const nextUser = response.data.data.user;
    setUser(nextUser);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    return nextUser;
  };

  useEffect(() => {
    const bootstrap = async () => {
      if (!token) {
        setAuthToken(null);
        setLoading(false);
        return;
      }

      setAuthToken(token);

      try {
        connectSocket(token);
        await refreshMe();
      } catch (_error) {
        persistAuth(null, null);
      } finally {
        setLoading(false);
      }
    };

    bootstrap();
  }, []);

  useEffect(() => {
    return () => {
      disconnectSocket();
    };
  }, []);

  const value = useMemo(
    () => ({
      token,
      user,
      loading,
      login,
      register,
      logout,
      refreshMe,
      isAuthenticated: Boolean(token && user)
    }),
    [token, user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
};
