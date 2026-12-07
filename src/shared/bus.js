// ── shared/bus.js ── the ONLY link between phones and the screen.
//
// Right now: LOCAL mode. Uses BroadcastChannel, so it works between tabs / iframes of the
// same browser on the same machine (open index.html in one tab and submit.html in another,
// or use the phone panel on the screen, which is submit.html in an iframe).
//
// To go live, swap the inside of these six functions for Firebase; nothing else in the app
// needs to change. Suggested mapping (Realtime Database):
//   submit(d)          → push(ref(db,'submissions'), d)
//   onSubmission(f)    → onChildAdded(ref(db,'submissions'), s => f(s.val()))      (screen)
//   joined({sid,id})   → set(ref(db,'joined/'+sid), id)                            (screen)
//   onJoined(sid,f)    → onValue(ref(db,'joined/'+sid), s => s.exists() && f({sid,id:s.val()}))
//   publishMatch(m)    → push(ref(db,'matches'), m)                                (screen)
//   onMatch(f)         → onChildAdded(ref(db,'matches'), s => f(s.val()))           (phone)
//
// Message shapes:
//   submission  { sid, day, band:"bandKey", song, city, age, sign, social|null, reveal }   see cleanSubmission()
//   joined      { sid, id }                       the screen gives each submission its #number
//   match       { a:L, b:L, s }   L = { id, sid|null, band:"bandKey", song, city, age, sign, social|null }
//               social is only filled when BOTH listeners opted in (the screen strips it otherwise)
const BUS=(()=>{const ch='BroadcastChannel' in self?new BroadcastChannel('rnf-listener-archive'):null,subs={};
 if(ch)ch.onmessage=e=>{const {type,data}=e.data||{};(subs[type]||[]).forEach(f=>{try{f(data);}catch(err){console.error(err);}});};
 const send=(type,data)=>{if(ch)ch.postMessage({type,data});};
 const on=(type,f)=>{(subs[type]=subs[type]||[]).push(f);};
 return{
  mode:'local',
  // phone → screen
  submit:d=>send('submission',d),
  onSubmission:f=>on('submission',f),
  // screen → the phone that sent it
  joined:d=>send('joined',d),
  onJoined:(sid,f)=>on('joined',d=>{if(d&&d.sid===sid)f(d);}),
  // screen → all phones
  publishMatch:m=>send('match',m),
  onMatch:f=>on('match',f)};})();
const newSid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,10);
