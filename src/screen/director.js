// ── screen/director.js ── what the screen is doing right now (state machine), phone input, operator buttons, render loop

// state machine: drift (slow orbit) → nextup (fly to the band on stage) → drift → nextup → drift → overview (whole network) → …
//                any new listener interrupts: arrival (fly in) → match (if ≥ MATCH_MIN) or back to drift
const DUR={drift:12,arrival:4.5,match:10,nextup:9,overview:16};let breaks=0;
let st={mode:'drift',t:0,dur:DUR.drift},queue=[];
function setMode(mode,o={}){if(st.mode==='match')hideMatch();st={mode,t:0,dur:DUR[mode],...o};
 if(mode==='nextup'){boardI=(boardI+1)%NB;st.band=bands[boardI];announce('on stage',`${esc(st.band.mono)}  <i>· ${st.band.profiles.length} listeners here for them</i>`,'n');}
 if(mode==='match')showMatch(st.a,st.b,st.s);
 if(mode==='overview')announce('overview',`${profiles.length} listeners  <i>· ${NB} bands · all connected to the festival</i>`,'n');
 if(mode==='arrival'){const p=st.p,fw=new V();cam.getWorldDirection(fw);p.item.from=cam.position.clone().addScaledVector(fw,6);p.item.mesh.position.copy(p.item.from);p.item.fly=0;
  st.dir=p.target.clone().sub(p.band.center).normalize().multiplyScalar(.5).add(cam.position.clone().sub(p.target).normalize()).normalize();}}
function advance(){if(queue.length){const p=queue.shift();return setMode('arrival',{p});}
 if(st.mode==='drift')return setMode(++breaks%3===0?'overview':'nextup');setMode('drift');}
// the single entry point for a new listener (phone, auto crowd, demo button)
function arrive(d){const p=addProfile(d);logLine(p);announce('new listener',`${who(p)}  ${esc(p.band.songs[p.song])}  <i>· ${esc(p.band.mono)} · ${esc(cityOf(p.city))}</i>`);queue.push(p);if(st.mode==='drift'&&st.t>1.5)advance();return p;}

// phones → screen: check the submission again, place it, tell that phone its #number.
// restoring = it was already in the database when the screen (re)started: add it quietly with its old number.
let nextReal=1;
BUS.onSubmission((raw,restoring)=>{const d=cleanSubmission(raw);if(typeof d==='string'){console.warn('rejected submission:',d,raw);return;}
 const old=Number.isInteger(raw.id)?raw.id:0,id=old||nextReal;nextReal=Math.max(nextReal,id+1);
 const pd={...d,band:bandByKey(d.band),real:true,id};
 if(restoring)addProfile(pd);else arrive(pd);
 if(!old)BUS.joined({sid:d.sid,id,key:raw.key});});

// operator buttons (top right)
let toastT;function toast(m){const t=document.getElementById('toast');t.textContent=m;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),2800);}
// screen login (Firebase mode): only the screen account may read submissions
{const box=document.getElementById('login'),f=box.querySelector('form'),err=document.getElementById('loginErr');
 BUS.onScreenAuth(ok=>{box.hidden=ok;if(ok)toast(BUS.mode==='firebase'?'connected · live submissions on':'local test mode');});
 f.onsubmit=e=>{e.preventDefault();err.textContent='signing in…';
  BUS.screenLogin(f.email.value.trim(),f.pw.value).then(()=>{err.textContent='';f.pw.value='';}).catch(x=>{err.textContent=x&&x.code==='auth/network-request-failed'?'no internet connection':'wrong email or password';});};}

