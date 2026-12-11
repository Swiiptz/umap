/** Flèche tracée, au trait des runes, pour les liens de navigation du wiki. */
export function WikiArrow({ back = false }: { back?: boolean }) {
  return (
    <svg className="wiki-arrow" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" style={back ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
