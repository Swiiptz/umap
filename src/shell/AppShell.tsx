import { useEffect, useRef, useState, useLayoutEffect } from "react";
import { MapGlyph } from "../ui/PinGlyph";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useSession, type Role } from "../auth/SessionProvider";
import { useBackend } from "../data/BackendProvider";
import { TableSpotlight } from "./TableSpotlight";
import { AtlasSeal, Rune, type SphereId } from "../ui/runes";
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

/**
 * Bandeau gravé en haut : le titre de l'Atlas, les sections en petites capitales, le compte.
 * Sur téléphone, les sections passent dans une barre en bas.
 */
export function AppShell() {
  const { user, role, signOut } = useSession();
  const backend = useBackend();
  const { pathname } = useLocation();
  const items = NAV.filter((item) => item.roles.includes(role));
  const [table, setTable] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const main = useRef<HTMLElement>(null);
  const section = items.find(item => item.sphere === currentSphere(pathname));
  const toggleTable = () => {
    if (table) {
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    } else if (document.fullscreenEnabled) {
      void document.documentElement.requestFullscreen().catch(() => {});
    }
    setTable(!table);
  };
  useEffect(() => {
    const exit = () => { if (!document.fullscreenElement) setTable(false); };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) exit();
    };
    document.addEventListener("fullscreenchange", exit);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("fullscreenchange", exit);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  useLayoutEffect(() => {
    main.current?.scrollTo(0, 0);
    document.title = (section?.label ?? "Atlas") + " · Atlas de l’Umbra";
    return () => { document.title = "Atlas de l’Umbra"; };
  }, [pathname, section]);
  const onAtlas = pathname === "/";
  const [idle,setIdle]=useState(false);
  useEffect(()=>{
    if(!table)return;
    let timer:number;
    const wake=()=>{
      setIdle(false);
      clearTimeout(timer);
      timer=window.setTimeout(()=>setIdle(true),4500);
    };
    wake();
    const events=["pointermove","pointerdown","focusin","keydown","wheel"];
    events.forEach(event=>window.addEventListener(event,wake));
    return ()=>{
      clearTimeout(timer);
      events.forEach(event=>window.removeEventListener(event,wake));
    };
  },[table]);
  const onMap = /^\/lieux\/[^/]+/.test(pathname);

  return (
    <div className={`shell${table ? " is-table" : ""}${table && idle ? " is-idle" : ""}${onAtlas ? " shell-atlas" : ""}${onMap ? " shell-map" : ""}`} data-sphere={currentSphere(pathname)}>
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
                  <span className="shell-label">{item.to === "/personnages" && role === "joueur" ? "Ma fiche" : item.label}</span>
                  <span className="shell-short">{item.to === "/personnages" ? (role === "joueur" ? "Fiche" : "Fiches") : item.label}</span>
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
          <button type="button" className="shell-action" title="Mode table · Plein écran" aria-label="Mode table · Plein écran" onClick={toggleTable}>
            <MapGlyph name="projeter" size={20} />
          </button>
          <button type="button" className="shell-action" aria-label="Se déconnecter" title="Se déconnecter" onClick={() => setLeaving(true)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M10 4H4v16h6M10 12h11m-5-5 5 5-5 5"/></svg>
          </button>
        </div>
      </header>
      <div className="shell-frieze" aria-hidden="true" />
      {table && <button className="shell-exit-table" type="button" onClick={toggleTable} aria-label="Quitter le mode table" title="Quitter le mode table"><MapGlyph name="fermer" /></button>}
      {role === "joueur" && <TableSpotlight key={user.uid} />}
      {leaving && <SignOutDialog onClose={() => setLeaving(false)} onConfirm={() => void signOut()} />}
      <main ref={main} className="shell-main">
        <Outlet />
      </main>
    </div>
  );
}

function SignOutDialog({ onClose, onConfirm }: { onClose(): void; onConfirm(): void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return <dialog ref={dialog} className="shell-leave" aria-labelledby="leave-title" onClose={onClose}>
    <h2 id="leave-title">Se déconnecter ?</h2>
    <p>Il faudra ton mot de passe pour revenir.</p>
    <div>
      <button type="button" className="btn" autoFocus onClick={() => dialog.current?.close()}>Rester</button>
      <button type="button" className="btn btn-primary" onClick={onConfirm}>Se déconnecter</button>
    </div>
  </dialog>;
}
