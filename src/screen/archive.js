// ── screen/archive.js ── every listener on screen: add, retire, demo crowd, best match
// profile: { id, sid, band, song, other, band2, song2, other2, city, age, sign, social, reveal, real, twins[], target, item }
//   band/song = first pick (decides colour + position); band2/song2 = optional second pick (rules.js picksOf)
//   real = came from a phone (bigger diamond, retired last). Demo/auto-crowd listeners have real:false.
const profiles=[];let nextId=9001; /* demo / auto-crowd listeners are #9001+; real phone listeners get #0001+ (see director.js) */
function addProfile(d){const p={id:d.id||nextId++,nickname:d.nickname||null,sid:d.sid||null,band:d.band,song:d.song,other:d.other||null,band2:d.band2||null,song2:d.song2,other2:d.other2||null,city:d.city,age:d.age,sign:d.sign,social:d.social||null,reveal:!!d.reveal&&d.age>=18,real:!!d.real,twins:[]};
 const q=rng(p.id*977+5),a=p.band.anchors[p.song>=0?p.song:p.band.songs.length];p.target=a.clone().addScaledVector(rdir(q),1.2+q()*2.4);
 p.item=makeDiamond(p);
 const prev=[...p.band.profiles].reverse().find(o=>pickKey(o.band,o.song,o.other)===pickKey(p.band,p.song,p.other));{const ps=p.band.profiles;if(ps.length)EDGES.push({a:ps[Math.floor(rng(p.id*3+1)()*ps.length)].item,b:p.item,band:p.band,kind:1});}if(prev)EDGES.push({a:prev.item,b:p.item,band:p.band,kind:2});
 p.band.profiles.push(p);profiles.push(p);if(profiles.length>MAXP)retire();return p;}
// keep the screen light: past MAXP listeners the oldest demo ones leave (real phone submissions stay longest)
const MAXP=320;
function retire(){const busy=new Set([cur.item,st.p&&st.p.item,st.a&&st.a.item,st.b&&st.b.item]);const v=profiles.find(q=>!q.real&&!busy.has(q.item))||profiles.find(q=>!busy.has(q.item));if(v)removeProfile(v);}
// take one listener off the screen: diamond, lines, band list, queue
function removeProfile(v){const it=v.item;scene.remove(it.mesh);it.mat.dispose();items.splice(items.indexOf(it),1);profiles.splice(profiles.indexOf(v),1);v.band.profiles.splice(v.band.profiles.indexOf(v),1);
 for(let i=EDGES.length-1;i>=0;i--)if(EDGES[i].a===it||EDGES[i].b===it)EDGES.splice(i,1);queue=queue.filter(q=>q!==v);v.lbl=null;}
function randomProfile(r=Math.random){const pb=()=>bands[Math.floor(Math.pow(r(),1.6)*NB)%NB],ps=b=>Math.floor(Math.pow(r(),1.8)*b.songs.length),b=pb(),s=ps(b);
 let b2=null,s2;if(r()<.55){b2=pb();s2=ps(b2);if(b2===b&&s2===s)b2=null;}
 return{band:b,song:s,band2:b2,song2:b2?s2:undefined,city:Math.floor(Math.pow(r(),1.4)*CITIES.length),age:18+Math.floor(Math.pow(r(),1.3)*22),sign:Math.floor(r()*12),
 social:null,reveal:false};} /* demo listeners are anonymous: no handle, so they don't look fake */
// 150 demo listeners at startup so the screen is never empty
{const q=rng(2026);for(let i=0;i<150;i++)addProfile(randomProfile(q));}
// real phone listeners only match real ones; demo / auto-crowd ones only match each other (keeps the screen lively without fake matches for real people)
function bestMatch(p){let best=null,bs=-1;for(const o of profiles){if(o===p||o.real!==p.real||o.age<18||p.age<18)continue;const s=score(p,o);if(s>bs){bs=s;best=o;}}return{o:best,s:bs};}
