import { Rune } from "./runes";
import { useCallback, useEffect, useRef, useState, type TextareaHTMLAttributes } from "react";
import "./autosave.css";

export type SaveState = "idle" | "dirty" | "saving" | "saved" | "error";

/**
 * Texte qui s'enregistre tout seul : 0,8 s après la dernière frappe, en quittant le champ,
 * en changeant de page ou en fermant l'onglet. Tant qu'on n'y tape pas, il suit les changements venus d'ailleurs.
 */
export function useAutosave(value: string, onSave: (text: string) => Promise<unknown>) {
  const [text, setText] = useState(value);
  const [state, setState] = useState<SaveState>("idle");
  const revision = useRef(0);
  const dirty = useRef(false);
  const latest = useRef(text);
  latest.current = text;
  const save = useRef(onSave);
  save.current = onSave;

  useEffect(() => {
    if (!dirty.current) setText(value);
  }, [value]);

  const flush = useCallback(() => {
    if (!dirty.current) return;
    dirty.current = false;
    setState("saving");
    const sent = ++revision.current;
    save.current(latest.current).then(
      () => { if (sent === revision.current && !dirty.current) setState("saved"); },
      () => {
        if (sent !== revision.current || dirty.current) return;
        dirty.current = true;
        setState("error");
      },
    );
  }, []);

  useEffect(() => {
    if (state !== "dirty") return;
    const t = setTimeout(flush, 800);
    return () => clearTimeout(t);
  }, [text, state, flush]);
  useEffect(() => {
    if (state !== "saved") return;
    const t = setTimeout(() => setState("idle"), 2500);
    return () => clearTimeout(t);
  }, [state]);
  useEffect(() => {
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [flush]);

  const change = (next: string) => {
    dirty.current = true;
    latest.current = next;
    setText(next);
    setState("dirty");
  };
  return { text, change, flush, state };
}

const STATE_LABEL: Record<SaveState, string> = { idle: "", dirty: "Enregistrement…", saving: "Enregistrement…", saved: "Enregistré", error: "Échec de l'enregistrement" };

/** État d'enregistrement, discret, à droite sous le champ. */
export function SaveStatus({ state }: { state: SaveState }) {
  return (
    <span className={`autosave-state${state === "error" ? " is-error" : ""}`} role="status">
      {STATE_LABEL[state]}
    </span>
  );
}

/** Zone de texte simple qui s'enregistre toute seule. */
export function AutoText({
  label,
  value,
  rows = 4,
  readFirst = false,
  onSave,
  ...rest
}: { label: string; value: string; rows?: number; readFirst?: boolean; onSave(text: string): Promise<unknown> } & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onChange">) {
  const [editing, setEditing] = useState(!readFirst);
  const { text, change, flush, state } = useAutosave(value, onSave);
  return (
    <div className="autosave">
      {readFirst && <div className="note-actions">
        <EditToggle editing={editing} onChange={(v) => { if (!v) flush(); setEditing(v); }} />
        <SaveStatus state={state} />
        {state === "error" && <button className="btn btn-small" onClick={flush} type="button">Réessayer</button>}
      </div>}
      {editing ? <textarea autoFocus={readFirst} {...rest} className="autosave-field" aria-label={label} value={text} rows={rows} onChange={(e) => change(e.target.value)} onBlur={flush} /> :
        <div className={`note-read${!text ? " is-empty" : ""}`} aria-label={label}>{text || rest.placeholder || "Aucune note pour le moment."}</div>}
      {!readFirst && <SaveStatus state={state} />}
    </div>
  );
}

export function EditToggle({ editing, onChange }: { editing: boolean; onChange(next: boolean): void }) {
  return (
    <button className={`btn btn-small edit-toggle${editing ? " btn-primary" : ""}`} type="button" onClick={() => onChange(!editing)}>
      <Rune name={editing ? "carnet" : "apport"} size={17} />
      {editing ? "Terminer" : "Modifier"}
    </button>
  );
}
