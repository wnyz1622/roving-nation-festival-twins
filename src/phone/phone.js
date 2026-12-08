// ── phone/phone.js ── the audience page: form → send → portal (your number, your drink, your matches)
// URL: submit.html?day=1|2|3 puts that day's bands first. No ?day= → today's bands first (12/11 → day 1 …), so one QR works all 3 days.
// one submission per phone: after sending, the page only shows the portal (also after a refresh, see restore()).
const ph=document.getElementById('phBody'),$=id=>document.getElementById(id);
const todayDay=()=>{const n=new Date(),d=n.getMonth()===11?n.getDate()-10:0;return d>=1&&d<=3?d:1;};
const LOCKED_DAY=(d=>d>=1&&d<=3?d:0)(+new URLSearchParams(location.search).get('day'));
const dayOrder=()=>{const f=LOCKED_DAY||todayDay();return [f,...[1,2,3].filter(d=>d!==f)];};
const bandOpts=first=>`<option value="">${first}</option>`+dayOrder().map(d=>`<optgroup label="DAY ${d} · ${DAYS[d-1]}">`+bands.filter(b=>b.day===d).map(b=>`<option value="${esc(b.key)}">${esc(b.name)}</option>`).join('')+'</optgroup>').join('');
// song list = the band's songs + "other": a typed-in song not on the list (value -1)
const songOpts=b=>b?`<option value="">choose song 選歌</option>`+b.songs.map((x,j)=>`<option value="${j}">${esc(x)}</option>`).join('')+'<option value="-1">其他 other (type it in)</option>':'<option value="">choose band first 先選樂團</option>';
const pickBox=(i,first)=>`<select id="fBand${i}">${bandOpts(first)}</select><select id="fSong${i}" disabled>${songOpts(null)}</select><input id="fOther${i}" type="text" maxlength="${OTHER_MAX}" placeholder="song name 歌名" autocomplete="off" hidden>`;
// one row per question: number + label (turns yellow while you're filling it in), then the input
const Q=(n,zh,en,body)=>`<div class="q"><div class="ql"><em>0${n}</em>${zh}<small>${en}</small></div><div class="qb">${body}</div></div>`;

function showForm(){ph.innerHTML=Q(1,'樂團與歌','band + song',pickBox('','choose band 選樂團'))
 +Q(2,'第二個樂團與歌','band 2 + song · optional',pickBox('2','skip 略過'))
 +Q(3,'從哪裡來','city',`<select id="fCity"><option value="">choose city 選城市</option>${CITIES.map((c,i)=>`<option value="${i}">${esc(CITIES[i])}</option>`).join('')}</select>`)
 +Q(4,'星座','star sign',`<select id="fSign"><option value="">choose sign 選星座</option>${SIGNZH.map((z,i)=>`<option value="${i}">${z} ${SIGNS[i][1]}</option>`).join('')}</select>`)
 +Q(5,'年齡','age',`<input id="fAge" type="number" inputmode="numeric" min="10" max="99" placeholder="e.g. 24">`)
 +Q(6,'Instagram','optional · 18+',`<input id="fSoc" type="text" placeholder="@yourhandle" autocomplete="off">
  <label class="chk"><input id="fRev" type="checkbox"><span>配對成功、且對方也分享帳號時，才在螢幕上顯示我的 IG<small>Show my handle on screen only if I match with someone who also shares theirs.</small></span></label>`)
 +`<div class="err" id="fErr"></div><button id="fGo" class="go">送出 <small>(submit)</small><span>▶</span></button>`;
 view='form';ph.insertAdjacentHTML('beforeend',`<button id="fLook" class="look">已經加入？查詢你的編號 <small>(already joined? find your #number)</small></button>`);$('fLook').onclick=showLookup;
 ['','2'].forEach(i=>{const fb=$('fBand'+i),fs=$('fSong'+i),fo=$('fOther'+i);
  fb.onchange=()=>{const b=bandByKey(fb.value);fs.disabled=!b;fs.innerHTML=songOpts(b);fo.hidden=true;};
  fs.onchange=()=>{fo.hidden=fs.value!=='-1';if(!fo.hidden)fo.focus();};});
 $('fGo').onclick=()=>{const v=id=>$(id).value,num=x=>x===''?NaN:+x;
  const d=cleanSubmission({sid:newSid(),band:v('fBand'),song:num(v('fSong')),other:v('fOther'),band2:v('fBand2')||null,song2:num(v('fSong2')),other2:v('fOther2'),
   city:num(v('fCity')),sign:num(v('fSign')),age:parseInt(v('fAge'),10),social:v('fSoc'),reveal:$('fRev').checked});
  const err=$('fErr'),go=$('fGo');
  if(typeof d==='string'){err.textContent=d;return;}
  go.disabled=true;err.textContent='sending… 傳送中';
  BUS.submit(d).then(()=>{join(d);save();}).catch(e=>{go.disabled=false;
   err.textContent=/PERMISSION|permission/.test(String(e&&(e.code||e.message)))?'wait a few seconds, then try again 請稍候再試':'could not send, check your connection 傳送失敗，請檢查網路';});};}

