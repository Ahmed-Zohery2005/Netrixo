"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type CartLine = {
  id: string;
  slug: string;
  title: string;
  price: number;
  image: string;
  stock: number;
  quantity: number;
};

type CartState = {
  lines: CartLine[];
  add: (line: Omit<CartLine, "quantity">, quantity?: number) => void;
  setQuantity: (id: string, quantity: number) => void;
  remove: (id: string) => void;
  clear: () => void;
};

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      add: (line, quantity = 1) =>
        set((state) => {
          const existing = state.lines.find((l) => l.id === line.id);
          if (existing) {
            return {
              lines: state.lines.map((l) =>
                l.id === line.id ? { ...l, ...line, quantity: Math.min(l.quantity + quantity, line.stock) } : l
              ),
            };
          }
          return { lines: [...state.lines, { ...line, quantity: Math.min(quantity, line.stock) }] };
        }),
      setQuantity: (id, quantity) =>
        set((state) => ({
          lines: state.lines.map((l) => (l.id === id ? { ...l, quantity: Math.max(1, Math.min(quantity, l.stock)) } : l)),
        })),
      remove: (id) => set((state) => ({ lines: state.lines.filter((l) => l.id !== id) })),
      clear: () => set({ lines: [] }),
    }),
    { name: "netrixo-cart", storage: createJSONStorage(() => localStorage), version: 1 }
  )
);

export function cartCount(lines: CartLine[]) {
  return lines.reduce((sum, l) => sum + l.quantity, 0);
}

export function cartSubtotal(lines: CartLine[]) {
  return lines.reduce((sum, l) => sum + l.quantity * l.price, 0);
}