document.querySelector('#phone iframe').src='submit.html'+(BUS.mode==='local'?'?bus=local':''); /* phone panel uses the same mode as the screen */
document.getElementById('phoneBtn').onclick=e=>{document.getElementById('phone').classList.toggle('hidden');e.target.classList.toggle('on');};
document.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{queue=[];setMode(b.dataset.m);});
let crowdOn=true,crowdT=0;document.getElementById('crowd').onclick=e=>{crowdOn=!crowdOn;e.target.textContent='auto crowd: '+(crowdOn?'on':'off');e.target.classList.toggle('on',crowdOn);};
document.getElementById('demoMatch').onclick=()=>{const o=profiles.find(x=>x.social&&x.age>=18&&!x.real);if(!o)return;
 arrive({band:o.band,song:o.song,city:o.city,age:o.age,sign:o.sign,social:'@demo_listener_you',reveal:true});};
// background: one flat colour (also set as --bg in screen.css); fog uses it too so far diamonds melt into it
const BG=0x29282B;scene.fog.color.setHex(BG);
document.getElementById('glassBtn').onclick=e=>{const m=GU.uMode.value=(GU.uMode.value+1)%GLASS.length,sol=isSolid(m);e.target.textContent='diamond: '+GLASS[m];
 items.forEach(it=>{if(!it.mat)return;it.mat.transparent=!sol;it.mat.depthWrite=sol;it.mat.side=sol?THREE.FrontSide:THREE.DoubleSide;it.mat.needsUpdate=true;});};
addEventListener('keydown',e=>{if(e.key==='ArrowRight')advance();});

