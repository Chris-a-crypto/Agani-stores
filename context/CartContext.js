'use client';

import { createContext, useContext, useEffect, useState } from 'react';

const CartContext = createContext(null);

export const NAIROBI_METRO_AREAS = [
  'Nairobi CBD / Westlands / Kilimani / Karen',
  'Rongai',
  'Thika',
  'Juja',
  'Mlolongo',
  'Eastern / Northern / Southern Bypass',
  'Kitengela',
  'Other Nairobi Metro Area',
];

export function calculateDeliveryFee(regionType) {
  return regionType === 'nairobi_metro' ? 100 : 350;
}

export function CartProvider({ children }) {
  const [cart, setCart] = useState([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('agani_cart_v1');
      if (saved) setCart(JSON.parse(saved));
    } catch {
      // ignore storage errors
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem('agani_cart_v1', JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart, hydrated]);

  function addToCart(product) {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id
            ? { ...item, qty: Math.min(item.qty + 1, product.stock ?? 99) }
            : item
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          price: Number(product.price) || 0,
          image_url: product.image_url || '',
          stock: product.stock ?? 99,
          qty: 1,
        },
      ];
    });
  }

  function updateQty(productId, delta) {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === productId
            ? { ...item, qty: Math.min(Math.max(0, item.qty + delta), item.stock ?? 99) }
            : item
        )
        .filter((item) => item.qty > 0)
    );
  }

  function clearCart() {
    setCart([]);
    try {
      localStorage.removeItem('agani_cart_v1');
    } catch {
      // ignore
    }
  }

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        updateQty,
        clearCart,
        subtotal,
        totalItems,
        hydrated,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
                               }
