import { useEffect, useRef, useState } from "react";
import { readStored, request } from "./storage";
import { getMealSignature } from "./nutrition";

export default function useTracking(session, date) {
  const [favorites, setFavorites] = useState([]);
  const [logs, setLogs] = useState([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(true);
  const locked = useRef(false);
  const admin = session.role === "admin";
  const token = admin ? null : localStorage.getItem("macro-meal-token");
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setBusy(true);
      try {
        if (admin) {
          setFavorites(readStored("favorites", []));
          setLogs(readStored("log-" + date, []));
        } else {
          const options = { token, signal: controller.signal };
          const [saved, daily] = await Promise.all([request("favorites", options), request("daily-logs?date=" + date, options)]);
          if (!controller.signal.aborted) { setFavorites(saved.favorites); setLogs(daily.meals); }
        }
      } catch (error) {
        if (!controller.signal.aborted) setMessage(error.message);
      } finally {
        if (!controller.signal.aborted) setBusy(false);
      }
    }
    load();
    return () => controller.abort();
  }, [admin, token, date]);

  async function change(kind, meal, deleting) {
    if (locked.current || busy) return;
    const favorite = kind === "favorites";
    const current = favorite ? favorites : logs;
    if (!deleting && favorite && current.some(m => getMealSignature(m.items) === getMealSignature(meal.items))) {
      setMessage("This meal is already in Favorites."); return;
    }
    locked.current = true;
    setBusy(true);
    try {
      const id = meal._id || meal.id;
      let next;
      if (deleting) {
        if (!admin) await request(kind + "/" + encodeURIComponent(id), { method: "DELETE", token });
        next = current.filter(m => (m._id || m.id) !== id);
      } else {
        const payload = { ...meal, items: meal.items.map(({ food, quantity }) => ({ name: food.name, quantity })) };
        if (!favorite) payload.loggedDate = new Date().toISOString();
        let record;
        if (admin) record = { ...payload, id: crypto.randomUUID() };
        else {
          const data = await request(kind, { method: "POST", token, body: payload });
          record = favorite ? data.favorite : data.meal;
        }
        next = [record, ...current];
      }
      if (admin) localStorage.setItem(favorite ? "favorites" : "log-" + date, JSON.stringify(next));
      if (favorite) setFavorites(next);
      else setLogs(next);
      setMessage(deleting ? "Meal removed." : favorite ? "Favorite saved." : "Meal logged.");
    } catch (error) {
      setMessage(error.message);
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  return { favorites, logs, message, busy, change };
}