// render loop: timers → camera → diamonds → lines → detection boxes → browsing cursor
const BOARD=document.getElementById('ticker');let BH=BOARD.offsetHeight;addEventListener('resize',()=>{BH=BOARD.offsetHeight;});
const tanH=Math.tan(25*Math.PI/180),dv=new V(),pv=new V(),camT=new V(),look=new V(),lookT=new V(),tip=document.getElementById('tip');
let focusD=20,T=0,orbit=0,last=performance.now(),cur={x:0,y:0,r:0,a:0,hop:0,item:null};
const prj=o=>{pv.copy(o.mesh.position).project(cam);if(pv.z>1)return null;const dist=cam.position.distanceTo(o.mesh.position);return{x:(pv.x+1)/2*innerWidth,y:(1-pv.y)/2*innerHeight,r:o.rad*o.mesh.scale.x/(dist*2*tanH)*innerHeight*.42,rx:o.rad*o.mesh.scale.x/(dist*2*tanH)*innerHeight*.42};};
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;T+=dt;GU.uTime.value=T;GU.uFog.value.copy(scene.fog.color);GU.uNear.value=scene.fog.near;GU.uFar.value=scene.fog.far;st.t+=dt;
 if(st.t>st.dur){if(st.mode==='arrival'){const {o,s}=st.p.age>=18?bestMatch(st.p):{o:null,s:0};if(o&&s>=MATCH_MIN){setMode('match',{a:st.p,b:o,s});}else{if(o)announce('nearest',`${who(st.p)} is ${s}% close to ${who(o)}  <i>· ${st.p.band.profiles.length-1} others heading to ${esc(st.p.band.mono)}</i>`);setMode('drift');}}else advance();}
 if(crowdOn&&(crowdT+=dt)>11){crowdT=0;arrive(randomProfile());}
 const m=st.mode,t=st.t;
 // camera
 let hl=null;
 if(m==='drift'||m==='match'){orbit+=dt*(m==='match'?.01:.03);const P=o=>new V(Math.sin(o)*RAD*.95,Math.sin(o*.7)*RAD*.2,Math.cos(o*1.3)*RAD*.95);camT.copy(P(orbit));lookT.copy(P(orbit+.35)).multiplyScalar(.6);}
 if(m==='nextup'){const c=st.band.center;camT.copy(c).addScaledVector(c.clone().normalize(),17);camT.y+=3;lookT.copy(c);hl=st.band;}
 if(m==='arrival'){const p=st.p;camT.copy(p.target).addScaledVector(st.dir,8.5);lookT.copy(p.target);hl=p.band;}
 if(m==='overview'){camT.set(Math.sin(T*.05)*RAD*.6,RAD*.12,RAD*3.1);lookT.copy(HUB);}
 const k=1-Math.exp(-dt*1.6);camT.x+=Math.sin(T*.37)*.3;camT.y+=Math.sin(T*.29)*.2;cam.position.lerp(camT,k);look.lerp(lookT,k);cam.lookAt(look);
 // overview pushes the fog back so the whole network is visible, and brightens the spokes
 {const ov=m==='overview';scene.fog.near=lerp(scene.fog.near,ov?RAD*2.6:RAD*.4,k);scene.fog.far=lerp(scene.fog.far,ov?RAD*5:RAD*2.4,k);sMat.opacity=lerp(sMat.opacity,ov?.2:.035,k);}
 if(m==='drift'&&cur.item)hl=cur.item.band;if(m==='match')hl=st.a.band;
 // depth of field focus: the thing being looked at
 {const ft=m==='arrival'?st.p.item:m==='nextup'?st.band.item:m==='match'?st.a.item:cur.item;const fd=ft?cam.position.distanceTo(ft.mesh.position):cam.position.distanceTo(look);focusD=lerp(focusD,fd,k*2);}
 // diamonds
 for(const it of items){const v=it.dv,p=it.dp,a=it.profile?DRIFT:.3;
  dv.set(it.base.x+(Math.sin(T*v[0]+p[0])+.5*Math.sin(T*v[3]*2.3+p[3]))*a,it.base.y+(Math.sin(T*v[1]+p[1])+.5*Math.sin(T*v[4]*2.1+p[4]))*a,it.base.z+(Math.sin(T*v[2]+p[2])+.5*Math.sin(T*v[5]*1.9+p[5]))*a);
  if(it.fly!=null){it.fly=Math.min(1,it.fly+dt/2.4);it.mesh.position.lerpVectors(it.from,dv,ease(it.fly));if(it.fly>=1)it.fly=null;}else it.mesh.position.copy(dv);
  if(it.dia){it.dia.rotation.x=Math.sin(T*v[1]+p[2])*.25;it.dia.rotation.z=Math.sin(T*v[2]+p[0])*.25;}
  const ts=st.p&&it===st.p.item&&m==='arrival'?2.1:1;/* only a new arrival grows; everything else just drifts */it.scale=lerp(it.scale,ts,k*2);it.mesh.scale.setScalar(it.size*it.scale);if(it.dia)it.dia.rotation.y+=dt*.7;{const d=cam.position.distanceTo(it.mesh.position),z=clamp((d-focusD-2)/11,0,1),zd=clamp((d-focusD-4)/16,0,1);if(it.mat){const op=1-zd*.8,U=it.mat.uniforms;U.uOp.value=op;if(it.profile.twins.length&&U.uGrad.value<1)U.uGrad.value=Math.min(1,U.uGrad.value+dt*.6);it.dia.visible=op>.05;}it.dof=z;}}
 key.position.copy(cam.position).add(new V(4,6,2));tickTicker(dt);
 // lines
 {const P=eGeo.attributes.position.array,C=eGeo.attributes.color.array,n=Math.min(EDGES.length,MAXE);
  for(let i=0;i<n;i++){const e=EDGES[i],A=e.a.mesh.position,B=e.b.mesh.position;P[i*6]=A.x;P[i*6+1]=A.y;P[i*6+2]=A.z;P[i*6+3]=B.x;P[i*6+4]=B.y;P[i*6+5]=B.z;
   const col=e.kind===3?TWIN:e.band===hl?(e.kind===2?HOT:MID):DIM;C[i*6]=C[i*6+3]=col.r;C[i*6+1]=C[i*6+4]=col.g;C[i*6+2]=C[i*6+5]=col.b;}
  eGeo.setDrawRange(0,n*2);eGeo.attributes.position.needsUpdate=true;eGeo.attributes.color.needsUpdate=true;}
 // spokes: hub → every listener
 {const P=sGeo.attributes.position.array;let n=0;for(const p of profiles){if(n>=MAXS)break;const A=p.item.mesh.position;P[n*6]=HUB.x;P[n*6+1]=HUB.y;P[n*6+2]=HUB.z;P[n*6+3]=A.x;P[n*6+4]=A.y;P[n*6+5]=A.z;n++;}
  sGeo.setDrawRange(0,n*2);sGeo.attributes.position.needsUpdate=true;}
 NX.clearRect(0,0,innerWidth,innerHeight);
 // detection boxes: neon frame + filled tag per diamond; far ones (behind focus) fade and drop their text
 {const ppu=innerHeight/(2*tanH),L=[];
  for(const it of items){pv.copy(it.mesh.position).project(cam);if(pv.z>1)continue;const x=(pv.x+1)/2*innerWidth,y=(1-pv.y)/2*innerHeight;
   const d=cam.position.distanceTo(it.mesh.position),k2=ppu/d*it.mesh.scale.x,w=it.hw*k2*1.5+5,h=it.hh*k2*1.12+5;
   if(x+w<0||x-w>innerWidth||y+h<0||y-h>innerHeight-BH)continue;if(!it.profile)continue;const a=Math.max(.22,1-(it.dof||0)*.85);L.push({it,x,y,w,h,a,d});}
  L.sort((p,q)=>q.d-p.d);NX.textBaseline='top';NX.textAlign='left';
  for(const b of L){const it=b.it,c=it.band.col,hot=it===cur.item||(st.p&&it===st.p.item)||(m==='match'&&(it===st.a.item||it===st.b.item));
   NX.globalAlpha=b.a;NX.strokeStyle=c;if(!it.profile)continue;NX.lineWidth=hot?2:1;NX.strokeRect(Math.round(b.x-b.w)+.5,Math.round(b.y-b.h)+.5,Math.round(b.w*2),Math.round(b.h*2));
   // universal format for every box: tag = song (13px) / band (10px); inside = city, age, sign (10px); frame only when too small to read
   const p=it.profile;if(!p)continue;
   const sc=clamp(b.h/80,.42,1);
   if(b.h<9)continue;const L1=labelOf(p),k=sc/LS;NX.drawImage(L1.c,Math.round(b.x-b.w),Math.round(b.y-b.h-L1.th*k),L1.c.width*k,L1.c.height*k);}
  NX.globalAlpha=1;}
 // browsing cursor: which diamond the camera is "reading" during drift / up next
 let want=null;if(m==='drift'||m==='nextup'){cur.hop-=dt;const P=cur.item&&prj(cur.item);if(cur.hop<=0||!P){const pool=(m==='nextup'?st.band.profiles.map(p=>p.item):items).filter(o=>{const q=prj(o);return q&&q.r>8&&q.r<innerHeight*.2&&Math.abs(q.x-innerWidth/2)<innerWidth*.34&&q.y>innerHeight*.12&&q.y<innerHeight-BH-40;});
   if(pool.length){const near=pool.filter(o=>cur.item&&o.band===cur.item.band&&o!==cur.item);const src=near.length&&Math.random()<.6?near:pool;cur.item=src[Math.floor(Math.random()*src.length)];}cur.hop=m==='nextup'?1:1.4;}want=cur.item;}
 const Pq=want&&prj(want);cur.a=lerp(cur.a,Pq?1:0,k*3);
 if(Pq){if(cur.a<.05){cur.x=Pq.x;cur.y=Pq.y;cur.r=Pq.r;cur.rx=Pq.rx;}const kk=1-Math.exp(-dt*4);cur.x=lerp(cur.x,Pq.x,kk);cur.y=lerp(cur.y,Pq.y,kk);cur.r=lerp(cur.r,Pq.r,kk);cur.rx=lerp(cur.rx||0,Pq.rx,kk);}
 tip.style.opacity=0;
 {const tr=document.getElementById('trace'),txt=m==='overview'?`overview · ${profiles.length} listeners · ${NB} bands`:hl?`${hl.mono} · ${hl.profiles.length} listeners`:'';if(tr.textContent!==txt)tr.textContent=txt;}
 R.render(scene,cam);requestAnimationFrame(frame);}
requestAnimationFrame(frame);
