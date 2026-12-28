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
let focusTanks=false,siteIndex=1, scale=1, origin=null, card='PIP', showNames=true, showPoints=true, material=0;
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
   if(sceneVisible()&&v===incidentSite())return '<circle data-action="site'+i+'" cx="'+v.x+'" cy="'+v.y+'" r="45" fill="transparent"/>';
   return `<g transform="translate(${v.x} ${v.y})">
   <circle data-action="site${i}" r="${compact?15:i<8?34:30}" fill="${i===siteIndex?'#fc7620':'#083554'}" stroke="white" stroke-width="3"><title>${v.id} · ${t(v.a,v.b)}</title></circle>
   ${showNames&&(!compact||i===siteIndex)?'<text y="-32">'+v.id+'</text>':''}</g>`;
 }).join('');
 const line=origin===null?'':`<line x1="${origin.x}" y1="${origin.y}" x2="${s.x}" y2="${s.y}" stroke="#ffd453" stroke-width="7" stroke-dasharray="14 6"/><circle cx="${origin.x}" cy="${origin.y}" r="10" fill="#ffd453"/>`;
 return `<section class="chart"><div class="mapHead"><div class="heading"><h2>${icon("map")}${t('خريطة التمرين','Exercise map')}</h2><span>${sceneVisible()?incidentSite().id+" · FE-01 · "+status():t("اختر موقع التمرين","Select a drill site")}</span></div>
 ${twinChoice()}</div>
 ${wantTwin?"":` <div class="line">${btn('sector',t('قطاع الخزانات','Tank area'),focusTanks)}${btn('whole',t('صورة المنشأة','Facility image'),!focusTanks)}${btn('effects',effects?t('تثبيت المؤثرات','Freeze effects'):t('تحريك المؤثرات','Animate effects'))}</div>


`}
 <div class="shortcuts">${btn("mapMenu",s.id+" · "+t("الخيارات","Actions"))}<div class="windPlate">${wind==="U"?t("الريح مجهولة","Unknown wind"):t("الريح من ","Wind from ")+wind}</div>${['PIP','PDA','HAZMAT'].map(k=>btn('jump'+k,k)).join('')}</div>
 ${!field&&localMap()?'<p class="launchHint">'+t('اضغط على موقع لاختيار بلاغ أو تحريك الآليات أو فتح الخطط.','Tap a site to report an incident, dispatch or view plans.')+'</p>':''}
 ${incidentUpdates()}
 ${field?'<div class="fieldStatus"><bdi>'+incidentSite().id+' · '+fieldLabels()+'</bdi> '+(journey?t('في الطريق','En route'):arrived?phaseName():t('بلاغ حريق تدريبي · اختر التحريك','Drill fire reported · choose dispatch'))+(localMap()&&!journey&&!arrived?btn('fieldLaunch',t('تحريك الآليات','Dispatch units'),true):'')+(localMap()?btn('fieldJump',arrived?'PAR · MAYDAY':t('القيادة','Command')):'')+(localMap()?btn('fieldStop',t('إنهاء','End')):'')+'</div>':''}
 ${picking?'<p role="status">'+t("اضغط على الصورة لتحديد العلامة","Tap image to place marker")+'</p>':""}
 ${wantTwin?(twinLoading?'<p role="status">'+t('تحميل المشهد…','Loading scene…')+'</p>':facilityTwin.panel()):` <div class="mapFrame"><div class="viewport atlas${focusTanks?' sector':''}" id="atlas" tabindex="0">
 <div class="canvas05 scale${scale}"><img decoding="async" src="${highDetail?'facility.webp':'facility-lite.webp'}" width="1536" height="864" alt="${t('صورة المنشأة','Facility image')}">
 <svg class="${effects?'motion':'still'}" viewBox="0 0 1536 864"  direction="ltr" aria-label="${t('اختر الموقع من الصورة أو القائمة','Select site from image or list')}">

 ${showPoints?marker:''}${exerciseLayer()}${overlayPins()}<circle cx="${s.x}" cy="${s.y}" r="${s===incidentSite()?55:32}" stroke="#ffc453" stroke-width="6" fill="none" pointer-events="none"/>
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
 ${tab===0?(field?fieldBoard():commandPanel()):brief()}
 <section class="full siteDetails" id="siteDetails">
 <label for="sitePick">${t('اختر الموقع','Select site')}</label>
 <select id="sitePick">${sites.map((v,i)=>'<option value="'+i+'" '+(siteIndex===i?'selected':'')+'>'+v.id+' · '+t(v.a,v.b)+'</option>').join('')}</select>
 <h2>${s.id} · ${t(s.a,s.b)}</h2><p dir="ltr">X ${s.x} · Y ${s.y} px</p>
 ${tab===0&&!field&&siteIndex<8&&siteIndex!==tank-1?btn('tank'+(siteIndex+1),t('اعتماد هذا الخزان للتمرين','Set as exercise tank'),true):''}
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
   if(focusTanks){siteIndex=field&&field.site<8?field.site:tank-1;material=0;}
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