// ── after submitting ──
// me = this phone's latest submission; id arrives from the screen (BUS.onJoined)
let me=null,portalTab='you';const mine=new Set(),matchLog=[];
// remember this phone's submissions, so a refresh brings back the portal (and its #number and matches)
const KEEP='rnf-listener-archive:me';
function save(){try{localStorage.setItem(KEEP,JSON.stringify({me:{...me,band:me.band.key,band2:me.band2?me.band2.key:null},mine:[...mine],t:Date.now()}));}catch(e){}}
function restore(){try{const s=JSON.parse(localStorage.getItem(KEEP)||'null');if(!s||Date.now()-s.t>4*864e5||!bandByKey(s.me.band))return false;
 s.mine.forEach(x=>mine.add(x));join({...s.me});return true;}catch(e){return false;}}
function join(d){me={...hydrate(d),id:d.id||null};mine.add(d.sid);portalTab='you';
 const sub=me;BUS.onJoined(d.sid,({id})=>{sub.id=id;save();matchLog.forEach(m=>[m.a,m.b].forEach(p=>{if(p.sid===sub.sid)p.id=id;}));renderPortal();});
 renderPortal();}
// matches from the screen: band keys → band objects so reasons() / who() work the same as on the screen
BUS.onMatch(raw=>{const m={a:hydrate(raw.a),b:hydrate(raw.b),s:raw.s};if(!m.a.band||!m.b.band)return;matchLog.push(m);
 if(mineIn(m)){portalTab='you';if(navigator.vibrate)navigator.vibrate([80,60,80]);document.body.classList.add('ping');setTimeout(()=>document.body.classList.remove('ping'),2400);}
 if(view==='look'||view==='all')refreshFind();else if(me&&view==='portal')renderPortal();});
const mineIn=m=>mine.has(m.a.sid)||mine.has(m.b.sid);
function matchRow(m,n){const hit=n&&(m.a.id===n||m.b.id===n),hi=mineIn(m)||hit,you=mine.has(m.a.sid)?m.a:mine.has(m.b.sid)?m.b:hit&&m.b.id===n?m.b:m.a,other=you===m.a?m.b:m.a,both=!!(m.a.social&&m.b.social);
 return `<div class="mr${hi?' hi':''}"><div class="mt"><b>${who(m.a)} × ${who(m.b)}</b><span>${m.s}%</span></div><div class="mw">${esc(reasons(m.a,m.b).join(' · '))}</div>${hi?`<div class="mw"><b>${mineIn(m)?'you':who(you)} × ${who(other)}${both?' · find them '+esc(other.social):''}</b></div>`:''}</div>`;}
