import { useEffect, useState } from "react";
import "./landing.css";
import "./style.css";

function LandingPage() {
  return (
    <>
      <header className="navbar">
        <div className="logo"><img src="/assets/macromeal-logo-clean.png" alt="MacroMeal Logo" /></div>
        <nav>
          <ul className="nav-links">
            <li><a href="#home" className="active">Home</a></li>
            <li><a href="#features">Features</a></li>
            <li><a href="#how-it-works">How It Works</a></li>
            <li><a href="/app">Login</a></li>
          </ul>
        </nav>
      </header>
      <section className="hero" id="home">
        <div className="hero-content">
          <span className="hero-label">SMART NUTRITION • PERSONALIZED MEALS</span>
          <h1>Eat Smart.<br />Hit Your <span>Macros.</span></h1>
          <p>MacroMeal helps you calculate your nutrition targets and discover meal combinations that match your calories and macros.</p>
          <div className="hero-buttons"><a href="/app" className="primary-btn">Get Started →</a><a href="#features" className="secondary-btn">Explore Features</a></div>
        </div>
        <div className="dashboard-preview">
          <div className="preview-title"><strong>Today's Targets</strong></div>
          <div className="macro-grid">
            <div><span>🔥</span><small>Calories</small><strong>2200</strong><small>kcal</small></div>
            <div><span>💪</span><small>Protein</small><strong>165</strong><small>g</small></div>
            <div><span>🌾</span><small>Carbs</small><strong>240</strong><small>g</small></div>
            <div><span>🥑</span><small>Fats</small><strong>65</strong><small>g</small></div>
            <div><span>🌿</span><small>Fiber</small><strong>28</strong><small>g</small></div>
          </div>
          <div className="preview-bottom">
            <div className="meal-preview"><h3>Today's Meal</h3><div className="food-image"><div className="meal-3d-scene" role="img" aria-label="A 3D balanced meal with chicken, rice, broccoli, and tomato"><div className="meal-3d-plate"><span className="meal-3d-rice" /><span className="meal-3d-protein" /><span className="meal-3d-greens" /><span className="meal-3d-tomato" /></div></div></div><strong>Balanced Meal</strong><p>Protein • Carbs • Vegetables</p></div>
            <div className="match-preview"><h3>Match Score</h3><div className="score-circle"><strong>92%</strong></div><p>Great Match! 🎉</p></div>
          </div>
        </div>
      </section>
      <section className="features-section" id="features">
        <div className="section-heading"><span>FEATURES</span><h2>Everything You Need</h2><p>Simple tools to help you plan meals and reach your nutrition goals.</p></div>
        <div className="feature-grid">
          {[
            ["🧮", "Calorie Calculator", "Calculate your daily calorie and macro targets based on your goals and measurements."],
            ["🥗", "Meal Planner", "Generate meal combinations that closely match your calorie and macro targets."],
            ["🍎", "Food Database", "Explore a large database of proteins, carbs, fats, dairy and vegetables."],
            ["📊", "Track Progress", "Save your favorite meals and keep track of what you eat throughout the day."]
          ].map(([icon, title, copy]) => <div className="feature-card" key={title}><div className="feature-icon">{icon}</div><h3>{title}</h3><p>{copy}</p></div>)}
        </div>
      </section>
      <section className="how-section" id="how-it-works">
        <div className="section-heading"><span>HOW IT WORKS</span><h2>Simple Steps. Better Results.</h2></div>
        <div className="steps">
          {[
            ["1", "Set Your Goal", "Choose your nutrition goal and enter your personal measurements."],
            ["2", "Get Your Targets", "MacroMeal calculates your daily calories, protein, carbs, fats and fiber."],
            ["3", "Build Your Meals", "Get meal combinations matched to your nutrition targets."]
          ].map(([number, title, copy]) => <div className="step" key={number}><div className="step-number">{number}</div><h3>{title}</h3><p>{copy}</p></div>)}
        </div>
      </section>
      <section className="why-section">
        <div className="why-text"><span>WHY MACROMEAL?</span><h2>Your Goals.<br />Your Macros.<br />Your Meals.</h2><p>MacroMeal combines calorie calculation, an extensive food database and intelligent meal matching into one simple platform.</p></div>
        <div className="stats"><div className="stat"><strong>100+</strong><span>Foods</span></div><div className="stat"><strong>90%+</strong><span>Macro Matching</span></div><div className="stat"><strong>100%</strong><span>Personalized</span></div></div>
      </section>
      <section className="cta"><div><h2>Ready to make your meals simpler?</h2><p>Set your targets and start building better meals.</p></div><a href="/app">Start Planning →</a></section>
      <footer>
        <div className="footer-brand"><img src="/assets/macromeal-logo-clean.png" alt="MacroMeal" /><p>Smart nutrition.<br />Simple meals.</p></div>
        <div className="footer-column"><h4>Product</h4><a href="#features">Features</a><a href="#how-it-works">How It Works</a><a href="/app">Meal Planner</a></div>
        <div className="footer-column"><h4>Support</h4><a href="#">Help Center</a><a href="#">Contact Us</a><a href="#">Terms of Service</a></div>
        <div className="footer-column"><h4>Connect</h4><div className="socials"><span>Instagram</span><span>Facebook</span></div></div>
      </footer>
    </>
  );
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[data-react-legacy="${src}"]`);
    if (existing) { resolve(); return; }
    const script = document.createElement("script");
    script.src = src;
    script.dataset.reactLegacy = src;
    script.onload = resolve;
    script.onerror = reject;
    document.body.appendChild(script);
  });
}

function AppPage() {
  const [markup, setMarkup] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch("/app.html")
      .then((response) => {
        if (!response.ok) throw new Error("Could not load the application.");
        return response.text();
      })
      .then((html) => {
        if (cancelled) return;
        const body = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
        setMarkup(body ? body[1] : html);
      })
      .catch((error) => setMarkup(`<div class="login-page"><div class="login-panel"><h1>Unable to load</h1><p>${error.message}</p></div></div>`));
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!markup) return;
    const scripts = [
      "/scripts/config.js?v=13", "/scripts/app-core.js?v=13", "/scripts/navigation.js?v=12",
      "/scripts/food-database.js?v=12", "/scripts/nutrition.js?v=12", "/scripts/meal-planner.js?v=12",
      "/scripts/meal-tracking.js?v=12", "/scripts/food-data.js?v=12", "/scripts/auth.js?v=12",
      "/scripts/admin.js?v=12", "/scripts/meal-planner-events.js?v=12",
      "/scripts/calorie-calculator.js?v=12", "/scripts/app-init.js?v=13"
    ];
    (async () => { for (const src of scripts) await loadScript(src); })()
      .catch((error) => console.error(error));
  }, [markup]);

  return <div dangerouslySetInnerHTML={{ __html: markup }} />;
}

export default function App() {
  return window.location.pathname === "/app" || window.location.pathname.startsWith("/app/")
    ? <AppPage />
    : <LandingPage />;
}
