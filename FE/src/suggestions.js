import { calculateCombinationTotal, calculateMatchScore, filterByDiet, getFiberPer100g, getServingSizes, selectDiverseMeals } from "./nutrition.js";

// Every protein/carb/fat/vegetable/fibre combination, portioned and scored, best first.
export function rankCombinations(foods, target, diet) {
  const eligible = filterByDiet(foods, diet);
  const category = (name, limit) => eligible.filter(food => food.category === name).slice(0, limit);
  const fiberFoods = eligible.filter(food => getFiberPer100g(food) > 0)
    .sort((a, b) => getFiberPer100g(b) - getFiberPer100g(a)).slice(0, 3);
  const candidates = new Map();
  for (const protein of category("Protein", 7)) {
    for (const carb of category("Carbs", 5)) {
      for (const fat of category("Fat", 4)) {
        for (const vegetable of category("Vegetable", 4)) {
          for (const fiber of fiberFoods) {
            const group = [protein, carb, fat, vegetable, fiber];
            const ids = group.map(food => food.id);
            if (new Set(ids).size !== group.length) continue;
            const key = ids.sort().join("|");
            if (candidates.has(key)) continue;
            const items = group.map(food => {
              const sizes = getServingSizes(food);
              return { food, quantity: sizes[Math.floor(sizes.length / 2)] };
            });
            const initial = calculateCombinationTotal(items);
            const scale = Math.min(2.5, Math.max(0.5, target.calories / initial.totalCalories));
            const scaled = calculateCombinationTotal(items.map(({food, quantity}) => ({
              food, quantity: Math.max(5, Math.round(quantity * scale / 5) * 5)
            })));
            const score = calculateMatchScore(scaled, target);
            const initialScore = calculateMatchScore(initial, target);
            candidates.set(key, score >= initialScore ? { combination: scaled, score } : { combination: initial, score: initialScore });
          }
        }
      }
    }
  }
  return [...candidates.values()].sort((a,b) => b.score - a.score);
}

export function suggestMeals(foods, target, diet, count) {
  return selectDiverseMeals(rankCombinations(foods, target, diet), count);
}
