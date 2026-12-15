import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";

const STORAGE_KEY = "hanlan-panier-v2";
const CartContext = createContext(null);
const MAX_QTY = 50;

const optionSignature = (options) =>
  options
    .map((option) => `${option.id}:${option.qty || 0}`)
    .sort()
    .join(",");

const lineKey = (productId, options) => `${productId}|${optionSignature(options)}`;

export const unitPriceOf = (product, options) => {
  // Un menu composé facture ses bases : le prix affiché de l'article ne s'ajoute pas.
  const hasBase = options.some((option) => option.group === "base" && (option.qty || 0) > 0);
  const base = hasBase ? 0 : product.price_xof || 0;
  return (
    base +
    options.reduce((sum, option) => {
      const extra = Math.max(0, (option.qty || 0) - (option.included_qty || 0));
      return sum + extra * (option.price_xof || 0);
    }, 0)
  );
};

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

    const addItem = ({ vendor, product, options = [], qty }) => {
      if (cart.vendor && cart.vendor.id !== vendor.id) {
        return { conflict: true, vendorName: cart.vendor.name };
      }

      const cleanOptions = options
        .filter((option) => (option.qty || 0) > 0)
        .map((option) => ({
          id: option.id,
          name: option.name,
          group: option.group || "accompagnement",
          unit: option.unit || "piece",
          gram_step: option.gram_step || 0,
          price_xof: option.price_xof || 0,
          qty: option.qty || 0,
          included_qty: option.included_qty || 0,
        }));

      const key = lineKey(product.id, cleanOptions);
      const unitPrice = unitPriceOf(product, cleanOptions);

      setCart((current) => {
        const lines = [...current.lines];
        const existing = lines.findIndex((line) => line.key === key);
        if (existing >= 0) {
          lines[existing] = {
            ...lines[existing],
            qty: Math.min(lines[existing].qty + qty, MAX_QTY),
          };
        } else {
          lines.push({
            key,
            product_id: product.id,
            name: product.name,
            image_url: product.image_url || "",
            contains_pork: product.contains_pork !== false,
            base_type: product.base_type || "",
            options: cleanOptions,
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
          .map((line) =>
            line.key === key
              ? { ...line, qty: Math.min(Math.max(qty, 0), MAX_QTY) }
              : line,
          )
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
        qty: line.qty,
        options: line.options.map((option) => ({ option_id: option.id, qty: option.qty })),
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