import { lazy, Suspense } from "react";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { LoginPage } from "./auth/LoginPage";
import { SessionProvider, useSessionState } from "./auth/SessionProvider";
import { BackendProvider } from "./data/BackendProvider";
import { ChroniquePage, LieuxPage, MjPage, NotFoundPage, PersonnagesPage } from "./pages/SectionPages";
import { AppShell } from "./shell/AppShell";

// La scène 3D est lourde : chargée seulement quand on ouvre l'Atlas.
const AtlasPage = lazy(() => import("./pages/AtlasPage").then((m) => ({ default: m.AtlasPage })));

const Boot = ({ label }: { label: string }) => (
  <div className="boot" role="status">
    {label}
  </div>
);

function Gate() {
  const state = useSessionState();
  if (state.status === "loading") return <Boot label="Ouverture de l'Atlas…" />;
  if (state.status === "signed-out") return <LoginPage />;
  const isMj = state.session.role === "mj";

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route
          index
          element={
            <Suspense fallback={<Boot label="Chargement du cosmos…" />}>
              <AtlasPage />
            </Suspense>
          }
        />
        <Route path="lieux" element={<LieuxPage />} />
        <Route path="personnages" element={<PersonnagesPage />} />
        <Route path="chronique" element={<ChroniquePage />} />
        <Route path="mj" element={isMj ? <MjPage /> : <Navigate to="/" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

/** HashRouter : GitHub Pages ne sait pas réécrire les URL vers index.html. */
export function App() {
  return (
    <BackendProvider fallback={<Boot label="Ouverture de l'Atlas…" />}>
      <SessionProvider>
        <HashRouter>
          <Gate />
        </HashRouter>
      </SessionProvider>
    </BackendProvider>
  );
}
