const SPR=__SPR__,MAPSRC="__MAPL__",NAVSRC="__NAV__";
const $=s=>document.querySelector(s),W=1364,H=768;
const cv=$('#cv'),cx=cv.getContext('2d');let cw,ch,Z=3;
function rs(){cv.width=cw=innerWidth;cv.height=ch=innerHeight;Z=Math.max(1.6,Math.min(5,ch/340));cx.imageSmoothingEnabled=false}addEventListener('resize',rs);rs();
// ---------- walk mask ----------
const MIS={tree:{n:'ปลูกต้นไม้',x:310,y:215,a:'🌳'},rec:{n:'แยกขยะ',x:1165,y:300,a:'♻️'},water:{n:'ฟื้นฟูแหล่งน้ำ',x:325,y:510,a:'💧'},solar:{n:'ติดตั้งโซลาร์เซลล์',x:1110,y:600,a:'⚡'}};
const NAV_ORDER=['water','tree','rec','solar'];
const SIGN_BLOCKS=[[160,94,281,176],[1077,94,1203,176],[149,399,288,478],[1088,411,1230,484]];
const TREE_BLOCKS=[[82,146,12],[320,142,10],[375,151,9],[711,145,10],[976,156,12],[1231,154,10],[1334,146,12],[7,221,14],[54,284,12],[104,310,11],[153,330,11],[114,370,12],[10,417,12],[72,448,11],[364,455,11],[400,580,13],[550,596,13],[813,594,14],[965,546,12],[1084,497,12],[1328,224,13],[1273,281,12],[1240,314,11],[1310,383,13],[80,640,12],[132,651,14],[342,651,13],[523,641,12],[816,640,14],[1007,640,10],[1228,650,13],[1281,635,13],[220,210,12]];
const mk=document.createElement('canvas');mk.width=W;mk.height=H;let MD=new Uint8ClampedArray(W*H*4);const mi=new Image();mi.onload=()=>{const c=mk.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(mi,0,0,W,H);MD=c.getImageData(0,0,W,H).data;window.mdr=1;if(S.name&&!canWalk(S.x|0,S.y|0)){S.x=682;S.y=711}};mi.src="__MASK__";
const ok=(x,y)=>{if(x<=0||y<=0||x>=W||y>=H)return false;const i=(y*W+x)*4;return !(MD[i]>=245&&MD[i+1]>=245&&MD[i+2]>=245)};
const canWalk=(x,y)=>ok(x,y)&&!SIGN_BLOCKS.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b)&&!TREE_BLOCKS.some(([tx,ty,r])=>Math.hypot(x-tx,y-ty)<r)&&!(S.tr&&plots().some((p,i)=>S.tr[i]>=3&&Math.hypot(x-p[0],y-p[1])<12))&&!(S.done&&S.done.tree&&XT.some(([tx,ty])=>Math.hypot(x-tx,y-ty)<12));
const NAV_IMG=new Image();NAV_IMG.src=NAVSRC;
const NAV_CROP={quest:[0,0,144,144],hint:[576,0,144,144],flag:[0,144,144,144],up:[0,416,96,96]};
// ---------- assets ----------
let map=new Image();map.onerror=()=>console.error('Failed to decode the map image.');fetch(MAPSRC).then(response=>{if(!response.ok)throw new Error(`Map request failed: ${response.status}`);return response.blob()}).then(blob=>{const mapURL=URL.createObjectURL(blob);map.src=mapURL;document.documentElement.style.setProperty('--menu-map',`url("${mapURL}")`)}).catch(error=>console.error('Failed to load the map image.',error));
const ld=s=>{const i=new Image();i.src=s;return i};
const IM={};
const ART={
 bot:ld(SPR.bot),logo:ld(SPR.logo),trees:SPR.trees.map(ld),litter:SPR.litter.map(ld),
 bins:Object.fromEntries(Object.entries(SPR.bins).map(([k,v])=>[k,ld(v)])),
 solar:ld(SPR.solar),solarHouse:ld(SPR.solarHouse),
 icons:Object.fromEntries(Object.entries(SPR.icons).map(([k,v])=>[k,ld(v)]))
};
for(const g of['m','f']){IM[g]={};for(let d=0;d<4;d++){const o=SPR[g][d];IM[g][d]={idle:ld(o.idle),walk:o.walk.map(ld),run:o.run.map(ld)}}IM[g].emo=SPR.emo[g].map(ld)}
// ---------- state ----------
const DEF=()=>({name:'',ch:'m',x:682,y:711,pts:0,done:{},tr:[0,0,0,0,0],lit:[],sorted:0,wsp:[0,0,0,0,0],sol:[0,0,0],ach:{},quiz:0,steps:0,bot:0,t:480,intro:1});
let S=DEF(),mode='menu',dir=1,fr=0,mv=0,keys={},run=false,cam={x:0,y:0},sfxV=.7,musV=.4,mute=false,openPanel='',loopFrame=0,botTalkUntil=0;
const save=()=>{try{localStorage.setItem('gcud',JSON.stringify(S))}catch(e){}};
const load=()=>{try{return JSON.parse(localStorage.getItem('gcud'))}catch(e){return null}};
// ---------- audio ----------
let AC,mg,sg;function au(){if(AC)return;try{AC=new(window.AudioContext||window.webkitAudioContext)();mg=AC.createGain();sg=AC.createGain();mg.connect(AC.destination);sg.connect(AC.destination);vol();setInterval(mus,300);setInterval(()=>{if(mode=='play'&&Math.random()<.5)bird()},3500)}catch(e){}}
function vol(){if(!AC)return;mg.gain.value=mute?0:musV*.25;sg.gain.value=mute?0:sfxV}
function tn(f,d=.1,ty='square',v=.15,to=mg===undefined?0:sg,sl){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain();o.type=ty;o.frequency.value=f;if(sl)o.frequency.linearRampToValueAtTime(sl,AC.currentTime+d);g.gain.value=v;g.gain.linearRampToValueAtTime(0,AC.currentTime+d);o.connect(g);g.connect(to);o.start();o.stop(AC.currentTime+d)}
const sfx=(f,d,t,v)=>tn(f,d,t,v,sg),bird=()=>sfx(2400,.12,'sine',.05)||tn(2400,.12,'sine',.05,sg,3200);
const NOTE=[262,294,330,392,440,523];let ms=0;function mus(){if(!AC||mode=='menu'&&0)return;const p=[0,2,4,2,3,5,4,2];tn(NOTE[p[ms%8]]*(ms%32<16?1:.75),.25,'triangle',.5,mg);if(ms%2==0)tn(NOTE[0]/2,.3,'square',.3,mg);ms++}
const good=()=>[523,659,784].forEach((f,i)=>setTimeout(()=>sfx(f,.15,'square',.2),i*90)),bad=()=>sfx(120,.25,'sawtooth',.2),clk=()=>sfx(700,.05,'square',.15);
// ---------- UI helpers ----------
const show=id=>{document.querySelectorAll('.scr').forEach(e=>e.classList.remove('on'));if(id)$('#'+id).classList.add('on')};
function toast(t){const e=$('#toast');e.textContent=t;e.style.opacity=1;clearTimeout(e._t);e._t=setTimeout(()=>e.style.opacity=0,1800)}
function scheduleLoop(){if(!loopFrame)loopFrame=requestAnimationFrame(loop)}
function modal(h,variant=''){au();const card=$('#mc');card.className=('card '+variant).trim();card.innerHTML=h;$('#modal').classList.add('on');mode='ui';scheduleLoop()}
function closeM(){$('#modal').classList.remove('on');if(openPanel=='journal')$('#tJ').setAttribute('aria-pressed','false');openPanel='';mode='play';save()}
window.closeM=closeM;
let bq=[],btm;function say(lines,cb){bq=[].concat(lines);bq.cb=cb;$('#bot').style.display='flex';nextB()}
function nextB(){clk();clearTimeout(window.bt2);if(!bq.length){$('#bot').style.display='none';const c=bq.cb;bq.cb=0;if(mode=='bot')mode='play';c&&c();return}mode='bot';const t=bq.shift();let i=0;clearInterval(btm);$('#bt').textContent='';btm=setInterval(()=>{$('#bt').textContent=t.slice(0,++i);if(i%3==0)tn(500+Math.random()*200,.04,'square',.06,sg);if(i>=t.length){clearInterval(btm);window.bt2=setTimeout(nextB,4500)}},28);$('#bn').onclick=()=>{clearInterval(btm);if($('#bt').textContent.length<t.length){$('#bt').textContent=t;window.bt2=setTimeout(nextB,4500)}else nextB()}}
const FACTS={tree:'ต้นไม้ดูดซับก๊าซคาร์บอนไดออกไซด์ ให้ร่มเงา และช่วยลดอุณหภูมิในเมืองได้หลายองศา',rec:'การแยกขยะช่วยให้นำกลับมารีไซเคิลได้ ลดขยะฝังกลบ และลดมลพิษ หลัก 3R: Reduce Reuse Recycle',water:'น้ำสะอาดสำคัญต่อสัตว์น้ำและคน การไม่ทิ้งขยะลงน้ำช่วยให้ทะเลสาบมีออกซิเจนเพียงพอ',solar:'โซลาร์เซลล์เปลี่ยนแสงอาทิตย์เป็นไฟฟ้า เป็นพลังงานหมุนเวียนที่ไม่ปล่อยก๊าซเรือนกระจกขณะผลิต'};
const ACH={tree:'ผู้ปลูกต้นไม้มือใหม่',water:'ผู้พิทักษ์ทะเลสาบ',rec:'ผู้เชี่ยวชาญการรีไซเคิล',solar:'ฮีโร่พลังงานสะอาด',all:'Udon Thani Green Hero',quiz:'นักปราชญ์สีเขียว (ตอบถูก ≥6)'};
const ACH_ART={tree:'plant',water:'water',rec:'recycle',solar:'solar',all:'dashboard',quiz:'leaf'};
const prog={tree:()=>S.tr.filter(v=>v>=3).length/5,rec:()=>S.done.rec?1:(S.lit.filter(l=>l.got).length*.5+S.sorted*.5)/10,water:()=>S.wsp.filter(v=>v).length/5,solar:()=>S.sol.filter(v=>v).length/3};
const sust=()=>Math.round(Object.keys(MIS).reduce((a,k)=>a+(S.done[k]?1:prog[k]()),0)/4*100);
const lvl=()=>1+Math.floor(S.pts/120);
function addPts(n){S.pts+=n;hud()}
function hud(){$('#hn').textContent=S.name;$('#hl').textContent=lvl();$('#hp').textContent=S.pts;const s=sust();$('#hs').textContent=s;$('#hb').style.width=s+'%';$('#hi').textContent=inv().reduce((a,b)=>a+b[1],0);
const nx=NAV_ORDER.find(k=>!S.done[k]);$('#hm').textContent=nx?'ภารกิจ: '+MIS[nx].n:'ครบทุกภารกิจ! 🎉';$('#av').src=IM[S.ch].emo[0].src}
const inv=()=>[['🌱 เมล็ดพันธุ์ที่ปลูก',S.tr.filter(v=>v).length],['🗑️ ขยะที่เก็บ',S.lit.filter(l=>l.got).length],['🧴 จุดน้ำที่ทำความสะอาด',S.wsp.filter(v=>v).length],['🔋 แผงโซลาร์',S.sol.filter(v=>v).length]];
function clockStr(){const m=Math.floor(S.t)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
// ---------- missions ----------
const rnd=(a,b)=>a+Math.random()*(b-a);
const LT=[['🧴','recycle'],['🥫','recycle'],['📄','recycle'],['📦','recycle'],['🍌','organic'],['🥡','general'],['🛍️','recycle'],['🍾','recycle'],['🥫','recycle'],['🔋','hazardous']];
const LITTER_SPOTS=[[1110,250],[1150,260],[1190,250],[1230,260],[1270,250],[1095,285],[1140,300],[1180,315],[1235,300],[1290,285]];
const litterPosition=i=>LITTER_SPOTS[i]||[MIS.rec.x,MIS.rec.y];
function initLit(){S.lit=LT.map((l,i)=>{const [x,y]=litterPosition(i);return{e:l[0],c:l[1],i,x,y,got:0,s:0}})}
function updateLitPositions(){S.lit.forEach((l,i)=>{const index=l.i==null?i:l.i;if(!LT[index])return;l.i=index;l.e=LT[index][0];l.c=LT[index][1];[l.x,l.y]=litterPosition(index)})}
const plots=()=>[[174,203],[198,225],[236,225],[260,203],[220,182]];
const nearbyTreePlot=(x=S.x,y=S.y,r=36)=>{let target=-1,nearest=r;if(S.done.tree)return target;plots().forEach((p,i)=>{if(S.tr[i]!==0&&S.tr[i]!==1)return;const distance=Math.hypot(p[0]-x,p[1]-y);if(distance<nearest){target=i;nearest=distance}});return target};
const wsp=()=>[[32,540],[324,480],[320,520],[120,575],[260,575]];
const sst=()=>[[1010,580],[1110,590],[1210,580]];
const navState={enabled:true};
function guideGoal(){const k=NAV_ORDER.find(m=>!S.done[m]);return k?{k,...MIS[k]}:null}
function guideCopy(g){if(!g)return{title:'ภารกิจครบแล้ว!',progress:'',step:'ทำครบทุกภารกิจแล้ว ยอดเยี่ยม!'};let progress='',step='';if(g.k=='tree'){progress=`ปลูกและรดน้ำแล้ว ${S.tr.filter(v=>v>=3).length}/5`;step='เดินตามลูกศรไปยังพื้นที่ปลูกต้นไม้ กด E ที่แปลงเพื่อปลูกและรดน้ำ'}if(g.k=='rec'){progress=`เก็บขยะ ${S.lit.filter(l=>l.got).length}/10 · แยกแล้ว ${S.sorted}/10`;step='เดินตามลูกศรไปยังสถานีคัดแยก เก็บขยะรอบบริเวณแล้วกด E เพื่อแยก'}if(g.k=='water'){progress=`บำบัดน้ำ ${S.wsp.filter(Boolean).length}/5 จุด`;step='เดินตามลูกศรไปยังจุดบำบัดน้ำ แล้วกด E เพื่อทำภารกิจ'}if(g.k=='solar'){progress=`ติดตั้งแล้ว ${S.sol.filter(Boolean).length}/3 จุด`;step='เดินตามลูกศรไปยังพื้นที่ติดตั้งโซลาร์เซลล์ กด E ที่แผง'}return{title:'ภารกิจ: '+g.n,progress,step}}
function updateGuide(){const g=guideGoal(),set=(id,v)=>{const e=$('#'+id);if(e.textContent!==v)e.textContent=v};$('#guide').classList.toggle('on',navState.enabled);$('#tGuide').setAttribute('aria-pressed',String(navState.enabled));const copy=guideCopy(g);set('guideTitle',copy.title);set('guideProgress',copy.progress);set('guideStep',copy.step);set('guideDistance',g?Math.round(Math.hypot(g.x-S.x,g.y-S.y))+' ม.':'')}
function toggleGuide(){navState.enabled=!navState.enabled;updateGuide()}
function paintNav(canvas,crop,angle=0){if(!canvas||!NAV_IMG.complete||!NAV_IMG.naturalWidth)return;const c=canvas.getContext('2d'),[sx,sy,sw,sh]=crop;c.clearRect(0,0,canvas.width,canvas.height);c.save();c.translate(canvas.width/2,canvas.height/2);c.rotate(angle);const scale=Math.min(canvas.width/sw,canvas.height/sh),dw=sw*scale,dh=sh*scale;c.drawImage(NAV_IMG,sx,sy,sw,sh,-dw/2,-dh/2,dw,dh);c.restore()}
function paintNavWorld(kind,x,y,size,alpha=1){if(!NAV_IMG.complete||!NAV_IMG.naturalWidth)return;const [sx,sy,sw,sh]=NAV_CROP[kind];cx.save();cx.globalAlpha=alpha;cx.drawImage(NAV_IMG,sx,sy,sw,sh,x-size/2,y-size/2,size,size);cx.restore()}
function drawNavigation(){const g=guideGoal();if(!navState.enabled||!g||!NAV_IMG.complete||!NAV_IMG.naturalWidth)return;const [sx,sy,sw,sh]=NAV_CROP.up,angle=Math.atan2(g.y-S.y,g.x-S.x)+Math.PI/2;cx.save();cx.translate(S.x+24,S.y-7);cx.rotate(angle);cx.drawImage(NAV_IMG,sx,sy,sw,sh,-9,-9,18,18);cx.restore()}
function finish(k){if(S.done[k])return;S.done[k]=1;addPts(100);good();burst(S.x,S.y);
 if(k!='x')S.ach[k]=1;if(Object.keys(MIS).every(m=>S.done[m]))S.ach.all=1;save();
 openPanel='mission-complete';
 modal(`<div class="mission-alert"><img class="mission-alert-icon" src="${ART.icons[ACH_ART[k]].src}" alt=""><div class="mission-alert-copy"><h2>ภารกิจ${MIS[k].n}สำเร็จ!</h2><p class="mission-reward">ได้รับ <b>+100 Eco Points</b></p><p class="mission-achievement"><img src="${ART.icons[ACH_ART[k]].src}" alt=""><b>${ACH[k]}</b></p><p class="mission-fact"><b>รู้ไหมว่า?</b> ${FACTS[k]}</p><div class=row><button class=g onclick="closeM();afterM('${k}')">ไปต่อ <kbd class="mission-keycap">Enter</kbd></button></div></div></div>`,'mission-card')}
window.afterM=k=>{if(Object.keys(MIS).every(m=>S.done[m]))say(['เยี่ยมมาก! คุณทำครบทุกภารกิจ อุดรธานีเขียวขึ้นแล้ว!','ลองทำแบบทดสอบ Green City Quiz ได้ที่แดชบอร์ด 📊'],()=>victory())}
function ordered(title,labels,ordered,done,hint,variant=''){
 let i=0;const got=new Set();openPanel=ordered?'mission-solar':'mission-water';
 const draw=()=>{const progress=ordered?`ขั้นตอน ${Math.min(i+1,labels.length)}/${labels.length}`:`เลือกแล้ว ${got.size}/${labels.length}`;
  modal(`<div class="mission-page"><header class="mission-page-header"><span class="mission-kicker">GREEN CITY · MISSION</span><h2>${title}</h2><p>${hint}${ordered?'':' · หรือกด <kbd class="mission-keycap">E</kbd> เพื่อเก็บชิ้นถัดไป'}</p></header><div class="mission-progress-row"><span>${ordered?'ทำตามลำดับ':'เลือกให้ครบ'}</span><b>${progress}</b></div><div class="bar mission-progress"><i style="width:${got.size/labels.length*100}%"></i></div><div class="mission-choices ${variant}">${labels.map((l,j)=>{const sprite=typeof l=='object',step=ordered?`<span class="mission-choice-step">${j+1}</span>`:'',content=sprite?`${step}<img src="${l.src}" alt=""><span>${l.alt}</span>`:l,label=sprite?l.alt:l;return `<button type="button" class="tg ${sprite?'sprite-choice':''} ${got.has(j)?'disabled':''}" aria-label="${label}" ${got.has(j)?'disabled':''} onclick="T(${j})">${content}</button>`}).join('')}</div><div class="mission-actions"><button type="button" onclick="closeM()">ยกเลิก</button></div></div>`,'mission-card')};
 window.T=j=>{if(got.has(j))return;if(ordered&&j!=i){bad();toast('ลำดับไม่ถูก ลองใหม่ตามขั้นตอน');return}got.add(j);i++;sfx(600+got.size*80,.1);if(got.size==labels.length){closeM();done()}else draw()};draw()}
function interact(){au();const now=Date.now();const p=[S.x,S.y],d=(a,b,r)=>Math.hypot(a-p[0],b-p[1])<r;
 if(d(0,0,0)){}
 // tree plots
 const pl=plots(),treeTarget=nearbyTreePlot();if(treeTarget>=0){const i=treeTarget;if(S.tr[i]==0){S.tr[i]=1;sfx(150,.15,'sawtooth');toast('⛏️ ขุดดินและปลูกต้นกล้า (+5)');addPts(5)}else if(S.tr[i]==1){S.tr[i]=2;sfx(800,.2,'sine',.1);toast('🚿 รดน้ำแล้ว ต้นไม้กำลังโต...');setTimeout(()=>{S.tr[i]=3;good();toast('🌳 ต้นไม้โตแล้ว!');hud();save();if(S.tr.every(v=>v==3))finish('tree')},2000)}hud();save();return}
 if(!S.done.tree&&pl.some((q,i)=>S.tr[i]==2&&d(q[0],q[1],54))){toast('ต้นไม้ต้นนี้กำลังโต');return}
 // litter
 if(!S.done.rec){const l=S.lit.find(l=>!l.got&&d(l.x,l.y,window.mdr&&!ok(l.x|0,l.y|0)?52:34));if(l){l.got=1;sfx(900,.08);toast(`เก็บ ${l.e} แล้ว (${S.lit.filter(x=>x.got).length}/10)`);hud();if(S.lit.every(x=>x.got))setTimeout(sortGame,500);save();return}if(S.lit.every(x=>x.got)&&d(MIS.rec.x,MIS.rec.y,90)){sortGame();return}}
 const wp=wsp();for(let i=0;i<5;i++)if(!S.wsp[i]&&d(wp[i][0],wp[i][1],window.mdr&&!ok(wp[i][0]|0,wp[i][1]|0)?60:40)){const L=[['ขวดน้ำพลาสติก',0],['ถุงพลาสติก',6],['ขวดแก้ว',7],['กระป๋อง',8],['กระป๋องเครื่องดื่ม',1]].map(([alt,index])=>({src:ART.litter[index].src,alt}));ordered('ฟื้นฟูแหล่งน้ำ',L,false,()=>{S.wsp[i]=1;addPts(5);good();hud();toast('น้ำสะอาดขึ้น!');if(S.wsp.every(v=>v))finish('water')},'เลือกขยะลอยน้ำเพื่อเก็บออกจากแหล่งน้ำ');return}
 const ss=sst();for(let i=0;i<3;i++)if(!S.sol[i]&&d(ss[i][0],ss[i][1],38)){const steps=[{src:ART.solar.src,alt:'วางแผงโซลาร์เซลล์'},{src:ART.solarHouse.src,alt:'เดินสายเชื่อมต่อ'},{src:ART.icons.solar.src,alt:'เชื่อมต่อระบบไฟฟ้า'}];ordered('☀️ ติดตั้งระบบโซลาร์',steps,true,()=>{S.sol[i]=1;addPts(5);good();hud();toast('ระบบโซลาร์ทำงานแล้ว!');if(S.sol.every(v=>v))finish('solar')},'เลือกอุปกรณ์ตามลำดับขั้นตอนที่ถูกต้อง','solar-choices');return}
 for(const k in MIS)if(d(MIS[k].x,MIS[k].y,95)){const t={tree:'ปลูกต้นไม้ 5 ต้น (E ที่จุดดิน: ปลูก แล้วกด E อีกครั้งเพื่อรดน้ำ)',rec:'เก็บขยะ 10 ชิ้นรอบจุดนี้ แล้วแยกลงถัง',water:'ทำความสะอาดจุดน้ำเสีย 5 จุด',solar:'ติดตั้งระบบโซลาร์ 3 จุด'}[k];say(S.done[k]?['ภารกิจนี้สำเร็จแล้ว เยี่ยมมาก!']:['ภารกิจ'+MIS[k].n+': '+t,FACTS[k]]);return}
 if(d(S.x,S.y,1)){}
 const nearTarget=(!S.done.tree&&pl.some((q,i)=>S.tr[i]<2&&d(q[0],q[1],54)))||(!S.done.rec&&S.lit.some(l=>!l.got&&d(l.x,l.y,58)))||(!S.done.water&&wp.some((q,i)=>!S.wsp[i]&&d(q[0],q[1],72)))||(!S.done.solar&&ss.some((q,i)=>!S.sol[i]&&d(q[0],q[1],68)));
 if(nearTarget){toast('เข้าใกล้จุดภารกิจอีกนิด แล้วกด E');return}
 if(now<botTalkUntil){toast('ECO-BOT ขอพักก่อน ลองคุยใหม่อีกสักครู่');return}
 botTalkUntil=now+8000;S.bot++;const T=['ต้นไม้ 1 ต้นดูดซับคาร์บอนไดออกไซด์ได้หลายสิบกิโลกรัมต่อปี','ลองเดินไปที่ป้ายภารกิจทั้ง 4 มุมสวนนะ!','เวลาเดินไกลๆ กด Shift เพื่อวิ่ง','PM2.5 คือฝุ่นละอองขนาดเล็กไม่เกิน 2.5 ไมครอน ต้นไม้ช่วยกรองฝุ่นได้'];say('ECO-BOT: '+T[S.bot%T.length])}
function sortGame(){const items=S.lit.slice(S.sorted),cats={general:'ขยะทั่วไป',recycle:'รีไซเคิล',organic:'อินทรีย์',hazardous:'ขยะอันตราย'};let sc=0,sel=-1;openPanel='mission-sort';
 const draw=()=>{if(!items.length){closeM();S.sorted=10;addPts(Math.floor(sc/10));finish('rec');return}modal(`<div class="mission-page mission-sort"><header class="mission-page-header"><span class="mission-kicker">GREEN CITY · MISSION</span><h2>♻️ แยกขยะ</h2><p>เลือกขยะ แล้วจับคู่กับถังที่ถูกต้อง</p></header><div class="mission-sort-info"><span>คะแนน <b>${sc}</b></span><span>เหลือ <b>${items.length}</b> ชิ้น</span></div><div class="mission-sort-items">${items.map((l,i)=>`<button type="button" class="it ${i==sel?'sel':''}" draggable="true" aria-label="เลือก ${l.e}" ondragstart="event.dataTransfer.setData('t',${i})" onclick="SEL(${i})"><img src="${ART.litter[l.i].src}" alt=""></button>`).join('')}</div><div class="mission-sort-bins">${Object.entries(cats).map(([c,n])=>`<button type="button" class="bin" ondragover="event.preventDefault()" ondrop="DR('${c}',+event.dataTransfer.getData('t'))" onclick="DR('${c}',sel)"><img src="${ART.bins[c].src}" alt=""><span>${n}</span></button>`).join('')}</div><div class="mission-actions"><small>ลากขยะลงถัง หรือเลือกขยะแล้วกดถัง</small><button type="button" onclick="closeM()">ยกเลิก</button></div></div>`,'mission-card')};
 window.SEL=i=>{sel=i;clk();draw()};window.DR=(c,i)=>{if(i<0||!items[i])return;if(items[i].c==c){sc+=10;good();items.splice(i,1);S.sorted++;hud()}else{sc=Math.max(0,sc-5);bad();toast('ผิดถัง -5')}sel=-1;draw()};draw()}
// ---------- other panels ----------
const bars=()=>{const t=S.tr.filter(v=>v>=3).length,w=S.wsp.filter(v=>v).length,s=S.sol.filter(v=>v).length,l=S.lit.filter(x=>x.got).length;return[['🌳 พื้นที่สีเขียว',t*120+(S.done.tree?200:0),'ตร.ม.',prog.tree()],['♻️ ขยะที่เก็บ/แยกแล้ว',l+S.sorted,'ชิ้น',prog.rec()],['💧 คุณภาพน้ำ',35+Math.round(w*13),'/100',w/5],['⚡ พลังงานสะอาด',s*250+(S.done.solar?100:0),'kWh/วัน',s/3],['🌫️ ลดคาร์บอน (จำลอง)',t*22+l*1+s*60+w*5,'kg CO₂',Math.min(1,(t*22+l+s*60+w*5)/300)],['🏙️ ความยั่งยืนของเมือง',sust(),'%',sust()/100]]};
function dash(){openPanel='dashboard';modal(`<h2>📊 Smart Green City Dashboard</h2><small>*ตัวเลขจำลองเพื่อการเรียนรู้ ไม่ใช่ข้อมูลจริง</small>${bars().map(b=>`<div class=stat><b>${b[0]}</b>: <span class=cnt data-v="${b[1]}">0</span> ${b[2]}<div class=bar><i style="width:0" data-w="${Math.round(b[3]*100)}"></i></div></div>`).join('')}<div class=row><button onclick="quiz()">🧠 ทำแบบทดสอบ</button><button onclick="ach()">🏅 รางวัล</button><button class=g onclick=closeM()>ปิด</button></div>`);
 setTimeout(()=>{document.querySelectorAll('#mc .bar i').forEach(e=>e.style.width=e.dataset.w+'%')},50);document.querySelectorAll('.cnt').forEach(e=>{const v=+e.dataset.v;let c=0;const t=setInterval(()=>{c+=Math.max(1,v/20);if(c>=v){c=v;clearInterval(t)}e.textContent=Math.round(c)},30)})}
function ach(){modal(`<h2>ความสำเร็จ</h2>${Object.entries(ACH).map(([k,v])=>`<div class="stat achievement-row" style="opacity:${S.ach[k]?1:.48}"><img src="${ART.icons[ACH_ART[k]].src}" alt=""> <span>${S.ach[k]?'สำเร็จ':'ยังไม่สำเร็จ'} · ${v}</span></div>`).join('')}<div class=row><button onclick=closeM()>ปิด</button></div>`)}
function journal(){openPanel='journal';$('#tJ').setAttribute('aria-pressed','true');const L=Object.keys(MIS).map(k=>`${S.done[k]?'✅':'⬜'} <b>หลัก:</b> ภารกิจ${MIS[k].n} (${Math.round((S.done[k]?1:prog[k]())*100)}%)`);L.push(`${S.steps>600?'✅':'⬜'} <b>เสริม:</b> เดินสำรวจสวน (${Math.min(600,Math.floor(S.steps))}/600 ก้าว)`,`${S.bot>=3?'✅':'⬜'} <b>เสริม:</b> คุยกับ ECO-BOT 3 ครั้ง (${Math.min(3,S.bot)}/3)`,`${S.tr.some(v=>v)?'✅':'⬜'} <b>ประจำวัน:</b> ปลูกต้นไม้ 1 ต้น`,`${S.quiz?'✅':'⬜'} <b>เสริม:</b> ทำ Green City Quiz`);modal(`<div class="panel-heading"><h2>📜 สมุดภารกิจ</h2><button class="panel-close" aria-label="ปิดสมุดภารกิจ" onclick=closeM()>×</button></div>${L.map(l=>`<div class=stat>${l}</div>`).join('')}<div class=row><button onclick=closeM()>ปิด</button></div>`)}
function invP(){openPanel='inv';modal(`<h2>🎒 กระเป๋า</h2>${inv().map(i=>`<div class=stat>${i[0]}: <b>${i[1]}</b></div>`).join('')}<div class=row><button onclick=closeM()>ปิด</button></div>`)}
function drawMapSprite(ctx,kind,x,y,size,alpha=1){if(!NAV_IMG.complete||!NAV_IMG.naturalWidth)return;const [sx,sy,sw,sh]=NAV_CROP[kind];ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(NAV_IMG,sx,sy,sw,sh,x-size/2,y-size/2,size,size);ctx.restore()}
function drawMissionMap(){const canvas=$('#missionMap');if(!canvas||!map.complete||!map.naturalWidth)return;const c=canvas.getContext('2d');c.clearRect(0,0,W,H);c.imageSmoothingEnabled=true;c.drawImage(map,0,0,W,H);c.imageSmoothingEnabled=false;const active=NAV_ORDER.find(k=>!S.done[k]);for(const k of NAV_ORDER){const x=MIS[k].x,y=MIS[k].y-24;if(S.done[k])drawMapSprite(c,'flag',x,y,34,.9);else drawMapSprite(c,k==active?'quest':'hint',x,y,k==active?38:32,.96)}const player=IM[S.ch].emo[0];if(player.complete&&player.naturalWidth){c.save();c.fillStyle='#153f33';c.beginPath();c.arc(S.x,S.y-10,15,0,Math.PI*2);c.fill();c.drawImage(player,S.x-13,S.y-35,26,26);c.restore()}}
function mapP(){openPanel='map';const active=NAV_ORDER.find(k=>!S.done[k]);modal(`<canvas id="missionMap" class="mission-map" width="${W}" height="${H}" aria-label="ตำแหน่งผู้เล่นและภารกิจบนแผนที่"></canvas><div class="map-legend"><span>! ภารกิจถัดไป</span><span>? ภารกิจที่ยังไม่ทำ</span><span>ธง ภารกิจสำเร็จ</span></div><div class="map-quests">${NAV_ORDER.map(k=>`<div class="map-quest ${S.done[k]?'complete':k==active?'active':''}"><b>${S.done[k]?'⚑':k==active?'!':'?'}</b> ${MIS[k].n}</div>`).join('')}</div><div class=row style="margin-top:8px"><button onclick=closeM()>ปิด</button></div>`);drawMissionMap()}
function setP(){openPanel='settings';modal(`<h2>⚙️ ตั้งค่า</h2><div class=stat>🎵 เพลง <input type=range min=0 max=1 step=.05 value=${musV} oninput="musV=+this.value;vol()" style="width:60%"></div><div class=stat>🔊 เสียงเอฟเฟกต์ <input type=range min=0 max=1 step=.05 value=${sfxV} oninput="sfxV=+this.value;vol()" style="width:50%"></div><div class=stat><label><input type=checkbox style="width:auto" ${mute?'checked':''} onchange="mute=this.checked;vol()"> ปิดเสียงทั้งหมด</label></div><div class=row>${mode=='ui'&&S.name?`<button class=r onclick="closeM();toMenu()">เมนูหลัก</button>`:''}<button class=g onclick="if(S.name)closeM();else{$('#modal').classList.remove('on');openPanel='';mode='menu'}">ปิด</button></div>`)}
const QZ=[['ต้นไม้ช่วยดูดซับก๊าซใดจากอากาศ?',['ออกซิเจน','คาร์บอนไดออกไซด์','ไนโตรเจน'],1,'ต้นไม้ใช้ CO₂ ในการสังเคราะห์แสง'],['เปลือกกล้วยควรทิ้งลงถังสีใด?',['เขียว (เศษอาหาร)','เหลือง (รีไซเคิล)','แดง (อันตราย)'],0,'ขยะเปียกย่อยสลายได้ทำปุ๋ยหมักได้'],['พลังงานแสงอาทิตย์เป็นพลังงานแบบใด?',['สิ้นเปลือง','หมุนเวียน','ฟอสซิล'],1,'ดวงอาทิตย์ให้พลังงานต่อเนื่อง'],['วิธีใดช่วยให้แหล่งน้ำสะอาด?',['ทิ้งขยะลงน้ำ','ไม่ทิ้งขยะและช่วยเก็บขยะลอยน้ำ','เทน้ำมันลงท่อ'],1,'ขยะทำให้น้ำเสียและสัตว์น้ำเป็นอันตราย'],['PM2.5 คืออะไร?',['ฝุ่นละอองขนาดเล็กไม่เกิน 2.5 ไมครอน','ก๊าซหุงต้ม','คลื่นวิทยุ'],0,'ฝุ่นจิ๋วเข้าสู่ปอดได้'],['หลัก 3R คืออะไร?',['Reduce Reuse Recycle','Read Run Rest','Rain River Rock'],0,'ลด ใช้ซ้ำ และรีไซเคิล'],['โซลาร์เซลล์เปลี่ยนแสงอาทิตย์เป็นอะไร?',['ไฟฟ้า','น้ำ','ลม'],0,'เกิดจากปรากฏการณ์โฟโตวอลตาอิก'],['ต้นไม้ในเมืองช่วยอะไร?',['เพิ่มอุณหภูมิ','ให้ร่มเงาและลดความร้อน','เพิ่มฝุ่น'],1,'ลดเกาะความร้อนในเมือง']];
function quiz(){let i=0,sc=0;const q=()=>{if(i>=QZ.length){S.quiz=Math.max(S.quiz,1);addPts(sc*10);if(sc>=6)S.ach.quiz=1;save();modal(`<h2>ผลคะแนน</h2><p style="font-size:28px">${sc}/${QZ.length} ${sc>=6?'🎉':'💪'}</p><p>ได้รับ +${sc*10} Eco Points</p><div class=row><button onclick="quiz()">ทำอีกครั้ง</button><button class=g onclick=closeM()>ปิด</button></div>`);return}
 const o=QZ[i];modal(`<h2>🧠 ข้อ ${i+1}/${QZ.length}</h2><p>${o[0]}</p><div class=row style="flex-direction:column">${o[1].map((t,j)=>`<button onclick="QA(${j})">${t}</button>`).join('')}</div>`)};
 window.QA=j=>{const o=QZ[i],c=j==o[2];if(c){sc++;good()}else bad();modal(`<h2>${c?'✅ ถูกต้อง!':'❌ ยังไม่ถูก'}</h2><p>คำตอบ: <b>${o[1][o[2]]}</b></p><p>${o[3]}</p><div class=row><button class=g onclick="NQ()">ต่อไป</button></div>`)};window.NQ=()=>{i++;q()};q()}
window.quiz=quiz;window.dash=dash;window.ach=ach;
function victory(){const n=S.name;
 modal(`<h2>🏆 ชัยชนะ! Udon Thani Green Hero</h2><p>${n} เปลี่ยนสวนหนองประจักษ์ให้เขียวและยั่งยืนได้สำเร็จ! คะแนน ${S.pts} · ระดับ ${lvl()}</p><div class=row><button onclick="dash()">📊 แดชบอร์ด</button><button class=g onclick=closeM()>เล่นต่อ</button></div>`)}
// ---------- effects ----------
let PT=[];function burst(x,y){for(let i=0;i<40;i++)PT.push({x,y:y-20,vx:rnd(-80,80),vy:rnd(-140,-20),l:1,c:['#ffd23f','#8be28b','#fff','#6fd3ff'][i%4]})}
const BD=[...Array(5)].map((_,i)=>({x:rnd(0,W),y:rnd(20,120),v:rnd(10,25),p:i}));
const XT=[[170,195],[345,175],[120,255],[390,265],[210,335],[60,300],[1330,190],[1500,170],[1560,300],[1330,330]];
// ---------- main loop ----------
const desktopPlay=()=>matchMedia('(min-width: 768px) and (hover: hover) and (pointer: fine)').matches;
if(!desktopPlay())document.body.classList.add('desktop-required');
function toMenu(){mode='menu';show('menu');['#hud','#tools','#bot','#hint','#guide'].forEach(s=>$(s).style.display='none');$('#bCont').disabled=!load()}
function start(){if(!desktopPlay())return;S.name=S.name||'Player';if(!IM[S.ch])S.ch='m';S.tr=S.tr.map(v=>v==2?3:v);if(!S.lit.length)initLit();updateLitPositions();navState.enabled=true;if(window.mdr&&!canWalk(S.x|0,S.y|0)){S.x=682;S.y=711}show(null);$('#hud').style.display='flex';$('#hint').style.display='block';$('#tools').style.display='flex';$('#guide').style.display='';mode='play';scheduleLoop();hud();cam.x=S.x-cw/Z/2;cam.y=S.y-ch/Z/2;au();if(S.intro){S.intro=0;say(['สวัสดี! ฉันคือ ECO-BOT ผู้ช่วยแห่ง Green City! มาช่วยกันทำให้อุดรธานีสะอาดและยั่งยืนกันเถอะ!','ควบคุม: WASD/ลูกศร เดิน · Shift วิ่ง · E โต้ตอบ · M แผนที่ · I กระเป๋า · J สมุดภารกิจ · Tab สถิติ · Esc ตั้งค่า','เริ่มที่บำบัดน้ำ จากนั้นปลูกต้นไม้ คัดแยกขยะ และติดตั้งโซลาร์เซลล์ ตามลูกศรนำทาง'])}}
let last=0,stepT=0;function loop(t){loopFrame=0;if(mode=='menu')return;scheduleLoop();if(t-last<1000/60)return;const dt=Math.min(.05,(t-last)/1000||0);last=t;
 if(mode=='play'||mode=='bot'){let dx=(keys.right?1:0)-(keys.left?1:0),dy=(keys.down?1:0)-(keys.up?1:0);mv=dx||dy;
  if(mv){const l=Math.hypot(dx,dy);dx/=l;dy/=l;const sp=(run||keys.run?125:70)*dt;
   if(Math.abs(dx)>Math.abs(dy))dir=dx<0?0:2;else dir=dy<0?3:1;
   let nx=S.x+dx*sp,ny=S.y+dy*sp;if(canWalk(nx|0,S.y|0))S.x=nx;if(canWalk(S.x|0,ny|0))S.y=ny;S.steps+=sp/10;fr+=dt*(run||keys.run?10:6);stepT-=dt;if(stepT<0){sfx(90+Math.random()*30,.04,'square',.15);stepT=run||keys.run?.2:.32}}else fr=0;
  S.t+=dt*.5}
 if(S.name&&mode!='menu'){$('#ht').textContent=clockStr();if(window.mdr)updateGuide()}
 const tx=Math.max(0,Math.min(W-cw/Z,S.x-cw/Z/2)),ty=Math.max(0,Math.min(H-ch/Z,S.y-ch/Z/2));cam.x+=(tx-cam.x)*Math.min(1,dt*8);cam.y+=(ty-cam.y)*Math.min(1,dt*8);
 if(mode!='menu')draw(t/1000,dt)}
function drawSprite(img,x,y,h){if(!img||!img.complete||!img.naturalHeight)return;const w=img.naturalWidth/img.naturalHeight*h;cx.drawImage(img,Math.round(x-w/2),Math.round(y-h),Math.round(w),Math.round(h))}
function tree(x,y,s=1){drawSprite(ART.trees[5],x,y,48*s)}
function draw(t,dt){cx.setTransform(1,0,0,1,0,0);cx.fillStyle='#0c2a1a';cx.fillRect(0,0,cw,ch);if(!map.complete||mode=='menu'&&!S.name){}
 const ox=Math.round(cam.x*Z),oy=Math.round(cam.y*Z);cx.setTransform(Z,0,0,Z,-ox,-oy);cx.imageSmoothingEnabled=true;cx.drawImage(map,0,0,W,H);cx.imageSmoothingEnabled=false;
 // pond pollution
 const pq=1-(S.done.water?1:prog.water());if(pq>0){cx.fillStyle=`rgba(90,85,30,${.5*pq})`;cx.beginPath();cx.ellipse(150,510,135,42,0,0,7);cx.fill()}
 // lake shimmer
 cx.fillStyle='#fff6';for(let i=0;i<14;i++){const a=t*.5+i*1.7;cx.fillRect(560+((i*97+t*8)%560),340+(i*53)%190,3,1)}
 const ents=[];
 if(S.done.tree)XT.forEach(p=>ents.push([p[1],()=>tree(p[0],p[1],.9)]));
 const treeHint=nearbyTreePlot();plots().forEach((p,i)=>{const stage=[0,1,3,5][S.tr[i]]||0;ents.push([p[1],()=>{drawSprite(ART.trees[stage],p[0],p[1],S.tr[i]>=3?38:S.tr[i]===2?29:S.tr[i]===1?22:17);if(i===treeHint){cx.fillStyle='#fff';cx.fillText('E',p[0]-2,p[1]-20)}}])});
 if(!S.done.rec)S.lit.forEach((l,i)=>{if(!l.got)ents.push([l.y,()=>drawSprite(ART.litter[l.i==null?i:l.i],l.x,l.y+Math.sin(t*3+l.x)*1.5,15)])});
 wsp().forEach((p,i)=>{if(!S.wsp[i]&&!S.done.water)ents.push([p[1],()=>drawSprite(ART.litter[[0,6,7,8,1][i]],p[0],p[1]+Math.sin(t*2+i),15)])});
 ents.push([MIS.solar.y+10,()=>drawSprite(ART.solarHouse,MIS.solar.x,MIS.solar.y+10,43)]);
 sst().forEach((p,i)=>{ents.push([p[1],()=>{cx.globalAlpha=S.sol[i]?1:.55;drawSprite(ART.solar,p[0],p[1],28);cx.globalAlpha=1}])});
 // player
 const g=IM[S.ch][dir],run2=run||keys.run;let im=g.idle;if(mv){const seq=run2?g.run:[g.walk[0],g.idle,g.walk[1],g.idle];im=seq[Math.floor(fr)%seq.length]}
 ents.push([S.y,()=>{cx.fillStyle='#0004';cx.beginPath();cx.ellipse(S.x,S.y,9,3.5,0,0,7);cx.fill();if(im&&im.complete&&im.naturalHeight){const h=46,w=im.naturalWidth/im.naturalHeight*h;cx.drawImage(im,Math.round(S.x-w/2),Math.round(S.y-h+2),w,h)}}]);
 const bx=S.x-25+Math.sin(t*2)*3,by=S.y-31+Math.sin(t*3)*3;ents.push([S.y+1,()=>drawSprite(ART.bot,bx,by,20)]);
 ents.sort((a,b)=>a[0]-b[0]).forEach(e=>e[1]());
 drawNavigation();
 const next=NAV_ORDER.find(k=>!S.done[k]);if(navState.enabled&&next)paintNavWorld('quest',MIS[next].x,MIS[next].y-42,28,.94);
 if(S.done.solar){cx.fillStyle=`rgba(255,240,120,${.25+Math.sin(t*3)*.12})`;sst().forEach(p=>{cx.beginPath();cx.arc(p[0],p[1],30,0,7);cx.fill()})}
 // birds & particles & hint
 cx.fillStyle='#fff';BD.forEach(b=>{b.x=(b.x+b.v*dt)%W;const w=Math.sin(t*10+b.p)*2;cx.fillRect(b.x,b.y+w,5,1);cx.fillRect(b.x+1,b.y-w,3,1)});
 PT=PT.filter(p=>(p.l-=dt)>0);PT.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=200*dt;cx.fillStyle=p.c;cx.fillRect(p.x,p.y,2,2)});
 cx.fillStyle='#fff8';for(let i=0;i<6;i++)cx.fillRect((t*14+i*270)%W,(t*6+i*160)%H,2,2);
 const nr=Object.values(MIS).some(m=>Math.hypot(S.x-m.x,S.y-m.y)<95)||plots().some(p=>Math.hypot(S.x-p[0],S.y-p[1])<30);if(nr&&mode=='play'){cx.font='bold 10px "Pixelify Sans","Chakra Petch",monospace';cx.fillStyle='#173b2fcc';cx.fillRect(S.x-18,S.y-62,36,12);cx.fillStyle='#fff4d2';cx.fillText('[E] โต้ตอบ',S.x-16,S.y-53)}}
