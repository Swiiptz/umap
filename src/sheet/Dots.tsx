/**
 * Rangée de points d'un trait. Seuls deux points agissent : le suivant (monter) et le dernier rempli (baisser).
 * En création, n'importe quel point fixe directement la valeur.
 */
export function Dots({
  label,
  value,
  max,
  base = 0,
  free,
  canRaise,
  canLower,
  blockedReason,
  rankCost,
  onRaise,
  onLower,
  onSet,
}: {
  label: string;
  value: number;
  max: number;
  base?: number;
  /** Mode création : clic = valeur fixée. */
  free?: boolean;
  canRaise: boolean;
  canLower: boolean;
  blockedReason?: string | null;
  rankCost?(value: number): number;
  onRaise(): void;
  onLower(): void;
  onSet(v: number): void;
}) {
  return (
    <span className="dots" role="group" aria-label={`${label} : ${value} sur ${max}`}>
      {Array.from({ length: max }, (_, i) => {
        const n = i + 1;
        const filled = n <= value;
        const isNext = n === value + 1;
        const isLast = n === value && n > base;
        const action = free ? (n === value && n > base && canLower ? "lower" : n !== value ? "set" : null) : isNext && canRaise ? "raise" : isLast && canLower ? "lower" : null;
        const title = !action && isNext && blockedReason ? blockedReason : action === "raise" ? `Monter ${label} à ${n}` : action === "lower" ? `Baisser ${label} à ${n - 1}` : action === "set" ? `${label} : ${n}` : undefined;
        if (!action) return <span key={n} className={`dot${filled ? " is-on" : ""}`} title={title} aria-hidden="true" />;
        const cost = rankCost?.(action === "lower" ? n - 1 : n);
        const hint = cost ? `${title} · ${cost > 0 ? "" : "+"}${Math.abs(cost)} XP` : title;
        return (
          <button
            key={n}
            type="button"
            className={`dot${filled ? " is-on" : ""} is-${action}`}
            aria-label={hint}
            title={hint}
            onClick={() => (action === "raise" ? onRaise() : action === "lower" ? onLower() : onSet(Math.max(base, n)))}
          />
        );
      })}
    </span>
  );
}
