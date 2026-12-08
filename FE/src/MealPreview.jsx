import { Component, lazy, Suspense, useEffect, useRef, useState } from "react";

const MealScene = lazy(() => import("./MealScene"));

class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function MealPreview() {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const stage = useRef(null);
  const [spinning, setSpinning] = useState(false);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const sync = () => setSpinning(visible && !document.hidden && !motion.matches);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(stage.current);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return <div className="meal-stage" ref={stage}>
    <div className="meal-viewport" role="img" aria-label="Grilled chicken, rice, broccoli and cherry tomatoes on a green-rimmed ceramic plate">
      {(!ready || failed) && <div className="meal-3d-scene"><div className="meal-3d-plate"><span className="meal-3d-rice" /><span className="meal-3d-protein" /><span className="meal-3d-greens" /><span className="meal-3d-tomato" /></div></div>}
      {!failed && <div className="meal-canvas"><SceneBoundary onFailure={() => setFailed(true)}><Suspense fallback={null}>
        <MealScene spinning={spinning} onReady={() => setReady(true)} onFailure={() => setFailed(true)} />
      </Suspense></SceneBoundary></div>}
    </div>
  </div>;
}