// ---------- input ----------
const KM={w:'up',arrowup:'up',s:'down',arrowdown:'down',a:'left',arrowleft:'left',d:'right',arrowright:'right',shift:'run'};
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if((k=='e'||k=='g'||k=='enter')&&e.repeat){e.preventDefault();return}if(k=='enter'&&$('#select').classList.contains('on')&&!$('#modal').classList.contains('on')){e.preventDefault();$('#bGo').click();return}if(e.target.tagName=='INPUT'&&k!='escape')return;if(KM[k]){keys[KM[k]]=1;e.preventDefault()}
 if(mode=='play'){if(k=='e')interact();if(k=='m')mapP();if(k=='i')invP();if(k=='j')journal();if(k=='g')toggleGuide();if(k=='tab'){e.preventDefault();dash()}if(k=='escape')setP()}
 else if(mode=='bot'&&(k=='e'||k==' '||k=='enter'))$('#bn').click();
 else if(mode=='ui'&&S.name){if(k=='enter'&&openPanel=='mission-complete'){e.preventDefault();$('#mc .mission-alert button.g').click()}else if(k=='e'&&openPanel=='mission-water'){e.preventDefault();const next=$('#mc .mission-choices button:not(:disabled)');if(next)next.click()}else if(k=='escape')closeM();else if(k=='tab'&&openPanel=='dashboard'){e.preventDefault();closeM()}else if(k=='m'&&openPanel=='map')closeM();else if(k=='i'&&openPanel=='inv')closeM();else if(k=='j'&&openPanel=='journal')closeM()}
 else if(mode=='ui'&&!S.name&&k=='escape'){e.preventDefault();$('#modal').classList.remove('on');openPanel='';mode='menu'}});
