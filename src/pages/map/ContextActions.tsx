import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { MapGlyph, type UiGlyph } from "../../ui/PinGlyph";

type Target = { x: number; y: number; key?: string };
export type MapAction = { label: string; icon: UiGlyph; run: () => void; danger?: boolean };

export function useMapMenu(enabled: boolean) {
  const [target, setTarget] = useState<Target | null>(null);
  const timer = useRef(0);
  const start = useRef({ x: 0, y: 0 });
  const clear = () => window.clearTimeout(timer.current);
  useEffect(() => clear, []);
  useEffect(() => { if (!enabled) { clear(); setTarget(null); } }, [enabled]);
  function locate(e: MouseEvent<HTMLElement>) {
    const node = (e.target as Element).closest<HTMLElement>(".pm-item");
    if (node && !node.dataset.mapKey) return null;
    const rect = (node ?? e.currentTarget).getBoundingClientRect();
    const keyboard = !e.clientX && !e.clientY;
    return { x: keyboard ? rect.left + rect.width / 2 : e.clientX,
      y: keyboard ? rect.top + rect.height / 2 : e.clientY, key: node?.dataset.mapKey };
  }
  const events = {
    onContextMenu: (e: MouseEvent<HTMLElement>) => {
      e.preventDefault();
      clear();
      if (enabled) setTarget(locate(e));
    },
    onPointerDownCapture: (e: PointerEvent<HTMLElement>) => {
      clear();
      if (!enabled || e.pointerType !== "touch" || !e.isPrimary) return;
      const location = locate(e);
      if (!location) return;
      start.current = location;
      timer.current = window.setTimeout(() => setTarget(location), 520);
    },
    onPointerMoveCapture: (e: PointerEvent<HTMLElement>) => {
      if (Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 5) clear();
    },
    onPointerUpCapture: clear,
    onPointerCancelCapture: clear,
  };
  return { target, events, close: () => setTarget(null) };
}

export function ContextActions({ target, title, actions, close }: {
  target: Target; title: string; actions: MapAction[]; close: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    const place = () => {
    const host = el.parentElement!.getBoundingClientRect();
    el.style.left = Math.max(6, Math.min(target.x - host.left, host.width - el.offsetWidth - 6)) + "px";
    el.style.top = Math.max(6, Math.min(target.y - host.top, host.height - el.offsetHeight - 6)) + "px";
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(el.parentElement!);
    observer.observe(el);
    el.querySelector("button")?.focus({ preventScroll: true });
    return () => observer.disconnect();
  }, [target]);
  useEffect(() => {
    const outside = (e: Event) => { if (!ref.current?.contains(e.target as Node)) close(); };
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("focusin", outside);
    document.addEventListener("wheel", outside, true);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("wheel", outside, true);
    };
  }, [close]);
  return <div ref={ref} className="pm-context" role="menu" aria-label={title} onContextMenu={e => e.preventDefault()}
    onKeyDown={e => {
      e.stopPropagation();
      if (e.key === "Escape") { close(); return; }
      const buttons = Array.from(e.currentTarget.querySelectorAll("button"));
      if (["ArrowDown","ArrowUp","Home","End"].includes(e.key)) {
        e.preventDefault();
        const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
        buttons[e.key === "Home" ? 0 : e.key === "End" ? buttons.length - 1 :
          (i + (e.key === "ArrowUp" ? -1 : 1) + buttons.length) % buttons.length]?.focus();
      }
    }}>
    <strong>{title}</strong>
    {actions.map(a => <button key={a.label} type="button" role="menuitem" className={a.danger ? "is-danger" : ""}
      onClick={() => { close(); a.run(); }}><MapGlyph name={a.icon} size={17}/>{a.label}</button>)}
  </div>;
}
