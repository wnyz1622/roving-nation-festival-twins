// ── phone/phone.js ── the audience page: form → send → portal (your number, your drink, your matches)
// All text on this page is Chinese only (band and song names stay as they are).
// Bands: only today's. "Today" = Taiwan time (UTC+8), and a festival day runs 06:00–06:00 so late sets still count as that day.
// Before 12/11 → day 1, after 12/13 → day 3. One link / one QR for all three days. submit.html?day=1|2|3 forces a day (for testing).
// one submission per phone per festival day: after sending, the page only shows the portal (also after a refresh, see restore()).
const ph=document.getElementById('phBody'),$=id=>document.getElementById(id);
const FEST_START=Date.UTC(2026,11,11),DAY_ZH=['12/11（五）','12/12（六）','12/13（日）'];
const taiwanDay=()=>{const t=new Date(Date.now()+(8-6)*36e5),d0=Date.UTC(t.getUTCFullYear(),t.getUTCMonth(),t.getUTCDate());return Math.min(3,Math.max(1,Math.floor((d0-FEST_START)/864e5)+1));};
const FORCED_DAY=(d=>d>=1&&d<=3?d:0)(+new URLSearchParams(location.search).get('day'));
const formDay=FORCED_DAY||taiwanDay();
const bandOpts=first=>`<option value="">${first}</option>`+bands.filter(b=>b.day===formDay).map(b=>`<option value="${esc(b.key)}">${esc(b.name)}</option>`).join('');
// song list = the band's songs + "other": a typed-in song not on the list (value -1)
const songOpts=b=>b?'<option value="">選歌</option>'+b.songs.map((x,j)=>`<option value="${j}">${esc(x)}</option>`).join('')+'<option value="-1">其他（自己輸入）</option>':'<option value="">先選樂團</option>';
const pickBox=(i,first)=>`<select id="fBand${i}">${bandOpts(first)}</select><select id="fSong${i}" disabled>${songOpts(null)}</select><input id="fOther${i}" type="text" maxlength="${OTHER_MAX}" placeholder="歌名" autocomplete="off" hidden>`;
// one row per question: number + label (turns yellow while you're filling it in), then the input
const Q=(n,zh,note,body)=>`<div class="q"><div class="ql"><em>0${n}</em>${zh}${note?`<small>${note}</small>`:''}</div><div class="qb">${body}</div></div>`;

function showForm(){ph.innerHTML=`<div class="today">第 ${formDay} 天 · ${DAY_ZH[formDay-1]}</div>`
 +Q(1,'樂團與歌','',pickBox('','選樂團'))
 +Q(2,'第二個樂團與歌','選填',pickBox('2','略過'))
 +Q(3,'從哪裡來','',`<select id="fCity"><option value="">選城市</option>${CITIES.map((c,i)=>`<option value="${i}">${cityOf(i)}</option>`).join('')}</select>`)
 +Q(4,'星座','',`<select id="fSign"><option value="">選星座</option>${SIGNZH.map((z,i)=>`<option value="${i}">${z}</option>`).join('')}</select>`)
 +Q(5,'年齡','',`<input id="fAge" type="number" inputmode="numeric" min="10" max="99" placeholder="例如 24">`)
 +Q(6,'Instagram','選填 · 18 歲以上',`<input id="fSoc" type="text" placeholder="@你的帳號" autocomplete="off">
  <label class="chk"><input id="fRev" type="checkbox"><span>配對成功、且對方也分享帳號時，才在螢幕上顯示我的 IG</span></label>`)
 +`<div class="err" id="fErr"></div><button id="fGo" class="go">送出<span>▶</span></button>`;
 view='form';ph.insertAdjacentHTML('beforeend',`<button id="fLook" class="look">已經加入？查詢你的編號</button>`);$('fLook').onclick=showLookup;
 ['','2'].forEach(i=>{const fb=$('fBand'+i),fs=$('fSong'+i),fo=$('fOther'+i);
  fb.onchange=()=>{const b=bandByKey(fb.value);fs.disabled=!b;fs.innerHTML=songOpts(b);fo.hidden=true;};
  fs.onchange=()=>{fo.hidden=fs.value!=='-1';if(!fo.hidden)fo.focus();};});
 $('fGo').onclick=()=>{const v=id=>$(id).value,num=x=>x===''?NaN:+x;
  const d=cleanSubmission({sid:newSid(),band:v('fBand'),song:num(v('fSong')),other:v('fOther'),band2:v('fBand2')||null,song2:num(v('fSong2')),other2:v('fOther2'),
   city:num(v('fCity')),sign:num(v('fSign')),age:parseInt(v('fAge'),10),social:v('fSoc'),reveal:$('fRev').checked});
  const err=$('fErr'),go=$('fGo');
  if(typeof d==='string'){err.textContent=d;return;}
  go.disabled=true;err.textContent='傳送中…';
  BUS.submit(d).then(()=>{join(d);save();}).catch(e=>{go.disabled=false;
   err.textContent=/PERMISSION|permission/.test(String(e&&(e.code||e.message)))?'請稍候幾秒再試':'傳送失敗，請檢查網路';});};}