addEventListener('keyup',e=>{const k=KM[e.key.toLowerCase()];if(k)keys[k]=0});addEventListener('blur',()=>keys={});
$('#tMap').onclick=mapP;$('#tInv').onclick=invP;$('#tJ').onclick=()=>openPanel=='journal'?closeM():journal();$('#tGuide').onclick=toggleGuide;$('#guideClose').onclick=()=>{$('#tGuide').click()};$('#tDash').onclick=dash;$('#tSet').onclick=setP;
$('#bNew').onclick=()=>{if(!desktopPlay())return;au();clk();if(load()){modal(`<h2>เริ่มเกมใหม่?</h2><p>ความคืบหน้าเดิมจะถูกแทนที่</p><div class=row><button class=r onclick="mode='menu';show('select')">เริ่มใหม่</button><button class=g onclick="$('#modal').classList.remove('on');mode='menu'">ยกเลิก</button></div>`);return}show('select')};
$('#bCont').onclick=()=>{if(!desktopPlay())return;au();const l=load();if(l){S=Object.assign(DEF(),l);start()}};
$('#bHow').onclick=()=>{au();modal(`<h2>วิธีเล่น</h2><p>WASD / ลูกศร: เดิน · Shift: วิ่ง · E: โต้ตอบ · M: แผนที่ · I: กระเป๋า · J: ภารกิจ · G: ตัวช่วย · Tab: สถิติ · Esc: ตั้งค่า</p><p>เดินไปตามทางเดินทั้ง 4 ภารกิจ ทำให้ครบเพื่อเปลี่ยนสวนหนองประจักษ์ให้เขียว สะอาด และใช้พลังงานสะอาด</p><div class=row><button class=g onclick="$('#modal').classList.remove('on');openPanel='';mode='menu'">ตกลง</button></div>`)};
$('#bSet').onclick=()=>{au();setP()};$('#bBack').onclick=()=>show('menu');
document.querySelectorAll('.pick').forEach(p=>p.onclick=()=>{document.querySelectorAll('.pick').forEach(q=>{const selected=q===p;q.classList.toggle('sel',selected);q.setAttribute('aria-pressed',String(selected))});S.ch=p.dataset.c;clk()});
$('#bGo').onclick=()=>{if(!desktopPlay())return;au();S=DEF();S.ch=document.querySelector('.pick.sel').dataset.c;S.name=$('#nm').value.trim()||'Player';initLit();navState.enabled=true;navState.nextAt=0;save();start()};
setInterval(()=>{if(!$('#select').classList.contains('on'))return;document.querySelectorAll('.pick canvas').forEach(c=>{const x=c.getContext('2d'),im=IM[c.closest('.pick').dataset.c][1].idle;x.clearRect(0,0,120,150);x.imageSmoothingEnabled=false;if(im.complete&&im.naturalHeight){const h=130,w=Math.min(118,im.naturalWidth/im.naturalHeight*h),hh=w/im.naturalWidth*im.naturalHeight;x.drawImage(im,60-w/2,148-hh-(Date.now()%800<400?3:0),w,hh)}})},200);
window.onbeforeunload=()=>{if(S.name&&mode!='menu')save()};
document.querySelectorAll('[data-art-icon]').forEach(e=>{const key=e.dataset.artIcon;e.src=key=='bot'?ART.bot.src:ART.icons[key].src});
NAV_IMG.onload=()=>{paintNav($('#guideButtonIcon'),NAV_CROP.hint);paintNav($('#guideIcon'),NAV_CROP.hint);if(openPanel=='map')drawMissionMap()};
$('#bCont').disabled=!load();$('#mp').innerHTML=`<img alt="Green City Udon Adventure" src="${SPR.logo}">`;
