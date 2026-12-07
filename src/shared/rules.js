// ── shared/rules.js ── matching, drinks and input rules. Same code on the screen and the phone.
// A "listener" here is any object with { band (band object), song, city, age, sign }.

// match score = taste only. same band 70 (+30 same song = 100); same genre 55 (+10 same day); otherwise 20 (+10 same day)
// city, age and star sign are identity flavour on the ring — they never change the score
const MATCH_MIN=65;
function score(a,b){if(a.band===b.band)return a.song===b.song?100:70;const day=a.band.day===b.band.day?10:0;return (a.band.genre===b.band.genre?55:20)+day;}
function reasons(a,b){const r=[];if(a.band===b.band){r.push('both heading to '+a.band.mono);if(a.song===b.song)r.push('both recommend '+a.band.songs[a.song]);}
 else{if(a.band.genre===b.band.genre)r.push('both into '+a.band.genre);if(a.band.day===b.band.day)r.push('same day');r.push(a.band.mono+' × '+b.band.mono);}return r;}
// drink = flavour from the band's genre + cold/hot from the star sign's element → a DRINKS key like 'juniper-hot'
const drinkOf=p=>(FLAVOUR_OF[p.band.genre]||'classic')+'-'+TEMP_OF[SIGNS[p.sign][2]];
// handles are only ever shown when BOTH matched listeners shared one and opted in
const bothReveal=(a,b)=>!!(a.social&&a.reveal&&b.social&&b.reveal);

// one submission as it travels phone → screen (and later, as stored in Firebase)
//   { sid, day, band:"bandKey", song, city, age, sign, social:"@handle"|null, reveal }
// clean() returns a safe copy or an error string. The phone calls it before sending,
// the screen calls it again on arrival, because anything off the network is untrusted.
const HANDLE_RE=/^[a-z0-9._]{2,30}$/i;
const isInt=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
function cleanSubmission(d){if(!d||typeof d!=='object')return 'empty';
 const band=bandByKey(d.band);if(!band)return 'choose band, song, city and sign';
 if(!isInt(d.song,0,band.songs.length-1)||!isInt(d.city,0,CITIES.length-1)||!isInt(d.sign,0,11))return 'choose band, song, city and sign';
 if(!isInt(d.age,10,99))return 'type your age as a number';
 let social=null;if(d.age>=18&&d.social){const h=String(d.social).trim().replace(/^@/,'');if(!HANDLE_RE.test(h))return 'handle: letters, numbers, . and _ only';social='@'+h.toLowerCase();}
 return{sid:String(d.sid||'').slice(0,40),day:band.day,band:band.key,song:d.song,city:d.city,age:d.age,sign:d.sign,social,reveal:!!d.reveal&&!!social};}
