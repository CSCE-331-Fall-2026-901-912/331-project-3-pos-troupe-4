/**
 * "Find Me a Drink" Adaptive Recommendation Engine (PB-16)
 *
 * Trait-vector scoring heuristic matching customer quiz preferences against
 * the Troupe 04 Boba catalog, with adaptive feedback boosting from post-order ratings.
 */

import { isNonCustomizable } from '../../utils/drinkCategories';

export const DRINK_TRAIT_CATALOG = {
  'Bamboo Charcoal Milk Tea': {
    flavorProfile: ['creamy', 'bold', 'indulgent'],
    temp: ['iced', 'hot'],
    sweetness: ['balanced', 'subtle'],
    dairy: 'dairy',
    caffeine: 'moderate',
    defaultSugar: '70%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Ice Cream', 'Tapioca Pearl Boba'],
    vibe: 'Velvety roasted black milk tea infused with rich bamboo charcoal'
  },
  'Berry Burst': {
    flavorProfile: ['fruity', 'refreshing'],
    temp: ['iced', 'blended'],
    sweetness: ['balanced', 'sweet'],
    dairy: 'none',
    caffeine: 'none',
    defaultSugar: '70%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Strawberry Popping Boba'],
    vibe: 'Bursting with sweet berries and tart fruit freshness'
  },
  'Berry Lychee Burst': {
    flavorProfile: ['fruity', 'refreshing'],
    temp: ['iced', 'blended'],
    sweetness: ['balanced', 'sweet'],
    dairy: 'none',
    caffeine: 'none',
    defaultSugar: '70%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Strawberry Popping Boba'],
    vibe: 'Fragrant tropical lychee infused with juicy berry notes'
  },
  'Brown Sugar Caramel Milk Tea': {
    flavorProfile: ['creamy', 'indulgent', 'sweet'],
    temp: ['iced', 'hot'],
    sweetness: ['sweet', 'balanced'],
    dairy: 'dairy',
    caffeine: 'high',
    defaultSugar: '100%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Tapioca Pearl Boba', 'Caramel Syrup'],
    vibe: 'Rich caramelized brown sugar slow-cooked with velvety whole milk'
  },
  'Brown Sugar Milk Tea': {
    flavorProfile: ['creamy', 'indulgent'],
    temp: ['iced', 'hot'],
    sweetness: ['balanced', 'sweet'],
    dairy: 'dairy',
    caffeine: 'high',
    defaultSugar: '70%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Tapioca Pearl Boba'],
    vibe: 'Warm brown sugar stripes melting into iced creamy black milk tea'
  },
  'Classic Black Milk Tea': {
    flavorProfile: ['creamy', 'bold', 'balanced'],
    temp: ['iced', 'hot'],
    sweetness: ['balanced', 'subtle'],
    dairy: 'dairy',
    caffeine: 'high',
    defaultSugar: '70%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Tapioca Pearl Boba'],
    vibe: 'Traditional Taiwanese slow-steeped Assam black tea and creamy milk'
  },
  'Coconut Pearl Milk Tea': {
    flavorProfile: ['creamy', 'fruity'],
    temp: ['iced'],
    sweetness: ['balanced'],
    dairy: 'dairy',
    caffeine: 'moderate',
    defaultSugar: '70%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Tapioca Pearl Boba', 'Coconut Syrup'],
    vibe: 'Tropical coconut creaminess blended with chewy tapioca pearls'
  },
  'Coffee Creama': {
    flavorProfile: ['bold', 'caffeinated'],
    temp: ['iced'],
    sweetness: ['subtle', 'balanced'],
    dairy: 'dairy',
    caffeine: 'high',
    defaultSugar: '50%',
    defaultIce: 'Regular Ice',
    signatureAddOns: [],
    vibe: 'Bold dark roast coffee crowned with a savory-sweet whipped cheese creama'
  },
  'Coffee Milk Tea': {
    flavorProfile: ['bold', 'creamy', 'caffeinated'],
    temp: ['iced', 'hot'],
    sweetness: ['balanced'],
    dairy: 'dairy',
    caffeine: 'high',
    defaultSugar: '70%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Tapioca Pearl Boba'],
    vibe: 'Hong Kong-style Yuanyang marrying robust coffee with black milk tea'
  },
  'Hokkaido Pearl Milk Tea': {
    flavorProfile: ['creamy', 'indulgent'],
    temp: ['iced', 'hot'],
    sweetness: ['balanced', 'sweet'],
    dairy: 'dairy',
    caffeine: 'moderate',
    defaultSugar: '70%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Tapioca Pearl Boba'],
    vibe: 'Signature butterscotch caramel notes inspired by Hokkaido cream'
  },
  'Honey Chai Tea': {
    flavorProfile: ['herbal', 'calming'],
    temp: ['hot', 'iced'],
    sweetness: ['subtle', 'balanced'],
    dairy: 'none',
    caffeine: 'moderate',
    defaultSugar: '50%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Honey'],
    vibe: 'Warming cinnamon, cardamom, and clove sweetened with wildflower honey'
  },
  'Honey Lemonade': {
    flavorProfile: ['fruity', 'refreshing'],
    temp: ['iced'],
    sweetness: ['balanced'],
    dairy: 'none',
    caffeine: 'none',
    defaultSugar: '70%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Honey'],
    vibe: 'Crisp hand-squeezed citrus cooled with natural clover honey'
  },
  'Honey Lemonade Green Tea': {
    flavorProfile: ['refreshing', 'fruity'],
    temp: ['iced'],
    sweetness: ['balanced', 'subtle'],
    dairy: 'none',
    caffeine: 'moderate',
    defaultSugar: '50%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Honey'],
    vibe: 'Antioxidant jasmine green tea with bright lemon zest and amber honey'
  },
  'Honey Oolong Tea': {
    flavorProfile: ['herbal', 'calming', 'subtle'],
    temp: ['iced', 'hot'],
    sweetness: ['subtle', 'balanced'],
    dairy: 'none',
    caffeine: 'moderate',
    defaultSugar: '30%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Honey'],
    vibe: 'Roasted high-mountain oolong tea naturally sweetened with honey'
  },
  'Honey Pearl Milk Tea': {
    flavorProfile: ['creamy', 'balanced'],
    temp: ['iced', 'hot'],
    sweetness: ['balanced'],
    dairy: 'dairy',
    caffeine: 'high',
    defaultSugar: '70%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Tapioca Pearl Boba', 'Honey'],
    vibe: 'Smooth black milk tea infused with raw honey and chewy pearls'
  },
  'Honey Tea': {
    flavorProfile: ['herbal', 'calming'],
    temp: ['hot', 'iced'],
    sweetness: ['subtle'],
    dairy: 'none',
    caffeine: 'none',
    defaultSugar: '30%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Honey'],
    vibe: 'Simple, soothing hot water and pure honey steeped with light herbs'
  },
  'Lavender Milk Tea': {
    flavorProfile: ['herbal', 'creamy', 'calming'],
    temp: ['iced', 'hot'],
    sweetness: ['subtle', 'balanced'],
    dairy: 'dairy',
    caffeine: 'moderate',
    defaultSugar: '50%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Lavender Syrup'],
    vibe: 'Delicate floral French lavender blooms blended into creamy milk tea'
  },
  'Mango Green Milk Tea': {
    flavorProfile: ['fruity', 'creamy'],
    temp: ['iced'],
    sweetness: ['balanced'],
    dairy: 'dairy',
    caffeine: 'moderate',
    defaultSugar: '70%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Mango Syrup'],
    vibe: 'Silky floral green milk tea with sunny ripe mango nectar'
  },
  'Mango Green Tea': {
    flavorProfile: ['fruity', 'refreshing'],
    temp: ['iced'],
    sweetness: ['balanced', 'subtle'],
    dairy: 'none',
    caffeine: 'moderate',
    defaultSugar: '50%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Mango Syrup'],
    vibe: 'Crisp chilled jasmine green tea infused with tropical mango puree'
  },
  'Mango Passion Fruit Green Tea': {
    flavorProfile: ['fruity', 'refreshing'],
    temp: ['iced'],
    sweetness: ['balanced'],
    dairy: 'none',
    caffeine: 'moderate',
    defaultSugar: '70%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Mango Syrup', 'Passion Fruit Syrup'],
    vibe: 'Zesty passion fruit and golden mango over cold brew green tea'
  },
  'Mango Peach Green Tea': {
    flavorProfile: ['fruity', 'refreshing'],
    temp: ['iced'],
    sweetness: ['balanced'],
    dairy: 'none',
    caffeine: 'moderate',
    defaultSugar: '70%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Peach Syrup', 'Mango Syrup'],
    vibe: 'Juicy summer peaches and mango harmonized with fresh green tea'
  },
  'Peach Passion Fruit Tea': {
    flavorProfile: ['fruity', 'refreshing'],
    temp: ['iced'],
    sweetness: ['balanced'],
    dairy: 'none',
    caffeine: 'moderate',
    defaultSugar: '70%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Peach Syrup', 'Passion Fruit Syrup'],
    vibe: 'Sweet peach and vibrant passion fruit splash over chilled black tea'
  },
  'Peach Tea w/ Honey': {
    flavorProfile: ['fruity', 'calming', 'refreshing'],
    temp: ['iced', 'hot'],
    sweetness: ['balanced', 'subtle'],
    dairy: 'none',
    caffeine: 'moderate',
    defaultSugar: '50%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Peach Syrup', 'Honey'],
    vibe: 'Gentle peach nectar sweetened with organic honey over brisk tea'
  },
  'Strawberry Coconut Black Tea': {
    flavorProfile: ['fruity', 'refreshing'],
    temp: ['iced'],
    sweetness: ['balanced'],
    dairy: 'none',
    caffeine: 'high',
    defaultSugar: '70%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Strawberry Syrup', 'Coconut Syrup'],
    vibe: 'Bold black tea layered with ripe strawberry and creamy coconut aroma'
  },
  'Caramel Coffee Frappe Slush': {
    flavorProfile: ['bold', 'creamy', 'indulgent', 'caffeinated'],
    temp: ['blended', 'iced'],
    sweetness: ['sweet', 'balanced'],
    dairy: 'dairy',
    caffeine: 'high',
    defaultSugar: '70%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Caramel Syrup'],
    vibe: 'Frosty ice-blended dark roast espresso swirled with sweet caramel'
  },
  'Mango Passion Fruit Slush': {
    flavorProfile: ['fruity', 'refreshing'],
    temp: ['blended', 'iced'],
    sweetness: ['balanced', 'sweet'],
    dairy: 'none',
    caffeine: 'none',
    defaultSugar: '70%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Mango Syrup', 'Passion Fruit Syrup'],
    vibe: 'Crisp crushed-ice tropical slush bursting with mango and passion fruit'
  },
  'Peach Lemonade Slush': {
    flavorProfile: ['fruity', 'refreshing'],
    temp: ['blended', 'iced'],
    sweetness: ['balanced'],
    dairy: 'none',
    caffeine: 'none',
    defaultSugar: '70%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Peach Syrup'],
    vibe: 'Zesty frozen citrus lemonade blended smooth with juicy ripe peach'
  },
  'Strawberry Lychee Slush': {
    flavorProfile: ['fruity', 'refreshing'],
    temp: ['blended', 'iced'],
    sweetness: ['sweet', 'balanced'],
    dairy: 'none',
    caffeine: 'none',
    defaultSugar: '70%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Strawberry Syrup', 'Lychee Jelly'],
    vibe: 'Icy berry slush layered with fragrant, chewy lychee jelly'
  },
  'Strawberry Mango Smoothie': {
    flavorProfile: ['fruity', 'refreshing', 'sweet'],
    temp: ['blended', 'iced'],
    sweetness: ['sweet', 'balanced'],
    dairy: 'none',
    caffeine: 'none',
    defaultSugar: '70%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Strawberry Syrup', 'Mango Syrup'],
    vibe: 'Thick frosty smoothie blending sweet strawberries and golden mango'
  },
  'Taro Icy Slush': {
    flavorProfile: ['creamy', 'indulgent'],
    temp: ['blended', 'iced'],
    sweetness: ['balanced', 'sweet'],
    dairy: 'dairy',
    caffeine: 'none',
    defaultSugar: '70%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Tapioca Pearl Boba'],
    vibe: 'Frosty purple taro slush topped with chewy brown sugar tapioca pearls'
  },
  'Taro Pearl Milk Tea': {
    flavorProfile: ['creamy', 'indulgent'],
    temp: ['iced', 'hot'],
    sweetness: ['balanced', 'sweet'],
    dairy: 'dairy',
    caffeine: 'none',
    defaultSugar: '70%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Tapioca Pearl Boba'],
    vibe: 'Nutty, velvety purple taro with sweet vanilla tones and chewy boba'
  },
  'Thai Pearl Milk Tea': {
    flavorProfile: ['creamy', 'indulgent', 'bold'],
    temp: ['iced'],
    sweetness: ['sweet'],
    dairy: 'dairy',
    caffeine: 'high',
    defaultSugar: '100%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Tapioca Pearl Boba'],
    vibe: 'Iconic spiced orange Ceylon tea layered with sweet condensed cream'
  },
  'Toffee Pearl Milk Tea': {
    flavorProfile: ['creamy', 'indulgent', 'sweet'],
    temp: ['iced', 'hot'],
    sweetness: ['sweet', 'balanced'],
    dairy: 'dairy',
    caffeine: 'high',
    defaultSugar: '70%',
    defaultIce: 'Regular Ice',
    signatureAddOns: ['Tapioca Pearl Boba', 'Toffee Syrup'],
    vibe: 'Warm buttery toffee crunch notes fused with rich black milk tea'
  }
};

