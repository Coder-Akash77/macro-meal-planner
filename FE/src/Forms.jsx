export function CalculatorForm({ onSubmit }) {
  return (
    <form onSubmit={onSubmit} id="calorie-form" className="calculator-form">
            <div className="calculator-form-grid">
                <div className="form-group">
                    <label htmlFor="height">Height (cm)</label>
                    <input type="number" id="height" name="height" min="100" max="250" step="1"
                        placeholder="e.g. 175" required />
                </div>
                <div className="form-group">
                    <label htmlFor="weight">Weight (kg)</label>
                    <input type="number" id="weight" name="weight" min="20" max="150" step="0.1"
                        placeholder="e.g. 70" required />
                </div>
            </div>
            <div className="form-group">
                <label htmlFor="activity-level">Typical activity level</label>
                <select id="activity-level" name="activityLevel" defaultValue="1.5">
                    <option value="1.2">Mostly sitting / little exercise</option>
                    <option value="1.35">Lightly active, 1-3 days/week</option>
                    <option value="1.5">Moderately active, 3-5 days/week</option>
                    <option value="1.7">Very active, 6-7 days/week</option>
                </select>
            </div>
            <div className="calculator-form-grid calculator-options-row">
                <div className="form-group">
                    <label htmlFor="meals-per-day">Meals per day</label>
                    <select id="meals-per-day" name="mealsPerDay" defaultValue="3">
                        <option value="2">2 meals</option>
                        <option value="3">3 meals</option>
                        <option value="4">4 meals</option>
                        <option value="5">5 meals</option>
                        <option value="6">6 meals</option>
                    </select>
                </div>
                <div className="form-group">
                    <label htmlFor="calculator-diet">Diet preference</label>
                    <select id="calculator-diet" name="calculatorDiet">
                        <option value="veg">Vegetarian</option>
                        <option value="non-veg">Non-vegetarian</option>
                    </select>
                </div>
            </div>
            <fieldset className="goal-options">
                <legend>Your goal</legend>
                <label className="goal-option"><input type="radio" name="calorieGoal" value="fat-loss"
                        defaultChecked /><span><strong>Fat loss</strong><small>Gradual calorie
                            deficit</small></span></label>
                <label className="goal-option"><input type="radio" name="calorieGoal"
                        value="muscle-build" /><span><strong>Muscle build</strong><small>Fuel training and
                            growth</small></span></label>
                <label className="goal-option"><input type="radio" name="calorieGoal"
                        value="maintenance" /><span><strong>Maintenance</strong><small>Stay around your
                            current weight</small></span></label>
                <label className="goal-option"><input type="radio" name="calorieGoal"
                        value="weight-gain" /><span><strong>Weight gain</strong><small>Build a steady
                            surplus</small></span></label>
            </fieldset>
            <button type="submit">Calculate my targets</button>
            <p id="calorie-form-error" className="error-message" role="alert"></p>
        </form>
  );
}

export function AddFoodForm({ onSubmit }) {
  return (
    <form onSubmit={onSubmit} id="food-form" className="admin-form">
            <div className="form-group"><label htmlFor="food-name">Food name</label><input type="text" id="food-name"
                    name="name" required placeholder="e.g. Tempeh, cooked" /></div>
            <div className="admin-form-grid">
                <div className="form-group"><label htmlFor="food-category">Category</label><select id="food-category"
                        name="category">
                        <option>Protein</option>
                        <option>Carbs</option>
                        <option>Fat</option>
                        <option>Dairy</option>
                        <option>Vegetable</option>
                    </select></div>
                <div className="form-group"><label htmlFor="food-diet">Diet type</label><select id="food-diet"
                        name="dietType">
                        <option value="veg">Vegetarian</option>
                        <option value="non-veg">Non-vegetarian</option>
                    </select></div>
            </div>
            <div className="admin-form-grid nutrition-grid">
                <div className="form-group"><label htmlFor="food-calories">Calories / 100g</label><input type="number"
                        id="food-calories" name="calories" min="0" step="0.1" required /></div>
                <div className="form-group"><label htmlFor="food-protein">Protein (g)</label><input type="number"
                        id="food-protein" name="protein" min="0" step="0.1" required /></div>
                <div className="form-group"><label htmlFor="food-carbs">Carbs (g)</label><input type="number"
                        id="food-carbs" name="carbs" min="0" step="0.1" required /></div>
                <div className="form-group"><label htmlFor="food-fat">Fat (g)</label><input type="number" id="food-fat"
                        name="fat" min="0" step="0.1" required /></div>
            </div>
            <button type="submit">Add food to database</button>
            <p id="food-form-message" className="form-message" role="status"></p>
        </form>
  );
}
