import { useState } from "react";
import { PageHead, Segmented, g1 } from "./ui";

const CATEGORIES = ["Protein", "Carbs", "Fat", "Dairy", "Vegetable"];

function AddFood({ onSubmit, message, restore }) {
  return <section className="panel">
    <h2 className="h-sm">Add a food</h2>
    <form className="form add-food" onSubmit={onSubmit}>
      <label className="field wide">Name<input name="name" required placeholder="e.g. Tempeh, cooked" /></label>
      <label className="field">Category<select name="category">{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label>
      <label className="field">Diet<select name="dietType"><option value="veg">Vegetarian</option><option value="non-veg">Non-vegetarian</option></select></label>
      {[["calories", "Calories", "kcal"], ["protein", "Protein", "g"], ["carbs", "Carbs", "g"], ["fat", "Fat", "g"]].map(([n, label, u]) =>
        <label key={n} className="field">{label} <small>{u} / 100 g</small><input type="number" name={n} min="0" step="0.1" required /></label>)}
      <button type="submit" className="btn">Add food</button>
    </form>
    <p role="status" className="note">{message}</p>
    <button className="btn-text" onClick={restore}>Restore the original database</button>
  </section>;
}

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
  const veg = foods.filter(f => f.dietType === "veg").length;
  return <>
    <PageHead kicker={manage ? "Admin" : "Foods"} title={manage ? "Manage the pantry." : "The pantry."}>
      <p>{foods.length} foods · {veg} vegetarian · {foods.length - veg} non-vegetarian. Values are per 100 g, from USDA FoodData Central
        unless added locally.</p>
    </PageHead>
    {manage && <AddFood onSubmit={submit} message={message} restore={() => {
      if (window.confirm("Remove locally added foods and restore built-in foods?")) { restore(); setMessage("Original database restored."); }
    }} />}
    <section className="panel" id="food-list-section">
      <div className="filters">
        <label className="field search">Search<input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Chicken, dal, oats…" /></label>
        <Segmented label="Diet" options={[["", "All"], ["veg", "Veg"], ["non-veg", "Non-veg"]]} value={diet} onChange={setDiet} />
        <Segmented label="Category" options={[["", "All"], ...[...new Set(foods.map(f => f.category))].sort().map(c => [c, c])]} value={category} onChange={setCategory} className="seg-wrap" />
      </div>
      <p className="count mono">{visible.length} of {foods.length}{(query || diet || category) &&
        <button className="btn-text" onClick={() => { setQuery(""); setDiet(""); setCategory(""); }}>Clear filters</button>}</p>
      <div className="table-wrap"><table className="foods">
        <thead><tr><th>Food</th><th>Category</th><th>Diet</th><th className="num">kcal</th><th className="num">Protein</th><th className="num">Carbs</th><th className="num">Fat</th>{manage && <th />}</tr></thead>
        <tbody>{visible.map(f => <tr key={f.id}>
          <th scope="row">{f.name}{String(f.id).startsWith("custom-") && <small> · added</small>}</th>
          <td><i className={"sw c-" + f.category} />{f.category}</td>
          <td>{f.dietType === "veg" ? "Veg" : "Non-veg"}</td>
          <td className="num">{g1(f.caloriesPer100g)}</td><td className="num">{g1(f.proteinPer100g)}</td>
          <td className="num">{g1(f.carbsPer100g)}</td><td className="num">{g1(f.fatPer100g)}</td>
          {manage && <td className="num"><button className="btn-text" onClick={() => remove(f)} aria-label={"Remove " + f.name}>Remove</button></td>}
        </tr>)}</tbody>
      </table></div>
      {visible.length === 0 && <p className="empty">No foods match.</p>}
    </section>
  </>;
}
