// ── screen/director.js ── what the screen is doing right now (state machine), phone input, operator buttons, render loop

// state machine: drift (slow orbit) → nextup (fly to the band on stage) → drift → nextup → drift → overview (whole network) → …
//                any new listener interrupts: arrival (fly in) → match (if ≥ MATCH_MIN) or back to drift
const DUR={drift:16,arrival:4.5,match:10,nextup:9,overview:16};let breaks=0;
let st={mode:'drift',t:0,dur:DUR.drift},queue=[];
function setMode(mode,o={}){if(st.mode==='match')hideMatch();st={mode,t:0,dur:DUR[mode],...o};
 if(mode==='nextup'){boardI=(boardI+1)%NB;st.band=bands[boardI];}
 if(mode==='match')showMatch(st.a,st.b,st.s);
 if(mode==='arrival'){const p=st.p,fw=new V();cam.getWorldDirection(fw);p.item.from=cam.position.clone().addScaledVector(fw,6);p.item.mesh.position.copy(p.item.from);p.item.fly=0;
  st.dir=p.target.clone().sub(p.band.center).normalize().multiplyScalar(.5).add(cam.position.clone().sub(p.target).normalize()).normalize();}}
function advance(){if(queue.length){const p=queue.shift();return setMode('arrival',{p});}
 if(st.mode==='drift')return setMode(++breaks%3===0?'overview':'nextup');setMode('drift');}
// the single entry point for a new listener (phone, auto crowd, demo button)
function arrive(d){const p=addProfile(d);logLine(p);queue.push(p);if(st.mode==='drift'&&queue.length>3&&st.t>6)advance();return p;}// drift (clusters) always runs its full time, longer than arrival+match; only a backlog (>3 waiting) cuts it to 6 s

// phones → screen: check the submission again, place it, tell that phone its #number.
// restoring = it was already in the database when the screen (re)started: add it quietly with its old number.
let nextReal=1;
BUS.onSubmission((raw,restoring)=>{const d=cleanSubmission(raw);if(typeof d==='string'){console.warn('rejected submission:',d,raw);return;}
 const old=Number.isInteger(raw.id)?raw.id:0,id=old||nextReal;nextReal=Math.max(nextReal,id+1);
 const pd={...hydrate(d),real:true,id};
 if(restoring)addProfile(pd);else arrive(pd);
 if(!old)BUS.joined({sid:d.sid,id,nickname:d.age>=18?d.nickname:null,key:raw.key});});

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
let crowdOn=true,crowdT=0;function setCrowd(on){crowdOn=on;const b=document.getElementById('crowd');b.textContent='auto crowd: '+(on?'on':'off');b.classList.toggle('on',on);}
document.getElementById('crowd').onclick=()=>setCrowd(!crowdOn);
// clear fake: removes every demo / auto-crowd listener (and their matches in the marquee + log lines) and turns auto crowd off.
// Real phone listeners stay. Turn auto crowd back on to bring fakes back gradually.
document.getElementById('clearFake').onclick=()=>{setCrowd(false);
 if((st.p&&!st.p.real)||(st.a&&!(st.a.real&&st.b.real)))setMode('drift');queue=queue.filter(p=>p.real);if(cur.item&&!cur.item.profile.real)cur.item=null;
 profiles.filter(p=>!p.real).forEach(removeProfile);
 for(let i=recentM.length-1;i>=0;i--)if(!recentM[i].real)recentM.splice(i,1);annQ=annQ.filter(a=>a.real!==false);bumpTicker();
 document.querySelectorAll('#log .ln:not(.real)').forEach(l=>l.remove());toast('fake listeners cleared · '+profiles.length+' real');};
document.getElementById('demoMatch').onclick=()=>{const o=profiles.find(x=>x.age>=18&&!x.real);if(!o)return;
 arrive({band:o.band,song:o.song,other:o.other,band2:o.band2,song2:o.song2,other2:o.other2,city:o.city,age:o.age,sign:o.sign,social:null,reveal:false});};
