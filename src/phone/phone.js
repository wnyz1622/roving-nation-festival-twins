// ── phone/phone.js ── the audience page: form → send → portal (your number, your drink, your matches)
// URL: submit.html?day=1|2|3 locks the form to that day (one QR per day). No ?day= → day tabs, today preselected.
const ph=document.getElementById('phBody');
const todayDay=()=>{const n=new Date(),d=n.getMonth()===11?n.getDate()-10:0;return d>=1&&d<=3?d:1;};
const LOCKED_DAY=(d=>d>=1&&d<=3?d:0)(+new URLSearchParams(location.search).get('day'));
let formDay=LOCKED_DAY||todayDay();
const bandOpts=d=>`<option value="">choose band</option>`+bands.filter(b=>b.day===d).map(b=>`<option value="${esc(b.key)}">${esc(b.name)}</option>`).join('');
const dayPicker=()=>LOCKED_DAY?`<div class="dayfix">DAY ${LOCKED_DAY}<em>${DAYS[LOCKED_DAY-1]}</em></div>`
 :`<div class="days">${DAYS.map((t,i)=>`<button data-d="${i+1}" class="${formDay===i+1?'on':''}">DAY ${i+1}<em>${t}</em></button>`).join('')}</div>`;

function showForm(){ph.innerHTML=`<div class="lab">which band are you here for today?</div>${dayPicker()}<select id="fBand">${bandOpts(formDay)}</select>
 <div class="lab">a song you'd recommend from them</div><select id="fSong" disabled><option value="">choose artist first</option></select>
 <div class="lab">city</div><select id="fCity"><option value="">choose city</option>${CITIES.map((c,i)=>`<option value="${i}">${cityOf(i)}</option>`).join('')}</select>
 <div class="lab">star sign</div><select id="fSign"><option value="">choose sign</option>${SIGNZH.map((z,i)=>`<option value="${i}">${z}</option>`).join('')}</select>
 <div class="lab">age</div><input id="fAge" type="number" inputmode="numeric" min="10" max="99" placeholder="e.g. 24">
 <div class="lab">instagram (optional, 18+)</div><input id="fSoc" type="text" placeholder="@yourhandle" autocomplete="off">
 <label class="chk"><input id="fRev" type="checkbox"> Show my handle on screen only if I match with someone who also shares theirs.</label>
 <div class="chk">Under 18: you join the archive, but never match or share socials.</div>
 <div class="err" id="fErr"></div><button id="fGo" style="justify-content:center">submit 送出</button>`;
 const fb=document.getElementById('fBand'),fs=document.getElementById('fSong');
 ph.querySelectorAll('.days button').forEach(btn=>btn.onclick=()=>{formDay=+btn.dataset.d;ph.querySelectorAll('.days button').forEach(x=>x.classList.toggle('on',x===btn));fb.innerHTML=bandOpts(formDay);fb.onchange();});
 fb.onchange=()=>{const b=bandByKey(fb.value);fs.disabled=!b;fs.innerHTML=b?`<option value="">choose song</option>`+b.songs.map((x,j)=>`<option value="${j}">${esc(x)}</option>`).join(''):'<option value="">choose artist first</option>';};
 document.getElementById('fGo').onclick=()=>{const v=id=>document.getElementById(id).value,num=x=>x===''?NaN:+x;
  const d=cleanSubmission({sid:newSid(),band:v('fBand'),song:num(v('fSong')),city:num(v('fCity')),sign:num(v('fSign')),age:parseInt(v('fAge'),10),social:v('fSoc'),reveal:document.getElementById('fRev').checked});
  if(typeof d==='string'){document.getElementById('fErr').textContent=d;return;}
  BUS.submit(d);join(d);};}

// ── after submitting ──
// me = this phone's latest submission; id arrives from the screen (BUS.onJoined)
let me=null,portalTab='you';const mine=new Set(),matchLog=[];
function join(d){me={...d,band:bandByKey(d.band),id:null};mine.add(d.sid);portalTab='you';
 const sub=me;BUS.onJoined(d.sid,({id})=>{sub.id=id;matchLog.forEach(m=>[m.a,m.b].forEach(p=>{if(p.sid===sub.sid)p.id=id;}));renderPortal();});
 renderPortal();}
