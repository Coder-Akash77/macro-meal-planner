import { useMemo, useState } from "react";
import catalog from "../data/foods.json";
import { request } from "./storage";
import { dailyTargets } from "./nutrition";
import { suggestMeals } from "./suggestions";
import { PlatePreview, Segmented, g1, shortName } from "./ui";

// A real suggestion for a typical adult, shown floating beside the form.
function useExampleMeal() {
  return useMemo(() => {
    const { mealTarget } = dailyTargets({ height: 170, weight: 70, activityLevel: 1.5, mealsPerDay: 3, calorieGoal: "maintenance" });
    return suggestMeals(catalog, mealTarget, "veg", 1)[0];
  }, []);
}

export default function Login({ onLogin }) {
  const [role, setRole] = useState("user");
  const [signup, setSignup] = useState(false);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const example = useExampleMeal();

  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setMessage("");
    try {
      if (signup) {
        if (fields.password !== fields.confirm) throw new Error("Passwords do not match.");
        await request("auth/register", { method: "POST", body: { name: fields.name.trim(), email: email.trim(), password: fields.password } });
        setSignup(false);
        setMessage("Account created. Please log in.");
      } else if (role === "admin") {
        if (email !== "admin" || fields.password !== "admin123") throw new Error("Check the demo admin credentials.");
        onLogin({ role, username: "admin", loggedIn: true });
      } else {
        const { user, token } = await request("auth/login", { method: "POST", body: { email: email.trim(), password: fields.password } });
        if (!token || !user) throw new Error("Invalid login response.");
        onLogin({ role, username: user.name, email: user.email, loggedIn: true }, token);
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  return <div className="mx login">
    <main className="login-form">
      <a href="/" className="word">MacroMeal</a>
      <div className="login-body">
        <p className="kicker">{signup ? "New account" : role === "admin" ? "Admin" : "Sign in"}</p>
        <h1>{signup ? "Start planning." : "Welcome back."}</h1>
        <Segmented options={[["user", "User"], ["admin", "Admin"]]} name="role" value={role} onChange={value => {
          if (busy) return;
          setRole(value); setSignup(false); setEmail(""); setMessage("");
        }} />
        <form key={role + signup} onSubmit={submit} className="form">
          {signup && <label className="field">Name<input name="name" minLength="3" maxLength="80" autoComplete="name" required /></label>}
          <label className="field">{role === "admin" ? "Username" : "Email"}
            <input type={role === "admin" ? "text" : "email"} autoComplete={role === "admin" ? "username" : "email"} value={email} onChange={e => setEmail(e.target.value)} required /></label>
          <label className="field">Password<input name="password" type="password" autoComplete={signup ? "new-password" : "current-password"} minLength={signup ? 8 : 1} required /></label>
          {signup && <label className="field">Confirm password<input name="confirm" type="password" autoComplete="new-password" required /></label>}
          <button type="submit" className="btn" disabled={busy}>{busy ? "One moment…" : signup ? "Create account" : "Continue"} <span aria-hidden="true">→</span></button>
        </form>
        <p role="status" className={"note" + (message ? " msg" : "")}>{message}</p>
        {role === "admin" ? <p className="note mono">Demo login · admin / admin123</p> :
          <p className="note">{signup ? "Already have an account?" : "New here?"}{" "}
            <button className="btn-text" disabled={busy} onClick={() => { setSignup(!signup); setMessage(""); }}>{signup ? "Log in" : "Create an account"}</button></p>}
      </div>
    </main>
    <aside className="login-art">
      {example && <>
        <PlatePreview items={example.combination.items} tags={false} view={{ explode: 1, spin: 0.12, polar: 1, dist: 10.5, ty: 0.3 }} className="login-plate" />
        <figure className="login-cap">
          <figcaption>A vegetarian meal at {g1(example.score)}% match for a 70 kg adult</figcaption>
          <ol>{example.combination.items.map(it => <li key={it.food.id}><span>{shortName(it.food.name)}</span><b>{it.quantity} g</b></li>)}</ol>
        </figure>
      </>}
    </aside>
  </div>;
}