// sky: gradients after the macOS "Solar Gradients" wallpapers: 0 night, 1 pre-dawn, 2 dawn, 3 morning, 4 day, 5 sunset.
// The sky follows the real time in TAIWAN (UTC+8, see SKY_TIMES), whatever the show machine's clock zone is.
// Every SKY_VISIT s it visits a dusk sky (sunset, or pre-dawn when it's already sunset) for SKY_HOLD s, then fades back.
// each = colours sampled top→bottom at the SKY_AT stops (%). The fog follows each sky's 45% colour so far diamonds melt into it.
// SKY_DIM: how bright the skies are (1 = as designed, .5 = half). A black layer over the gradients does it; the fog is dimmed to match.
const SKY_DIM=.4,SKY_AT=[0,15,30,45,60,72,82,90,96,100],SKY_HOLD=40,SKY_FADE=10,SKY_VISIT=240,SKIES=[
 ['#000724','#000a2b','#020f33','#091643','#102057','#192e6d','#293d87','#3a509b','#4f63a7','#5c70ac'],
 ['#151635','#181b3c','#212148','#2c2a53','#3c3763','#504872','#6e5d7b','#906e70','#b57e5a','#cf894a'],
 ['#181932','#1d1e3a','#242543','#2e2f4d','#3e3d5c','#535068','#71646f','#927764','#ba8a53','#d49546'],
 ['#29419b','#3047a5','#3851b5','#455fc5','#5972d5','#7488de','#9aa3da','#cbbec0','#f9d29b','#ffda82'],
 ['#2e50cb','#3358d7','#3b61e5','#486ff9','#5a81fe','#7298ff','#95b2fe','#bfcdfc','#ece2d9','#ffedc1'],
 ['#292e6d','#303477','#393d82','#484a90','#605c9f','#8072a5','#a98b9c','#d69c7b','#ffac58','#ffaf42']];
const skyL=SKIES.map(c=>{const d=document.createElement('div');d.className='sk';d.style.transitionDuration=SKY_FADE+'s';
 d.style.background='linear-gradient(180deg,'+c.map((h,i)=>h+' '+SKY_AT[i]+'%').join(',')+')';document.getElementById('sky').append(d);return d;});
// [from Taiwan hour, sky]; before 04:30 = night. December sunrise ≈ 06:30, sunset ≈ 17:10
const SKY_TIMES=[[4.5,1],[5.75,2],[6.75,3],[10,4],[16.25,5],[17.75,0]];
const twHour=()=>{const t=new Date(Date.now()+8*36e5);return t.getUTCHours()+t.getUTCMinutes()/60;};
const baseSky=()=>{const h=twHour();let k=0;for(const [f,i] of SKY_TIMES)if(h>=f)k=i;return k;};
const wantSky=()=>{const b=baseSky();return (Date.now()/1000)%SKY_VISIT<SKY_HOLD?(b===5?1:5):b;};
let skyI=wantSky(),skyAt=0,skyZ=1;const skyFog=new THREE.Color(SKIES[skyI][3]).multiplyScalar(SKY_DIM);skyL[skyI].classList.add('on');
{const dim=document.createElement('div');dim.id='skyDim';dim.style.opacity=1-SKY_DIM;document.getElementById('sky').append(dim);}scene.fog.color.copy(skyFog);
// the next sky fades in on top; the one below is switched off once it is covered
// timed by the clock (not the capped frame dt) so a slow frame rate can't stretch the cycle
function tickSky(dt,now){if(now-skyAt>1000){skyAt=now;const w=wantSky();if(w!==skyI){const prev=skyL[skyI];skyI=w;const nx=skyL[skyI];nx.style.zIndex=++skyZ;nx.classList.add('on');
  setTimeout(()=>{if(prev!==skyL[skyI])prev.classList.remove('on');},SKY_FADE*1000+200);skyFog.set(SKIES[skyI][3]).multiplyScalar(SKY_DIM);}}
 scene.fog.color.lerp(skyBlack?BLACK:skyFog,Math.min(1,dt*3/SKY_FADE));}
