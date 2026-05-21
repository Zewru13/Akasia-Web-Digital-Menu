import { create } from "zustand";
import * as api from "../lib/drfApi";

const useAuthStore = create((set) => ({
  user: null,
  role: null,
  accountType: null,
  loading: true,

  initAuth: async () => {
    const token = localStorage.getItem("auth_token");
    if (!token) {
      set({ user: null, role: null, accountType: null, loading: false });
      return;
    }
    try {
      const res = await api.staffMe();
      if (res.success && res.user) {
        set({
          user: { ...res.user, accountType: "staff" },
          role: res.user.role,
          accountType: "staff",
          loading: false,
        });
        return;
      }
    } catch {
      api.clearAuthTokens();
    }
    set({ user: null, role: null, accountType: null, loading: false });
  },

  login: async (employee_id, password) => {
    try {
      api.clearAuthTokens();
      const result = await api.staffLogin(employee_id.trim(), password);
      if (!result.success) {
        return { success: false, error: result.error || "Login failed" };
      }
      const me = await api.staffMe();
      if (me.success && me.user) {
        set({
          user: { ...me.user, accountType: "staff" },
          role: me.user.role,
          accountType: "staff",
          loading: false,
        });
        return { success: true };
      }
      return { success: false, error: "Could not load profile" };
    } catch (error) {
      api.clearAuthTokens();
      return { success: false, error: error.message || "Login failed" };
    }
  },

  register: async (userData) => {
    try {
      const res = await api.registerStaff({
        employee_id: userData.employee_id,
        full_name: userData.full_name,
        role: userData.role,
        password: userData.password,
      });
      if (res.success) return { success: true };
      return { success: false, message: res.message || "Failed" };
    } catch (error) {
      return { success: false, message: error.message };
    }
  },

  logout: async () => {
    try {
      await api.staffLogout();
    } finally {
      set({ user: null, role: null, accountType: null });
    }
  },
}));

export default useAuthStore;
