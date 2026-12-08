import { useState } from "react";
import { AddFoodForm } from "./Forms";

export default function FoodDatabase({ foods, manage, add, remove, restore }) {
  const [query, setQuery] = useState("");
  const [diet, setDiet] = useState("");
  const [category, setCategory] = useState("");
  const [message, setMessage] = useState("");
  const visible = foods.filter(f => (!diet || diet === f.dietType) && (!category || category === f.category) && f.name.toLowerCase().includes(query.trim().toLowerCase()));
  function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const name = fields.name.trim();
    if (!name) { setMessage("Enter a food name."); return; }
    const food = { id: "custom-" + crypto.randomUUID(), name, category: fields.category, dietType: fields.dietType, source: "Added locally" };
    for (const n of ["calories", "protein", "carbs", "fat"]) food[n + "Per100g"] = Number(fields[n]);
    add(food);
    event.currentTarget.reset();
    setMessage(name + " was added.");
  }
  return <>
    {manage && <section><h2>Add Food Item</h2><AddFoodForm onSubmit={submit} /><p role="status">{message}</p>
      <button onClick={() => {
        if (window.confirm("Remove locally added foods and restore built-in foods?")) { restore(); setMessage("Original database restored."); }
      }}>Restore original database</button></section>}
    <section id="food-list-section"><h2>{manage ? "Manage Food Items" : "Food Database"}</h2>
      <p>{foods.length} foods · {foods.filter(f => f.dietType === "veg").length} vegetarian · {foods.filter(f => f.dietType === "non-veg").length} non-vegetarian</p>
      <div className="database-controls"><label>Search foods<input type="search" value={query} onChange={e => setQuery(e.target.value)} /></label>
        <label>Diet<select value={diet} onChange={e => setDiet(e.target.value)}><option value="">All foods</option><option value="veg">Vegetarian</option><option value="non-veg">Non-vegetarian</option></select></label>
        <label>Category<select value={category} onChange={e => setCategory(e.target.value)}><option value="">All categories</option>
          {[...new Set(foods.map(f => f.category))].sort().map(c => <option key={c}>{c}</option>)}</select></label>
        <button onClick={() => { setQuery(""); setDiet(""); setCategory(""); }}>Clear filters</button></div>
      <p>{visible.length} matching foods</p>
      <div id="food-list-container">{visible.map(f => <article key={f.id} className="food-item">
        <h3>{f.name}</h3><p>{f.category} · {f.dietType}</p>
        <p>Per 100 g · {f.caloriesPer100g} kcal · Protein {f.proteinPer100g} g · Carbs {f.carbsPer100g} g · Fat {f.fatPer100g} g</p>
        {manage && <button onClick={() => remove(f)}>Remove {f.name}</button>}
      </article>)}</div>
    </section>
  </>;
}
