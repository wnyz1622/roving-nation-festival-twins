// ── screen/matchcard.js ── the big "festival twins" overlay, the per-diamond tags, and sending matches to phones
const mEl=document.getElementById('match');
// match card = stepped fill shape (poster style): skyline silhouette, notches for small labels, big song title over the fill
function cardShape(seed,C,Rr){const q=rng(seed*131+7),g=[];for(let r=0;r<Rr;r++)g.push(new Array(C).fill(1));
 // the inner block (cols 1..C-2, rows 1..Rr-2) always stays solid so every line of text sits on the fill
 for(let c=0;c<C;c++){if(q()<.45)g[0][c]=0;if(q()<.4)g[Rr-1][c]=0;}
 for(const c of [0,C-1]){const a=Math.floor(q()*3),b=Math.floor(q()*3);for(let r=0;r<a;r++)g[r][c]=0;for(let r=0;r<b;r++)g[Rr-1-r][c]=0;if(q()<.5){const k=2+Math.floor(q()*(Rr-4));g[k][c]=0;}}
 return {g,C,R:Rr};}
// decode effect: every glyph flickers random, then locks in left to right
const POOL_L='ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&@*+=/<>',POOL_C='音旅夢風光山海火星雨夜森歌聲月雲野草燈',POOL_K='アイウエオカキクケコサシスセソタチツテト';
const glyph=c=>/\s/.test(c)?c:/[\u3040-\u30ff]/.test(c)?POOL_K[Math.random()*POOL_K.length|0]:/[^\x00-\x7F]/.test(c)?POOL_C[Math.random()*POOL_C.length|0]:POOL_L[Math.random()*POOL_L.length|0];
const decode=(t,k)=>{const a=[...t],n=Math.floor(a.length*clamp(k,0,1));return a.slice(0,n).join('')+a.slice(n).map(glyph).join('');};
// card rows: border · (band, song, song) per pick · city/age/sign · handle (.so) · #number · border  →  3×picks + 5 rows
const cardRows=p=>3*picksOf(p).length+5,FORM=1.2,FORM_B=[14,7,4,2]; // FORM: seconds the outline takes to form; FORM_B: its pixel size per step
function drawCard(cv,p,t=99){const D=(txt,d,dur)=>decode(txt,(t-d)/(dur||.45)),W=cv.clientWidth,C=7,u=W/C,P=picksOf(p),Rr=cardRows(p),H=u*Rr,dpr=Math.min(2,devicePixelRatio||1);cv.width=W*dpr;cv.height=H*dpr;cv.style.height=H+'px';
 const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);const S=cardShape(p.id,C,Rr),G=S.g,col=p.band.col,ink=p.band.ink;
 const X=c=>Math.round(c*u),Y=r=>Math.round(r*u),on=(r,c)=>r>=0&&c>=0&&r<Rr&&c<C&&G[r][c];
 // forming (first FORM s): the outline renders like a coarse-to-fine preview, in FORM_B.length steps of pixel squares
 // (big → small, each step's pattern fixed so it only changes a few times), then settles into the clean line
 const fk=clamp(t/FORM,0,1),forming=fk<1;
 g.beginPath();for(let r=0;r<Rr;r++)for(let c=0;c<C;c++)if(G[r][c])g.rect(X(c),Y(r),X(c+1)-X(c),Y(r+1)-Y(r));g.fillStyle=col;g.fill();
 const segs=[];for(let r=0;r<Rr;r++)for(let c=0;c<C;c++){if(!G[r][c])continue; // [x1,y1,x2,y2,nx,ny]: border segment + outward normal
  if(!on(r-1,c))segs.push([X(c),Y(r),X(c+1),Y(r),0,-1]);if(!on(r+1,c))segs.push([X(c),Y(r+1),X(c+1),Y(r+1),0,1]);
  if(!on(r,c-1))segs.push([X(c),Y(r),X(c),Y(r+1),-1,0]);if(!on(r,c+1))segs.push([X(c+1),Y(r),X(c+1),Y(r+1),1,0]);}
 g.fillStyle=ink;
 if(!forming){g.beginPath();for(const[x1,y1,x2,y2,nx,ny]of segs){const o=-.75;g.moveTo(x1+nx*o,y1+ny*o);g.lineTo(x2+nx*o,y2+ny*o);}g.strokeStyle=ink;g.lineWidth=1.5;g.stroke();}
 else{const st=Math.min(FORM_B.length-1,Math.floor(fk*FORM_B.length)),B=FORM_B[st],q=rng(p.id*97+st*13+1),show=.55+.13*st,sn=v=>Math.floor(v/B)*B;
  for(const[x1,y1,x2,y2,nx,ny]of segs){const len=Math.hypot(x2-x1,y2-y1),n=Math.ceil(len/B);
   for(let i=0;i<n;i++){const keep=q()<show,f=(i+.5)/n;if(!keep)continue;g.fillRect(sn(x1+(x2-x1)*f-(nx?B/2:0)),sn(y1+(y2-y1)*f-(ny?B/2:0)),B,B);}
   if(q()<.25*(1-fk))g.fillRect(sn(x1+(x2-x1)*q()+nx*B*2),sn(y1+(y2-y1)*q()+ny*B*2),B,B);}} // a few stray squares
 // all text inside the solid block with a clear margin: x from 1.35u to W-1.35u (the block starts at 1u), rows 1..Rr-2
 const L=u*1.35,maxW=W-u*2.7,fsm=Math.max(11,u*.32),fit=(t,f,wt)=>{g.font=`${wt} ${f}px Arial,${FONT}`;let x=t;while(g.measureText(x).width>maxW&&x.length>1)x=x.slice(0,-1);return x===t?t:x.slice(0,-1)+'…';};
 g.fillStyle=ink;g.textBaseline='top';
 P.forEach((k,i)=>{const r0=1+i*3;g.font=`400 ${fsm}px Arial,${FONT}`;g.fillText(D(fit(k.band.mono,fsm,400),.25+i*.2),L,Y(r0)+u*.4);
  // song: up to 2 lines, starts at .62u and shrinks until it fits
  const song=k.name;let fs=u*.62,lines;
  const wrap=()=>{g.font=`500 ${fs}px Arial,${FONT}`;if(g.measureText(song).width<=maxW)return [song];
   const parts=/\s/.test(song)?song.split(/(\s+)/):[...song];let a='',out=[];for(const t of parts){if(g.measureText(a+t).width>maxW&&a){out.push(a.trim());a=t.trimStart();}else a+=t;}out.push(a.trim());return out;};
  for(;;){lines=wrap();if((lines.length<=2&&lines.every(l=>g.measureText(l).width<=maxW))||fs<u*.36)break;fs*=.92;}
  if(lines.length>2){lines=lines.slice(0,2);lines[1]=fit(lines[1]+'…',fs,500);}
  g.font=`500 ${fs}px Arial,${FONT}`;lines.forEach((l,j)=>g.fillText(D(l,.4+i*.2+j*.15,.6),L,Y(r0+1)+u*.25+j*fs*1.15));});
 g.font=`400 ${fsm*1.05}px ${FONT}`;g.fillText(D(`${cityOf(p.city)}    ${p.age}    ${signOf(p.sign)}`,.8,.5),L,Y(Rr-4)+u*.35);
 g.font=`400 ${fsm}px Arial,${FONT}`;g.fillText(D(who(p),1.05,.35),L,Y(Rr-2)+u*.3);}
