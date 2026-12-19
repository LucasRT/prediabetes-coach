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

/* ---------- exercise ---------- */
Object.assign(SOURCES, {
  adaTargets: { title: 'Physical activity targets to aim for', org: 'American Diabetes Association', url: 'https://diabetes.org/health-wellness/fitness/weekly-exercise-targets' },
  acsm: { title: 'Exercise/physical activity in individuals with type 2 diabetes: a consensus statement', org: 'American College of Sports Medicine, 2022 (PubMed)', url: 'https://pubmed.ncbi.nlm.nih.gov/35029593/' },
  acsmSummary: { title: 'Physical activity in type 2 diabetes: ACSM consensus summary', org: 'American Academy of Family Physicians', url: 'https://www.aafp.org/afp/2023/0100/practice-guidelines-physical-activity-diabetes' },
  pag: { title: 'Top 10 things to know: Physical Activity Guidelines for Americans', org: 'U.S. Dept. of Health and Human Services', url: 'https://odphp.health.gov/our-work/nutrition-physical-activity/physical-activity-guidelines/current-guidelines/top-10-things-know' }
});

const WEEKLY_MINUTES = 150; // ADA Standards of Care 2026 and ADA targets: at least 150 min/week moderate activity

/* Progression by week of the plan. ACSM and ADA: start with moderate weights for 10–15 reps,
   then progress to heavier weights for 8–10 reps. The exact week boundaries are this app's choice. */
const PHASES = [
  { from: 1, to: 2, name: 'Learn the moves', sets: 2, reps: '12–15', effort: 'Light. Stop each set with 4 or more reps left in the tank. Focus on form.' },
  { from: 3, to: 4, name: 'Build volume', sets: 3, reps: '10–12', effort: 'Moderate. Stop each set with about 3 reps left.' },
  { from: 5, to: 99, name: 'Get stronger', sets: 3, reps: '8–10', effort: 'Moderately hard. Stop with about 2 reps left. When you hit the top of the range on every set, add a little weight next time.' }
];

/* how: short form cues. url: an exercise demo where one was checked.
   load: how the weight is logged. each = per dumbbell, one = a single dumbbell, stack = machine or cable stack.
   Exercises without load are bodyweight and have no weight to log. */
const EXERCISES = {
  gobletSquat: { name: 'Goblet squat', load: 'one', how: 'Hold a dumbbell at your chest. Feet shoulder-width apart, sit your hips back and down until thighs are about parallel, chest up, knees tracking over toes. Stand up by pushing through your whole foot.', url: 'https://www.acefitness.org/resources/everyone/exercise-library/362/goblet-squat/' },
  dbBench: { name: 'Dumbbell bench press', load: 'each', how: 'Lie on a flat bench, dumbbells over your chest. Lower them slowly to chest level, elbows at about 45° from your body, then press back up. Keep your feet planted.', url: 'https://www.acefitness.org/resources/everyone/exercise-library/19/chest-press/' },
  cableRow: { name: 'Seated row (cable or machine)', load: 'stack', how: 'Sit tall, knees slightly bent. Pull the handle to your lower ribs, squeezing your shoulder blades together, then let your arms extend slowly. Don\'t lean back to cheat the weight.', url: 'https://www.acefitness.org/resources/everyone/exercise-library/168/seated-row/' },
  plank: { name: 'Plank', how: 'Forearms on the floor under your shoulders, body in a straight line from head to heels. Brace your stomach as if about to be poked. Hold 20–40 seconds per set instead of reps.', timed: true, url: 'https://www.acefitness.org/resources/everyone/exercise-library/32/front-plank/' },
  rdl: { name: 'Romanian deadlift', load: 'each', how: 'Hold dumbbells in front of your thighs. With a slight knee bend and a flat back, push your hips back and lower the weights along your legs to mid-shin, then drive your hips forward to stand.', url: 'https://www.acefitness.org/resources/everyone/exercise-library/317/romanian-deadlift/' },
  pulldown: { name: 'Lat pulldown', load: 'stack', how: 'Grip the bar a little wider than your shoulders. Pull it to your upper chest, leading with your elbows, then let it rise slowly. Keep your torso nearly upright.', url: 'https://www.acefitness.org/resources/everyone/exercise-library/158/seated-lat-pulldown/' },
  shoulderPress: { name: 'Seated dumbbell shoulder press', load: 'each', how: 'Sit with back support, dumbbells at shoulder height. Press overhead until arms are nearly straight, then lower slowly. Don\'t arch your lower back.' },
  birdDog: { name: 'Bird-dog', how: 'On hands and knees, hands under shoulders and knees under hips. Reach one arm forward and the opposite leg back until both are level with your body, hold for a breath, then return and switch. Keep your hips level. Count each side as one rep.', url: 'https://www.acefitness.org/resources/everyone/exercise-library/14/bird-dog/' },
  legPress: { name: 'Leg press', load: 'stack', how: 'Feet shoulder-width on the platform. Lower until knees are at about 90° without your lower back lifting off the seat, then press back up without locking your knees.' },
  pushUp: { name: 'Push-up (incline if needed)', how: 'Hands a bit wider than shoulders, body straight. Lower your chest toward the floor or a bench, then push back up. Use a bench or bar to make it easier until you can do full ones.', url: 'https://www.acefitness.org/resources/everyone/exercise-library/41/push-up/' },
  bentRow: { name: 'Dumbbell bent-over row', load: 'each', how: 'Hinge forward with a flat back, dumbbells hanging. Pull them to your hips, squeezing your shoulder blades, then lower slowly.', url: 'https://www.acefitness.org/resources/everyone/exercise-library/12/bent-over-row/' },
  carry: { name: "Farmer's carry", load: 'each', how: 'Hold a heavy dumbbell in each hand at your sides. Walk tall with slow, steady steps for about 30–40 meters per set. Keep your shoulders back and don\'t lean.', timed: true }
};

