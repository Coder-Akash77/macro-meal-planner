import { lazy, Suspense } from "react";

const isWorkspace = ["/app", "/app.html"].includes(location.pathname) || location.pathname.startsWith("/app/");
const Page = lazy(() => isWorkspace ? import("./Workspace") : import("./LandingPage"));

export default function App() {
  return <Suspense fallback={<p role="status">Loading MacroMeal…</p>}><Page /></Suspense>;
}