// pre-rendered tag + info per listener (drawn once, then just scaled each frame — text is the expensive part)
const LS=2.5;function labelOf(p){if(p.lbl)return p.lbl;const c=document.createElement('canvas'),g=c.getContext('2d'),col=p.band.col,l1=songName(p.band,p.song,p.other),l2=p.band.mono,f1=13*LS,f2=10*LS,pad=5*LS;
 g.font=`500 ${f1}px Arial,${FONT}`;const w1=g.measureText(l1).width;g.font=`400 ${f2}px Arial,${FONT}`;const w2=g.measureText(l2).width;
 g.font=`300 ${f2}px ${FONT}`;const info=[cityOf(p.city),String(p.age),signOf(p.sign)],wi=Math.max(...info.map(t=>g.measureText(t).width));
 const tw=Math.ceil(Math.max(w1,w2)+pad*2),th=Math.ceil(f1+f2+pad*2+3*LS);c.width=Math.max(tw,Math.ceil(wi+pad*2));c.height=Math.ceil(th+pad+3*f2*1.6);
 g.textBaseline='top';g.fillStyle=col;g.fillRect(0,0,tw,th);g.fillStyle=p.band.ink;g.font=`500 ${f1}px Arial,${FONT}`;g.fillText(l1,pad,pad);g.font=`400 ${f2}px Arial,${FONT}`;g.fillText(l2,pad,pad+f1+3*LS);
 g.font=`300 ${f2}px ${FONT}`;g.fillStyle=col;info.forEach((t,i)=>g.fillText(t,pad,th+pad+i*f2*1.6));return p.lbl={c,th};}
function boxFace(el,p){el.style.setProperty('--c',p.band.col);el.style.setProperty('--k',p.band.ink);el.innerHTML='<canvas class="cv"></canvas><div class="so"></div>';
 el.querySelector('.so').style.top=((cardRows(p)-3+.15)/cardRows(p)*100)+'%'; /* the handle row, see cardRows */const cv=el.querySelector('canvas'),t0=performance.now();
 const run=()=>{const t=(performance.now()-t0)/1000;drawCard(cv,p,t);if(t<1.6)requestAnimationFrame(run);else drawCard(cv,p);};run();}
