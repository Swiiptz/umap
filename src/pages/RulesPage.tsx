import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ruleArticle, rulePath, searchRules, wikiSections } from "../rules/wikiIndex";
import { RuleArticleContent, type RuleTarget } from "../sheet/RulePanel";
import { Rune, type RuneName } from "../ui/runes";
import { sphereId } from "../sheet/SphereWheel";
import { WikiArrow } from "../ui/WikiArrow";
import { useSession } from "../auth/SessionProvider";
import { PageFrame } from "./PageFrame";
import "./rules.css";

const groupLabels: Record<string, string> = {
  "Système de jeu": "À la table", "Règle de création": "Création", "Création et progression": "Affinité",
  "Règle de magie": "Règles de magie", "Sphère": "Les neuf Sphères", "Pratique magique": "Pratique",
  "Avantage": "Avantages", "Réserve": "Réserves", "Attribut": "Attributs", "Talent": "Talents",
  "Compétence": "Compétences", "Connaissance": "Connaissances", "Capacité maison": "Capacités maison",
  "Historique": "Historiques", "État": "État de santé", "Essence": "Essences", "Archétype": "Archétypes",
  "Affiliation": "Affiliations", "Tradition": "Traditions", "Convention": "Conventions",
};
const campaignBrief = "Campagne de Mage en bref";
const featured = ["Système de Mage", "Sphères", "Arété", "Focus", "Combat", "Santé", "Expérience"];

const relatedByKind: Record<string, string[]> = {
  "Sphère": ["Sphères", "Arété", "Focus", "Rituels", "Contremagie", "Paradoxe"],
  "Avantage": ["Arété", "Volonté", "Sphères", "Quintessence"],
  "Réserve": ["Arété", "Volonté", "Quintessence", "Paradoxe", "Contrecoups"],
  "Talent": ["Capacités", "Attributs", "Système de Mage"],
  "Compétence": ["Capacités", "Attributs", "Système de Mage"],
  "Connaissance": ["Capacités", "Attributs", "Système de Mage"],
  "Historique": ["Historiques", "Expérience", "Inventaire"],
  "État": ["Combat", "Santé", "Volonté", "Vie"],
};

