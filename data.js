'use strict';
/* Guidance content: limits, foods and the sources behind them.
   Carb and sugar amounts are typical values for the serving shown; real products vary, so check labels. */

const SOURCES = {
  hopkinsCarbs: { title: 'Carbs count when managing diabetes', org: 'Johns Hopkins Medicine', url: 'https://www.hopkinsmedicine.org/health/wellness-and-prevention/carbs-count-when-managing-diabetes' },
  adaNutrition: { title: 'Nutrition therapy for adults with diabetes or prediabetes: a consensus report', org: 'American Diabetes Association, Diabetes Care 2019', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7011201/' },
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

/* Daily limit. One number to watch: grams of carbohydrate, since all carbs (sugar, rice, bread, noodles)
   turn into blood sugar. Johns Hopkins gives 60–75 g per meal for most men with diabetes and 45–60 g for women;
   the daily limit is 3 meals at the low end of that range, and a single meal above the top of it gets a note.
   The ADA says there is no one ideal amount of carbohydrate, so this is the app's own choice. */
const LIMITS = {
  carbs: {
    label: 'Carbs', unit: 'g',
    amount: (sex) => (sex === 'female' ? 135 : 180),
    meal: (sex) => (sex === 'female' ? 60 : 75),
    why: (sex) => `All carbohydrate, from sugar to rice and bread, is broken down into glucose, so carb grams are the most direct way to see what raises your blood sugar. Johns Hopkins Medicine suggests about ${sex === 'female' ? '45–60 g of carbs per meal for most women' : '60–75 g of carbs per meal for most men'} with diabetes. This app's daily limit, ${sex === 'female' ? 135 : 180} g, is three meals at the low end of that range. The American Diabetes Association says there is no single ideal amount for everyone, and that for people with diabetes, cutting back on total carbs has the most evidence for improving blood sugar, so ask your doctor or a dietitian about your own number. Added sugar is shown too: it counts in the carbs, and the American Heart Association recommends no more than ${sex === 'female' ? '25' : '36'} g a day.`,
    sources: ['hopkinsCarbs', 'adaNutrition', 'ahaSugar']
  }
};
/* Added sugar is not a limit any more, but each food still shows it, and the day's total is shown under the carbs bar. */
const SUGAR_GUIDE = (sex) => (sex === 'female' ? 25 : 36); // AHA daily added sugar limit

/* Foods. carbs = grams of total carbohydrate, sugar = grams of added sugar within it (at 100% sweetness where levels: true
   offers 0–100% choices; those buttons change only the sugar part of the carbs)
   (1 serving = 1 oz-equivalent, e.g. ½ cup cooked rice or 1 slice bread), good = a better choice.
   Foods with none of these count toward no limit. k = extra search words, including Chinese names.
   Values are typical for the serving shown (USDA FoodData Central and common labels); real products vary. */
const FOODS = [
  // Sweets and desserts
  { id: 'milkchoc', group: 'Sweets', label: 'Milk chocolate bar', serving: '1 standard bar, 1.5 oz', carbs: 26, sugar: 22, swap: 'darkchoc', k: 'candy bar snickers hershey 巧克力 牛奶巧克力' },
  { id: 'darkchoc', group: 'Sweets', label: 'Dark chocolate, 70% or more', serving: '1 oz, about 3 squares', carbs: 13, sugar: 7, good: true, k: '黑巧克力 巧克力' },
  { id: 'candy', group: 'Sweets', label: 'Candy', serving: '1 fun-size pack', carbs: 14, sugar: 10, k: 'sweets gummies lollipop 糖果 糖 软糖' },
  { id: 'cookie', group: 'Sweets', label: 'Cookie', serving: '1 medium', carbs: 15, sugar: 8, k: 'biscuit oreo 饼干 曲奇' },
  { id: 'cake', group: 'Sweets', label: 'Cake or pastry', serving: '1 slice', carbs: 45, sugar: 25, k: 'birthday cake cupcake 蛋糕 甜点' },
  { id: 'cheesecake', group: 'Sweets', label: 'Cheesecake', serving: '1 slice', carbs: 32, sugar: 20, k: '芝士蛋糕 奶酪蛋糕' },
  { id: 'pie', group: 'Sweets', label: 'Fruit pie', serving: '1 slice', carbs: 45, sugar: 18, k: 'apple pie 派 苹果派' },
  { id: 'brownie', group: 'Sweets', label: 'Brownie', serving: '1 square', carbs: 25, sugar: 18, k: '布朗尼' },
  { id: 'donut', group: 'Sweets', label: 'Glazed donut', serving: '1 donut', carbs: 25, sugar: 12, k: 'doughnut 甜甜圈 甜圈' },
  { id: 'muffin', group: 'Sweets', label: 'Muffin', serving: '1 medium', carbs: 50, sugar: 24, k: 'blueberry muffin 松饼 玛芬' },
  { id: 'croissant', group: 'Sweets', label: 'Croissant', serving: '1 medium', carbs: 26, sugar: 5, k: '可颂 牛角包' },
  { id: 'cinnroll', group: 'Sweets', label: 'Cinnamon roll', serving: '1 roll', carbs: 50, sugar: 25, k: '肉桂卷' },
  { id: 'icecream', group: 'Sweets', label: 'Ice cream', serving: '½ cup', carbs: 16, sugar: 14, k: 'gelato 冰淇淋 雪糕' },
  { id: 'frozyog', group: 'Sweets', label: 'Frozen yogurt', serving: '½ cup', carbs: 20, sugar: 17, k: 'froyo 冻酸奶' },
  { id: 'popsicle', group: 'Sweets', label: 'Ice pop or popsicle', serving: '1 bar', carbs: 12, sugar: 10, k: '冰棍 冰棒' },
  { id: 'pudding', group: 'Sweets', label: 'Pudding', serving: '1 cup (4 oz)', carbs: 25, sugar: 15, k: '布丁' },
  { id: 'yogurt', group: 'Sweets', label: 'Sweetened yogurt', serving: '1 cup (6 oz)', carbs: 25, sugar: 12, swap: 'plainyog', k: 'flavored yogurt 酸奶 果味酸奶 甜酸奶' },
  { id: 'cereal', group: 'Sweets', label: 'Sweetened cereal', serving: '1 cup', carbs: 30, sugar: 12, k: 'breakfast cereal frosted flakes 麦片 早餐麦片' },
  { id: 'granola', group: 'Sweets', label: 'Granola', serving: '½ cup', carbs: 35, sugar: 10, k: '格兰诺拉 燕麦脆' },
  { id: 'granolabar', group: 'Sweets', label: 'Granola or cereal bar', serving: '1 bar', carbs: 18, sugar: 8, k: 'protein bar 能量棒 谷物棒' },
  { id: 'instoat', group: 'Sweets', label: 'Flavored instant oatmeal', serving: '1 packet', carbs: 30, sugar: 12, swap: 'oatmeal', k: 'oats 速溶燕麦 燕麦片' },
  { id: 'sugartsp', group: 'Sweets', label: 'Sugar or syrup in coffee or tea', serving: '1 teaspoon', carbs: 4, sugar: 4, k: 'sweetener honey 糖 白糖 蜂蜜 糖浆' },
  { id: 'honey', group: 'Sweets', label: 'Honey, jam or maple syrup', serving: '1 tablespoon', carbs: 14, sugar: 12, k: 'jelly preserves syrup 蜂蜜 果酱 枫糖浆' },
  { id: 'nutella', group: 'Sweets', label: 'Chocolate hazelnut spread', serving: '2 tablespoons', carbs: 23, sugar: 21, k: 'nutella 能多益 巧克力酱' },
  { id: 'mooncake', group: 'Sweets', label: 'Mooncake', serving: '1 small (about 2 oz)', carbs: 35, sugar: 20, k: '月饼' },
  { id: 'tangyuan', group: 'Sweets', label: 'Sweet rice balls (tangyuan)', serving: '5 balls', carbs: 30, sugar: 15, k: 'glutinous rice 汤圆 元宵' },
  { id: 'redbean', group: 'Sweets', label: 'Red bean or sesame dessert soup', serving: '1 bowl', carbs: 40, sugar: 20, k: '红豆沙 芝麻糊 糖水 甜汤' },
  { id: 'eggtart', group: 'Sweets', label: 'Egg tart', serving: '1 tart', carbs: 20, sugar: 8, k: '蛋挞' },

  // Drinks
  { id: 'soda', group: 'Drinks', label: 'Soda', serving: '12 oz can', carbs: 39, sugar: 39, swap: 'water', k: 'coke cola pop sprite pepsi 可乐 汽水 雪碧 碳酸饮料' },
  { id: 'sweettea', group: 'Drinks', label: 'Sweet tea or lemonade', serving: '16 oz', carbs: 33, sugar: 32, levels: true, swap: 'water', k: 'iced tea fruit tea 冰红茶 柠檬水 甜茶 果茶 水果茶 柠檬茶' },
  { id: 'coffeedrink', group: 'Drinks', label: 'Sweetened coffee drink', serving: '16 oz', carbs: 45, sugar: 30, swap: 'water', k: 'latte mocha frappuccino caramel starbucks 拿铁 摩卡 星冰乐 咖啡' },
  { id: 'bubbletea', group: 'Drinks', label: 'Bubble tea', serving: '16 oz', carbs: 62, sugar: 38, levels: true, swap: 'tea', k: 'boba milk tea 奶盖 奶茶 珍珠奶茶 波霸' },
  { id: 'energy', group: 'Drinks', label: 'Energy or sports drink', serving: '16 oz', carbs: 40, sugar: 40, swap: 'water', k: 'gatorade red bull monster 运动饮料 能量饮料 红牛' },
  { id: 'juice', group: 'Drinks', label: 'Fruit juice', serving: '8 oz glass', carbs: 26, sugar: 22, note: 'Juice sugar is not "added" by label rules, but this app shows it as sugar because it raises blood sugar like soda does.', swap: 'water', k: 'orange juice apple juice oj 果汁 橙汁 苹果汁' },
  { id: 'smoothie', group: 'Drinks', label: 'Fruit smoothie, store-bought', serving: '16 oz', carbs: 50, sugar: 10, swap: 'water', k: 'shake 奶昔 果昔 思慕雪' },
  { id: 'chocmilk', group: 'Drinks', label: 'Chocolate milk', serving: '8 oz', carbs: 26, sugar: 12, k: '巧克力牛奶 巧克力奶' },
  { id: 'hotchoc', group: 'Drinks', label: 'Hot chocolate', serving: '12 oz', carbs: 35, sugar: 25, k: 'cocoa 热巧克力 可可' },
  { id: 'sweetsoy', group: 'Drinks', label: 'Sweetened soy milk', serving: '1 cup', carbs: 15, sugar: 10, swap: 'soymilk', k: '甜豆浆 豆浆 豆奶' },
  { id: 'milkshake', group: 'Drinks', label: 'Milkshake', serving: '16 oz', carbs: 80, sugar: 60, k: '奶昔' },
  { id: 'water', group: 'Drinks', label: 'Water or sparkling water', serving: '1 glass', carbs: 0, good: true, k: 'seltzer 水 白开水 矿泉水 苏打水 气泡水' },
  { id: 'tea', group: 'Drinks', label: 'Unsweetened tea', serving: '1 cup', carbs: 0, good: true, k: 'green tea black tea herbal 茶 绿茶 红茶 乌龙茶 无糖茶' },
  { id: 'coffee', group: 'Drinks', label: 'Black coffee or unsweetened latte', serving: '1 cup', carbs: 5, good: true, k: 'espresso americano 咖啡 黑咖啡 美式' },
  { id: 'milk', group: 'Drinks', label: 'Milk', serving: '1 cup', carbs: 12, k: 'dairy 牛奶 纯牛奶' },
  { id: 'soymilk', group: 'Drinks', label: 'Unsweetened soy or almond milk', serving: '1 cup', carbs: 3, good: true, k: 'oat milk 无糖豆浆 豆浆 杏仁奶' },
  { id: 'dietsoda', group: 'Drinks', label: 'Diet or zero-sugar soda', serving: '12 oz can', carbs: 0, k: 'diet coke coke zero 零度可乐 无糖可乐 健怡' },
  { id: 'beer', group: 'Drinks', label: 'Beer', serving: '12 oz', carbs: 13, k: 'alcohol 啤酒' },
  { id: 'wine', group: 'Drinks', label: 'Wine', serving: '5 oz glass', carbs: 4, k: 'alcohol 红酒 葡萄酒 白葡萄酒' },
  { id: 'cocktail', group: 'Drinks', label: 'Sweet cocktail', serving: '1 drink', carbs: 25, sugar: 20, k: 'margarita mojito 鸡尾酒' },

  // Grains, bread and starches
  { id: 'whiterice', group: 'Grains', label: 'White rice', serving: '1 cup cooked', carbs: 45, swap: 'brownrice', k: 'rice steamed rice 米饭 白米饭 白饭 大米' },
  { id: 'friedrice', group: 'Grains', label: 'Fried rice', serving: '1 cup', carbs: 45, swap: 'brownrice', k: '炒饭 蛋炒饭' },
  { id: 'congee', group: 'Grains', label: 'Rice porridge (congee)', serving: '1 bowl', carbs: 30, k: 'jook 粥 白粥 稀饭' },
  { id: 'stickyrice', group: 'Grains', label: 'Sticky rice', serving: '1 cup cooked', carbs: 45, k: 'glutinous rice zongzi 糯米 粽子 糯米饭' },
  { id: 'whitebread', group: 'Grains', label: 'White bread', serving: '1 slice', carbs: 13, swap: 'wwbread', k: 'toast 面包 白面包 吐司' },
  { id: 'bun', group: 'Grains', label: 'Burger or hot dog bun', serving: '1 bun', carbs: 22, sugar: 3, k: 'roll 汉堡包 面包' },
  { id: 'mantou', group: 'Grains', label: 'Steamed bun (mantou)', serving: '1 bun', carbs: 35, sugar: 3, k: '馒头 花卷' },
  { id: 'baozi', group: 'Grains', label: 'Stuffed steamed bun (baozi)', serving: '1 bun', carbs: 30, k: 'bao 包子 肉包 菜包 叉烧包' },
  { id: 'pasta', group: 'Grains', label: 'Pasta', serving: '1 cup cooked', carbs: 43, swap: 'wwpasta', k: 'spaghetti macaroni 意面 意大利面 通心粉' },
  { id: 'noodles', group: 'Grains', label: 'Noodles or ramen', serving: '1 cup cooked', carbs: 40, k: 'lo mein udon instant noodles 面条 面 拉面 方便面 泡面 乌冬' },
  { id: 'ricenoodle', group: 'Grains', label: 'Rice noodles', serving: '1 cup cooked', carbs: 44, k: 'pho vermicelli 米粉 河粉 粉 米线' },
  { id: 'bagel', group: 'Grains', label: 'Bagel', serving: '1 regular', carbs: 50, swap: 'wwbread', k: '贝果' },
  { id: 'tortilla', group: 'Grains', label: 'Flour tortilla or wrap', serving: '1 large', carbs: 36, k: 'burrito wrap 墨西哥卷饼 卷饼 饼' },
  { id: 'pancake', group: 'Grains', label: 'Pancakes or waffles', serving: '2 medium, no syrup', carbs: 30, sugar: 5, k: 'waffle 煎饼 松饼 华夫饼 薄饼' },
  { id: 'crackers', group: 'Grains', label: 'Crackers', serving: '6 crackers', carbs: 12, k: 'saltines ritz 苏打饼干 饼干' },
  { id: 'youtiao', group: 'Grains', label: 'Fried dough stick (youtiao)', serving: '1 stick', carbs: 30, k: '油条' },
  { id: 'scallionpancake', group: 'Grains', label: 'Scallion pancake', serving: '1 pancake', carbs: 35, k: '葱油饼 葱花饼 烧饼 煎饼果子' },
  { id: 'softpretzel', group: 'Grains', label: 'Soft pretzel', serving: '1 soft pretzel', carbs: 80, k: '椒盐卷饼' },
  { id: 'brownrice', group: 'Grains', label: 'Brown rice or quinoa', serving: '1 cup cooked', carbs: 42, good: true, k: 'whole grain wild rice 糙米 糙米饭 藜麦 杂粮饭 五谷饭' },
  { id: 'wwbread', group: 'Grains', label: '100% whole-wheat bread', serving: '1 slice', carbs: 12, good: true, k: 'whole grain bread 全麦面包 全麦吐司' },
  { id: 'wwpasta', group: 'Grains', label: 'Whole-wheat pasta', serving: '1 cup cooked', carbs: 37, good: true, k: '全麦意面' },
  { id: 'oatmeal', group: 'Grains', label: 'Plain oatmeal', serving: '1 cup cooked', carbs: 27, good: true, k: 'oats porridge steel cut 燕麦 燕麦粥 麦片粥' },
  { id: 'corn', group: 'Grains', label: 'Corn on the cob', serving: '1 ear', carbs: 19, good: true, k: '玉米' },
  { id: 'potato', group: 'Grains', label: 'Potato, baked or boiled', serving: '1 medium', carbs: 37, k: 'mashed potatoes 土豆 马铃薯 土豆泥' },
  { id: 'sweetpotato', group: 'Grains', label: 'Sweet potato', serving: '1 medium', carbs: 26, good: true, k: 'yam 红薯 地瓜 番薯' },
  { id: 'fries', group: 'Grains', label: 'French fries', serving: '1 medium order', carbs: 45, k: 'chips 薯条' },

  // Protein
  { id: 'chicken', group: 'Protein', label: 'Chicken breast, grilled or baked', serving: '4 oz', carbs: 0, good: true, k: 'poultry 鸡肉 鸡胸肉 烤鸡' },
  { id: 'friedchicken', group: 'Protein', label: 'Fried chicken', serving: '2 pieces', carbs: 15, k: 'nuggets wings kfc 炸鸡 鸡块 鸡翅' },
  { id: 'fish', group: 'Protein', label: 'Fish, grilled or baked', serving: '4 oz', carbs: 0, good: true, k: 'salmon tuna cod 鱼 三文鱼 金枪鱼 鳕鱼 蒸鱼' },
  { id: 'shrimp', group: 'Protein', label: 'Shrimp or seafood', serving: '4 oz', carbs: 0, good: true, k: 'prawns crab 虾 海鲜 螃蟹' },
  { id: 'eggs', group: 'Protein', label: 'Eggs', serving: '2 eggs', carbs: 1, good: true, k: 'boiled scrambled omelet 鸡蛋 蛋 煮鸡蛋 炒鸡蛋 茶叶蛋' },
  { id: 'tofu', group: 'Protein', label: 'Tofu', serving: '½ cup', carbs: 2, good: true, k: '豆腐 豆干' },
  { id: 'beans', group: 'Protein', label: 'Beans or lentils', serving: '½ cup cooked', carbs: 20, good: true, k: 'chickpeas black beans legumes 豆 豆子 扁豆 鹰嘴豆 黑豆' },
  { id: 'edamame', group: 'Protein', label: 'Edamame', serving: '½ cup', carbs: 7, good: true, k: '毛豆' },
  { id: 'nuts', group: 'Protein', label: 'Nuts', serving: '1 oz, a small handful', carbs: 6, good: true, k: 'almonds walnuts peanuts cashews 坚果 杏仁 核桃 花生 腰果' },
  { id: 'peanutbutter', group: 'Protein', label: 'Peanut butter', serving: '2 tablespoons', carbs: 7, sugar: 3, k: '花生酱' },
  { id: 'beef', group: 'Protein', label: 'Beef, steak or pork', serving: '4 oz', carbs: 0, k: 'red meat 牛肉 牛排 猪肉 排骨' },
  { id: 'bacon', group: 'Protein', label: 'Bacon, sausage or ham', serving: '2 slices or 1 link', carbs: 1, k: 'processed meat hot dog 培根 香肠 火腿 腊肉 腊肠' },
  { id: 'jerky', group: 'Protein', label: 'Beef jerky', serving: '1 oz', carbs: 9, sugar: 6, k: '牛肉干 肉干' },

  // Dairy
  { id: 'plainyog', group: 'Dairy', label: 'Plain yogurt with berries', serving: '1 cup', carbs: 25, good: true, k: 'greek yogurt unsweetened 原味酸奶 无糖酸奶 希腊酸奶' },
  { id: 'cheese', group: 'Dairy', label: 'Cheese', serving: '1 oz slice', carbs: 0, k: 'cheddar mozzarella 奶酪 芝士' },
  { id: 'cottage', group: 'Dairy', label: 'Cottage cheese', serving: '½ cup', carbs: 4, good: true, k: '茅屋奶酪 白软干酪' },

  // Fruit and vegetables
  { id: 'fruit', group: 'Fruit and veg', label: 'Whole fruit', serving: '1 piece or 1 cup', carbs: 20, good: true, k: '水果' },
  { id: 'apple', group: 'Fruit and veg', label: 'Apple or pear', serving: '1 medium', carbs: 25, good: true, k: '苹果 梨' },
  { id: 'banana', group: 'Fruit and veg', label: 'Banana', serving: '1 medium', carbs: 27, good: true, k: '香蕉' },
  { id: 'berries', group: 'Fruit and veg', label: 'Berries', serving: '1 cup', carbs: 17, good: true, k: 'strawberries blueberries raspberries 草莓 蓝莓 树莓 莓' },
  { id: 'orange', group: 'Fruit and veg', label: 'Orange or tangerine', serving: '1 medium', carbs: 15, good: true, k: 'mandarin clementine 橙子 橘子 柑' },
  { id: 'grapes', group: 'Fruit and veg', label: 'Grapes, melon or mango', serving: '1 cup', carbs: 25, good: true, k: 'watermelon cantaloupe pineapple 葡萄 西瓜 哈密瓜 芒果 菠萝' },
  { id: 'driedfruit', group: 'Fruit and veg', label: 'Dried fruit', serving: '¼ cup', carbs: 30, k: 'raisins dates cranberries 果干 葡萄干 红枣 蔓越莓干' },
  { id: 'veg', group: 'Fruit and veg', label: 'Vegetables', serving: '1 cup', carbs: 8, good: true, k: 'broccoli spinach carrots greens 蔬菜 青菜 西兰花 菠菜 胡萝卜' },
  { id: 'salad', group: 'Fruit and veg', label: 'Green salad', serving: '1 large bowl', carbs: 8, good: true, k: 'lettuce 沙拉 蔬菜沙拉' },
  { id: 'stirfryveg', group: 'Fruit and veg', label: 'Stir-fried vegetables', serving: '1 cup', carbs: 10, good: true, k: '炒青菜 炒菜 清炒 小白菜 白菜' },
  { id: 'avocado', group: 'Fruit and veg', label: 'Avocado', serving: '½ avocado', carbs: 6, good: true, k: 'guacamole 牛油果 鳄梨' },
  { id: 'soup', group: 'Fruit and veg', label: 'Vegetable or bean soup', serving: '1 bowl', carbs: 20, good: true, k: 'lentil soup minestrone 汤 蔬菜汤 豆汤' },

  // Snacks and sauces
  { id: 'chips', group: 'Snacks', label: 'Potato chips', serving: '1 oz bag', carbs: 15, k: 'crisps doritos 薯片' },
  { id: 'popcorn', group: 'Snacks', label: 'Popcorn, plain', serving: '3 cups', carbs: 18, good: true, k: '爆米花' },
  { id: 'kettlecorn', group: 'Snacks', label: 'Kettle corn or caramel popcorn', serving: '2 cups', carbs: 30, sugar: 12, k: '焦糖爆米花 甜爆米花' },
  { id: 'pretzels', group: 'Snacks', label: 'Hard pretzels', serving: '1 oz', carbs: 22, k: '椒盐脆饼' },
  { id: 'trailmix', group: 'Snacks', label: 'Trail mix with chocolate', serving: '¼ cup', carbs: 17, sugar: 8, k: '什锦果仁' },
  { id: 'ketchup', group: 'Snacks', label: 'Ketchup', serving: '1 tablespoon', carbs: 4, sugar: 4, k: '番茄酱' },
  { id: 'bbqsauce', group: 'Snacks', label: 'BBQ, teriyaki or sweet chili sauce', serving: '2 tablespoons', carbs: 14, sugar: 12, k: 'hoisin 烧烤酱 照烧酱 甜辣酱 海鲜酱' },
  { id: 'dressing', group: 'Snacks', label: 'Sweet salad dressing', serving: '2 tablespoons', carbs: 7, sugar: 6, k: 'honey mustard french 沙拉酱 千岛酱' },

  // Meals and takeout
  { id: 'pizza', group: 'Meals', label: 'Pizza', serving: '1 large slice', carbs: 36, sugar: 3, k: '披萨 比萨' },
  { id: 'burger', group: 'Meals', label: 'Burger', serving: '1 burger with bun', carbs: 40, sugar: 5, k: 'cheeseburger mcdonalds 汉堡 芝士汉堡' },
  { id: 'sandwich', group: 'Meals', label: 'Sandwich on white bread', serving: '1 sandwich', carbs: 35, k: 'sub hoagie 三明治 潜艇堡' },
  { id: 'burrito', group: 'Meals', label: 'Burrito with rice', serving: '1 burrito', carbs: 90, k: 'chipotle 墨西哥卷饼' },
  { id: 'tacos', group: 'Meals', label: 'Tacos', serving: '2 tacos', carbs: 30, k: '塔可 墨西哥卷' },
  { id: 'sushi', group: 'Meals', label: 'Sushi roll', serving: '1 roll, 6 to 8 pieces', carbs: 45, sugar: 4, k: 'maki nigiri 寿司' },
  { id: 'ramenbowl', group: 'Meals', label: 'Ramen or noodle soup bowl', serving: '1 restaurant bowl', carbs: 80, k: 'pho beef noodle soup 拉面 汤面 牛肉面 河粉' },
  { id: 'dumplings', group: 'Meals', label: 'Dumplings', serving: '6 dumplings', carbs: 35, k: 'potstickers gyoza wontons 饺子 锅贴 馄饨 煎饺' },
  { id: 'springroll', group: 'Meals', label: 'Spring rolls or egg rolls', serving: '2 rolls', carbs: 30, k: '春卷' },
  { id: 'macncheese', group: 'Meals', label: 'Mac and cheese', serving: '1 cup', carbs: 45, k: '芝士通心粉' },
  { id: 'sweetsour', group: 'Meals', label: 'Sweet and sour or General Tso\'s chicken', serving: '1 cup', carbs: 50, sugar: 20, k: 'orange chicken 糖醋 糖醋里脊 糖醋排骨 左宗棠鸡 陈皮鸡' },
  { id: 'braisedpork', group: 'Meals', label: 'Red-braised pork', serving: '1 cup', carbs: 10, sugar: 8, k: 'hong shao rou 红烧肉 红烧排骨' },
  { id: 'kungpao', group: 'Meals', label: 'Kung pao chicken', serving: '1 cup', carbs: 15, sugar: 6, k: '宫保鸡丁' },
  { id: 'mapotofu', group: 'Meals', label: 'Mapo tofu', serving: '1 cup', carbs: 10, k: '麻婆豆腐' },
  { id: 'hotpot', group: 'Meals', label: 'Hot pot, meat and vegetables', serving: '1 meal', carbs: 20, good: true, k: '火锅 涮锅 麻辣烫' },
  { id: 'curry', group: 'Meals', label: 'Curry', serving: '1 cup, without rice', carbs: 15, sugar: 4, k: 'tikka masala 咖喱 咖喱鸡' },
  { id: 'chickensalad', group: 'Meals', label: 'Salad with chicken or fish', serving: '1 bowl', carbs: 12, good: true, k: 'poke bowl 鸡肉沙拉' },
  { id: 'stirfry', group: 'Meals', label: 'Meat and vegetable stir-fry', serving: '1 cup, without rice', carbs: 12, good: true, k: '小炒 炒肉 青椒肉丝 西兰花牛肉' }
];

const FOOD = Object.fromEntries(FOODS.map((f) => [f.id, f]));
const GROUPS = ['Sweets', 'Drinks', 'Grains', 'Protein', 'Dairy', 'Fruit and veg', 'Snacks', 'Meals'];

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
   Exercises without load are bodyweight and have no weight to log.
   hold: held for time, so the longest hold is logged in seconds. */
const EXERCISES = {
  gobletSquat: { name: 'Goblet squat', load: 'one', how: 'Hold a dumbbell at your chest. Feet shoulder-width apart, sit your hips back and down until thighs are about parallel, chest up, knees tracking over toes. Stand up by pushing through your whole foot.', url: 'https://www.acefitness.org/resources/everyone/exercise-library/362/goblet-squat/' },
  dbBench: { name: 'Dumbbell bench press', load: 'each', how: 'Lie on a flat bench, dumbbells over your chest. Lower them slowly to chest level, elbows at about 45° from your body, then press back up. Keep your feet planted.', url: 'https://www.acefitness.org/resources/everyone/exercise-library/19/chest-press/' },
  cableRow: { name: 'Seated row (cable or machine)', load: 'stack', how: 'Sit tall, knees slightly bent. Pull the handle to your lower ribs, squeezing your shoulder blades together, then let your arms extend slowly. Don\'t lean back to cheat the weight.', url: 'https://www.acefitness.org/resources/everyone/exercise-library/168/seated-row/' },
  plank: { name: 'Plank', how: 'Forearms on the floor under your shoulders, body in a straight line from head to heels. Brace your stomach as if about to be poked. Hold 20–40 seconds per set instead of reps.', timed: true, hold: true, url: 'https://www.acefitness.org/resources/everyone/exercise-library/32/front-plank/' },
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
  { title: 'Carbs and the new dietary guidelines', intro: 'Why this app counts carb grams, how much per meal is typical advice, and why the 2025–2030 guidelines push for whole foods, fewer refined carbs and as little added sugar as possible.', items: ['hopkinsCarbs', 'adaNutrition', 'dgaHarvard', 'dga', 'rice', 'riceBmj'] },
  { title: 'Exercise', intro: 'How much to move, why strength training matters, and why walking after meals helps blood sugar.', items: ['adaTargets', 'acsmSummary', 'acsm', 'pag'] }
];