/**
 * Computes recommendation match scores for all menu items given quiz responses.
 *
 * @param {Array} menuItems - Array of menu items from /api/menu
 * @param {Object} quiz - Customer quiz answers
 * @param {Object} stats - Stats from /api/recommendations/stats (for adaptive boosting)
 * @returns {Array} Sorted list of recommendations with match % and rationale
 */
export function computeRecommendations(menuItems, quiz, stats = null) {
  if (!Array.isArray(menuItems) || menuItems.length === 0) return [];

  // Filter out dev/test and non-customizable items (Water / Food)
  const validDrinks = menuItems.filter(
    (m) => m.name && !/^(test|tester)$/i.test(m.name) && !isNonCustomizable(m.name)
  );

  // Build product rating map from stats for adaptive learning boost
  const ratingsMap = {};
  if (stats && Array.isArray(stats.productRatings)) {
    stats.productRatings.forEach((pr) => {
      ratingsMap[pr.product_name] = {
        avg: parseFloat(pr.avg_rating) || 0,
        count: parseInt(pr.review_count, 10) || 0
      };
    });
  }

  const results = validDrinks.map((drink) => {
    const traits = DRINK_TRAIT_CATALOG[drink.name] || {
      flavorProfile: ['balanced'],
      temp: ['iced'],
      sweetness: ['balanced'],
      dairy: 'dairy',
      caffeine: 'moderate',
      signatureAddOns: ['Tapioca Pearl Boba'],
      vibe: 'Delightfully handcrafted drink'
    };

    let score = 50; // baseline
    const matchedReasons = [];

    // 1. Flavor Matching (weight: +25)
    if (quiz.flavor) {
      if (traits.flavorProfile.includes(quiz.flavor)) {
        score += 25;
        if (quiz.flavor === 'fruity') matchedReasons.push('refreshing fruit notes');
        else if (quiz.flavor === 'creamy') matchedReasons.push('rich & silky texture');
        else if (quiz.flavor === 'bold') matchedReasons.push('deep, robust flavor');
        else if (quiz.flavor === 'herbal') matchedReasons.push('soothing herbal botanicals');
        else if (quiz.flavor === 'indulgent') matchedReasons.push('dessert-like indulgence');
      } else {
        score += 8;
      }
    }

    // 2. Temperature Compatibility (weight: +15)
    if (quiz.temp) {
      if (traits.temp.includes(quiz.temp)) {
        score += 15;
        matchedReasons.push(quiz.temp === 'hot' ? 'served hot & comforting' : 'crisply iced');
      } else {
        score += 4;
      }
    }

    // 3. Sweetness Preference (weight: +12)
    if (quiz.sweetness) {
      if (traits.sweetness.includes(quiz.sweetness)) {
        score += 12;
      } else {
        score += 5;
      }
    }

    // 4. Dairy / Plant-based (weight: +18)
    if (quiz.dairy) {
      if (quiz.dairy === 'non-dairy' || quiz.dairy === 'none') {
        if (traits.dairy === 'none') {
          score += 18;
          matchedReasons.push('100% dairy-free brew');
        } else {
          score += 2; // Can be customized with oat milk
        }
      } else if (quiz.dairy === 'dairy') {
        if (traits.dairy === 'dairy') {
          score += 18;
          matchedReasons.push('creamy milk body');
        } else {
          score += 8;
        }
      }
    }

    // 5. Caffeine Profile (weight: +15)
    if (quiz.caffeine) {
      if (traits.caffeine === quiz.caffeine) {
        score += 15;
        if (quiz.caffeine === 'high') matchedReasons.push('energizing kick');
        else if (quiz.caffeine === 'none') matchedReasons.push('caffeine-free relaxation');
        else matchedReasons.push('gentle caffeine balance');
      } else if (quiz.caffeine === 'moderate' && traits.caffeine !== 'none') {
        score += 10;
      }
    }

    // 6. Texture / Topping preference
    if (quiz.texture) {
      if (quiz.texture === 'boba' && traits.signatureAddOns.includes('Tapioca Pearl Boba')) {
        score += 8;
        matchedReasons.push('chewy tapioca pearls');
      } else if (quiz.texture === 'popping' && traits.signatureAddOns.some((a) => a.includes('Popping'))) {
        score += 8;
        matchedReasons.push('bursting fruit boba');
      }
    }

    // 7. Adaptive Feedback Boosting (PB-16 feedback loop)
    let adaptiveBoost = 0;
    let feedbackBadge = null;
    const history = ratingsMap[drink.name];
    if (history && history.avg >= 4.0) {
      // High satisfaction boost
      adaptiveBoost = Math.min(10, Math.round((history.avg - 3.5) * 8));
      score += adaptiveBoost;
      if (history.avg >= 4.5) {
        feedbackBadge = `⭐ Highly Rated (${history.avg}★ from ${history.count} reviews)`;
      }
    }

    // Clamp match percentage to 75% - 99%
    const matchPercentage = Math.min(99, Math.max(74, Math.round(score)));

    // Formulate personalized match explanation
    let rationale = `Matched because of its ${matchedReasons.slice(0, 3).join(', ')}.`;
    if (matchedReasons.length === 0) {
      rationale = `Matches your taste profile with balanced sweetness and handcrafted tea base.`;
    }

    return {
      drink,
      productName: drink.name,
      price: Number(drink.price),
      matchPercentage,
      traits,
      rationale,
      feedbackBadge,
      vibe: traits.vibe
    };
  });

  // Sort descending by match percentage
  results.sort((a, b) => b.matchPercentage - a.matchPercentage);

  return results;
}

