/** M20 p. 393. Des réussites annulées donnent un simple échec, même avec plusieurs 1. */
export function resolveRoll(dice: readonly number[], difficulty: number, specialty: boolean) {
  const ones = dice.filter(n => n === 1).length;
  const raw = dice.reduce((sum, n) => sum + Number(n >= difficulty) + Number(specialty && n === 10), 0);
  return { successes: Math.max(0, raw - ones), critical: raw === 0 && ones > 0, ones, raw };
}
