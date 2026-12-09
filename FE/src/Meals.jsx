import { g1, fmt, PageHead } from "./ui";
import { readStored } from "./storage";

export const nutrients = ["calories", "protein", "carbs", "fat", "fiber"];
export const nutrientLabel = { calories: "Calories", protein: "Protein", carbs: "Carbs", fat: "Fat", fiber: "Fibre" };
export const unit = name => name === "calories" ? "kcal" : "g";
export const totalKey = name => "total" + name[0].toUpperCase() + name.slice(1);
export const DAILY_TARGETS_KEY = "macro-meal-daily-targets";

export function sumMeals(meals) {
  return Object.fromEntries(nutrients.map(n => [n, meals.reduce((sum, meal) => sum + Number(meal[totalKey(n)] || 0), 0)]));
}

export function Totals({ meals }) {
  const sums = sumMeals(meals);
  return <dl className="totals">{nutrients.map(name => <div key={name} className={"t-" + name}>
    <dt>{nutrientLabel[name]}</dt>
    <dd>{name === "calories" ? fmt(sums[name]) : g1(sums[name])}<small>{unit(name)}</small></dd>
  </div>)}</dl>;
}

export function MealItems({ items }) {
  return <ul className="items">{items.map((item, i) => <li key={i}>
    <span>{item.food?.name || item.name}</span><b>{g1(item.quantity)} g</b>
  </li>)}</ul>;
}

// One bar per nutrient: how far `values` are toward `targets`.
export function Progress({ values, targets, tolerance = n => n === "calories" ? 0.05 : 0.1 }) {
  return <div className="progress">{nutrients.map(name => {
    const value = values[name] ?? 0, goal = targets[name];
    if (!goal) return null;
    const ratio = value / goal;
    const state = Math.abs(1 - ratio) <= tolerance(name) ? "on target" : ratio > 1 ? "over" : "under";
    return <div key={name} className={"bar b-" + name + (state === "over" ? " is-over" : "")}>
      <span>{nutrientLabel[name]}</span>
      <b>{name === "calories" ? fmt(value) : g1(value)} / {name === "calories" ? fmt(goal) : g1(goal)} {unit(name)}</b>
      <em>{state}</em>
      <div className="track"><i style={{ width: Math.min(100, ratio * 100) + "%" }} /></div>
    </div>;
  })}</div>;
}

export function SavedMeals({ meals, log, remove, busy }) {
  const daily = readStored(DAILY_TARGETS_KEY, null);
  return <>
    <PageHead kicker={log ? "Daily log" : "Favourites"} title={log ? "Today's meals." : "Meals worth repeating."}>
      <p>{log ? "Everything you've logged today, added up." : "Meals you saved from the planner. Log them again from the planner when you eat them."}</p>
    </PageHead>
    {log && meals.length > 0 && <section className="panel">
      <h2 className="h-sm">Today so far</h2>
      {daily ? <Progress values={sumMeals(meals)} targets={daily} /> : <><Totals meals={meals} />
        <p className="note">Work out your daily targets in the <a href="#calculator">calculator</a> to see progress here.</p></>}
    </section>}
    {meals.length === 0 && <p className="empty">{log ? "Nothing logged today. Log a meal from the planner." : "No favourites yet. Save one from the planner."}
      {" "}<a href="#planner">Open the planner →</a></p>}
    <ol className="saved">{meals.map((meal, i) => <li key={meal._id || meal.id}>
      <span className="idx">{String(i + 1).padStart(2, "0")}</span>
      <MealItems items={meal.items} />
      <Totals meals={[meal]} />
      <button className="btn-text" disabled={busy} onClick={() => remove(meal)}>Remove</button>
    </li>)}</ol>
  </>;
}
