import { initializeApp, deleteApp } from "firebase/app";
import {getFirestore,connectFirestoreEmulator,doc,getDoc,setDoc,collection,getDocs,query,where,or,and,onSnapshot,setLogLevel,terminate} from "firebase/firestore";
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
  await denied(setDoc(doc(alice,"realms/earth/info/fog"),{enabled:false}));
  await setDoc(doc(gm,"pions/npc"),{hidden:true,npc:true});
  await denied(getDoc(doc(bob,"pions/npc")));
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
} finally {
  await Promise.all(apps.map(async ({db,app})=>{await terminate(db);await deleteApp(app);}));
}
