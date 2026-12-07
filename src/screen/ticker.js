// ── screen/ticker.js ── announcement marquee 跑馬燈 along the bottom
let boardI=0,annQ=[],fillI=0,tx=innerWidth*.4;const track=document.getElementById('track');
const tagged=(tag,html,cls='')=>({tag,html,cls});
function announce(tag,html,cls=''){annQ.push(tagged(tag,html,cls));}
// rotating lines when nothing new is queued: on stage / up next / archive / bar / info
function filler(){const k=fillI++%5,b=bands[boardI%NB],n=bands[(boardI+1)%NB];
 if(k===0)return tagged('on stage',`${esc(b.mono)}  <i>· ${b.profiles.length} listeners here for them</i>`,'n');
 if(k===1)return tagged('up next',`${esc(n.mono)}`);
 if(k===2)return tagged('archive',`${profiles.length} listeners in the archive  <i>· ${profiles.filter(p=>p.twins.length).length} found their festival twin</i>`);
 if(k===3){const t={};profiles.forEach(q=>{const d=drinkOf(q);t[d]=(t[d]||0)+1;});const top=Object.entries(t).sort((a,b)=>b[1]-a[1]).slice(0,3);return tagged('bar',`${esc(BAR.name)}  `+top.map(([d,n])=>`${DRINKS[d].f.mark} ${DRINKS[d].short} <i>${n}</i>`).join('  ·  ')+'  <i>· most paired drinks tonight</i>');}
 return tagged('info','scan the code  ·  drop your taste into the archive  ·  find your festival twin  <i>掃描加入</i>');}
function fillTicker(){const W=track.parentElement.clientWidth;let guard=0;while(track.scrollWidth+tx<W*1.25&&track.childElementCount<14&&guard++<3){const a=annQ.shift()||filler(),sp=document.createElement('span');sp.className='an '+a.cls;sp.innerHTML=`<em class="tag">${a.tag}</em>${a.html}`;track.appendChild(sp);}}
function tickTicker(dt){tx-=dt*95;const f=track.firstElementChild;if(f&&tx+f.offsetWidth<0){tx+=f.offsetWidth;f.remove();}track.style.transform=`translateX(${tx}px)`;fillTicker();}
// top marquee: SOURROOM menu (both drinks, cold/hot price, foam), intro, credits. Text lives in PROMO (config.js).
// content is written twice and slid left by half its width, so it loops with no gap.
{const items=[`<b>${esc(BAR.name)}</b>`,PROMO.intro&&esc(PROMO.intro),
  ...Object.values(FLAVOURS).map(F=>`<span class="pm-d" style="--fc:${F.col}"><em>${F.n}</em>${esc(F.zh)} <small>${esc(F.en)}</small></span> ${TEMPS.cold.zh} / ${TEMPS.hot.zh} <b>${BAR.price}</b>`),
  `${esc(BAR.foam.zh)} <small>${esc(BAR.foam.en)}</small> <b>${BAR.foam.price}</b>`,
  `${esc(PROMO.credits)} <img class="pm-logo" src="${PROMO.logo}" alt="whnvr"> ${esc(PROMO.handle)}`].filter(Boolean);
 const one=items.map(h=>`<span class="pm">${h}</span>`).join('<span class="pm-sep">✦</span>')+'<span class="pm-sep">✦</span>';
 document.getElementById('promoTrack').innerHTML=one+one;}
// live log, bottom left above the marquee: one short line per arrival, newest at the bottom.
// real phone submissions are bright; auto-crowd / demo lines are dim. Never shows handles.
const LOGMAX=6,logEl=document.getElementById('log'),pad2=n=>String(n).padStart(2,'0');
function logLine(p){const t=new Date(),ln=document.createElement('div');ln.className='ln'+(p.real?' real':'');
 ln.innerHTML=`<i>${pad2(t.getHours())}:${pad2(t.getMinutes())}:${pad2(t.getSeconds())}</i> ${who(p)}  ${esc(cityOf(p.city))} ${p.age}歲 ${signOf(p.sign)}  <b style="color:${p.band.col}">▸</b> ${esc(p.band.mono)} · ${esc(p.band.songs[p.song])}`;
 logEl.append(ln);while(logEl.childElementCount>LOGMAX)logEl.firstElementChild.remove();}
