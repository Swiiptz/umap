import {createRoot} from "react-dom/client";
import {useEffect,useRef,useState} from "react";
import {useFrame} from "@react-three/fiber";
import {useGLTF} from "@react-three/drei";
import ModelLayer,{ModelPortrait,type PlacedModel} from "../src/pages/map/ModelLayer";
import {MODELS,modelUrl} from "../src/data/models3d";
import {paintProjection} from "../src/pages/map/projection";
import "../src/pages/place-map.css";
import "../src/pages/map/mapDetails.css";

// Page Vite locale, sans authentification ni lecture/écriture des données de campagne.
const report = document.querySelector("pre")!;
const models:PlacedModel[] = Array.from({length:60},(_,i)=>({
  key:String(i),model:MODELS[i%6].id,x:375+i%10*74,y:375+Math.floor(i/10)*70,
  size:1,rotation:i%4*90,selected:false,hidden:false,
}));
const runs = [0,30,60,60,0];
const heap = () => {
  const memory = (performance as Performance & {memory?: {usedJSHeapSize:number}}).memory;
  return memory ? Math.round(memory.usedJSHeapSize/1048576)+" Mio" : "indisponible";
};
function Probe({tick}:{tick:()=>void}) {
  useFrame(({gl})=>{ if (gl.info.render.calls>0) tick(); });
  return null;
}
function Scene({index,next}:{index:number;next:()=>void}) {
  const frames=useRef(0);
  const n = runs[index], extras = index===3;
  const [time,setTime]=useState(0);
  useEffect(()=>{
    let id=0, start=performance.now(), ready=0, last=0, first=0, baseline=0;
    const intervals:number[]=[];
    const step=(now:number)=>{
      if(document.hidden){report.textContent+="\nMesure interrompue (onglet masqué). Recharger.";return;}
      if(!ready && (!n || frames.current>0)) ready=Math.max(start,now);
      if(!ready && now-start>12000){report.textContent+="\nÉchec du rendu 3D";return;}
      const elapsed=now-ready;
      if(ready && elapsed>1000){
        if(last) intervals.push(now-last);
        else { first=now; baseline=frames.current; }
        last=now;
        if(elapsed>3700 && intervals.length){
          intervals.sort((a,b)=>a-b);
          const fps=1000*intervals.length/intervals.reduce((a,b)=>a+b,0);
          const rendered=n?((frames.current-baseline)*1000/(now-first)).toFixed(1):"—";
          report.textContent+="\n"+n+(extras?" + pluie et portrait":"")+" · "+fps.toFixed(1)+" rAF/s · "+rendered+" rendus 3D/s · p95 "+intervals[Math.floor(intervals.length*.95)].toFixed(1)+" ms · tas JS "+heap()+" · démarrage "+Math.round(ready-start)+" ms";
          next();return;
        }
      }
      setTime(now-start);
      id=requestAnimationFrame(step);
    };
    id=requestAnimationFrame(step);
    return ()=>cancelAnimationFrame(id);
  },[index]);
  const s=.89+Math.sin(time/460)*.09;
  const view={x:400-724*s+Math.sin(time/400)*46,y:250-543*s,s};
  return <main>
    <div className="pm-world" style={{transform:"translate("+view.x+"px,"+view.y+"px) scale("+s+")"}}>
      <img width="1448" height="1086" src={import.meta.env.BASE_URL+"maps/edinburgh.png"} alt=""/>
    </div>
    {!!n && <ModelLayer models={models.slice(0,n)} view={view} width={800} height={500} mapHeight={1086}>
      <Probe tick={()=>frames.current++}/>
    </ModelLayer>}
    {extras && <aside><ModelPortrait model={models[0].model}/></aside>}
  </main>;
}
function Bench(){
  const [i,set]=useState(0);
  return i===runs.length?<p>Terminé</p>:<Scene key={i} index={i} next={()=>set(i+1)}/>;
}
if(import.meta.env.DEV) {
  const start=performance.now();
  const map=new Image();
  map.src=import.meta.env.BASE_URL+"maps/edinburgh.png";
  await map.decode();
  report.textContent="800 × 500 · fond décodé en "+Math.round(performance.now()-start)+" ms";
  // Vérifie le masque sur les pixels réellement rendus, y compris après un changement de droits.
  const screen=document.createElement("canvas");
  screen.width=screen.height=100;
  const view={x:0,y:0,s:1},box={w:100,h:100};
  const mask={enabled:true,reveals:[{w:60,p:[50,50]},{w:10,p:[50,50],cover:true}]};
  const alpha=(x:number)=>screen.getContext("2d")!.getImageData(x,50,1,1).data[3];
  paintProjection(screen,map,view,box,mask,[]);
  const ok=alpha(30)===255 && alpha(50)===0 && alpha(90)===0;
  paintProjection(screen,map,view,box,undefined,[]);
  report.textContent+=" · masque de projection "+(ok && alpha(30)===0?"validé":"en échec");
  for(const item of models.slice(0,6)) useGLTF.preload(modelUrl(item.model));
  createRoot(document.getElementById("scene")!).render(<Bench/>);
}
