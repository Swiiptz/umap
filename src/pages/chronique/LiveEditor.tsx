import { BlockHandles } from "./BlockHandles";
import { Mark, mergeAttributes, type JSONContent } from "@tiptap/core";
import Collaboration from "@tiptap/extension-collaboration";
import CollaborationCaret from "@tiptap/extension-collaboration-caret";
import Mention from "@tiptap/extension-mention";
import { Placeholder } from "@tiptap/extensions";
import { Plugin } from "@tiptap/pm/state";
import { ReplaceStep } from "@tiptap/pm/transform";
import { EditorContent, NodeViewWrapper, ReactNodeViewRenderer, ReactRenderer, useEditor, useEditorState, type Editor, type NodeViewProps } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import type { SuggestionKeyDownProps, SuggestionProps } from "@tiptap/suggestion";
import { prosemirrorJSONToYXmlFragment, ySyncPluginKey } from "@tiptap/y-tiptap";
import { createContext, forwardRef, useContext, useEffect, useImperativeHandle, useRef, useState, useSyncExternalStore } from "react";
import { useNavigate } from "react-router-dom";
import * as Y from "yjs";
import { useBackend } from "../../data/BackendProvider";
import { FirestoreProvider } from "../../data/collab";
import { searchCandidates } from "./searchCandidates";
import { mentionToken, parseMentions, type Ref, type RefType } from "../../data/chronique";
import { Rune, type RuneName } from "../../ui/runes";
import type { Candidate, Resolved } from "./useChronique";

/** Qui écrit : son uid, son nom et sa couleur (encre d'or pour le MJ). */
export interface Writer {
  uid: string;
  name: string;
  color: string;
}

interface Ctx {
  resolve(ref: Ref, label: string): Resolved;
  candidates: Candidate[];
  colorOf(uid: string): string | null;
  nameOf(uid: string): string;
}
const LiveCtx = createContext<Ctx | null>(null);

const parseRef = (id: string): Ref | null => {
  const m = /^(f|lieu|pj):(.+)$/.exec(id ?? "");
  return m ? { type: m[1] as RefType, id: m[2] } : null;
};

// ---------------------------------------------------------------- texte ⇄ document

/** Ancien texte à mentions → document ProseMirror (paragraphes, retours à la ligne, mentions). */
export function textToDoc(text: string): JSONContent {
  const paragraphs = text.split(/\n{2,}/).filter((p) => p.trim());
  return {
    type: "doc",
    content: (paragraphs.length ? paragraphs : [""]).map((p) => {
      const content: JSONContent[] = [];
      for (const seg of parseMentions(p)) {
        if ("mention" in seg) content.push({ type: "mention", attrs: { id: `${seg.mention.type}:${seg.mention.id}`, label: seg.label } });
        else
          seg.text.split("\n").forEach((line, i) => {
            if (i > 0) content.push({ type: "hardBreak" });
            if (line) content.push({ type: "text", text: line });
          });
      }
      return content.length ? { type: "paragraph", content } : { type: "paragraph" };
    }),
  };
}

/** Document → texte à mentions, pour la recherche, les extraits et les liens « Cité dans ». */
export function docToText(doc: JSONContent): string {
  const inline = (n: JSONContent): string => {
    if (n.type === "text") return n.text ?? "";
    if (n.type === "hardBreak") return "\n";
    if (n.type === "mention") {
      const ref = parseRef(n.attrs?.id);
      return ref ? mentionToken(n.attrs?.label ?? "", ref) : (n.attrs?.label ?? "");
    }
    return (n.content ?? []).map(inline).join("");
  };
  const blocks: string[] = [];
  const walk = (n: JSONContent, prefix = "") => {
    switch (n.type) {
      case "doc":
      case "blockquote":
        (n.content ?? []).forEach((c) => walk(c, prefix));
        break;
      case "bulletList":
      case "orderedList":
        (n.content ?? []).forEach((item, i) => (item.content ?? []).forEach((c, j) => walk(c, j === 0 ? (n.type === "bulletList" ? "• " : `${i + 1}. `) : "")));
        break;
      case "horizontalRule":
        break;
      default: {
        const t = prefix + inline(n);
        if (t.trim()) blocks.push(t);
      }
    }
  };
  walk(doc);
  return blocks.join("\n\n");
}

