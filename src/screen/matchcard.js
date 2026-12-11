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
const cardRows=p=>3*picksOf(p).length+5,FORM=1.2,FORM_N=4,FORM_LAG=.35; // FORM: seconds the shape takes to settle; FORM_N: shapes it passes through first; FORM_LAG: right card starts later
// card info tags [background, text]: city white, age black, sign 酸室 yellow or marquee blue: one colour for both cards of a
// match, never the one closest to either card's fill (no yellow on a yellow card, no blue on blue); if both clash, per card
const TAG_CITY=['#fff','#000'],TAG_AGE=['#000','#fff'],TAG_SIGN=[['#faed00','#000'],['#1a3fc4','#fff']],hexRGB=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const signOk=(p,bg)=>{const c=hexRGB(p.band.col),d=hexRGB(bg);return Math.hypot(d[0]-c[0],d[1]-c[1],d[2]-c[2])>130;};
function signTag(a,b){const ok=TAG_SIGN.filter(([bg])=>signOk(a,bg)&&signOk(b,bg));return ok.length?ok[Math.floor(rng(a.id*53+b.id)()*ok.length)]:null;}
const tagsFor=(p,sign)=>[TAG_CITY,TAG_AGE,sign||TAG_SIGN.find(([bg])=>signOk(p,bg))||TAG_SIGN[0]];
function drawCard(cv,p,t=99,lag=0,sign=null){const D=(txt,d,dur)=>decode(txt,(t-d)/(dur||.45)),W=cv.clientWidth,C=7,u=W/C,P=picksOf(p),Rr=cardRows(p),H=u*Rr,dpr=Math.min(2,devicePixelRatio||1);cv.width=W*dpr;cv.height=H*dpr;cv.style.height=H+'px';
 const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);// forming (first FORM s): the shape morphs through FORM_N other random shapes, then settles on its own (and gets its outline)
 const fk=clamp((t-lag)/FORM,0,1),forming=fk<1,S=cardShape(forming?p.id*1000+1+Math.floor(fk*FORM_N):p.id,C,Rr),G=S.g,col=p.band.col,ink=p.band.ink;
 const X=c=>Math.round(c*u),Y=r=>Math.round(r*u),on=(r,c)=>r>=0&&c>=0&&r<Rr&&c<C&&G[r][c];
 g.beginPath();for(let r=0;r<Rr;r++)for(let c=0;c<C;c++)if(G[r][c])g.rect(X(c),Y(r),X(c+1)-X(c),Y(r+1)-Y(r));g.fillStyle=col;g.fill();
 if(!forming){g.beginPath();for(let r=0;r<Rr;r++)for(let c=0;c<C;c++){if(!G[r][c])continue;
  if(!on(r-1,c)){g.moveTo(X(c),Y(r)+.75);g.lineTo(X(c+1),Y(r)+.75);}if(!on(r+1,c)){g.moveTo(X(c),Y(r+1)-.75);g.lineTo(X(c+1),Y(r+1)-.75);}
  if(!on(r,c-1)){g.moveTo(X(c)+.75,Y(r));g.lineTo(X(c)+.75,Y(r+1));}if(!on(r,c+1)){g.moveTo(X(c+1)-.75,Y(r));g.lineTo(X(c+1)-.75,Y(r+1));}}
  g.strokeStyle=ink;g.lineWidth=1.5;g.stroke();}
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
 // city / age / sign as tags, each on its own colour (TAGS: [background, text]) with a thin outline in the card's ink
 {let fs=fsm*1.05;const tx=[cityOf(p.city),p.age+'歲',signOf(p.sign)],gap=()=>fs*.45,pd=()=>fs*.6,tw=()=>{g.font=`400 ${fs}px ${FONT}`;return tx.reduce((s,x)=>s+g.measureText(x).width+2*pd(),0)+2*gap();};
  while(tw()>maxW&&fs>9)fs*=.92;g.font=`400 ${fs}px ${FONT}`;const h=fs*1.7;let x=L,y=Y(Rr-4)+u*.25;
  const TG=tagsFor(p,sign);tx.forEach((s,i)=>{const w=g.measureText(s).width+2*pd();g.beginPath();g.roundRect(x+.5,y+.5,w-1,h-1,h/2);g.fillStyle=TG[i][0];g.fill();g.strokeStyle=ink;g.lineWidth=1;g.stroke();
   g.fillStyle=TG[i][1];g.fillText(D(s,.8+i*.08,.5),x+pd(),y+(h-fs)/2+fs*.04-.5);x+=w+gap();});g.fillStyle=ink;}
 g.font=`700 ${fsm*1.25}px Arial,${FONT}`;g.fillText(D(who(p),1.05,.35),L,Y(Rr-2)+u*.24);}
