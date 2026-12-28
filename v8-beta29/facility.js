'use strict';
// Image-space centres supplied with the project. No geodetic transform is known.
const sites=[
...Drill.tanks.map(([x,y],i)=>({id:'TK-0'+(i+1),a:'خزان '+(i+1),b:'Tank '+(i+1),x,y})),
{"id":"TR-01","a":"خط الإنتاج 1","b":"Train 1","x":626,"y":89},
{"id":"TR-02","a":"خط الإنتاج 2","b":"Train 2","x":626,"y":187},
{"id":"TR-03","a":"خط الإنتاج 3","b":"Train 3","x":626,"y":284},
{"id":"TR-04","a":"خط الإنتاج 4","b":"Train 4","x":626,"y":380},
{"id":"TR-05","a":"خط الإنتاج 5","b":"Train 5","x":626,"y":476},
{"id":"MT-A","a":"خط الإنتاج الكبير A","b":"Mega Train A","x":1102.5,"y":148.5},
{"id":"MT-B","a":"خط الإنتاج الكبير B","b":"Mega Train B","x":1102.5,"y":374},
{"id":"FL-01","a":"الشعلة 1","b":"Flare 1","x":1404.5,"y":80},
{"id":"FL-02","a":"الشعلة 2","b":"Flare 2","x":1445.5,"y":80},
{"id":"FL-03","a":"الشعلة 3","b":"Flare 3","x":1486.5,"y":80},
{"id":"FS-01","a":"محطة الإطفاء","b":"Fire station","x":638,"y":562.5},
{"id":"E-01","a":"آلية الإطفاء 1","b":"Fire engine 1","x":637.5,"y":608},
{"id":"E-02","a":"آلية الإطفاء 2","b":"Fire engine 2","x":669.5,"y":608},
{"id":"E-03","a":"آلية الإطفاء 3","b":"Fire engine 3","x":701.5,"y":608},
{"id":"E-04","a":"آلية الإطفاء 4","b":"Fire engine 4","x":733.5,"y":608},
{"id":"UT-01","a":"وحدة الخدمات ١","b":"Utilities 1","x":1432.5,"y":259},
{"id":"UT-02","a":"وحدة الخدمات ٢","b":"Utilities 2","x":1432.5,"y":409.5},
{"id":"UT-03","a":"وحدة الخدمات ٣","b":"Utilities 3","x":1432.5,"y":555},
{"id":"SS-01","a":"محطة الكهرباء","b":"Substation","x":1171.5,"y":554},
{"id":"BL-01","a":"مبنى الخدمات","b":"Service building","x":929.5,"y":555},
{"id":"JT-01","a":"الرصيف البحري","b":"Marine jetty","x":730,"y":743.5},
{"id":"LNG-01","a":"ناقلة الغاز","b":"LNG carrier","x":1109,"y":767}
];
const profiles={
 TK:['محاكي تسرب خزان','Tank leak exercise','مشغّل التخزين','Storage operator'],
 TR:['إنذار خط إنتاج','Process line alarm','مشغّل الإنتاج','Process operator'],
 MT:['إنذار غاز','Gas alarm','مشرف الإنتاج','Process supervisor'],
 FL:['بلاغ عن الشعلة','Flare report','مشغّل الشعلة','Flare operator'],
 FS:['جاهزية المحطة','Station readiness','قائد المناوبة','Shift commander'],
 E:['تعطل آلية','Vehicle breakdown','مسؤول الآليات','Fleet lead'],
 UT:['توقف مرفق','Utility outage','مسؤول المرافق','Utilities lead'],
 SS:['إنذار كهربائي','Electrical alarm','مشرف الكهرباء','Electrical lead'],
 BL:['حصر الشاغلين','Occupant accountability','مسؤول المبنى','Building coordinator'],
 JT:['بلاغ الرصيف','Jetty incident','منسق الرصيف','Jetty coordinator'],
 LNG:['تنسيق السفينة والرصيف','Ship and shore coordination','منسق العمليات البحرية','Marine coordinator']
};
let focusTanks=true,siteIndex=1, scale=1, origin=null, card='PIP', showNames=true, showPoints=true, material=0;
const spanPx=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y).toFixed(1);
// The 2D map has no renderer dependency. Fetch it only after explicit selection.
let wantTwin=false,twinLoading=false,twinError=false,twinDispose=null;
function twinChoice(){
 return '<div class="line viewChoice">'+btn('flatView',t('خريطة خفيفة · 2D','Light map · 2D'),!wantTwin)+
 btn('twinView',t('المشهد الثلاثي · 3D','Facility model · 3D'),wantTwin,twinLoading)+'</div>'+
 (twinError?'<p role="status" class="notice">'+t('تعذر عرض النموذج. الخريطة الثنائية متاحة.','Model unavailable. The 2D map is available.')+'</p>':'');
}
function loadTwin(){
 if(typeof facilityTwin!=='undefined'||twinLoading)return;
 twinLoading=true;
 const script=document.createElement('script');
 script.src='twin.js';
 script.onload=script.onerror=()=>{
   twinLoading=false;
   if(typeof facilityTwin==='undefined'){twinError=wantTwin;wantTwin=false;}
   if(role!==null&&isMap())render();
   else if(role!==null&&tab===12&&review3D){
     if(typeof facilityTwin==='undefined')reviewFallback();
     else refreshReplay();
   }
 };
 document.head.append(script);
}
function requestTwin(){
 wantTwin=true;twinError=false;loadTwin();
}
function disposeTwin(){
 if(twinDispose)twinDispose();
 twinDispose=null;
}
function mountTwin(){
 if(!wantTwin||twinLoading||typeof facilityTwin==='undefined')return;
 try{twinDispose=facilityTwin.mount();}
 catch(error){console.warn('3D view unavailable',error);wantTwin=false;twinError=true;render();}
}

