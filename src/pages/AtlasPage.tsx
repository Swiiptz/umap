import { Canvas } from "@react-three/fiber";
import { OrbitControls, Stars } from "@react-three/drei";
import { useDoc } from "../data/BackendProvider";
import "./atlas.css";

interface Unlocked {
  list: string[];
}

/**
 * Atlas 3D, version squelette de l'étape 1 : prouve que React Three Fiber,
 * la caméra en orbite et l'abonnement aux déblocages partagés fonctionnent.
 * La scène définitive (brouillard, révélations, plongée) arrive à l'étape 3.
 */
export function AtlasPage() {
  const unlocked = useDoc<Unlocked>("shared/unlocked");
  const count = unlocked?.list.length ?? 0;

  return (
    <div className="atlas">
      <Canvas camera={{ position: [0, 2.5, 7], fov: 45 }} dpr={[1, 2]}>
        <color attach="background" args={["#0b0a16"]} />
        <ambientLight intensity={0.25} />
        <pointLight position={[6, 4, 6]} intensity={60} color="#c9b2ff" />
        <Stars radius={80} depth={40} count={1500} factor={3} fade speed={0.4} />
        <mesh>
          <sphereGeometry args={[1, 64, 64]} />
          <meshStandardMaterial color="#2f6b5a" roughness={0.7} />
        </mesh>
        <mesh rotation={[Math.PI / 2.3, 0, 0]}>
          <torusGeometry args={[1.7, 0.012, 8, 128]} />
          <meshBasicMaterial color="#c9b2ff" />
        </mesh>
        <OrbitControls enablePan={false} minDistance={3} maxDistance={20} />
      </Canvas>
      <div className="atlas-hud">
        <h1 className="atlas-title">Terre · Penumbra</h1>
        <p className="atlas-sub">
          {unlocked === undefined ? "Synchronisation…" : `${count} royaume${count > 1 ? "s" : ""} découvert${count > 1 ? "s" : ""}`}
        </p>
      </div>
    </div>
  );
}
