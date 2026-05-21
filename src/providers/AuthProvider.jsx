import { useEffect } from "react";
import AuthContext from "../contexts/AuthContext";
import useAuthStore from "../stores/useAuthStore";

export const AuthProvider = ({ children }) => {
  const initAuth = useAuthStore((s) => s.initAuth);
  const user = useAuthStore((s) => s.user);
  const role = useAuthStore((s) => s.role);
  const accountType = useAuthStore((s) => s.accountType);
  const loading = useAuthStore((s) => s.loading);
  const logout = useAuthStore((s) => s.logout);
  const login = useAuthStore((s) => s.login);

  useEffect(() => {
    void initAuth();
  }, [initAuth]);

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        accountType,
        loading,
        logout,
        login,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
