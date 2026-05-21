import { create } from "zustand";
import * as api from "../lib/drfApi";
import { getKioskMenu } from "../lib/drfApi";
import { initialMenu } from "../data/menu";

const useMenuStore = create((set, get) => ({
  menu: initialMenu,
  loading: false,
  error: null,

  fetchMenu: async () => {
    set({ loading: true, error: null });
    try {
      const response = await getKioskMenu({});
      if (response.success) {
        const menu = (response.items || []).map((item) => ({
          id: item.id,
          name: item.name,
          description: item.description,
          category: item.category_name || "",
          price: Number(item.price),
          available: item.is_available,
        }));
        set({ menu, loading: false });
      } else {
        set({ menu: initialMenu, loading: false, error: "Bad response" });
      }
    } catch (error) {
      console.error("Error fetching menu:", error);
      set({ menu: initialMenu, loading: false, error: error.message });
    }
  },

  toggleAvailability: async (id) => {
    try {
      const item = get().menu.find((m) => m.id === id);
      if (!item) return;
      const newAvailability = !item.available;
      await api.adminPatchMenuItem(id, { is_available: newAvailability });
      set({
        menu: get().menu.map((m) =>
          m.id === id ? { ...m, available: newAvailability } : m,
        ),
      });
    } catch (error) {
      console.error("Error toggling availability:", error);
    }
  },
}));

export default useMenuStore;