// your drink: SOURROOM menu style — numbered flavour row in its colour, the character, cold/hot + price
// a recommendation, not a voucher (band genre → flavour, sign element → cold/hot)
function drinkCard(D,p){const F=D.f,T=D.t;
 return `<div class="pdrink${F.inv?' inv':''}" style="--fc:${F.col}"><div class="k">為你推薦 <small>(recommended for you)</small><span>${esc(BAR.name)}</span></div>
 <div class="pd-row"><div class="pd-n">${F.n}</div><div class="pd-name"><b>${F.zh}</b><small>${F.mark}(${F.en})</small></div></div>
 <div class="pd-art"><img src="${F.img}" alt="${esc(F.en)} character"></div>
 <div class="pd-price"><span>${T.zh} <em>${T.en}</em></span><b>${BAR.price}</b></div>
 <div class="pd-price foam"><span>${BAR.foam.zh} <em>${BAR.foam.en}</em></span><b>${BAR.foam.price}</b></div>
</div>`;}
function renderPortal(){if(!me)return;view=portalTab==='all'?'all':'portal';const mm=matchLog.filter(mineIn),d=drinkOf(me),D=DRINKS[d];
 const tabs=`<div class="ptabs"><button class="${portalTab==='you'?'on':''}" data-t="you">you · ${who(me)}${mm.length?' <i class="dot"></i>':''}</button><button class="${portalTab==='all'?'on':''}" data-t="all">matches · ${matchLog.length}</button></div>`;
 const wait=me.id==null?`sending to the screen…<br><span>keep this page open</span>`:`you are <b>${who(me)}</b><br>waiting for your festival twin…<br><span>watch the screen — your diamond is in the archive</span>`;
 let body;
 if(portalTab==='you'){body=(mm.length?`<div class="lab" style="color:var(--gold)">✦ you matched</div>${mm.slice().reverse().map(matchRow).join('')}`:`<div class="pwait">${wait}</div>`)+
  drinkCard(D,me);}
 else body=findBox();
 ph.innerHTML=tabs+body;ph.querySelectorAll('.ptabs button').forEach(b=>b.onclick=()=>{portalTab=b.dataset.t;renderPortal();});
 wireFind();}

// ── find a #number: no login, just type the number shown on the screen / your phone ──
// matches are public (handles only when both listeners opted in), so anyone can look any number up
let view='form',findQ='';
const findNum=q=>{const n=parseInt(String(q).replace(/\D/g,''),10);return n>0?n:0;};
function findList(){const n=findNum(findQ),rows=n?matchLog.filter(m=>m.a.id===n||m.b.id===n):matchLog;
 if(n&&!rows.length)return `<div class="pwait">no match for <b>${who({id:n})}</b> yet<br><span>matches appear here as soon as they show on the screen</span></div>`;
 return rows.length?rows.slice().reverse().map(m=>matchRow(m,n)).join(''):`<div class="pwait"><span>no matches yet tonight</span></div>`;}
const findBox=()=>`<div class="find"><span>#</span><input id="fFind" type="text" inputmode="numeric" maxlength="5" placeholder="0001 查詢編號 find a number" value="${esc(findQ)}" autocomplete="off"></div><div id="fList">${findList()}</div>`;
function refreshFind(){const l=document.getElementById('fList');if(l)l.innerHTML=findList();}
function wireFind(){const i=document.getElementById('fFind');if(i)i.oninput=()=>{findQ=i.value;refreshFind();};}
function showLookup(){view='look';ph.innerHTML=`<div class="qhead">查詢編號 <small>(find your #number)</small><span>▼</span></div>`+findBox()
 +`<button id="fBack" class="go">${me?'返回 <small>(back)</small>':'加入 <small>(join instead)</small>'}<span>▶</span></button>`;
 wireFind();document.getElementById('fBack').onclick=()=>me?renderPortal():showForm();}


if(!restore())showForm();
