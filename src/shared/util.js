// ── shared/util.js ── small helpers used by both the screen and the phone
const FONT='"Noto Sans TC","PingFang TC",system-ui,sans-serif';
// seeded random: rng(seed)() → 0..1, same sequence every run
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=t=>t<.5?2*t*t:1-(-2*t+2)**2/2;
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
// listener number shown everywhere: #0042
const who=p=>p.id==null?'#····':'#'+String(p.id).padStart(4,'0');
