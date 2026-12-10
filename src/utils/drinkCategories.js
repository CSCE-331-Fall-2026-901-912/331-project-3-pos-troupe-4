/**
 * Shared drink category and badge classification helpers across Cashier, Kiosk, and Online Ordering.
 */

export function isSlushyDrink(name = '') {
  return /slush|icy|smoothie|frappe|ice\s*blend/i.test(name);
}

export function isMilkTeaDrink(name = '') {
  return /milk\s*tea|pearl/i.test(name) && !isSlushyDrink(name);
}

export function isFruitTeaDrink(name = '') {
  return (
    /green|peach|mango|burst|lychee|berry|lemonade|fruit/i.test(name) &&
    !/milk\s*tea|pearl/i.test(name) &&
    !isSlushyDrink(name)
  );
}

export function isCoffeeDrink(name = '') {
  return /coffee|creama|chai|thai|black|oolong/i.test(name);
}

export function isSeasonalDrink(name = '') {
  return /toffee|lavender|hokkaido|caramel|burst|pumpkin/i.test(name);
}

export function isHotCapableDrink(name = '') {
  return (
    /chai|coffee|creama|honey chai|honey tea|honey oolong|oolong|black milk|brown sugar|pumpkin/i.test(name) &&
    !isSlushyDrink(name)
  );
}

export function isSpecialtyDrink(name = '') {
  return /coffee|chai|creama|honey\s*tea|caramel|pumpkin/i.test(name) && !isSlushyDrink(name);
}

export function matchesDrinkCategory(name = '', category = 'all') {
  switch (category) {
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
