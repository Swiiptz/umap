import {isRevealed, type Fog, type MapAccess, type Pin, type Pion, type PlaceMap} from "../../data/places";
import {isVisible,REALMS} from "../../data/cosmology";

export function publicMap(map:PlaceMap,maps:PlaceMap[],access:MapAccess|null|undefined,unlocked:string[]|undefined) {
  if(access===undefined || !unlocked) return false;
  const seen=new Set<string>();
  const realms=new Set(unlocked);
  let current: PlaceMap | undefined=map;
  while(current){
    const realm=REALMS.find(r=>r.id===current?.realm);
    const audience=access?.open?.[current.key];
    if(seen.has(current.key) || !realm || !isVisible(realm,realms) ||
      (audience!==undefined && audience!=="all")) return false;
    seen.add(current.key);
    const parent:string|undefined=current.parent;
    if(!parent) return true;
    current=maps.find(m=>m.key===parent);
  }
  return false;
}

type Marker = {x:number;y:number;name:string;pawn:boolean};
export function publicMarkers(map:PlaceMap, fog:Fog|null|undefined, pins:Pin[], pawns:Pion[]):Marker[]{
  if(fog===undefined) return [];
  const result:Marker[]=[];
  function append(item:Pin|Pion,pawn:boolean){
    const x=item.x*map.width,y=item.y*map.height;
    if(!item.hidden && isRevealed(fog,x,y)) result.push({x,y,name:item.name,pawn});
  }
  for(const pin of pins) if(!pin.only?.length && !pin.sealed) append(pin,false);
  for(const pawn of pawns) if(pawn.map===map.key) append(pawn,true);
  return result;
}

// Le projecteur reçoit des pixels. Aucun élément de l’interface MJ n’est copié.
export function paintProjection(canvas:HTMLCanvasElement,image:HTMLImageElement|null,
  view:{x:number;y:number;s:number},box:{w:number;h:number},fog:Fog|null|undefined,markers:Marker[]){
  const ctx=canvas.getContext("2d");
  if(!ctx) return;
  ctx.resetTransform();
  ctx.clearRect(0,0,canvas.width,canvas.height);
  if(!image?.naturalWidth || fog===undefined || box.w<=1 || box.h<=1) return;
  const ratio=Math.min(canvas.width/box.w,canvas.height/box.h);
  ctx.save();
  ctx.translate((canvas.width-ratio*box.w)/2,(canvas.height-ratio*box.h)/2);
  ctx.scale(ratio,ratio);
  ctx.beginPath();
  ctx.rect(0,0,box.w,box.h);
  ctx.clip();
  ctx.translate(view.x,view.y);
  ctx.scale(view.s,view.s);
  if(fog?.enabled){
    ctx.lineJoin=ctx.lineCap="round";
    for(const {p,w,cover} of fog.reveals??[]){
      if(p.length<2 || !(w>0)) continue;
      ctx.globalCompositeOperation=cover?"destination-out":"source-over";
      ctx.lineWidth=w;
      ctx.beginPath();
      ctx.moveTo(p[0],p[1]);
      ctx.lineTo(p[0]+.01,p[1]);
      for(let i=2;i+1<p.length;i+=2) ctx.lineTo(p[i],p[i+1]);
      ctx.stroke();
    }
    ctx.globalCompositeOperation="source-in";
  }
  ctx.drawImage(image,0,0,image.width,image.height);
  ctx.globalCompositeOperation="source-over";
  for(const {x,y,name,pawn} of markers){
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(1/view.s,1/view.s);
    ctx.beginPath();
    ctx.arc(0,0,pawn?10:7,0,2*Math.PI);
    ctx.fillStyle=pawn?"#73dad2":"#ffdc8d";
    ctx.fill();
    ctx.strokeStyle="#091125";
    ctx.lineWidth=3;
    ctx.stroke();
    ctx.font="bold 15px Georgia";
    ctx.textAlign="center";
    ctx.strokeText(name,0,-15,200);
    ctx.fillText(name,0,-15,200);
    ctx.restore();
  }
  ctx.restore();
}
