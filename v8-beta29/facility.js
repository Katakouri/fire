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
function facilityMap(){
 const s=sites[siteIndex],p=profiles[s.id.split('-')[0]];
 const marker=sites.map((v,i)=>{
   const compact=/^(E|FL)-/.test(v.id);
   if(focusTanks&&i>=8)return '';
   if(field&&arrived&&v!==incidentSite()&&field.layout?.occupied.some(([x,y,w,h])=>Math.abs(x-v.x)<w+34&&Math.abs(y-v.y)<h+46))
     return '<circle data-action="site'+i+'" cx="'+v.x+'" cy="'+v.y+'" r="27" fill="transparent"/>';
   if(sceneVisible()&&v===incidentSite())return '<circle data-action="site'+i+'" cx="'+v.x+'" cy="'+v.y+'" r="45" fill="transparent"/>';
   return `<g transform="translate(${v.x} ${v.y})">
   ${showNames&&(!compact||i===siteIndex)?'<rect x="-41" y="-55" rx="9" width="82" height="30" fill="#f7fcff" stroke="#174869" stroke-width="2" pointer-events="none"/>':''}
   <circle data-action="site${i}" r="${compact?15:i<8?34:30}" fill="${i===siteIndex?'#fc7620':'#083554'}" stroke="white" stroke-width="3"><title>${v.id} · ${t(v.a,v.b)}</title></circle>
   ${showNames&&(!compact||i===siteIndex)?'<text class="siteTag" y="-32">'+v.id+'</text>':''}</g>`;
 }).join('');
 const line=origin===null?'':`<line x1="${origin.x}" y1="${origin.y}" x2="${s.x}" y2="${s.y}" stroke="#ffd453" stroke-width="7" stroke-dasharray="14 6"/><circle cx="${origin.x}" cy="${origin.y}" r="10" fill="#ffd453"/>`;
 return `<section class="chart ${ops.wide?"wideMap":""}"><div class="mapHead"><div class="heading"><h2>${icon("map")}${t('خريطة التمرين','Exercise map')}</h2><span>${sceneVisible()?incidentSite().id+" · FE-01 · "+status():t("اختر موقع التمرين","Select a drill site")}</span></div>
 ${btn("opWide",ops.wide?t("تصغير","Restore"):t("توسيع الخريطة","Expand map"),ops.wide)}</div>
 ${opsPanel()}
 <div class="line scopeBar">${btn('sector',t('قطاع الخزانات','Tank area'),focusTanks)}${btn('whole',t('صورة المنشأة','Facility image'),!focusTanks)}${btn('effects',effects?t('تثبيت المؤثرات','Freeze effects'):t('تحريك المؤثرات','Animate effects'))}</div>
 <div class="shortcuts">${btn("mapMenu",s.id+" · "+t("الخيارات","Actions"))}<div class="windPlate">${wind==="U"?t("الريح مجهولة","Unknown wind"):t("الريح من ","Wind from ")+wind}</div>${['PIP','PDA','HAZMAT'].map(k=>btn('jump'+k,k)).join('')}</div>
 ${!field&&localMap()?'<p class="launchHint">'+t('اضغط على موقع لاختيار بلاغ أو تحريك الآليات أو فتح الخطط.','Tap a site to report an incident, dispatch or view plans.')+'</p>':''}
 ${reportStrip()}${incidentUpdates()}
 ${field?'<div class="fieldStatus"><bdi>'+incidentSite().id+' · '+fieldLabels()+'</bdi> '+(journey?t('في الطريق','En route'):arrived?phaseName():t('بلاغ حريق تدريبي · اختر التحريك','Drill fire reported · choose dispatch'))+(localMap()&&!journey&&!arrived?btn('fieldLaunch',t('تحريك الآليات','Dispatch units'),true):'')+(localMap()?btn('fieldJump',arrived?'PAR · MAYDAY':t('القيادة','Command')):'')+(localMap()?btn('fieldStop',t('إنهاء','End')):'')+'</div>':''}
 ${picking?'<p role="status">'+t("اضغط على الصورة لتحديد العلامة","Tap image to place marker")+'</p>':""}
 <div class="mapFrame"><div class="viewport atlas${focusTanks?' sector':''}" id="atlas" tabindex="0">
 <div class="canvas05 scale${scale}"><img decoding="async" src="${highDetail?'facility.webp':'facility-lite.webp'}" width="1536" height="864" alt="${t('صورة المنشأة','Facility image')}">
 <svg class="${effects?'motion':'still'}" viewBox="0 0 1536 864"  direction="ltr" aria-label="${t('اختر الموقع من الصورة أو القائمة','Select site from image or list')}">

 ${showPoints?marker:''}${exerciseLayer()}${overlayPins()}${opsLayer()}${reportLayer()}${previewAccess?'<polyline points="'+previewAccess.path.join(' ')+'" stroke="#5ffff2" stroke-width="10" fill="none" pointer-events="none"/>':''}<circle cx="${s.x}" cy="${s.y}" r="${s===incidentSite()?55:32}" stroke="#ffc453" stroke-width="6" fill="none" pointer-events="none"/>
 <g pointer-events="none">${line}</g></svg></div></div>
 <div class="mapFloat">${btn('opNorth','↑ N')}${btn('opPlus','+')}${btn('opMinus','−')}${btn('opFit','⤢')}</div>
 ${mapInset()}<div class="mapScale"><span id="pixelCount">px</span><i></i></div>
 <details class="mapLegend"><summary>${t('مفتاح الخريطة','Map key')}</summary><p>${t('الدائرة المتقطعة بلاغ، والخط السماوي طريق آلية، والسهم اتجاه هبوب الريح. القياس بالبكسل.','Dashed ring · incident. Cyan · vehicle route. Arrow · wind flow. Image pixels only.')}</p></details></div>
 <div class="line zoom">${btn('less','−',false,scale===1)}${btn('fit',scale+'×')}${btn('more','+',false,scale===4)} ${btn('water',t('مياه افتراضية','Demo water'),showWater)}${btn('points',t('المواقع','Sites'),showPoints)}${btn('names',t('الأسماء','Labels'),showNames,!showPoints)}</div>
 ${arrived?'<div class="incidentStatus">'+t('تمرين','Exercise')+' · '+phaseName()+'</div>'+crewPanel()+(tab===0?deploymentControls():''):''}
 ${tab===0?'':routeInfo(route())}${roadPanel()}
 ${showWater?'<p class="notice">'+t('H1 وH2 مثالان للتدريب. مواقع المياه غير مؤكدة.','H1 and H2 are exercise markers only. Water locations are unverified.')+'</p>':''}
 <p class="legendNote">${t('السهم لحركة الريح · STG تجمع تدريبي · المسار تقديري','Arrow shows wind flow · STG exercise staging · Illustrative route')}</p>
 <p>${t('مرجع الصورة أعلى اليسار. القياس مستقيم بالبكسل، دون معايرة جغرافية.','Top-left image origin. Straight-line pixels only, no geographic calibration.')}</p>
 <div class="line">${btn('startPx',t('تثبيت نقطة البداية','Set start'))}${btn('clearPx',t('مسح القياس','Clear measurement'),false,!origin)}</div>
 ${origin?'<strong dir="ltr">'+origin.id+' → '+s.id+' · '+spanPx(origin,s)+' px</strong>':''}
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
let highDetail=false,detailRequest=null;
function loadDetail(){
 if(highDetail||detailRequest||typeof Image==='undefined')return;
 const img=detailRequest=new Image();
 img.src='facility.webp';
 img.decode().then(()=>{
   highDetail=true;
   const current=$('atlas')?.querySelector('img');
   if(current)current.src=img.src;
 }).catch(()=>{detailRequest=null;});
}
function updateZoom(){
 const canvas=$('atlas')?.querySelector?.('.canvas05');
 if(!canvas)return false;
 canvas.className='canvas05 scale'+scale;
 $('atlas').viewKey=atlasKey();
 if(scale>1&&!highDetail){
   loadDetail();
 }
 const control=a=>document.querySelector('.zoom [data-action="'+a+'"]');
 control('less').disabled=scale===1;
 control('more').disabled=scale===4;
 control('fit').textContent=scale+'×';
 centerAtlas();insetTrack($('atlas'));
 return true;
}
function atlasAction(a){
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
function cameraCentre(s){
 if(!field?.layout||!arrived||siteIndex!==field.site||scale===1)return [s.x,s.y];
 const boxes=[[s.x,s.y,55,65],...field.layout.occupied];
 return [0,1].map(i=>(Math.min(...boxes.map(b=>b[i]-b[i+2]))+Math.max(...boxes.map(b=>b[i]+b[i+2])))/2);
}
function centerAtlas(){
 const el=$('atlas'),s=sites[siteIndex];
 if(!el)return;
 const svg=el.querySelector?.('svg'),bar=$('pixelCount');
 if(svg&&bar){const width=svg.getBoundingClientRect().width,px=width>2400?25:width>1200?50:width>600?100:200;bar.textContent=px+' px';bar.nextElementSibling.style.width=(width*px/1536)+'px';}
 const [cx,cy]=cameraCentre(s);
 el.scrollLeft=el.scrollWidth*cx/(focusTanks?768:1536)-el.clientWidth/2;
 el.scrollTop=el.scrollHeight*cy/(focusTanks?704:864)-el.clientHeight/2;
}

// Local exercises use image coordinates and schematic roads.
// A closed branch is never a candidate, even when it has a reachable endpoint.

const incidentSite=()=>sites[field?field.site:tank-1];
const incidentXY=()=>[incidentSite().x,incidentSite().y];
const localMap=()=>typeof linkedSession==='undefined'&&tab===0&&[0,7].includes(role);

// Road centrelines traced in 1536 × 864 image coordinates. Junctions are shared nodes.
const crossRoads=[
 ['398,65','833,65','1314,65'],
 ['398,155','837,155'],['398,244','842,244'],['398,334','849,334'],
 ['398,422','854,422'],['398,509','859,509'],
 ['833,65','837,155','842,244','843,262','849,334','854,422','857,468','859,509','866,614'],
 ['1314,65','1337,210','1342,262','1350,337','1362,468','1366,614'],
 ['843,262','1342,262'],['857,468','1000,468','1362,468','1518,468'],
 ['1000,468','1006,614'],['1337,210','1514,210','1516,337','1518,468','1524,614'],
 ['1350,337','1516,337'],['398,614',Drill.gate,'866,614','1006,614','1366,614','1524,614']
];
function approach(i,bearing,options=null,radius=0,avoid=[]){
 if(!sites[i]||blocked||!Object.hasOwn(Drill.directions,bearing))return null;
 const {x,y}=sites[i],[dx,dy]=Drill.directions[bearing];
 const edges=[],adj=new Map(),dist=new Map([[Drill.depot,0]]),prev=new Map();
 function connect(points,eligible=true){
   for(let j=1;j<points.length;j++){
     const a=points[j-1],b=points[j],len=Drill.length([a,b]);
     if(radius){
       const [ax,ay]=Drill.xy(a),[bx,by]=Drill.xy(b);
       const f=Math.max(0,Math.min(1,((x-ax)*(bx-ax)+(y-ay)*(by-ay))/(len*len)));
       if(Math.hypot(ax+(bx-ax)*f-x,ay+(by-ay)*f-y)<radius)continue;
     }
     if(eligible)edges.push([a,b,len]);
     for(const [p,q] of [[a,b],[b,a]]){
       if(!adj.has(p))adj.set(p,[]);
       adj.get(p).push([q,len]);
     }
   }
 }
 for(const [id,line] of Object.entries(Drill.roads)){
   if(closures.includes(id))continue;
   if(id[0]!=='E'){connect(line);continue;}
   const nodes=crossRoads.slice(1,6).map(row=>row[0]).filter(p=>Drill.xy(p)[1]>Drill.xy(line[0])[1]&&Drill.xy(p)[1]<Drill.xy(line.at(-1))[1]);
   connect([...line,...nodes].sort((a,b)=>Drill.xy(a)[1]-Drill.xy(b)[1]));
 }
 connect([Drill.depot,Drill.gate],false);
 for(const line of crossRoads)connect(line);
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
   const projection=Math.min(hi,Math.max(lo,((x-ax)*u+(y-ay)*v)/(len*len)));
   // Project onto each clipped edge, including the boundaries of already reserved bays.
   const candidates=[projection,lo,hi];
   for(const [px,py] of avoid){
     const dot=((px-ax)*u+(py-ay)*v)/(len*len);
     const across=(px-ax)*v-(py-ay)*u;
     const span=78*78-(across/len)**2;
     if(span>=0)candidates.push(dot-Math.sqrt(span)/len,dot+Math.sqrt(span)/len);
   }
   for(const f of candidates){
   if(f<lo||f>hi)continue;
   const X=ax+u*f,Y=ay+v*f,d=Math.hypot(X-x,Y-y);
   if(d<.001||avoid.some(([px,py])=>Math.hypot(X-px,Y-py)<77.9999))continue;
   const da=dist.get(a)+len*f,db=dist.get(b)+len*(1-f),drive=Math.min(da,db);
   if(!options&&result&&(d>result.distance+1e-7||Math.abs(d-result.distance)<1e-7&&drive>=result.length))continue;
   const p=Number(X.toFixed(5))+','+Number(Y.toFixed(5)),path=[];
   for(let k=da<=db?a:b;k;k=prev.get(k))path.unshift(k);
   if(path.at(-1)!==p)path.push(p);
   const candidate={p,path,distance:d,length:drive,image:true};
   if(options&&!options.some(r=>r.p===p))options.push(candidate);
   if(!result||d<result.distance-1e-7||Math.abs(d-result.distance)<1e-7&&drive<result.length)result=candidate;
   }
 }
 if(result)result.length=Math.round(result.length);
 return result;
}
// Common speed and staggered departure; finish after the last unit reaches its own stop.
function travelPlan(routes,count){
 const legs=Array.from({length:count},(_,n)=>{
   const path=(routes[n]||routes[0]).path;
   return {path,length:Drill.length(path),lag:0};
 });
 // Let the furthest truck clear a shared lane before the nearer truck parks.
 [...legs].sort((a,b)=>b.length-a.length).forEach((leg,n)=>{leg.lag=n*82;});
 const span=Math.max(0,...legs.map(l=>l.length+l.lag));
 return {legs,span,duration:Math.max(8500,span/.13)};
}
function travelPoint(plan,n,elapsed){
 const {path,length,lag}=plan.legs[n],progress=Math.max(0,Math.min(1,elapsed/plan.duration));
 const distance=progress*plan.span-lag;
 const pos=Drill.position(path,Math.max(0,Math.min(length,distance))/Drill.speed);
 return {...pos,waiting:distance<0,done:progress>=1};
}
function fieldPoint(now,n=0){
 return travelPoint(field,n,arrived?field.duration:!journey?0:now-journey.start);
}
function fieldLabels(){
 return field.units.map(u=>fleet[u].id+(arrived?' · '+taskTitle(u):'')).join(' / ');
}
function fleetLayer(){
 if(!field)return '';
 return field.units.slice(1).map((u,i)=>{
   const point=fieldPoint(reduced()?0:performance.now(),i+1);

   const [x,y]=arrived?parkPosition(field,i+1):[point.x,point.y];
   const [ax,ay]=Drill.xy(field.route.p);
   const relay=arrived&&!field.routes[i+1]?'<line x1="'+x+'" y1="'+y+'" x2="'+ax+'" y2="'+ay+'" stroke="#98ddff" stroke-width="3" stroke-dasharray="5 3"/>':'';
   return relay+'<g data-unit="'+u+'" id="convoy'+u+'" opacity="'+(point.waiting&&!reduced()?0:1)+'" transform="translate('+x+' '+y+')"><rect x="-30" y="-13" width="60" height="26" rx="5" fill="'+(field.rescue===u?'#94244f':'#12527d')+'" stroke="white" stroke-width="3"/><text y="6" textLength="52" lengthAdjust="spacingAndGlyphs"> '+(field.rescue===u?'RIT '+fleet[u].id:fleet[u].id)+'</text></g>';
 }).join('');
}
function goField(i,bearing,units,travel,speed=null,mode='basic',stage=0,radius=0){
 if(!Object.hasOwn(exerciseModes,mode))return false;
 if(!localMap()||journey||arrived||!sites[i]||!Object.hasOwn(Drill.directions,bearing))return false;
 if(speed!==null&&(!Number.isFinite(speed)||speed<0))return false;
 if(!Number.isFinite(radius)||radius<0||radius>800)return false;
 const routes=stageRoutes(i,bearing,stage,radius),r=routes[0];
 if(travel&&(!r||units[0]!==0||units.some(u=>!fleet[u]||busy(u)||missing(u).length)))return false;
 if(field&&field.site!==i){if(field.report)field.report.main=false;log06('reset',primary06());}
 if(wind!==bearing){wind=bearing;log06('change',wind);updateRoutes06();}
 if(i<8)tank=i+1;
 siteIndex=i;material=0;scale=1;focusTanks=i<8&&routes.slice(0,units.length).every(rt=>rt.path.every(p=>Drill.xy(p)[0]<=750));
 showPoints=true;effects=!reduced();
 const opening=!field||field.site!==i;
 const started=opening?Date.now():field.started,firstEvent=opening?history06.length:field.firstEvent;
 field={site:i,route:r,routes,stage,radius,bearing,ops:newOps(),speed,started,firstEvent,mode,triggered:false,supplyLost:false,rescue:null,tasks:["attack","supply","standby"],par:new Set(),distress:null,units:travel?units.slice():[],...travelPlan(routes,travel?units.length:0)};
 if(travel)field.layout=mapLayout(field);
 if(opening)log06('open',sites[i].id+' · FIRE · '+bearing);
 attack=freshAttack();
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
 const sample=editable&&role===0&&history06.every(e=>e.key==='tactical')&&!exampleShift&&people.every(p=>p.attendance===null);
 const existing=currentReport(i),continuing=!!existing&&!existing.units.length;
 const canStart=editable&&(!existing||continuing)&&(!locked||i!==field?.site);
 let kind=existing?.kind??0,level=existing?.level??1;
 const availability=fleet.map((_,u)=>!busy(u)&&(sample||!missing(u).length));
 const unitOptions=fleet.map((f,u)=>{
   const off=!availability[u];
   return '<label><input type="checkbox" value="'+u+'" '+(!off?'checked ':'')+(off?'disabled':'')+'>'+f.id+' · '+(off?busy(u)?t('مشغولة','Busy'):t('غير جاهزة','Unready'):t('متاحة','Ready'))+'</label>';
 }).join('');
 popup.innerHTML=`<div class="choiceTitle"><strong id="choiceName">${site.id} · ${t(site.a,site.b)}</strong>${key('close',t('إغلاق','Close'))}</div>
 <div class="choiceTabs planKeys">${key('PIP','PIP')}${key('PDA','PDA')}${i<30?key('leak','HAZMAT'):''}</div>
 <div class="choicePlan"></div>
 ${canStart&&!continuing?alarmMenu():''}
 <div class="choiceActions" ${canStart&&!continuing?'hidden':''}>
 ${canStart?`<div class="dispatchSheet">
 <div class="choiceTitle"><b id="alarmHeading"></b>${continuing?'':key('types',t('تغيير النوع','Change type'))}</div>
 <strong>${t('الخطورة','Severity')}</strong><div class="priorityBar">${priorities.map((a,n)=>'<button data-level="'+n+'">'+t(...a)+'</button>').join('')}</div>
 <section class="pdaReview"><b>PDA · ${t('الآليات المقترحة للتمرين','Proposed drill units')}</b><div class="choiceUnits">${unitOptions}</div><p id="pdaInfo"></p></section>
 <details class="routing"><summary>${t('الريح وطريق الوصول والتمركز','Wind, route and staging')}</summary><label>${t('الريح قادمة من','Wind from')}<select id="choiceWind">${['N','E','S','W','U'].map((w,j)=>'<option value="'+w+'" '+(wind===w?'selected':'')+'>'+t(['الشمال','الشرق','الجنوب','الغرب','مجهولة'][j],['North','East','South','West','Unknown'][j])+'</option>').join('')}</select></label>
 <label>${t('سرعة افتراضية اختيارية · كم/س','Optional simulated speed · km/h')}<input id="fieldSpeed" type="number" min="0" step="any" placeholder="—" value="${field?.site===i?field.speed??'':''}"></label>
 ${exerciseOptions(i)}
 <label>${t('نصف قطر منع مرور الآليات · px اختياري','Optional vehicle exclusion radius · px')}<input type="number" id="opRadius" min="0" max="800" placeholder="0" value="${field?.site===i?field.radius||'':''}"></label>
 <label>${t('تمركز تدريبي على الطريق','Road staging · simulation')}<select id="stage"></select></label>
 <p id="choiceRoute" role="status"></p>
 </details><p id="routeRecap"></p>
 <details class="playBook"><summary>Playbook · ${t('مراجعة التمرين','Drill review')}</summary><p id="briefing"></p><p>${sample?t('البدء يحمّل حضوراً وفحوصاً افتراضية.','Starting loads sample attendance and checks.'):t('الآلية الرئيسية مطلوبة. راجع الفحوص والتكليفات عند تعذّر التحرك.','Lead unit required. Check assignments and inspections if unavailable.')}</p>
 </details><div class="dispatchFoot">${key('go',t('إرسال PDA وإنشاء البلاغ','Dispatch PDA and create incident'),true)}
 ${continuing?key('finish',t('إغلاق البلاغ','Close incident')):key('report',t('إنشاء دون إرسال','Create without dispatch'))}${key('close',t('إلغاء','Cancel'))}</div></div>`:
 existing&&!existing.main?'<h3>'+reportTitle(existing)+'</h3><p>'+unitNames(existing)+'</p>'+(editable?key('finish',t('إغلاق البلاغ','Close incident')):''):
 editable?(arrived&&site===incidentSite()?deploymentControls().replaceAll('data-action=','data-intervene='):'')+'<p>'+(existing?reportTitle(existing):'')+'</p>'+key('end',t('إنهاء الرحلة الحالية','End current trip')):
 tab===0&&i<8&&!locked?key('select',t('اعتماد خزان التمرين','Select exercise tank')):''}
 </div>`;
 document.body.append(popup);
 const q=selector=>popup.querySelector(selector),bearing=q('select');
 const actions=q('.choiceActions'),plan=q('.choicePlan'),grid=q('.typePanel');
 let pickingType=canStart&&!continuing;
 const inputs=()=>Array.from(popup.querySelectorAll('.choiceUnits input'));
 function showStep(){
   plan.innerHTML='';actions.hidden=pickingType;
   if(grid)grid.hidden=!pickingType;
   popup.scrollTop=0;
 }
 function recommend(){
   const a=alarmTypes[kind],target=Math.min(3,Math.max(1,a[4]+a[3]-level));
   let count=0;
   inputs().forEach(el=>{el.checked=!el.disabled&&count<target;if(el.checked)count++;});
   q('#alarmHeading').textContent=a[0]+' '+alarmName(kind);
   for(const b of popup.querySelectorAll('[data-level]'))if(b.dataset)b.setAttribute('aria-pressed',String(+b.dataset.level===level));
   q('#briefing').textContent=alarmName(kind)+' · '+(i>=30?t('لا توجد خطة مرتبطة بهذه النقطة.','No site plan at this point.'):t('راجع خطة الموقع مع المدرب.','Review the site plan with the instructor.'))+' '+t('تأكد من الجاهزية واتجاه الريح ثم راجع سجل التمرين.','Check readiness and wind, then review the exercise log.');
   q('#fieldMode').closest?.('label')?.toggleAttribute('hidden',!a[5]||!!locked);
   updatePDA();
 }
 function updatePDA(){
   const chosen=inputs().filter(el=>el.checked),canGo=q('#stage').value!==''&&chosen.length>0&&(!existing?.main||chosen.some(el=>el.value==='0'));
   q('[data-pick=go]').disabled=!canGo;
   q('#pdaInfo').textContent=chosen.length?chosen.map(el=>fleet[+el.value].id).join(' + ')+' · '+t('أفراد','Crew')+' '+chosen.reduce((n,el)=>n+(sample?3:roster(+el.value).length),0):t('لا آلية محددة. يمكن تسجيل البلاغ دون إرسال.','No units selected. You can still log the incident.');
   if(chosen.length){
     const count=chosen.reduce((n,el)=>n+(sample?2:roster(+el.value).filter(p=>!p.driver&&!service[people.indexOf(p)]).length),0);
     q('#pdaInfo').textContent+=' · BA '+count+(sample?t(' · مثال',' · Sample'):'');
   }
   if(q('#stage').value!==''){
     const paths=stageRoutes(i,bearing.value,+q('#stage').value,exclusion());
     if(paths.length)q('#choiceRoute').textContent=stageInfo(paths[0],travelPlan(paths,chosen.length).duration);
   }
   q('#routeRecap').textContent=t('الريح من ','Wind from ')+bearing.value+' · '+q('#choiceRoute').textContent;
   q('[data-pick=go]').textContent=(continuing?t('تحريك الآليات','Dispatch units'):t('إرسال PDA وإنشاء البلاغ','Dispatch PDA and create incident'))+' · '+chosen.length;
 }

 function showPlan(k){
   const type=profiles[site.id.split('-')[0]],record=edits.records[k+'-'+i]?.at(-1);
   actions.hidden=true;if(grid)grid.hidden=true;
   plan.innerHTML='<h3>'+k+' · '+site.id+'</h3><p>'+t(type[0],type[1])+' · '+t(type[2],type[3])+'</p><p>'+
    (k==='PIP'?t('راجع المداخل ومصادر المياه على مخطط معتمد.','Verify access and water on an approved plan.'):t('أكد رمز الموقع وسجّل الموارد المطلوبة ووقت الوصول.','Confirm the site ID and record resources and arrival time.'))+'</p>'+
    '<p>'+t('بطاقة تدريبية غير معتمدة','Unapproved training card')+'</p><div class="memo" dir="auto">'+(record?safeText(record.value):t('لا توجد خطة محفوظة لهذا الموقع.','No saved plan for this site.'))+'</div>'+
    '<div class="choiceTabs">'+key('menu',t('رجوع','Back'))+key('details',t('تفاصيل البطاقة','Full card'))+'</div>';
   planKey=k;
 }
 const exclusion=()=>Number(q('#opRadius')?.value)||0;
 function refresh(){
   const list=stageRoutes(i,bearing.value,0,exclusion()),sel=q('#stage');
   sel.innerHTML=list.map((r,n)=>'<option value="'+n+'">'+(n?'STG '+(n+1):t('الأقرب','Nearest'))+' · '+r.distance.toFixed(1)+' px · '+r.p+'</option>').join('');
   const index=field?.site===i&&wind===bearing.value&&field.radius===exclusion()&&list[field.stage]?field.stage:0;
   sel.value=String(index||0);
   const r=list[index||0];
   const reason=bearing.value==='U'?t('حدّد مصدر الريح','Choose a wind direction'):blocked?t('مخرج المحطة مغلق','Station exit closed'):t('لا توجد نقطة متاحة في جهة مصدر الريح.','No reachable upwind point.');
   q('#choiceRoute').textContent=r?t('أقرب نقطة من جهة مصدر الريح · رسم تدريبي فقط · ','Nearest upwind point · illustrative only · ')+r.distance.toFixed(1)+' px · STG '+r.p:reason;
   if(r)q('#choiceRoute').textContent=stageInfo(r);
   q('[data-pick=go]').disabled=!r||!q('.choiceUnits input').checked;
   if(q('[data-pick=report]'))q('[data-pick=report]').disabled=bearing.value==='U';updatePDA();
 }
 if(bearing&&canStart){if(existing)bearing.value=existing.bearing;bearing.onchange=refresh;q('#opRadius').oninput=refresh;refresh();
   q('#stage').onchange=()=>{const r=stageRoutes(i,bearing.value,0,exclusion())[+q('#stage').value];if(r)q('#choiceRoute').textContent=stageInfo(r);updatePDA();};
   recommend();q('.choiceUnits').onchange=updatePDA;
 }
 if(planKey)showPlan(planKey);
 popup.onclose=()=>{popup.remove();if(i>=30&&i===sites.length-1&&siteIndex!==i&&!reports.some(c=>c.site===i)&&!document.querySelector('dialog[open]'))sites.pop();};
 popup.onclick=e=>{
   const button=e.target.closest('button');
   const data=button?.dataset;
   if(canStart&&data?.kind!==undefined){kind=+data.kind;level=alarmTypes[kind][3];pickingType=false;showStep();recommend();return;}
   if(canStart&&data?.level!==undefined){level=+data.level;recommend();return;}
   const intervention=data?.intervene;
   if(intervention&&localMap()&&arrived&&site===incidentSite()){
     popup.close();popup.remove();
     applyAction(intervention);render();mapChoices(i,event);return;
   }
   const a=e.target.closest('button')?.dataset.pick;
   if(!a)return;
   if(a==='PIP'||a==='PDA'){showPlan(a);return;}
   if(a==='types'){pickingType=true;showStep();return;}
   if(a==='menu'){showStep();return;}
   if(a==='finish'&&existing&&localMap()){
     if(existing.main){if(!endLocalExercise())return;}
     else{if(!confirm(t('إغلاق البلاغ التدريبي وتحرير آلياته؟','Close drill and release units?')))return;closeReport(existing);}
     popup.close();render();return;
   }
   if(a==='access'||a==='post'){
     if(a==='access'){
       previewAccess=stageRoutes(i,wind)[0];
       if(!previewAccess){pickingType=false;showStep();q('.routing').open=true;return;}
     }else{ops.marks.push({key:'STG',x:site.x,y:site.y});ops.visible=true;}
     popup.close();siteIndex=i;focusTanks=false;render();return;
   }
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
   if((a==='go'||a==='report')&&q('#opRadius')?.reportValidity&&!q('#opRadius').reportValidity())return;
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
     const saved=submitReport(i,kind,level,picks,a==='go',bearing.value,speed,mode,Number(q('#stage')?.value)||0,exclusion());
     if(!saved){render();mapChoices(i);return;}
     if(typeof setTimeout==='function'&&document.querySelectorAll)notifyReport(saved);
   }
   render();$('atlas')?.scrollIntoView({block:'center'});
 };
 popup.showModal();
 if(event&&event.clientX&&innerWidth>=720){
   const box=popup.getBoundingClientRect();
   popup.style.margin='0';popup.style.right='auto';popup.style.bottom='auto';
   popup.style.left=Math.max(8,Math.min(innerWidth-box.width-8,event.clientX+14+box.width<innerWidth?event.clientX+14:event.clientX-box.width-14))+'px';
   popup.style.top=Math.max(8,Math.min(innerHeight*.075,event.clientY-50))+'px';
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
 <strong dir="ltr">${field.report?reportTitle(field.report):s.id+' · FIRE'}</strong><p>${t(s.a,s.b)}</p>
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
 startWalk(u);field.tasks[u]=k;
 log06('fieldDuty',incidentSite().id+' · '+fleet[u].id+' · '+k.toUpperCase());
 return true;
}
function injectEvent(event){
 if(!field||!localMap()||!arrived)return false;
 if(event==='restore'&&field.ops&&((!field.ops.source&&field.ops.water<=0)||(field.ops.agent==='foam'&&field.ops.foam<=0))){alert(t('عبّئ المخزون من أدوات القيادة أولاً','Refill stock in map tools first'));return false;}
 if(event==='loss'&&!field.supplyLost&&attack.phase<2){
   stopLine(0);stopLine(1);
   field.supplyLost=true;
   log06('supplyLost',incidentSite().id);
 }else if(event==='restore'&&field.supplyLost){
   field.supplyLost=false;log06('supplyBack',incidentSite().id);
 }else if(event==='reflash'&&attack.phase===2){
   field.ops.growth=1;field.reignited=true;attack.phase=0;log06('reflash',incidentSite().id);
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
   startWalk(u);field.rescue=u;
   for(const p of roster(u))field.par.delete(people.indexOf(p));
   log06('ritSend',incidentSite().id+' · '+fleet[u].id+' · '+people[d.person].id);
 }else if(a==='ritReturn'){
   if(field.rescue===null)return true;
   if(!confirm(t('تسجيل عودة فريق التمرين؟ يبقى تأكيد الحصر مستقلاً.','Record simulated team return? PAR must be verified separately.')))return true;
   log06('ritReturn',incidentSite().id+' · '+fleet[field.rescue].id);
   startWalk(field.rescue);field.rescue=null;
 }else if(['inject-loss','inject-restore','inject-reflash'].includes(a)){
   if(!injectEvent(a.slice(7)))return true;
 }else return false;
 render();
 return true;
}

// Image-space command tools. Exercise markers have no geographic calibration.
const ops={wide:false,open:false,marks:[],first:null,tool:'',visible:true,smoke:true,crew:true};
const marks2D={
 ICP:['قيادة','Command'],RIT:['إنقاذ سريع','Rescue'],EMS:['إسعاف','Medical'],STG:['تجمع','Staging'],
 DECON:['تطهير','Decon'],EXIT:['إخلاء','Evacuation'],IN:['دخول','Entry'],OUT:['خروج','Exit'],
 A:['قطاع A','Sector A'],B:['قطاع B','Sector B'],C:['قطاع C','Sector C'],D:['قطاع D','Sector D'],
 MON:['مدفع ثابت','Fixed monitor'],MOB:['مدفع متنقل','Mobile monitor'],PX:['مسافة','Distance']
};
function newOps(){
 return {water:3000,foam:200,source:0,agent:'water',last:Date.now(),growth:1,spread:null,walk:{},weather:false};
}
function stageRoutes(i,b,stage=0,radius=0){
 const list=[],first=approach(i,b,list,radius);
 if(!first)return [];
 const picks=[first];
 while(picks.length<3){
   const next=approach(i,b,null,radius,picks.map(p=>Drill.xy(p.p)));
   if(!next)break;
   picks.push(next);
 }
 list.sort((a,b)=>a.distance-b.distance||a.length-b.length);
 for(const r of list){
   if(picks.every(p=>Drill.length([p.p,r.p])>=77.999))picks.push({...r,length:Math.round(r.length)});
 }
 if(stage>0&&picks[stage])picks.unshift(...picks.splice(stage,1));
 return picks;
}
function stageInfo(r,eta=0){
 return t('بعد التمركز عن الحادث','Offset from incident')+' '+r.distance.toFixed(1)+' px · '+t('الطريق','Drive')+' '+r.length+' px · '+t('وصول تقريبي في المحاكاة','Simulation ETA')+' '+Math.ceil((eta||Math.max(8500,r.length/.13))/1000)+' s';
}
function resourceSummary(){
 const o=field.ops;
 return 'SIM · H₂O '+Math.floor(o.water)+' L · '+t('رغوة','Foam')+' '+Math.floor(o.foam)+' L · '+(o.source?'H'+o.source:'FE-01')+' · '+o.agent;
}
function opsPanel(){
 const o=field?.ops,write=localMap(),live=o&&arrived&&write;
 return '<div class="opsStrip">'+btn('opPanel',t('الطبقات','Layers'),ops.open)+
 (write?btn('opMark',t('تعليم','Mark'))+btn('opSend',t('الإرسال','Dispatch')):'')+
 (typeof document!=='undefined'&&document.fullscreenEnabled?btn('opScreen',t('ملء الشاشة','Fullscreen')+' ⛶'):'')+
 (field&&field.route?'<span id="opsEta" dir="ltr">'+field.route.length+' px</span>':'')+
 (o&&arrived?'<bdi id="stock">'+resourceSummary()+'</bdi>':'')+'</div>'+
 (o?.weather?'<div class="notice">'+t('تغيّرت الريح. راجع تمركز الآليات. بقيت في مواقعها.','Wind changed. Review staging. Vehicles held in place.')+'</div>':'')+
 (ops.open?'<div class="opsBox"><div class="line">'+btn('opMarks',t('العلامات','Markers'),ops.visible)+btn('opSmoke',t('الدخان','Smoke'),ops.smoke)+btn('opCrew',t('الفرق','Teams'),ops.crew)+btn('network',t('الطرق','Roads'),showNetwork)+'</div>'+
 (write?'<div class="opGrid"><select aria-label="'+t('أداة الرسم','Drawing tool')+'" id="opTool"><option value="">'+t('اختر علامة ثم اضغط على الخريطة','Choose a marker then tap the map')+'</option>'+Object.entries(marks2D).map(([k,v])=>'<option value="'+k+'" '+(ops.tool===k?'selected':'')+'>'+k+' · '+t(...v)+'</option>').join('')+'</select>'+btn('opUndo',t('تراجع','Undo'),false,!ops.marks.length&&!ops.first)+'</div><small>'+t('رموز توضيحية فقط. الأسهم والقياس يتطلبان نقطتين.','Illustrative only. Arrows and measurements need two points.')+'</small>':'')+
 (live?'<div class="opGrid"><label>'+t('تغيير الريح','Wind shift')+'<select id="opWind">'+Object.keys(Drill.directions).map(w=>'<option '+(wind===w?'selected':'')+'>'+w+'</option>').join('')+'</select></label><label>'+t('مصدر افتراضي','Simulated source')+'<select id="opSource">'+['FE-01','H1','H2'].map((s,i)=>'<option value="'+i+'" '+(o.source===i?'selected':'')+'>'+s+'</option>').join('')+'</select></label></div><div class="line">'+btn('opAgent',o.agent==='water'?t('ماء','Water'):t('رغوة','Foam'),o.agent==='foam')+btn('opFill',t('تعبئة افتراضية','Simulate refill'))+btn('opSpread',o.spread?t('إنهاء الامتداد','Clear spread'):t('امتداد لأقرب منشأة','Spread to nearest site'),!!o.spread,attack.phase===2&&!o.spread)+'</div><small>'+t('لكل خط في اللعبة ٥ لترات ماء/ث، ويضاف ١ لتر رغوة/ث عند اختيارها. قيم اعتباطية للتدريب فقط.','Per simulated line 5 L/s water plus 1 L/s when foam is selected. Fictional exercise rates only.')+'</small>':'')+'</div>':'');
}
function drawMarks(list){
 return list.map(({x,y,key,end})=>{
   const color=key==='EXIT'?'#64ffc6':key==='EMS'?'#ff92ab':'#ffe482';
   const path=end?'<path d="M'+x+' '+y+'L'+end.x+' '+end.y+'" stroke="'+color+'" stroke-width="6" stroke-dasharray="10 4"/><path d="M0 0L-22 -12V12Z" fill="'+color+'" transform="translate('+end.x+' '+end.y+') rotate('+Math.atan2(end.y-y,end.x-x)*180/Math.PI+')"/>':'';
   return path+'<g transform="translate('+x+' '+y+')"><rect x="-45" y="-17" width="90" height="34" rx="7" fill="#081e30" stroke="'+color+'" stroke-width="3"/><text y="7" class="opLabel">'+(key==='PX'?Math.round(spanPx({x,y},end))+' px':key)+'</text></g>';
 }).join('');
}
const hydrants=[[397,310],[228,613]];
function startWalk(u){
 const o=field.ops;
 o.walk[u]={from:unitPos(u),at:Date.now()};
}
function unitPos(u){
 const o=field.ops,n=field.units.indexOf(u);
 const [x,y]=parkPosition(field,n);
 const [tx,ty]=incidentXY();
 let dest=field.layout?.support[n-1]||[x+32,y+36];
 if(field.rescue===u){
   const p=people[field.distress.person];
   if(p.unit!==0){const k=field.units.indexOf(p.unit);dest=p.driver?parkPosition(field,k):unitPos(p.unit);}
   else{
     const [sx,sy]=Drill.xy(field.route.p);
     const i=field.distress.person,[dx,dy]=Drill.directions[field.bearing], [a,b,c]=crewOffset(i,sx,sy,tx,ty,dx,dy);
     dest=p.driver?[sx,sy]:[sx+a-(assignments[i]?dx*c:0),sy+b-(assignments[i]?dy*c:0)];
   }
   // Keep the rescue marker alongside the casualty, never on top of their ID.
   dest=[dest[0]+(dest[0]>1300?-66:66),dest[1]];
 }else if(field.tasks[u]==='search')dest=[tx+(n===1?67:-67),ty+51];
 else if(field.tasks[u]==='supply'&&o.source)dest=hydrants[o.source-1];
 const walk=o.walk[u],fraction=reduced()?1:Math.max(0,Math.min(1,(Date.now()-(walk?.at||demoStart))/3500));
 return dest.map((d,i)=>{const start=walk?.from[i]??[x,y][i];return Math.round(Math.max(i?26:50,Math.min(i?830:1480,start+(d-start)*fraction)))});
}
function supportPositions(){
 return field.units.slice(1).map(u=>[field.rescue===u?'RIT':fleet[u].id,...unitPos(u)]);
}
function opsLayer(){
 const o=field?.ops;
 let html=ops.visible?drawMarks(ops.marks):'';
 if(ops.first)html+='<circle cx="'+ops.first.x+'" cy="'+ops.first.y+'" r="12" fill="#ffce52"/>';
 if(field?.radius)html+='<circle cx="'+incidentSite().x+'" cy="'+incidentSite().y+'" r="'+field.radius+'" stroke="#ff6258" stroke-dasharray="12 5" stroke-width="5" fill="#fa253319" pointer-events="none"/>';
 if(o&&o.spread&&attack.phase!==2)html+='<g transform="translate('+o.spread.x+' '+o.spread.y+')"><circle r="40" fill="#ff582466" stroke="#ff883d" stroke-width="6"/><text y="6">🔥</text></g>';
 if(!o||!field.units.length)return html;
 for(let n=1;n<field.units.length;n++){
   const u=field.units[n],r=field.routes[n]||field.route;
   if(!arrived){html+='<polyline pointer-events="none" points="'+r.path.join(' ')+'" fill="none" stroke="#9ccfff" stroke-width="4" stroke-dasharray="9 13"/>';continue;}
   const [x,y]=unitPos(u);
   if(ops.crew)html+='<g id="team'+u+'" data-unit="'+u+'" transform="translate('+x+' '+y+')">'+roster(u).filter(p=>!p.driver).map((p,j)=>'<g transform="translate('+(j?17:-17)+' 0)" data-person="'+people.indexOf(p)+'"><circle r="15" fill="'+(field.rescue===u?'#d82549':'#1c6599')+'" stroke="white" stroke-width="3"/><path d="M-10 -2Q0 -21 10 -2Z M-9 4H9V8H-9Z" fill="#ffda65"/></g>').join('')+'<text y="35" class="opLabel">'+(field.rescue===u?'RIT':taskTitle(u))+'</text></g>';
 }
 if(o.source&&arrived){
   const [x,y]=hydrants[o.source-1],[a,b]=Drill.xy(field.route.p);
   html+='<path d="M'+x+' '+y+'L'+a+' '+b+'" stroke="'+(field.supplyLost?'#ff534c':'#62dafa')+'" stroke-width="6" stroke-dasharray="8 4"/><text x="'+(x+a)/2+'" y="'+(y+b)/2+'" class="opLabel">H'+o.source+' · '+Math.round(Math.hypot(x-a,y-b))+' px</text>';
 }
 return html;
}
function opsTick(){
 const o=field?.ops;
 if(!o)return;
 const now=Date.now(),dt=Math.max(0,now-o.last)/1000;o.last=now;
 if(journey&&$('opsEta'))$('opsEta').textContent=field.route.length+' px · ETA '+Math.max(0,Math.ceil((field.duration-performance.now()+journey.start)/1000))+' s';
 if(!arrived)return;
 const active=[0,1].filter(spraying).length;
 if(active){
   const use=Math.min(dt*active,o.source?Infinity:o.water/5,o.agent==='foam'?o.foam:Infinity);
   if(!o.source)o.water=Math.max(0,o.water-use*5);
   if(o.agent==='foam')o.foam=Math.max(0,o.foam-use);
   if(!field.supplyLost&&((!o.source&&!o.water)||(o.agent==='foam'&&!o.foam))){
     stopLine(0);stopLine(1);field.supplyLost=true;log06('supplyLost',resourceSummary());
     if(isMap()&&role!==null){render();return;}
   }
 }
 o.growth=attack.phase===0?Math.max(.7,Math.min(1.55,o.growth+dt*(active?-.035*active:.012))):.65;
 if(!isMap()||role===null)return;
 if($('stock'))$('stock').textContent=resourceSummary();
 $('fireSize')?.setAttribute('transform','scale('+o.growth+')');
 for(const u of field.units.slice(1)){
   const el=$('team'+u);
   if(el?.dataset){const xy=unitPos(u).join(' ');if(el.dataset.xy!==xy){el.setAttribute('transform','translate('+xy+')');el.dataset.xy=xy;}}
 }
}
function unitDialog(el){
 const person=el.dataset.person!==undefined?people[+el.dataset.person]:null;
 const u=person?person.unit:+el.dataset.unit;
 if(!attached(u))return;
 const d=document.createElement('dialog');d.className='mapChoices';
 const members=person?[person]:roster(u);
 d.innerHTML='<div class="choiceTitle"><b>'+fleet[u].id+' · '+taskTitle(u)+'</b><button type="button">×</button></div><p>'+status()+' · '+fleet[u].equipment.size+'/4 '+t('فحوص المعدات','equipment checks')+'</p>'+members.map(p=>{
   const i=people.indexOf(p),r=rows[i];
   return '<p><bdi>'+p.id+' · '+(field.distress?.person===i?'MAYDAY':field.par.has(i)?'PAR ✓':'PAR —')+'</bdi><br>'+(p.driver?t('سائق','Driver'):r?baID(i)+' · '+r.pressure+' bar · '+time(r.measured)+(r.out?' · OUT':''):t('دون قراءة تنفس','No BA reading'))+'</p>';
 }).join('');
 document.body.append(d);d.querySelector('button').onclick=()=>d.close();d.onclose=()=>d.remove();d.showModal();
}
function opsClick(e){
 const a=e.target.closest?.('button')?.dataset.action;
 if(['opNorth','opPlus','opMinus','opFit'].includes(a)){
   if(a==='opNorth'||a==='opFit'){focusTanks=false;scale=1;render();}
   else{scale=Math.max(1,Math.min(4,scale+(a==='opPlus'?1:-1)));updateZoom();}
   return true;
 }
 if(a==='opSend'&&localMap()){mapChoices(siteIndex,e);return true;}
 if(a==='opMark'&&localMap()){ops.open=true;render();$('opTool').focus();return true;}
 if(a==='opClearRoute'){previewAccess=null;render();return true;}
 if(/^incident[0-9]+$/.test(a)&&isMap()){const i=Number(a.slice(8));siteIndex=i;focusTanks=false;scale=2;render();mapChoices(i,e);return true;}
 if(a==='switch'||a?.startsWith('tab')){document.querySelector('.newDispatch')?.remove?.();previewAccess=null;ops.first=null;ops.tool='';ops.wide=false;}
 if(role===null||!isMap())return false;
 const map=e.target.closest?.('#atlas .canvas05');
 if(map&&localMap()&&ops.tool&&!picking){
   const b=document.querySelector('#atlas svg').getBoundingClientRect();
   const p={x:Math.round((e.clientX-b.left)*1536/b.width),y:Math.round((e.clientY-b.top)*864/b.height)};
   const multi=['PX','EXIT','IN','OUT'].includes(ops.tool);
   if(multi&&!ops.first)ops.first=p;
   else{
     const mark={...(ops.first||p),key:ops.tool,end:multi?p:null};
     ops.marks.push(mark);ops.visible=true;ops.first=null;ops.tool='';
     log06('tactical',mark.key+' · '+mark.x+','+mark.y+(multi?' → '+p.x+','+p.y+' · '+spanPx(mark,p)+' px':''));
   }
   render();return true;
 }
 const unit=e.target.closest?.('[data-person],[data-unit]');
 if(map&&unit&&field){unitDialog(unit);return true;}
 if(!a?.startsWith('op'))return false;
 if(a==='opScreen'){
   if(document.fullscreenElement)document.exitFullscreen();
   else document.documentElement.requestFullscreen?.().catch(()=>{ops.wide=true;render();});
   return true;
 }
 const toggle={opWide:'wide',opPanel:'open',opCrew:'crew',opMarks:'visible',opSmoke:'smoke'}[a];
 if(toggle){
   ops[toggle]=!ops[toggle];
   if(!ops.open){ops.first=null;ops.tool='';}
 }else if(localMap()&&a==='opUndo'){
   if(ops.first)ops.first=null;
   else if(ops.marks.length)log06('tactical','UNDO · '+ops.marks.pop().key);
 }else if(localMap()&&arrived&&field?.ops&&['opAgent','opFill','opSpread'].includes(a)){
   opsTick();const o=field.ops;
   if(a==='opAgent')o.agent=o.agent==='foam'?'water':'foam';
   if(a==='opFill'){o.water=3000;o.foam=200;}
   if(a==='opSpread'){
     o.spread=o.spread||attack.phase===2?null:sites.filter(s=>s!==incidentSite()).sort((a,b)=>spanPx(a,incidentSite())-spanPx(b,incidentSite()))[0];
     log06('extension',o.spread?.id||'END');
   }else log06('resource',resourceSummary());
 }else return false;
 render();return true;
}
function opsChange(el){
 if(!localMap())return false;
 if(el.id==='opTool'){
   ops.tool=Object.hasOwn(marks2D,el.value)?el.value:'';ops.first=null;
   render();return true;
 }
 if(!arrived||!field?.ops)return false;
 const o=field.ops;
 if(el.id==='opWind'&&Object.hasOwn(Drill.directions,el.value)){
   wind=el.value;o.weather=true;log06('fieldWeather',incidentSite().id+' · '+wind+' · HOLD');updateRoutes06();
 }else if(el.id==='opSource'&&['0','1','2'].includes(el.value)){
   opsTick();
   for(const u of field.units.slice(1))if(field.tasks[u]==='supply')startWalk(u);
   o.source=+el.value;if(o.source)showWater=true;log06('resource',resourceSummary());
 }else return false;
 render();return true;
}
function recordCrew(){
 const [x,y]=Drill.xy(field.route.p),[tx,ty]=incidentXY(),[dx,dy]=Drill.directions[field.bearing];
 return [0,1].filter(i=>!rows[i]?.out).map(i=>{
   const [a,b,c]=crewOffset(i,x,y,tx,ty,dx,dy);
   return [ffID(i),x+a-(assignments[i]?dx*c:0),y+b-(assignments[i]?dy*c:0)];
 }).concat(supportPositions());
}

// Map-first local drill desk. These are exercise presets, not approved response cards.
const alarmTypes=[
 ['🔥','حريق مؤكد','Confirmed fire',1,3,true],
 ['🔥','حريق نفاث','Jet fire',0,3,true],
 ['💨','تسرب غاز','Gas leak',1,2],
 ['☣','تسرب H₂S','H₂S leak',0,3],
 ['🛢','انسكاب خطِر','Hazardous spill',1,2],
 ['🚨','إنذار كاشف','Detector alarm',2,1],
 ['💥','خطر انفجار BLEVE','BLEVE risk',0,3],
 ['⚡','حريق كهربائي','Electrical fire',1,2,true],
 ['🚗','حادث مركبة','Vehicle incident',2,2],
 ['🆘','إنقاذ شخص','Person rescue',1,2],
 ['🌫','دخان كثيف','Heavy smoke',1,2],
 ['🧯','حريق صغير','Small fire',3,1,true]
];
const priorities=[['حرجة','Critical'],['عالية','High'],['متوسطة','Moderate'],['منخفضة','Low']];
const reports=[];
const alarmName=k=>t(alarmTypes[k][1],alarmTypes[k][2]);
const reserved=u=>reports.some(c=>!c.closed&&c.units.includes(u));
const currentReport=i=>reports.find(c=>!c.closed&&c.site===i);
const reportTitle=c=>c.id+' · '+alarmName(c.kind)+' · '+t(...priorities[c.level]);
const unitNames=c=>c.units.map(u=>fleet[u].id).join(' + ')||t('دون إرسال','No dispatch');
function alarmMenu(){
 return '<div class="typePanel"><h3>'+t('بلاغ جديد — اختر النوع','New incident · choose type')+'</h3><div class="typeGrid">'+alarmTypes.map(([icon,a,b],i)=>'<button type="button" data-kind="'+i+'"><span>'+icon+'</span>'+t(a,b)+'</button>').join('')+'</div><h3>'+t('معلومات الموقع وإجراءاته','Location actions')+'</h3><div class="choiceTabs"><button data-pick="access">'+t('طريق الوصول إلى هنا','Access route')+'</button><button data-pick="post">'+t('نقطة تمركز','Staging mark')+'</button></div></div>';
}
function reportHousekeeping(){
 const now=Date.now();
 for(const c of reports){
   if(c.closed||c.main||!c.units.length)continue;
   if(c.onsite)continue;
   if(now>=c.start+c.duration){
     c.onsite=true;log06('onsite',c.id+' · '+unitNames(c),null);
     if(isMap()&&role!==null)for(const el of document.querySelectorAll?.('[data-arrival="'+c.id+'"]')||[])el.textContent=t('وصلت','Arrived');
   }
   if(role===null||!isMap())continue;
   c.units.forEach((u,n)=>{
     const pos=alarmPosition(c,n,now);
     setVehicle($('truck'+c.id+u),pos);
   });
 }
}
function alarmPosition(c,n,now){
 const p=travelPoint(c,n,c.onsite?c.duration:reduced()?0:now-c.start);

 if(c.onsite)[p.x,p.y]=parkPosition(c,n);
 return p;
}
function reportLayer(){
 return reports.filter(c=>!c.closed).map(c=>{
   const s=sites[c.site],color=['#ff3b36','#ff8a16','#fac144','#24ba9a'][c.level];
   const flow=Drill.directions[c.bearing];
   const smoke=!c.main&&ops.smoke&&flow&&[0,1,2,3,4,6,7,10,11].includes(c.kind)?'<g transform="rotate('+Math.atan2(-flow[1],-flow[0])*180/Math.PI+')">'+[1,2,3,4].map(n=>'<circle cx="'+(n*30)+'" cy="0" r="'+(13+n*5)+'" fill="#34313f" opacity="'+(.65-.1*n)+'"/>').join('')+'</g>':'';
   const path=c.main?'':c.units.map((u,n)=>{
     const p=alarmPosition(c,n,Date.now());
     return '<polyline points="'+(c.routes[n]||c.routes[0]).path.join(' ')+'" fill="none" stroke="#80f3ff" stroke-width="5" stroke-dasharray="10 6"/><g id="truck'+c.id+u+'" opacity="'+(p.waiting&&!reduced()?0:1)+'" transform="translate('+p.x+' '+p.y+')"><rect x="-35" y="-16" width="70" height="32" rx="7" fill="#9b2b23" stroke="white" stroke-width="3"/><text class="opLabel" y="6">'+fleet[u].id+'</text></g>';
   }).join('');
   return '<g pointer-events="none">'+path+'<g transform="translate('+s.x+' '+s.y+')">'+smoke+'<circle r="59" fill="none" stroke="'+color+'" stroke-width="5" stroke-dasharray="15 6"/><circle r="39" stroke="'+color+'" stroke-width="5" fill="'+color+'" fill-opacity=".12"/>'+(c.main?'':'<text y="10">'+alarmTypes[c.kind][0]+'</text>')+'<text y="'+(s.y<75?80:-67)+'" class="opLabel">'+c.id+'</text></g></g>';
 }).join('');
}
let previewAccess=null;
function reportStrip(){
 const open=reports.filter(c=>!c.closed);
 return (previewAccess?'<div class="routeHint">'+stageInfo(previewAccess)+btn('opClearRoute','×')+'</div>':'')+
 (open.length?'<div class="incidentRail">'+open.map(c=>'<button data-action="incident'+c.site+'"><bdi>'+c.id+' · '+sites[c.site].id+'</bdi> '+alarmName(c.kind)+' <small data-arrival="'+c.id+'">'+(c.main?status():c.onsite?t('وصلت','Arrived'):c.units.length?t('في الطريق','En route'):t('بانتظار الإرسال','Pending'))+'</small></button>').join('')+'</div>':'');
}
function notifyReport(c){
 const box=document.createElement('div');
 box.className='newDispatch';box.setAttribute('role','status');
 box.innerHTML='<bdi>'+reportTitle(c)+'</bdi><p>'+sites[c.site].id+' · PDA · '+unitNames(c)+'</p><button>'+t('إغلاق','Close')+'</button>';
 document.querySelector('.newDispatch')?.remove();document.body.append(box);
 box.querySelector('button').onclick=()=>box.remove();
 setTimeout(()=>box.remove(),5200);
}
function closeReport(c){
 if(!c||c.closed)return;
 c.closed=true;log06('closed',reportTitle(c)+' · '+sites[c.site].id);
}
function submitReport(i,kind,level,units,travel,bearing,speed,mode,stage,radius){
 if(!localMap()||!Number.isFinite(radius)||radius<0||radius>800||!alarmTypes[kind]||!priorities[level])return;
 const old=currentReport(i);
 if(old?.units.length)return;
 const selected=travel?units:[];
 if(travel&&(!selected.length||selected.some(u=>busy(u)||missing(u).length)))return;
 const routes=stageRoutes(i,bearing,stage,radius);
 if(travel&&!routes.length)return;
 const main=!!alarmTypes[kind][5]&&!arrived&&!journey&&(!field||field.site===i)&&(!travel||selected.includes(0));
 if(field?.site===i&&!main)return;
 if(main&&!goField(i,bearing,selected,travel,speed,mode,stage,radius))return;
 const c=old||{id:'INC-'+String(reports.length+1).padStart(4,'0'),site:i};
 Object.assign(c,{kind,level,units:selected,main,bearing,speed,stage,radius,routes,start:Date.now(),...travelPlan(routes,selected.length)});
 if(!old)reports.push(c);
 if(main){field.report=c;field.kind=kind;}
 else{focusTanks=false;scale=1;showPoints=true;}
 previewAccess=null;
 log06('tactical',reportTitle(c)+' · '+sites[i].id+' · '+bearing+' · PDA '+unitNames(c));
 if(!main&&selected.length){
   const e=history06.at(-1);
   e.track={site:i+1,path:routes[0].path.map(p=>Drill.xy(p).map(Math.round).join(','))};
   delete e.frame;
 }
 return c;
}
function freeTap(e){
 if(!localMap()||picking||ops.tool||!e.target.closest?.('#atlas .canvas05')||e.target.closest?.('[data-action],[data-unit],[data-person]'))return false;
 const svg=document.querySelector('#atlas svg');
 const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
 const x=Math.round(p.x),y=Math.round(p.y);
 if(x<0||x>1536||y<0||y>864)return false;
 const near=sites.findIndex((s,i)=>Math.hypot(s.x-x,s.y-y)<(i>=30?20:28));
 if(near>=0){mapChoices(near,e);return true;}
 const i=sites.length;
 sites.push({x,y,id:'PT-'+(i-29),a:'نقطة على الخريطة',b:'Map point'});
 mapChoices(i,e);return true;
}
profiles.PT=['نقطة خارج خطط المنشآت','Unmapped point','تدريب محلي','Local exercise'];

// Preserve the image coordinate between two fingers when the zoom changes.
function setVehicle(el,p){
 if(!el)return;
 el.setAttribute('opacity',p.waiting&&!reduced()?'0':'1');
 el.setAttribute('transform','translate('+p.x+' '+p.y+')');
}
let mapFrame=null;
function animateSupport(){
 mapFrame=null;
 if(role===null||!isMap()||reduced()||typeof window==='undefined')return;
 const now=Date.now();
 let moving=false;
 for(const c of reports){
   if(c.closed||c.main||c.onsite||!c.units.length)continue;
   c.units.forEach((u,n)=>setVehicle($('truck'+c.id+u),alarmPosition(c,n,now)));
   moving=true;
 }
 if(field?.ops&&arrived){
   for(const u of field.units.slice(1)){
     const team=$('team'+u);
     if(!team)continue;
     team.setAttribute('transform','translate('+unitPos(u).join(' ')+')');
     if(now-(field.ops.walk[u]?.at||demoStart)<3500)moving=true;
   }
 }
 if(moving)mapFrame=requestAnimationFrame(animateSupport);
}
function mapGestures(){
 if(mapFrame!==null)cancelAnimationFrame(mapFrame);
 animateSupport();
 const el=$('atlas');
 if(!el?.addEventListener)return;
 if(scale>1)loadDetail();
 insetTrack(el);
 el.addEventListener('scroll',()=>insetTrack(el),{passive:true});
 const mini=document.querySelector('.insetMap svg');
 mini?.addEventListener('click',e=>{
   const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(mini.getScreenCTM().inverse());
   if(focusTanks||scale===1){focusTanks=false;scale=2;render();}
   const map=$('atlas'),canvas=map.querySelector('.canvas05');
   map.scrollLeft=canvas.offsetWidth*pt.x/1536-map.clientWidth/2;
   map.scrollTop=canvas.offsetHeight*pt.y/864-map.clientHeight/2;
   insetTrack(map);
 });
 let base=null;
 const gap=ts=>Math.hypot(ts[0].clientX-ts[1].clientX,ts[0].clientY-ts[1].clientY);
 el.addEventListener('touchstart',e=>{
   if(e.touches.length!==2)return;
   const [a,b]=e.touches,r=el.querySelector('.canvas05').getBoundingClientRect();
   const x=(a.clientX+b.clientX)/2,y=(a.clientY+b.clientY)/2;
   base={x,y,fx:(x-r.left)/r.width,fy:(y-r.top)/r.height,d:gap(e.touches),scale};
 },{passive:true});
 el.addEventListener('touchmove',e=>{
   if(!base||e.touches.length!==2)return;
   e.preventDefault();
   const next=Math.min(4,Math.max(1,Math.round(base.scale*gap(e.touches)/Math.max(1,base.d))));
   if(scale===next)return;
   scale=next;updateZoom();
   const r=el.querySelector('.canvas05').getBoundingClientRect();
   el.scrollLeft+=r.left+base.fx*r.width-base.x;
   el.scrollTop+=r.top+base.fy*r.height-base.y;
 },{passive:false});
 el.addEventListener('touchend',()=>base=null);
}

function mapInset(){
 return '<details class="insetMap"><summary>'+t('مصغّرة','Mini map')+'</summary><svg viewBox="0 0 1536 864" aria-label="'+t('نظرة عامة','Overview')+'"><image href="facility-lite.webp" width="1536" height="864"/><rect id="windowRect" fill="#50e9ff40" stroke="white" stroke-width="22" x="0" y="0" width="1536" height="864"/></svg></details>';
}
function insetTrack(el){
 const rect=$('windowRect'),canvas=el.querySelector?.('svg');
 if(!rect||!canvas)return;
 const box=el.getBoundingClientRect(),r=canvas.getBoundingClientRect();
 if(!r.width||!r.height)return;
 const x=Math.max(0,(box.left-r.left)*1536/r.width),y=Math.max(0,(box.top-r.top)*864/r.height);
 for(const [name,v] of Object.entries({x,y,width:Math.min(1536-x,box.width*1536/r.width),height:Math.min(864-y,box.height*864/r.height)}))rect.setAttribute(name,v);
}

function atlasKey(){return [tab,role,siteIndex,focusTanks,scale,field?.started,arrived].join('/');}
function parkPosition(plan,n){
 const [x,y]=Drill.xy((plan.routes[n]||plan.routes[0]).p);
 const offset=plan.routes[n]?0:(y<120?1:-1)*n*42;
 return [Math.max(38,Math.min(1498,x)),y+offset];
}
// Find clear display slots for responders and their callouts. These are symbols, not GPS.
function mapLayout(plan){
 const [x,y]=Drill.xy(plan.route?.p||plan.routes[0].p),[dx,dy]=Drill.directions[plan.bearing],site=sites[plan.site];
 const width=focusTanks?768:1536,height=focusTanks?704:864;
 const occupied=plan.units.map((_,n)=>[...parkPosition(plan,n),36,19]);
 const avoid=[[site.x,site.y,53,56],[site.x,site.y+(site.y<75?80:-67),54,13]];
 const place=(cx,cy,w,h)=>{
   let best,cost=Infinity;
   for(let r=0;r<=300;r+=15){
     if(r>cost+36)break;
     for(let k=0;k<24;k++){
       const a=Math.min(width-w-4,Math.max(w+4,cx+Math.cos(k*Math.PI/12)*r));
       const b=Math.min(height-h-4,Math.max(h+4,cy+Math.sin(k*Math.PI/12)*r));
       const overlaps=([u,v,m,n])=>Math.abs(u-a)<w+m+4&&Math.abs(v-b)<h+n+4;
       const score=Math.hypot(cx-a,cy-b)+(occupied.some(overlaps)?2000:0)+(avoid.some(overlaps)?500:0);
       if(score<cost){cost=score;best=[a,b];}
     }
   }
   occupied.push([...best,w,h]);return best;
 };
 const advance=Math.min(40,Math.hypot(site.x-x,site.y-y)*.32);
 const attack=[-1,1].map(side=>{
   const [px,py]=place(x+(dy?side*58:0)-dx*advance/2,y+(dx?side*58:0)-dy*advance/2,17+Math.abs(dx)*advance/2,30+Math.abs(dy)*advance/2);
   return [px-x+dx*advance/2,py-y+dy*advance/2,advance];
 });
 const support=plan.units.slice(1).map((_,i)=>{
   const [a,b]=parkPosition(plan,i+1);
   const [u,v]=place(a+dx*76,b+dy*65,46,29);
   return [u,v-10];
 });
 const labels=attack.map(([a,b],i)=>place(x+a+dx*96,y+b+dy*62+(dx?(i?22:-22):0),73,24));
 return {attack,support,labels,occupied};
}
