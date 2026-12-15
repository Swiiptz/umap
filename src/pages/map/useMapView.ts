import { useCallback, useEffect, useRef, useState } from "react";

type View = { x:number; y:number; s:number };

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
  const setView = useCallback((value: View | ((v:View) => View), ease = false) => {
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
    const update = (now:number) => {
      const t = 1 - (1 - Math.min(1,Math.max(0,now-at)/180)) ** 3;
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
  return { view,setView,stop };
}
