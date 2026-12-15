import { useEffect, useRef } from "react";

export type DropTarget = { id: string; after: boolean };

/** La poignée seule capture le geste. Le reste de la page garde son défilement tactile. */
export function MoveHandle({ label, targets, onMove, disabled }: {
  label: string;
  targets(button: HTMLElement): { id: string; el: HTMLElement }[];
  onMove(target: DropTarget): void;
  disabled?: boolean;
}) {
  const end = useRef<((apply: boolean) => void) | null>(null);
  useEffect(() => () => end.current?.(false), []);
  return <button className="move-handle" type="button" aria-label={`Déplacer ${label}`}
    title="Glisser ou utiliser les flèches ↑ et ↓" aria-keyshortcuts="ArrowUp ArrowDown" disabled={disabled}
    onKeyDown={e => {
      if (e.key === "Escape") end.current?.(false);
      if (!["ArrowDown","ArrowUp"].includes(e.key)) return;
      e.preventDefault();
      const items = targets(e.currentTarget);
      const i = items.findIndex(t => t.el.contains(e.currentTarget) || t.el === e.currentTarget);
      const after = e.key === "ArrowDown";
      const other = items[i + (after ? 1 : -1)];
      if (i !== -1 && other) onMove({id:other.id,after});
    }}
    onPointerDown={e => {
      if (!e.isPrimary || e.button !== 0 || end.current) return;
      const button = e.currentTarget;
      const items = targets(button);
      const source = items.find(t => t.el.contains(button));
      if (!source) return;
      button.setPointerCapture(e.pointerId);
      const scroll = button.closest(".shell-main");
      let y = e.clientY;
      let x = e.clientX;
      let frame = 0;
      let hit: typeof source | undefined;
      let after = false;
      const clear = () => {
        if (hit) delete hit.el.dataset.drop;
        hit = undefined;
      };
      const update = () => {
        const area = button.closest("[data-move-area]")?.getBoundingClientRect();
        const bounds = scroll?.getBoundingClientRect();
        if (scroll && bounds && area && x > area.left - 32 && x < area.right + 32) {
          if (y < bounds.top + 52) scroll.scrollTop -= 9;
          else if (y > bounds.bottom - 52) scroll.scrollTop += 9;
        }
        let next: typeof hit;
        let distance = 24;
        for (const item of items) {
          const rect = item.el.getBoundingClientRect();
          if (x < (area?.left ?? rect.left) - 32 || x > (area?.right ?? rect.right) + 32) continue;
          const d = Math.max(0,rect.top - y, y - rect.bottom);
          if (d >= distance) continue;
          distance = d;
          next = item;
          after = y >= (rect.top + rect.bottom) / 2;
        }
        if (next !== hit) clear();
        hit = next;
        if (hit && hit !== source) hit.el.dataset.drop = after ? "after" : "before";
      };
      const tick = () => { update(); frame = requestAnimationFrame(tick); };
      source.el.dataset.moving = "";
      const track = (event: PointerEvent) => { x = event.clientX; y = event.clientY; };
      const escape = (event: KeyboardEvent) => { if (event.key === "Escape") end.current?.(false); };
      button.addEventListener("pointermove",track);
      window.addEventListener("keydown",escape);
      end.current = apply => {
        cancelAnimationFrame(frame);
        if (apply) update();
        button.removeEventListener("pointermove",track);
        window.removeEventListener("keydown",escape);
        delete source.el.dataset.moving;
        end.current = null;
        if (apply && hit && hit !== source && hit.el.isConnected) onMove({ id:hit.id, after });
        clear();
      };
      tick();
    }}
    onPointerUp={() => end.current?.(true)} onPointerCancel={() => end.current?.(false)} onLostPointerCapture={() => end.current?.(false)}>
    <svg viewBox="0 0 16 24" width="16" height="24" fill="currentColor" aria-hidden="true">
      {[6,12,18].map(y => <g key={y}><circle cx="5" cy={y} r="1.6"/><circle cx="11" cy={y} r="1.6"/></g>)}
    </svg>
  </button>;
}
