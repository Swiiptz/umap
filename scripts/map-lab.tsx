import {createRoot} from "react-dom/client";
import {createHashRouter,RouterProvider,Outlet} from "react-router-dom";
import {BackendContext} from "../src/data/BackendProvider";
import {createMockBackend} from "../src/data/mockBackend";
import {DEMO_ACCOUNTS} from "../src/data/seed";
import {SessionProvider,useSessionState} from "../src/auth/SessionProvider";
import {PlaceMapPage} from "../src/pages/PlaceMapPage";
import {ChroniquePage} from "../src/pages/chronique/ChroniquePage";
import {MODELS} from "../src/data/models3d";
import {paths} from "../src/data/places";
import "../src/styles/base.css";
import "../src/shell/shell.css";

const demo=createMockBackend(true);
const params=new URLSearchParams(location.search);
const user=DEMO_ACCOUNTS[params.has("player")?1:0];
await demo.signIn(user.email,user.password);
const maps=["Cour","Rez-de-chaussée","Premier étage","Tour de l’observatoire des sept collines et des constellations oubliées"].map((name,i)=>({
  name,key:"lab-"+i,realm:"earth",subtitle:"Essai de navigation",image:"maps/edinburgh.png",width:1448,height:1086,
  ...(i>0?{parent:"lab-0",floor:name}:{})
}));
await demo.setDoc(paths.customMaps,{list:maps});
for(const [i,map] of maps.entries()){
  await demo.setDoc(paths.pin(map.key,"public"),{name:"The Last Drop",x:.45,y:.52,icon:"taverne",createdBy:user.email,
    link:{map:i?"lab-0":"lab-1"},ficheIds:["demo-pnj-gideon","demo-seance-1"]});
  await demo.setDoc(paths.pin(map.key,"secret"),{name:"Passage du MJ",hidden:true,x:.61,y:.43});
  await demo.setDoc(paths.description(map.key),{text:map.name,ambience:"rain"});
  for(let n=0;n<12;n++)await demo.setDoc(paths.pin(map.key,"house-"+n),{
    name:"Bâtiment "+n,kind:"model",model:MODELS[n%6].id,x:.27+(n%6)*.09,y:.32+Math.floor(n/6)*.37,size:1.6});
}
await demo.setDoc(paths.pion(user.uid),{map:"lab-0",x:.32,y:.50,name:"Ailsa",color:"#69dccc"});
function Frame(){
  const state=useSessionState();
  if(state.status!=="signed-in")return null;
  return <div className="shell shell-map is-table"><main className="shell-main"><Outlet/></main></div>;
}
const router=createHashRouter([{path:"/",element:<Frame/>,children:[
  {path:"lieux/:place",element:<PlaceMapPage/>},
  {path:"chronique/:kind?/:id?",element:<ChroniquePage/>},
]}]);
createRoot(document.getElementById("root")!).render(<BackendContext value={demo}><SessionProvider>
  <RouterProvider router={router}/>
</SessionProvider></BackendContext>);
if(params.has("endurance")){
  const status=document.createElement("output");
  status.style.cssText="position:fixed;bottom:0;left:0;z-index:100;background:#101425;color:white;padding:6px;max-width:65vw";
  document.body.append(status);
  let steps=0;
  const samples:string[]=[];
  const measure=()=>{
    const memory=(performance as Performance & {memory?: {usedJSHeapSize:number}}).memory;
    const active=document.querySelectorAll(".pm-models canvas").length;
    if(steps%10===0) samples.push(steps+" / "+(memory?Math.round(memory.usedJSHeapSize/1048576):"?")+" Mio / "+active+" canevas");
    status.textContent=samples.join(" · ");
    if(steps>=120){status.textContent+=" · Terminé";return;}
    steps++;
    void router.navigate("/lieux/lab-"+steps%4);
    setTimeout(measure,1000);
  };
  setTimeout(measure,2000);
}
