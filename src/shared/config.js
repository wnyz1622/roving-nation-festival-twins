// ── shared/config.js ── the editable lists: days, signs, cities, genres, drinks, band colours

const DAYS=['12/11 Fri','12/12 Sat','12/13 Sun'];
const DAYLBL=['','12/11 FRI','12/12 SAT','12/13 SUN'];
const SIGNS=[['♈︎','Aries','fire'],['♉︎','Taurus','earth'],['♊︎','Gemini','air'],['♋︎','Cancer','water'],['♌︎','Leo','fire'],['♍︎','Virgo','earth'],['♎︎','Libra','air'],['♏︎','Scorpio','water'],['♐︎','Sagittarius','fire'],['♑︎','Capricorn','earth'],['♒︎','Aquarius','air'],['♓︎','Pisces','water']];
const SIGNZH=['牡羊座','金牛座','雙子座','巨蟹座','獅子座','處女座','天秤座','天蠍座','射手座','摩羯座','水瓶座','雙魚座'];
const CITIES=['台北 Taipei','新北 New Taipei','基隆 Keelung','桃園 Taoyuan','新竹 Hsinchu','苗栗 Miaoli','台中 Taichung','彰化 Changhua','南投 Nantou','雲林 Yunlin','嘉義 Chiayi','台南 Tainan','高雄 Kaohsiung','屏東 Pingtung','宜蘭 Yilan','花蓮 Hualien','台東 Taitung','離島 Islands','海外 Overseas'];
const AGES=['under 18','18–20','21–24','25–29','30–34','35+'];
const cityOf=i=>CITIES[i].split(' ')[0],signOf=i=>SIGNZH[i];

// genre buckets (draft — edit freely): used only to score listeners going to different bands
const GENRE={'芒果醬 Mango Jump':'pop rock','Wendy Wander':'city pop & funk','柯泯薰 Misi Ke ft. 黃玠瑋 Zooey Wonder':'indie pop & folk','Brandy Senki':'indie rock','OBSESS':'punk & heavy','REJAY':'city pop & funk','上山':'indie rock','烈鷹':'punk & heavy','後站人 Made In Back Station':'pop rock','THE EON':'pop rock','Soul Sorry':'indie pop & folk',
 'PA PUN BAND':'pop rock','傻子與白痴 Fool And Idiot':'indie rock','無妄合作社':'indie rock','セブンス・ベガ':'pop rock','粗大Band':'city pop & funk','KARDI':'indie rock','腦體馬戲團':'punk & heavy','八十八顆芭樂籽':'punk & heavy','brkfstblend':'city pop & funk','Niki the Unicorn':'indie pop & folk','Hernia':'punk & heavy','Leerix 李瑞':'indie pop & folk','Mango Street Papa 芒果街老爸':'city pop & funk','逐火':'punk & heavy','老大不小':'indie rock',
 'Mixer':'pop rock','KST':'indie rock','icyball 冰球樂團':'indie rock','Ann Bai':'indie pop & folk','PIZZALI':'pop rock','yutori':'indie rock','LAWA':'indie rock','THE FIX':'indie rock','cephalo':'city pop & funk','步行者':'punk & heavy','Seizer':'punk & heavy','Lane 140.':'indie pop & folk','吐司貓 Tosuto Neko':'city pop & funk','鐵皮貓':'indie rock'};

// drink pairing — SOURROOM 酸室 craft cola (自製手工可樂). Menu photo: assets/drinks/menu-reference.jpg
// 2 flavours × cold/hot = 4 drinks. Band genre picks the flavour, star-sign element picks cold or hot.
const BAR={name:'SOURROOM 酸室',price:180,foam:{zh:'+優格泡泡',en:'add yogurt foam',price:200}};
const FLAVOURS={
 classic:{n:1,zh:'酸室超經典',en:'super-duper classic cola',mark:'★',col:'#f5e400',img:'assets/drinks/classic-lemon.png'},
 juniper:{n:2,zh:'草本杜松子',en:'juniper berry cola',mark:'●',col:'#c99bd0',img:'assets/drinks/juniper.png'}};
const TEMPS={cold:{zh:'冷飲',en:'cold'},hot:{zh:'熱飲',en:'hot'}};
// genre → flavour (20 bands each with the current GENRE list)
const FLAVOUR_OF={'indie rock':'classic','punk & heavy':'classic','pop rock':'juniper','city pop & funk':'juniper','indie pop & folk':'juniper'};
// sign element → temperature (6 signs each)
const TEMP_OF={fire:'hot',earth:'hot',air:'cold',water:'cold'};
const NOTE={'classic-cold':'loud and classic, like the main stage','classic-hot':'big and warm, the encore after dark',
 'juniper-cold':'herbal and bright, a clean chorus','juniper-hot':'slow and herbal, the late-night set'};
// DRINKS['classic-cold'] = { key, flavour, temp, f (flavour info), t (temp info), short: '超經典 冷飲' }
const DRINKS={};for(const f in FLAVOURS)for(const t in TEMPS)DRINKS[f+'-'+t]={key:f+'-'+t,flavour:f,temp:t,f:FLAVOURS[f],t:TEMPS[t],short:FLAVOURS[f].zh.replace(/^酸室/,'')+' '+TEMPS[t].zh};

// neon detection-box colours, one per band
const NEON=['#c8f53c','#ff3fbf','#3fe0ff','#ffe14a','#ff8a3d','#8f7dff','#3cff9a','#ff5a5a'];
const INK=['#1f3dff','#5a0030','#1446e0','#e8002d','#3a0a00','#120050','#1446e0','#3a0008']; // ink for the match-card fill shape