// irregular stepped bar: clip the element to a rectangle with a few random STEP-px notches along each edge
function stepBar(el,seed,STEP=5){const q=rng(seed),pts=[],n=()=>3+Math.floor(q()*3),xs=k=>Array.from({length:k},(_,i)=>((i+.3+q()*.4)/k*100).toFixed(1));
 let d=0;pts.push(`0 ${STEP}px`);for(const x of xs(n())){pts.push(`${x}% ${d}px`);d=d?0:STEP;pts.push(`${x}% ${d}px`);}pts.push(`100% ${d}px`);
 d=STEP;pts.push(`calc(100% - ${d}px) ${STEP}px`);for(const y of xs(2)){pts.push(`calc(100% - ${d}px) ${y}%`);d=d?0:STEP;pts.push(`calc(100% - ${d}px) ${y}%`);}pts.push(`calc(100% - ${d}px) calc(100% - ${STEP}px)`);
 d=0;pts.push(`100% calc(100% - ${d}px)`);for(const x of xs(n()).reverse()){pts.push(`${x}% calc(100% - ${d}px)`);d=d?0:STEP;pts.push(`${x}% calc(100% - ${d}px)`);}pts.push(`0 calc(100% - ${d}px)`);
 d=STEP;pts.push(`${d}px calc(100% - ${STEP}px)`);for(const y of xs(2).reverse()){pts.push(`${d}px ${y}%`);d=d?0:STEP;pts.push(`${d}px ${y}%`);}
 el.style.clipPath=`polygon(${pts.join(',')})`;}
function scramble(el,text,ms=700,delay=0){const t0=performance.now()+delay;const step=()=>{const k=(performance.now()-t0)/ms;el.textContent=decode(text,k);if(k<1)requestAnimationFrame(step);};step();}

// what phones get told about a match: public fields only; handles only when both opted in
function publicMatch(a,b,s){const both=bothReveal(a,b),L=p=>({id:p.id,sid:p.sid,band:p.band.key,song:p.song,other:p.other,band2:p.band2&&p.band2.key,song2:p.song2,other2:p.other2,city:p.city,age:p.age,sign:p.sign,social:both?p.social:null});return{a:L(a),b:L(b),s};}

let mTimers=[];
function showMatch(a,b,s){mTimers.forEach(clearTimeout);mTimers=[];
 BUS.publishMatch(publicMatch(a,b,s));
 boxFace(document.getElementById('mA'),a);boxFace(document.getElementById('mB'),b);
 const sp=sharedPicks(a,b),likes=sp.length?sp.map(x=>x.band.mono+' '+x.name):sharedBands(a,b).map(x=>x.mono);
 scramble(document.getElementById('mWhy'),'你們都喜歡 '+likes.join('、'),900,1300);stepBar(document.getElementById('mWhy'),a.id*31+b.id);const pe=document.getElementById('mPct');pe.innerHTML='<small>速配程度</small>0%';
 mEl.classList.add('on');const t0=performance.now();const up=()=>{const k=clamp((performance.now()-t0)/1400,0,1);pe.innerHTML='<small>速配程度</small>'+Math.round(s*ease(k))+'%';if(k<1&&mEl.classList.contains('on'))requestAnimationFrame(up);};mTimers.push(setTimeout(up,500));
 if(bothReveal(a,b))mTimers.push(setTimeout(()=>{[['mA',a],['mB',b]].forEach(([id,p])=>{const so=document.querySelector('#'+id+' .so');so.innerHTML='<small>find me</small><span></span>';scramble(so.querySelector('span'),p.social);});},3000));
 a.twins.push(b);b.twins.push(a);EDGES.push({a:a.item,b:b.item,band:a.band,kind:3});
 const nm=p=>who(p)+(bothReveal(a,b)?' '+esc(p.social):'');
 // 恭喜 #1234 和 #1111 配對成功～你們都喜歡上山的如夢石！速配程度 78% ♡♡♡  (♡ = 78→3, 88→4, 98→5, max 5)
 const liked=sharedPicks(a,b).map(x=>esc(x.band.mono)+'的'+esc(x.name)).join('、')||sharedBands(a,b).map(x=>esc(x.mono)).join('、');
 const hearts='♡'.repeat(clamp(Math.round((s-48)/10),1,5));
 const an=tagged('🎊<span class="c">狂</span><span class="c">賀</span>🎊',`恭喜 <b>${nm(a)}</b> 和 <b>${nm(b)}</b> 配對成功～你們都喜歡${liked}！速配程度 <b>${s}% ${hearts}</b>`,'m');annQ.unshift(an);bumpTicker();recentM.unshift(an);recentM.length=Math.min(recentM.length,RECENT_MAX);}
function hideMatch(){mTimers.forEach(clearTimeout);mEl.classList.remove('on');}
