import { createContext, useEffect, useState } from "react";
import { meApi } from "../services/authService";

export const AuthContext = createContext();

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
  };

  const loadUser = async () => {
    try {
      const token = localStorage.getItem("token");

      if (!token) {
        setLoading(false);
        return;
      }

      const response = await meApi();

      setUser(response.data);
    } catch (error) {
      localStorage.removeItem("token");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUser();
  }, []);

  const can = (permission) => {
    if (!user) return false;
    if (user.role === "super_admin" || user.role === "admin") return true;
    const perms = Array.isArray(user.effective_permissions)
      ? user.effective_permissions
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