// pre-rendered tag + info per listener (drawn once, then just scaled each frame — text is the expensive part)
const LS=2.5;function labelOf(p){if(p.lbl)return p.lbl;const c=document.createElement('canvas'),g=c.getContext('2d'),col=p.band.col,l1=songName(p.band,p.song,p.other),l2=p.band.mono,f1=17*LS,f2=13*LS,pad=6*LS; /* tag font sizes (px at full size): song 17, band / info 13 */
 // bolder for legibility over the sky: song 700, band 500; city/age/sign 500 with a dark outline + soft shadow (no fill behind them)
 g.font=`700 ${f1}px Arial,${FONT}`;const w1=g.measureText(l1).width;g.font=`500 ${f2}px Arial,${FONT}`;const w2=g.measureText(l2).width;
 g.font=`500 ${f2}px ${FONT}`;const info=[cityOf(p.city),String(p.age),signOf(p.sign)],wi=Math.max(...info.map(t=>g.measureText(t).width));
 const tw=Math.ceil(Math.max(w1,w2)+pad*2),th=Math.ceil(f1+f2+pad*2+3*LS);c.width=Math.max(tw,Math.ceil(wi+pad*2));c.height=Math.ceil(th+pad+3*f2*1.6);
 g.textBaseline='top';g.fillStyle=col;g.fillRect(0,0,tw,th);g.fillStyle=p.band.ink;g.font=`700 ${f1}px Arial,${FONT}`;g.fillText(l1,pad,pad);g.font=`500 ${f2}px Arial,${FONT}`;g.fillText(l2,pad,pad+f1+3*LS);
 g.font=`500 ${f2}px ${FONT}`;g.lineJoin='round';g.lineWidth=1.6*LS;g.strokeStyle='rgba(0,0,0,.85)';g.shadowColor='rgba(0,0,0,.9)';g.shadowBlur=3*LS;
 info.forEach((t,i)=>g.strokeText(t,pad,th+pad+i*f2*1.6));g.shadowBlur=0;g.fillStyle=col;info.forEach((t,i)=>g.fillText(t,pad,th+pad+i*f2*1.6));return p.lbl={c,th};}
function boxFace(el,p,lag=0,sign=null){ // lag: s the shape morph starts later (so the two cards don't change in sync); sign: tag colour
 el.style.setProperty('--c',p.band.col);el.style.setProperty('--k',p.band.ink);el.innerHTML='<canvas class="cv"></canvas><div class="so"></div>';
 el.querySelector('.so').style.top=((cardRows(p)-3+.15)/cardRows(p)*100)+'%'; /* the handle row, see cardRows */const cv=el.querySelector('canvas'),t0=performance.now();
 const run=()=>{const t=(performance.now()-t0)/1000;drawCard(cv,p,t,lag,sign);if(t<Math.max(1.6,lag+FORM+.05))requestAnimationFrame(run);else drawCard(cv,p,99,0,sign);};run();}
function scramble(el,text,ms=700,delay=0){const t0=performance.now()+delay;const step=()=>{const k=(performance.now()-t0)/ms;el.textContent=decode(text,k);if(k<1)requestAnimationFrame(step);};step();}

// what phones get told about a match: public fields only; handles only when both opted in
function publicMatch(a,b,s){const both=bothReveal(a,b),L=p=>({id:p.id,sid:p.sid,band:p.band.key,song:p.song,other:p.other,band2:p.band2&&p.band2.key,song2:p.song2,other2:p.other2,city:p.city,age:p.age,sign:p.sign,social:both?p.social:null});return{a:L(a),b:L(b),s};}

let mTimers=[];
function showMatch(a,b,s){mTimers.forEach(clearTimeout);mTimers=[];
 if(a.real&&b.real)BUS.publishMatch(publicMatch(a,b,s)); /* only real matches go to phones / the database; demo matches stay on the screen */
 const sg=signTag(a,b);boxFace(document.getElementById('mA'),a,0,sg);boxFace(document.getElementById('mB'),b,FORM_LAG,sg);
 const sp=sharedPicks(a,b),likes=sp.length?sp.map(x=>x.band.mono+' - '+x.name):sharedBands(a,b).map(x=>x.mono);
 scramble(document.getElementById('mWhy'),'你們都喜歡 '+likes.join('、'),900,1300);const pe=document.getElementById('mPct');pe.innerHTML='<small>速配程度</small>0%';
 mEl.classList.add('on');const t0=performance.now();const up=()=>{const k=clamp((performance.now()-t0)/1400,0,1);pe.innerHTML='<small>速配程度</small>'+Math.round(s*ease(k))+'%';if(k<1&&mEl.classList.contains('on'))requestAnimationFrame(up);};mTimers.push(setTimeout(up,500));
 if(bothReveal(a,b))mTimers.push(setTimeout(()=>{[['mA',a],['mB',b]].forEach(([id,p])=>{const so=document.querySelector('#'+id+' .so');so.innerHTML='<small>find me</small><span></span>';scramble(so.querySelector('span'),p.social);});},3000));
 a.twins.push(b);b.twins.push(a);EDGES.push({a:a.item,b:b.item,band:a.band,kind:3});
 const nm=p=>who(p)+(bothReveal(a,b)?' '+esc(p.social):'');
 // 恭喜 #1234 和 #1111 配對成功～你們都喜歡上山的如夢石！速配程度 78% ♡♡♡  (♡ = 78→3, 88→4, 98→5, max 5)
 const liked=sharedPicks(a,b).map(x=>esc(x.band.mono)+'的'+esc(x.name)).join('、')||sharedBands(a,b).map(x=>esc(x.mono)).join('、');
 const hearts='♡'.repeat(clamp(Math.round((s-48)/10),1,5));
 const an=tagged('🎊<span class="c">狂</span><span class="c">賀</span>🎊',`恭喜 <b>${nm(a)}</b> 和 <b>${nm(b)}</b> 配對成功～你們都喜歡${liked}！速配程度 <b>${s}% ${hearts}</b>`,'m');an.real=!!(a.real&&b.real);annQ.unshift(an);bumpTicker();recentM.unshift(an);recentM.length=Math.min(recentM.length,RECENT_MAX);}
function hideMatch(){mTimers.forEach(clearTimeout);mEl.classList.remove('on');}
