import { useState } from "react";
import { CalculatorForm } from "./Forms";
import { dailyTargets } from "./nutrition";
import { suggestMeals } from "./suggestions";
import { MealItems, Totals, nutrients } from "./Meals";

export default function Calculator({ foods }) {
  const [result, setResult] = useState(null);
  function calculate(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const targets = dailyTargets(fields);
    const meals = suggestMeals(foods, targets.mealTarget, fields.calculatorDiet, Number(fields.mealsPerDay));
    setResult({ targets, meals, count: fields.mealsPerDay });
  }
  return <section className="calculator-shell"><h2>Find your daily targets</h2>
    <div className="calculator-layout"><CalculatorForm onSubmit={calculate} />
      <div className="calorie-results" aria-live="polite">{result ? <>
        <h3>Daily targets</h3><strong>{result.targets.calories} kcal</strong>
        <p>Estimated maintenance {Math.round(result.targets.maintenanceCalories)} kcal · BMI {result.targets.bmi.toFixed(1)}</p>
        <p>{nutrients.slice(1).map(n => n + " " + result.targets[n] + " g").join(" · ")}</p>
        <h3>{result.count} meals per day</h3>
        <p>Per meal · {nutrients.map(n => result.targets.mealTarget[n] + (n === "calories" ? " kcal" : " g " + n)).join(" · ")}</p>
        {result.meals.map(({ combination, score }, i) => <article key={i} className="calculator-meal-card">
          <strong>Meal {i + 1} · {score.toFixed(0)}% match</strong><MealItems items={combination.items} /><Totals meals={[combination]} />
        </article>)}
        {result.meals.length ? <><strong>Generated plan totals</strong><Totals meals={result.meals.map(m => m.combination)} /></> : <p>No meal matches for this food selection.</p>}
      </> : <p>Your targets will appear here.</p>}</div>
    </div><p className="calculator-note">These are estimates for planning purposes.</p>
  </section>;
}
