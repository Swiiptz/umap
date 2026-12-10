import { NavLink, Outlet } from "react-router-dom";
import { useSession, type Role } from "../auth/SessionProvider";
import { useBackend } from "../data/BackendProvider";
import "./shell.css";

interface NavItem {
  to: string;
  label: string;
  /** Glyphe provisoire : les runes dessinées arrivent à l'étape 2. */
  glyph: string;
  roles: Role[];
}

const NAV: NavItem[] = [
  { to: "/", label: "Atlas", glyph: "✶", roles: ["mj", "joueur"] },
  { to: "/lieux", label: "Lieux", glyph: "⌖", roles: ["mj", "joueur"] },
  { to: "/personnages", label: "Personnages", glyph: "☉", roles: ["mj", "joueur"] },
  { to: "/chronique", label: "Chronique", glyph: "☾", roles: ["mj", "joueur"] },
  { to: "/mj", label: "MJ", glyph: "♄", roles: ["mj"] },
];

/** Navigation commune : rail latéral sur grand écran, barre basse sur téléphone. */
export function AppShell() {
  const { user, role, signOut } = useSession();
  const backend = useBackend();
  const items = NAV.filter((item) => item.roles.includes(role));

  return (
    <div className="shell">
      <nav className="shell-nav" aria-label="Navigation principale">
        <span className="shell-brand" aria-hidden="true">
          ✦
        </span>
        <ul className="shell-links">
          {items.map((item) => (
            <li key={item.to}>
              <NavLink to={item.to} end={item.to === "/"} className="shell-link">
                <span className="shell-glyph" aria-hidden="true">
                  {item.glyph}
                </span>
                <span className="shell-label">{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
        <div className="shell-account">
          {backend.kind === "mock" && <span className="shell-demo">démo</span>}
          <span className="shell-user" title={user.email}>
            {role === "mj" ? "MJ" : user.email.split("@")[0]}
          </span>
          <button type="button" className="shell-signout" onClick={() => void signOut()}>
            Se déconnecter
          </button>
        </div>
      </nav>
      <main className="shell-main">
        <Outlet />
      </main>
    </div>
  );
}