// ── after submitting ──
// me = this phone's latest submission; id arrives from the screen (BUS.onJoined)
let me=null,portalTab='you';const mine=new Set(),matchLog=[];
// remember this phone's submissions, so a refresh brings back the portal (and its #number and matches)
const KEEP='rnf-listener-archive:me';
function save(){try{localStorage.setItem(KEEP,JSON.stringify({me:{...me,band:me.band.key,band2:me.band2?me.band2.key:null},mine:[...mine],t:Date.now(),day:formDay}));}catch(e){}}
function restore(){try{const s=JSON.parse(localStorage.getItem(KEEP)||'null');if(!s||s.day!==formDay||!bandByKey(s.me.band))return false; /* a new festival day = a fresh form */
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
 return `<div class="mr${hi?' hi':''}"><div class="mt"><b>${who(m.a)} × ${who(m.b)}</b><span>${m.s}%</span></div><div class="mw">${esc(reasons(m.a,m.b,true).join(' · '))}</div>${hi?`<div class="mw"><b>${mineIn(m)?'你':who(you)} × ${who(other)}${both?' · 找到對方 '+esc(other.social):''}</b></div>`:''}</div>`;}
// your drink: SOURROOM menu style — numbered flavour row in its colour, the character, cold/hot + price
// a recommendation, not a voucher (band genre → flavour, sign element → cold/hot)
function drinkCard(D,p){const F=D.f,T=D.t;
 return `<div class="pdrink${F.inv?' inv':''}" style="--fc:${F.col}"><div class="k"><i class="flat">為你推薦</i></div>
 <div class="pd-row"><div class="pd-n">${F.n}</div><div class="pd-name"><b class="flat">${F.zh}</b><small>${F.mark}(${esc(F.en)})</small></div></div>
 <div class="pd-art"><img src="${F.img}" alt="${esc(F.zh)}"></div>
 <div class="pd-price"><span><i class="flat">${T.zh}</i></span><b>${BAR.price}</b></div>
 <div class="pd-price foam"><span><i class="flat">${BAR.foam.zh}<i>！</i></i></span><b>${BAR.foam.price}</b></div>
</div>`;}
function renderPortal(){if(!me)return;view=portalTab==='all'?'all':'portal';const mm=matchLog.filter(mineIn),d=drinkOf(me),D=DRINKS[d];
 const tabs=`<div class="ptabs"><button class="${portalTab==='you'?'on':''}" data-t="you">你 · ${who(me)}${mm.length?' <i class="dot"></i>':''}</button><button class="${portalTab==='all'?'on':''}" data-t="all">配對 · ${matchLog.length}</button></div>`;
 const wait=me.id==null?`傳送到大螢幕中…<br><span>請保持此頁開啟</span>`:`你的編號是 <b>${who(me)}</b><br>正在等待你的配對…<br><span>看看大螢幕，你的鑽石已經在上面了</span>`;
 let body;
 if(portalTab==='you'){body=(mm.length?`<div class="lab" style="color:var(--gold)">✦ 配對成功</div>${mm.slice().reverse().map(matchRow).join('')}`:`<div class="pwait">${wait}</div>`)+
  drinkCard(D,me);}
 else body=findBox();
 ph.innerHTML=tabs+body;ph.querySelectorAll('.ptabs button').forEach(b=>b.onclick=()=>{portalTab=b.dataset.t;renderPortal();});
 wireFind();}

// ── find a #number: no login, just type the number shown on the screen / your phone ──
// matches are public (handles only when both listeners opted in), so anyone can look any number up
let view='form',findQ='';
const findNum=q=>{const n=parseInt(String(q).replace(/\D/g,''),10);return n>0?n:0;};
function findList(){const n=findNum(findQ),rows=n?matchLog.filter(m=>m.a.id===n||m.b.id===n):matchLog;
 if(n&&!rows.length)return `<div class="pwait"><b>${who({id:n})}</b> 還沒有配對<br><span>大螢幕出現配對後，這裡會馬上更新</span></div>`;
 return rows.length?rows.slice().reverse().map(m=>matchRow(m,n)).join(''):`<div class="pwait"><span>今晚還沒有配對</span></div>`;}
const findBox=()=>`<div class="find"><span>#</span><input id="fFind" type="text" inputmode="numeric" maxlength="5" placeholder="輸入編號，例如 0001" value="${esc(findQ)}" autocomplete="off"></div><div id="fList">${findList()}</div>`;
function refreshFind(){const l=document.getElementById('fList');if(l)l.innerHTML=findList();}
function wireFind(){const i=document.getElementById('fFind');if(i)i.oninput=()=>{findQ=i.value;refreshFind();};}
function showLookup(){view='look';ph.innerHTML=`<div class="qhead">查詢編號</div>`+findBox()
 +`<button id="fBack" class="go">${me?'返回':'加入'}<span>▶</span></button>`;
 wireFind();document.getElementById('fBack').onclick=()=>me?renderPortal():showForm();}


if(!restore())showForm();
