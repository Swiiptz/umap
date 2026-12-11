import type { ReactNode } from "react";
import { Rune, type SphereId } from "../ui/runes";
import "./pages.css";

/**
 * Cadre commun des pages de contenu : titre gravé à l'ivoire, intro en italique,
 * puis un double filet doré qui porte la rune de la section. Le contenu suit, centré.
 */
export function PageFrame({
  title,
  intro,
  sphere,
  children,
  className,
}: {
  title: string;
  intro?: string;
  sphere: SphereId;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={className ? `page ${className}` : "page"} data-sphere={sphere}>
      <header className="page-head">
        <h1 className="page-title">{title}</h1>
        {intro && <p className="page-intro">{intro}</p>}
        <div className="rule page-rule" aria-hidden="true">
          <Rune name={sphere} size={26} className="page-rune" />
        </div>
      </header>
      <div className="page-body">{children}</div>
    </div>
  );
}

/** Encart signalant une section encore en construction pendant la refonte. */
export function ComingNext({ step, children }: { step: string; children: ReactNode }) {
  return (
    <section className="coming">
      <Rune name="sceau" size={22} className="coming-rune" />
      <div className="coming-body">
        <strong className="coming-step">{step}.</strong> {children}
      </div>
    </section>
  );
}
