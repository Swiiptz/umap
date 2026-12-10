import type { ReactNode } from "react";
import "./pages.css";

/** Cadre commun des pages de contenu : titre, description, contenu centré et limité en largeur. */
export function PageFrame({ title, intro, children }: { title: string; intro?: string; children?: ReactNode }) {
  return (
    <div className="page">
      <header className="page-head">
        <h1 className="page-title">{title}</h1>
        {intro && <p className="page-intro">{intro}</p>}
      </header>
      {children}
    </div>
  );
}

/** Encart signalant une section encore en construction pendant la refonte. */
export function ComingNext({ step, children }: { step: string; children: ReactNode }) {
  return (
    <section className="coming">
      <p className="coming-step">{step}</p>
      <div className="coming-body">{children}</div>
    </section>
  );
}
