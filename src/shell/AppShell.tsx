import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useSession, type Role } from "../auth/SessionProvider";
import { useBackend } from "../data/BackendProvider";
import { TableSpotlight } from "./TableSpotlight";
import { AtlasSeal, Rune, RUNES, type RuneName, type SphereId } from "../ui/runes";
import "./shell.css";

interface NavItem {
  to: string;
  label: string;
  /** Chaque section appartient à une Sphère : sa rune et sa couleur. */
  sphere: SphereId;
  roles: Role[];
}

export const NAV: NavItem[] = [
  { to: "/", label: "Atlas", sphere: "correspondance", roles: ["mj", "joueur"] },
  { to: "/lieux", label: "Lieux", sphere: "matiere", roles: ["mj", "joueur"] },
  { to: "/personnages", label: "Personnages", sphere: "psyche", roles: ["mj", "joueur"] },
  { to: "/chronique", label: "Chronique", sphere: "temps", roles: ["mj", "joueur"] },
  { to: "/regles", label: "Règles", sphere: "esprit", roles: ["mj", "joueur"] },
  { to: "/mj", label: "MJ", sphere: "prime", roles: ["mj"] },
];

function currentSphere(pathname: string): SphereId {
  const match = NAV.filter((n) => n.to !== "/").find((n) => pathname.startsWith(n.to));
  return match?.sphere ?? "correspondance";
}

/** Frise de runes sous le bandeau : le bord gravé de la planche. */
function Frieze() {
  const names = Object.keys(RUNES) as RuneName[];
  return (
    <div className="shell-frieze" aria-hidden="true">
      {Array.from({ length: 64 }, (_, i) => (
        <Rune key={i} name={names[i % names.length]} size={12} />
      ))}
    </div>
  );
}

/**
 * Bandeau gravé en haut : le titre de l'Atlas, les sections en petites capitales, le compte.
 * Sur téléphone, les sections passent dans une barre en bas.
 */
export function AppShell() {
  const { user, role, signOut } = useSession();
  const backend = useBackend();
  const { pathname } = useLocation();
  const items = NAV.filter((item) => item.roles.includes(role));
  const onAtlas = pathname === "/";
  const onMap = /^\/lieux\/[^/]+/.test(pathname);

  return (
    <div className={`shell${onAtlas ? " shell-atlas" : ""}${onMap ? " shell-map" : ""}`} data-sphere={currentSphere(pathname)}>
      <header className="shell-head">
        <NavLink to="/" className="shell-brand" aria-label="Atlas de l'Umbra, accueil">
          <AtlasSeal size={34} />
          <span className="shell-brand-name">Atlas de l'Umbra</span>
        </NavLink>
        <nav className="shell-nav" aria-label="Navigation principale">
          <ul className="shell-links">
            {items.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} end={item.to === "/"} className="shell-link" data-sphere={item.sphere}>
                  <Rune name={item.sphere} size={18} className="shell-rune" />
                  <span className="shell-label">{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="shell-account">
          {backend.kind === "mock" && <span className="shell-demo">Démo</span>}
          <span className="shell-user" title={user.email}>
            {role === "mj" ? "MJ" : user.email.split("@")[0]}
          </span>
          <button type="button" className="shell-signout" onClick={() => void signOut()}>
            Se déconnecter
          </button>
        </div>
      </header>
      <Frieze />
      <TableSpotlight />
      <main className="shell-main">
        <Outlet />
      </main>
    </div>
  );
}
