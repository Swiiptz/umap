import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Halo, getHalo, seeded } from "./realmModels";
import type { Realm } from "../data/cosmology";

/** Étoiles en volume. Un seul nuage de points, avec quelques aigrettes pour les plus brillantes. */
export function Firmament() {
  const uniforms = useMemo(() => ({ time: { value: 0 } }), []);
  const [positions, flakes] = useMemo(() => {
    const random = seeded("firmament");
    const count = 11500;
    const positions = new Float32Array(count * 3);
    const flakes = new Float32Array(count * 2);
    const v = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      v.setFromSphericalCoords(45 + random()*130, Math.acos(random()*2 - 1), random()*Math.PI*2).toArray(positions, i*3);
      flakes[i*2] = random();
      flakes[i*2+1] = Math.pow(random(), 6);
    }
    return [positions, flakes];
  }, []);
  useFrame((_, dt) => { uniforms.time.value += Math.min(dt, .08); });
  return <points frustumCulled={false} renderOrder={-5}>
    <bufferGeometry>
      <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      <bufferAttribute attach="attributes-seed" args={[flakes, 2]} />
    </bufferGeometry>
    <shaderMaterial transparent depthWrite={false} blending={THREE.AdditiveBlending} uniforms={uniforms}
      vertexShader={`
        attribute vec2 seed; uniform float time;
        varying vec3 tint; varying float intensity;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          float shimmer=sin(time*(0.35+seed.y)+seed.x*90.);
          intensity=(0.55+shimmer*.25)*smoothstep(8.,40.,-p.z);
          tint=mix(vec3(.48,.73,1.),vec3(1.,.87,.63),seed.x);
          gl_Position=projectionMatrix*p;
          gl_PointSize=clamp((200.+seed.y*300.+pow(seed.y,8.)*1800.)/max(-p.z,10.),1.8,25.);
        }`}
      fragmentShader={`
        varying vec3 tint; varying float intensity;
        void main(){
          vec2 d=abs(gl_PointCoord-.5)*2.;
          float r=length(d);
          float rays=exp(-min(d.x,d.y)*22.)*max(0.,1.-r);
          gl_FragColor=vec4(tint,intensity*min(1.6,1.8*exp(-r*5.)+.6*rays));
        }`} />
  </points>;
}

/** Les graduations et les traînées font partie du plan du disque et suivent la perspective. */
export function LightDial({ dim }: { dim: boolean }) {
  const u = useMemo(() => ({ time: { value: 0 }, gain: { value: 1 } }), []);
  useFrame((_,dt) => {
    u.time.value += Math.min(dt, .08);
    u.gain.value = THREE.MathUtils.damp(u.gain.value, dim ? .28 : 1, 5, dt);
  });
  return <mesh position={[0,-.12,0]} rotation-x={-Math.PI/2} renderOrder={1}>
    <circleGeometry args={[23, 192]} />
    <shaderMaterial transparent depthWrite={false} blending={THREE.AdditiveBlending} uniforms={u}
      vertexShader={`varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`}
      fragmentShader={`
        varying vec2 v; uniform float time; uniform float gain;
        const float tau=6.28318530718;
        float ring(float r,float at,float width,float aa){
          return 1.-smoothstep(width,width+aa,abs(r-at));
        }
        float tick(float turn,float n,float aa){
          float d=abs(fract(turn*n+.5)-.5);
          return 1.-smoothstep(.01,.01+min(aa*n,.32),d);
        }
        float comet(float r,float at,float a,float aa) {
          float h=abs(r-at);
          float tail=fract(a);
          float head=min(tail,1.-tail)*tau*at;
          float d=length(vec2(head,h));
          return exp(-d*3.)*.8+exp(-d*12.)+exp(-tail*42.)*(ring(r,at,.012,aa)+.52*exp(-h*7.));
        }
        void main(){
          float r=length(v);
          float a=atan(v.y,v.x)/tau;
          float aa=clamp(fwidth(r),.001,.25);
          float da=aa/(tau*max(r,1.));
          vec3 gold=vec3(1.,.77,.41), ice=vec3(.29,.76,1.);
          vec3 col=ice*(.2*exp(-r*.34)+.18*exp(-abs(r-3.)*1.6));
          col+=ice*(.35*ring(r,3.,.012,aa)+.18*ring(r,5.1,.003,aa));
          col+=gold*(ring(r,5.38,.13,aa)*tick(a,108.,da)*.68+ring(r,5.37,.23,aa)*tick(a,18.,da)*.66);
          col+=gold*(.17*ring(r,9.5,.008,aa)+.32*ring(r,15.5,.014,aa));
          col+=ice*(.18*exp(-abs(r-9.5)*2.)+.07*exp(-abs(r-15.5)*.8));
          col+=gold*(.12*exp(-abs(r-15.5)*3.)+.21*ring(r,21.6,.01,aa));
          col+=gold*(.57*ring(r,15.1,.17,aa)*tick(a,252.,da)+.68*ring(r,14.95,.32,aa)*tick(a,36.,da));
          col+=ice*(.28*ring(r,21.2,.22,aa)*tick(a,180.,da)+.28*ring(r,21.2,.42,aa)*tick(a,36.,da));
          col+=gold*comet(r,15.5,2.*a-time*.033+.24,aa);
          col+=ice*comet(r,9.5,3.*a+time*.052+.09,aa);
          col+=ice*comet(r,3.,a-time*.062+.22,aa);
          gl_FragColor=vec4(col,.70*gain);
        }`}/>
  </mesh>;
}

