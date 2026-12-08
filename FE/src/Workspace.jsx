import "./style.css";
import { useEffect, useState } from "react";
import catalog from "../data/foods.json";
import { readStored } from "./storage";
import Login from "./Login";
import Home from "./Home";
import Calculator from "./Calculator";
import Planner from "./Planner";
import FoodDatabase from "./FoodDatabase";
import { SavedMeals } from "./Meals";
import useTracking from "./useTracking";

const labels = { home: "Home", calculator: "Calorie Calculator", planner: "Meal Planner", database: "Food Database", admin: "Admin", favorites: "Favorites", log: "Daily Log", profile: "Profile" };
const customKey = "macro-meal-custom-foods";
const deletedKey = "macro-meal-deleted-food-ids";
const today = () => new Date().toISOString().slice(0, 10);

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
  useEffect(() => {
    const sync = () => setTab(currentTab());
    window.addEventListener("hashchange", sync);
    const timer = setInterval(() => setDate(today()), 15000);
    return () => { window.removeEventListener("hashchange", sync); clearInterval(timer); };
  }, [isAdmin]);
  function storeCustom(list) {
    localStorage.setItem(customKey, JSON.stringify(list)); setCustom(list);
  }
  function storeDeleted(list) {
    localStorage.setItem(deletedKey, JSON.stringify(list)); setDeleted(list);
  }
  return <><nav className="navbar"><a href="#home" className="nav-logo"><img src="/assets/macromeal-logo-clean.png" alt="MacroMeal home" /></a>
    <div className="nav-tabs">{Object.entries(labels).filter(([key]) => key !== "admin" || isAdmin).map(([key,label]) =>
      <a key={key} href={"#" + key} className={"nav-tab " + (tab === key ? "active" : "")} aria-current={tab === key ? "page" : undefined}>{label}</a>)}</div></nav>
    <main>{tracking.message && <p role="status">{tracking.message}</p>}
      {tab === "home" && <Home count={foods.length} />}
      <div hidden={tab !== "calculator"}><Calculator foods={foods} /></div>
      <div hidden={tab !== "planner"}><Planner foods={foods} save={tracking.change} busy={tracking.busy} /></div>
      {(tab === "database" || (tab === "admin" && isAdmin)) && <FoodDatabase key={tab} foods={foods} manage={tab === "admin"}
        add={food => storeCustom([...custom, food])} remove={food => custom.some(f => f.id === food.id)
          ? storeCustom(custom.filter(f => f.id !== food.id)) : storeDeleted([...deleted, String(food.id)])}
        restore={() => { storeCustom([]); storeDeleted([]); }} />}
      {(tab === "favorites" || tab === "log") && <SavedMeals meals={tab === "log" ? tracking.logs : tracking.favorites}
        log={tab === "log"} busy={tracking.busy} remove={meal => tracking.change(tab === "log" ? "daily-logs" : "favorites", meal, true)} />}
      {tab === "profile" && <section><h2>{session.username}</h2><p>{session.role} workspace</p>
        <p>{tracking.favorites.length} favorites · {tracking.logs.length} meals today · {custom.length} custom foods</p>
        <button className="logout-btn" onClick={logout}>Logout</button></section>}
    </main></>;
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
