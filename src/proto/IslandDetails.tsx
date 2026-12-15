import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { seeded } from "./realmModels";

/** Des pierres individuelles, réunies en un seul appel de dessin par île. */
export function IslandDetails({ id, rim, rock, ground }: {
  id:string; rim(a:number):number; rock:string; ground:string;
}) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const blocks = useMemo(() => {
    const random = seeded(id + ":terrace");
    const result: { transform:THREE.Matrix4; tint:THREE.Color }[] = [];
    const piece = (x:number,y:number,z:number, w:number,h:number,d:number, tint:string, yaw=0, tilt=0, pitch=0) => {
      const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch,yaw,tilt));
      const transform = new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),rotation,new THREE.Vector3(w,h,d));
      result.push({ transform, tint:new THREE.Color(tint).multiplyScalar(.69+random()*.62) });
    };
    for(let i=0; i<48; i++) {
      const a = i*2.39996;
      const r = rim(a) * (.8 + random()*.16);
      const k = .035 + random()**2*.14;
      piece(Math.cos(a)*r,-.025,Math.sin(a)*r,k*1.3,k,k*.8,random()<.58 ? rock : ground,a,random()*.48,random()*.6);
    }
    if (id === "legendaire") {
      const stone = "#bdb394";
      const moss = "#538348";
      const arch = (cx:number, z:number, height:number, count:number) => {
        for(const side of [-1,1]) {
          const x = cx + side*.24;
          piece(x,.09,z,.21,.18,.22,stone);
          for(let i=0;i<5;i++){
            if (count < 11 && side === -1 && i > 1) break;
            piece(x,.16+(i+.5)*(height-.16)/5,z,.138,(height-.16)/5-.005,.16,stone,random()*.08);
          }
          if(count === 11 || side === 1) piece(x,height,z,.19,.075,.22,stone);
        }
        for(let i=0;i<count;i++){
          const a=(i+.5)*Math.PI/11;
          piece(cx+.24*Math.cos(a),height+.24*Math.sin(a),z,.136,.075,.18,stone,0,a);
          if(i%3 === 0) continue;
          for(let j=0;j<random()*10+2;j++){
            piece(cx+.26*Math.cos(a)+Math.sin(j)*.017,height+.29*Math.sin(a)-j*.032,z+.11,.057,.046,.039,moss,random(),random());
          }
        }
      };
      arch(.05,-.27,.62,11);
      arch(-.49,-.26,.43,4);
      for(let i=0;i<9;i++){
        piece(.05+Math.sin(i*.65)*.04,.105-i*.009,-.22+i*.117,.34,.06,.105,stone,random()*.15);
      }
      for(let i=0;i<18;i++) {
        const a = random()*Math.PI*2;
        const x = Math.cos(a)*.67;
        if(Math.abs(x)>.23) piece(x,.065,Math.sin(a)*.65,.16,.13,.115,stone,a,random()*.4);
      }
    }
    return result;
  },[id,rim,rock,ground]);
  useLayoutEffect(() => {
    const target = mesh.current!;
    blocks.forEach(({transform,tint},i) => {
      target.setMatrixAt(i,transform);
      target.setColorAt(i,tint);
    });
    target.instanceMatrix.needsUpdate = true;
    if (target.instanceColor) target.instanceColor.needsUpdate = true;
    target.computeBoundingSphere();
  },[blocks]);
  return <instancedMesh ref={mesh} args={[undefined,undefined,blocks.length]}>
    <boxGeometry/>
    <meshStandardMaterial roughness={.95}/>
  </instancedMesh>;
}
