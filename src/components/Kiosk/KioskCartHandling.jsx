import React, { createContext, useContext, useState, useMemo } from 'react';
import {
  ADDON_PRICE,
  LARGE_SIZE_SURCHARGE,
  mergeOrAddCartItem,
  updateCartItemAt,
  updateCartQuantityAt,
} from '../../utils/drinkCategories';

export { ADDON_PRICE, LARGE_SIZE_SURCHARGE };

const KioskCartContext = createContext(null);

export function KioskCartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [customerName, setCustomerName] = useState('');

  function addItem(item) {
    setItems((prev) => mergeOrAddCartItem(prev, item));
  }

  function updateItem(index, updatedItem) {
    setItems((prev) => updateCartItemAt(prev, index, updatedItem));
  }

  function updateQuantity(index, newQty) {
    setItems((prev) => updateCartQuantityAt(prev, index, newQty));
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

  const totalItemCount = useMemo(() => {
    return items.reduce((sum, item) => sum + (item.quantity || 1), 0);
  }, [items]);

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
    totalItemCount,
  };

  return <KioskCartContext.Provider value={value}>{children}</KioskCartContext.Provider>;
}

export function useKioskCart() {
  const context = useContext(KioskCartContext);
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
      totalItemCount: 0,
    };
  }
  return context;
}

export default KioskCartContext;
