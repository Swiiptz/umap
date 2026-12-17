import { lazy, Suspense } from "react";
import { createHashRouter, RouterProvider, Navigate, Route, Routes, useParams } from "react-router-dom";
import { LoginPage } from "./auth/LoginPage";
import { SessionProvider, useSessionState } from "./auth/SessionProvider";
import { BackendProvider } from "./data/BackendProvider";
import { MjPage } from "./pages/MjPage";
import { CharacterPage, LieuxPage, NotFoundPage, PersonnagesPage } from "./pages/SectionPages";
import { RulesPage } from "./pages/RulesPage";
import { PlaceMapPage } from "./pages/PlaceMapPage";
import { AppShell } from "./shell/AppShell";

// La scène 3D est lourde : chargée seulement quand on ouvre l'Atlas.
const ChroniquePage = lazy(() => import("./pages/chronique/ChroniquePage").then((m) => ({ default: m.ChroniquePage })));
const AtlasPage = lazy(() => import("./pages/AtlasPage").then((m) => ({ default: m.AtlasPage })));

const ProtoPage = lazy(() => import("./proto/ProtoPage").then((m) => ({ default: m.ProtoPage })));
const SKINS = ["planetarium", "rosace", "carte", "diagramme", "gravure"] as const;

/** Essai des directions de l'Atlas : plein écran, hors de la navigation commune. */
function Essai() {
  const { variant } = useParams();
  const skin = SKINS.find((s) => s === variant);
  if (!skin) return <Navigate to="/essai/planetarium" replace />;
  return (
    <Suspense fallback={<Boot label="Ouverture de l'Umbra…" />}>
      <ProtoPage variant={skin} />
    </Suspense>
  );
}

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
      <Route path="essai/:variant" element={isMj ? <Essai /> : <Navigate to="/" replace />} />
      <Route path="essai" element={<Navigate to="/essai/planetarium" replace />} />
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
        <Route path="lieux/:place" element={<PlaceMapPage />} />
        <Route path="personnages" element={<PersonnagesPage />} />
        <Route path="personnages/pnj/:uid" element={<CharacterPage npc />} />
        <Route path="personnages/:uid" element={<CharacterPage />} />
        <Route path="regles/:article?" element={<RulesPage />} />
        <Route path="wiki" element={<Navigate to="/regles" replace />} />
        <Route
          path="chronique/:kind?/:id?"
          element={
            <Suspense fallback={<Boot label="Ouverture de la chronique…" />}>
              <ChroniquePage />
            </Suspense>
          }
        />
        <Route path="mj" element={isMj ? <MjPage /> : <Navigate to="/" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

// Conserver les liens GitHub Pages tout en activant les transitions du routeur.
const router = createHashRouter([{ path: "*", element: <Gate /> }]);

export function App() {
  return (
    <BackendProvider fallback={<Boot label="Ouverture de l'Atlas…" />}>
      <SessionProvider>
        <RouterProvider router={router} />
      </SessionProvider>
    </BackendProvider>
  );
}