// ---------------------------------------------------------------- l'encre de chacun

/** Variable posée sur la page : si une encre change, le texte déjà affiché suit. */
const inkVar = (uid: string) => `--ink-${uid.replace(/[^\w-]/g, "_")}`;

/**
 * Marque d'auteur : tout texte tapé ou collé porte l'uid de qui l'a écrit, et s'affiche à sa couleur.
 * Les changements venus des autres (Yjs) gardent leur propre marque.
 */
const Author = Mark.create<{ uid: string; colorOf(uid: string): string | null }>({
  name: "author",
  inclusive: true,
  addOptions: () => ({ uid: "", colorOf: () => null }),
  addAttributes() {
    return { uid: { default: null, parseHTML: (el) => el.getAttribute("data-by"), renderHTML: (a) => (a.uid ? { "data-by": a.uid } : {}) } };
  },
  parseHTML: () => [{ tag: "span[data-by]" }],
  renderHTML({ HTMLAttributes, mark }) {
    const color = this.options.colorOf(mark.attrs.uid);
    return ["span", mergeAttributes(HTMLAttributes, color ? { class: "by", style: `--who: var(${inkVar(mark.attrs.uid)}, ${color})` } : { class: "by is-mj" }), 0];
  },
  addProseMirrorPlugins() {
    const { uid } = this.options;
    const type = this.type;
    return [
      new Plugin({
        appendTransaction(trs, _old, state) {
          if (!uid) return null;
          const ranges: [number, number][] = [];
          trs.forEach((tr, t) => {
            if (!tr.docChanged || tr.getMeta(ySyncPluginKey) || tr.getMeta("author")) return;
            tr.steps.forEach((step, i) => {
              if (!(step instanceof ReplaceStep) || step.slice.size === 0) return;
              step.getMap().forEach((_a, _b, from, to) => {
                let f = from;
                let e = to;
                // remonte jusqu'à l'état final : fin de cette transaction, puis les suivantes
                const rest = tr.mapping.slice(i + 1);
                f = rest.map(f, 1);
                e = rest.map(e, -1);
                for (const later of trs.slice(t + 1)) {
                  f = later.mapping.map(f, 1);
                  e = later.mapping.map(e, -1);
                }
                if (e > f) ranges.push([f, e]);
              });
            });
          });
          if (!ranges.length) return null;
          const out = state.tr.setMeta("author", true).setMeta("addToHistory", false);
          const mark = type.create({ uid });
          for (const [f, e] of ranges) out.addMark(f, Math.min(e, state.doc.content.size), mark);
          return out;
        },
      }),
    ];
  },
});

// ---------------------------------------------------------------- mentions

function MentionView({ node }: NodeViewProps) {
  const ctx = useContext(LiveCtx);
  const navigate = useNavigate();
  const ref = parseRef(node.attrs.id);
  const r = ref && ctx ? ctx.resolve(ref, node.attrs.label ?? "") : { label: node.attrs.label ?? "", tone: "var(--gold)", rune: "sceau" as RuneName, to: undefined };
  return (
    <NodeViewWrapper
      as="span"
      className={r.to ? "mention" : "mention is-plain"}
      style={{ ["--tone" as string]: r.tone }}
      role={r.to ? "link" : undefined}
      tabIndex={-1}
      onClick={() => r.to && navigate(r.to)}
      data-drag-handle=""
    >
      <Rune name={r.rune} size={14} className="mention-rune" />
      {r.label}
    </NodeViewWrapper>
  );
}