/* Weekly template by weekday (0 = Sunday). Strength days are not back to back (ACSM, ADA),
   and there are never more than 2 days in a row without activity (ADA). Cardio minutes add up to 150. */
const SESSIONS = {
  A: { title: 'Strength A, full body', type: 'strength', exercises: ['gobletSquat', 'dbBench', 'cableRow', 'plank'], cardio: 15 },
  B: { title: 'Strength B, full body', type: 'strength', exercises: ['rdl', 'pulldown', 'shoulderPress', 'birdDog'], cardio: 15 },
  C: { title: 'Strength C, full body', type: 'strength', exercises: ['legPress', 'pushUp', 'bentRow', 'carry'], cardio: 15 },
  cardio: { title: 'Cardio, 30 minutes', type: 'cardio', cardio: 30, how: 'Incline treadmill walk, bike or elliptical at a moderate pace: you can talk but not sing. Warm up for the first 5 minutes.' },
  long: { title: 'Long walk or ride, 45 minutes', type: 'cardio', cardio: 45, how: 'Outdoors or in the gym at an easy-to-moderate pace. A good day to walk after a meal.' },
  rest: { title: 'Rest day', type: 'rest', cardio: 0, how: 'Recovery is part of the plan. A walk after meals still helps your blood sugar.' }
};
const WEEK = ['rest', 'A', 'cardio', 'B', 'cardio', 'C', 'long'];

/* Daily habits, each with a source. */
const HABITS = [
  { id: 'mealwalk', label: 'Walk 10 minutes after a meal', max: 3, minutes: 10, why: 'Activity after meals gives the best blood sugar control. Self-paced walking around dinnertime lowers glucose better than evening exercise later on.', sources: ['acsmSummary', 'acsm'] },
  { id: 'breaksit', label: 'Move 3 minutes for every 30 minutes sitting', max: 8, why: 'Breaking up sitting with about 3 minutes of light activity every 30 minutes improves blood sugar control.', sources: ['acsmSummary'] }
];

/* Learn tab: the reading list, grouped. */
const READING = [
  { title: 'Start here: prediabetes', intro: 'Prediabetes is common and usually has no symptoms, but it can be reversed. Weight loss of 5–7% plus 150 minutes a week of activity cuts the risk of type 2 diabetes.', items: ['cdcTruth', 'adaPrevent'] },
  { title: 'Sugar and drinks', intro: 'Why added sugar and sugary drinks matter most, how much is too much, and easy ways to cut back.', items: ['ahaSugar', 'ahaAdded', 'ahaTips', 'cdcDrink'] },
  { title: 'Carbs and the new dietary guidelines', intro: 'The 2025–2030 guidelines push for whole foods, fewer refined carbs and as little added sugar as possible.', items: ['dgaHarvard', 'dga', 'rice', 'riceBmj'] },
  { title: 'Exercise', intro: 'How much to move, why strength training matters, and why walking after meals helps blood sugar.', items: ['adaTargets', 'acsmSummary', 'acsm', 'pag'] }
];
