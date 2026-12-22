/** Cartes éclairées et inclinées par la souris. */
const LIT = ".character-card, .place-card, .chq-person, .chq-banner, .chq-piece, .panel, .cs-section";
/** Inclinaison maximale d'une carte, en degrés : assez pour le relief, pas assez pour gêner la lecture. */
const TILT = 3;

export function atmosphere() {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let last: PointerEvent | null = null, frame = 0;
  const light = () => {
    frame = 0;
    const target = last?.target;
    if (!(target instanceof Element)) return;
    const el = target.closest<HTMLElement>(LIT) ?? document.querySelector<HTMLElement>(".login .frontispiece");
    if (!el) return;
    const box = el.getBoundingClientRect(), x = last!.clientX - box.left, y = last!.clientY - box.top;
    el.style.setProperty("--mx", `${x}px`);
    el.style.setProperty("--my", `${y}px`);
    if (calm.matches) return;
    const lean = (v: number) => Math.max(-1, Math.min(1, v * 2 - 1)) * TILT;
    el.style.setProperty("--rx", `${-lean(y / box.height)}deg`);
    el.style.setProperty("--ry", `${lean(x / box.width)}deg`);
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || location.hash === "#/") return;
    last = e;
    frame ||= requestAnimationFrame(light);
  };
  window.addEventListener("pointermove", move, { passive: true });
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("pointermove", move);
  };
}
