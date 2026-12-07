// ── shared/lineup.js ── bands[] from data/lineup.json (build.py pastes the JSON in below)
// each band: { i, key, name, mono, day 1-3, time, stage, songs[], genre, col, ink, hue }
const L0=/*LINEUP_JSON*/;
// one name per band: the first script run (粗大Band Thick Big Band → 粗大Band, THE EON 永夜 → THE EON), no (JP)/(KR)
const monoName=n=>{n=n.replace(/\s*\((JP|KR)\)\s*$/,'');const t=n.split(' '),cj=x=>/[^\x00-\x7F]/.test(x),f=cj(t[0]);const o=[];for(const x of t){if(cj(x)!==f&&o.length)break;o.push(x);}return o.join(' ');};
// lineup in day order; sample schedule (12:00 start, 45 min slots, two stages alternate)
const bands=[];L0.lineup.forEach((day,di)=>day.forEach((key,i)=>{const d=L0.data.find(x=>x[0]===key);if(!d)return;const m=12*60+i*45;
 bands.push({i:bands.length,key,name:L0.disp[key]||key,day:di+1,time:`${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`,stage:i%2?'RIVER 河':'MOUNTAIN 山',songs:d[1]});}));
const NB=bands.length;
bands.forEach(b=>{b.genre=GENRE[b.key]||'indie rock';b.hue=(b.i*137.508)%360;b.col=NEON[b.i%NEON.length];b.ink=INK[b.i%INK.length];b.mono=monoName(b.name);});
const bandByKey=k=>bands.find(b=>b.key===k)||null;
