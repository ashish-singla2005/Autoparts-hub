import { createContext, useContext, useEffect, useState } from 'react';

const CartContext = createContext();
export const useCart = () => useContext(CartContext);

// Cart lives in the browser (quick UX); prices are re-validated by the server at checkout.
export function CartProvider({ children }) {
  const [items, setItems] = useState(() => JSON.parse(localStorage.getItem('cart') || '[]'));
  const [open, setOpen] = useState(false);
  useEffect(() => localStorage.setItem('cart', JSON.stringify(items)), [items]);

  const add = (p) => setItems((cur) => {
    const found = cur.find((i) => i._id === p._id);
    if (found) return cur.map((i) => (i._id === p._id ? { ...i, quantity: Math.min(i.quantity + 1, Math.min(20, p.stock)) } : i));
    return [...cur, { _id: p._id, name: p.name, price: p.price, image: p.image, stock: p.stock, quantity: 1 }];
  });
  const setQty = (id, q) => setItems((cur) => cur.flatMap((i) => (i._id !== id ? [i] : q <= 0 ? [] : [{ ...i, quantity: Math.min(q, 20, i.stock) }])));
  const remove = (id) => setItems((cur) => cur.filter((i) => i._id !== id));
  const clear = () => setItems([]);
  const count = items.reduce((s, i) => s + i.quantity, 0);
  const total = items.reduce((s, i) => s + i.price * i.quantity, 0);

  return <CartContext.Provider value={{ items, add, setQty, remove, clear, count, total, open, setOpen }}>{children}</CartContext.Provider>;
}
