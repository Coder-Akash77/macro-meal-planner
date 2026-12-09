import { useEffect, useState } from "react";
import { calculateCombinationTotal, calculateMatchScore, filterByDiet } from "./nutrition";
import { suggestMeals } from "./suggestions";
import { MealItems, Progress, Totals, nutrients, nutrientLabel, unit, totalKey } from "./Meals";
import { readStored } from "./storage";
import { PREFILL_EVENT } from "./Calculator";
import { Count, PageHead, PlatePreview, Segmented, g1 } from "./ui";

const planKey = "macro-meal-custom-plan";
const slots = ["Breakfast", "Lunch", "Dinner"];
const valuesOf = total => Object.fromEntries(nutrients.map(n => [n, total[totalKey(n)]]));

function MealCard({ index, meal, foods, target, update, assign, save, busy, focused, onFocus }) {
  const baseline = meal.editing && (meal.editBaselineItems || meal.items);
  const [query, setQuery] = useState("");
  const total = calculateCombinationTotal(meal.items);
  const options = foods.filter(food => food.name.toLowerCase().includes(query.toLowerCase()));
  function editItem(i, changes) {
    update({ items: meal.items.map((item, k) => k === i ? { ...item, ...changes } : item) });
  }
  return <article className={"meal" + (focused ? " is-focused" : "")} onPointerEnter={onFocus} onFocusCapture={onFocus}>
    <header>
      <span className="idx">{String(index + 1).padStart(2, "0")}</span>
      <p className="score">{g1(calculateMatchScore(total, target))}<small>% match</small></p>
      <label className="slot">Plan as
        <select value={meal.mealSlot || ""} onChange={e => assign(e.target.value)}>
          <option value="">Unassigned</option>{slots.map(slot => <option key={slot}>{slot}</option>)}</select></label>
    </header>

    {baseline ? <div className="editor">
      <label className="field">Search foods<input value={query} onChange={e => setQuery(e.target.value)} placeholder="Filter the lists below" /></label>
      {meal.items.map((item, i) => <div key={i} className="edit-row">
        <label className="field">Food<select value={item.food.id} onChange={e => editItem(i, { food: foods.find(f => String(f.id) === e.target.value) })}>
          <option value={item.food.id}>{item.food.name}</option>
          {options.filter(f => !meal.items.some(other => other.food.id === f.id)).map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
        </select></label>
        <label className="field grams">Grams<input type="number" min="0.1" step="0.1" value={item.quantity} onChange={e => {
          if (e.target.valueAsNumber > 0) editItem(i, { quantity: e.target.valueAsNumber });
        }} /></label>
        <div className="steppers">
          <button type="button" onClick={() => editItem(i, { quantity: Math.max(0.1, item.quantity - 10) })}>−10</button>
          <button type="button" onClick={() => editItem(i, { quantity: item.quantity + 10 })}>+10</button>
          <button type="button" className="btn-text" disabled={meal.items.length === 1}
            onClick={() => update({ items: meal.items.filter((_, k) => k !== i) })} aria-label={"Remove " + item.food.name}>Remove</button>
        </div>
      </div>)}
      <label className="field">Add food<select value="" onChange={e => {
        const food = foods.find(f => String(f.id) === e.target.value);
        if (food) update({ items: [...meal.items, { food, quantity: 100 }] });
      }}><option value="">Choose a food…</option>{options.filter(f => !meal.items.some(item => item.food.id === f.id)).map(f => <option key={f.id} value={f.id}>{f.name}</option>)}</select></label>
      <div className="actions">
        <button className="btn btn-sm" onClick={() => update({ editing: false, editBaselineItems: null })}>Save edits</button>
        <button className="btn-text" onClick={() => update({ items: baseline, editing: false, editBaselineItems: null })}>Cancel</button>
      </div>
    </div> : <MealItems items={meal.items} />}

    <Progress values={valuesOf(total)} targets={target} />

    <footer className="actions">
      <button className="btn btn-sm" disabled={busy} onClick={() => save("daily-logs", total)}>Log meal</button>
      <button className="btn btn-sm btn-line" disabled={busy} onClick={() => save("favorites", total)}>Save favourite</button>
      {!baseline && <button className="btn-text" onClick={() => update({ editing: true, editBaselineItems: meal.items })}>Edit</button>}
      <button className="btn-text" onClick={() => update({ items: meal.originalItems || meal.items, editing: false, editBaselineItems: null })}>Restore original</button>
    </footer>
  </article>;
}

export default function Planner({ foods, save, busy }) {
  const [plan, setPlan] = useState(() => readStored(planKey, null));
  const [draft, setDraft] = useState(() => ({ ...Object.fromEntries(nutrients.map(n => [n, plan?.target?.[n] ?? ""])),
    diet: plan?.dietPreference || "veg" }));
  const [warning, setWarning] = useState("");
  const [focus, setFocus] = useState(0);

  useEffect(() => {
    const fill = e => setDraft({ ...Object.fromEntries(nutrients.map(n => [n, e.detail.target[n]])), diet: e.detail.diet });
    window.addEventListener(PREFILL_EVENT, fill);
    return () => window.removeEventListener(PREFILL_EVENT, fill);
  }, []);

  function persist(next) {
    localStorage.setItem(planKey, JSON.stringify(next));
    setPlan(next);
  }
  function generate(event) {
    event.preventDefault();
    const target = Object.fromEntries(nutrients.map(n => [n, Number(draft[n])]));
    const macroCalories = 4 * (target.protein + target.carbs) + 9 * target.fat + 2 * target.fiber;
    if (Math.abs(macroCalories - target.calories) > target.calories * 0.2) {
      setWarning("Your macros add up to " + Math.round(macroCalories) + " kcal, which is far from your calorie target. Adjust them, or start from the calculator.");
      return;
    }
    setWarning("");
    const results = suggestMeals(foods, target, draft.diet, 5).map(({ combination }) => ({
      id: crypto.randomUUID(), items: combination.items, originalItems: combination.items, mealSlot: ""
    }));
    setFocus(0);
    persist({ target, dietPreference: draft.diet, results });
  }

  const results = plan?.results || [];
  const shown = results[Math.min(focus, results.length - 1)];
  const shownScore = shown ? calculateMatchScore(calculateCombinationTotal(shown.items), plan.target) : 0;
  const chosen = results.filter(m => m.mealSlot);

  return <>
    <PageHead kicker="Planner" title="Meals that fit your numbers.">
      <p>Enter the target for one meal. The planner scores combinations of a protein, a carb, a fat, a vegetable and a fibre
        source, and shows the five best. Edit any of them; the plate and the bars update as you go.</p>
    </PageHead>

    <form className="panel targets" onSubmit={generate}>
      {nutrients.map(n => <label key={n} className={"field f-" + n}>{nutrientLabel[n]} <small>{unit(n)}</small>
        <input type="number" name={n} min="1" step="any" required value={draft[n]} onChange={e => setDraft(d => ({ ...d, [n]: e.target.value }))} /></label>)}
      <Segmented label="Diet" name="diet" options={[["veg", "Vegetarian"], ["non-veg", "Non-veg"]]} value={draft.diet} onChange={v => setDraft(d => ({ ...d, diet: v }))} />
      <button type="submit" className="btn">Find meals <span aria-hidden="true">→</span></button>
      {warning && <p role="alert" className="alert">{warning} <a href="#calculator">Open the calculator</a></p>}
    </form>

    {!results.length ? <p className="empty">{plan ? "No matches for these foods and targets." : <>Enter your per-meal targets above, or get them from the <a href="#calculator">calculator</a>.</>}</p> :
      <div className="split split-plan">
        <div className="meals">{results.map((m, index) => <MealCard key={m.id || index} index={index} meal={m}
          foods={filterByDiet(foods, plan.dietPreference)} target={plan.target} save={save} busy={busy}
          focused={index === focus} onFocus={() => setFocus(index)}
          update={changes => persist({ ...plan, results: results.map((item, i) => i === index ? { ...item, ...changes } : item) })}
          assign={slot => persist({ ...plan, results: results.map((item, i) => i === index ? { ...item, mealSlot: slot } : slot && item.mealSlot === slot ? { ...item, mealSlot: "" } : item) })} />)}
        </div>
        <aside className="stage">
          <div className="stage-inner">
            <PlatePreview items={shown.items} className="stage-plate" />
            <p className="stage-cap"><span className="mono">Meal {String(focus + 1).padStart(2, "0")}</span>
              <b><Count value={shownScore} format={g1} />% match</b></p>
            {chosen.length > 0 && <div className="day">
              <h2 className="h-sm">Your day · {chosen.map(m => m.mealSlot).join(", ")}</h2>
              <Totals meals={chosen.map(m => calculateCombinationTotal(m.items))} />
            </div>}
          </div>
        </aside>
      </div>}
  </>;
}
