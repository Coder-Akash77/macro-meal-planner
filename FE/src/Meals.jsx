export const nutrients = ["calories", "protein", "carbs", "fat", "fiber"];

export function Totals({ meals }) {
  return <div className="meal-totals">{nutrients.map(name => {
    const key = "total" + name[0].toUpperCase() + name.slice(1);
    const value = meals.reduce((sum, meal) => sum + Number(meal[key] || 0), 0);
    return <span key={name}>{name === "fiber" ? "Estimated fiber" : name} {value.toFixed(name === "calories" ? 0 : 1)}{name === "calories" ? " kcal" : " g"}　</span>;
  })}</div>;
}

export function MealItems({ items }) {
  return <ul className="meal-food-list">{items.map((item, i) => <li key={i}>{item.food?.name || item.name} · {item.quantity} g</li>)}</ul>;
}

export function SavedMeals({ meals, log, remove, busy }) {
  return <section><h2>{log ? "Today's Meal Log" : "Your Favorite Meals"}</h2>
    {log && meals.length > 0 && <Totals meals={meals} />}
    {meals.length === 0 && <p>{log ? "No meals logged today." : "No favorites saved yet."}</p>}
    {meals.map(meal => <article className="meal-card" key={meal._id || meal.id}>
      <MealItems items={meal.items} /><Totals meals={[meal]} />
      <button disabled={busy} onClick={() => remove(meal)}>Remove</button>
    </article>)}
  </section>;
}
