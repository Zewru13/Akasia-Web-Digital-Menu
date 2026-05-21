import { create } from "zustand";
import { persist } from "zustand/middleware";

const emptyCart = () => ({
  lines: [],
  pendingReceipt: null, // Stores reference code when viewing receipt
});

export const useCartStore = create(
  persist(
    (set, get) => ({
      ...emptyCart(),

      addLine: (item) => {
        const lines = [...get().lines];
        const key = `${item.id}::${item.notes || ""}::${(item.addons || []).join("|")}`;
        const idx = lines.findIndex(
          (l) =>
            `${l.id}::${l.notes || ""}::${(l.addons || []).join("|")}` === key,
        );
        if (idx >= 0) {
          lines[idx] = {
            ...lines[idx],
            quantity: lines[idx].quantity + (item.quantity || 1),
          };
        } else {
          lines.push({
            id: item.id,
            name: item.name,
            price: item.price,
            quantity: item.quantity || 1,
            notes: item.notes || "",
            addons: item.addons || [],
          });
        }
        set({ lines });
      },

      setQty: (index, quantity) => {
        const lines = [...get().lines];
        if (!lines[index]) return;
        if (quantity < 1) {
          lines.splice(index, 1);
        } else {
          lines[index] = { ...lines[index], quantity };
        }
        set({ lines });
      },

      updateLine: (index, patch) => {
        const lines = [...get().lines];
        if (!lines[index]) return;
        lines[index] = { ...lines[index], ...patch };
        set({ lines });
      },

      removeLine: (index) => {
        const lines = [...get().lines];
        lines.splice(index, 1);
        set({ lines });
      },

      clear: () => set(emptyCart()),

      setPendingReceipt: (referenceCode) => {
        set({ pendingReceipt: referenceCode });
      },

      clearPendingReceipt: () => {
        set({ pendingReceipt: null });
      },
    }),
    { name: "akasia_cart_v1" },
  ),
);
