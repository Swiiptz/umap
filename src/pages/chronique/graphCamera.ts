export type Point = {x:number; y:number};
export type Camera = Point & {zoom:number};

// Les deux colonnes grandissent autour du centre, sans comprimer les titres.
export function layout(count:number, portrait=false) {
  const height = 510 + Math.max(0,Math.ceil(count/2)-3)*166;
  const cy = height/2-40;
  const points = Array.from({length:count},(_,i)=>{
    const left = i%2===0;
    const rows = left ? Math.ceil(count/2) : Math.floor(count/2);
    const row = Math.floor(i/2);
    const y = cy+(row-(rows-1)/2)*(rows===2 ? 210 : 166);
    const offset = portrait ? 244 : rows===1 ? 234 : 248-40*Math.min(1,Math.abs(y-cy)/150);
    return {x:360+(left ? -offset : offset),y};
  });
  return {width:portrait ? 432 : 800,height,cy,points};
}

// Conserve le point du graphe sous le curseur ou entre les doigts.
export function moveCamera(camera:Camera, from:Point, to:Point, factor:number, minimum:number):Camera {
  const zoom = Math.min(4,Math.max(minimum,camera.zoom*factor));
  const ratio = zoom/camera.zoom;
  return {zoom,x:to.x-(from.x-camera.x)*ratio,y:to.y-(from.y-camera.y)*ratio};
}
