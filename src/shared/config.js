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
const BAR={name:'酸室',logo:'assets/sourroom.png',price:160,foam:{zh:'+優格泡泡',en:'add yogurt foam (iced)',price:180}};
// top marquee on the big screen (menu board / SOURROOM ad + credits). Edit the text here; empty strings are skipped.
const PROMO={intro:'是一間在台中第五市場的特色調飲', // follows the 酸室 logo as one sentence
 credits:'created by',logo:'assets/wv_black.svg',handle:'@whnvr.co'};
const FLAVOURS={
 classic:{n:1,zh:'辛香超經典',en:'super-duper classic cola',mark:'★',col:'#fce907',img:'assets/drinks/classic-lemon.png'},
 juniper:{n:2,zh:'草本杜松子',en:'juniper berry cola',mark:'●',col:'#d09acc',inv:true,img:'assets/drinks/classic-lemon.png'}};
const TEMPS={cold:{zh:'冷飲',en:'cold'},hot:{zh:'熱飲',en:'hot'}};
// genre → flavour (20 bands each with the current GENRE list)
const FLAVOUR_OF={'indie rock':'classic','punk & heavy':'classic','pop rock':'juniper','city pop & funk':'juniper','indie pop & folk':'juniper'};
// sign element → temperature (6 signs each)
const TEMP_OF={fire:'hot',earth:'hot',air:'cold',water:'cold'};
// DRINKS['classic-cold'] = { key, flavour, temp, f (flavour info), t (temp info), short: '辛香超經典 冷飲' }
const DRINKS={};for(const f in FLAVOURS)for(const t in TEMPS)DRINKS[f+'-'+t]={key:f+'-'+t,flavour:f,temp:t,f:FLAVOURS[f],t:TEMPS[t],short:FLAVOURS[f].zh.replace(/^酸室/,'')+' '+TEMPS[t].zh};

// band colours (bright markers from the reference image, on the #29282B background): pink, orange, blue, green, yellow
const NEON=['#ff4fd0','#ff5a14','#2b2bf0','#1aff3c','#fff23a'];
const INK=['#111','#111','#fff','#111','#111']; // text/ink drawn on top of each colour (white only on the deep blue)