// Local map exercises use image coordinates and the same schematic roads as the twin.
// A closed branch is never a candidate, even when it has a reachable endpoint.

const incidentSite=()=>sites[field?field.site:tank-1];
const incidentXY=()=>[incidentSite().x,incidentSite().y];
const localMap=()=>typeof linkedSession==='undefined'&&tab===0&&[0,7].includes(role);

function approach(i,bearing){
 if(!sites[i]||blocked||!Object.hasOwn(Drill.directions,bearing))return null;
 const {x,y}=sites[i],[dx,dy]=Drill.directions[bearing];
 const edges=[],adj=new Map(),dist=new Map([[Drill.depot,0]]),prev=new Map();
 function connect(points,eligible=true){
   for(let j=1;j<points.length;j++){
     const a=points[j-1],b=points[j],len=Drill.length([a,b]);
     if(eligible)edges.push([a,b,len]);
     for(const [p,q] of [[a,b],[b,a]]){
       if(!adj.has(p))adj.set(p,[]);
       adj.get(p).push([q,len]);
     }
   }
 }
 for(const [id,line] of Object.entries(Drill.roads))if(!closures.includes(id))connect(line);
 connect([Drill.depot,Drill.gate],false);
 connect(['398,614',Drill.gate,'822,614','1355,614','1490,614']);
 for(const a of [822,1355])connect([a+',614',a+',38']);
 const todo=new Set(adj.keys());
 while(todo.size){
   let p=null,best=Infinity;
   for(const key of todo)if(dist.get(key)<best){best=dist.get(key);p=key;}
   if(!p)break;
   todo.delete(p);
   for(const [q,len] of adj.get(p))if(best+len<(dist.get(q)??Infinity)){
     dist.set(q,best+len);prev.set(q,p);
   }
 }
 let result=null;
 for(const [a,b,len] of edges){
   if(!dist.has(a))continue;
   const [ax,ay]=Drill.xy(a),[bx,by]=Drill.xy(b),u=bx-ax,v=by-ay;
   // Clip to the 90-degree sector centred on the direction the wind comes from.
   let lo=0,hi=1;
   for(const sign of [-1,1]){
     const nx=dx+sign*dy,ny=dy-sign*dx;
     const start=(ax-x)*nx+(ay-y)*ny,delta=u*nx+v*ny;
     if(delta>0)lo=Math.max(lo,-start/delta);
     else if(delta<0)hi=Math.min(hi,-start/delta);
     else if(start<0)hi=-1;
   }
   if(hi<lo)continue;
   const f=Math.min(hi,Math.max(lo,((x-ax)*u+(y-ay)*v)/(len*len)));
   const X=ax+u*f,Y=ay+v*f,d=Math.hypot(X-x,Y-y);
   if(d<.001)continue;
   const da=dist.get(a)+len*f,db=dist.get(b)+len*(1-f),drive=Math.min(da,db);
   if(result&&(d>result.distance+1e-7||Math.abs(d-result.distance)<1e-7&&drive>=result.length))continue;
   const p=Number(X.toFixed(5))+','+Number(Y.toFixed(5)),path=[];
   for(let k=da<=db?a:b;k;k=prev.get(k))path.unshift(k);
   if(path.at(-1)!==p)path.push(p);
   result={p,path,distance:d,length:drive,image:true};
 }
 if(result)result.length=Math.round(result.length);
 return result;
}
function fieldPoint(now,n=0){
 const path=field.route.path,length=Drill.length(path);
 const fraction=arrived?1:!journey?0:Math.min(1,Math.max(0,(now-journey.start)/field.duration));
 const lag=Math.min(76,length/(field.units.length+1))*n*Math.min(1,(1-fraction)*4);
 return Drill.position(path,Math.max(0,fraction*length-lag)/Drill.speed);
}
function fieldLabels(){
 return field.units.map(u=>fleet[u].id+(arrived?' · '+taskTitle(u):'')).join(' / ');
}
function fleetLayer(){
 if(!field)return '';
 return field.units.slice(1).map((u,i)=>{
   const point=fieldPoint(reduced()?0:performance.now(),i+1);
   // Separate parked symbols only. All routes end at the exact same staging point.
   const x=point.x,y=point.y+(arrived?(point.y<100?1:-1)*(i+1)*31:0);
   const [ax,ay]=Drill.xy(field.route.p);
   const relay=arrived?'<line x1="'+x+'" y1="'+y+'" x2="'+ax+'" y2="'+ay+'" stroke="#98ddff" stroke-width="3" stroke-dasharray="5 3"/>':'';
   return relay+'<g id="convoy'+u+'" transform="translate('+x+' '+y+')"><rect x="-30" y="-13" width="60" height="26" rx="5" fill="'+(field.rescue===u?'#94244f':'#12527d')+'" stroke="white" stroke-width="3"/><text y="6" textLength="52" lengthAdjust="spacingAndGlyphs"> '+(field.rescue===u?'RIT '+fleet[u].id:fleet[u].id)+'</text></g>';
 }).join('');
}
function goField(i,bearing,units,travel,speed=null,mode='basic'){
 if(!Object.hasOwn(exerciseModes,mode))return false;
 if(!localMap()||journey||arrived||!sites[i]||!Object.hasOwn(Drill.directions,bearing))return false;
 if(speed!==null&&(!Number.isFinite(speed)||speed<0))return false;
 const r=approach(i,bearing);
 if(travel&&(!r||units[0]!==0||units.some(u=>!fleet[u]||busy(u)||missing(u).length)))return false;
 if(field&&field.site!==i)log06('reset',primary06());
 if(wind!==bearing){wind=bearing;log06('change',wind);updateRoutes06();}
 if(i<8)tank=i+1;
 siteIndex=i;material=0;scale=1;focusTanks=i<8&&(!r||r.path.every(p=>Drill.xy(p)[0]<=750));
 showPoints=true;effects=!reduced();
 const opening=!field||field.site!==i;
 const started=opening?Date.now():field.started,firstEvent=opening?history06.length:field.firstEvent;
 field={site:i,route:r,speed,started,firstEvent,mode,triggered:false,supplyLost:false,rescue:null,tasks:["attack","supply","standby"],par:new Set(),distress:null,units:travel?units.slice():[],duration:Math.max(8500,(r?.length||0)/.13)};
 if(opening)log06('open',sites[i].id+' · FIRE · '+bearing);
 attack=freshAttack();
 if(typeof facilityTwin!=='undefined')facilityTwin.frameScene(focusTanks);
 if(speed!==null)log06('fieldWeather',sites[i].id+' · '+wind+' · '+speed+' km/h');
 if(travel){
   log06('fieldMode',sites[i].id+' · '+mode.toUpperCase());
   for(const u of units)log06('fieldDuty',sites[i].id+' · '+fleet[u].id+' · '+field.tasks[u].toUpperCase());
   dispatch();
 }
 return true;
}

