import {expect,it} from "vitest";
import {isRevealed,PLACE_MAPS,type Pin} from "../../data/places";
import {publicMap,publicMarkers} from "./projection";

const map=PLACE_MAPS[0];
it("refuse les cartes fermées, les ancêtres restreints et les données en attente",()=>{
  const inner={...map,key:"room",parent:map.key};
  expect(publicMap(inner,[map],null,["earth"])).toBe(true);
  expect(publicMap(inner,[map],{open:{[map.key]:["a"]}},["earth"])).toBe(false);
  expect(publicMap(inner,[],null,["earth"])).toBe(false);
  expect(publicMap(map,[],undefined,["earth"])).toBe(false);
  expect(publicMap(map,[],null,[])).toBe(false);
});
it("ne projette ni métadonnées ni repères restreints",()=>{
  const pin:Pin={name:"Pub",x:.5,y:.5,notes:"secret",photos:["privé"]};
  expect(publicMarkers(map,undefined,[pin],[])).toEqual([]);
  expect(publicMarkers(map,null,[pin,{...pin,hidden:true},{...pin,only:["a"]},{...pin,sealed:true}],
    [{...pin,map:map.key,color:"red",hidden:true}])).toEqual([{name:"Pub",x:map.width/2,y:map.height/2,pawn:false}]);
});
it("applique les coups de pinceau dans l’ordre, y compris au projecteur",()=>{
  const x=map.width/2,y=map.height/2;
  const reveal={w:40,p:[x-50,y,x+50,y]};
  const cover={w:10,p:[x,y],cover:true};
  const fog={enabled:true,reveals:[reveal,cover]};
  expect(isRevealed(fog,x+8,y)).toBe(true);
  expect(isRevealed(fog,x,y)).toBe(false);
  expect(publicMarkers(map,fog,[{x:.5,y:.5,name:"Pub"}],[])).toEqual([]);
  expect(isRevealed({...fog,reveals:[...fog.reveals,reveal]},x,y)).toBe(true);
});
