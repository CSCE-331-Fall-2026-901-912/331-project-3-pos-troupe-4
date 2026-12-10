/**
 * Shared drink/food category classification, customization constants, and cart helpers
 * across Cashier, Kiosk, and Customer Online Ordering.
 */

export const ADDON_PRICE = 0.50;
export const LARGE_SIZE_SURCHARGE = 0.75;

export const ICE_OPTIONS = ['No Ice', 'Less Ice', 'Regular Ice', 'Extra Ice'];
export const SUGAR_OPTIONS = ['No Sugar', 'Less Sugar', 'Half Sugar', 'Regular Sugar', 'Extra Sugar'];

export const MENU_CATEGORIES = [
  { id: 'all', label: 'All Menu', icon: '🥤' },
  { id: 'milk-tea', label: 'Milk Tea', icon: '🧋' },
  { id: 'fruit-tea', label: 'Fruit Tea', icon: '🍓' },
  { id: 'slushy', label: 'Slushy & Icy', icon: '🍧' },
  { id: 'coffee', label: 'Coffee & Caffeine', icon: '☕' },
  { id: 'seasonal', label: 'Seasonal Specials', icon: '✨' },
  { id: 'hot', label: 'Hot Drinks', icon: '🔥' },
  { id: 'food', label: 'Food', icon: '🍗' },
];

export function isFoodItem(name = '') {
  return /chicken|snack|food|fries|nugget|waffle|pastry|popcorn/i.test(name);
}

export function isWaterItem(name = '') {
  const trimmed = (name || '').trim();
  return /^water$/i.test(trimmed) || /bottled\s*water/i.test(trimmed);
}

export function isNonCustomizable(name = '') {
  return isWaterItem(name) || isFoodItem(name);
}

export function isSlushyDrink(name = '') {
  return /slush|icy|smoothie|frappe|ice\s*blend/i.test(name) && !isFoodItem(name);
}

export function isMilkTeaDrink(name = '') {
  return /milk\s*tea|pearl/i.test(name) && !isSlushyDrink(name) && !isFoodItem(name);
}

export function isFruitTeaDrink(name = '') {
  return (
    /green|peach|mango|burst|lychee|berry|lemonade|fruit/i.test(name) &&
    !/milk\s*tea|pearl/i.test(name) &&
    !isSlushyDrink(name) &&
    !isFoodItem(name)
  );
}

export function isCoffeeDrink(name = '') {
  return /coffee|creama|chai|thai|black|oolong/i.test(name) && !isFoodItem(name);
}

export function isSeasonalDrink(name = '') {
  return /toffee|lavender|hokkaido|caramel|burst|pumpkin|bamboo\s*charcoal/i.test(name) && !isFoodItem(name);
}

export function isHotCapableDrink(name = '') {
  return (
    /chai|coffee|creama|honey chai|honey tea|honey oolong|oolong|black milk|brown sugar|pumpkin|taro\s*pearl|bamboo\s*charcoal/i.test(name) &&
    !isSlushyDrink(name) &&
    !isFoodItem(name) &&
    !isWaterItem(name)
  );
}

export function isSpecialtyDrink(name = '') {
  return (
    /coffee|chai|creama|honey\s*tea|caramel|pumpkin|bamboo\s*charcoal/i.test(name) &&
    !isSlushyDrink(name) &&
    !isFoodItem(name)
  );
}

export function matchesDrinkCategory(name = '', category = 'all') {
  switch (category) {
    case 'food':
      return isFoodItem(name);
    case 'slushy':
      return isSlushyDrink(name);
    case 'milk-tea':
      return isMilkTeaDrink(name);
    case 'fruit-tea':
      return isFruitTeaDrink(name);
    case 'coffee':
      return isCoffeeDrink(name);
    case 'seasonal':
      return isSeasonalDrink(name);
    case 'hot':
      return isHotCapableDrink(name);
    case 'specialty':
      return isSpecialtyDrink(name);
    case 'all':
    default:
      return true;
  }
}

export function getDrinkBadges(name = '') {
  const badges = [];
  if (isFoodItem(name)) {
    badges.push({ label: '🍗 Food', type: 'food' });
    return badges;
  }
  if (isWaterItem(name)) {
    badges.push({ label: '💧 Bottled', type: 'water' });
    return badges;
  }
  if (isSlushyDrink(name)) {
    badges.push({ label: '🍧 Icy', type: 'icy' });
  }
  if (isSeasonalDrink(name)) {
    badges.push({ label: '✨ Seasonal', type: 'seasonal' });
  }
  if (isHotCapableDrink(name)) {
    badges.push({ label: '🔥 Hot', type: 'hot' });
  }
  if (isCoffeeDrink(name) && /coffee|creama|chai/i.test(name)) {
    badges.push({ label: '☕ Coffee', type: 'caffeine' });
  }
  return badges;
}

