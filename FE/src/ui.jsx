// Pieces shared by the landing page and the app.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { animate } from "animejs";
import { createWorld } from "./landing/world";
import { shortName } from "./landing/food3d";

export { shortName };
export const fmt = n => Math.round(n).toLocaleString("en-US");
export const g1 = n => (Math.round(n * 10) / 10).toFixed(1).replace(/\.0$/, "");
export const MACROS = [["protein", "Protein"], ["carbs", "Carbs"], ["fat", "Fat"], ["fiber", "Fibre"]];

export function useReducedMotion() {
  return useMemo(() => matchMedia("(prefers-reduced-motion: reduce)").matches, []);
}

// A number that counts to its new value instead of jumping.
export function Count({ value, format = fmt }) {
  const el = useRef(null);
  const shown = useRef({ v: value });
  useEffect(() => {
    const target = shown.current;
    const tween = animate(target, { v: value, duration: 700, ease: "outExpo",
      onUpdate: () => { if (el.current) el.current.textContent = format(target.v); } });
    return () => tween.pause();
  }, [value]);
  return <span ref={el}>{format(shown.current.v)}</span>;
}

// Radio buttons drawn as one ruled strip. Works inside forms: the checked value submits under `name`.
export function Segmented({ label, name = label, options, value, onChange, className = "" }) {
  return <fieldset className={"seg " + className}>
    {label && <legend>{label}</legend>}
    <div>{options.map(([v, text]) => <label key={v} className={String(v) === String(value) ? "on" : ""}>
      <input type="radio" name={name} value={v} checked={String(v) === String(value)} onChange={() => onChange(v)} />{text}
    </label>)}</div>
  </fieldset>;
}

// A plate in 3D that shows whatever list of { food, quantity } it is given, with gram labels.
export function PlatePreview({ items, view, tags = true, className = "" }) {
  const canvas = useRef(null);
  const world = useRef(null);
  const tagEls = useRef([]);
  const [failed, setFailed] = useState(false);
  const reduced = useReducedMotion();

  useLayoutEffect(() => {
    try {
      world.current = createWorld(canvas.current, {
        fit: "parent", reducedMotion: reduced,
        onFrame(anchors, rig) {
          const live = anchors.slots.filter(a => a.on);
          const cx = live.reduce((sum, a) => sum + a.x, 0) / (live.length || 1);
          anchors.slots.forEach((a, i) => {
            const el = tagEls.current[i];
            if (!el) return;
            el.style.transform = `translate3d(${a.x}px, ${a.y}px, 0)`;
            el.style.opacity = a.on ? rig.labels : 0;
            el.classList.toggle("tag-l", a.x < cx);
          });
        },
      });
      Object.assign(world.current.rig, { offX: 0, offY: 0, ring: 0, explode: 0, spin: 0.05, polar: 0.95, az: 0.6, dist: 7.8, ty: 0.15 });
      if (reduced) world.current.rig.intro = 1;
      else gsap.to(world.current.rig, { intro: 1, duration: 1.4, ease: "power3.out", delay: 0.1 });
    } catch (error) {
      console.warn("3D preview unavailable", error);
      setFailed(true);
    }
    return () => { world.current?.destroy(); world.current = null; };
  }, []);

  useEffect(() => {
    if (!world.current) return;
    Object.assign(world.current.rig, view);
    world.current.rig.labels = tags ? 1 : 0;
  }, [JSON.stringify(view), tags]);

  useEffect(() => { world.current?.setMeal(items.filter(it => it.food)); }, [items]);

  if (failed) return null;
  return <div className={"plate3d " + className} aria-hidden="true">
    <canvas ref={canvas} />
    {tags && items.slice(0, 8).map((it, i) => <div className="tag" key={i} ref={el => tagEls.current[i] = el}>
      <i /><span><b>{g1(it.quantity)} g</b>{shortName(it.food?.name || it.name || "")}</span>
    </div>)}
  </div>;
}

export function PageHead({ kicker, title, children }) {
  return <header className="page-head">
    <p className="kicker">{kicker}</p>
    <h1>{title}</h1>
    {children && <div className="lede">{children}</div>}
  </header>;
}
