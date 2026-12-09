import { lazy, Suspense } from "react";

// Two separate lazy() calls on purpose: Vite attaches each dynamic import's CSS to that import.
// A single `cond ? import(a) : import(b)` gets only one dependency list, and the workspace
// was then served without its stylesheet.
const Workspace = lazy(() => import("./Workspace"));
const LandingPage = lazy(() => import("./LandingPage"));

const isWorkspace = ["/app", "/app.html"].includes(location.pathname) || location.pathname.startsWith("/app/");
const Page = isWorkspace ? Workspace : LandingPage;

// After a new deploy, a tab opened on the old build asks for chunk files that no longer exist.
// Reload once to pick up the new build instead of rendering a half-styled page.
window.addEventListener("vite:preloadError", event => {
  if (sessionStorage.getItem("mm-reloaded")) return;
  event.preventDefault();
  sessionStorage.setItem("mm-reloaded", "1");
  location.reload();
});
window.addEventListener("load", () => setTimeout(() => sessionStorage.removeItem("mm-reloaded"), 10000));

export default function App() {
  return <Suspense fallback={null}><Page /></Suspense>;
}
