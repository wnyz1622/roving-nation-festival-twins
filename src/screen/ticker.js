// ── screen/ticker.js ── the two marquees 跑馬燈 (top: SOURROOM menu + credits, bottom: matches only) and the live log
// bottom marquee moves at MARQ pixels per second, the top (promo) one slower at PROMO_MARQ
const MARQ=70,PROMO_MARQ=45;
let boardI=0,annQ=[],fillI=0,tx=innerWidth*.4;const track=document.getElementById('track');
const tagged=(tag,html,cls='')=>({tag,html,cls});
function announce(tag,html,cls=''){annQ.push(tagged(tag,html,cls));}
// bottom marquee = match announcements only. A new match jumps the queue (showMatch); when idle it repeats the latest ones.
const recentM=[],RECENT_MAX=8;
function filler(){return recentM.length?recentM[fillI++%recentM.length]:tagged('festival twins','waiting for the first match  <i>· 等待第一組配對</i>');}
function fillTicker(){const W=track.parentElement.clientWidth;let guard=0;while(track.scrollWidth+tx<W*1.25&&track.childElementCount<14&&guard++<3){const a=annQ.shift()||filler(),sp=document.createElement('span');sp.className='an '+a.cls;sp.innerHTML=`<em class="tag">${a.tag}</em><span class="tx">${a.html}</span>`;track.appendChild(sp);}}
// a new match: drop the lines that haven't scrolled into view yet, so the match comes next
function bumpTicker(){const W=track.parentElement.clientWidth;[...track.children].forEach(c=>{if(c.offsetLeft+tx>W)c.remove();});}
function tickTicker(dt){tx-=dt*MARQ;const f=track.firstElementChild;if(f&&tx+f.offsetWidth<0){tx+=f.offsetWidth;f.remove();}track.style.transform=`translateX(${tx}px)`;fillTicker();}
// top marquee: SOURROOM menu (both drinks, cold/hot price, foam), intro, credits. Text lives in PROMO (config.js).
// content is written twice and slid left by half its width, so it loops with no gap.
{const items=[`<img class="pm-sr" src="${BAR.logo}" alt="${esc(BAR.name)}">${esc(PROMO.intro||'')}`, // logo + intro read as one sentence: 酸室是一間…
  // the menu itself: rows cut from the SOURROOM menu photo (assets/marquee/), laid end to end at full bar height
  // (the two price rows are half as tall on the menu, so they stack: same scale as the flavour rows)
  // one block per flavour: flavour row + cold/hot price + foam
  ...['classic','juniper'].map(k=>`<span class="pm-menu"><img src="assets/marquee/${k}.jpg" alt=""><span class="pm-st"><img src="assets/marquee/price.jpg" alt=""><img src="assets/marquee/foam.jpg" alt=""></span></span>`),
  `${esc(PROMO.credits)} <img class="pm-logo" src="${PROMO.logo}" alt="whnvr"> ${esc(PROMO.handle)}`].filter(Boolean);
 const one=items.map(h=>`<span class="pm">${h}</span>`).join('<span class="pm-sep">✦</span>')+'<span class="pm-sep">✦</span>';
 const pt=document.getElementById('promoTrack');pt.innerHTML=one+one;
 // CSS loop of half the track width at PROMO_MARQ px/s; recomputed once fonts / the logo have loaded (they change the width)
 const dur=()=>{pt.style.animationDuration=(pt.scrollWidth/2/PROMO_MARQ)+'s';};dur();if(document.fonts)document.fonts.ready.then(dur);pt.querySelectorAll('img').forEach(i=>i.addEventListener('load',dur));}
// live log, bottom left above the marquee: one short line per arrival, newest at the bottom.
// real phone submissions are bright; auto-crowd / demo lines are dim. Never shows handles.
const LOGMAX=6,logEl=document.getElementById('log'),pad2=n=>String(n).padStart(2,'0');
function logLine(p){const t=new Date(),ln=document.createElement('div');ln.className='ln'+(p.real?' real':'');
 ln.innerHTML=`<i>${pad2(t.getHours())}:${pad2(t.getMinutes())}:${pad2(t.getSeconds())}</i> ${who(p)}  ${esc(cityOf(p.city))} ${p.age}歲 ${signOf(p.sign)}  <b style="color:${p.band.col}">▸</b> `+picksOf(p).map(x=>`${esc(x.band.mono)} · ${esc(x.name)}`).join('  ＋  ');
 logEl.append(ln);while(logEl.childElementCount>LOGMAX)logEl.firstElementChild.remove();}
