type Point = { key: string; data: { x: number; y: number; name: string } };

/** Mesure l'écart à l'écran pour que les choix se séparent naturellement au zoom. */
export function nearbyPoints<T extends Point>(points: T[], target: Point, width: number, height: number, radius: number) {
  return points
    .filter(point => point.key !== target.key)
    .map(point => ({ point, distance: Math.hypot(
      (point.data.x - target.data.x) * width, (point.data.y - target.data.y) * height,
    ) }))
    .filter(hit => hit.distance <= radius)
    .sort((a, b) => a.distance - b.distance || a.point.data.name.localeCompare(b.point.data.name, "fr"))
    .map(hit => hit.point);
}
