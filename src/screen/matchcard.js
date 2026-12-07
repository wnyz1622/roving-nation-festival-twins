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
function drawCard(cv,p,t=99){const D=(txt,d,dur)=>decode(txt,(t-d)/(dur||.45)),W=cv.clientWidth,C=7,u=W/C,Rr=9,H=u*Rr,dpr=Math.min(2,devicePixelRatio||1);cv.width=W*dpr;cv.height=H*dpr;cv.style.height=H+'px';
 const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);const S=cardShape(p.id,C,Rr),G=S.g,col=p.band.col,ink=p.band.ink;
 const X=c=>Math.round(c*u),Y=r=>Math.round(r*u),on=(r,c)=>r>=0&&c>=0&&r<Rr&&c<C&&G[r][c];
 g.beginPath();for(let r=0;r<Rr;r++)for(let c=0;c<C;c++)if(G[r][c])g.rect(X(c),Y(r),X(c+1)-X(c),Y(r+1)-Y(r));g.fillStyle=col;g.fill();
 g.beginPath();for(let r=0;r<Rr;r++)for(let c=0;c<C;c++){if(!G[r][c])continue;
  if(!on(r-1,c)){g.moveTo(X(c),Y(r)+.75);g.lineTo(X(c+1),Y(r)+.75);}if(!on(r+1,c)){g.moveTo(X(c),Y(r+1)-.75);g.lineTo(X(c+1),Y(r+1)-.75);}
  if(!on(r,c-1)){g.moveTo(X(c)+.75,Y(r));g.lineTo(X(c)+.75,Y(r+1));}if(!on(r,c+1)){g.moveTo(X(c+1)-.75,Y(r));g.lineTo(X(c+1)-.75,Y(r+1));}}
 g.strokeStyle=ink;g.lineWidth=1.5;g.stroke();
 // all text inside the solid block: x from u to W-u, rows 1..Rr-2
 const L=u*1.1,maxW=W-u*2.2,fsm=Math.max(11,u*.36),fit=(t,f,wt)=>{g.font=`${wt} ${f}px Arial,${FONT}`;let x=t;while(g.measureText(x).width>maxW&&x.length>1)x=x.slice(0,-1);return x===t?t:x.slice(0,-1)+'…';};
 g.fillStyle=ink;g.textBaseline='top';
 g.fillText(D(fit(p.band.mono,fsm,400),.25),L,Y(1)+u*.3);
 const song=p.band.songs[p.song];let fs=u*1.2,lines;
 const wrap=()=>{g.font=`500 ${fs}px Arial,${FONT}`;if(g.measureText(song).width<=maxW)return [song];
  const parts=/\s/.test(song)?song.split(/(\s+)/):[...song];let a='',out=[];for(const t of parts){if(g.measureText(a+t).width>maxW&&a){out.push(a.trim());a=t.trimStart();}else a+=t;}out.push(a.trim());return out;};
 for(;;){lines=wrap();if((lines.length<=2&&lines.every(l=>g.measureText(l).width<=maxW))||fs<u*.45)break;fs*=.92;}
 if(lines.length>2){lines=lines.slice(0,2);lines[1]=fit(lines[1]+'…',fs,500);}
 g.font=`500 ${fs}px Arial,${FONT}`;lines.forEach((l,i)=>g.fillText(D(l,.4+i*.15,.6),L,Y(2)+u*.15+i*fs*1.08));
 g.font=`400 ${fsm*1.1}px ${FONT}`;g.fillText(D(`${cityOf(p.city)}    ${p.age}    ${signOf(p.sign)}`,.8,.5),L,Y(5)+u*.25);
 g.font=`400 ${fsm}px Arial,${FONT}`;g.fillText(D(who(p),1.05,.35),L,Y(Rr-2)+u*.3);}