// sky: black = plain black background, no gradients / stars (ops button "sky", or the B key). Remembered on this machine.
const BLACK=new THREE.Color(0);let skyBlack=false;
function setBlack(on){skyBlack=on;document.body.classList.toggle('black',on);document.getElementById('skyBtn').textContent='sky: '+(on?'black':'time');try{localStorage.setItem('rnf-sky-black',on?'1':'');}catch(e){}}
try{setBlack(localStorage.getItem('rnf-sky-black')==='1');}catch(e){}
document.getElementById('skyBtn').onclick=()=>setBlack(!skyBlack);
// stars: grainy, misty space over the sky on a canvas at CSS-pixel resolution. Mist is a soft field on a MIST_PX grid; each star
// is a small soft glow whose grain is 1–2px (random per star) and drifts very slowly. Every cell gets a soft haze in proportion
// to its light plus a speckle where the light beats the cell's own fixed random threshold (grain moves with its star, no flicker).
// Stars and patches of mist breathe slowly, each on its own phase, so light swells here while it fades there.
const MIST_PX=2,STAR_N=30,GRAIN=.0015,BREATH=9,STAR_DRIFT=[1,3.5]; // BREATH: seconds per breath (varies per star); STAR_DRIFT: px/s range
const STARS=false; /* stars + mist over the sky: off (too distracting); true brings them back */
const starC=document.createElement('canvas');starC.id='stars';if(!STARS)starC.style.display='none';document.getElementById('sky').append(starC);const starG=starC.getContext('2d');
const SN=Float32Array.from({length:4096},()=>Math.random());
function snoise(x,y){const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),h=(a,b)=>SN[((a&63)<<6)|(b&63)];
 const a=h(xi,yi),b=h(xi+1,yi),c=h(xi,yi+1),d=h(xi+1,yi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
let stars=[],mist=null,mph=null,thr=null,MW=0,MH=0,starImg=null,starLast=-1e9;
const hazeA=(f,th)=>Math.min(200,f*55+(th<f*.6?80+f*70:0))|0, STAR_RGB=0xffe6df; // ABGR #dfe6ff
// one star: a soft round glow on a grid of p×p cells, each cell with its own fixed grain threshold; drifting in a random direction
function makeStar(W,H){const R=2+Math.floor(Math.random()*4),S=2*R+1,k=new Float32Array(S*S),core=.7+Math.random(),a=Math.random()*6.28,sp=STAR_DRIFT[0]+Math.random()*(STAR_DRIFT[1]-STAR_DRIFT[0]);
 for(let y=-R;y<=R;y++)for(let x=-R;x<=R;x++)k[(y+R)*S+x+R]=Math.min(1.2,Math.exp(-(x*x+y*y)/(core*core))*1.2);
 return{x:Math.random()*W,y:Math.random()*H,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,p:1+Math.floor(Math.random()*2),b:.5+Math.random()*.5,ph:Math.random()*6.28,
  w:6.28/(BREATH*(.7+Math.random()*.6)),R,S,k,th:Float32Array.from({length:S*S},()=>Math.random())};}
function sizeStars(){const W=innerWidth,H=innerHeight;starC.width=W;starC.height=H;starImg=starG.createImageData(W,H);MW=Math.ceil(W/MIST_PX);MH=Math.ceil(H/MIST_PX);
 mist=new Float32Array(MW*MH);mph=new Float32Array(MW*MH);thr=Float32Array.from({length:MW*MH},()=>Math.random());
 const blobs=Array.from({length:4},()=>({x:Math.random()*MW,y:MH*(.1+Math.random()*.75),rx:MW*(.15+Math.random()*.2),ry:MH*(.08+Math.random()*.12)}));
 for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){let m=0;for(const c of blobs){const dx=(x-c.x)/c.rx,dy=(y-c.y)/c.ry;m+=Math.exp(-(dx*dx+dy*dy)*1.6);}
   const n=snoise(x*.012,y*.02)*.6+snoise(x*.035,y*.05)*.4;mist[y*MW+x]=Math.max(0,m*(n*1.6-.45))*.09;mph[y*MW+x]=snoise(x*.006+20,y*.009+20)*12.6;}
 stars=Array.from({length:STAR_N},()=>makeStar(W,H));starLast=-1e9;}
sizeStars();addEventListener('resize',sizeStars);
function tickStars(now){if(!STARS||now-starLast<120)return;const dt=Math.min(1,(now-starLast)/1000);starLast=now;
 const W=starC.width,H=starC.height,px=new Uint32Array(starImg.data.buffer),t=now/1000,mw=6.28/(BREATH*1.6),P=MIST_PX;
 for(let my=0;my<MH;my++)for(let mx=0;mx<MW;mx++){const i=my*MW+mx,m=mist[i],a=hazeA(GRAIN+(m&&m*(.55+.45*Math.sin(t*mw+mph[i]))),thr[i]),c=a?(a<<24|STAR_RGB)>>>0:0;
  for(let y=my*P;y<Math.min(H,my*P+P);y++){const o=y*W;for(let x=mx*P;x<Math.min(W,mx*P+P);x++)px[o+x]=c;}}
 for(const s of stars){s.x+=s.vx*dt;s.y+=s.vy*dt;const m=s.R*s.p+2;if(s.x<-m)s.x+=W+2*m;else if(s.x>W+m)s.x-=W+2*m;if(s.y<-m)s.y+=H+2*m;else if(s.y>H+m)s.y-=H+2*m;
  const tw=s.b*(.5+.5*Math.sin(t*s.w+s.ph))**1.5,{R,S,k,th,p}=s,cx=Math.round(s.x),cy=Math.round(s.y);
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){const a=hazeA(k[j*S+i]*tw,th[j*S+i]);if(!a)continue;const c=(a<<24|STAR_RGB)>>>0,x0=cx+(i-R)*p,y0=cy+(j-R)*p;
   for(let y=Math.max(0,y0);y<Math.min(H,y0+p);y++){const o=y*W;for(let x=Math.max(0,x0);x<Math.min(W,x0+p);x++)if(px[o+x]>>>24<a)px[o+x]=c;}}}
 starG.putImageData(starImg,0,0);}
document.getElementById('glassBtn').onclick=e=>{const m=GU.uMode.value=(GU.uMode.value+1)%GLASS.length,sol=isSolid(m);e.target.textContent='diamond: '+GLASS[m];
 items.forEach(it=>{if(!it.mat)return;it.mat.transparent=!sol;it.mat.depthWrite=sol;it.mat.side=sol?THREE.FrontSide:THREE.DoubleSide;it.mat.needsUpdate=true;});};
