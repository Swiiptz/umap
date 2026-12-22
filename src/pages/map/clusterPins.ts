type Pin = { key: string; data: { x: number; y: number } };

/** Un groupe reste borné autour du premier point, sans chaîne de proche en proche. */
export function clusterPins<T extends Pin>(pins: T[], width: number, height: number, radius = 36, least = 3) {
  const cells = new Map<string, T[][]>();
  const groups: T[][] = [];
  for (const pin of pins) {
    const x = Math.floor(pin.data.x * width / radius);
    const y = Math.floor(pin.data.y * height / radius);
    let match: T[] | undefined;
    for (let i = x - 1; i <= x + 1 && !match; i++) {
      for (let j = y - 1; j <= y + 1 && !match; j++) {
        match = cells.get(i + ":" + j)?.find(([first]) =>
          Math.hypot((pin.data.x - first.data.x) * width, (pin.data.y - first.data.y) * height) <= radius);
      }
    }
    if (match) match.push(pin);
    else {
      const group = [pin];
      const key = x + ":" + y;
      cells.set(key, [...(cells.get(key) ?? []), group]);
      groups.push(group);
    }
  }
  const clusters = groups.filter(group => group.length >= least).map(members => ({
    members,
    x: members.reduce((sum, pin) => sum + pin.data.x, 0) / members.length,
    y: members.reduce((sum, pin) => sum + pin.data.y, 0) / members.length,
  }));
  return { clusters, singles: groups.filter(group => group.length < least).flat() };
}