// A native dialog keeps focus and Escape on the map, including on touch devices.
function mapChoices(i,event,planKey=''){
 const site=sites[i];
 if(!site||!isMap()||role===null||!document.createElement)return;
 const popup=document.createElement('dialog');
 popup.className='mapChoices';popup.setAttribute('aria-labelledby','choiceName');
 const key=(id,label,hot=false)=>'<button type="button" data-pick="'+id+'" class="'+(hot?'active':'')+'">'+label+'</button>';
 const editable=localMap(),locked=journey||arrived;
 const sample=editable&&role===0&&!history06.length&&!exampleShift&&people.every(p=>p.attendance===null);
 const canStart=editable&&!locked;
 const unitOptions=fleet.map((f,u)=>{
   const off=busy(u)||(!sample&&missing(u).length);
   return '<label><input type="checkbox" value="'+u+'" '+(!off?'checked ':'')+(u===0||off?'disabled':'')+'>'+f.id+(off?' · '+t('غير متاحة','Unavailable'):'')+'</label>';
 }).join('');
 popup.innerHTML=`<div class="choiceTitle"><strong id="choiceName">${site.id} · ${t(site.a,site.b)}</strong>${key('close',t('إغلاق','Close'))}</div>
 <div class="choiceTabs">${key('PIP','PIP')}${key('PDA','PDA')}${key('leak',hazWrite()?t('تسرّب','Leak'):t('التسرّب المشترك','Shared leak'))}</div>
 <div class="choicePlan"></div>
 <div class="choiceActions">
 ${canStart?`<label>${t('الريح قادمة من','Wind from')}<select id="choiceWind">${['N','E','S','W','U'].map((w,j)=>'<option value="'+w+'" '+(wind===w?'selected':'')+'>'+t(['الشمال','الشرق','الجنوب','الغرب','مجهولة'][j],['North','East','South','West','Unknown'][j])+'</option>').join('')}</select></label>
 <label>${t('سرعة افتراضية اختيارية · كم/س','Optional simulated speed · km/h')}<input id="fieldSpeed" type="number" min="0" step="any" placeholder="—" value="${field?.site===i?field.speed??'':''}"></label>
 ${exerciseOptions(i)}
 <p id="choiceRoute" role="status"></p>
 <div class="choiceUnits">${unitOptions}</div>
 <p>${sample?t('البدء يحمّل حضوراً وفحوصاً افتراضية.','Starting loads sample attendance and checks.'):t('الآلية الرئيسية مطلوبة. راجع الفحوص والتكليفات عند تعذّر التحرك.','Lead unit required. Check assignments and inspections if unavailable.')}</p>
 <div class="choiceTabs">${key('report',t('بلاغ حريق تدريبي','Report drill fire'))}${key('go',t('تحريك الآليات','Dispatch units'),true)}</div>`:
 editable?(arrived&&site===incidentSite()?deploymentControls().replaceAll('data-action=','data-intervene='):'')+'<p>'+t('أنهِ الرحلة الحالية قبل بدء بلاغ آخر.','Finish this trip before starting another.')+'</p>'+key('end',t('إنهاء الرحلة الحالية','End current trip')):
 tab===0&&i<8&&!locked?key('select',t('اعتماد خزان التمرين','Select exercise tank')):''}
 </div>`;
 document.body.append(popup);
 const q=selector=>popup.querySelector(selector),bearing=q('select');
 const actions=q('.choiceActions'),plan=q('.choicePlan');
 function showPlan(k){
   const type=profiles[site.id.split('-')[0]],record=edits.records[k+'-'+i]?.at(-1);
   actions.hidden=true;
   plan.innerHTML='<h3>'+k+' · '+site.id+'</h3><p>'+t(type[0],type[1])+' · '+t(type[2],type[3])+'</p><p>'+
    (k==='PIP'?t('راجع المداخل ومصادر المياه على مخطط معتمد.','Verify access and water on an approved plan.'):t('أكد رمز الموقع وسجّل الموارد المطلوبة ووقت الوصول.','Confirm the site ID and record resources and arrival time.'))+'</p>'+
    '<p>'+t('بطاقة تدريبية غير معتمدة','Unapproved training card')+'</p><div class="memo" dir="auto">'+(record?safeText(record.value):t('لا توجد خطة محفوظة لهذا الموقع.','No saved plan for this site.'))+'</div>'+
    '<div class="choiceTabs">'+key('menu',t('رجوع','Back'))+key('details',t('تفاصيل البطاقة','Full card'))+'</div>';
   planKey=k;
 }
 function refresh(){
   const r=approach(i,bearing.value);
   const reason=bearing.value==='U'?t('حدّد مصدر الريح','Choose a wind direction'):blocked?t('مخرج المحطة مغلق','Station exit closed'):t('لا توجد نقطة متاحة في جهة مصدر الريح.','No reachable upwind point.');
   q('#choiceRoute').textContent=r?t('أقرب نقطة من جهة مصدر الريح · رسم تدريبي فقط · ','Nearest upwind point · illustrative only · ')+r.distance.toFixed(1)+' px · STG '+r.p:reason;
   q('[data-pick=go]').disabled=!r||!q('.choiceUnits input').checked;
   q('[data-pick=report]').disabled=bearing.value==='U';
 }
 if(bearing){bearing.onchange=refresh;refresh();}
 if(planKey)showPlan(planKey);
 popup.onclose=()=>popup.remove();
 popup.onclick=e=>{
   const intervention=e.target.closest('button')?.dataset.intervene;
   if(intervention&&localMap()&&arrived&&site===incidentSite()){
     popup.close();popup.remove();
     applyAction(intervention);render();mapChoices(i,event);return;
   }
   const a=e.target.closest('button')?.dataset.pick;
   if(!a)return;
   if(a==='PIP'||a==='PDA'){showPlan(a);return;}
   if(a==='menu'){actions.hidden=false;plan.innerHTML='';return;}
   if(a==='close'){popup.close();return;}
   if(a==='end'){
     if(!localMap())return;
     if(field){if(!endLocalExercise())return;}
     else{if(!confirm(t('إنهاء الرحلة؟','End trip?')))return;resetTrip(true);}
   }
   const picked=q('#fieldMode')?.value;
   const mode=Object.hasOwn(exerciseModes,picked)?picked:'basic';
   const speedInput=q('#fieldSpeed');
   if((a==='report'||a==='go')&&speedInput?.reportValidity&&!speedInput.reportValidity())return;
   const speed=speedInput?.value&&speedInput.type==='number'?Number(speedInput.value):null;
   const picks=Array.from(popup.querySelectorAll('.choiceUnits input:checked'),el=>+el.value);
   popup.close();
   siteIndex=i;material=0;
   if(a==='leak'){hazClick('openHaz');return;}
   if(a==='details'){card=planKey;render();$('siteDetails').scrollIntoView({block:'start'});return;}
   if(a==='select'){document.querySelector('[data-action="tank'+(i+1)+'"]')?.click();return;}
   if(!localMap())return;
   if(a!=='end'){
     if(sample)loadExample();
     if(!goField(i,bearing.value,picks,a==='go',speed,mode)){render();mapChoices(i);return;}
   }
   render();$('atlas')?.scrollIntoView({block:'center'});
 };
 popup.showModal();
 if(event&&event.clientX&&innerWidth>=720){
   const box=popup.getBoundingClientRect();
   popup.style.margin='0';popup.style.right='auto';popup.style.bottom='auto';
   popup.style.left=Math.max(8,Math.min(innerWidth-box.width-8,event.clientX+14+box.width<innerWidth?event.clientX+14:event.clientX-box.width-14))+'px';
   popup.style.top=Math.max(8,Math.min(innerHeight-box.height-8,event.clientY-50))+'px';
 }
}

