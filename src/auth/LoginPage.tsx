import { useState, type FormEvent } from "react";
import { AuthError } from "../data/backend";
import { useBackend } from "../data/BackendProvider";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "../data/seed";
import { AtlasSeal } from "../ui/runes";
import "./login.css";

/** Pattern 3 · Formulaire (auth) : carte centrée, sans navigation. */
export function LoginPage() {
  const backend = useBackend();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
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
    if (!email || !password) {
      setError("Renseigne ton email et ton mot de passe.");
      return;
    }
    void signIn(email, password);
  }

  return (
    <main className="login" data-sphere="correspondance">
      <form className="login-card" onSubmit={onSubmit} noValidate>
        <AtlasSeal size={84} />
        <h1 className="login-title">Atlas de l'Umbra</h1>
        <p className="login-sub">Connecte-toi pour rejoindre la chronique.</p>

        <label className="field">
          <span className="field-label">Email</span>
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">Mot de passe</span>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>

        {error && (
          <p className="login-error" role="alert">
            {error}
          </p>
        )}

        <button className="btn btn-primary" type="submit" disabled={pending}>
          {pending ? "Connexion…" : "Entrer dans l'Atlas"}
        </button>

        {backend.kind === "mock" && (
          <div className="login-demo">
            <p className="login-demo-title">Démo locale, sans données réelles. Entrer en tant que :</p>
            <div className="login-demo-list">
              {DEMO_ACCOUNTS.map((a) => (
                <button key={a.uid} type="button" className="btn btn-quiet" onClick={() => void signIn(a.email, DEMO_PASSWORD)}>
                  {a.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </form>
    </main>
  );
}
