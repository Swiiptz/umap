import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSession } from "../auth/SessionProvider";
import type { DocSnapshot } from "../data/backend";
import { useBackend, useDoc } from "../data/BackendProvider";
import { ComingNext, PageFrame } from "./PageFrame";

function useCollection<T>(path: string): DocSnapshot<T>[] | undefined {
  const backend = useBackend();
  const [docs, setDocs] = useState<DocSnapshot<T>[] | undefined>(undefined);
  useEffect(() => backend.subscribeCollection<T>(path, setDocs), [backend, path]);
  return docs;
}

export function LieuxPage() {
  const description = useDoc<{ text?: string }>("realms/edinburgh/info/description");
  return (
    <PageFrame title="Lieux" intro="Les villes et les lieux découverts, avec leurs cartes, leurs points d'intérêt et vos notes.">
      <ul className="list">
        <li>
          <span>
            <strong>Édimbourg</strong>
            <br />
            <span className="list-meta">{description?.text ?? "Chargement de la description…"}</span>
          </span>
          <span className="list-meta">Saison 1</span>
        </li>
      </ul>
      <ComingNext step="Étape 4 · Cartes">
        <p>La carte interactive (points, surligneur, notes, contenu MJ caché) arrive à l'étape 4.</p>
      </ComingNext>
    </PageFrame>
  );
}

interface CharacterSummary {
  identity?: { name?: string; concept?: string; faction?: string };
  creationMode?: boolean;
}

export function PersonnagesPage() {
  const { role } = useSession();
  return role === "mj" ? <AllCharacters /> : <OwnCharacter />;
}

/** Le MJ lit toute la collection ; un joueur ne lit que sa propre fiche, comme l'ancien site. */
function AllCharacters() {
  const characters = useCollection<CharacterSummary>("characters");
  return <CharacterList role="mj" visible={characters} />;
}

function OwnCharacter() {
  const { user } = useSession();
  const own = useDoc<CharacterSummary>(`characters/${user.uid}`);
  const visible = own === undefined ? undefined : own ? [{ id: user.uid, data: own }] : [];
  return <CharacterList role="joueur" visible={visible} />;
}

function CharacterList({ role, visible }: { role: "mj" | "joueur"; visible: DocSnapshot<CharacterSummary>[] | undefined }) {

  return (
    <PageFrame
      title="Personnages"
      intro={role === "mj" ? "Toutes les fiches des joueurs." : "Ta fiche de personnage. Chaque fiche n'est visible que par son joueur et le MJ."}
    >
      {visible === undefined ? (
        <p className="empty">Chargement des fiches…</p>
      ) : visible.length === 0 ? (
        <p className="empty">Aucune fiche pour l'instant.</p>
      ) : (
        <ul className="list">
          {visible.map((c) => (
            <li key={c.id}>
              <span>
                <strong>{c.data.identity?.name || "Sans nom"}</strong>
                <br />
                <span className="list-meta">
                  {[c.data.identity?.concept, c.data.identity?.faction].filter(Boolean).join(" · ")}
                </span>
              </span>
              <span className="list-meta">{c.data.creationMode ? "En création" : "En campagne"}</span>
            </li>
          ))}
        </ul>
      )}
      <ComingNext step="Étape 5 · Fiches">
        <p>
          La nouvelle fiche M20 (assistant de création, jauge d'XP, roue des Sphères, wiki des règles) suit la spécification de{" "}
          <code>docs/regles-fiche-m20.md</code>.
        </p>
      </ComingNext>
    </PageFrame>
  );
}

interface JournalEntry {
  title?: string;
  date?: string;
}

export function ChroniquePage() {
  const entries = useCollection<JournalEntry>("journal");
  return (
    <PageFrame title="Chronique" intro="Le carnet de campagne, la chronologie, le codex et les documents, saison par saison.">
      <h2>Saison 1 · Édimbourg</h2>
      {entries === undefined ? (
        <p className="empty">Chargement du carnet…</p>
      ) : entries.length === 0 ? (
        <p className="empty">Aucune séance racontée pour l'instant.</p>
      ) : (
        <ul className="list">
          {entries.map((e) => (
            <li key={e.id}>
              <span>{e.data.title || "Séance sans titre"}</span>
              <span className="list-meta">{e.data.date}</span>
            </li>
          ))}
        </ul>
      )}
      <ComingNext step="Étapes 6 et 7">
        <p>Carnet et chronologie par saison, puis codex, documents, PNJ, factions et inventaire.</p>
      </ComingNext>
    </PageFrame>
  );
}

export function MjPage() {
  const backend = useBackend();
  const canReset = backend.kind === "mock" && "resetDemo" in backend;
  return (
    <PageFrame title="Tableau de bord MJ" intro="État des PJ, déblocages, XP et préparation de séance.">
      <ComingNext step="Étape 8 · Tableau de bord MJ">
        <p>Le tableau de bord et le mode table arrivent à l'étape 8.</p>
      </ComingNext>
      {canReset && (
        <section className="panel">
          <h2>Données de démo</h2>
          <p className="list-meta">Remet la base locale de démonstration dans son état initial. N'affecte jamais la vraie campagne.</p>
          <button type="button" className="btn" onClick={() => (backend as typeof backend & { resetDemo(): void }).resetDemo()}>
            Réinitialiser la démo
          </button>
        </section>
      )}
    </PageFrame>
  );
}

export function NotFoundPage() {
  return (
    <PageFrame title="Ce chemin se perd dans l'Umbra" intro="Cette page n'existe pas, ou plus.">
      <Link to="/" className="btn">
        Revenir à l'Atlas
      </Link>
    </PageFrame>
  );
}