// Local exercise only. Accountability is reported by the operator, never inferred
// from the moving symbols, BA pressure, an elapsed timer or an arrival event.
function membersOnScene(){
 return field.units.flatMap(u=>roster(u).map(p=>people.indexOf(p)));
}
function taskTitle(u){
 return t(...exerciseTasks[field.tasks[u]]);
}
function elapsedDrill(){
 const seconds=Math.max(0,Math.floor((Date.now()-field.started)/1000));
 return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
}
function incidentAlert(){
 if(!field?.distress)return '';
 const d=field.distress;
 return '<div class="drillAlarm" role="alert"><bdi dir="ltr">MAYDAY · '+people[d.person].id+' · '+incidentSite().id+'</bdi> · '+
   t('تمرين فقط، لم يُرسل نداء حقيقي','Exercise only. No actual alert sent.')+' · '+
   (d.ack?t('تم الاستلام، الحالة مفتوحة','Acknowledged, still open'):t('بانتظار الاستلام','Awaiting acknowledgement'))+'</div>';
}
function fieldBoard(){
 const s=incidentSite(),ids=membersOnScene(),d=field.distress;
 const count=ids.filter(i=>field.par.has(i)).length;
 const unitList=field.units.map(u=>{
   const members=roster(u);
   return '<div class="unitRow"><div class="heading"><strong dir="ltr">'+fleet[u].id+'</strong><b>'+taskTitle(u)+'</b></div>'+
     '<bdi dir="ltr">'+members.map(p=>p.id).join(' · ')+'</bdi>'+taskPicker(u)+'</div>';
 }).join('');
 const options=ids.map(i=>'<option value="'+i+'">'+people[i].id+' / '+fleet[people[i].unit].id+'</option>').join('');
 const tally=ids.map(i=>btn('par-'+i,(field.par.has(i)?'✓ ':'○ ')+people[i].id,field.par.has(i),d?.person===i)).join('');
 return `<section class="dispatch fieldBoard">
 <div class="heading"><h2>${icon('dispatch')}${t('قيادة التمرين','Exercise command')}</h2><bdi id="drillClock">${elapsedDrill()}</bdi></div>
 <strong dir="ltr">${s.id} · FIRE</strong><p>${t(s.a,s.b)}</p>
 <p>${t('الريح من','Wind from')} <bdi>${wind}</bdi> · <bdi dir="auto">${field.speed===null?t('السرعة غير مدخلة','Speed not set'):field.speed+' km/h'}</bdi></p>
 ${field.route?'<div class="routeInfo"><bdi dir="ltr">STG · '+field.route.p+'</bdi><p>'+t('المسافة إلى الموقع','Distance to site')+' · '+field.route.distance.toFixed(1)+' px</p></div>':routeInfo(null)}
 <p>${t('مسار توضيحي للتمرين فقط.','Illustrative exercise route only.')}</p>
 <div class="scenarioCard"><b>${t(...exerciseModes[field.mode])}</b>
 ${arrived?'<div class="line">'+(attack.phase===2?btn('inject-reflash',t('محاكاة عودة الاشتعال','Simulate reignition')):field.supplyLost?btn('inject-restore',t('تسجيل عودة الإمداد','Record supply restored')):btn('inject-loss',t('محاكاة انقطاع الإمداد','Simulate supply loss')))+'</div>':''}</div>
 ${unitList}
 ${arrived?`<h3 class="parHeading">${t('حصر الأفراد','Accountability')} · PAR <bdi>${count} / ${ids.length}</bdi></h3>
 <p>${t('سجّل التأكيد اليدوي لكل فرد، بما فيهم السائقون.','Record each manual confirmation, including drivers.')}</p>
 <div class="parGrid">${tally}</div>
 <div class="line">${btn('parRestart',t('جولة حصر جديدة','New PAR round'),false,count===0)}</div>
 <div class="distressBox"><h3>MAYDAY · ${t('محاكاة','Drill')}</h3>
 ${d?'<bdi dir="ltr">'+people[d.person].id+' · '+time(d.at)+'</bdi><div class="line">'+(d.ack?btn('mayResolve',t('تسجيل انتهاء الاستغاثة','Record resolution'),false,field.rescue!==null):btn('mayAck',t('تأكيد الاستلام','Acknowledge')) )+'</div>':
 '<label>'+t('الفرد في التمرين','Drill participant')+'<select id="mayPerson" dir="ltr">'+options+'</select></label>'+btn('mayRaise',t('محاكاة نداء استغاثة','Simulate MAYDAY'))}
 ${rescueControls()}
 </div>`:journey?'<p>'+t('الحصر متاح بعد الوصول.','Accountability opens after arrival.')+'</p>':''}
 <h3>${t('أحدث أحداث التمرين','Recent exercise events')}</h3>
 <ol class="fieldEvents">${history06.slice(field.firstEvent).slice(-4).reverse().map(e=>'<li><time dir="ltr">'+time(e.at)+'</time> '+label06(e.key)+'</li>').join('')}</ol>
 </section>`;
}
function fieldAction(a){
 if(!localMap()||!field||!arrived||!(/^(par-[0-8]|parRestart|mayRaise|mayAck|mayResolve)$/.test(a)))return false;
 const d=field.distress,ids=membersOnScene(),site=incidentSite().id;
 const note=(key,i)=>log06(key,site+' · '+people[i].id+' · '+fleet[people[i].unit].id);
 if(a.startsWith('par-')){
   const i=Number(a.slice(4));
   if(!ids.includes(i)||i===d?.person)return true;
   if(field.par.delete(i))note('parUndo',i);
   else{field.par.add(i);note('parYes',i);}
 }else if(a==='parRestart'&&field.par.size){
   if(!confirm(t('بدء حصر جديد وإلغاء العلامات الحالية؟','Start a new round and clear current checks?')))return true;
   log06('parNew',site+' · '+field.par.size+'/'+ids.length);field.par.clear();
 }else if(a==='mayRaise'&&!d){
   const id=$('mayPerson')?.value,i=Number(id);
   if(!/^[0-8]$/.test(id)||!ids.includes(i))return true;
   if(!confirm(t('بدء محاكاة استغاثة دون إرسال نداء حقيقي؟','Simulate distress without sending a real alert?')+' '+people[i].id))return true;
   field.distress={person:i,at:Date.now(),ack:false};
   field.par.delete(i);
   if(i<2)stopLine(i);
   note('mayRaise',i);
 }else if(a==='mayAck'&&d&&!d.ack){
   d.ack=true;note('mayAck',d.person);
 }else if(a==='mayResolve'&&d?.ack&&field.rescue===null){
   if(!confirm(t('تسجيل انتهاء الحالة في التمرين؟ يلزم تأكيد حصر الفرد بشكل مستقل.','Record resolution? The individual still needs a separate PAR confirmation.')))return true;
   note('mayResolve',d.person);field.distress=null;
 }
 render();document.querySelector('[data-action="'+a+'"]')?.focus({preventScroll:true});return true;
}
function endLocalExercise(){
 const pending=arrived?membersOnScene().filter(i=>!field.par.has(i)):[];
 const warning=field.distress?t('استغاثة مفتوحة. سيُسجّل الإنهاء دون حلها. ','Unresolved MAYDAY. Ending will not resolve it. '):'';
 const names=pending.length?t('حصر غير مكتمل ','Incomplete PAR ')+pending.map(i=>people[i].id).join(', ')+' · ':'';
 if(!confirm((field.rescue!==null?'RIT · '+fleet[field.rescue].id+' · '+t('مهمة مفتوحة · ','Open assignment · '):'')+warning+names+t('إنهاء التمرين؟','End exercise?')))return false;
 resetTrip(true);return true;
}