function facilityMap(){
 const s=sites[siteIndex],p=profiles[s.id.split('-')[0]];
 const marker=sites.map((v,i)=>{
   const compact=/^(E|FL)-/.test(v.id);
   if(focusTanks&&i>=8)return '';
   if(i===tank-1)return '<circle data-action="site'+i+'" cx="'+v.x+'" cy="'+v.y+'" r="45" fill="transparent"/>';
   return `<g transform="translate(${v.x} ${v.y})">
   <circle data-action="site${i}" r="${compact?15:26}" fill="${i===siteIndex?'#fc7620':'#083554'}" stroke="white" stroke-width="3"><title>${v.id} · ${t(v.a,v.b)}</title></circle>
   ${showNames&&(!compact||i===siteIndex)?'<text y="-32">'+v.id+'</text>':''}</g>`;
 }).join('');
 const line=origin===null?'':`<line x1="${origin.x}" y1="${origin.y}" x2="${s.x}" y2="${s.y}" stroke="#ffd453" stroke-width="7" stroke-dasharray="14 6"/><circle cx="${origin.x}" cy="${origin.y}" r="10" fill="#ffd453"/>`;
 return `<section class="chart"><div class="mapHead"><div class="heading"><h2>${icon("map")}${t('خريطة التمرين','Exercise map')}</h2><span>TK-0${tank} · FE-01 · ${status()}</span></div>
 ${twinChoice()}</div>
 ${wantTwin?"":` <div class="line">${btn('sector',t('قطاع الخزانات','Tank area'),focusTanks)}${btn('whole',t('صورة المنشأة','Facility image'),!focusTanks)}${btn('effects',effects?t('تثبيت المؤثرات','Freeze effects'):t('تحريك المؤثرات','Animate effects'))}</div>


`}
 <div class="shortcuts"><div class="windPlate">${wind==="U"?t("الريح مجهولة","Unknown wind"):t("الريح من ","Wind from ")+wind}</div>${['PIP','PDA','HAZMAT'].map(k=>btn('jump'+k,k)).join('')}</div>
 ${picking?'<p role="status">'+t("اضغط على الصورة لتحديد العلامة","Tap image to place marker")+'</p>':""}
 ${wantTwin?(twinLoading?'<p role="status">'+t('تحميل المشهد…','Loading scene…')+'</p>':facilityTwin.panel()):` <div class="mapFrame"><div class="viewport atlas${focusTanks?' sector':''}" id="atlas" tabindex="0">
 <div class="canvas05 scale${scale}"><img decoding="async" src="${highDetail?'facility.webp':'facility-lite.webp'}" width="1536" height="864" alt="${t('صورة المنشأة','Facility image')}">
 <svg class="${effects?'motion':'still'}" viewBox="0 0 1536 864"  direction="ltr" aria-label="${t('اختر الموقع من الصورة أو القائمة','Select site from image or list')}">

 ${showPoints?marker:''}${exerciseLayer()}${overlayPins()}<circle cx="${s.x}" cy="${s.y}" r="${siteIndex===tank-1?55:32}" stroke="#ffc453" stroke-width="6" fill="none" pointer-events="none"/>
 <g pointer-events="none">${line}</g></svg></div></div></div>
 <div class="line zoom">${btn('less','−',false,scale===1)}${btn('fit',scale+'×')}${btn('more','+',false,scale===4)} ${btn('water',t('مياه افتراضية','Demo water'),showWater)}${btn('points',t('المواقع','Sites'),showPoints)}${btn('names',t('الأسماء','Labels'),showNames,!showPoints)}</div>
`}
 ${arrived?'<div class="incidentStatus">'+t('تمرين','Exercise')+' · '+phaseName()+'</div>'+crewPanel()+(tab===0?deploymentControls():''):''}
 ${tab===0?'':routeInfo(route())}${roadPanel()}
 ${showWater?'<p class="notice">'+t('H1 وH2 مثالان للتدريب. مواقع المياه غير مؤكدة.','H1 and H2 are exercise markers only. Water locations are unverified.')+'</p>':''}
 ${wantTwin?"":` <p class="legendNote">${t('السهم لحركة الريح · STG تجمع تدريبي · المسار تقديري','Arrow shows wind flow · STG exercise staging · Illustrative route')}</p>
 <p>${t('مرجع الصورة أعلى اليسار. القياس مستقيم بالبكسل، دون معايرة جغرافية.','Top-left image origin. Straight-line pixels only, no geographic calibration.')}</p>
 <div class="line">${btn('startPx',t('تثبيت نقطة البداية','Set start'))}${btn('clearPx',t('مسح القياس','Clear measurement'),false,!origin)}</div>
 ${origin?'<strong dir="ltr">'+origin.id+' → '+s.id+' · '+spanPx(origin,s)+' px</strong>':''}
`}
 </section>
 ${tab===0?commandPanel():brief()}
 <section class="full siteDetails" id="siteDetails">
 <label for="sitePick">${t('اختر الموقع','Select site')}</label>
 <select id="sitePick">${sites.map((v,i)=>'<option value="'+i+'" '+(siteIndex===i?'selected':'')+'>'+v.id+' · '+t(v.a,v.b)+'</option>').join('')}</select>
 <h2>${s.id} · ${t(s.a,s.b)}</h2><p dir="ltr">X ${s.x} · Y ${s.y} px</p>
 ${tab===0&&siteIndex<8&&siteIndex!==tank-1?btn('tank'+(siteIndex+1),t('اعتماد هذا الخزان للتمرين','Set as exercise tank'),true):''}
 <div class="line">${['PIP','PDA','HAZMAT'].map(k=>btn('card'+k,k,k===card)).join('')}</div>
 <p>${t('بطاقة تدريبية غير معتمدة','Unapproved training card')}</p>
 ${card==='HAZMAT'?hazmatCard():card==='PIP'?'<h3>'+t('التخطيط المسبق','Pre-incident planning')+'</h3><p>'+t(p[0],p[1])+'</p><p>'+t('جهة التنسيق الافتراضية · ','Simulated liaison · ')+t(p[2],p[3])+'</p><p>'+t('حدّد المداخل ومصادر المياه على مخطط معتمد قبل التمرين.','Verify access and water sources on an approved plan before the drill.')+'</p>':'<h3>'+t('مراجعة الاستجابة','Response review')+'</h3><p>'+t(p[0],p[1])+'</p><p>'+t('أكد رمز الموقع مع ','Confirm the site ID with ')+t(p[2],p[3])+t(' وسجّل الموارد المطلوبة ووقت الوصول في سجل التمرين.',' and document resources and arrival time in the exercise log.')+'</p>'}
 ${card==="HAZMAT"?"":recordPanel(card+"-"+siteIndex,s.id+" · "+card,"savePlan")}
 </section>${pinPanel()}`;
}
let highDetail=false;
function updateZoom(){
 const canvas=$('atlas')?.querySelector?.('.canvas05');
 if(!canvas)return false;
 canvas.className='canvas05 scale'+scale;
 if(scale>1&&!highDetail){
   highDetail=true;
   canvas.querySelector('img').src='facility.webp';
 }
 const control=a=>document.querySelector('.zoom [data-action="'+a+'"]');
 control('less').disabled=scale===1;
 control('more').disabled=scale===4;
 control('fit').textContent=scale+'×';
 centerAtlas();
 return true;
}
function atlasAction(a){
 if(a==='flatView'){wantTwin=false;twinError=false;return true;}
 if(a==='twinView'){requestTwin();return true;}
 if(/^site\d+$/.test(a)&&sites[+a.slice(4)]){siteIndex=+a.slice(4);material=0;if(siteIndex>=8)focusTanks=false;}
 else if(a==='sector'||a==='whole'){
   focusTanks=a==='sector';scale=1;
   if(focusTanks){siteIndex=tank-1;material=0;}
 }
 else if(a==='water')showWater=!showWater;
 else if(a==='more')scale=Math.min(4,scale+1);
 else if(a==='less')scale=Math.max(1,scale-1);
 else if(a==='fit')scale=1;
 else if(a==='names'&&showPoints)showNames=!showNames;
 else if(a==='points')showPoints=!showPoints;
 else if(a==='startPx')origin=sites[siteIndex];
 else if(a==='clearPx')origin=null;
 else if(/^card(PIP|PDA|HAZMAT)$/.test(a))card=a.slice(4);
 else return false;
 return true;
}
function revealMapAction(a){
 if(/^site[0-9]+$/.test(a))$('siteDetails')?.scrollIntoView?.({block:'nearest'});
 if(a==='arrive'||a==='sector'||a.startsWith('tank'))$('atlas')?.scrollIntoView?.({block:'center'});
}
function centerAtlas(){
 if(wantTwin)return;
 const el=$('atlas'),s=sites[siteIndex];
 if(!el)return;
 el.scrollLeft=el.scrollWidth*s.x/(focusTanks?768:1536)-el.clientWidth/2;
 el.scrollTop=el.scrollHeight*s.y/(focusTanks?704:864)-el.clientHeight/2;
}
