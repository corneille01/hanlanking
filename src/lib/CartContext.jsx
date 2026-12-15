import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { emptyDraft, toInt } from "@/lib/menu";

const STORAGE_KEY = "hanlan-carte-v3";
const CartContext = createContext(null);

const countOf = (draft) => {
  if (!draft) return 0;
  const amounts = Object.values(draft.amounts || {}).filter((value) => toInt(value) > 0).length;
  const garnitures = Object.values(draft.garnitures || {}).filter((value) => toInt(value) > 0).length;
  const accompagnements = Object.values(draft.accompagnements || {}).reduce(
    (sum, value) => sum + toInt(value),
    0,
  );
  const boissons = Object.values(draft.boissons || {}).reduce((sum, value) => sum + toInt(value), 0);
  return amounts + garnitures + accompagnements + boissons;
};

export function CartProvider({ children }) {
  const [cart, setCart] = useState({ vendor: null, draft: emptyDraft() });
  const hydrated = useRef(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.vendor && parsed.draft) setCart(parsed);
      }
    } catch {
      /* panier local illisible : on repart d'une carte vide */
    } finally {
      hydrated.current = true;
    }
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch {
      /* stockage indisponible : le panier reste en mémoire */
    }
  }, [cart]);

  const value = useMemo(() => {
    const count = countOf(cart.draft);

    const setMenu = (vendor, draft) => {
      const replaced = Boolean(cart.vendor && cart.vendor.id !== vendor.id);
      setCart({
        vendor: { id: vendor.id, name: vendor.name, slug: vendor.slug },
        draft,
      });
      return { replaced };
    };

    const clear = () => setCart({ vendor: null, draft: emptyDraft() });

    return {
      cart,
      count,
      hasItems: Boolean(cart.vendor) && count > 0,
      setMenu,
      clear,
    };
  }, [cart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart doit être utilisé dans CartProvider");
  return context;
}