// operator buttons are hidden on the projection: H shows / hides them, or open the page with ?ops=1. B toggles the black sky.
if(new URLSearchParams(location.search).get('ops')==='1')document.body.classList.add('ops');
addEventListener('keydown',e=>{if(e.key==='ArrowRight')advance();else if((e.key==='b'||e.key==='B')&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))setBlack(!skyBlack);else if((e.key==='h'||e.key==='H')&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))document.body.classList.toggle('ops');});

// render loop: timers → camera → diamonds → lines → detection boxes → browsing cursor
const BOARD=document.getElementById('ticker');let BH=BOARD.offsetHeight;addEventListener('resize',()=>{BH=BOARD.offsetHeight;});
const tanH=Math.tan(25*Math.PI/180),dv=new V(),pv=new V(),camT=new V(),look=new V(),lookT=new V(),tip=document.getElementById('tip');
let focusD=20,T=0,orbit=0,last=performance.now(),cur={x:0,y:0,r:0,a:0,hop:0,item:null};
const prj=o=>{pv.copy(o.mesh.position).project(cam);if(pv.z>1)return null;const dist=cam.position.distanceTo(o.mesh.position);return{x:(pv.x+1)/2*innerWidth,y:(1-pv.y)/2*innerHeight,r:o.rad*o.mesh.scale.x/(dist*2*tanH)*innerHeight*.42,rx:o.rad*o.mesh.scale.x/(dist*2*tanH)*innerHeight*.42};};
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;T+=dt;tickSky(dt,now);tickStars(now);GU.uTime.value=T;GU.uFog.value.copy(scene.fog.color);GU.uNear.value=scene.fog.near;GU.uFar.value=scene.fog.far;st.t+=dt;
 if(st.t>st.dur){if(st.mode==='arrival'){const {o,s}=st.p.age>=18?bestMatch(st.p):{o:null,s:0};if(o&&s>=MATCH_MIN){setMode('match',{a:st.p,b:o,s});}else setMode('drift');}else advance();}
 if(crowdOn&&(crowdT+=dt)>20){crowdT=0;if(queue.length<2)arrive(randomProfile());}
 const m=st.mode,t=st.t;
 // camera
 let hl=null;
 if(m==='drift'||m==='match'){orbit+=dt*(m==='match'?.01:.03);const P=o=>new V(Math.sin(o)*RAD*.95,Math.sin(o*.7)*RAD*.2,Math.cos(o*1.3)*RAD*.95);camT.copy(P(orbit));lookT.copy(P(orbit+.35)).multiplyScalar(.6);}
 if(m==='nextup'){const c=st.band.center;camT.copy(c).addScaledVector(c.clone().normalize(),17);camT.y+=3;lookT.copy(c);hl=st.band;}
 if(m==='arrival'){const p=st.p;camT.copy(p.target).addScaledVector(st.dir,8.5);lookT.copy(p.target);hl=p.band;}
 if(m==='overview'){camT.set(Math.sin(T*.05)*RAD*.6,RAD*.12,RAD*3.1);lookT.copy(HUB);}
 const k=1-Math.exp(-dt*1.6);camT.x+=Math.sin(T*.37)*.3;camT.y+=Math.sin(T*.29)*.2;cam.position.lerp(camT,k);look.lerp(lookT,k);cam.lookAt(look);
 // overview pushes the fog back so the whole network is visible, and brightens the spokes
 {const ov=m==='overview';scene.fog.near=lerp(scene.fog.near,ov?RAD*2.6:RAD*.4,k);scene.fog.far=lerp(scene.fog.far,ov?RAD*5:RAD*2.4,k);sMat.opacity=lerp(sMat.opacity,ov?.28:.14,k);}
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
 {const tr=document.getElementById('trace'),txt=m==='overview'?`overview · ${profiles.length} listeners · ${NB} bands`:hl?`有${hl.profiles.length}位聽眾在聽${hl.mono}`:'';if(tr.textContent!==txt)tr.textContent=txt;}
 R.render(scene,cam);requestAnimationFrame(frame);}
requestAnimationFrame(frame);

// Opt-in local preview, replay by refreshing the screen.
if(BUS.mode==='local'&&new URLSearchParams(location.search).get('preview')==='1'){
 const sample=(nickname,social,sign)=>addProfile({id:nextReal++,sid:'preview-'+sign,nickname,social,reveal:true,real:true,band:bands[0],song:0,age:24+sign,city:sign,sign});
 const a=sample('小雨','@demo_rain',1),b=sample('Kai','@demo_kai',2);
 setMode('match',{a,b,s:score(a,b),dur:30});}
