import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";

const STORAGE_KEY = "hanlan-panier";
const CartContext = createContext(null);

const lineKey = (productId, optionIds) =>
  [productId, ...[...optionIds].sort()].join("|");

export function CartProvider({ children }) {
  const [cart, setCart] = useState({ vendor: null, lines: [] });
  const hydrated = useRef(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.lines)) setCart(parsed);
      }
    } catch {
      /* panier local illisible : on repart d'un panier vide */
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
    const count = cart.lines.reduce((sum, line) => sum + line.qty, 0);

    const addItem = ({ vendor, product, options, qty }) => {
      const optionIds = options.map((option) => option.id);
      if (cart.vendor && cart.vendor.id !== vendor.id) {
        return { conflict: true, vendorName: cart.vendor.name };
      }
      const key = lineKey(product.id, optionIds);
      setCart((current) => {
        const lines = [...current.lines];
        const existing = lines.findIndex((line) => line.key === key);
        const unitPrice =
          product.price_xof + options.reduce((sum, option) => sum + (option.price_xof || 0), 0);
        if (existing >= 0) {
          const nextQty = Math.min(lines[existing].qty + qty, 20);
          lines[existing] = { ...lines[existing], qty: nextQty };
        } else {
          lines.push({
            key,
            product_id: product.id,
            name: product.name,
            image_url: product.image_url || "",
            contains_pork: product.contains_pork !== false,
            options: options.map((option) => ({
              id: option.id,
              name: option.name,
              price_xof: option.price_xof || 0,
            })),
            unit_price_xof: unitPrice,
            qty,
          });
        }
        return {
          vendor: { id: vendor.id, name: vendor.name, slug: vendor.slug },
          lines,
        };
      });
      return { conflict: false };
    };

    const setQty = (key, qty) =>
      setCart((current) => ({
        ...current,
        lines: current.lines
          .map((line) => (line.key === key ? { ...line, qty: Math.min(Math.max(qty, 0), 20) } : line))
          .filter((line) => line.qty > 0),
      }));

    const removeItem = (key) =>
      setCart((current) => {
        const lines = current.lines.filter((line) => line.key !== key);
        return { vendor: lines.length ? current.vendor : null, lines };
      });

    const clear = () => setCart({ vendor: null, lines: [] });

    return {
      cart,
      count,
      addItem,
      setQty,
      removeItem,
      clear,
      itemsPayload: cart.lines.map((line) => ({
        product_id: line.product_id,
        option_ids: line.options.map((option) => option.id),
        qty: line.qty,
      })),
    };
  }, [cart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart doit être utilisé dans CartProvider");
  return context;
}