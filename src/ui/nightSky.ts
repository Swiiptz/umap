/** Trois profondeurs d'étoiles. Le ciel de l'Atlas 3D prend le relais quand il est ouvert. */
export function nightSky() {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  canvas.className = "night-sky";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const stars = Array.from({ length: 950 }, (_, i) => ({
    x: Math.random(), y: Math.random(), phase: Math.random() * Math.PI * 2,
    z: i % 23 === 0 ? 1 : .15 + Math.random() * .52,
    color: ["#ffe0a6", "#a9cdfb", "#fff4db"][i % 3],
  }));
  let w = 0, h = 0, last = 0, frame = 0, x = 0, y = 0, tx = 0, ty = 0;
  function paint(now: number) {
    if (!reduce.matches) frame = requestAnimationFrame(paint);
    if (now && now - last < 40) return;
    last = now;
    if (now && !canvas.clientWidth) {
      // caché derrière l'Atlas 3D : ne vérifier que deux fois par seconde
      last = now + 500;
      return;
    }
    x += (tx - x) * .06;
    y += (ty - y) * .06;
    const time = reduce.matches ? 0 : now * .001;
    ctx.clearRect(0, 0, w, h);
    const count = Math.min(stars.length, Math.ceil(w * h / 1320));
    for (let i = 0; i < count; i++) {
      const star = stars[i], z = star.z;
      const dx = (star.x * (w+80) + time * z * 1.8) % (w+80) + x * z - 40;
      const dy = (star.y * (h+80) + time * z * .7) % (h+80) + y * z - 40;
      ctx.fillStyle = star.color;
      ctx.globalAlpha = .26 + z * (.42 + .24 * Math.sin(star.phase + time));
      ctx.beginPath();
      ctx.arc(dx, dy, .28 + z, 0, Math.PI * 2);
      ctx.fill();
      if (z === 1) {
        ctx.globalAlpha *= .54;
        ctx.fillRect(dx - .4, dy - 4, .8, 8);
        ctx.fillRect(dx - 3, dy - .4, 6, .8);
      }
    }
  }
  function resize() {
    cancelAnimationFrame(frame);
    const dpr = Math.min(2, devicePixelRatio);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (reduce.matches) x = y = tx = ty = 0;
    paint(0);
  }
  const pointer = (e: PointerEvent) => {
    if (reduce.matches || e.pointerType !== "mouse") return;
    tx = (e.clientX / w - .5) * -36;
    ty = (e.clientY / h - .5) * -28;
  };
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", pointer);
  reduce.addEventListener("change", resize);
  resize();
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", resize);
    window.removeEventListener("pointermove", pointer);
    reduce.removeEventListener("change", resize);
    canvas.remove();
  };
}
