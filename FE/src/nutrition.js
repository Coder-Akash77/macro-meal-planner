function estimateFiberPer100g(food) {
    const name = food.name.toLowerCase();

    if (food.category === "Vegetable") {
        return 3;
    }
    if (food.category === "Fat") {
        if (name.includes("oil") || name.includes("butter") || name.includes("ghee") || name.includes("mayonnaise")) {
            return 0;
        }
        return 7;
    }
    if (food.category === "Dairy" || food.dietType === "non-veg") {
        return 0;
    }
    if (name.includes("bean") || name.includes("lentil") || name.includes("chickpea") || name.includes("dal")) {
        return 7;
    }
    if (name.includes("oat") || name.includes("whole wheat") || name.includes("barley") || name.includes("quinoa")) {
        return 8;
    }
    if (name.includes("fruit") || name.includes("apple") || name.includes("banana") || name.includes("orange") || name.includes("mango") || name.includes("berry") || name.includes("grape")) {
        return 2.5;
    }
    return 1.5;
}

function getFiberPer100g(food) {
    return Number.isFinite(Number(food.fiberPer100g)) ? Number(food.fiberPer100g) : estimateFiberPer100g(food);
}

function calculateNutrition(food, quantityInGrams) {
    const multiplier = quantityInGrams / 100;

    const protein = food.proteinPer100g * multiplier;
    const carbs = food.carbsPer100g * multiplier;
    const fat = food.fatPer100g * multiplier;
    const fiber = getFiberPer100g(food) * multiplier;

    return {
        name: food.name,
        quantityInGrams: quantityInGrams,

        // Fiber contributes 2 kcal per gram
        calories: (protein * 4) + (carbs * 4) + (fat * 9) + (fiber * 2),

        protein: protein,
        carbs: carbs,
        fat: fat,
        fiber: fiber
    };
}


function getServingSizes(food) {
    const name = food.name.toLowerCase();

    if (name.includes("psyllium")) {
        return [5, 10, 15, 20];
    }

    if (food.category === "Protein") {
        if (name.includes("egg")) {
            return [50, 100, 150, 200];
        }
        if (name.includes("powder") || name.includes("whey")) {
            return [20, 25, 30, 35, 40, 50];
        }
        if (name.includes("lentil") || name.includes("bean") || name.includes("chickpea") || name.includes("dal") || name.includes("edamame")) {
            return [100, 125, 150, 175, 200, 250];
        }
       return [100, 125, 150, 175, 200, 225, 250, 275, 300];
    }

    if (food.category === "Carbs") {
        if (name.includes("oat")) {
            return [40, 50, 60, 75, 80, 100];
        }
        if (name.includes("bread") || name.includes("tortilla") || name.includes("roti")) {
            return [50, 75, 100, 125, 150, 175];
        }
        if (name.includes("banana") || name.includes("apple") || name.includes("orange") || name.includes("mango") || name.includes("grape")) {
            return [75, 100, 125, 150, 200];
        }
        return [100, 125, 150, 175, 200, 250, 300, 350, 400, 450, 500]; 
     }

    if (food.category === "Fat") {
    if (name.includes("oil") || name.includes("ghee") || name.includes("butter")) {
        return [5, 10, 15, 20, 25, 30, 35];
    }
    if (name.includes("nut") || name.includes("almond") || name.includes("peanut") || name.includes("seed") || name.includes("tahini")) {
        return [15, 20, 25, 30, 40, 50, 60];
    }
    return [25, 50, 75, 100, 125];
}

    if (food.category === "Dairy") {
        return [100, 125, 150, 175, 200, 250];
    }

    return [50, 100, 150, 200];
}

function calculateCombinationTotal(combination) {
    let totalCalories = 0;
    let totalProtein = 0;
    let totalCarbs = 0;
    let totalFat = 0;
    let totalFiber = 0;

    combination.forEach(function (item) {
        const nutrition = calculateNutrition(item.food, item.quantity);
        totalCalories += nutrition.calories;
        totalProtein += nutrition.protein;
        totalCarbs += nutrition.carbs;
        totalFat += nutrition.fat;
        totalFiber += nutrition.fiber;
    });

    return {
        items: combination,
        totalCalories: totalCalories,
        totalProtein: totalProtein,
        totalCarbs: totalCarbs,
        totalFat: totalFat,
        totalFiber: totalFiber
    };
}

