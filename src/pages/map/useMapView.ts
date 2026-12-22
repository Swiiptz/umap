import { useCallback, useEffect, useRef, useState } from "react";

type View = { x:number; y:number; s:number };

/** Durée d'un trajet de la caméra vers un point précis : assez longue pour comprendre où l'on va. */
export const FLIGHT = 420;

/** Les coups de molette s'accumulent sur la destination. Le glisser et le pincement reprennent la main immédiatement. */
export function useMapView() {
  const [view,render] = useState<View>({x:0,y:0,s:1});
  const current = useRef(view);
  const target = useRef(view);
  const frame = useRef(0);
  const stop = useCallback(() => {
    cancelAnimationFrame(frame.current);
    target.current = current.current;
  },[]);
  useEffect(() => stop, [stop]);
  const setView = useCallback((value: View | ((v:View) => View), ease: boolean | number = false) => {
    const start = current.current;
    const goal = typeof value === "function" ? value(ease ? target.current : start) : value;
    cancelAnimationFrame(frame.current);
    target.current = goal;
    if (!ease || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      current.current = goal;
      render(goal);
      return;
    }
    const at = performance.now();
    const duration = ease === true ? 180 : ease;
    const update = (now:number) => {
      const p = Math.min(1,Math.max(0,now-at)/duration);
      const t = duration < FLIGHT ? 1 - (1 - p) ** 3 : p < .5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2;
      current.current = t === 1 ? goal : {
        x:start.x+(goal.x-start.x)*t,
        y:start.y+(goal.y-start.y)*t,
        s:start.s+(goal.s-start.s)*t,
      };
      render(current.current);
      if (t < 1) frame.current = requestAnimationFrame(update);
    };
    frame.current = requestAnimationFrame(update);
  },[]);
  return { view, setView, stop, target };
}
