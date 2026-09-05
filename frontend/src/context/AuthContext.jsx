import { createContext, useEffect, useState } from "react";
import { meApi } from "../services/authService";

export const AuthContext = createContext();

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const cached = localStorage.getItem("user");
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });

  const [loading, setLoading] = useState(() => {
    const token = localStorage.getItem("token");
    const cachedUser = localStorage.getItem("user");
    // If we have token and cached user, render instantly (loading = false)
    return Boolean(token && !cachedUser);
  });

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  };

  const loadUser = async () => {
    try {
      const token = localStorage.getItem("token");

      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }

      const response = await meApi();
      const userData = response.data?.data || response.data || response;
      setUser(userData);
      localStorage.setItem("user", JSON.stringify(userData));
    } catch (error) {
      console.warn("Session check failed, clearing token:", error);
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUser();
  }, []);

  const can = (permission) => {
    if (!user) return false;

    // 1. Delete permissions are strictly gated
    if (permission.endsWith(".delete")) {
      const perms = Array.isArray(user.effective_permissions)
        ? user.effective_permissions
        : Array.isArray(user.permissions)
        ? user.permissions
        : [];
      return perms.includes(permission);
    }

    // 2. Admins and Super Admins have full operational capabilities (view, create, edit, manage)
    if (user.role === "super_admin" || user.role === "admin") {
      return true;
    }

    // 3. For other roles (collector, treasurer, viewer)
    const perms = Array.isArray(user.effective_permissions)
      ? user.effective_permissions
      : Array.isArray(user.permissions)
      ? user.permissions
      : [];
    return perms.includes(permission);
  };

  const isSuperAdmin = Boolean(user && user.role === "super_admin");
  const isAdmin = Boolean(user && (user.role === "super_admin" || user.role === "admin"));
  const isCollector = Boolean(user && user.role === "collector");
  const isTreasurer = Boolean(user && user.role === "treasurer");

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        logout,
        can,
        isSuperAdmin,
        isAdmin,
        isCollector,
        isTreasurer,
        reloadUser: loadUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}