/** Sceau en lévitation et étincelles colorées au pied d'un royaume. */
export function RealmAura({ realm, active, revealing }: { realm: Realm; active: boolean; revealing: boolean }) {
  const group = useRef<THREE.Group>(null);
  const orbit = useRef<THREE.Group>(null);
  const dust = useMemo(() => {
    const random = seeded(realm.id + "-dust");
    const xyz = new Float32Array(48*3);
    for(let i=0; i<xyz.length; i+=3) {
      const t = random()*Math.PI*2;
      const r = 1.15+random()*.45;
      xyz[i]=Math.cos(t)*r;
      xyz[i+1]=random()**3*1.6;
      xyz[i+2]=Math.sin(t)*r;
    }
    return xyz;
  }, [realm.id]);
  useFrame((_,dt) => {
    if (!group.current || !orbit.current) return;
    group.current.rotation.y += Math.min(dt,.08)*.13;
    orbit.current.rotation.y -= Math.min(dt,.08)*.46;
  });
  const hot = active || revealing;
  return <group scale={realm.size}>
    <Halo color={realm.accent} size={hot ? 6.4 : 4.7} opacity={hot ? .56 : .31} />
    <group ref={group} position-y={realm.shape === "earth" || realm.shape === "orb" ? -.76 : -.45}>
      <points>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[dust,3]} /></bufferGeometry>
        <pointsMaterial map={getHalo()} color={realm.accent} size={hot ? .059 : .036} opacity={hot ? .82 : .48} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
      {hot && <mesh rotation-x={-Math.PI/2}>
        <ringGeometry args={[1.32,1.334,96]}/>
        <meshBasicMaterial transparent opacity={.8} color={realm.accent} side={THREE.DoubleSide} depthWrite={false} toneMapped={false}/>
      </mesh>}
      <group ref={orbit}>
        {hot && [0,1,2].map(n => <group key={n} rotation-y={n * Math.PI*2/3}>
          <mesh rotation-x={-Math.PI/2}>
            <ringGeometry args={[1.39,1.41,48,1,0,1.7]}/>
            <meshBasicMaterial color="#ffe4a0" transparent opacity={.68} side={THREE.DoubleSide} depthWrite={false} toneMapped={false}/>
          </mesh>
          <group position-x={1.4}>
            <Halo color={realm.accent} size={.55} opacity={1}/>
            <mesh><octahedronGeometry args={[.044]} /><meshBasicMaterial color="#ffeba8" toneMapped={false}/></mesh>
          </group>
        </group>)}
      </group>
    </group>
  </group>;
}
