// ── shared/rules.js ── matching, drinks and input rules. Same code on the screen and the phone.
// A "listener" here is any object with { band (band object), song, city, age, sign }.

// each listener picks 1 or 2 songs: band + song (index into band.songs), or song -1 + other (typed in: a song not on the list)
//   listener: { band, song, other?, band2?, song2?, other2?, city, age, sign, ... }   band / band2 are band objects (keys on the wire)
// match = at least one shared song. base score: 2 shared songs 98 · 1 shared typed-in song 88 · 1 shared listed song 78
//   (no shared song, not a match: 2 shared bands 66 · 1 shared band 55 · nothing 0).
// a match then gets a small bonus (bonus()) so not every match reads 78%: same city +3, same sign +3 (else same element +1),
//   age within 3 years +2 (within 6 +1), another band in common +2. Capped per tier so tiers never overlap:
//   1 listed song 78–86 · 1 typed-in song 88–96 · 2 songs 98–99. Only matches get it, so MATCH_MIN still means "shares a song".
const MATCH_MIN=78;
const normSong=t=>String(t||'').toLowerCase().normalize('NFKC').replace(/[\s\p{P}\p{S}]+/gu,'');
const songName=(b,s,o)=>s>=0?b.songs[s]:o;
const pickKey=(b,s,o)=>b.key+':'+(s>=0?s:'o:'+normSong(o));
const picksOf=p=>[[p.band,p.song,p.other],[p.band2,p.song2,p.other2]].filter(x=>x[0]).map(([band,song,other])=>({band,song,other:other||null,name:songName(band,song,other),key:pickKey(band,song,other)}));
const sharedPicks=(a,b)=>{const k=new Set(picksOf(b).map(x=>x.key));return picksOf(a).filter(x=>k.has(x.key));};
const sharedBands=(a,b)=>{const k=new Set(picksOf(b).map(x=>x.band));return [...new Set(picksOf(a).map(x=>x.band).filter(x=>k.has(x)))];};
const BONUS_MAX=8;
function bonus(a,b){const ok=Number.isInteger;let n=0;
 if(ok(a.city)&&a.city===b.city)n+=3;
 if(ok(a.sign)&&ok(b.sign))n+=a.sign===b.sign?3:SIGNS[a.sign][2]===SIGNS[b.sign][2]?1:0;
 if(ok(a.age)&&ok(b.age)){const d=Math.abs(a.age-b.age);n+=d<=3?2:d<=6?1:0;}
 if(sharedBands(a,b).length>=2)n+=2;return n;}
function score(a,b){const sp=sharedPicks(a,b);
 if(sp.length>=2)return 98+(bonus(a,b)>=5?1:0);
 if(sp.length===1)return (sp[0].song<0?88:78)+Math.min(BONUS_MAX,bonus(a,b));
 const sb=sharedBands(a,b).length;return sb>=2?66:sb===1?55:0;}
// zh=true → Chinese (phone); the big screen uses English
function reasons(a,b,zh){const L=zh?'都喜歡 ':'both like ',sp=sharedPicks(a,b);return sp.length?sp.map(x=>L+x.band.mono+' - '+x.name):sharedBands(a,b).map(x=>L+x.mono);}
// band keys → band objects (phone and screen both get keys off the network)
const hydrate=d=>({...d,band:bandByKey(d.band),band2:d.band2?bandByKey(d.band2):null});
// drink = flavour from the band's genre + cold/hot from the star sign's element → a DRINKS key like 'juniper-hot'
const drinkOf=p=>(FLAVOUR_OF[p.band.genre]||'classic')+'-'+TEMP_OF[SIGNS[p.sign][2]];
// handles are only ever shown when BOTH matched listeners shared one and opted in
const bothReveal=(a,b)=>!!(a.social&&a.reveal&&b.social&&b.reveal);

// one submission as it travels phone → screen (and later, as stored in Firebase)
//   { sid, day, band:"bandKey", song, other?, band2?, song2?, other2?, city, age, sign, social:"@handle"|null, reveal }
// clean() returns a safe copy or an error string (Chinese: only the phone shows it). The phone calls it before sending,
// the screen calls it again on arrival, because anything off the network is untrusted.
const HANDLE_RE=/^[a-z0-9._]{2,30}$/i,OTHER_MAX=40;
const isInt=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
const cleanOther=t=>String(t||'').replace(/[\u0000-\u001f\u007f<>]/g,'').replace(/\s+/g,' ').trim().slice(0,OTHER_MAX);
function cleanPick(bk,s,o){const band=bandByKey(bk);if(!band)return null;
 if(s===-1){const t=cleanOther(o);return normSong(t)?{band,song:-1,other:t}:null;}
 return isInt(s,0,band.songs.length-1)?{band,song:s,other:null}:null;}
function cleanSubmission(d){if(!d||typeof d!=='object')return '資料空白';
 const nickname=typeof d.nickname==='string'?d.nickname.trim().replace(/\s+/g,' '):'';
 if(d.nickname!=null&&(!nickname||nickname.length>20||/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/.test(nickname)))return '請輸入名字或暱稱（最多 20 字）';
 const p1=cleanPick(d.band,d.song,d.other);if(!p1)return '請選擇樂團與歌曲';
 let p2=null;if(d.band2){p2=cleanPick(d.band2,d.song2,d.other2);if(!p2)return '請選擇第二首歌，或略過第二個樂團';
  if(pickKey(p1.band,p1.song,p1.other)===pickKey(p2.band,p2.song,p2.other))return '請選兩首不同的歌';}
 if(!isInt(d.city,0,CITIES.length-1)||!isInt(d.sign,0,11))return '請選擇城市與星座';
 if(!isInt(d.age,10,99))return '請輸入年齡';
 let social=null;if(d.age>=18&&d.social){const h=String(d.social).trim().replace(/^@/,'');if(!HANDLE_RE.test(h))return 'IG 帳號只能有英文字母、數字、. 和 _';social='@'+h.toLowerCase();}
 const o={sid:String(d.sid||'').slice(0,40),day:p1.band.day,band:p1.band.key,song:p1.song};if(nickname)o.nickname=nickname;if(p1.other)o.other=p1.other;
 if(p2){o.band2=p2.band.key;o.song2=p2.song;if(p2.other)o.other2=p2.other;}
 return{...o,city:d.city,age:d.age,sign:d.sign,social,reveal:!!d.reveal&&!!social};}
