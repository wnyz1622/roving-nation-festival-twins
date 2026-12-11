// ── screen/director.js ── what the screen is doing right now (state machine), phone input, operator buttons, render loop

// state machine: drift (slow orbit) → nextup (fly to the band on stage) → drift → nextup → drift → overview (whole network) → …
//                any new listener interrupts: arrival (fly in) → match (if ≥ MATCH_MIN) or back to drift
const DUR={drift:12,arrival:4.5,match:10,nextup:9,overview:16};let breaks=0;
let st={mode:'drift',t:0,dur:DUR.drift},queue=[];
function setMode(mode,o={}){if(st.mode==='match')hideMatch();st={mode,t:0,dur:DUR[mode],...o};
 if(mode==='nextup'){boardI=(boardI+1)%NB;st.band=bands[boardI];}
 if(mode==='match')showMatch(st.a,st.b,st.s);
 if(mode==='arrival'){const p=st.p,fw=new V();cam.getWorldDirection(fw);p.item.from=cam.position.clone().addScaledVector(fw,6);p.item.mesh.position.copy(p.item.from);p.item.fly=0;
  st.dir=p.target.clone().sub(p.band.center).normalize().multiplyScalar(.5).add(cam.position.clone().sub(p.target).normalize()).normalize();}}
function advance(){if(queue.length){const p=queue.shift();return setMode('arrival',{p});}
 if(st.mode==='drift')return setMode(++breaks%3===0?'overview':'nextup');setMode('drift');}
// the single entry point for a new listener (phone, auto crowd, demo button)
function arrive(d){const p=addProfile(d);logLine(p);queue.push(p);if(st.mode==='drift'&&st.t>1.5)advance();return p;}