/**
 * Builds pre-selected customization payload adhering to customer's quiz answers.
 */
export function buildRecommendedCustomization(rec, quiz) {
  const { traits, drink } = rec;

  let sugar = 'Regular Sugar';
  if (quiz.sweetness === 'subtle') sugar = 'Less Sugar';
  else if (quiz.sweetness === 'sweet') sugar = 'Extra Sugar';
  else if (quiz.sweetness === 'balanced') sugar = 'Half Sugar';

  const temperature = quiz.temp === 'hot' ? 'Hot' : 'Cold';
  let ice = 'Regular Ice';
  if (temperature === 'Hot') ice = 'Hot (No Ice)';
  else if (quiz.temp === 'blended') ice = 'Extra Ice';

  const addOns = [...(traits.signatureAddOns || [])];
  if (quiz.texture === 'popping' && !addOns.includes('Strawberry Popping Boba')) {
    addOns.push('Strawberry Popping Boba');
  } else if (quiz.texture === 'boba' && !addOns.includes('Tapioca Pearl Boba')) {
    addOns.push('Tapioca Pearl Boba');
  }

  const unitPrice = Number(drink.price) + addOns.length * 0.50;

  return {
    productName: rec.productName,
    size: 'Regular',
    quantity: 1,
    temperature,
    sugar,
    ice,
    addOns,
    removed: [],
    basePrice: Number(drink.price),
    unitPrice,
    itemTotal: unitPrice,
    quizDerived: true
  };
}
