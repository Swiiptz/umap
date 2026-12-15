import type { ReactNode } from "react";
import { Sigil } from "../ui/Celestial";
import { type SphereId } from "../ui/runes";
import "./pages.css";

/**
 * La rune, le titre et le contenu suivent le même axe sur les pages de lecture.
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
        <Sigil rune={sphere} />
        <h1 className="page-title">{title}</h1>
        {intro && <p className="page-intro">{intro}</p>}
      </header>
      <div className="page-body">{children}</div>
    </div>
  );
}
