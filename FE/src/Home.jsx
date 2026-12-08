export default function Home({ count }) {
  return (<>
<section className="hero">
            <div className="hero-text">
                <h1>Hit your macros. <span className="accent-text">Effortlessly.</span></h1>
                <p>MacroMeal Planner searches real food combinations and ranks them by how closely they match your
                    calorie, protein, carb, and fat targets — no spreadsheets, no guesswork.</p>
                <div className="hero-buttons">
                    <button className="btn-primary" onClick={() => location.hash = "planner"}>Generate a Meal Plan</button>
                    <button className="btn-outline" onClick={() => location.hash = "database"}>Browse Food Database</button>
                </div>
            </div>
            <div className="hero-stats">
                <div className="stat-card">
                    <span className="stat-icon">🔥</span>
                    <div>
                        <div className="stat-value" id="stat-food-count">{count}</div>
                        <div className="stat-label">Foods in Database</div>
                    </div>
                </div>
                <div className="stat-card">
                    <span className="stat-icon">🎯</span>
                    <div>
                        <div className="stat-value">±10%</div>
                        <div className="stat-label">Match Tolerance</div>
                    </div>
                </div>
                <div className="stat-card">
                    <span className="stat-icon">⚡</span>
                    <div>
                        <div className="stat-value">Combinatorial</div>
                        <div className="stat-label">Search Algorithm</div>
                    </div>
                </div>
            </div>
        </section>

        <section className="feature-cards">
            <div className="feature-card">
                <span className="feature-icon">📊</span>
                <h3>Smart Search</h3>
                <p>Generates real food combinations and scores each one against your target — no hardcoded
                    results.</p>
            </div>
            <div className="feature-card">
                <span className="feature-icon">🥗</span>
                <h3>Full Food Database</h3>
                <p>Search and filter a curated, USDA-sourced database of proteins, carbs, fats, and vegetables.</p>
            </div>
            <div className="feature-card">
                <span className="feature-icon">⭐</span>
                <h3>Favorites & Logging</h3>
                <p>Save favorite combinations and track your daily meals.</p>
            </div>
        </section>
  </>);
}
