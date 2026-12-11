import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { CharacterSheet } from "../sheet/CharacterSheet";
import { useSession } from "../auth/SessionProvider";
import type { DocSnapshot } from "../data/backend";
import { useBackend, useDoc } from "../data/BackendProvider";
import { ComingNext, PageFrame } from "./PageFrame";
import { PIN_COLORS, mapImage, paths, pinIcon, type Favorites, type Pin, type PlaceMap } from "../data/places";
import { useMaps } from "../data/usePlaces";
import { PinGlyph } from "../ui/PinGlyph";

function useCollection<T>(path: string): DocSnapshot<T>[] | undefined {
  const backend = useBackend();
  const [docs, setDocs] = useState<DocSnapshot<T>[] | undefined>(undefined);
  useEffect(() => backend.subscribeCollection<T>(path, setDocs), [backend, path]);
  return docs;
}

export function LieuxPage() {
  const { user, role } = useSession();
  const favorites = useDoc<Favorites>(paths.favorites(user.uid));
  const { maps: allMaps } = useMaps();
  if (favorites === undefined) return <PageFrame sphere="matiere" title="Lieux" />;
  const maps = allMaps.filter((m) => favorites?.maps?.includes(m.key) || favorites?.pins?.some((p) => p.startsWith(m.key + "/")));
  return (
    <PageFrame sphere="matiere" title="Lieux">
      {maps.length === 0 ? (
        <div className="list places-empty">
          <p>Aucun lieu favori.</p>
          <Link to="/" className="btn">
            Ouvrir l'Atlas
          </Link>
        </div>
      ) : (
        <ul className="list places-list">
          {maps.map((m) => (
            <FavoritePlace key={m.key} map={m} pinIds={(favorites?.pins ?? []).filter((p) => p.startsWith(m.key + "/")).map((p) => p.slice(m.key.length + 1))} isMj={role === "mj"} />
          ))}
        </ul>
      )}
    </PageFrame>
  );
}

function FavoritePlace({ map, pinIds, isMj }: { map: PlaceMap; pinIds: string[]; isMj: boolean }) {
  const pins = useCollection<Pin>(paths.pins(map.key));
  const favPins = (pins ?? []).filter((p) => pinIds.includes(p.id) && (isMj || !p.data.hidden));
  return (
    <li className="places-item">
      <Link to={`/lieux/${map.key}`} className="places-map">
        <img src={mapImage(map)} alt="" width={120} height={90} loading="lazy" />
        <span>
          <span className="list-title">{map.name}</span>
          <span className="list-meta">{map.subtitle}</span>
        </span>
      </Link>
      {favPins.length > 0 && (
        <ul className="places-pins">
          {favPins.map(({ id, data }) => (
            <li key={id} style={{ ["--pin" as string]: data.color ?? PIN_COLORS[0] }}>
              <PinGlyph icon={pinIcon(data.icon)} size={16} />
              {data.name}
            </li>
          ))}
        </ul>
      )}
    </li>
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

/** Un joueur arrive directement sur sa fiche. */
function OwnCharacter() {
  const { user } = useSession();
  return <CharacterSheet uid={user.uid} />;
}

/** Fiche d'un personnage précis (le MJ y arrive depuis la liste). */
export function CharacterPage() {
  const { uid } = useParams();
  const { user, role } = useSession();
  if (!uid || (role !== "mj" && uid !== user.uid)) return <Navigate to="/personnages" replace />;
  return <CharacterSheet uid={uid} />;
}

function CharacterList({ role, visible }: { role: "mj" | "joueur"; visible: DocSnapshot<CharacterSummary>[] | undefined }) {

  return (
    <PageFrame
      sphere="psyche"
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
                <Link className="list-title" to={`/personnages/${c.id}`}>
                  {c.data.identity?.name || "Sans nom"}
                </Link>
                <span className="list-meta">
                  {[c.data.identity?.concept, c.data.identity?.faction].filter(Boolean).join(" · ")}
                </span>
              </span>
              <span className={c.data.creationMode ? "tag" : "tag tag-quiet"}>{c.data.creationMode ? "En création" : "En campagne"}</span>
            </li>
          ))}
        </ul>
      )}
    </PageFrame>
  );
}

interface JournalEntry {
  title?: string;
  date?: string;
}

/** Date de séance lisible en français (« 21 nov. 2026 ») ; une valeur illisible reste telle quelle. */
function formatDate(date?: string) {
  if (!date) return "";
  const d = new Date(date);
  return Number.isNaN(d.getTime()) ? date : d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}

export function ChroniquePage() {
  const entries = useCollection<JournalEntry>("journal");
  return (
    <PageFrame sphere="temps" title="Chronique" intro="Le carnet de campagne, la chronologie, le codex et les documents, saison par saison.">
      <h2>Saison 1 · Édimbourg</h2>
      {entries === undefined ? (
        <p className="empty">Chargement du carnet…</p>
      ) : entries.length === 0 ? (
        <p className="empty">Aucune séance racontée pour l'instant.</p>
      ) : (
        <ul className="list">
          {entries.map((e) => (
            <li key={e.id}>
              <span className="list-title">{e.data.title || "Séance sans titre"}</span>
              <span className="list-meta num">{formatDate(e.data.date)}</span>
            </li>
          ))}
        </ul>
      )}
      <ComingNext step="À venir, étapes 6 et 7">
        Carnet et chronologie par saison, puis codex, documents, PNJ, factions et inventaire.
      </ComingNext>
    </PageFrame>
  );
}

export function MjPage() {
  const backend = useBackend();
  const canReset = backend.kind === "mock" && "resetDemo" in backend;
  return (
    <PageFrame sphere="prime" title="Tableau de bord MJ" intro="État des PJ, déblocages, XP et préparation de séance.">
      <ComingNext step="À venir, étape 8">
        Le tableau de bord et le mode table arrivent à l'étape 8.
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
    <PageFrame sphere="entropie" title="Ce chemin se perd dans l'Umbra" intro="Cette page n'existe pas, ou plus.">
      <Link to="/" className="btn">
        Revenir à l'Atlas
      </Link>
    </PageFrame>
  );
}
