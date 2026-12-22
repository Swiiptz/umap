import { Link } from "react-router-dom";
import { ficheTitle, formatDate, kindOf, sortFiches } from "../../data/chronique";
import { Rune } from "../../ui/runes";
import { KIND_LOOK, ficheLink, useChronique } from "./useChronique";
import "./chronique.css";

/** Sur une carte : les fiches de la chronique qui citent ce lieu (séances d'abord, les plus récentes en tête). */
export function InChronicle(props: { mapKey: string } | { ficheIds: string[] }) {
  const index = useChronique();
  const list = sortFiches("mapKey" in props ? index.citedBy({ type: "lieu", id: props.mapKey })
    : index.fiches.filter(f => props.ficheIds.includes(f.id)));
  const order = ["seance", "evenement", "pnj", "faction", "document", "codex"];
  list.sort((a, b) => order.indexOf(kindOf(a.data)) - order.indexOf(kindOf(b.data)));
  if (!list.length) return null;
  return (
    <section aria-labelledby="pm-chronique">
      <h2 id="pm-chronique">
        Dans la chronique <span className="num">{list.length}</span>
      </h2>
      <ul className="chq-list chq-in-map">
        {list.map((f) => {
          const k = kindOf(f.data);
          return (
            <li key={f.id}>
              <Link to={ficheLink(f)} className="chq-row" style={{ ["--tone" as string]: KIND_LOOK[k].tone }}>
                <Rune name={KIND_LOOK[k].rune} size={16} className="chq-row-rune" />
                <span className="chq-row-text">
                  <span className="chq-row-title">{ficheTitle(f.data)}</span>
                  <span className="chq-row-sub">{k === "seance" ? formatDate(f.data.date) || KIND_LOOK[k].hint : KIND_LOOK[k].hint}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function ChroniclePicker({ids, change}: {ids: string[]; change(ids: string[]): void}) {
  const {fiches} = useChronique();
  const choices = fiches.filter(f => ["pnj","evenement","seance"].includes(kindOf(f.data)));
  if (!choices.length) return null;
  return <details className="pm-chronicle-picker">
    <summary>Personnages, événements et séances</summary>
    <div>{sortFiches(choices).map(f => <label key={f.id} className="check">
      <input type="checkbox" checked={ids.includes(f.id)}
        onChange={e => change(e.target.checked ? [...ids,f.id] : ids.filter(id => id !== f.id))}/>
      {KIND_LOOK[kindOf(f.data)].hint} · {ficheTitle(f.data)}
    </label>)}</div>
  </details>;
}
