// ── shared/bus.js ── the ONLY link between phones and the screen.
//
// Two modes, same API:
//   firebase  (default when the Firebase SDK loaded): phones and screen on any device, anywhere.
//   local     (add ?bus=local to the URL, or automatic if the SDK can't load): BroadcastChannel between
//             tabs / iframes of one browser — for testing without touching the real database.
//
// Firebase Realtime Database layout (security rules: database.rules.json):
//   submissions/{key}  { sid, day, band:"bandKey", song, city, age, sign, social?, reveal, uid, ts, id? }
//                      written by a phone (anonymous login), readable ONLY by the screen account.
//                      The screen adds id (the listener's #number) once it has placed them.
//   joined/{sid}       id — the #number, so the phone that sent sid can show it
//   matches/{key}      { a:L, b:L, s, ts }  L = { id, sid?, band, song, city, age, sign, social? }
//                      public: social is only present when BOTH listeners opted in (the screen strips it)
//   last/{uid}         time of that phone's last submission (rules allow one per 15 s)
//
// API
//   mode                          'firebase' | 'local'
//   submit(d) → Promise           phone: send a cleaned submission
//   onSubmission(f(raw,restoring)) screen: every submission; restoring=true for ones already there at start-up
//   joined({sid,id,key})          screen: give a submission its #number
//   onJoined(sid, f({sid,id}))    phone: hear its #number
//   publishMatch(m)               screen: announce a match (public fields only, see publicMatch)
//   onMatch(f(m))                 phone: every match (Firebase: including earlier ones tonight)
//   screenLogin(email,pw) → Promise, onScreenAuth(f(signedIn))   screen login box
const BUS=(()=>{
 const qs=new URLSearchParams(location.search);
 const role=document.documentElement.dataset.role||'phone';
 const canFirebase=qs.get('bus')!=='local'&&typeof firebase!=='undefined'&&typeof FIREBASE_CONFIG!=='undefined'&&!!FIREBASE_CONFIG.apiKey;
 return canFirebase?firebaseBus():localBus();

 function localBus(){const ch='BroadcastChannel' in self?new BroadcastChannel('rnf-listener-archive'):null,subs={};
  if(ch)ch.onmessage=e=>{const {type,data}=e.data||{};(subs[type]||[]).forEach(f=>{try{f(data);}catch(err){console.error(err);}});};
  const send=(type,data)=>{if(ch)ch.postMessage({type,data});};
  const on=(type,f)=>{(subs[type]=subs[type]||[]).push(f);};
  const listeners=[],history=[];
  if(role==='screen')on('lookup',target=>send('snapshot',{target,listeners,history}));
  return{mode:'local',
   submit:d=>{send('submission',d);return Promise.resolve();},
   onSubmission:f=>on('submission',d=>f(d,false)),
   joined:({sid,id,nickname})=>{send('joined',{sid,id});if(nickname){listeners.push({id,nickname});send('listener',{id,nickname});}},
   onListener:f=>{const target=newSid();on('listener',f);on('snapshot',s=>{if(s.target===target){s.listeners.forEach(f);s.history.forEach(m=>(subs.match||[]).forEach(fn=>fn(m)));}});send('lookup',target);},
   onJoined:(sid,f)=>on('joined',d=>{if(d&&d.sid===sid)f(d);}),
   publishMatch:m=>{history.push(m);send('match',m);},
   onMatch:f=>on('match',f),
   screenLogin:()=>Promise.resolve(),onScreenAuth:f=>f(true)};}

 function firebaseBus(){
  // separate app name per role = separate login per role, even when the phone page runs inside the screen page
  const app=firebase.initializeApp(FIREBASE_CONFIG,role),auth=app.auth(),db=app.database(),TS=firebase.database.ServerValue.TIMESTAMP;
  let user=null,known=false;const waiting=[],authSubs=[];
  const signedIn=()=>user?Promise.resolve(user):new Promise(r=>waiting.push(r));
  auth.onAuthStateChanged(u=>{user=u;known=true;authSubs.forEach(f=>f(!!u));
   if(u)waiting.splice(0).forEach(r=>r(u));
   else if(role==='phone')auth.signInAnonymously().catch(e=>console.error('anonymous sign-in failed',e));});
  const fail=what=>e=>console.error(what,e&&e.code||e);
  return{mode:'firebase',
   submit:d=>signedIn().then(u=>{const key=db.ref('submissions').push().key,rec={...d,uid:u.uid,ts:TS};if(!rec.social)delete rec.social;
    return db.ref().update({['submissions/'+key]:rec,['last/'+u.uid]:TS});}),
   onSubmission:f=>signedIn().then(()=>{const ref=db.ref('submissions');
    // everything already there is restored silently, then only new children count as arrivals
    ref.once('value').then(snap=>{const seen=new Set();snap.forEach(c=>{seen.add(c.key);f({...c.val(),key:c.key},true);});
     ref.on('child_added',c=>{if(seen.has(c.key))return;seen.add(c.key);f({...c.val(),key:c.key},false);},fail('submissions listener'));},fail('submissions read'));}),
   onListener:f=>signedIn().then(()=>db.ref('listeners').on('child_added',s=>f(s.val()),fail('listener read'))),
   joined:({sid,id,key,nickname})=>db.ref().update({...(nickname?{['listeners/'+id]:{id,nickname}}:{}),['submissions/'+key+'/id']:id,['joined/'+sid]:id}).catch(fail('joined write')),
   onJoined:(sid,f)=>signedIn().then(()=>db.ref('joined/'+sid).on('value',s=>{if(s.exists())f({sid,id:s.val()});},fail('joined read'))),
   publishMatch:m=>{const clean=JSON.parse(JSON.stringify(m,(k,v)=>v===null?undefined:v));db.ref('matches').push({...clean,ts:TS}).catch(fail('match write'));},
   onMatch:f=>signedIn().then(()=>db.ref('matches').on('child_added',s=>f(s.val()),fail('matches read'))),
   screenLogin:(email,pw)=>auth.signInWithEmailAndPassword(email,pw),
   onScreenAuth:f=>{authSubs.push(f);if(known)f(!!user);}};}
})();
const newSid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,10);
