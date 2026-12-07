import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import api from '../api/client';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

const fromServer = (i) => ({
  productId: i.product.id,
  name: i.product.name,
  unit: i.product.unit,
  pricePerUnit: i.product.pricePerUnit,
  quantity: i.quantity,
  max: Number(i.product.quantityAvailable),
  farmerName: i.product.contact?.farmerName || i.product.farmer?.fullName,
  farmerId: i.product.farmer?.id,
  location: i.product.location,
});

/**
 * Buyer shopping cart, stored on the SERVER (/api/cart) so that:
 *  - it follows the buyer across devices, and
 *  - the farmer who owns a product can see that a buyer put it in their cart.
 * Prices and stock are always re-checked by the server at checkout.
 */
export function CartProvider({ children }) {
  const { user } = useAuth();
  const isBuyer = user?.role === 'BUYER';
  const [items, setItems] = useState([]);
  const timers = useRef({});

  const reload = useCallback(async () => {
    if (!isBuyer) { setItems([]); return; }
    try { setItems((await api.get('/cart')).data.map(fromServer)); } catch { /* keep current items */ }
  }, [isBuyer]);

  useEffect(() => { reload(); }, [reload, user?.id]);

  const save = (productId, quantity) => {
    // debounce typing in quantity boxes; send only valid quantities
    clearTimeout(timers.current[productId]);
    timers.current[productId] = setTimeout(() => {
      if (Number(quantity) > 0) api.put('/cart/items', { productId, quantity: Number(quantity) }).catch(() => reload());
    }, 500);
  };

  const value = useMemo(() => ({
    items,
    count: items.length,
    total: items.reduce((s, i) => s + Number(i.pricePerUnit) * Number(i.quantity || 0), 0),
    reload,
    async add(product, quantity) {
      const existing = items.find((i) => i.productId === product.id);
      const qty = Math.min(Number(product.quantityAvailable), Number(existing?.quantity || 0) + Number(quantity));
      const { data } = await api.put('/cart/items', { productId: product.id, quantity: qty });
      setItems((list) => (existing ? list.map((i) => (i.productId === product.id ? fromServer(data) : i)) : [...list, fromServer(data)]));
    },
    update(productId, quantity) {
      setItems((list) => list.map((i) => (i.productId === productId ? { ...i, quantity } : i)));
      save(productId, quantity);
    },
    remove(productId) {
      setItems((list) => list.filter((i) => i.productId !== productId));
      api.delete(`/cart/items/${productId}`).catch(() => reload());
    },
    clear() {
      setItems([]);
      api.delete('/cart').catch(() => reload());
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [items, reload]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
