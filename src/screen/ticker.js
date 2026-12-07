// ── screen/ticker.js ── announcement marquee 跑馬燈 along the bottom, plus the QR placeholder
let boardI=0,annQ=[],fillI=0,tx=innerWidth*.4;const track=document.getElementById('track');
const tagged=(tag,html,cls='')=>({tag,html,cls});
function announce(tag,html,cls=''){annQ.push(tagged(tag,html,cls));}
// rotating lines when nothing new is queued: on stage / up next / archive / bar / info
function filler(){const k=fillI++%5,b=bands[boardI%NB],n=bands[(boardI+1)%NB];
 if(k===0)return tagged('on stage',`${esc(b.mono)}  <i>· ${b.profiles.length} listeners here for them</i>`,'n');
 if(k===1)return tagged('up next',`${esc(n.mono)}`);
 if(k===2)return tagged('archive',`${profiles.length} listeners in the archive  <i>· ${profiles.filter(p=>p.twins.length).length} found their festival twin</i>`);
 if(k===3){const t={};profiles.forEach(q=>{const d=drinkOf(q);t[d]=(t[d]||0)+1;});const top=Object.entries(t).sort((a,b)=>b[1]-a[1]).slice(0,3);return tagged('bar',`${esc(BAR.name)}  `+top.map(([d,n])=>`${DRINKS[d].f.mark} ${DRINKS[d].short} <i>${n}</i>`).join('  ·  ')+'  <i>· most paired drinks tonight</i>');}
 return tagged('info','scan the code  ·  drop your taste into the archive  ·  find your festival twin  <i>掃描加入 · 找到同頻旅人</i>');}
function fillTicker(){const W=track.parentElement.clientWidth;let guard=0;while(track.scrollWidth+tx<W*1.25&&track.childElementCount<14&&guard++<3){const a=annQ.shift()||filler(),sp=document.createElement('span');sp.className='an '+a.cls;sp.innerHTML=`<em class="tag">${a.tag}</em>${a.html}`;track.appendChild(sp);}}
function tickTicker(dt){tx-=dt*95;const f=track.firstElementChild;if(f&&tx+f.offsetWidth<0){tx+=f.offsetWidth;f.remove();}track.style.transform=`translateX(${tx}px)`;fillTicker();}
// placeholder QR pattern (swap for a real QR of the submit.html URL)
document.getElementById('qrc').innerHTML=Array.from({length:81},()=>`<i class="${Math.random()<.45?'o':''}"></i>`).join('');
