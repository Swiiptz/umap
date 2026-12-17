import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { moveCamera, type Camera, type Point } from "./graphCamera";

function gesture(points:Map<number,Point>) {
  const [a,b] = points.values();
  return b ? {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
    : {...a,d:1};
}

export function GraphViewport({width,height,children,footer,memory}:{
  memory:string; width:number; height:number; children:ReactNode; footer:ReactNode;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const camera = useRef<Camera>({x:0,y:0,zoom:1});
  const fit = useRef(1);
  const pointers = useRef(new Map<number,Point>()).current;
  const dragged = useRef(false);
  const dirty = useRef(false);
  const [percent,setPercent] = useState(100);

  function apply(next:Camera) {
    dirty.current = true;
    camera.current = next;
    scene.current!.style.transform = "translate("+next.x+"px,"+next.y+"px) scale("+next.zoom+")";
    setPercent(Math.max(1,Math.round(next.zoom*100)));
  }
  function centre() {
    const el = viewport.current!;
    return {x:el.clientWidth/2,y:el.clientHeight/2};
  }
  function reset() {
    const {x,y} = centre();
    const zoom = Math.min(1,2*x/width,2*y/height);
    fit.current = zoom;
    apply({zoom,x:x-width*zoom/2,y:y-height*zoom/2});
  }
  function zoomBy(factor:number,at=centre()) {
    apply(moveCamera(camera.current,at,at,factor,fit.current/2));
  }
  useLayoutEffect(()=>{
    const el = viewport.current!;
    const restore = ()=>{
      reset();
      try {
        const saved=JSON.parse(localStorage.getItem(memory)??"null");
        if (saved && saved.width===width && saved.height===height && saved.w===el.clientWidth && saved.h===el.clientHeight &&
          [saved.x,saved.y,saved.zoom].every(Number.isFinite) && saved.zoom>=fit.current/2 && saved.zoom<=4) apply(saved);
      } catch { /* Stockage local désactivé. */ }
      dirty.current=false;
    };
    const persist = ()=>{
      if (!dirty.current) return;
      try {
        localStorage.setItem(memory,JSON.stringify({...camera.current,width,height,w:el.clientWidth,h:el.clientHeight}));
        dirty.current=false;
      } catch { /* Stockage local désactivé. */ }
    };
    restore();
    let w=el.clientWidth,h=el.clientHeight;
    const observer = new ResizeObserver(()=>{
      if(w===el.clientWidth && h===el.clientHeight) return;
      w=el.clientWidth;h=el.clientHeight;
      restore();
    });
    window.addEventListener("pagehide",persist);
    observer.observe(el);
    const wheel = (event:WheelEvent)=>{
      event.preventDefault();
      const bounds = el.getBoundingClientRect();
      const delta = event.deltaY*(event.deltaMode===1 ? 16 : event.deltaMode===2 ? el.clientHeight : 1);
      zoomBy(Math.exp(-Math.max(-300,Math.min(300,delta))*(event.ctrlKey ? .009 : .002)),
        {x:event.clientX-bounds.left,y:event.clientY-bounds.top});
    };
    el.addEventListener("wheel",wheel,{passive:false});
    return ()=>{ persist(); window.removeEventListener("pagehide",persist); observer.disconnect(); el.removeEventListener("wheel",wheel); };
  },[width,height,memory]);

  function release(id:number) {
    pointers.delete(id);
    if (!pointers.size) viewport.current!.removeAttribute("data-dragging");
  }
  return <>
    <div className="inquiry-sky" ref={viewport} tabIndex={0} role="group"
      aria-label="Graphe des liens. Flèches pour déplacer, plus et moins pour zoomer, zéro pour tout voir."
      onKeyDown={e=>{
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key==="+" || e.key==="=") zoomBy(1.25);
        else if (e.key==="-") zoomBy(.8);
        else if (e.key==="0") reset();
        else if (e.target===e.currentTarget && e.key.startsWith("Arrow")) {
          const {x,y,zoom} = camera.current;
          apply({zoom,x:x+(e.key==="ArrowLeft"?64:e.key==="ArrowRight"?-64:0),
            y:y+(e.key==="ArrowUp"?64:e.key==="ArrowDown"?-64:0)});
        } else return;
        e.preventDefault();
      }}
      onFocus={e=>{
        if (e.target===e.currentTarget || !e.target.matches(":focus-visible")) return;
        const b = e.target.getBoundingClientRect(), box = e.currentTarget.getBoundingClientRect();
        if (b.left<box.left || b.right>box.right || b.top<box.top || b.bottom>box.bottom) {
          const c = camera.current;
          apply({...c,x:c.x+box.left+(box.width-b.width)/2-b.left,y:c.y+box.top+(box.height-b.height)/2-b.top});
        }
      }}
      onDragStart={e=>e.preventDefault()}
      onPointerDown={e=>{
        if (e.button!==0) return;
        dragged.current = pointers.size>0;
        pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
        (e.target as Element).setPointerCapture(e.pointerId);
      }}
      onPointerMove={e=>{
        const last = pointers.get(e.pointerId);
        if (!last) return;
        if (!dragged.current && Math.hypot(e.clientX-last.x,e.clientY-last.y)<5) return;
        dragged.current = true;
        const el = e.currentTarget;
        el.dataset.dragging="true";
        const box = el.getBoundingClientRect();
        const before = gesture(pointers);
        pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
        const after = gesture(pointers);
        apply(moveCamera(camera.current,{x:before.x-box.left,y:before.y-box.top},
          {x:after.x-box.left,y:after.y-box.top},after.d/before.d,fit.current/2));
      }}
      onLostPointerCapture={e=>release(e.pointerId)}
      onPointerUp={e=>release(e.pointerId)} onPointerCancel={e=>release(e.pointerId)}
      onClickCapture={e=>{ if (dragged.current && e.detail>0) {e.preventDefault();e.stopPropagation();} }}>
      <div className="sky-scene" ref={scene} style={{width,height}}>{children}</div>
    </div>
    <footer>
      {footer}
      <div className="sky-controls" role="group" aria-label="Zoom du graphe">
        <button type="button" aria-label="Dézoomer" onClick={()=>zoomBy(.8)}>−</button>
        <button type="button" title="Échelle réelle" aria-label="Zoom à 100 %" onClick={()=>zoomBy(1/camera.current.zoom)}>{percent} %</button>
        <button type="button" aria-label="Zoomer" onClick={()=>zoomBy(1.25)}>+</button>
        <button type="button" onClick={reset}>Tout voir</button>
      </div>
    </footer>
  </>;
}
