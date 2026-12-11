import { useEffect, useRef, useState } from "react";
import { localBook, pdfPage } from "./localBook";

export function BookButton({ page }: { page: number }) {
  const input = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState<string>();
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    let objectUrl: string | undefined;
    void localBook("read").then((file) => {
      if (file && alive) {
        objectUrl = URL.createObjectURL(file);
        setUrl(objectUrl);
      }
    }).catch(() => { if (alive) setError("Lecture du stockage local impossible."); })
      .finally(() => { if (alive) setBusy(false); });
    return () => { alive = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, []);
  // Chaque URL remplacée est libérée ; le fichier persiste uniquement dans IndexedDB.
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  return <div className="rule-book">
    {url ? <a className="btn" href={`${url}#page=${pdfPage(page)}`} target="_blank" rel="noopener noreferrer">Lire dans le livre</a>
      : <button type="button" className="btn" disabled={busy} onClick={() => input.current?.click()}>Lire dans le livre</button>}
    {url && <button type="button" className="btn" disabled={busy} onClick={() => {
      setBusy(true);
      void localBook("forget").then(() => { setUrl(undefined); setError(""); })
        .catch(() => setError("Suppression du fichier local impossible.")).finally(() => setBusy(false));
    }}>Oublier le PDF</button>}
    <input ref={input} type="file" accept="application/pdf" hidden onChange={(e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      setBusy(true);
      void (async () => {
        const signature = await file.slice(0, 5).text();
        if (signature !== "%PDF-") throw new Error("Ce fichier n'est pas un PDF.");
        await localBook("write", file);
        setUrl(URL.createObjectURL(file));
        setError("");
      })().catch((err: unknown) => setError(err instanceof Error ? err.message : "Enregistrement local impossible."))
        .finally(() => setBusy(false));
    }} />
    {error && <p role="alert">{error}</p>}
  </div>;
}