interface MenuHandle {
  onKeyDown(p: SuggestionKeyDownProps): boolean;
}
const MentionMenu = forwardRef<MenuHandle, SuggestionProps<Candidate>>(function MentionMenu({ items, command, clientRect }, ref) {
  const [active, setActive] = useState(0);
  useEffect(() => setActive(0), [items]);
  useImperativeHandle(ref, () => ({
    onKeyDown: ({ event }) => {
      if (!items.length) return false;
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        setActive((i) => (i + (event.key === "ArrowDown" ? 1 : items.length - 1)) % items.length);
        return true;
      }
      if (event.key === "Enter" || event.key === "Tab") {
        const c = items[active];
        if (c) command({ id: `${c.ref.type}:${c.ref.id}`, label: c.label } as never);
        return true;
      }
      return false;
    },
  }));
  const rect = clientRect?.();
  if (!items.length || !rect) return null;
  const below = rect.bottom + 320 < window.innerHeight;
  return (
    <ul
      className="mention-list is-floating"
      role="listbox"
      aria-label="Citer"
      style={{ left: Math.min(rect.left, window.innerWidth - 350), ...(below ? { top: rect.bottom + 6 } : { bottom: window.innerHeight - rect.top + 6 }) }}
    >
      {items.map((c, i) => (
        <li
          key={`${c.ref.type}:${c.ref.id}`}
          role="option"
          aria-selected={i === active}
          style={{ ["--tone" as string]: c.tone }}
          onPointerDown={(e) => {
            e.preventDefault();
            command({ id: `${c.ref.type}:${c.ref.id}`, label: c.label } as never);
          }}
          onPointerEnter={() => setActive(i)}
        >
          {c.rune && <Rune name={c.rune} size={16} className="mention-rune" />}
          <span className="mention-list-label">{c.label}</span>
          <span className="mention-list-hint">{c.hint}</span>
        </li>
      ))}
    </ul>
  );
});

// ---------------------------------------------------------------- l'éditeur

function useProvider(key: string, uid: string) {
  const backend = useBackend();
  const [provider, setProvider] = useState<FirestoreProvider | null>(null);
  useEffect(() => {
    const p = new FirestoreProvider(backend, key, uid);
    setProvider(p);
    return () => {
      setProvider(null);
      // laisse l'éditeur se détacher avant de fermer le document
      setTimeout(() => p.destroy(), 0);
    };
  }, [backend, key, uid]);
  return provider;
}

/** Les autres personnes présentes sur la page, d'après leur présence. */
function usePeers(provider: FirestoreProvider) {
  const subscribe = (fn: () => void) => {
    provider.awareness.on("change", fn);
    return () => provider.awareness.off("change", fn);
  };
  const snapshot = useRef<{ key: string; list: { id: number; name: string; color: string }[] }>({ key: "", list: [] });
  return useSyncExternalStore(subscribe, () => {
    const list: { id: number; name: string; color: string }[] = [];
    provider.awareness.getStates().forEach((s, id) => {
      if (id !== provider.doc.clientID && s.user?.name) list.push({ id, name: s.user.name, color: s.user.color });
    });
    const key = list.map((p) => `${p.id}:${p.name}:${p.color}`).join("|");
    if (key !== snapshot.current.key) snapshot.current = { key, list };
    return snapshot.current.list;
  });
}

/** Joueurs dont le texte est encore dans la page, dans l'ordre où on les lit. */
function useAuthors(editor: Editor | null) {
  const [uids, setUids] = useState<string[]>([]);
  useEffect(() => {
    if (!editor) return;
    const read = () => {
      const found = new Set<string>();
      editor.state.doc.descendants((node) => {
        for (const m of node.marks) if (m.type.name === "author" && m.attrs.uid) found.add(m.attrs.uid as string);
      });
      setUids((prev) => (prev.join() === [...found].join() ? prev : [...found]));
    };
    const onTransaction = ({ transaction }: { transaction: { docChanged: boolean } }) => { if (transaction.docChanged) read(); };
    read();
    editor.on("transaction", onTransaction);
    return () => void editor.off("transaction", onTransaction);
  }, [editor]);
  return uids;
}

export function LiveEditor({
  editing,
  docKey,
  legacy,
  me,
  candidates,
  resolve,
  colorOf,
  nameOf,
  placeholder,
  onText,
}: {
  editing: boolean;
  docKey: string;
  /** Texte d'avant la co-écriture, versé dans la page la première fois. */
  legacy?: string;
  me: Writer;
  candidates: Candidate[];
  resolve: Ctx["resolve"];
  colorOf(uid: string): string | null;
  nameOf(uid: string): string;
  placeholder?: string;
  /** Texte à mentions, quelques instants après chaque modification faite ici. */
  onText?(text: string): void;
}) {
  const provider = useProvider(docKey, me.uid);
  if (!provider) return <div className="live live-loading" aria-busy="true" />;
  return (
    <LiveCtx.Provider value={{ resolve, candidates, colorOf, nameOf }}>
      <LiveBody editing={editing} key={docKey} provider={provider} legacy={legacy} me={me} placeholder={placeholder} onText={onText} />
    </LiveCtx.Provider>
  );
}