// matches from the screen: band keys → band objects so reasons() / who() work the same as on the screen
BUS.onMatch(raw=>{const L=p=>({...p,band:bandByKey(p.band)});const m={a:L(raw.a),b:L(raw.b),s:raw.s};if(!m.a.band||!m.b.band)return;matchLog.push(m);
 if(mineIn(m)){portalTab='you';if(navigator.vibrate)navigator.vibrate([80,60,80]);document.body.classList.add('ping');setTimeout(()=>document.body.classList.remove('ping'),2400);}
 if(me&&!document.getElementById('fGo'))renderPortal();});
const mineIn=m=>mine.has(m.a.sid)||mine.has(m.b.sid);
function matchRow(m){const hi=mineIn(m),you=mine.has(m.a.sid)?m.a:m.b,other=you===m.a?m.b:m.a,both=!!(m.a.social&&m.b.social);
 return `<div class="mr${hi?' hi':''}"><div class="mt"><b>${who(m.a)} × ${who(m.b)}</b><span>${m.s}%</span></div><div class="mw">${esc(reasons(m.a,m.b).join(' · '))}</div>${hi?`<div class="mw" style="color:var(--gold)">you × ${who(other)}${both?' · find them '+esc(other.social):''}</div>`:''}</div>`;}
// your drink: SOURROOM menu style — numbered flavour row in its colour, the character, cold/hot + price
function drinkCard(D,p){const F=D.f,T=D.t;
 return `<div class="pdrink" style="--fc:${F.col}"><div class="k">your drink · 你的飲料 <span>${esc(BAR.name)}</span></div>
 <div class="pd-row"><div class="pd-n">${F.n}</div><div class="pd-name"><b>${F.zh}</b><small>${F.mark}(${F.en})</small></div></div>
 <div class="pd-art"><img src="${F.img}" alt="${esc(F.en)} character"></div>
 <div class="pd-price"><span>${T.zh} <em>${T.en}</em></span><b>${BAR.price}</b></div>
 <div class="pd-price foam"><span>${BAR.foam.zh} <em>${BAR.foam.en}</em></span><b>${BAR.foam.price}</b></div>
 <div class="w">${esc(p.band.mono)} × ${SIGNS[p.sign][1]} — ${NOTE[D.key]}</div><div class="s">show this screen at the bar · ${who(p)}</div></div>`;}
function renderPortal(){if(!me)return;const mm=matchLog.filter(mineIn),d=drinkOf(me),D=DRINKS[d];
 const tabs=`<div class="ptabs"><button class="${portalTab==='you'?'on':''}" data-t="you">you · ${who(me)}${mm.length?' <i class="dot"></i>':''}</button><button class="${portalTab==='all'?'on':''}" data-t="all">matches · ${matchLog.length}</button></div>`;
 const wait=me.id==null?`sending to the screen…<br><span>keep this page open</span>`:`you are <b>${who(me)}</b><br>waiting for your festival twin…<br><span>watch the screen — your diamond is in the archive</span>`;
 let body;
 if(portalTab==='you'){body=(mm.length?`<div class="lab" style="color:var(--gold)">✦ you matched</div>${mm.slice().reverse().map(matchRow).join('')}`:`<div class="pwait">${wait}</div>`)+
  drinkCard(D,me)+`<button id="fAgain" style="justify-content:center">submit another</button>`;}
 else body=matchLog.length?matchLog.slice().reverse().map(matchRow).join(''):`<div class="pwait"><span>no matches yet tonight</span></div>`;
 ph.innerHTML=tabs+body;ph.querySelectorAll('.ptabs button').forEach(b=>b.onclick=()=>{portalTab=b.dataset.t;renderPortal();});
 const ag=document.getElementById('fAgain');if(ag)ag.onclick=()=>{showForm();};}

showForm();