// phones → screen: check the submission again, place it, tell that phone its #number.
// restoring = it was already in the database when the screen (re)started: add it quietly with its old number.
let nextReal=1;
BUS.onSubmission((raw,restoring)=>{const d=cleanSubmission(raw);if(typeof d==='string'){console.warn('rejected submission:',d,raw);return;}
 const old=Number.isInteger(raw.id)?raw.id:0,id=old||nextReal;nextReal=Math.max(nextReal,id+1);
 const pd={...hydrate(d),real:true,id};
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
 arrive({band:o.band,song:o.song,other:o.other,band2:o.band2,song2:o.song2,other2:o.other2,city:o.city,age:o.age,sign:o.sign,social:'@demo_listener_you',reveal:true});};
// sky: gradients after the macOS "Solar Gradients" wallpapers, cross-fading in a day cycle (night → pre-dawn → dawn → morning → day → sunset).
// each = colours sampled top→bottom at the SKY_AT stops (%). The fog follows each sky's 45% colour so far diamonds melt into it.
const SKY_AT=[0,15,30,45,60,72,82,90,96,100],SKY_HOLD=40,SKY_FADE=10,SKIES=[
 ['#000724','#000a2b','#020f33','#091643','#102057','#192e6d','#293d87','#3a509b','#4f63a7','#5c70ac'],
 ['#151635','#181b3c','#212148','#2c2a53','#3c3763','#504872','#6e5d7b','#906e70','#b57e5a','#cf894a'],
 ['#181932','#1d1e3a','#242543','#2e2f4d','#3e3d5c','#535068','#71646f','#927764','#ba8a53','#d49546'],
 ['#29419b','#3047a5','#3851b5','#455fc5','#5972d5','#7488de','#9aa3da','#cbbec0','#f9d29b','#ffda82'],
 ['#2e50cb','#3358d7','#3b61e5','#486ff9','#5a81fe','#7298ff','#95b2fe','#bfcdfc','#ece2d9','#ffedc1'],
 ['#292e6d','#303477','#393d82','#484a90','#605c9f','#8072a5','#a98b9c','#d69c7b','#ffac58','#ffaf42']];
const skyL=SKIES.map(c=>{const d=document.createElement('div');d.className='sk';d.style.transitionDuration=SKY_FADE+'s';
 d.style.background='linear-gradient(180deg,'+c.map((h,i)=>h+' '+SKY_AT[i]+'%').join(',')+')';document.getElementById('sky').append(d);return d;});
let skyI=0,skyAt=performance.now(),skyZ=1;const skyFog=new THREE.Color(SKIES[0][3]);skyL[0].classList.add('on');scene.fog.color.copy(skyFog);
// the next sky fades in on top; the one below is switched off once it is covered
// timed by the clock (not the capped frame dt) so a slow frame rate can't stretch the cycle
function tickSky(dt,now){if(now-skyAt>SKY_HOLD*1000){skyAt=now;const prev=skyL[skyI];skyI=(skyI+1)%SKIES.length;const nx=skyL[skyI];nx.style.zIndex=++skyZ;nx.classList.add('on');
  setTimeout(()=>prev.classList.remove('on'),SKY_FADE*1000+200);skyFog.set(SKIES[skyI][3]);}
 scene.fog.color.lerp(skyFog,Math.min(1,dt*3/SKY_FADE));}
// stars: grainy, misty space over the sky on a low-res canvas (STAR_PX) scaled up without smoothing. A light field is built
// from soft mist clouds, many small glows and a few big 4-point sparkles (some with a long thin streak); each frame every pixel
// gets a soft haze in proportion to its light plus a speckle with that probability, so glows are made of random speckle that shimmers like film grain.
const STAR_PX=2,STAR_N=110,SPARK_N=6,GRAIN=.005;
const starC=document.createElement('canvas');starC.id='stars';document.getElementById('sky').append(starC);const starG=starC.getContext('2d');
const SN=Float32Array.from({length:4096},()=>Math.random());
function snoise(x,y){const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),h=(a,b)=>SN[((a&63)<<6)|(b&63)];
 const a=h(xi,yi),b=h(xi+1,yi),c=h(xi,yi+1),d=h(xi+1,yi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
let stars=[],mist=null,field=null,starImg=null,starLast=-1e9;
// one star's light as a small kernel: core glow + (sparkles) rotated 4-point arms, and sometimes a long vertical streak
function stamp(big){const R=big?45+Math.floor(Math.random()*45):2+Math.floor(Math.random()*4),S=2*R+1,k=new Float32Array(S*S),rot=big?Math.random()*.8-.4:0,
  cs=Math.cos(rot),sn=Math.sin(rot),streak=big&&Math.random()<.45,core=big?4+Math.random()*4:.7+Math.random()*1;
 for(let y=-R;y<=R;y++)for(let x=-R;x<=R;x++){const u=x*cs-y*sn,v=x*sn+y*cs,d2=x*x+y*y;let i=Math.exp(-d2/(core*core))*1.2+(big?.3*Math.exp(-Math.sqrt(d2)/(R*.22)):0);
   if(big){const au=Math.abs(u),av=Math.abs(v);i+=Math.exp(-av/(1+au*.09))*Math.exp(-au/(R*.35))+Math.exp(-au/(1+av*.09))*Math.exp(-av/(R*.35));
    if(streak&&Math.abs(x)<1)i+=.45*Math.exp(-Math.abs(y)/(R*.9));}
   k[(y+R)*S+x+R]=Math.min(1.2,i)*(1-d2/((R+1)*(R+1))>0?1:0);}
 return{R,S,k};}
function sizeStars(){const W=Math.ceil(innerWidth/STAR_PX),H=Math.ceil(innerHeight/STAR_PX);starC.width=W;starC.height=H;starImg=starG.createImageData(W,H);
 mist=new Float32Array(W*H);field=new Float32Array(W*H);const blobs=Array.from({length:4},()=>({x:Math.random()*W,y:H*(.1+Math.random()*.75),rx:W*(.15+Math.random()*.2),ry:H*(.08+Math.random()*.12)}));
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let m=0;for(const c of blobs){const dx=(x-c.x)/c.rx,dy=(y-c.y)/c.ry;m+=Math.exp(-(dx*dx+dy*dy)*1.6);}
   const n=snoise(x*.012,y*.02)*.6+snoise(x*.035,y*.05)*.4;mist[y*W+x]=GRAIN+Math.max(0,m*(n*1.6-.45))*.22;}
 stars=Array.from({length:STAR_N+SPARK_N},(_,i)=>({x:Math.floor(Math.random()*W),y:Math.floor(Math.random()*H),ph:Math.random()*6.28,sp:.4+Math.random()*1.4,b:.5+Math.random()*.5,...stamp(i<SPARK_N)}));starLast=-1e9;}
sizeStars();addEventListener('resize',sizeStars);
function tickStars(now){if(now-starLast<110)return;starLast=now;const W=starC.width,H=starC.height,px=new Uint32Array(starImg.data.buffer),t=now/1000;field.set(mist);
 for(const s of stars){const tw=s.b*(.65+.35*Math.sin(t*s.sp+s.ph)),{R,S,k}=s;
  for(let j=0;j<S;j++){const y=s.y+j-R;if(y<0||y>=H)continue;const o=y*W,ko=j*S;for(let i=0;i<S;i++){const x=s.x+i-R;if(x>=0&&x<W)field[o+x]+=k[ko+i]*tw;}}}
 for(let i=0;i<px.length;i++){const f=field[i];const a=Math.min(255,f*90+(Math.random()<f*.85?120+f*90:0))|0;px[i]=a?(a<<24|0xffe6df)>>>0:0;} // ABGR #dfe6ff: soft haze (f*90) + random speckle
 starG.putImageData(starImg,0,0);}
document.getElementById('glassBtn').onclick=e=>{const m=GU.uMode.value=(GU.uMode.value+1)%GLASS.length,sol=isSolid(m);e.target.textContent='diamond: '+GLASS[m];
 items.forEach(it=>{if(!it.mat)return;it.mat.transparent=!sol;it.mat.depthWrite=sol;it.mat.side=sol?THREE.FrontSide:THREE.DoubleSide;it.mat.needsUpdate=true;});};
// operator buttons are hidden on the projection: H shows / hides them, or open the page with ?ops=1
if(new URLSearchParams(location.search).get('ops')==='1')document.body.classList.add('ops');
addEventListener('keydown',e=>{if(e.key==='ArrowRight')advance();else if((e.key==='h'||e.key==='H')&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))document.body.classList.toggle('ops');});