function LiveBody({ editing, provider, legacy, me, placeholder, onText }: { editing: boolean; provider: FirestoreProvider; legacy?: string; me: Writer; placeholder?: string; onText?(text: string): void }) {
  const ctx = useContext(LiveCtx)!;
  const ctxRef = useRef(ctx);
  ctxRef.current = ctx;
  const textRef = useRef(onText);
  textRef.current = onText;
  const [ready, setReady] = useState(provider.synced);
  const peers = usePeers(provider);

  const editor = useEditor(
    {
      immediatelyRender: false,
      editable: false,
      extensions: [
        StarterKit.configure({ undoRedo: false, heading: { levels: [2, 3] }, code: false, codeBlock: false, link: false }),
        Placeholder.configure({ placeholder: placeholder ?? "" }),
        Author.configure({ uid: me.uid, colorOf: (uid) => ctxRef.current.colorOf(uid) }),
        Mention.extend({
          addNodeView: () => ReactNodeViewRenderer(MentionView, { as: "span" }),
        }).configure({
          renderText: ({ node }) => node.attrs.label ?? "",
          suggestion: {
            char: "@",
            allowSpaces: true,
            items: ({ query }) => {
              return searchCandidates(ctxRef.current.candidates,query).slice(0,8);
            },
            render: () => {
              let menu: ReactRenderer<MenuHandle, SuggestionProps<Candidate>> | null = null;
              return {
                onStart: (props) => {
                  menu = new ReactRenderer(MentionMenu, { props, editor: props.editor });
                  document.body.appendChild(menu.element);
                },
                onUpdate: (props) => menu?.updateProps(props),
                onKeyDown: (props) => {
                  if (props.event.key === "Escape") {
                    menu?.destroy();
                    menu?.element.remove();
                    menu = null;
                    return true;
                  }
                  return menu?.ref?.onKeyDown(props) ?? false;
                },
                onExit: () => {
                  menu?.destroy();
                  menu?.element.remove();
                  menu = null;
                },
              };
            },
          },
        }),
        Collaboration.configure({ document: provider.doc, field: "body" }),
        CollaborationCaret.configure({ provider, user: { name: me.name, color: me.color } }),
      ],
      editorProps: { attributes: { class: "live-page", "aria-label": "Texte de la fiche", spellcheck: "true" } },
    },
    [provider],
  );

  const { name, color } = me;
  useEffect(() => {
    if (editor && !editor.isDestroyed) editor.commands.updateUser({ name, color });
  }, [editor, name, color]);
  const writers = useAuthors(editor).flatMap((uid) => {
    const color = ctx.colorOf(uid);
    return color ? [{ uid, color, name: ctx.nameOf(uid) }] : [];
  });

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    editor.setEditable(editing && ready, false);
    if (!editing) editor.commands.blur();
  }, [editor, editing, ready]);

  // première ouverture : verse l'ancien texte dans la page, de la même façon chez tout le monde
  const legacyRef = useRef(legacy);
  useEffect(() => {
    const legacy = legacyRef.current;
    return provider.onSynced(() => {
      const frag = provider.doc.getXmlFragment("body");
      if (frag.length === 0 && provider.stored === 0 && legacy?.trim() && editor) {
        const seed = new Y.Doc();
        seed.clientID = 1;
        prosemirrorJSONToYXmlFragment(editor.schema, textToDoc(legacy), seed.getXmlFragment("body"));
        provider.seed("amorce", Y.encodeStateAsUpdate(seed));
        seed.destroy();
      }
      setReady(true);
    });
  }, [provider, editor]);

  // texte à mentions, pour l'index et les liens, après chaque modification faite ici
  useEffect(() => {
    if (!editor) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    const onUpdate = ({ transaction }: { transaction: { getMeta(k: unknown): unknown } }) => {
      if (transaction.getMeta(ySyncPluginKey)) return;
      clearTimeout(t);
      t = setTimeout(() => textRef.current?.(docToText(editor.getJSON())), 1200);
    };
    editor.on("update", onUpdate);
    return () => {
      editor.off("update", onUpdate);
      if (t) {
        clearTimeout(t);
        textRef.current?.(docToText(editor.getJSON()));
      }
    };
  }, [editor]);

  return (
    <div className={`live${ready ? "" : " is-loading"}`} style={Object.fromEntries(writers.map((w) => [inkVar(w.uid), w.color]))}>
      {editing && editor && <Toolbar editor={editor} peers={peers} />}
      <div className={`live-paper${editing ? " is-editing" : ""}`}>
        <EditorContent editor={editor} className="live-content" />
        {editing && ready && editor && <BlockHandles editor={editor}/>}
      </div>
      {ready && writers.length > 0 && <ul className="live-writers">
        <li>Complété par</li>
        {writers.map((w) => <li key={w.uid} style={{ ["--who" as string]: w.color }}>{w.name}</li>)}
      </ul>}
      {ready && !editing && <p className="live-empty">Aucune note pour le moment.</p>}
    </div>
  );
}