function calculateMatchScore(combinationTotal, target) {
    const calorieDiff = Math.abs(combinationTotal.totalCalories - target.calories) / target.calories;
    const proteinDiff = Math.abs(combinationTotal.totalProtein - target.protein) / target.protein;
    const carbsDiff = Math.abs(combinationTotal.totalCarbs - target.carbs) / target.carbs;
    const fatDiff = Math.abs(combinationTotal.totalFat - target.fat) / target.fat;
    const fiberDiff = target.fiber
        ? Math.abs(combinationTotal.totalFiber - target.fiber) / target.fiber
        : 0;

    const averageDiff = (calorieDiff * 0.15) + (proteinDiff * 0.25) + (carbsDiff * 0.25) + (fatDiff * 0.2) + (fiberDiff * 0.15);

    const matchScore = Math.max(0, (1 - averageDiff) * 100);

    return matchScore;
}
function selectDiverseMeals(suggestions, count) {
    const selected = [];
    const usedFoodIds = new Set();
    let previousProteinId = null;

    while (selected.length < count && selected.length < suggestions.length) {
        let bestSuggestion = null;
        let bestScore = -Infinity;

        suggestions.forEach(function (suggestion) {
            if (selected.indexOf(suggestion) !== -1) {
                return;
            }

            const proteinItem = suggestion.combination.items.find(function (item) {
                return item.food.category === "Protein";
            });
            const proteinId = proteinItem ? String(proteinItem.food.id) : null;

            let repetitionPenalty = 0;
            if (proteinId && proteinId === previousProteinId) {
                repetitionPenalty += 20;
            }

            suggestion.combination.items.forEach(function (item) {
                const foodId = String(item.food.id);
                if (usedFoodIds.has(foodId)) {
                    if (item.food.category === "Protein") {
                        repetitionPenalty += 15;
                    } else if (item.food.category === "Carbs") {
                        repetitionPenalty += 8;
                    } else if (item.food.category === "Fat") {
                        repetitionPenalty += 5;
                    } else {
                        repetitionPenalty += 3;
                    }
                }
            });

            const adjustedScore = suggestion.score - repetitionPenalty;

            if (adjustedScore > bestScore) {
                bestScore = adjustedScore;
                bestSuggestion = suggestion;
            }
        });

        if (!bestSuggestion) {
            break;
        }

        selected.push(bestSuggestion);

        bestSuggestion.combination.items.forEach(function (item) {
            usedFoodIds.add(String(item.food.id));
        });

        const selectedProtein = bestSuggestion.combination.items.find(function (item) {
            return item.food.category === "Protein";
        });
        if (selectedProtein) {
            previousProteinId = String(selectedProtein.food.id);
        }
    }

    return selected;
}

function filterByDiet(foods, preference) {
    if (preference === "veg") {
        return foods.filter(function (food) {
            return food.dietType === "veg";
        });
    } else if (preference === "non-veg") {
        return foods.filter(function (food) {
            return food.dietType === "non-veg" || food.category !== "Protein";
        });
    }
    return foods; // default: return all foods
}

function getMealSignature(items) {
    return items
        .map(function (item) {
            const name = item.food ? item.food.name : item.name;
            return name + "-" + item.quantity;
        })
        .sort()
        .join("|");
}


export function dailyTargets({ height, weight, activityLevel, mealsPerDay, calorieGoal: goal }) {
    const bmi = weight / ((height / 100) ** 2);
    const maintenanceCalories = weight * 24 * activityLevel;
    const goalAdjustments = {
        "fat-loss": 0.8,
        "muscle-build": 1.1,
        maintenance: 1
    };
    const calorieTarget = goal === "weight-gain"
        ? maintenanceCalories + 300
        : maintenanceCalories * goalAdjustments[goal];
    const calories = goal === "weight-gain"
        ? Math.round(calorieTarget)
        : Math.round(calorieTarget / 50) * 50;
    const proteinPerKgByGoal = {
        "fat-loss": 1.8,
        "muscle-build": 1.8,
        maintenance: 1.4,
        "weight-gain": 1.8
    };
    const fatRatioByGoal = {
        "fat-loss": 0.30,
        "muscle-build": 0.25,
        maintenance: 0.30,
        "weight-gain": 0.25
    };
    const protein = Math.round(weight * proteinPerKgByGoal[goal]);

    const fat = Math.round(
        (calories * fatRatioByGoal[goal]) / 9
    );

    const fiber = Math.round(
        calories / 1000 * 14
    );

    // Fiber = 2 kcal/g
    const carbs = Math.max(
        1,
        Math.round(
            (calories - (protein * 4) - (fat * 9) - (fiber * 2)) / 4
        )
    );
    const mealTarget = {
        calories: Math.round(calories / mealsPerDay),
        protein: Math.round(protein / mealsPerDay * 10) / 10,
        carbs: Math.round(carbs / mealsPerDay * 10) / 10,
        fat: Math.round(fat / mealsPerDay * 10) / 10,
        fiber: Math.round(fiber / mealsPerDay * 10) / 10
    };
    return { bmi, maintenanceCalories, mealTarget, calories, protein, carbs, fat, fiber };
}

export { calculateCombinationTotal, calculateMatchScore, selectDiverseMeals, filterByDiet, getMealSignature, getFiberPer100g, getServingSizes };
