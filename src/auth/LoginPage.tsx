import { useState, type FormEvent } from "react";
import { AuthError } from "../data/backend";
import { useBackend } from "../data/BackendProvider";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "../data/seed";
import { Rune } from "../ui/runes";
import { MapGlyph } from "../ui/PinGlyph";
import { Frontispiece } from "../ui/Celestial";
import { WikiArrow } from "../ui/WikiArrow";
import "./login.css";

/** Pattern 3 · Formulaire (auth) : carte centrée, sans navigation. */
export function LoginPage() {
  const backend = useBackend();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(false);

  async function signIn(e: string, p: string) {
    setError(null);
    setPending(true);
    try {
      await backend.signIn(e, p);
    } catch (err) {
      setError(err instanceof AuthError ? err.message : "Le serveur ne répond pas. Réessaie dans un instant.");
      setPending(false);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!email.trim() || !password) {
      setError("Renseigne ton email et ton mot de passe.");
      return;
    }
    void signIn(email.trim(), password);
  }

  return (
    <main className="login" data-sphere="correspondance">
      <header className="login-art">
        <Frontispiece />
        <h1 className="login-title">Atlas de l'Umbra</h1>
        <p className="login-sub rule">Mage · L’Ascension</p>
      </header>
      <form className="login-card" onSubmit={onSubmit} noValidate>
        <h2>Rejoindre la chronique</h2>

        <label className="field">
          <span className="field-label">Adresse e-mail</span>
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">Mot de passe</span>
          <span className="login-password">
          <input
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button type="button" onClick={() => setVisible(!visible)} aria-label={(visible ? "Masquer" : "Afficher") + " le mot de passe"}>
            <MapGlyph name={visible ? "masque" : "oeil"} size={20} />
          </button>
          </span>
        </label>

        {error && (
          <p className="login-error" role="alert">
            {error}
          </p>
        )}

        <button className="btn btn-primary" type="submit" disabled={pending}>
          {pending ? "Connexion…" : "Entrer dans l’Atlas"} <WikiArrow />
        </button>

        {backend.kind === "mock" && (
          <div className="login-demo">
            <p className="login-demo-title">Démo locale · Personnages fictifs</p>
            <div className="login-demo-list">
              {DEMO_ACCOUNTS.map((a, i) => (
                <button key={a.uid} type="button" disabled={pending} className="btn btn-quiet" onClick={() => void signIn(a.email, DEMO_PASSWORD)}>
                  <Rune name={i === 0 ? "prime" : i === 1 ? "forces" : "matiere"} size={20} />
                  {a.label}<WikiArrow />
                </button>
              ))}
            </div>
          </div>
        )}
      </form>
    </main>
  );
}