export function RulesPage() {
  const { article: slug } = useParams();
  const storage = "umbra:rules:" + useSession().user.uid;
  const [recent,setRecent] = useState<string[]>(() => {
    try {
      const list: unknown = JSON.parse(localStorage.getItem(storage) || "[]");
      return Array.isArray(list) ? list.filter(k => typeof k === "string" && ruleArticle(k)).slice(0,5) : [];
    } catch { return []; }
  });
  useEffect(() => {
    if (slug && ruleArticle(slug)) setRecent(prev => [slug,...prev.filter(k => k !== slug)].slice(0,5));
  },[slug]);
  useEffect(() => {
    try { localStorage.setItem(storage, JSON.stringify(recent)); } catch { /* Stockage local indisponible. */ }
  },[recent,storage]);
  const { pathname, search, state } = useLocation();
  const navigate = useNavigate();
  const top = useRef<HTMLDivElement>(null);
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const category = params.get("theme") ?? "";
  const updateIndex = (key: "q" | "theme", value: string) => {
    setParams(previous => {
      const next = new URLSearchParams(previous);
      if (value) next.set(key, value);
      else next.delete(key);
      return next;
    }, { replace: true });
  };

  useLayoutEffect(() => {
    top.current?.closest("main")?.scrollTo(0, 0);
    if (slug && new URLSearchParams(search).get("section") === "archimages") {
      const summary = document.getElementById("wiki-supplement");
      const disclosure = summary?.closest("details");
      if (summary && disclosure) {
        disclosure.open = true;
        summary.focus({ preventScroll: true });
        summary.scrollIntoView({ block: "start" });
        return;
      }
    }
    if (slug) top.current?.focus({ preventScroll: true });
  }, [pathname, slug, slug ? search : ""]);

  const article = slug ? ruleArticle(slug) : undefined;
  const from = typeof state?.from === "string" && /^\/personnages(?:\/pnj)?(?:\/[^/?]+)?(?:\?vue=[a-z]+)?$/.test(state.from) ? state.from : undefined;
  const index = typeof state?.index === "string" && /^\/regles(?:\?.*)?$/.test(state.index) ? state.index : "/regles";
  const target: RuleTarget | undefined = article
    ? { ...(rulePath(state?.target?.name ?? "") === pathname ? state.target : undefined), name: article.name }
    : undefined;

  if (slug) {
    const related = article ? (relatedByKind[article.entry.kind] ?? featured).filter(name => rulePath(name) && rulePath(name) !== pathname) : [];
    const contents = article?.entry.sections?.map((section, index) => ({ title: section.title, id: `rule-section-${index}` })) ?? [];
    if (article?.entry.roll) contents.unshift({ title: "Jet de magie", id: article.entry.roll === "sphere" ? "rule-roll-title" : "rule-magic-title" });
    if (article?.entry.levels && !article.entry.original?.ranks) contents.unshift({ title: "Signification des scores", id: "rule-ranks-title" });
    const original = article?.entry.original;
    if (original) {
      contents.unshift({ title: "Précisions pour jouer", id: "wiki-clarifications" });
      if (original.sphereRanks || original.archmastery) contents.unshift({ title: "Masters of the Art · Jet et rangs", id: "wiki-supplement" });
      if (original.sphereRanks || original.archmastery) contents.unshift({ title: "Rangs 6 à 10 · Archimages", id: "wiki-archmastery" });
      if (original.sphereRanks) contents.unshift(...original.sphereRanks.map((rank, i) => ({ title: "Rang " + (i + 1) + " · " + rank.title.split("/")[0], id: "wiki-rank-" + i })));
      if (original.ranks) contents.unshift({ title: "Les scores dans le livre", id: "wiki-scores" });
      contents.unshift({ title: "Texte original", id: "wiki-original" });
    }
    return (
      <PageFrame className="wiki-page wiki-page-article" sphere="esprit" title={article?.name ?? "Règle introuvable"} intro={article && article.entry.kind}>
        <div ref={top} tabIndex={-1} aria-label={article?.name ?? "Règle introuvable"} className="wiki-actions">
          <Link className="wiki-back" to={index}><WikiArrow back />Index des règles</Link>
          {from && <button className="rule-name is-link" type="button" onClick={() => void navigate(from)}>Retour à la fiche</button>}
        </div>
        {target && article ? (
          <div className={contents.length >= 3 ? "wiki-reading with-contents" : "wiki-reading"}>
            {contents.length >= 3 && <ArticleContents items={contents} />}
            <article className="wiki-article"><RuleArticleContent target={target} /></article>
          </div>
        ) : <p>Cette adresse ne correspond à aucun article. Vous pouvez retrouver la règle depuis l’index.</p>}
        {related.length > 0 && (
          <nav className="wiki-related" aria-label="Règles liées">
            <h2>Règles liées</h2>
            <ul>{related.map(name => <li key={name}><Link to={rulePath(name)!} state={{ from, index }}>{name}</Link></li>)}</ul>
          </nav>
        )}
      </PageFrame>
    );
  }

  const sections = searchRules(query).filter(section => !category || section.title === category);
  const filtering = Boolean(query.trim() || category);
  const count = sections.reduce((total, section) => total + section.articles.length, 0);
  return (
    <PageFrame className="wiki-page" sphere="esprit" title="Règles" intro="Le wiki de Mage : l’Ascension, édition 20e anniversaire. Livre de base en français, règles optionnelles de Masters of the Art et aides de jeu.">
      <div ref={top} className="wiki-search">
        <div className="wiki-search-fields">
          <div>
            <label htmlFor="wiki-q">Rechercher dans les règles</label>
            <input id="wiki-q" type="search" value={query} placeholder="Sphère, échec critique, Volonté…"
              onChange={event => updateIndex("q", event.target.value)} />
          </div>
          <div>
            <label htmlFor="wiki-theme">Catégorie</label>
            <select id="wiki-theme" value={category} onChange={event => updateIndex("theme", event.target.value)}>
              <option value="">Toutes les catégories</option>
              {wikiSections.map(({ title, label }) => <option key={title} value={title}>{label}</option>)}
            </select>
          </div>
        </div>
        {filtering && <div className="wiki-results-tools">
          <p role="status">{count} {count === 1 ? "article trouvé" : "articles trouvés"}</p>
          <button type="button" className="btn btn-small" onClick={() => {
            setParams({}, { replace: true });
            document.getElementById("wiki-q")?.focus();
          }}>Effacer les filtres</button>
        </div>}
      </div>
      {!filtering && recent.length > 0 && <nav className="wiki-recent" aria-label="Consultations récentes">
        <span>Consultés récemment</span>
        {recent.map(k => <Link key={k} to={`/regles/${k}`}>{ruleArticle(k)?.name}</Link>)}
        <button type="button" className="rule-name is-link" onClick={() => setRecent([])}>Effacer</button>
      </nav>}
      {!filtering && <div className="wiki-directory-nav">
        <Link className="wiki-start-link" to={rulePath(campaignBrief)!}><Rune name="apport" />{campaignBrief}<WikiArrow /></Link>
        <nav aria-label="Aller à une catégorie"><ul>{wikiSections.map(section =>
          <li key={section.title}><button type="button" onClick={() => {
            const heading = document.getElementById("category-" + section.rune);
            heading?.focus({ preventScroll: true });
            heading?.scrollIntoView({ block: "start" });
          }}><Rune name={section.rune} size={18} />{section.label}</button></li>
        )}</ul></nav>
      </div>}
      {count === 0 && <p className="wiki-empty">Aucune règle trouvée. Essaie un autre terme ou sélectionne toutes les catégories.</p>}
      {sections.filter(section => section.articles.length > 0).map(({ title, label, rune, articles }) => (
        <section key={title} className="wiki-directory" aria-labelledby={"category-" + rune}>
          <header><Rune name={rune} size={28} /><h2 id={"category-" + rune} tabIndex={-1}>{label}</h2>
            <small>{articles.length} {articles.length === 1 ? "article" : "articles"}</small></header>
          <div className="wiki-directory-groups">
          {Array.from(new Set(articles.map(a => a.entry.kind))).sort((a,b) =>
            a === "Sphère" ? -1 : b === "Sphère" ? 1 : a.localeCompare(b, "fr")
          ).map(kind => <div key={kind} className={kind === "Sphère" ? "wiki-directory-group is-spheres" : "wiki-directory-group"}>
            <h3>{groupLabels[kind] ?? kind}</h3>
            <ul>{articles.filter(a => a.entry.kind === kind).map(a => <li key={a.slug}>
              <Link to={"/regles/" + a.slug} state={{ index: pathname + search }}
                style={kind === "Sphère" ? { ["--sphere" as string]: `var(--s-${sphereId(a.name)})` } : undefined}>
                {kind === "Sphère" && <Rune name={sphereId(a.name) as RuneName} size={26} />}
                <span>{a.name}</span>
              </Link>
            </li>)}</ul>
          </div>)}
          </div>
        </section>
      ))}
    </PageFrame>
  );
}


function ArticleContents({ items }: { items: { title: string; id: string }[] }) {
  function jump(id: string) {
    const heading = document.getElementById(id);
    const disclosure = heading?.closest("details");
    if (disclosure) disclosure.open = true;
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: "start" });
  }
  return (
    <nav className="wiki-toc" aria-label="Sommaire de l’article">
      <label htmlFor="wiki-jump">Dans cet article</label>
      <select id="wiki-jump" value="" onChange={event => jump(event.target.value)}>
        <option value="" disabled>Aller à une rubrique…</option>
        {items.map(({ title, id }) => <option value={id} key={id}>{title}</option>)}
      </select>
      <ul>{items.map(({ title, id }) => <li key={id}>
        <button type="button" className="rule-name is-link" onClick={() => jump(id)}>{title}</button>
      </li>)}</ul>
    </nav>
  );
}

