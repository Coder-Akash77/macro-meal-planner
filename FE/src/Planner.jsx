import { useState } from "react";
import { calculateCombinationTotal, calculateMatchScore, filterByDiet } from "./nutrition";
import { suggestMeals } from "./suggestions";
import { MealItems, Totals, nutrients } from "./Meals";
import { readStored } from "./storage";

const planKey = "macro-meal-custom-plan";
const slots = ["Breakfast", "Lunch", "Dinner"];

function MealCard({ meal, foods, target, update, assign, save, busy }) {
  const baseline = meal.editing && (meal.editBaselineItems || meal.items);
  const [query, setQuery] = useState("");
  const total = calculateCombinationTotal(meal.items);
  const options = foods.filter(food => food.name.toLowerCase().includes(query.toLowerCase()));
  function editItem(index, changes) {
    update({ items: meal.items.map((item, i) => i === index ? { ...item, ...changes } : item) });
  }
  return <article className="meal-card">
    <h3>{meal.mealSlot || "Suggested meal"} · {calculateMatchScore(total, target).toFixed(0)}% match</h3>
    {baseline ? <>
      <label>Search foods<input value={query} onChange={e => setQuery(e.target.value)} /></label>
      {meal.items.map((item, i) => <div key={i} className="form-group">
        <label>Food<select value={item.food.id} onChange={e => editItem(i, { food: foods.find(f => String(f.id) === e.target.value) })}>
          <option value={item.food.id}>{item.food.name}</option>
          {options.filter(f => !meal.items.some(other => other.food.id === f.id)).map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
        </select></label>
        <label>Grams<input type="number" min="0.1" step="0.1" value={item.quantity} onChange={e => {
          if (e.target.valueAsNumber > 0) editItem(i, { quantity: e.target.valueAsNumber });
        }} /></label>
        <div><button onClick={() => editItem(i, { quantity: Math.max(0.1, item.quantity - 10) })}>−10 g</button>
          <button onClick={() => editItem(i, { quantity: item.quantity + 10 })}>+10 g</button></div>
        <button disabled={meal.items.length === 1} onClick={() => update({ items: meal.items.filter((_, index) => index !== i) })}>Remove food</button>
      </div>)}
      <label>Add food<select value="" onChange={e => {
        const food = foods.find(f => String(f.id) === e.target.value);
        if (food) update({ items: [...meal.items, { food, quantity: 100 }] });
      }}><option value="">Choose food</option>{options.filter(f => !meal.items.some(item => item.food.id === f.id)).map(f => <option key={f.id} value={f.id}>{f.name}</option>)}</select></label>
      <button onClick={() => update({ editing: false, editBaselineItems: null })}>Save edits</button>
      <button onClick={() => update({ items: baseline, editing: false, editBaselineItems: null })}>Cancel edits</button>
    </> : <><MealItems items={meal.items} /><button onClick={() => update({ editing: true, editBaselineItems: meal.items })}>Edit meal</button></>}
    <button onClick={() => update({ items: meal.originalItems || meal.items, editing: false, editBaselineItems: null })}>Restore original</button>
    <div className="target-progress-list">{nutrients.map(name => {
      const value = total["total" + name[0].toUpperCase() + name.slice(1)];
      const ratio = value / target[name];
      const within = Math.abs(1 - ratio) <= (name === "calories" ? 0.05 : 0.10);
      return <div key={name} className="target-progress-row">
        <div><span>{name === "fiber" ? "Estimated fiber" : name}</span>
          <strong>{value.toFixed(1)} / {target[name]} {name === "calories" ? "kcal" : "g"} · {within ? "on target" : ratio > 1 ? "above" : "below"}</strong></div>
        <div className="target-progress-track"><span className={"target-progress-" + name} style={{ width: Math.min(100, ratio * 100) + "%" }} /></div>
      </div>;
    })}</div>
    <label>Plan this as<select value={meal.mealSlot || ""} onChange={e => assign(e.target.value)}>
      <option value="">Unassigned</option>{slots.map(slot => <option key={slot}>{slot}</option>)}</select></label>
    <div className="meal-card-actions"><button disabled={busy} onClick={() => save("favorites", total)}>Save favorite</button>
      <button disabled={busy} onClick={() => save("daily-logs", total)}>Log meal</button></div>
  </article>;
}

export default function Planner({ foods, save, busy }) {
  const [plan, setPlan] = useState(() => readStored(planKey, null));
  const [warning, setWarning] = useState("");
  function persist(next) {
    localStorage.setItem(planKey, JSON.stringify(next));
    setPlan(next);
  }
  function generate(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const target = Object.fromEntries(nutrients.map(n => [n, Number(data.get(n))]));
    const macroCalories = 4 * (target.protein + target.carbs) + 9 * target.fat + 2 * target.fiber;
    if (Math.abs(macroCalories - target.calories) > target.calories * 0.2) {
      setWarning("Your macros add up to " + Math.round(macroCalories) + " kcal. Adjust the targets or use the calculator.");
      return;
    }
    setWarning("");
    const dietPreference = data.get("diet");
    const results = suggestMeals(foods, target, dietPreference, 5).map(({ combination }) => ({
      id: crypto.randomUUID(), items: combination.items, originalItems: combination.items, mealSlot: ""
    }));
    persist({ target, dietPreference, results });
  }
  const results = plan?.results || [];
  return <><section><h2>Set Your Targets</h2><form onSubmit={generate}>
    {nutrients.map(n => <label key={n} className="form-group">{n} ({n === "calories" ? "kcal" : "g"})
      <input type="number" name={n} min="1" step="any" required defaultValue={plan?.target?.[n]} /></label>)}
    <label>Dietary preference<select name="diet" defaultValue={plan?.dietPreference || "veg"}><option value="veg">Vegetarian</option><option value="non-veg">Non-vegetarian</option></select></label>
    <button type="submit">Find Meals</button></form>{warning && <p role="alert">{warning} <a href="#calculator">Calorie Calculator</a></p>}
  </section><section><h2>Meal Suggestions</h2>
    {!results.length && <p>{plan ? "No matches for these foods and targets." : "Enter your targets to find meals."}</p>}
    {results.some(m => m.mealSlot) && <div className="planner-day-summary"><strong>Selected meals · daily total</strong>
      <Totals meals={results.filter(m => m.mealSlot).map(m => calculateCombinationTotal(m.items))} /></div>}
    {results.map((m, index) => <MealCard key={m.id || index} meal={m} foods={filterByDiet(foods, plan.dietPreference)} target={plan.target} save={save} busy={busy}
      update={changes => persist({ ...plan, results: results.map((item,i) => i === index ? { ...item, ...changes } : item) })}
      assign={slot => persist({ ...plan, results: results.map((item,i) => i === index ? { ...item, mealSlot: slot } : slot && item.mealSlot === slot ? { ...item, mealSlot: "" } : item) })} />)}
  </section></>;
}