export function normalizeIce(raw, defaultValue = 'Regular Ice') {
  if (!raw || typeof raw !== 'string') return defaultValue;
  const cleaned = raw.replace(/^[+−-]\s*/, '').trim();
  if (!cleaned) return defaultValue;
  if (/hot/i.test(cleaned)) return 'Hot (No Ice)';
  return cleaned;
}

export function normalizeSugar(raw, defaultValue = 'Regular Sugar') {
  if (!raw || typeof raw !== 'string') return defaultValue;
  const cleaned = raw.replace(/^[+−-]\s*/, '').trim();
  return cleaned || defaultValue;
}

function areCartItemsEqual(a, b) {
  if (a.productName !== b.productName) return false;
  if ((a.size || 'Regular') !== (b.size || 'Regular')) return false;
  if ((a.temperature || 'Cold') !== (b.temperature || 'Cold')) return false;
  if ((a.ice || '') !== (b.ice || '')) return false;
  if ((a.sugar || '') !== (b.sugar || '')) return false;
  if ((a.notes || '') !== (b.notes || '')) return false;
  const aAddOns = [...(a.addOns || [])].sort().join(',');
  const bAddOns = [...(b.addOns || [])].sort().join(',');
  if (aAddOns !== bAddOns) return false;
  const aRemoved = [...(a.removed || [])].sort().join(',');
  const bRemoved = [...(b.removed || [])].sort().join(',');
  if (aRemoved !== bRemoved) return false;
  return true;
}

export function mergeOrAddCartItem(prev, item) {
  const qty = Math.max(1, parseInt(item.quantity, 10) || 1);
  const unitPrice = Number(item.unitPrice) || (Number(item.itemTotal) ? Number(item.itemTotal) / qty : 0);
  const normalizedItem = {
    ...item,
    quantity: qty,
    unitPrice,
    itemTotal: Number((unitPrice * qty).toFixed(2)),
    size: item.size || (isNonCustomizable(item.productName) ? 'Standard' : 'Regular'),
    temperature: item.temperature || (isFoodItem(item.productName) ? 'Hot' : 'Cold'),
  };

  const matchIndex = prev.findIndex((existing) => areCartItemsEqual(existing, normalizedItem));
  if (matchIndex >= 0) {
    return prev.map((it, idx) => {
      if (idx !== matchIndex) return it;
      const mergedQty = (it.quantity || 1) + qty;
      return {
        ...it,
        quantity: mergedQty,
        itemTotal: Number((unitPrice * mergedQty).toFixed(2)),
      };
    });
  }
  return [...prev, normalizedItem];
}

export function updateCartItemAt(prev, index, updatedItem) {
  return prev.map((item, i) => {
    if (i !== index) return item;
    const qty = Math.max(1, parseInt(updatedItem.quantity, 10) || item.quantity || 1);
    const unitPrice =
      Number(updatedItem.unitPrice) ||
      (Number(updatedItem.itemTotal) ? Number(updatedItem.itemTotal) / qty : Number(item.unitPrice) || 0);
    return {
      ...updatedItem,
      quantity: qty,
      unitPrice,
      itemTotal: Number((unitPrice * qty).toFixed(2)),
      size: updatedItem.size || 'Regular',
      temperature: updatedItem.temperature || item.temperature || 'Cold',
    };
  });
}

export function updateCartQuantityAt(prev, index, newQty) {
  if (newQty <= 0) {
    return prev.filter((_, i) => i !== index);
  }
  return prev.map((item, i) => {
    if (i !== index) return item;
    const prevQty = Math.max(1, parseInt(item.quantity, 10) || 1);
    const unitPrice = Number(item.unitPrice) || (Number(item.itemTotal) / prevQty) || 0;
    return {
      ...item,
      quantity: newQty,
      unitPrice,
      itemTotal: Number((unitPrice * newQty).toFixed(2)),
    };
  });
}

export function buildNonCustomizableCartItem(product) {
  const unitPrice = Number(product.price) || 0;
  return {
    productName: product.name,
    basePrice: unitPrice,
    size: 'Standard',
    quantity: 1,
    unitPrice,
    temperature: isFoodItem(product.name) ? 'Hot' : 'Cold',
    constituentItems: product.constituentItems || [],
    removed: [],
    addOns: [],
    ice: '',
    sugar: '',
    notes: '',
    itemTotal: unitPrice,
    nonCustomizable: true,
  };
}

export function expandCartItemsForOrder(items = []) {
  return items.flatMap((item) => {
    const nonCust = item.nonCustomizable || isNonCustomizable(item.productName);
    const singleItem = {
      productName: item.productName,
      selectAddOns: (item.addOns || []).map((name) => ({
        itemName: name,
        isAddition: true,
      })),
      finalConstituentItems: [
        ...(item.constituentItems || []).filter((name) => !(item.removed || []).includes(name)),
        ...(!nonCust && item.size === 'Large' && !(item.constituentItems || []).includes('24oz cup')
          ? ['24oz cup']
          : []),
        ...(item.addOns || []),
      ],
    };
    const count = Math.max(1, parseInt(item.quantity, 10) || 1);
    return Array.from({ length: count }, () => singleItem);
  });
}
