import { useLayoutEffect, useRef } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ruleArticle, rulePath, searchRules, wikiSections } from "../rules/wikiIndex";
import { RuleArticleContent, type RuleTarget } from "../sheet/RulePanel";
import { PageFrame } from "./PageFrame";
import "./rules.css";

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
    if (slug) top.current?.focus({ preventScroll: true });
  }, [pathname, slug]);

  const article = slug ? ruleArticle(slug) : undefined;
  const from = typeof state?.from === "string" && /^\/personnages(?:\/[^/]+)?$/.test(state.from) ? state.from : undefined;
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
      if (original.sphereRanks) contents.unshift(...original.sphereRanks.map((_, i) => ({ title: "Rang " + (i + 1), id: "wiki-rank-" + i })));
      if (original.ranks) contents.unshift({ title: "Les scores dans le livre", id: "wiki-scores" });
      contents.unshift({ title: "Texte original", id: "wiki-original" });
    }
    return (
      <PageFrame className="wiki-page wiki-page-article" sphere="esprit" title={article?.name ?? "Règle introuvable"} intro={article && article.entry.kind}>
        <div ref={top} tabIndex={-1} aria-label={article?.name ?? "Règle introuvable"} className="wiki-actions">
          <Link to={index}>← Index des règles</Link>
          {from && <button className="rule-name is-link" type="button" onClick={() => void navigate(from)}>Retour à la fiche</button>}
        </div>
        {target && article ? (
          <article className="wiki-article">
            <RuleArticleContent
              target={target}
              contents={contents.length >= 3 ? <ArticleContents items={contents} /> : undefined}
            />
          </article>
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
            <label htmlFor="wiki-theme">Thème</label>
            <select id="wiki-theme" value={category} onChange={event => updateIndex("theme", event.target.value)}>
              <option value="">Tous les thèmes</option>
              {wikiSections.map(({ title }) => <option key={title}>{title}</option>)}
            </select>
          </div>
        </div>
        {query.trim() && <p role="status">{count} {count === 1 ? "article trouvé" : "articles trouvés"}</p>}
      </div>
      {!query.trim() && !category && <nav className="wiki-related" aria-label="Pour commencer">
        <h2>Pour commencer</h2>
        <Link className="btn wiki-brief-link" to={rulePath(campaignBrief)!}>{campaignBrief} →</Link>
        <ul>{featured.map(name => <li key={name}><Link to={rulePath(name)!}>{name}</Link></li>)}</ul>
      </nav>}
      {count === 0 && <p className="wiki-empty">Aucune règle trouvée. Essaie un autre terme ou sélectionne tous les thèmes.</p>}
      {sections.filter(section => section.articles.length > 0).map(({ title, articles }) => (
        <section key={title} className="wiki-category">
          <h2>{title}</h2>
          <ul className="wiki-grid">
            {articles.map(({ name, slug, entry }) => <li key={slug}>
              <Link to={"/regles/" + slug} state={{ index: pathname + search }}>
                <span>{name}</span><small>{entry.kind}</small>
              </Link>
            </li>)}
          </ul>
        </section>
      ))}
    </PageFrame>
  );
}


function ArticleContents({ items }: { items: { title: string; id: string }[] }) {
  return (
    <nav className="wiki-toc" aria-label="Sommaire de l’article">
      <h2>Dans cet article</h2>
      <ul>
        {items.map(({ title, id }) => (
          <li key={id}>
            <button type="button" className="rule-name is-link" onClick={() => {
              const heading = document.getElementById(id);
              const disclosure = heading?.closest("details");
              if (disclosure) disclosure.open = true;
              heading?.focus({ preventScroll: true });
              heading?.scrollIntoView({ block: "start" });
            }}>{title}</button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
