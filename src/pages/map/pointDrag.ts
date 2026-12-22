type Position = { x: number; y: number };

/** Décalage depuis la prise, en coordonnées normalisées de la carte. */
export function dragPosition(origin: Position, start: Position, pointer: Position) {
  const clamp = (n: number) => Math.min(1, Math.max(0, n));
  return {
    x: clamp(origin.x + (pointer.x - start.x)),
    y: clamp(origin.y + (pointer.y - start.y)),
  };
}
