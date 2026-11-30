import React, { createContext, useContext, useState, useMemo } from 'react';

export const ADDON_PRICE = 0.50;
export const LARGE_SIZE_SURCHARGE = 0.75;

const CartContext = createContext(null);

function areItemsEqual(a, b) {
  if (a.productName !== b.productName) return false;
  if ((a.size || 'Regular') !== (b.size || 'Regular')) return false;
  if ((a.ice || '') !== (b.ice || '')) return false;
  if ((a.sugar || '') !== (b.sugar || '')) return false;
  const aAddOns = [...(a.addOns || [])].sort().join(',');
  const bAddOns = [...(b.addOns || [])].sort().join(',');
  if (aAddOns !== bAddOns) return false;
  const aRemoved = [...(a.removed || [])].sort().join(',');
  const bRemoved = [...(b.removed || [])].sort().join(',');
  if (aRemoved !== bRemoved) return false;
  return true;
}

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [customerName, setCustomerName] = useState('');

  function addItem(item) {
    const qty = Math.max(1, parseInt(item.quantity, 10) || 1);
    const unitPrice = Number(item.unitPrice) || (Number(item.itemTotal) ? Number(item.itemTotal) / qty : 0);
    const itemTotal = Number((unitPrice * qty).toFixed(2));
    const normalizedItem = {
      ...item,
      quantity: qty,
      unitPrice,
      itemTotal,
      size: item.size || 'Regular'
    };

    setItems((prev) => {
      const matchIndex = prev.findIndex((existing) => areItemsEqual(existing, normalizedItem));
      if (matchIndex >= 0) {
        return prev.map((it, idx) => {
          if (idx !== matchIndex) return it;
          const mergedQty = it.quantity + qty;
          return {
            ...it,
            quantity: mergedQty,
            itemTotal: Number((it.unitPrice * mergedQty).toFixed(2))
          };
        });
      }
      return [...prev, normalizedItem];
    });
  }

  function updateItem(index, updatedItem) {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        const qty = Math.max(1, parseInt(updatedItem.quantity, 10) || item.quantity || 1);
        const unitPrice = Number(updatedItem.unitPrice) || (Number(updatedItem.itemTotal) ? Number(updatedItem.itemTotal) / qty : item.unitPrice);
        return {
          ...updatedItem,
          quantity: qty,
          unitPrice,
          itemTotal: Number((unitPrice * qty).toFixed(2)),
          size: updatedItem.size || 'Regular'
        };
      })
    );
  }

  function updateQuantity(index, newQty) {
    if (newQty <= 0) {
      removeItem(index);
      return;
    }
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        return {
          ...item,
          quantity: newQty,
          itemTotal: Number((item.unitPrice * newQty).toFixed(2))
        };
      })
    );
  }

  function removeItem(index) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  function clearCart() {
    setItems([]);
  }

  const subtotal = useMemo(() => {
    return items.reduce((sum, item) => sum + (Number(item.itemTotal) || 0), 0);
  }, [items]);

  const tax = useMemo(() => {
    return Number((subtotal * 0.0825).toFixed(2));
  }, [subtotal]);

  const total = useMemo(() => {
    return Number((subtotal + tax).toFixed(2));
  }, [subtotal, tax]);

  const value = {
    items,
    addItem,
    updateItem,
    updateQuantity,
    removeItem,
    clearCart,
    customerName,
    setCustomerName,
    subtotal,
    tax,
    total,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    return {
      items: [],
      addItem: () => {},
      updateItem: () => {},
      updateQuantity: () => {},
      removeItem: () => {},
      clearCart: () => {},
      customerName: '',
      setCustomerName: () => {},
      subtotal: 0,
      tax: 0,
      total: 0,
    };
  }
  return context;
}

export default CartContext;
