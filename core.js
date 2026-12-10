import {initializeApp} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {getAuth,GoogleAuthProvider,signInWithPopup,onAuthStateChanged,signOut} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {initializeFirestore,persistentLocalCache,persistentMultipleTabManager,collection,doc,setDoc,deleteDoc,onSnapshot} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const app=initializeApp({apiKey:"AIzaSyBhgJ1uPR8cNk0vbqSFcyk7hGc-zl4SOzk",authDomain:"my-personal-apps-d051f.firebaseapp.com",projectId:"my-personal-apps-d051f",storageBucket:"my-personal-apps-d051f.firebasestorage.app",messagingSenderId:"731431662072",appId:"1:731431662072:web:7c7eae7cdf4b273e2b260d"});
const sj=o=>JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.keys(v).sort().reduce((r,x)=>(r[x]=v[x],r),{}):v);

function loginBox(onClick){
 const d=document.createElement('div');
 d.style.cssText='position:fixed;inset:0;z-index:99;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:var(--bg);color:var(--ink);padding:24px;text-align:center';
 d.innerHTML='<div style="font-size:22px;font-weight:700">লগইন করুন</div><div style="color:var(--mut)">আপনার Gmail দিয়ে ঢুকলে সব ডিভাইসে একই হিসাব দেখা যাবে</div><button id="gbtn" class="btn" style="max-width:300px">Gmail দিয়ে লগইন</button><div id="gmsg" style="color:var(--bad);font-size:14px"></div>';
 document.body.appendChild(d);
 d.querySelector('#gbtn').onclick=onClick;
 return {el:d,msg:t=>{d.querySelector('#gmsg').textContent=t}};
}

export function connect({kinds,seed,onData,onStatus}){
 const auth=getAuth(app);
 const db=initializeFirestore(app,{localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})});
 const D={};kinds.forEach(k=>D[k]=[]);
 let col=null,remote=new Map(),unsub=null;
 const lb=loginBox(()=>signInWithPopup(auth,new GoogleAuthProvider()).catch(e=>lb.msg('লগইন হয়নি: '+e.code)));
 lb.el.style.display='none';
 function save(){
  if(!col)return;
  const cur=new Map();
  kinds.forEach(k=>D[k].forEach(x=>cur.set(k+'_'+x.id,{k,v:x})));
  cur.forEach((d,id)=>{const j=sj(d);if(remote.get(id)!==j){remote.set(id,j);setDoc(doc(col,id),d).catch(e=>onStatus('err:'+e.code))}});
  [...remote.keys()].forEach(id=>{if(!cur.has(id)){remote.delete(id);deleteDoc(doc(col,id)).catch(e=>onStatus('err:'+e.code))}});
 }
 let seeded=false;
 onAuthStateChanged(auth,u=>{
  if(unsub){unsub();unsub=null}
  if(!u){col=null;lb.el.style.display='flex';return}
  lb.el.style.display='none';seeded=false;remote=new Map();
  col=collection(db,'users',u.uid,'data');
  unsub=onSnapshot(col,{includeMetadataChanges:true},snap=>{
   const nd={};kinds.forEach(k=>nd[k]=[]);const rm=new Map();
   snap.docs.forEach(d=>{const x=d.data();if(nd[x.k]){rm.set(d.id,sj(x));nd[x.k].push(x.v)}});
   remote=rm;kinds.forEach(k=>D[k]=nd[k]);
   if(!snap.metadata.fromCache&&!seeded){seeded=true;if(seed&&seed(D))save()}
   onData(snap.metadata.fromCache?'cache':'sync',u.email);
  },e=>onStatus('err:'+e.code));
 });
 return {D,save,logout:()=>signOut(auth)};
}
