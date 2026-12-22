import {useEffect,useRef,useState} from "react";
import {useBackend,useDoc} from "../../data/BackendProvider";
import type {MapStop} from "./mapNavigation";

type Point={x:number;y:number};
type Frame={at:number;view:MapStop|null;pointer:Point|null};
type Ping=Point & {at:number};

/**
 * Garde un message en direct pendant `life` ms après sa réception. L'heure d'envoi vient d'un autre
 * appareil, dont l'horloge peut différer : elle ne sert qu'à écarter un vieux message trouvé à l'ouverture.
 */
export function useFresh<T extends {at:number}>(message:T|null|undefined,life:number):T|null{
  const opened=useRef(false);
  const [live,setLive]=useState<T|null>(null);
  useEffect(()=>{
    const first=!opened.current;
    opened.current=message!==undefined;
    if(!message || !isLive(message.at,Date.now(),first,life)){setLive(null);return;}
    setLive(message);
    const timer=setTimeout(()=>setLive(null),life);
    return ()=>clearTimeout(timer);
  },[message,life]);
  return live;
}
export const isLive=(at:number,now:number,first:boolean,life:number)=>!first || Math.abs(now-at)<life;

// No continuous writes without the dedicated rules and explicit opt-in.
export function useTableMap(map:string,mj:boolean,snapshot:()=>MapStop){
  const backend=useBackend();
  const enabled=backend.kind==="mock" || (import.meta.env.VITE_SCOPED_READS==="true" && import.meta.env.VITE_MAP_LIVE==="true");
  const path="realms/"+map+"/info/";
  const [casting,setCasting]=useState(false);
  const [following,setFollowing]=useState(false);
  const [error,setError]=useState("");
  const pointer=useRef<Point|null>(null);
  const frame=useFresh(useDoc<Frame>(enabled&&!mj?path+"camera":null),6000);
  const ping=useFresh(useDoc<Ping>(enabled?path+"signal":null),3200);
  const latest=useRef(snapshot);
  useEffect(()=>{latest.current=snapshot;});
  const lost=!frame?.view;
  useEffect(()=>{if(lost)setFollowing(false);},[lost]);
  useEffect(()=>{
    if(!enabled || !mj || !casting)return;
    let last="",sent=0,busy=false,closed=false;
    const publish=async()=>{
      if(busy||document.hidden)return;
      const view={...latest.current(),key:null};
      const next={view,pointer:pointer.current};
      const signature=JSON.stringify(next);
      if(signature===last && Date.now()-sent<3000)return;
      last=signature;
      sent=Date.now();
      busy=true;
      try{await backend.setDoc(path+"camera",{...next,at:sent});}
      catch{if(!closed){setError("Partage de la vue impossible.");setCasting(false);}}
      finally{busy=false;}
    };
    void publish();
    const timer=setInterval(publish,350);
    return ()=>{
      closed=true;
      clearInterval(timer);
      pointer.current=null;
      void backend.deleteDoc(path+"camera").catch(()=>{});
    };
  },[backend,casting,mj,path,enabled]);
  const signal=(at:Point)=>{
    if(!enabled||!mj)return;
    setError("");
    void backend.setDoc(path+"signal",{...at,at:Date.now()}).catch(()=>setError("Signal impossible."));
  };
  return {enabled,casting,setCasting,following,setFollowing,frame:frame?.view?frame:null,pointer,signal,ping,error};
}