// Local exercise injects are explicit scenario events, not a physical fire model.
const exerciseModes={
 basic:['حريق عادي','Basic fire'],
 loss:['انقطاع الإمداد عند السيطرة','Supply loss at containment'],
 reflash:['عودة الاشتعال بعد الإخماد','Reignition after knockdown']
};
const exerciseTasks={
 attack:['تدخل','Attack'],supply:['إمداد','Supply'],standby:['احتياط','Standby'],
 search:['بحث','Search'],rit:['إنقاذ سريع · RIT','Rapid intervention · RIT']
};
function exerciseOptions(i){
 const saved=field?.site===i?field.mode:'basic';
 return '<label>'+t('تطور التمرين','Exercise progression')+'<select id="fieldMode">'+
 Object.entries(exerciseModes).map(([k,v])=>'<option value="'+k+'" '+(saved===k?'selected':'')+'>'+t(...v)+'</option>').join('')+'</select></label>';
}
function ritUnit(){
 return field.units.find(u=>field.tasks[u]==='rit');
}
function taskPicker(u){
 if(!u||!arrived)return '';
 return '<label class="unitTask">'+t('المهمة','Task')+'<select data-duty="'+u+'" aria-label="'+fleet[u].id+' '+t('المهمة','Task')+'" '+(field.rescue===u?'disabled':'')+'>'+
 Object.entries(exerciseTasks).filter(([k])=>k!=='attack').map(([k,v])=>
 '<option value="'+k+'" '+(k===field.tasks[u]?'selected ':'')+(k==='rit'&&ritUnit()!==undefined&&ritUnit()!==u?'disabled':'')+'>'+t(...v)+'</option>').join('')+'</select></label>';
}
function setDuty(u,k){
 if(!localMap()||!field||!arrived||u===0||!field.units.includes(u)||field.rescue===u||
    !Object.hasOwn(exerciseTasks,k)||k==='attack'||field.tasks[u]===k||
    (k==='rit'&&ritUnit()!==undefined))return false;
 field.tasks[u]=k;
 log06('fieldDuty',incidentSite().id+' · '+fleet[u].id+' · '+k.toUpperCase());
 return true;
}
function injectEvent(event){
 if(!field||!localMap()||!arrived)return false;
 if(event==='loss'&&!field.supplyLost&&attack.phase<2){
   stopLine(0);stopLine(1);
   field.supplyLost=true;
   log06('supplyLost',incidentSite().id);
 }else if(event==='restore'&&field.supplyLost){
   field.supplyLost=false;log06('supplyBack',incidentSite().id);
 }else if(event==='reflash'&&attack.phase===2){
   field.reignited=true;attack.phase=0;log06('reflash',incidentSite().id);
 }else return false;
 if(event===field.mode)field.triggered=true;
 return true;
}
function triggerMode(mode){
 if(field?.mode===mode&&!field.triggered)injectEvent(mode);
}
function incidentUpdates(){
 if(!field)return '';
 const messages=[];
 if(field.supplyLost)messages.push(t('انقطع الإمداد التدريبي. توقف الرش.','Simulated supply loss. Streams stopped.'));
 if(field.reignited&&attack.phase===0)messages.push(t('عاد الاشتعال في التمرين.','Simulated reignition.'));
 if(field.rescue!==null)messages.push('RIT · '+fleet[field.rescue].id+' · '+t('مهمة إنقاذ مفتوحة','Rescue assignment open'));
 return messages.length?'<div class="injectNotice" role="status">'+messages.join(' · ')+'</div>':'';
}
function rescueControls(){
 const d=field.distress,u=ritUnit();
 if(!d)return '';
 const k=field.rescue;
 const heading='<h3>'+t('فريق الإنقاذ السريع','Rapid intervention team')+' · RIT</h3>';
 if(k!==null)return heading+'<p>'+fleet[k].id+' · '+t('مهمة إنقاذ مفتوحة','Rescue assignment open')+'</p>'+btn('ritReturn',t('تسجيل عودة الفريق','Record team return'));
 if(u===undefined)return heading+'<p>'+t('لم يُعيّن فريق RIT. اختر المهمة من وحدة دعم مشاركة.','No RIT assigned. Select the role on a participating support unit.')+'</p>';
 const same=people[d.person].unit===u;
 return heading+'<p>'+fleet[u].id+' · '+(same?t('النداء من نفس الفريق.','Call from the same team.'):d.ack?t('بانتظار قرار القائد','Awaiting command decision'):t('لم يُؤكّد الاستلام بعد','Awaiting acknowledgement'))+'</p>'+
 btn('ritSend',t('تفعيل RIT في التمرين','Activate simulated RIT'),true,same||!d.ack);
}
function changeExercise(a){
 if(!field||!localMap()||!arrived)return false;
 const d=field.distress,u=ritUnit();
 if(a==='ritSend'){
   if(!d?.ack||field.rescue!==null||u===undefined||people[d.person].unit===u)return true;
   field.rescue=u;
   for(const p of roster(u))field.par.delete(people.indexOf(p));
   log06('ritSend',incidentSite().id+' · '+fleet[u].id+' · '+people[d.person].id);
 }else if(a==='ritReturn'){
   if(field.rescue===null)return true;
   if(!confirm(t('تسجيل عودة فريق التمرين؟ يبقى تأكيد الحصر مستقلاً.','Record simulated team return? PAR must be verified separately.')))return true;
   log06('ritReturn',incidentSite().id+' · '+fleet[field.rescue].id);
   field.rescue=null;
 }else if(['inject-loss','inject-restore','inject-reflash'].includes(a)){
   if(!injectEvent(a.slice(7)))return true;
 }else return false;
 render();
 return true;
}
