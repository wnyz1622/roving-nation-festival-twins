// ── screen/scene.js ── three.js world: band positions, renderer, diamond material, connection lines
const V=THREE.Vector3;
const RAD=36;
const rdir=r=>{const u=r()*2-1,a=r()*6.283,q=Math.sqrt(1-u*u);return new V(q*Math.cos(a),u*.7,q*Math.sin(a));};
// layout: the festival is the hub at (0,0,0). Bands sit on a disc around it facing the overview camera (+z):
// each day takes a third of the circle, each band a random distance from the hub. Listeners scatter around
// their band (one anchor per song), so every listener has their own spot and bands still cluster.
const HUB=new V(0,0,0);
{const perDay=[0,0,0,0],slot=bands.map(b=>perDay[b.day]++);
 bands.forEach(b=>{b.profiles=[];const q=rng(b.i*7919+11),n=perDay[b.day],k=slot[b.i];
  const ang=((b.day-1)+(k+.5)/n)/3*Math.PI*2+(q()-.5)*.3,r=RAD*(.3+.7*Math.sqrt(q()));
  b.center=new V(Math.cos(ang)*r,Math.sin(ang)*r,(q()-.5)*RAD*.4);b.anchors=[...b.songs,0].map(()=>b.center.clone().addScaledVector(rdir(q),4.5+q()*1.5));});}

// text ring texture: the line repeats around the ring like the reference
function ringTex(text,col='rgba(255,255,255,.95)',h=56,blur=0,scale=1){const c=document.createElement('canvas'),g=c.getContext('2d'),fs=h*.56;g.font=`300 ${fs}px ${FONT}`;
 const unit=text+'    ✦    ';let uw=g.measureText(unit).width+unit.length*2.5;c.width=Math.min(2048,Math.ceil(uw*scale));c.height=Math.ceil(h*scale);
 g.scale(scale,scale);g.font=`300 ${fs}px ${FONT}`;if('letterSpacing' in g)g.letterSpacing='2.5px';if(blur)g.filter=`blur(${blur}px)`;g.fillStyle=col;g.textBaseline='middle';g.fillText(unit,0,h/2);
 const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;t.anisotropy=4;return t;}
