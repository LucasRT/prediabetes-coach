'use strict';
/* Guidance content: limits, foods and the sources behind them.
   Sugar amounts are typical values for the serving shown; real products vary, so check labels. */

const SOURCES = {
  ahaSugar: { title: 'How much sugar is too much?', org: 'American Heart Association', url: 'https://www.heart.org/en/healthy-living/healthy-eating/eat-smart/sugar/how-much-sugar-is-too-much' },
  ahaAdded: { title: 'Added sugars', org: 'American Heart Association', url: 'https://www.heart.org/en/healthy-living/healthy-eating/eat-smart/sugar/added-sugars' },
  ahaTips: { title: 'Tips for cutting down on sugar', org: 'American Heart Association', url: 'https://www.heart.org/en/healthy-living/healthy-eating/eat-smart/sugar/tips-for-cutting-down-on-sugar' },
  dga: { title: 'Dietary Guidelines for Americans, 2025–2030', org: 'U.S. Dept. of Health and Human Services and USDA', url: 'https://odphp.health.gov/our-work/nutrition-physical-activity/dietary-guidelines/current-dietary-guidelines' },
  dgaHarvard: { title: 'Dietary Guidelines 2025–2030: what changed on added sugar', org: 'Harvard T.H. Chan School of Public Health', url: 'https://nutritionsource.hsph.harvard.edu/2026/01/09/dietary-guidelines-for-americans-2025-2030/' },
  cdcDrink: { title: 'Rethink your drink', org: 'CDC', url: 'https://www.cdc.gov/healthy-weight-growth/rethink-your-drink/' },
  rice: { title: 'Eating white rice regularly may raise type 2 diabetes risk', org: 'Harvard T.H. Chan School of Public Health', url: 'https://hsph.harvard.edu/news/eating-white-rice-regularly-may-raise-type-2-diabetes-risk' },
  riceBmj: { title: 'White rice consumption and risk of type 2 diabetes (BMJ meta-analysis)', org: 'BMJ, via PubMed', url: 'https://pubmed.ncbi.nlm.nih.gov/22422870/' },
  adaPrevent: { title: 'Standards of Care in Diabetes 2026, section 3: Prevention or delay of diabetes', org: 'American Diabetes Association', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12690170' },
  cdcTruth: { title: 'The surprising truth about prediabetes', org: 'CDC', url: 'https://www.cdc.gov/diabetes/prevention-type-2/truth-about-prediabetes.html' }
};

/* Daily limits. `sugar` depends on the sex chosen at setup (AHA gives separate limits). */
const LIMITS = {
  sugar: {
    label: 'Added sugar', unit: 'g',
    amount: (sex) => (sex === 'female' ? 25 : 36),
    why: (sex) => `The American Heart Association recommends no more than ${sex === 'female' ? '25 g (6 teaspoons)' : '36 g (9 teaspoons)'} of added sugar a day. The 2025–2030 Dietary Guidelines go further: no amount of added sugar is recommended, and in practice no more than about 10 g in a single meal.`,
    sources: ['ahaSugar', 'dgaHarvard']
  },
  drinks: {
    label: 'Sugary drinks', unit: '',
    amount: () => 0,
    why: () => 'The 2025–2030 Dietary Guidelines recommend avoiding sugar-sweetened drinks. They are the largest source of added sugar in the American diet and raise blood sugar quickly. Water, sparkling water, and unsweetened tea or coffee are the swaps.',
    sources: ['dgaHarvard', 'cdcDrink']
  },
  refined: {
    label: 'Refined grains', unit: 'servings',
    amount: () => 2,
    why: () => 'The Dietary Guidelines say to limit refined grains like white rice and white bread and choose whole grains instead, but give no exact number. This app uses 2 servings a day (1 cup of cooked white rice) as its target. A Harvard analysis found each daily large bowl of white rice was linked to about 10% higher type 2 diabetes risk.',
    sources: ['dgaHarvard', 'rice']
  }
};

/* Foods. sugar = grams of added sugar, drinks = sugary drinks counted, refined = servings of refined grain (1 serving = 1 oz-equivalent, e.g. ½ cup cooked rice or 1 slice bread). */
const FOODS = [
  { id: 'milkchoc', group: 'Sweets', label: 'Milk chocolate bar', serving: '1 standard bar, 1.5 oz', sugar: 22, swap: 'darkchoc' },
  { id: 'darkchoc', group: 'Sweets', label: 'Dark chocolate, 70% or more', serving: '1 oz, about 3 squares', sugar: 7, good: true },
  { id: 'candy', group: 'Sweets', label: 'Candy', serving: '1 fun-size pack', sugar: 10 },
  { id: 'cookie', group: 'Sweets', label: 'Cookie', serving: '1 medium', sugar: 8 },
  { id: 'cake', group: 'Sweets', label: 'Cake or pastry', serving: '1 slice', sugar: 25 },
  { id: 'donut', group: 'Sweets', label: 'Glazed donut', serving: '1 donut', sugar: 12, refined: 2 },
  { id: 'icecream', group: 'Sweets', label: 'Ice cream', serving: '½ cup', sugar: 14 },
  { id: 'yogurt', group: 'Sweets', label: 'Sweetened yogurt', serving: '1 cup (6 oz)', sugar: 12, swap: 'plainyog' },
  { id: 'cereal', group: 'Sweets', label: 'Sweetened cereal', serving: '1 cup', sugar: 12, refined: 1 },
  { id: 'sugartsp', group: 'Sweets', label: 'Sugar or syrup in coffee or tea', serving: '1 teaspoon', sugar: 4 },

  { id: 'soda', group: 'Drinks', label: 'Soda', serving: '12 oz can', sugar: 39, drinks: 1, swap: 'water' },
  { id: 'sweettea', group: 'Drinks', label: 'Sweet tea or lemonade', serving: '16 oz', sugar: 32, drinks: 1, swap: 'water' },
  { id: 'coffeedrink', group: 'Drinks', label: 'Sweetened coffee drink', serving: '16 oz', sugar: 30, drinks: 1, swap: 'water' },
  { id: 'energy', group: 'Drinks', label: 'Energy or sports drink', serving: '16 oz', sugar: 40, drinks: 1, swap: 'water' },
  { id: 'juice', group: 'Drinks', label: 'Fruit juice', serving: '8 oz glass', sugar: 0, drinks: 1, note: 'Juice has no added sugar by label rules, but it counts as a sugary drink because it raises blood sugar like one.', swap: 'water' },

  { id: 'whiterice', group: 'Grains', label: 'White rice', serving: '1 cup cooked', refined: 2, swap: 'brownrice' },
  { id: 'whitebread', group: 'Grains', label: 'White bread', serving: '1 slice', refined: 1, swap: 'wwbread' },
  { id: 'pasta', group: 'Grains', label: 'Pasta', serving: '1 cup cooked', refined: 2 },
  { id: 'bagel', group: 'Grains', label: 'Bagel', serving: '1 regular', refined: 4, swap: 'wwbread' },
  { id: 'tortilla', group: 'Grains', label: 'Flour tortilla or wrap', serving: '1 large', refined: 2 },
  { id: 'noodles', group: 'Grains', label: 'Noodles or ramen', serving: '1 cup cooked', refined: 2 },

  { id: 'water', group: 'Better choices', label: 'Water or sparkling water', serving: '1 glass', good: true },
  { id: 'brownrice', group: 'Better choices', label: 'Brown rice or quinoa', serving: '1 cup cooked', good: true },
  { id: 'wwbread', group: 'Better choices', label: '100% whole-wheat bread', serving: '1 slice', good: true },
  { id: 'plainyog', group: 'Better choices', label: 'Plain yogurt with berries', serving: '1 cup', good: true },
  { id: 'fruit', group: 'Better choices', label: 'Whole fruit', serving: '1 piece or 1 cup', good: true },
  { id: 'veg', group: 'Better choices', label: 'Vegetables', serving: '1 cup', good: true }
];
const FOOD = Object.fromEntries(FOODS.map((f) => [f.id, f]));
const GROUPS = ['Sweets', 'Drinks', 'Grains', 'Better choices'];
const MEAL_SUGAR = 10; // DGA 2025–2030, in practice: no more than about 10 g added sugar per meal
