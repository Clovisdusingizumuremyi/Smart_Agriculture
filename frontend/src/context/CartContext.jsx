import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

/**
 * Shopping cart kept in the buyer's browser (per account). Prices and stock are re-checked by the
 * server at checkout, so the cart can never be used to change a price.
 */
export function CartProvider({ children }) {
  const { user } = useAuth();
  const key = user ? `smartagri_cart_${user.id}` : null;
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!key) { setItems([]); return; }
    try { setItems(JSON.parse(localStorage.getItem(key) || '[]')); } catch { setItems([]); }
  }, [key]);

  useEffect(() => {
    if (!key) return;
    try { localStorage.setItem(key, JSON.stringify(items)); } catch { /* storage unavailable */ }
  }, [key, items]);

  const api = useMemo(() => ({
    items,
    count: items.length,
    total: items.reduce((s, i) => s + Number(i.pricePerUnit) * Number(i.quantity), 0),
    add(product, quantity) {
      setItems((list) => {
        const existing = list.find((i) => i.productId === product.id);
        const max = Number(product.quantityAvailable);
        if (existing) return list.map((i) => (i.productId === product.id ? { ...i, quantity: Math.min(max, Number(i.quantity) + Number(quantity)) } : i));
        return [...list, {
          productId: product.id, name: product.name, unit: product.unit, pricePerUnit: product.pricePerUnit,
          quantity: Math.min(max, Number(quantity)), max, farmerName: product.farmer.fullName, farmerId: product.farmer.id, location: product.location,
        }];
      });
    },
    update(productId, quantity) { setItems((list) => list.map((i) => (i.productId === productId ? { ...i, quantity } : i))); },
    remove(productId) { setItems((list) => list.filter((i) => i.productId !== productId)); },
    clear() { setItems([]); },
  }), [items]);

  return <CartContext.Provider value={api}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
