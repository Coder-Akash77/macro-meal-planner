import "./app.css";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { animate, stagger } from "animejs";
import catalog from "../data/foods.json";
import { readStored } from "./storage";
import Login from "./Login";
import Home from "./Home";
import Calculator from "./Calculator";
import Planner from "./Planner";
import FoodDatabase from "./FoodDatabase";
import { SavedMeals } from "./Meals";
import useTracking from "./useTracking";
import { PageHead, useReducedMotion } from "./ui";

const labels = { home: "Today", calculator: "Calculator", planner: "Planner", database: "Foods", admin: "Admin", favorites: "Favourites", log: "Log", profile: "Profile" };
const customKey = "macro-meal-custom-foods";
const deletedKey = "macro-meal-deleted-food-ids";
const today = () => new Date().toISOString().slice(0, 10);

function Toast({ message }) {
  // Keep the text while the toast fades out; only the "on" class goes away.
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!message) return;
    setOn(true);
    const timer = setTimeout(() => setOn(false), 4200);
    return () => clearTimeout(timer);
  }, [message]);
  return <p role="status" className={"toast" + (on ? " on" : "")}>{message}</p>;
}

function Dashboard({ session, logout }) {
  const isAdmin = session.role === "admin";
  function currentTab() {
    const hash = location.hash.slice(1);
    return Object.hasOwn(labels, hash) && (hash !== "admin" || isAdmin) ? hash : isAdmin ? "admin" : "home";
  }
  const [tab, setTab] = useState(currentTab);
  const [date, setDate] = useState(today);
  const tracking = useTracking(session, date);
  const [custom, setCustom] = useState(() => readStored(customKey, []));
  const [deleted, setDeleted] = useState(() => readStored(deletedKey, []).map(String));
  const foods = catalog.filter(food => !deleted.includes(String(food.id))).concat(custom);
  const page = useRef(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const sync = () => setTab(currentTab());
    window.addEventListener("hashchange", sync);
    const timer = setInterval(() => setDate(today()), 15000);
    return () => { window.removeEventListener("hashchange", sync); clearInterval(timer); };
  }, [isAdmin]);

  // Each tab's blocks rise in, one after another.
  useLayoutEffect(() => {
    scrollTo(0, 0);
    if (reduced) return;
    const blocks = page.current.querySelectorAll(":scope > .tabwrap:not([hidden]) > *, :scope > :not(.tabwrap)");
    animate(blocks, { opacity: [0, 1], y: [14, 0], duration: 650, delay: stagger(70), ease: "outQuart" });
  }, [tab]);

  function storeCustom(list) {
    localStorage.setItem(customKey, JSON.stringify(list)); setCustom(list);
  }
  function storeDeleted(list) {
    localStorage.setItem(deletedKey, JSON.stringify(list)); setDeleted(list);
  }
  const name = session.username || "there";
  return <div className="mx">
    <header className="topbar">
      <a href="/" className="word">MacroMeal</a>
      <nav className="tabs" aria-label="Workspace">{Object.entries(labels).filter(([key]) => key !== "admin" || isAdmin).map(([key, label]) =>
        <a key={key} href={"#" + key} className={tab === key ? "on" : ""} aria-current={tab === key ? "page" : undefined}>{label}</a>)}</nav>
      <button className="btn-text who" onClick={logout}>{name} · Log out</button>
    </header>
    <main className="page" ref={page}>
      {tab === "home" && <Home name={name} count={foods.length} logs={tracking.logs} favorites={tracking.favorites} />}
      <div className="tabwrap" hidden={tab !== "calculator"}><Calculator foods={foods} /></div>
      <div className="tabwrap" hidden={tab !== "planner"}><Planner foods={foods} save={tracking.change} busy={tracking.busy} /></div>
      {(tab === "database" || (tab === "admin" && isAdmin)) && <FoodDatabase key={tab} foods={foods} manage={tab === "admin"}
        add={food => storeCustom([...custom, food])} remove={food => custom.some(f => f.id === food.id)
          ? storeCustom(custom.filter(f => f.id !== food.id)) : storeDeleted([...deleted, String(food.id)])}
        restore={() => { storeCustom([]); storeDeleted([]); }} />}
      {(tab === "favorites" || tab === "log") && <SavedMeals meals={tab === "log" ? tracking.logs : tracking.favorites}
        log={tab === "log"} busy={tracking.busy} remove={meal => tracking.change(tab === "log" ? "daily-logs" : "favorites", meal, true)} />}
      {tab === "profile" && <>
        <PageHead kicker={session.role === "admin" ? "Admin account" : "Account"} title={name + "."}>
          {session.email && <p className="mono">{session.email}</p>}
        </PageHead>
        <dl className="stats">
          <div><dt>Favourites</dt><dd>{tracking.favorites.length}</dd></div>
          <div><dt>Meals logged today</dt><dd>{tracking.logs.length}</dd></div>
          <div><dt>Foods you added</dt><dd>{custom.length}</dd></div>
        </dl>
        <button className="btn" onClick={logout}>Log out</button>
      </>}
    </main>
    <Toast message={tracking.message} />
  </div>;
}

export default function Workspace() {
  const [session, setSession] = useState(() => {
    const saved = readStored("macro-meal-login", null);
    return saved?.loggedIn && (saved.role === "admin" || localStorage.getItem("macro-meal-token")) ? saved : null;
  });
  function login(next, token) {
    if (token) localStorage.setItem("macro-meal-token", token);
    else localStorage.removeItem("macro-meal-token");
    localStorage.setItem("macro-meal-login", JSON.stringify(next));
    setSession(next);
  }
  function logout() {
    localStorage.removeItem("macro-meal-login");
    localStorage.removeItem("macro-meal-token");
    history.replaceState(null, "", "/app");
    setSession(null);
  }
  return session ? <Dashboard session={session} logout={logout} /> : <Login onLogin={login} />;
}