const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(255,255,255,.9)');q.addColorStop(.18,'rgba(255,250,235,.35)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,128,128);return new THREE.CanvasTexture(c);})();
const bokehTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),q=g.createRadialGradient(64,64,0,64,64,62);q.addColorStop(0,'rgba(255,255,255,.55)');q.addColorStop(.7,'rgba(255,255,255,.42)');q.addColorStop(.86,'rgba(255,255,255,.6)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,128,128);return new THREE.CanvasTexture(c);})();
function addBokeh(o,color){o.mat.transparent=true;const b=new THREE.Sprite(new THREE.SpriteMaterial({map:bokehTex,color,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));b.scale.setScalar(1.2);o.mesh.add(b);o.bokeh=b;}
const geoCache={};
function bipyr(n,h){const key=n+'_'+h.toFixed(2);if(geoCache[key])return geoCache[key];const P=[],top=[0,h,0],bot=[0,-h*.82,0];
 for(let i=0;i<n;i++){const a0=i/n*6.283,a1=(i+1)/n*6.283,p0=[Math.cos(a0)*.42,0,Math.sin(a0)*.42],p1=[Math.cos(a1)*.42,0,Math.sin(a1)*.42];P.push(...top,...p1,...p0,...bot,...p0,...p1);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.computeVertexNormals();return geoCache[key]=g;}
const ringGeo=new THREE.CylinderGeometry(1,1,.3,72,1,true);
const NSIDES={fire:4,earth:5,air:6,water:3};
function addRing(grp,text,r,spd,col,seed){const q=rng(seed),pivot=new THREE.Group();pivot.rotation.set((q()-.5)*1.1,q()*6.28,(q()-.5)*1.1);
 const mk=(map,op)=>{const m=new THREE.Mesh(ringGeo,new THREE.MeshBasicMaterial({map,transparent:true,opacity:op,side:THREE.DoubleSide,depthWrite:false}));m.scale.setScalar(r);pivot.add(m);return m;};
 const sharp=mk(ringTex(text,col),1),soft=mk(ringTex(text,col,56,5,.45),0);grp.add(pivot);return{pivot,sharp,soft,spd};}

// renderer, camera, lights
const R=new THREE.WebGLRenderer({antialias:true,alpha:true});R.setClearColor(0,0);R.setPixelRatio(Math.min(1.5,devicePixelRatio||1));document.body.prepend(R.domElement);
const scene=new THREE.Scene();scene.fog=new THREE.Fog(0,RAD*.4,RAD*2.4);
const cam=new THREE.PerspectiveCamera(50,1,.1,500);cam.position.set(0,10,RAD*1.6);
const NC=document.getElementById('net'),NX=NC.getContext('2d');
function resize(){const d=Math.min(1.5,devicePixelRatio||1);R.setSize(innerWidth,innerHeight);NC.width=innerWidth*d;NC.height=innerHeight*d;NC.style.width=innerWidth+'px';NC.style.height=innerHeight+'px';NX.setTransform(d,0,0,d,0,0);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();}
addEventListener('resize',resize);resize();
scene.add(new THREE.AmbientLight(0xffffff,.32));const key=new THREE.DirectionalLight(0xffffff,1.05);scene.add(key);const rim=new THREE.DirectionalLight(0xeca237,.35);rim.position.set(0,-1,0);scene.add(rim);
const items=[];
// drift: each item wanders on its own slow path around its home spot (two sine layers per axis, random speeds)
const DRIFT=1.1;
function addItem(o){o.mesh=new THREE.Group();o.mesh.position.copy(o.base);o.ph=Math.random()*6.28;o.dv=Array.from({length:6},()=>.06+Math.random()*.16);o.dp=Array.from({length:6},()=>Math.random()*6.28);o.scale=1;o.rings=o.rings||[];scene.add(o.mesh);items.push(o);return o;}

const glassEnv=(()=>{const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d'),q=g.createLinearGradient(0,0,0,256);
 q.addColorStop(0,'#3a3f48');q.addColorStop(.45,'#0c0d10');q.addColorStop(.55,'#050506');q.addColorStop(1,'#1a1c20');g.fillStyle=q;g.fillRect(0,0,512,256);
 [[70,60,120,26],[300,40,70,18],[420,90,40,110],[180,150,160,10]].forEach(([x,y,w,h])=>{const r=g.createLinearGradient(x,y,x,y+h);r.addColorStop(0,'rgba(255,255,255,0)');r.addColorStop(.5,'rgba(255,255,255,.95)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(x,y,w,h);});
 const t=new THREE.CanvasTexture(c);t.mapping=THREE.EquirectangularReflectionMapping;return t;})();
// diamond material: one small shader, several looks to compare (button: diamond). Facet normals from screen derivatives = crisp cut-gem faces.
const GU={uMode:{value:6},uTime:{value:0},uFog:{value:new THREE.Color(0)},uNear:{value:1},uFar:{value:2}};
const GLASS=['solid','solid colour','crystal','iridescent','frosted','tinted','gradient'];const isSolid=m=>m<2||m===6;
// gradient diamonds: top = star sign, middle = age range, bottom = city
const SIGNCOL=['#ff4b3e','#8bd450','#ffd23f','#9fd3ff','#ff9f1c','#c7e96b','#ffb3c6','#8e44ff','#ff6b35','#3fa66b','#00c2e0','#a78bfa'];
const AGECOL=['#f1faee','#bde0fe','#7fc8f8','#cdb4db','#ff8fab','#f4a261'];
const cityCol=i=>new THREE.Color().setHSL(((i*0.618034)%1),.62,.55);
const glassMat=(tint)=>new THREE.ShaderMaterial({transparent:false,depthWrite:true,side:THREE.FrontSide,extensions:{derivatives:true},
 uniforms:{...GU,uOp:{value:.9},uTint:{value:new THREE.Color(tint||'#ffffff')},uH:{value:1},uGrad:{value:0},uC1:{value:new THREE.Color(1,1,1)},uC2:{value:new THREE.Color(1,1,1)},uC3:{value:new THREE.Color(1,1,1)}},
 vertexShader:`uniform float uH;varying vec3 vW;varying float vD;varying float vT;void main(){vT=clamp((position.y+uH*.82)/(uH*1.82),0.,1.);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mv=viewMatrix*w;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`uniform float uMode,uTime,uOp,uNear,uFar;uniform vec3 uTint,uFog,uC1,uC2,uC3;uniform float uGrad;varying vec3 vW;varying float vD;varying float vT;
 float h(vec3 n){return fract(sin(dot(n,vec3(12.9898,78.233,45.164)))*43758.5453);}
 void main(){vec3 N=normalize(cross(dFdx(vW),dFdy(vW)));vec3 V=normalize(cameraPosition-vW);if(dot(N,V)<0.)N=-N;
  float nv=clamp(dot(N,V),0.,1.),f=pow(1.-nv,2.2),fc=h(floor(N*8.)/8.);
  vec3 L=normalize(vec3(.35,.85,.4));float sp=pow(max(dot(reflect(-L,N),V),0.),70.),sp2=pow(max(dot(reflect(-normalize(vec3(-.6,.2,.7)),N),V),0.),30.)*.4;
  vec3 c;float a;
  if(uMode>5.5){vec3 g=mix(vec3(.93,.9,.84),vT>.5?mix(uC2,uC1,smoothstep(.5,1.,vT)):mix(uC3,uC2,smoothstep(0.,.5,vT)),uGrad);float lam=.45+.55*max(dot(N,L),0.)+.06*fc;c=g*(.3+.7*lam)+sp*.5+f*.1;c=mix(c,uFog,(1.-uOp)*.9);a=1.;}
  else if(uMode<1.5){vec3 base=uMode<.5?vec3(.93,.9,.84):uTint;float lam=.35+.65*max(dot(N,L),0.)+.08*fc;c=base*(.22+.78*lam)+sp*.6+f*.12;c=mix(c,uFog,(1.-uOp)*.9);a=1.;}
  else if(uMode<2.5){c=mix(vec3(.62,.72,.82)*(.12+.25*fc),vec3(.95,.98,1.),f)+sp+sp2;a=.10+.7*f+sp+.12*fc;}
  else if(uMode<3.5){float hu=f*1.6+dot(N,vec3(.4,.7,.2))*1.4+uTime*.06+fc*.3;vec3 rb=.5+.5*cos(6.2832*(hu+vec3(0.,.33,.67)));c=mix(rb*.25,mix(rb,vec3(1.),.25),f+.15*fc)+sp+sp2;a=.22+.68*f+sp;}
  else if(uMode<4.5){c=vec3(.9,.93,.96)*(.5+.4*fc)+f*.35+sp*.5;a=.5+.35*f;}
  else{c=mix(uTint*(.25+.35*fc),mix(uTint,vec3(1.),.55),f)+sp+sp2;a=.28+.62*f+sp;}
  c=mix(c,uFog,smoothstep(uNear,uFar,vD));gl_FragColor=vec4(c,(uMode<1.5||uMode>5.5)?1.:clamp(a,0.,1.)*uOp);}`});
const ageBucket=a=>a<18?0:a<21?1:a<25?2:a<30?3:a<35?4:5;
const GEO={};
// one diamond per listener: sides = sign element, height = age, gradient = sign / age / city
function makeDiamond(p){const el=SIGNS[p.sign][2],h=.62+ageBucket(p.age)*.07;
 const o=addItem({profile:p,band:p.band,size:p.real?1.35:1,rad:.8,hw:.42,hh:h*.91,base:p.target.clone()});
 const gk=NSIDES[el]+'_'+h.toFixed(2);o.mat=glassMat(p.band.col);{const U=o.mat.uniforms;U.uH.value=h;U.uC1.value.set(SIGNCOL[p.sign]);U.uC2.value.set(AGECOL[ageBucket(p.age)]);U.uC3.value.copy(cityCol(p.city));}if(!isSolid(GU.uMode.value)){o.mat.transparent=true;o.mat.depthWrite=false;o.mat.side=THREE.DoubleSide;}o.dia=new THREE.Mesh(GEO[gk]||(GEO[gk]=bipyr(NSIDES[el],h)),o.mat);o.mesh.add(o.dia);return o;}
bands.forEach(b=>{b.item=addItem({band:b,platform:true,size:1,rad:.9,hw:.42,hh:.9,base:b.center.clone()});});
// background star dust
{const n=2200,p=new Float32Array(n*3);for(let i=0;i<n*3;i++)p[i]=(Math.random()-.5)*220;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));scene.add(new THREE.Points(g,new THREE.PointsMaterial({color:0x444444,size:.22})));}

// connection lines (always drawn behind the cards). kind 1 = same band, 2 = same song, 3 = festival twins
const MAXE=4000,eGeo=new THREE.BufferGeometry();eGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(MAXE*6),3));eGeo.setAttribute('color',new THREE.BufferAttribute(new Float32Array(MAXE*6),3));eGeo.setDrawRange(0,0);
const eLines=new THREE.LineSegments(eGeo,new THREE.LineBasicMaterial({vertexColors:true,depthTest:false,depthWrite:false}));eLines.renderOrder=-1;scene.add(eLines);
const EDGES=[];const DIM=new THREE.Color(0x262626),MID=new THREE.Color(0x8a8a8a),HOT=new THREE.Color(0xffffff),TWIN=new THREE.Color(0xfaed00);

// hub + spokes: every listener wired to the centre (the festival), network-map style.
// faint all the time, bright in the overview view (opacity is animated in director.js)
const MAXS=1000,sGeo=new THREE.BufferGeometry();sGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(MAXS*6),3));sGeo.setDrawRange(0,0);
const sMat=new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.035,depthWrite:false});
const spokes=new THREE.LineSegments(sGeo,sMat);spokes.renderOrder=-2;spokes.frustumCulled=false;scene.add(spokes);
