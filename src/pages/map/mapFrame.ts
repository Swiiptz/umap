type Size = { w: number; h: number };
type Camera = { x: number; y: number; s: number };

export function fitMap(box: Size, image: Size, mobile: boolean): Camera {
  const inset = mobile ? { left: 8, right: 8, top: 60, bottom: 64 }
    : { left: 66, right: 12, top: 60, bottom: 16 };
  const w = Math.max(1, box.w - inset.left - inset.right);
  const h = Math.max(1, box.h - inset.top - inset.bottom);
  const s = Math.min(w / image.w, h / image.h);
  return { s, x: inset.left + (w - image.w * s) / 2, y: inset.top + (h - image.h * s) / 2 };
}

/** Première ouverture sur téléphone : remplir la hauteur plutôt qu'une vignette entre deux vides. */
export function openingFrame(box: Size, image: Size): Camera {
  const whole = fitMap(box, image, true);
  const s = Math.max(whole.s, Math.min(whole.s * 2.6, box.h / image.h));
  return { s, x: (box.w - image.w * s) / 2, y: (box.h - image.h * s) / 2 };
}

// Conserver le point géographique au centre et le zoom relatif à la vue d'ensemble.
export function resizeMap(view: Camera, before: Size, after: Size, oldFit: number, newFit: number): Camera {
  const ratio = newFit / oldFit;
  return {
    x: after.w / 2 - (before.w / 2 - view.x) * ratio,
    y: after.h / 2 - (before.h / 2 - view.y) * ratio,
    s: view.s * ratio,
  };
}

// Ne recadrer que si le tiroir ou les commandes cacheraient le repère.
export function revealSelection(view: Camera, box: Size, point: {x:number; y:number}): Camera {
  const x = view.x + point.x * view.s;
  const y = view.y + point.y * view.s;
  if (x >= 28 && x <= box.w - 28 && y >= 94 && y <= box.h - 84) return view;
  return { ...view, x: box.w / 2 - point.x * view.s, y: box.h / 2 - point.y * view.s };
}
