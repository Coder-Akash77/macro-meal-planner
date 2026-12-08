import { useState } from "react";
import { request } from "./storage";

export default function Login({ onLogin }) {
  const [role, setRole] = useState("user");
  const [signup, setSignup] = useState(false);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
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
  return <main className="login-page"><section className="login-panel">
    <a className="login-brand" href="/"><img src="/assets/macromeal-logo-clean.png" alt="MacroMeal home" /></a>
    <h1>{signup ? "Create an account" : "Welcome"}</h1>
    <div className="role-switcher">{["user", "admin"].map(value =>
      <button disabled={busy} key={value} className={"role-option " + (role === value ? "active" : "")} onClick={() => {
        setRole(value); setSignup(false); setEmail(""); setMessage("");
      }}>{value === "user" ? "User" : "Admin"}</button>)}</div>
    <form key={role + signup} onSubmit={submit}>
      {signup && <label className="form-group">Username<input name="name" minLength="3" maxLength="80" required /></label>}
      <label className="form-group">{role === "admin" ? "Username" : "Email"}<input type={role === "admin" ? "text" : "email"} value={email} onChange={e => setEmail(e.target.value)} required /></label>
      <label className="form-group">Password<input name="password" type="password" autoComplete={signup ? "new-password" : "current-password"} minLength={signup ? 8 : 1} required /></label>
      {signup && <label className="form-group">Confirm password<input name="confirm" type="password" autoComplete="new-password" required /></label>}
      <button type="submit" disabled={busy}>{signup ? "Create Account" : "Continue as " + role}</button>
    </form>
    {role === "admin" ? <p>Demo login · admin / admin123</p> :
      <button disabled={busy} onClick={() => { setSignup(!signup); setMessage(""); }}>{signup ? "Back to Login" : "Create an account"}</button>}
    <p role="status">{message}</p>
  </section></main>;
}
