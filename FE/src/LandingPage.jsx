import { Fragment, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { animate, stagger } from "animejs";
import "./landing/landing.css";
import catalog from "../data/foods.json";
import { dailyTargets, selectDiverseMeals } from "./nutrition";
import { rankCombinations } from "./suggestions";
import { CATEGORIES, CATEGORY_COLORS, MACRO_COLORS, createWorld } from "./landing/world";
import { Count, fmt, g1, shortName, useReducedMotion } from "./ui";

gsap.registerPlugin(ScrollTrigger);

const ACTIVITY = [["1.2", "Desk-bound"], ["1.35", "Light"], ["1.5", "Moderate"], ["1.7", "Very active"]];
const GOALS = [["fat-loss", "Lose fat"], ["maintenance", "Maintain"], ["muscle-build", "Build muscle"], ["weight-gain", "Gain weight"]];
const SLOT_NAMES = ["Protein", "Carb", "Fat", "Vegetable", "Fibre"];
const WEIGHTS = [["Protein", 25, MACRO_COLORS.protein], ["Carbs", 25, MACRO_COLORS.carbs], ["Fat", 20, MACRO_COLORS.fat],
  ["Calories", 15, "#2a2823"], ["Fibre", 15, MACRO_COLORS.fiber]];

// Camera / scene keyframes per chapter. Narrow screens keep the plate centred above the text.
function states(narrow) {
  const x = v => narrow ? 0 : v;
  const y = v => narrow ? v : 0;
  const far = narrow ? 5.5 : 0;
  return {
    hero:   { offX: x(0.46), offY: y(0.3), polar: 0.98, az: 0.5, dist: 10.6 + far, ty: 0.2, explode: 1, foods: 1, ring: 0, labels: 0, plateY: 0, spin: 0.12 },
    number: { offX: x(0.48), offY: y(0.5), polar: 0.3, az: 0.9, dist: 11 + far, ty: 0, explode: 0, foods: 0, ring: 1, labels: 0, plateY: 0, spin: 0.02 },
    search: { offX: x(0.47), offY: y(0.5), polar: 0.82, az: 1.6, dist: 9.4 + far, ty: 0.2, explode: 0, foods: 1, ring: 0, labels: 0, plateY: 0, spin: 0 },
    plate:  { offX: x(-0.44), offY: y(0.5), polar: 1.0, az: 2.5, dist: 9 + far, ty: 0.25, explode: 0, foods: 1, ring: 0, labels: 1, plateY: 0, spin: 0 },
    pantry: { offX: x(0.44), offY: y(0.5), polar: 1.2, az: 0.25, dist: narrow ? 27 : 14, ty: 1.3, explode: 0, foods: 1, ring: 0, labels: 0, plateY: -9, spin: 0 },
    end:    { offX: x(0.46), offY: y(0.3), polar: 0.95, az: 3.6, dist: 10.6 + far, ty: 0.2, explode: 1, foods: 1, ring: 0, labels: 0, plateY: 0, spin: 0.12 },
  };
}

function Segmented({ label, options, value, onChange }) {
  return <fieldset className="mm-seg">
    <legend>{label}</legend>
    <div>{options.map(([v, text]) => <label key={v} className={v === value ? "on" : ""}>
      <input type="radio" name={label} value={v} checked={v === value} onChange={() => onChange(v)} />{text}
    </label>)}</div>
  </fieldset>;
}

// Each word sits in its own clipping box so it can rise into view; React owns the markup.
function Reveal({ as: Tag = "h2", text }) {
  return <Tag className="mm-reveal">{text.split(" ").map((word, i) =>
    <Fragment key={i}>{i > 0 && " "}<span className="mm-w"><span>{word}</span></span></Fragment>)}</Tag>;
}

export default function LandingPage() {
  const reduced = useReducedMotion();
  const canvas = useRef(null);
  const world = useRef(null);
  const root = useRef(null);
  const tags = useRef([]);
  const bars = useRef([]);
  const tip = useRef(null);
  const [glFailed, setGlFailed] = useState(false);
  const [step, setStep] = useState(null);
  const [hovered, setHovered] = useState(null);

  const [profile, setProfile] = useState({ weight: 70, activityLevel: "1.5", calorieGoal: "maintenance", diet: "non-veg", mealsPerDay: 3 });
  const set = key => value => setProfile(p => ({ ...p, [key]: value }));
  const input = useDeferredValue(profile);

  const plan = useMemo(() => {
    const targets = dailyTargets({ ...input, height: 170, weight: Number(input.weight), activityLevel: Number(input.activityLevel) });
    const ranked = rankCombinations(catalog, targets.mealTarget, input.diet);
    const meals = selectDiverseMeals(ranked, input.mealsPerDay);
    const marks = [0.92, 0.75, 0.55, 0.38, 0.22, 0.1, 0.03, 0];
    const path = [...new Set(marks.map(m => Math.round(m * (ranked.length - 1))))].map(i => ({ ...ranked[i], rank: i + 1 }));
    return { targets, ranked, meals, path };
  }, [input]);

  const best = plan.meals[0];
  const shown = step === null ? { ...best, rank: 1 } : plan.path[Math.min(step, plan.path.length - 1)];
  const per = plan.targets.mealTarget;
  const ring = { protein: per.protein * 4, carbs: per.carbs * 4, fat: per.fat * 9, fiber: per.fiber * 2 };
  const counts = useMemo(() => Object.fromEntries(CATEGORIES.map(c => [c, catalog.filter(f => f.category === c).length])), []);

  // ---- 3D world (layout effect so it exists before the scroll timelines below) ----
  useLayoutEffect(() => {
    try {
      world.current = createWorld(canvas.current, {
        reducedMotion: reduced,
        onFrame(anchors, rig) {
          const live = anchors.slots.filter(a => a.on);
          const cx = live.reduce((sum, a) => sum + a.x, 0) / (live.length || 1);
          anchors.slots.forEach((a, i) => {
            const el = tags.current[i];
            if (!el) return;
            el.classList.toggle("mm-tag-l", a.x < cx);
            el.style.transform = `translate3d(${a.x}px, ${a.y}px, 0)`;
            el.style.opacity = a.on ? rig.labels : 0;
          });
          anchors.bars.forEach((a, i) => {
            const el = bars.current[i];
            if (!el) return;
            el.style.transform = `translate3d(${a.x}px, ${a.y}px, 0)`;
            el.style.opacity = Math.max(0, (rig.pantry - 0.75) * 4);
          });
        },
      });
      world.current.setPantry(catalog);
    } catch (error) {
      console.warn("3D scene unavailable", error);
      setGlFailed(true);
    }
    return () => { world.current?.destroy(); world.current = null; };
  }, []);

  useEffect(() => { world.current?.setMeal(shown.combination.items); }, [shown.combination]);
  useEffect(() => { world.current?.setRing(ring); }, [ring.protein, ring.carbs, ring.fat, ring.fiber]);

  // ---- scroll choreography ----
  useLayoutEffect(() => {
    let lenis;
    const tick = t => lenis.raf(t * 1000);
    const cleanups = [];
    if (!reduced) {
      lenis = new Lenis({ lerp: 0.11 });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }
    const ctx = gsap.context(() => {
      // One timeline for the whole page, measured in scroll pixels. Every scroll position maps to exactly
      // one scene state, so jumping (nav links, fast flicks) can't leave the camera between chapters.
      const rig = world.current?.rig;
      if (rig) {
        const tl = gsap.timeline({ paused: true });
        const build = () => {
          const S = states(matchMedia("(max-width: 860px)").matches);
          const vh = innerHeight, max = ScrollTrigger.maxScroll(window);
          const top = id => document.getElementById(id).getBoundingClientRect().top + scrollY;
          const span = (from, to) => [Math.max(0, from), Math.max(1, to - Math.max(0, from))];
          tl.clear();
          tl.set(rig, { ...S.hero, pantry: 0 }, 0);
          let prev = "hero";
          for (const id of ["number", "search", "plate", "pantry", "end"]) {
            const [at, duration] = span(top(id) - vh, id === "end" ? max : top(id));
            tl.fromTo(rig, { ...S[prev] }, { ...S[id], duration, ease: "none", immediateRender: false }, at);
            prev = id;
          }
          const pantryTop = top("pantry"), endTop = top("end");
          let [at, duration] = span(pantryTop - vh * 0.7, pantryTop + vh * 0.5);
          tl.fromTo(rig, { pantry: 0 }, { pantry: 1, duration, ease: "none", immediateRender: false }, at);
          // The blocks lift away and the plate returns for the closing section.
          [at, duration] = span(endTop - vh, endTop - vh * 0.25);
          tl.fromTo(rig, { pantry: 1 }, { pantry: 0, duration, ease: "none", immediateRender: false }, at);
          tl.set({}, {}, max);
        };
        build();
        const st = ScrollTrigger.create({ start: 0, end: "max", animation: tl, scrub: reduced ? true : 0.9 });
        const rebuild = () => { build(); tl.progress(st.progress); };
        ScrollTrigger.addEventListener("refresh", rebuild);
        document.fonts?.ready.then(() => ScrollTrigger.refresh());
        if (!reduced) gsap.to(rig, { intro: 1, duration: 1.6, ease: "power3.out", delay: 0.2 });
        else rig.intro = 1;
        cleanups.push(() => ScrollTrigger.removeEventListener("refresh", rebuild));
      }

      ScrollTrigger.create({ start: 40, end: "max", toggleClass: { targets: ".mm-nav", className: "mm-nav-solid" } });
      ScrollTrigger.create({
        trigger: "#search", start: "top bottom", end: "bottom bottom",
        onUpdate: self => setStep(self.progress < 0.3 ? 0 : Math.floor((self.progress - 0.3) / 0.6 * 8)),
        onLeaveBack: () => setStep(null),
      });

      if (!reduced) gsap.utils.toArray(".mm-reveal").forEach(el => {
        ScrollTrigger.create({ trigger: el, start: "top 85%", once: true,
          onEnter: () => animate(el.querySelectorAll(".mm-w > span"),
            { y: ["110%", "0%"], duration: 1000, delay: stagger(55), ease: "outQuart" }) });
      });
      if (!reduced) {
        animate(".mm-hero .mm-fade", { opacity: [0, 1], y: [16, 0], duration: 900, delay: stagger(110, { start: 700 }), ease: "outQuart" });
      }
    }, root);

    const go = event => {
      const href = event.target.closest("a")?.getAttribute("href");
      if (!href?.startsWith("#")) return;
      event.preventDefault();
      if (lenis) lenis.scrollTo(href === "#top" ? 0 : href, { duration: 1.6 });
      else document.querySelector(href)?.scrollIntoView();
    };
    root.current.addEventListener("click", go);
    const node = root.current;
    return () => {
      node.removeEventListener("click", go);
      cleanups.forEach(fn => fn());
      ctx.revert();
      if (lenis) { gsap.ticker.remove(tick); lenis.destroy(); }
    };
  }, []);

  // ---- pantry hover ----
  useEffect(() => {
    let frame = 0;
    const move = e => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const food = world.current?.pick(e.clientX, e.clientY);
        setHovered(food ?? null);
        if (tip.current) tip.current.style.transform = `translate3d(${e.clientX + 18}px, ${e.clientY + 18}px, 0)`;
      });
    };
    addEventListener("pointermove", move);
    return () => { removeEventListener("pointermove", move); cancelAnimationFrame(frame); };
  }, []);

  const items = shown.combination.items;
  const totals = best.combination;
  const rows = [["Calories", per.calories, totals.totalCalories, "kcal"], ["Protein", per.protein, totals.totalProtein, "g"],
    ["Carbs", per.carbs, totals.totalCarbs, "g"], ["Fat", per.fat, totals.totalFat, "g"], ["Fibre", per.fiber, totals.totalFiber, "g"]];
  const activity = ACTIVITY.find(([v]) => v === input.activityLevel)[1].toLowerCase();
  const goal = GOALS.find(([v]) => v === input.calorieGoal)[1].toLowerCase();

  return <div className={"mm" + (glFailed ? " mm-nogl" : "") + (reduced ? "" : " mm-motion")} ref={root}>
    <canvas className="mm-gl" ref={canvas} aria-hidden="true" />
    <div className="mm-overlay" aria-hidden="true">
      {[0, 1, 2, 3, 4].map(i => <div className="mm-tag" key={i} ref={el => tags.current[i] = el}>
        {items[i] && <><i /><span><b>{items[i].quantity} g</b>{shortName(items[i].food.name)}</span></>}
      </div>)}
      {CATEGORIES.map((c, i) => <div className="mm-bar" key={c} ref={el => bars.current[i] = el}><b>{counts[c]}</b>{c}</div>)}
      <div className="mm-tip" ref={tip} hidden={!hovered}>{hovered && <>
        <strong>{hovered.name}</strong>
        <span>per 100 g · {fmt(hovered.caloriesPer100g)} kcal · P {g1(hovered.proteinPer100g)} · C {g1(hovered.carbsPer100g)} · F {g1(hovered.fatPer100g)}</span>
      </>}</div>
    </div>

    <header className="mm-nav">
      <a href="#top" className="mm-word">MacroMeal</a>
      <nav aria-label="Sections">
        <a href="#number">How it works</a>
        <a href="#pantry">Pantry</a>
        <a href="/app" className="mm-btn mm-btn-sm">Open planner</a>
      </nav>
    </header>

    <main>
      <section id="top" className="mm-hero">
        <div className="mm-col">
          <Reveal as="h1" text="Meals, worked out to the gram." />
          <p className="mm-lede mm-fade">Give MacroMeal your weight, activity and goal. It sets your daily calories and macros,
            searches combinations of real foods, and portions a plate that fits them.</p>
          <div className="mm-actions mm-fade">
            <a href="/app" className="mm-btn">Open the planner <span aria-hidden="true">→</span></a>
            <a href="#number" className="mm-link">See how it decides</a>
          </div>
        </div>
        <figure className="mm-readout mm-fade" aria-label="Example meal">
          <figcaption>On the plate: meal 1 of {input.mealsPerDay} for a {input.weight} kg adult, {activity} activity, aiming to {goal}.</figcaption>
          <ol>{best.combination.items.map(it => <li key={it.food.id}><span>{shortName(it.food.name)}</span><b>{it.quantity} g</b></li>)}</ol>
          <p><Count value={best.score} format={g1} />% match</p>
        </figure>
      </section>

      <section id="number" className="mm-chapter">
        <div className="mm-col">
          <p className="mm-kicker">01 — Targets</p>
          <Reveal text="First, your number." />
          <p>Maintenance is estimated as bodyweight × 24 × activity, then adjusted for your goal. Protein is set per kilo
            of bodyweight, fat as a share of calories, fibre at 14 g per 1,000 kcal, and carbs fill the rest.</p>
          <div className="mm-controls">
            <label className="mm-range">
              <span>Weight <b>{profile.weight} kg</b></span>
              <input type="range" min="40" max="140" value={profile.weight} onChange={e => set("weight")(Number(e.target.value))} />
            </label>
            <Segmented label="Activity" options={ACTIVITY} value={profile.activityLevel} onChange={set("activityLevel")} />
            <Segmented label="Goal" options={GOALS} value={profile.calorieGoal} onChange={set("calorieGoal")} />
            <div className="mm-pair">
              <Segmented label="Diet" options={[["non-veg", "Non-veg"], ["veg", "Vegetarian"]]} value={profile.diet} onChange={set("diet")} />
              <Segmented label="Meals a day" options={[2, 3, 4, 5].map(n => [n, String(n)])} value={profile.mealsPerDay} onChange={set("mealsPerDay")} />
            </div>
          </div>
          <div className="mm-result" aria-live="polite">
            <p className="mm-big"><Count value={plan.targets.calories} /><small>kcal a day</small></p>
            <ul className="mm-macros">
              {[["protein", "Protein"], ["carbs", "Carbs"], ["fat", "Fat"], ["fiber", "Fibre"]].map(([k, label]) =>
                <li key={k}><i style={{ background: MACRO_COLORS[k] }} />{label}<b><Count value={plan.targets[k]} /> g</b></li>)}
            </ul>
            <p className="mm-note">{input.weight} kg × 24 × {input.activityLevel} = {fmt(plan.targets.maintenanceCalories)} kcal maintenance.
              Split over {input.mealsPerDay} meals, each one aims for {fmt(per.calories)} kcal; the ring around the plate shows where those calories come from.</p>
          </div>
        </div>
      </section>

      <section id="search" className="mm-chapter mm-tall">
        <div className="mm-sticky">
          <div className="mm-col">
            <p className="mm-kicker">02 — Search</p>
            <Reveal text="Then it searches." />
            <p>For one meal it lines up a protein, a carb, a fat, a vegetable and a fibre source, in every pairing the
              pantry allows. Each is scaled toward your calorie target and scored on how far it lands from each target.</p>
            <div className="mm-weights" aria-label="Score weighting">
              {WEIGHTS.map(([label, pct, color]) => <span key={label} style={{ flexGrow: pct, "--c": color }}><i />{label} {pct}%</span>)}
            </div>
            <div className="mm-search">
              <p className="mm-score"><Count value={shown.score} format={g1} /><small>% match</small></p>
              <p className="mm-rank">Combination {fmt(shown.rank)} of {fmt(plan.ranked.length)} scored for your numbers</p>
              <ol className="mm-slots">{items.map((it, i) => <li key={i}>
                <span>{SLOT_NAMES[i]}</span><b key={it.food.id + ":" + it.quantity}>{shortName(it.food.name)} · {it.quantity} g</b>
              </li>)}</ol>
            </div>
          </div>
        </div>
      </section>

      <section id="plate" className="mm-chapter mm-tall mm-right">
        <div className="mm-sticky">
          <div className="mm-col">
            <p className="mm-kicker">03 — Plate</p>
            <Reveal text="Then it plates." />
            <p>The best score becomes your first meal, portioned in 5 g steps. The meals after it are chosen to avoid
              repeating foods, so you are not eating the same protein all day.</p>
            <table className="mm-table">
              <thead><tr><th>Per meal</th><th>Target</th><th>This plate</th></tr></thead>
              <tbody>{rows.map(([label, want, got, unit]) => <tr key={label}>
                <th>{label}</th><td>{g1(want)} {unit}</td><td>{g1(got)} {unit}<small>{got >= want ? "+" : "−"}{g1(Math.abs(got - want))}</small></td>
              </tr>)}</tbody>
            </table>
            {plan.meals.length > 1 && <ol className="mm-more" start="2">{plan.meals.slice(1).map((m, i) => <li key={i}>
              <span>Meal {i + 2}</span>{m.combination.items.map(it => shortName(it.food.name)).join(", ")}<b>{g1(m.score)}%</b>
            </li>)}</ol>}
          </div>
        </div>
      </section>

      <section id="pantry" className="mm-chapter mm-tall">
        <div className="mm-sticky">
          <div className="mm-col">
            <p className="mm-kicker">04 — Pantry</p>
            <Reveal text={`Out of a pantry of ${catalog.length}.`} />
            <p>Values per 100 g from USDA FoodData Central, grouped the way the planner uses them. Hover a block to read it.
              Inside the planner you can search the list, filter by diet and add foods of your own.</p>
            <ul className="mm-legend">{CATEGORIES.map(c => <li key={c}><i style={{ background: CATEGORY_COLORS[c] }} />{c}<b>{counts[c]}</b></li>)}</ul>
          </div>
        </div>
      </section>

      <section id="end" className="mm-end">
        <div className="mm-col">
          <Reveal text="Put your own numbers in." />
          <a href="/app" className="mm-btn">Open the planner <span aria-hidden="true">→</span></a>
          <p className="mm-note">You'll sign in first, so your favourite meals and daily log stay with your account.</p>
        </div>
      </section>
    </main>

    <footer className="mm-foot">
      <span className="mm-word">MacroMeal</span>
      <p>Calorie and macro figures are estimates for planning, not medical advice.</p>
      <nav aria-label="Footer"><a href="#number">How it works</a><a href="#pantry">Pantry</a><a href="/app">Planner</a></nav>
    </footer>
  </div>;
}