// render loop: timers → camera → diamonds → lines → detection boxes → browsing cursor
const BOARD=document.getElementById('ticker');let BH=BOARD.offsetHeight;addEventListener('resize',()=>{BH=BOARD.offsetHeight;});
const tanH=Math.tan(25*Math.PI/180),dv=new V(),pv=new V(),camT=new V(),look=new V(),lookT=new V(),tip=document.getElementById('tip');
let focusD=20,T=0,orbit=0,last=performance.now(),cur={x:0,y:0,r:0,a:0,hop:0,item:null};
const prj=o=>{pv.copy(o.mesh.position).project(cam);if(pv.z>1)return null;const dist=cam.position.distanceTo(o.mesh.position);return{x:(pv.x+1)/2*innerWidth,y:(1-pv.y)/2*innerHeight,r:o.rad*o.mesh.scale.x/(dist*2*tanH)*innerHeight*.42,rx:o.rad*o.mesh.scale.x/(dist*2*tanH)*innerHeight*.42};};
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;T+=dt;tickSky(dt,now);tickStars(now);GU.uTime.value=T;GU.uFog.value.copy(scene.fog.color);GU.uNear.value=scene.fog.near;GU.uFar.value=scene.fog.far;st.t+=dt;
 if(st.t>st.dur){if(st.mode==='arrival'){const {o,s}=st.p.age>=18?bestMatch(st.p):{o:null,s:0};if(o&&s>=MATCH_MIN){setMode('match',{a:st.p,b:o,s});}else setMode('drift');}else advance();}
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
