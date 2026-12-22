import { initializeApp, deleteApp } from "firebase/app";
import {getFirestore,connectFirestoreEmulator,doc,getDoc,setDoc,collection,getDocs,query,where,or,and,onSnapshot,setLogLevel,terminate,deleteDoc,disableNetwork,enableNetwork,getDocFromServer} from "firebase/firestore";
import assert from "node:assert/strict";
assert.equal(process.env.FIRESTORE_EMULATOR_HOST,"127.0.0.1:8183");
setLogLevel("error");
const apps=[];
function client(uid,name=uid){
  const app=initializeApp({projectId:"demo-umap"},name);
  const db=getFirestore(app);
  connectFirestoreEmulator(db,"127.0.0.1",8183,uid?{mockUserToken:{sub:uid}}:{});
  apps.push({db,app});
  return db;
}
const gm=client("CU7bYNwcZMcekGHqTFVVOMyZ8kX2"),alice=client("alice"),bob=client("bob"),guest=client(null,"guest"),other=client("alice","tablet");
const denied=promise=>assert.rejects(promise,{code:"permission-denied"});
const audience=uid=>and(where("hidden","==",false),or(where("only","==",[]),where("only","array-contains",uid)));
try {
  if(!process.argv.includes("--map-only")){
  if(process.argv.includes("--restored")){
    assert.equal((await getDoc(doc(alice,"users/alice/chronique/_enquete"))).data()?.theories?.[0].text,"test");
    assert.equal((await getDoc(doc(gm,"journal/secret"))).data()?.hidden,true);
    await denied(getDoc(doc(bob,"journal/secret")));
    console.log("Restoration verified");
  }
  for(const path of ["journal","realms/earth/pins","realms/earth/strokes"]){
    for(const [id,hidden,only] of [["secret",true,[]],["public",false,[]],["personal",false,["alice"]]]){
      await setDoc(doc(gm,path,id),{hidden,only,createdBy:"gm"});
    }
    await denied(getDocs(collection(alice,path)));
    await denied(getDoc(doc(guest,path,"public")));
    await denied(getDoc(doc(alice,path,"secret")));
    await denied(getDoc(doc(bob,path,"personal")));
    await denied(setDoc(doc(alice,path,"secret"),{hidden:false,only:[]}));
    for(const [db,uid,expected] of [[alice,"alice",["personal","public"]],[bob,"bob",["public"]]]){
      const snap=await getDocs(query(collection(db,path),audience(uid)));
      assert.deepEqual(snap.docs.map(d=>d.id).sort(),expected);
    }
    console.log(path,"OK");
  }
  await denied(getDoc(doc(bob,"collab/personal/updates/1")));
  await denied(setDoc(doc(alice,"shared/unlocked"),{list:[]}));
  await denied(setDoc(doc(bob,"shared/maps"),{list:[]}));
  await setDoc(doc(gm,"shared/inks"),{list:{alice:{name:"Alice",color:"#5fd6c2"}}});
  assert.equal((await getDoc(doc(bob,"shared/inks"))).data().list.alice.name,"Alice");
  await denied(setDoc(doc(bob,"shared/inks"),{list:{}}));
  await denied(setDoc(doc(alice,"realms/earth/info/fog"),{enabled:false}));
  await setDoc(doc(gm,"pions/npc"),{hidden:true,npc:true});
  await denied(getDoc(doc(bob,"pions/npc")));
  const npc={hidden:false,npc:true,by:"alice",name:"Libraire",map:"edinburgh",x:.5,y:.5};
  await setDoc(doc(gm,"characters/bob"),{ownerEmail:"bob@test"});
  await setDoc(doc(alice,"pions/libraire"),npc);
  await setDoc(doc(alice,"pions/libraire"),{x:.6},{merge:true});
  await denied(setDoc(doc(bob,"pions/libraire"),{x:.1},{merge:true}));
  await denied(deleteDoc(doc(bob,"pions/libraire")));
  await denied(setDoc(doc(alice,"pions/bob"),npc));
  await denied(setDoc(doc(alice,"pions/faux"),{...npc,by:"bob"}));
  await denied(setDoc(doc(alice,"pions/cache"),{...npc,hidden:true}));
  await denied(setDoc(doc(alice,"pions/npc"),npc));
  await denied(setDoc(doc(guest,"pions/invite"),npc));
  await setDoc(doc(gm,"pions/libraire"),{hidden:true},{merge:true});
  await denied(setDoc(doc(alice,"pions/libraire"),npc));
  await denied(deleteDoc(doc(alice,"pions/libraire")));
  await setDoc(doc(gm,"pions/libraire"),{hidden:false},{merge:true});
  await deleteDoc(doc(alice,"pions/libraire"));
  await setDoc(doc(alice,"journal/libraire"),{kind:"pnj",title:"Libraire",body:"",hidden:false,only:[],createdBy:"alice"});
  await denied(setDoc(doc(alice,"npcs/libraire"),{identity:{name:"Libraire"}}));
  console.log("Player NPCs OK");
  await setDoc(doc(gm,"users/CU7bYNwcZMcekGHqTFVVOMyZ8kX2/journal/_scene"),{pins:["test"]});
  await denied(getDoc(doc(alice,"users/CU7bYNwcZMcekGHqTFVVOMyZ8kX2/journal/_scene")));
  await denied(setDoc(doc(alice,"journal/public"),{only:["alice"]},{merge:true}));
  const note="users/alice/chronique/_enquete";
  await setDoc(doc(alice,note),{theories:[]});
  await denied(getDoc(doc(bob,note)));
  await denied(getDoc(doc(gm,note)));
  await denied(setDoc(doc(bob,note),{}));
  const synced=new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error("sync timeout")),6000);
    const stop=onSnapshot(doc(other,note),snap=>{
      if(snap.data()?.theories?.length===1){clearTimeout(timer);stop();resolve();}
    },reject);
  });
  await setDoc(doc(alice,note),{theories:[{text:"test"}]});
  await synced;
  console.log("Private notes and sync OK");
  await setDoc(doc(alice,"rolls/alice"),{list:[{at:1,dice:[7]}]});
  assert.equal((await getDoc(doc(bob,"rolls/alice"))).data().list.length,1);
  assert.equal((await getDocs(collection(bob,"rolls"))).size,1);
  await denied(getDocs(collection(guest,"rolls")));
  await denied(setDoc(doc(bob,"rolls/alice"),{list:[]}));
  await denied(setDoc(doc(alice,"rolls/alice"),{list:Array(13).fill({at:1})}));
  await denied(setDoc(doc(alice,"rolls/alice"),{list:[],extra:true}));
  console.log("Shared rolls OK");
  await setDoc(doc(gm,"npcs/secret"),{identity:{name:"Secret"},journalId:"x"});
  await denied(getDoc(doc(bob,"npcs/secret")));
  await denied(getDocs(collection(bob,"npcs")));
  await denied(setDoc(doc(bob,"npcs/secret"),{identity:{name:"Bob"}}));
  await denied(deleteDoc(doc(bob,"npcs/secret")));
  await denied(getDoc(doc(guest,"npcs/secret")));
  console.log("NPC sheets GM only OK");
  }
  const camera="realms/edinburgh/info/camera", fog="realms/edinburgh/info/fog";
  const privateNote="users/alice/notes/edinburgh";
  await setDoc(doc(alice,privateNote),{text:"privé",pins:{test:{x:.5,y:.5}}});
  await denied(getDoc(doc(bob,privateNote)));
  await denied(getDoc(doc(gm,privateNote)));
  await denied(setDoc(doc(bob,privateNote),{text:"test"}));
  await denied(setDoc(doc(alice,camera),{at:0}));
  await denied(getDoc(doc(guest,camera)));
  const starts=[];
  const watch=(db,path,ready)=>new Promise((resolve,reject)=>{
    let started;starts.push(new Promise(done=>{started=done;}));
    const timer=setTimeout(()=>{unsub();reject(Error("Délai dépassé "+path));},8000);
    const unsub=onSnapshot(doc(db,path),{includeMetadataChanges:true},snap=>{
      if(snap.metadata.fromCache)return;
      started();
      if(!ready(snap.data()))return;
      clearTimeout(timer);
      unsub();
      resolve();
    },error=>{clearTimeout(timer);reject(error);});
  });
  const at=Date.now();
  const players=[alice,bob];
  const both=Promise.all(players.map(db=>watch(db,camera,data=>data?.at===at && data.view.zoom===2)));
  await Promise.all(starts);
  await setDoc(doc(gm,camera),{at,view:{x:120,y:220,zoom:2,key:null},pointer:null});
  await both;
  const initial={enabled:true,reveals:[{w:90,p:[80,100,140,110]}]};
  await setDoc(doc(gm,fog),initial);
  assert.deepEqual((await getDocFromServer(doc(bob,fog))).data(),initial);
  await disableNetwork(bob);
  const covered={enabled:true,reveals:[...initial.reveals,{w:40,p:[90,100],cover:true}]};
  await setDoc(doc(gm,fog),covered);
  assert.deepEqual((await getDocFromServer(doc(alice,fog))).data(),covered);
  await enableNetwork(bob);
  assert.deepEqual((await getDocFromServer(doc(bob,fog))).data(),covered);
  const stopped=Promise.all(players.map(db=>watch(db,camera,data=>data===undefined)));
  await Promise.all(starts);
  await deleteDoc(doc(gm,camera));
  await stopped;
  console.log("Camera, fog after reconnect and private map notes OK");
} finally {
  await Promise.all(apps.map(async ({db,app})=>{await terminate(db);await deleteApp(app);}));
}
