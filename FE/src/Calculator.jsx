import { useState } from "react";
import { dailyTargets } from "./nutrition";
import { suggestMeals } from "./suggestions";
import { MealItems, Totals, DAILY_TARGETS_KEY, nutrients } from "./Meals";
import { readStored } from "./storage";
import { Count, MACROS, PageHead, Segmented, fmt, g1 } from "./ui";

const ACTIVITY = [["1.2", "Desk-bound"], ["1.35", "Light"], ["1.5", "Moderate"], ["1.7", "Very active"]];
const GOALS = [["fat-loss", "Lose fat"], ["maintenance", "Maintain"], ["muscle-build", "Build muscle"], ["weight-gain", "Gain weight"]];
const PROFILE_KEY = "macro-meal-calculator-profile";
export const PREFILL_EVENT = "macromeal:prefill";

export default function Calculator({ foods }) {
  const [form, setForm] = useState(() => readStored(PROFILE_KEY, {
    height: 170, weight: 70, activityLevel: "1.5", calorieGoal: "fat-loss", mealsPerDay: "3", diet: "veg" }));
  const [result, setResult] = useState(null);
  const set = key => value => setForm(f => ({ ...f, [key]: value }));

  function calculate(event) {
    event.preventDefault();
    const fields = { ...form, height: Number(form.height), weight: Number(form.weight),
      activityLevel: Number(form.activityLevel), mealsPerDay: Number(form.mealsPerDay) };
    const targets = dailyTargets(fields);
    const meals = suggestMeals(foods, targets.mealTarget, form.diet, fields.mealsPerDay);
    localStorage.setItem(PROFILE_KEY, JSON.stringify(form));
    localStorage.setItem(DAILY_TARGETS_KEY, JSON.stringify(Object.fromEntries(nutrients.map(n => [n, targets[n]]))));
    setResult({ targets, meals, count: fields.mealsPerDay, diet: form.diet });
  }

  function planWith() {
    window.dispatchEvent(new CustomEvent(PREFILL_EVENT, { detail: { target: result.targets.mealTarget, diet: result.diet } }));
    location.hash = "planner";
  }

  const t = result?.targets;
  return <>
    <PageHead kicker="Calculator" title="Your daily targets.">
      <p>Maintenance is bodyweight × 24 × activity, adjusted for your goal. Protein is set per kilo, fat as a share of
        calories, fibre at 14 g per 1,000 kcal, and carbs fill the rest.</p>
    </PageHead>
    <div className="split">
      <form className="panel form" onSubmit={calculate}>
        <div className="pair">
          <label className="field">Height <small>cm</small>
            <input type="number" min="100" max="250" step="1" required value={form.height} onChange={e => set("height")(e.target.value)} /></label>
          <label className="field">Weight <small>kg</small>
            <input type="number" min="20" max="250" step="0.1" required value={form.weight} onChange={e => set("weight")(e.target.value)} /></label>
        </div>
        <Segmented label="Activity" options={ACTIVITY} value={form.activityLevel} onChange={set("activityLevel")} />
        <Segmented label="Goal" options={GOALS} value={form.calorieGoal} onChange={set("calorieGoal")} />
        <div className="pair">
          <Segmented label="Diet" options={[["veg", "Vegetarian"], ["non-veg", "Non-veg"]]} value={form.diet} onChange={set("diet")} />
          <Segmented label="Meals a day" options={["2", "3", "4", "5", "6"].map(n => [n, n])} value={form.mealsPerDay} onChange={set("mealsPerDay")} />
        </div>
        <button type="submit" className="btn">Calculate <span aria-hidden="true">→</span></button>
      </form>

      <section className="panel result" aria-live="polite">
        {!t ? <p className="empty">Your calories, macros and a day of suggested meals will appear here.</p> : <>
          <p className="big"><Count value={t.calories} /><small>kcal a day</small></p>
          <ul className="macros">{MACROS.map(([k, label]) =>
            <li key={k}><i className={"dot d-" + k} />{label}<b><Count value={t[k]} /> g</b></li>)}</ul>
          <p className="note mono">Maintenance {fmt(t.maintenanceCalories)} kcal · BMI {t.bmi.toFixed(1)}<br />
            Per meal, across {result.count}: {fmt(t.mealTarget.calories)} kcal · P {g1(t.mealTarget.protein)} · C {g1(t.mealTarget.carbs)} · F {g1(t.mealTarget.fat)} · fibre {g1(t.mealTarget.fiber)} g</p>
          <button className="btn btn-line" onClick={planWith}>Plan meals with these targets <span aria-hidden="true">→</span></button>

          <h2 className="h-sm">A day of meals</h2>
          {result.meals.length ? <ol className="saved">{result.meals.map(({ combination, score }, i) => <li key={i}>
            <span className="idx">{String(i + 1).padStart(2, "0")}</span>
            <MealItems items={combination.items} />
            <p className="score">{g1(score)}<small>% match</small></p>
          </li>)}</ol> : <p className="empty">No meal matches for this food selection.</p>}
          {result.meals.length > 0 && <><h2 className="h-sm">Day total</h2><Totals meals={result.meals.map(m => m.combination)} /></>}
          <p className="note">These are estimates for planning, not medical advice.</p>
        </>}
      </section>
    </div>
  </>;
}
