import { useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { CharacterSheet } from "../sheet/CharacterSheet";
import { useSession } from "../auth/SessionProvider";
import { useBackend, useDoc } from "../data/BackendProvider";
import { PageFrame } from "./PageFrame";
import { PIN_COLORS, mapImage, mapTransition, paths, pinIcon, seenBy, isRevealed, toggleFavorite, type Favorites, type Fog, type Pin, type PlaceMap, type PlaceNotes } from "../data/places";
import { useCollection, useMaps } from "../data/usePlaces";
import { realmById } from "../data/cosmology";
import { fold } from "../data/chronique";
import { MapGlyph, PinGlyph } from "../ui/PinGlyph";
import { WikiArrow } from "../ui/WikiArrow";
import { Sigil } from "../ui/Celestial";
import { NpcRoster } from "./NpcRoster";
import { Rune, SPHERES } from "../ui/runes";
import { sphereId } from "../sheet/SphereWheel";
import { HEALTH_LEVELS, characterName, readHealth, xpTotals, type Character } from "../rules/m20";
import type { DocSnapshot } from "../data/backend";


/** En dessous, tout tient à l’écran : chercher ou trier ne sert à rien. */
const MANY_MAPS = 6;

export function LieuxPage() {
  const { user } = useSession();
  const favorites = useDoc<Favorites>(paths.favorites(user.uid));
  const { maps, loaded } = useMaps();
  const [bookmarks, setBookmarks] = useState(false);
  const [search, setSearch] = useState("");
  const favored = (m: PlaceMap) => !!(favorites?.maps?.includes(m.key) || favorites?.pins?.some(p => p.startsWith(m.key + "/")));
  const list = maps.filter(m => (!bookmarks || favored(m)) && fold([m.name, m.subtitle, realmById.get(m.realm)?.name].join(" ")).includes(fold(search.trim())))
    .sort((a,b) => Number(favored(b))-Number(favored(a)) || a.name.localeCompare(b.name, "fr"));
  return (
    <PageFrame sphere="matiere" title="Lieux" className="collection-page">
      {maps.length >= MANY_MAPS && <div className="directory-tools">
        <button type="button" className="btn btn-small" aria-pressed={!bookmarks} onClick={() => setBookmarks(false)}>Toutes les cartes · {maps.length}</button>
        <button type="button" className="btn btn-small" aria-pressed={bookmarks} onClick={() => setBookmarks(true)}><MapGlyph name="favori"/>Favoris</button>
        <label className="field"><input type="search" aria-label="Rechercher une carte" placeholder="Lieu ou royaume…" value={search} onChange={e => setSearch(e.target.value)}/></label>
      </div>}
      {!loaded || favorites === undefined ? <p role="status">Ouverture des cartes…</p> :
        list.length ? <ul className="place-cards">
          {list.map(m => <PlaceCard key={m.key} map={m} favorites={favorites} many={maps.length >= MANY_MAPS} />)}
        </ul> :
        <section className="panel"><p>{search ? "Aucune carte ne correspond à la recherche." : bookmarks ? "Utilise l’étoile d’une carte ou d’un point pour le retrouver ici." : "Aucune carte ouverte pour le moment."}</p>
          <Link to="/" className="btn">Ouvrir l’Atlas<WikiArrow /></Link>
        </section>}
    </PageFrame>
  );
}

function PlaceCard({ map, favorites, many }: { map: PlaceMap; favorites: Favorites | null; many: boolean }) {
  const { role, user } = useSession();
  const backend = useBackend();
  const [error,setError] = useState(false);
  // Peu de cartes : le nombre de points s’affiche sans attendre le survol, impossible au doigt.
  const [hover,setPeek]=useState(false);
  const peek = hover || !many;
  const favorite = favorites?.maps?.includes(map.key) ?? false;
  const ids = (favorites?.pins ?? []).filter(p => p.startsWith(map.key + "/")).map(p => p.slice(map.key.length + 1));
  const pins = useCollection<Pin>(ids.length || peek ? paths.pins(map.key) : null);
  const notes = useDoc<PlaceNotes>(ids.length || peek ? paths.notes(user.uid,map.key) : null);
  const fog = useDoc<Fog>(ids.length || peek ? paths.fog(map.key) : null);
  const visibleCount = peek && pins && notes!==undefined && fog!==undefined ? pins.filter(({data:p})=>(!p.kind || p.kind==="pin") && (role==="mj" ||
              (!p.hidden && seenBy(p.only,user.uid) && isRevealed(fog,p.x*map.width,p.y*map.height)))).length +
              Object.values(notes?.pins??{}).filter(p=>!p.kind || p.kind==="pin").length : null;
  const points = ids.flatMap(id => {
    const mine = notes?.pins?.[id];
    const data = mine ?? pins?.find(p => p.id === id)?.data;
    if (!data || (role !== "mj" && (data.hidden || !seenBy(data.only,user.uid) || (!mine && (fog === undefined || !isRevealed(fog,data.x*map.width,data.y*map.height)))))) return [];
    return [{ key: (mine ? "p:" : "s:")+id, data }];
  });
  return (
    <li className="place-card" onPointerEnter={()=>setPeek(true)} onFocus={()=>setPeek(true)} onBlur={()=>setPeek(false)} onPointerLeave={()=>setPeek(false)}>
      <Link viewTransition to={`/lieux/${map.key}`}>
        <img style={{viewTransitionName: mapTransition(map.key)}} src={mapImage(map)} alt="" loading={map.key === "edinburgh" ? "eager" : "lazy"} decoding="async" />
        <div><h2>{map.name}</h2><p>{map.subtitle}</p>
          <small>{realmById.get(map.realm)?.name} <WikiArrow /></small>
          {visibleCount!==null && <small className="place-count">{visibleCount} {visibleCount===1?"point visible":"points visibles"}</small>}
        </div>
      </Link>
      {many && <button type="button" className="btn place-star" aria-label={`Favori · ${map.name}`} aria-pressed={favorite} onClick={() => {
        setError(false);
        void backend.modifyDoc<Favorites>(paths.favorites(user.uid), prev => ({ maps: toggleFavorite(prev?.maps, map.key) })).catch(() => setError(true));
      }}><MapGlyph name="favori" filled={favorite} size={20} /></button>}
      {error && <p role="alert">Impossible d’enregistrer ce favori.</p>}
      {points.length > 0 && <div className="places-pins">
        {points.map(({ key, data }) => <Link key={key} to={`/lieux/${map.key}`}
          state={{ focus: { map: map.key, item: key, x: data.x, y: data.y, at: Date.now(), zoom: 2.5 } }}
          style={{ ["--pin" as string]: data.color ?? PIN_COLORS[0] }}>
          <PinGlyph icon={pinIcon(data.icon)} size={16}/>{data.name}
        </Link>)}
      </div>}
    </li>
  );
}

export function PersonnagesPage() {
  const { user, role } = useSession();
  const characters = useCollection<Character>(role === "mj" ? "characters" : null)?.filter(c => c.id !== user.uid);
  return role === "mj" ? <PageFrame title="Personnages" sphere="psyche" className="collection-page">
    <h2 className="roster-title"><Rune name="assemblee"/>Personnages joueurs <span>{characters?.length}</span></h2>
    <CharacterList characters={characters}/>
    <NpcRoster />
  </PageFrame> : <CharacterSheet uid={user.uid} />;
}

export function CharacterPage({ npc = false }: { npc?: boolean }) {
  const { uid } = useParams();
  const { user, role } = useSession();
  if (!uid || uid.includes("/") || (role !== "mj" && (npc || uid !== user.uid))) return <Navigate to="/personnages" replace />;
  return <CharacterSheet uid={uid} npc={npc} />;
}

export function CharacterList({ characters }: { characters?: DocSnapshot<Character>[] }) {
  if (!characters) return <p role="status">Chargement des fiches…</p>;
  if (!characters.length) return <p className="empty">Aucune fiche pour l’instant.</p>;
  return <div className="character-list">
    {characters.map(({id,data:c}) => {
      const identity = c.identity;
      const affinity = SPHERES.find(s => s === sphereId(identity?.affinitySphere ?? "")) ?? "prime";
      const wounds = readHealth(c.health).filter(Boolean).length;
      return <Link key={id} to={`/personnages/${id}`} className="character-card" data-sphere={affinity}>
        <div className="character-summary">
          <Sigil rune={affinity}/>
          <div><h2>{characterName(c)}</h2><p>{[identity?.concept,identity?.faction].filter(Boolean).join(" · ")}</p></div>
          <WikiArrow/>
        </div>
        <dl>
          <div><dt>Arété</dt><dd>{c.arete ?? 1}</dd></div>
          <div><dt>Volonté</dt><dd>{Math.max(0,(c.willpower ?? 5) - (c.willpowerSpent ?? 0))}</dd></div>
          <div><dt>Quintessence</dt><dd>{c.quintessence ?? 0}</dd></div>
          <div><dt>Paradoxe</dt><dd>{c.paradox ?? 0}</dd></div>
          <div><dt>XP</dt><dd>{xpTotals(c).available}</dd></div>
        </dl>
        <footer><span>{c.creationMode ? "En création" : "En campagne"}</span><span className={wounds ? "wounded" : ""}>{wounds ? HEALTH_LEVELS[wounds - 1].label : "Indemne"}</span></footer>
      </Link>;
    })}
  </div>;
}

export function NotFoundPage() {
  return (
    <PageFrame sphere="entropie" title="Ce chemin se perd dans l’Umbra" intro="Cette page n’existe pas, ou plus.">
      <Link to="/" className="btn">Revenir à l’Atlas</Link>
    </PageFrame>
  );
}
