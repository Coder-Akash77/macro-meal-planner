import { readStored } from "./storage";
import { DAILY_TARGETS_KEY, Progress, Totals, sumMeals } from "./Meals";
import { Count, PageHead } from "./ui";

export default function Home({ name, count, logs, favorites }) {
  const daily = readStored(DAILY_TARGETS_KEY, null);
  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  const eaten = sumMeals(logs);
  return <>
    <PageHead kicker={today} title={`Hello, ${name}.`}>
      <p>{logs.length ? `You've logged ${logs.length} ${logs.length === 1 ? "meal" : "meals"} today.` : "Nothing logged yet today."}</p>
    </PageHead>

    <section className="panel">
      <h2 className="h-sm">Today against your targets</h2>
      {daily ? <>
        <p className="big"><Count value={Math.max(0, daily.calories - eaten.calories)} /><small>kcal left of {daily.calories.toLocaleString("en-US")}</small></p>
        <Progress values={eaten} targets={daily} />
      </> : <>
        {logs.length > 0 && <Totals meals={logs} />}
        <p className="note">Set your daily targets in the <a href="#calculator">calculator</a> and this turns into a running tally.</p>
      </>}
    </section>

    <div className="tiles">
      <a href="#planner" className="tile"><span className="mono">Planner</span><b>Find a meal</b><small>Five ranked combinations for one meal's target.</small></a>
      <a href="#calculator" className="tile"><span className="mono">Calculator</span><b>{daily ? "Recalculate targets" : "Set targets"}</b><small>Calories and macros from your weight, activity and goal.</small></a>
      <a href="#favorites" className="tile"><span className="mono">Favourites</span><b><Count value={favorites.length} /> saved</b><small>Meals worth repeating.</small></a>
      <a href="#database" className="tile"><span className="mono">Foods</span><b><Count value={count} /> in the pantry</b><small>Search, filter, compare per 100 g.</small></a>
    </div>
  </>;
}