// ---------------------------------------------------------------- barre d'outils

function Toolbar({ editor, peers }: { editor: Editor; peers: { id: number; name: string; color: string }[] }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      ul: e.isActive("bulletList"),
      ol: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
    }),
  });
  const chain = () => editor.chain().focus();
  const Tool = ({ label, pressed, onClick, children, keys }: { label: string; pressed?: boolean; onClick(): void; children: React.ReactNode; keys?: string }) => (
    <button
      type="button"
      className="live-tool"
      aria-label={label}
      title={keys ? `${label} (${keys})` : label}
      aria-pressed={pressed}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  );
  return (
    <div className="live-toolbar" role="toolbar" aria-label="Mise en forme">
      <div className="live-tools">
        <Tool label="Gras" keys="Ctrl+B" pressed={s.bold} onClick={() => chain().toggleBold().run()}>
          <b className="live-letter">G</b>
        </Tool>
        <Tool label="Italique" keys="Ctrl+I" pressed={s.italic} onClick={() => chain().toggleItalic().run()}>
          <i className="live-letter">I</i>
        </Tool>
        <Tool label="Souligné" keys="Ctrl+U" pressed={s.underline} onClick={() => chain().toggleUnderline().run()}>
          <u className="live-letter">S</u>
        </Tool>
        <span className="live-sep" aria-hidden="true" />
        <Tool label="Titre" pressed={s.h2} onClick={() => chain().toggleHeading({ level: 2 }).run()}>
          <span className="live-letter is-display">T</span>
        </Tool>
        <Tool label="Intertitre" pressed={s.h3} onClick={() => chain().toggleHeading({ level: 3 }).run()}>
          <span className="live-letter is-display is-small">T</span>
        </Tool>
        <Tool label="Liste" pressed={s.ul} onClick={() => chain().toggleBulletList().run()}>
          <Rune name="liste" size={18} />
        </Tool>
        <Tool label="Liste numérotée" pressed={s.ol} onClick={() => chain().toggleOrderedList().run()}>
          <Rune name="numeros" size={18} />
        </Tool>
        <Tool label="Citation" pressed={s.quote} onClick={() => chain().toggleBlockquote().run()}>
          <Rune name="citation" size={18} />
        </Tool>
        <Tool label="Séparateur" onClick={() => chain().setHorizontalRule().run()}>
          <Rune name="filet" size={18} />
        </Tool>
        <span className="live-sep" aria-hidden="true" />
        <Tool label="Annuler" keys="Ctrl+Z" onClick={() => chain().undo().run()}>
          <Rune name="annuler" size={18} />
        </Tool>
        <Tool label="Rétablir" keys="Ctrl+Maj+Z" onClick={() => chain().redo().run()}>
          <Rune name="refaire" size={18} />
        </Tool>
      </div>
      {peers.length > 0 && (
        <ul className="live-peers" aria-label="Aussi sur cette page">
          {peers.map((p) => (
            <li key={p.id} style={{ ["--who" as string]: p.color }}>
              {p.name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