// pre-rendered tag + info per listener (drawn once, then just scaled each frame — text is the expensive part)
const LS=2.5;function labelOf(p){if(p.lbl)return p.lbl;const c=document.createElement('canvas'),g=c.getContext('2d'),col=p.band.col,l1=p.band.songs[p.song],l2=p.band.mono,f1=13*LS,f2=10*LS,pad=5*LS;
 g.font=`500 ${f1}px Arial,${FONT}`;const w1=g.measureText(l1).width;g.font=`400 ${f2}px Arial,${FONT}`;const w2=g.measureText(l2).width;
 g.font=`300 ${f2}px ${FONT}`;const info=[cityOf(p.city),String(p.age),signOf(p.sign)],wi=Math.max(...info.map(t=>g.measureText(t).width));
 const tw=Math.ceil(Math.max(w1,w2)+pad*2),th=Math.ceil(f1+f2+pad*2+3*LS);c.width=Math.max(tw,Math.ceil(wi+pad*2));c.height=Math.ceil(th+pad+3*f2*1.6);
 g.textBaseline='top';g.fillStyle=col;g.fillRect(0,0,tw,th);g.fillStyle='#000';g.font=`500 ${f1}px Arial,${FONT}`;g.fillText(l1,pad,pad);g.font=`400 ${f2}px Arial,${FONT}`;g.fillText(l2,pad,pad+f1+3*LS);
 g.font=`300 ${f2}px ${FONT}`;g.fillStyle=col;info.forEach((t,i)=>g.fillText(t,pad,th+pad+i*f2*1.6));return p.lbl={c,th};}
function boxFace(el,p){el.style.setProperty('--c',p.band.col);el.style.setProperty('--k',p.band.ink);el.innerHTML='<canvas class="cv"></canvas><div class="so"></div>';const cv=el.querySelector('canvas'),t0=performance.now();
 const run=()=>{const t=(performance.now()-t0)/1000;drawCard(cv,p,t);if(t<1.6)requestAnimationFrame(run);else drawCard(cv,p);};run();}
function scramble(el,text,ms=700,delay=0){const t0=performance.now()+delay;const step=()=>{const k=(performance.now()-t0)/ms;el.textContent=decode(text,k);if(k<1)requestAnimationFrame(step);};step();}

// what phones get told about a match: public fields only; handles only when both opted in
function publicMatch(a,b,s){const both=bothReveal(a,b),L=p=>({id:p.id,sid:p.sid,band:p.band.key,song:p.song,city:p.city,age:p.age,sign:p.sign,social:both?p.social:null});return{a:L(a),b:L(b),s};}

let mTimers=[];
function showMatch(a,b,s){mTimers.forEach(clearTimeout);mTimers=[];
 BUS.publishMatch(publicMatch(a,b,s));
 boxFace(document.getElementById('mA'),a);boxFace(document.getElementById('mB'),b);
 scramble(document.getElementById('mWhy'),reasons(a,b).join('  ·  '),900,1300);scramble(document.querySelector('#match .k'),'festival twins · 同頻旅人',600,1100);const pe=document.getElementById('mPct');pe.innerHTML='0%';
 mEl.classList.add('on');const t0=performance.now();const up=()=>{const k=clamp((performance.now()-t0)/1400,0,1);pe.innerHTML=Math.round(s*ease(k))+'%<small>MATCH</small>';if(k<1&&mEl.classList.contains('on'))requestAnimationFrame(up);};mTimers.push(setTimeout(up,500));
 if(bothReveal(a,b))mTimers.push(setTimeout(()=>{[['mA',a],['mB',b]].forEach(([id,p])=>{const so=document.querySelector('#'+id+' .so');so.innerHTML='<small>find me</small><span></span>';scramble(so.querySelector('span'),p.social);});},3000));
 a.twins.push(b);b.twins.push(a);EDGES.push({a:a.item,b:b.item,band:a.band,kind:3});
 const nm=p=>who(p)+(bothReveal(a,b)?' '+esc(p.social):'');
 annQ.unshift(tagged('✦ match',`<b>${nm(a)} × ${nm(b)}  ${s}%</b>  <i>· ${esc(reasons(a,b).join(' · '))} ·</i>  congrats 恭喜配對`,'m'));}
function hideMatch(){mTimers.forEach(clearTimeout);mEl.classList.remove('on');}
