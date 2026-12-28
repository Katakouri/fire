'use strict';
const $=id=>document.getElementById(id);
const drafts=Array.from({length:6},()=>({}));
let ar=true, tab=0,tank=2,wind='N',blocked=false,arrived=false,plan='',rows=Array(6).fill(null);
const t=(a,b)=>ar?a:b, time=n=>new Date(n).toTimeString().slice(0,8);
const btn=(action,label,active=false,disabled=false)=>'<button type="button" data-action="'+action+'" class="'+(active?'active':'')+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
let field=null;
const attached=u=>!!field?.units.includes(u);
let closures=[],showNetwork=false;
const route=site=>field&&site===undefined?field.route:Drill.route(site??tank,wind,blocked?[Drill.gate,...closures]:closures);
function roadOverlay(){
 const paths=Object.entries(Drill.roads).map(([id,path])=>{
   const closed=closures.includes(id);
   if(!closed&&!showNetwork)return '';
   const [x,y]=Drill.xy(path[0]),[a,b]=Drill.xy(path.at(-1));
   return `<polyline points="${path.join(' ')}" stroke="${closed?'#ff4646':'#aecbff'}" stroke-width="${closed?11:6}" fill="none" stroke-dasharray="${closed?'14 6':'5 6'}"/><text x="${Math.max(34,(x+a)/2)}" y="${(y+b)/2+9}" class="${closed?'red':''}">${closed?'×':''}${id}</text>`;
 }).join('');
 const extra=showNetwork&&typeof crossRoads!=='undefined'?crossRoads.map(points=>'<polyline points="'+points.join(' ')+'" stroke="#aecbff" stroke-width="5" fill="none" stroke-dasharray="5 6"/>').join(''):'';
 return '<g pointer-events="none">'+extra+paths+(blocked?'<text x="637" y="625" class="red">✖ FS</text>':'')+'</g>';
}
function roadPanel(){
 const sections=Object.keys(Drill.roads);
 const editable=!field&&tab===0&&[0,7].includes(role);
 const closed=[...(blocked?['FS']:[]),...closures];
 const names={N1:['شمال غربي','North west'],N2:['شمال شرقي','North east'],S1:['جنوب غربي','South west'],S2:['جنوب شرقي','South east'],W1:['غرب علوي','West upper'],W2:['غرب سفلي','West lower'],E1:['شرق علوي','East upper'],E2:['شرق سفلي','East lower']};
 return `<div class="roads" id="roads"><div class="heading">${btn('network',t('شبكة الطرق','Road network'),showNetwork)}
 <span>${t('المغلق','Closed')} · <bdi>${closed.join(' / ')||'0'}</bdi></span></div>
 ${showNetwork?`${tab===0?routeInfo(route()):''}<p>${t('الخط الأحمر مقطع مغلق. المسار الفيروزي للتمرين فقط.','Red segments are closed. Cyan indicates the training route.')}</p>
 ${editable?`<p>${t('اضغط لتغيير حالة المقطع. أي تغيير يعيد الآلية الرئيسية للمحطة ويعلّق الدعم المتحرك.','Toggle a section to reset the main trip and pause moving support units.')}</p>
 <div class="segments">${sections.map(id=>btn('segment'+id,'<bdi>'+id+'</bdi> · '+t(...names[id])+'<br>'+(closures.includes(id)?t('مغلق','Closed'):t('مفتوح','Open')),closures.includes(id))).join('')}</div>`:''}`:''}</div>`;
}
function routeInfo(r){
 if(!r)return '<p class="late">'+(wind==='U'?t('الريح مجهولة · لا مسار','Unknown wind · No route'):blocked?t('مخرج المحطة مغلق · لا مسار','Station exit closed · No route'):t('لا توجد نقطة متاحة في جهة مصدر الريح','No route to an upwind point'))+'</p>';
 return `<div class="routeInfo"><p>${t('طول مسار الآلية','Vehicle route')} · <bdi>${r.length} px</bdi></p>
 <p>${t('المسافة المباشرة إلى الموقع','Direct distance to site')} · <bdi>${r.distance.toFixed(1)} px</bdi></p>
 <p>${r.alternate?t('نقطة بديلة','Alternate point'):t('نقطة التجمع','Staging point')} · <bdi dir="ltr">STG (${r.p})</bdi></p></div>`;
}

let journey=null, demoStart=0, frameId=null;
const reduced=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const primary06=()=>'FE-01 / A · '+(field?incidentSite().id:'TK-0'+tank);
function resetTrip(scenarioChange=false){
 if(field){
   if(field.report)closeReport(field.report);
   if(field.ops)log06("resource",resourceSummary());
   const missingIDs=arrived?membersOnScene().filter(i=>!field.par.has(i)).map(i=>people[i].id):[];
   log06('fieldEnd',incidentSite().id+' · '+elapsedDrill()+' · PAR '+(arrived?field.par.size+'/'+membersOnScene().length:'—')+(missingIDs.length?' · ? '+missingIDs.join(' / '):'')+(field.rescue!==null?' · RIT OPEN '+fleet[field.rescue].id:'')+(field.supplyLost?' · SUPPLY LOST':'')+(field.distress?' · MAYDAY OPEN '+people[field.distress.person].id:''));
 }
 if(field&&!journey&&!arrived)log06('reset',primary06());
 if(journey||arrived)log06(scenarioChange?'reset':journey?'abort':'back',primary06());
 const finished=!scenarioChange&&attack.phase===2;
 stopLine(0);stopLine(1);
 assignments=[false,false];attack=freshAttack();
 if(finished)attack.phase=2;
 if(frameId!==null)cancelAnimationFrame(frameId);
 frameId=null;journey=null;arrived=false;demoStart=0;field=null;if(typeof ops!=="undefined"){ops.marks=[];ops.tool="";ops.first=null;}
}
function dispatch(){
 const r=route();
 if(!r||missing(0).length||(!field&&typeof reserved==='function'&&reserved(0)))return;
 attack=freshAttack();
 log06('sent',primary06()+' · '+wind+(field?' · '+field.units.map(u=>fleet[u].id).join(' / '):''));
 journey={path:r.path,start:performance.now(),epoch:Date.now()};
 frameId=requestAnimationFrame(move);
}
function move(now){
 if(!journey)return;
 const point=field?fieldPoint(now):Drill.position(journey.path,now-journey.start);
 if(point.done){
   if(typeof linkedSession!=='undefined'){frameId=null;return;}
   log06('onsite',primary06()+(field?' · '+field.units.map(u=>fleet[u].id).join(' / '):''),null);
   arrived=true;journey=null;frameId=null;demoStart=Date.now();
   // Never replace an open BA form when a trip ends in another view.
   if(typeof document!=='undefined'&&role!==null&&[0,4,5,6,7,3,8,13].includes(tab))render();
   return;
 }
 if(!reduced()&&role!==null&&(isMap())){
   if(field)field.units.slice(1).forEach((u,i)=>{
     const p=fieldPoint(now,i+1);
     setVehicle($('convoy'+u),p);
   });
   if(field)setVehicle($('engine'),point);else $('engine')?.setAttribute('transform','translate('+point.x+' '+point.y+')');
 }
 frameId=requestAnimationFrame(move);
}
function status(){
 return journey?t('الآلية في الطريق','En route'):arrived?t('وصلت الآلية','Vehicle arrived'):t('في المحطة','At station');
}
function incidentLayer(dx,dy){
 const degrees=Math.atan2(-dy||0,-dx||0)*180/Math.PI;
 return `<g transform="translate(${incidentXY().join(' ')})" data-smoke="${-dx},${-dy}">
 ${wind==="U"||!ops.smoke?"":`<g transform="rotate(${degrees})">${[0,1,2,3,4].map(i=>`<g transform="translate(${18+i*(21+Math.min(50,field?.speed||0)*.65)} ${i%2?7:-4})"><circle class="puff p${i}" r="${13+4*i}" fill="#1b2026" opacity="${.85-i*.12}"/></g>`).join('')}</g>`}
 <g id="fireSize" transform="scale(${field?.ops?.growth||1})"><circle r="54" fill="url(#glow)"/>
 <g class="flame"><path d="M0 28Q-32 22 -18 -17Q-11 -3 -8 -9Q1 -20 -4 -38Q18 -25 15 0L24 -10Q32 24 0 28" fill="url(#heat)" stroke="#ff702c" stroke-width="2"/>
 <path d="M0 23Q-15 20 -6 3L-2 9L5 -9Q20 16 0 23" fill="#fff5a3"/></g></g></g>`;
}
let assignments=[false,false], effects=false,showWater=false;
const freshAttack=()=>({phase:0,streams:[false,false],moved:[0,0]});
let attack=freshAttack();
const phaseName=()=>[t('حريق نشط','Active fire'),t('تحت السيطرة','Contained'),t('تم الإخماد','Extinguished')][attack.phase];
function crewSeconds(i){
 return rows[i]?Drill.remaining(rows[i],trainingNow()):demoSeconds(i);
}
function available(i){
 return arrived&&field?.distress?.person!==i&&!rows[i]?.out&&!service[i]&&crewSeconds(i)>0;
}
function spraying(i){
 return !field?.supplyLost&&attack.phase!==2&&attack.streams[i]&&assignments[i]&&available(i);
}
function stopLine(i){
 if(attack.streams[i])log06('jetOff',primary06()+' · '+ffID(i));
 attack.streams[i]=false;
}
function attackAction(a){
 if(!arrived||tab!==0||![0,7].includes(role))return;
 if(/^jet[01]$/.test(a)){
   const i=Number(a.at(-1));
   if(field?.supplyLost||!assignments[i]||!available(i)||attack.phase===2)return;
   if(attack.streams[i])stopLine(i);
   else{attack.streams[i]=true;log06('jetOn',primary06()+' · '+ffID(i));}
 }else if(a==='contain'&&attack.phase===0&&[0,1].some(spraying)){
   attack.phase=1;log06('contain',primary06());if(field)triggerMode('loss');
 }else if(a==='extinguish'&&attack.phase===1&&[0,1].some(spraying)){
   stopLine(0);stopLine(1);attack.phase=2;log06('extinguish',primary06());if(field)triggerMode('reflash');
 }
}
function deploymentControls(){
 if(!arrived)return '<h3>'+t('توزيع خطّي الخرطوم','Hose assignments')+'</h3><p>'+t('متاح بعد وصول الآلية','Available after arrival')+'</p>';
 return `<div class="attackControls"><h3>${t('تدخل تدريبي','Training intervention')} · ${phaseName()}</h3>
 ${assignments.map((on,i)=>`<div class="line"><bdi dir="ltr">${ffID(i)}</bdi>
 ${btn('hose'+i,rows[i]?.out?t('خرج','OUT'):on?t('سحب الخط','Retract'):t('مدّ الخط','Deploy'),on,!on&&(!available(i)||attack.phase===2))}
 ${btn('jet'+i,spraying(i)?t('وقف الرش','Stop spray'):t('بدء الرش','Start spray'),spraying(i),field?.supplyLost||!on||!available(i)||attack.phase===2)}</div>`).join('')}
 ${attack.phase<2?btn(attack.phase?'extinguish':'contain',attack.phase?t('تأكيد الإخماد','Confirm extinguishment'):t('تأكيد السيطرة','Confirm containment'),false,![0,1].some(spraying)):''}
 <p>${t('تغيير حالة الحريق يدوي للتمرين فقط. الرش رمزي ولا يحدد مادة الإطفاء المناسبة.','Fire state is set manually for the drill. Spray is symbolic and does not specify an extinguishing agent.')}</p></div>`;
}
// Shared staging offsets in local plan coordinates.
function crewOffset(i,x,y,tx,ty,dx,dy){
 if(field?.layout)return field.layout.attack[i];
 const side=(i?1:-1)*(dx&&y===144?68:81);
 const advance=Math.min(48,Math.hypot(tx-x,ty-y)*.38);
 return [dy?side:0,dx?side:0,advance];
}
function crewIcons(dx,dy){
 const [x,y]=Drill.xy(route().p),[tx,ty]=incidentXY();
 return [0,1].map(i=>{
   if(rows[i]?.out)return '';
   const sign=i?1:-1,on=assignments[i];
   const [u,v,advance]=crewOffset(i,x,y,tx,ty,dx,dy);
   const a=u-(on?dx*advance:0),b=v-(on?dy*advance:0);
   let labelX=dy?Math.max(0,(i?225:75)-x-a):Math.max(75-x-a,0),labelY=dy===-1?26-y-b:(dy===1?658-y-b:i?58:-51);
   if(field?.layout){
     const [lx,ly]=field.layout.labels[i];labelX=lx-x-a;labelY=ly-y-b;
   }
   const line="M0 0 Q" +(a*.25+sign*16)+" "+(b*.7+15)+" "+a+" "+b;
   const endX=tx-x+sign*10,endY=ty-y+sign*7;
   const arc='M'+a+' '+b+' Q'+((a+endX)/2+sign*12)+' '+((b+endY)/2-18)+' '+endX+' '+endY;
   return `<g data-person="${i}" data-crew="${i}">
   ${on?`<g class="hoseLine"><path id="hoseCurve${i}" class="hose" d="${line}" fill="none" stroke="#171815" stroke-width="11"/><path d="${line}" fill="none" stroke="#ffbd46" stroke-width="7"/></g>`:''}
   ${spraying(i)?`<g id="stream${i}"><path d="${arc}" fill="none" stroke="#0577bb" stroke-width="9"/><path class="flow" d="${arc}" fill="none" stroke="#b6f7ff" stroke-width="5" stroke-dasharray="12 5"/><circle cx="${endX}" cy="${endY}" r="12" fill="#6fdbff" opacity=".65"/></g>`:''}
   <g transform="translate(${a} ${b})"><g class="walker" data-x="${a}" data-y="${b}">
   <g class="responder" transform="scale(1.15)">
   <path d="M-7 11L-10 25M7 11L10 25" stroke="#08121d" stroke-width="9" stroke-linecap="round"/>
   <path d="M-10 16V-2Q0-8 10-2V16Z" fill="#ff8e42" stroke="#071423" stroke-width="4"/>
   <path d="M-10 7H10" stroke="#faff9c" stroke-width="5"/>
   <circle cy="-10" r="10" fill="#213449" stroke="white" stroke-width="2"/>
   <path d="M-13 -10Q0 -34 13 -10Z" fill="#ffd258" stroke="#142033" stroke-width="2"/>
   </g></g>
   <line x2="${labelX}" y2="${labelY}" stroke="#f9da75" stroke-width="2" pointer-events="none"/>
   <g transform="translate(${labelX} ${labelY})" class="crewTag" id="tag${i}">
   <rect x="-72" y="-22" width="144" height="45" rx="7" fill="#061729" stroke="${rows[i]?'#6edbff':'#ffca77'}" stroke-width="2"/>
   <text id="badge${i}" y="-3">${ffID(i)}</text>
   <text y="16" textLength="125" lengthAdjust="spacingAndGlyphs">${rows[i]?baID(i)+' · '+rows[i].pressure+' bar':'SIM · — bar'}</text>
   </g></g></g>`;
 }).join('');
}
// Play only the part of a move that is still in progress after a refresh or sync.
function animateCrew(){
 if(!arrived||reduced()||!document.querySelectorAll)return;
 for(const group of document.querySelectorAll('#atlas [data-crew]')){
   const i=+group.dataset.crew,body=group.querySelector('.walker');
   if(!body.animate)continue;
   const moved=attack.moved[i],age=trainingNow()-(moved||demoStart);
   const duration=moved?850:1250;
   if(age>=duration)continue;
   const x=+body.dataset.x,y=+body.dataset.y;
   const [dx,dy]=Drill.directions[field?.bearing||wind];
   const [tx,ty]=incidentXY(),[sx,sy]=Drill.xy(route().p);
   const advance=field?.layout?.attack[i][2]??Math.min(48,Math.hypot(tx-sx,ty-sy)*.38);
   const shift=assignments[i]?1:-1;
   const ox=moved?dx*advance*shift:-x,oy=moved?dy*advance*shift:-y;
   const options={duration,delay:-Math.max(0,age),easing:'ease-out'};
   body.animate([{transform:'translate('+ox+'px,'+oy+'px)'},{transform:'translate(0,0)'}],options);
   if(assignments[i])for(const path of group.querySelectorAll('.hoseLine path')){
     const len=path.getTotalLength();
     path.animate([{strokeDasharray:String(len),strokeDashoffset:String(len)},{strokeDasharray:String(len),strokeDashoffset:'0'}],options);
   }
 }
}
function crewPanel(){
 return '<div class="crewPanel">'+rows.slice(0,2).map((r,i)=>'<div><b dir="ltr">'+ffID(i)+(r?' · '+baID(i):' · SIM')+'</b>'+
 (assignments[i]?'<span>'+t('الخرطوم ممدود','Hose deployed')+' <bdi id="hoseLength'+i+'"></bdi></span>':'')+
 '<strong id="clock'+i+'"></strong><small>'+(r?(r.out?t('خروج مسجل','Exit recorded'):t('قياس يدوي ','Manual reading ')+time(r.measured)+t(' · للموعد',' · until exit')):t('عدّ تمرين افتراضي · دون قياس','Demo timer · no pressure reading'))+'</small></div>').join('')+'</div>';
}
function sceneVisible(){
 return !!(field||journey||arrived||(focusTanks&&!reports.length)||typeof linkedSession!=='undefined');
}
function exerciseLayer(){
 const water=showWater?[[397,310],[228,613]].map(([x,y],i)=>`<g transform="translate(${x} ${y})"><circle r="20" fill="#1166b9" stroke="#fff" stroke-width="3"/><text y="7">H${i+1}</text></g>`).join(''):'';
 if(!sceneVisible())return '<g pointer-events="none">'+roadOverlay()+water+supportLines(calls.filter(active06))+'</g>';
 const r=route(),[dx,dy]=Drill.directions[wind]||[0,0];
 const [x,y]=Drill.xy(arrived&&r?r.p:Drill.depot);
 const pos=journey&&!reduced()?field?fieldPoint(performance.now()):Drill.position(journey.path,performance.now()-journey.start):{x,y};
 const [sx,sy]=r?Drill.xy(r.p):Drill.xy(Drill.gate);
 const [tx,ty]=incidentXY();
 return `<g pointer-events="none">
 <defs>
 <linearGradient id="heat" x2="0" y2="1"><stop stop-color="#fc4b16"/><stop offset="1" stop-color="#ffd352"/></linearGradient>
 <radialGradient id="glow"><stop stop-color="#ff631c" stop-opacity=".95"/><stop offset="1" stop-color="#ff4814" stop-opacity="0"/></radialGradient>
 </defs>
 <circle cx="${tx}" cy="${ty}" r="49" fill="none" stroke="${attack.phase===2?'#6ad6ce':'#ff583e'}" stroke-width="6"/>
 ${attack.phase===2?`<text x="${tx}" y="${ty}">✓</text>`:`<g opacity="${attack.phase===1 ? .55 : 1}">${incidentLayer(dx,dy)}</g>`}
 <text x="${tx}" y="${ty+42}">${incidentSite().id}</text>
 ${r?`<polyline points="${r.path.join(' ')}" fill="none" stroke="#102331" stroke-width="13"/><polyline class="track" points="${r.path.join(' ')}" fill="none" stroke="#40f6e2" stroke-dasharray="17 8" stroke-width="7"/>
 <circle cx="${sx}" cy="${sy}" r="14" stroke="#133239" stroke-width="4" fill="#41e5cf"/>${arrived?'':`<text x="${Math.max(33,sx)}" y="${sy-24}">STG</text>`}`:''}
 ${roadOverlay()}
 ${water}
 ${supportLines(calls.filter(active06))}
 ${fleetLayer()}
 <g id="engine" opacity="${pos.waiting?0:1}" data-unit="0" transform="translate(${pos.x} ${pos.y})">
 <g transform="translate(${arrived?Math.max(36-x,Math.min(0,1500-x)):0} 0)"><rect x="-34" y="-16" width="68" height="32" rx="6" fill="#b72620" stroke="#ffe6cc" stroke-width="3"/>
 <text y="7" textLength="60" lengthAdjust="spacingAndGlyphs">FE-01</text></g>
 ${arrived&&ops.crew?crewIcons(...(Drill.directions[field?.bearing]||[dx,dy])):''}</g>
 <g transform="translate(669 70)"><circle r="39" fill="#0a192eec" stroke="#caddec" stroke-width="2"/>
 ${wind==="U"?'<text y="8">?</text>':`<path transform="rotate(${Math.atan2(-dy,-dx)*180/Math.PI})" d="M-24 0H24L8 -14M24 0L8 14" fill="none" stroke="#ffad65" stroke-width="6"/>`}</g>
 </g>`;
}
function commandPanel(){
 const r=route();
 return `<section class="dispatch"><h2>${roles()[role][1]} · ${incidentSite().id}</h2>
 ${sampleButton()}
 <h3>${t('خزان التمرين','Exercise tank')}</h3><div class="tankChoices">${Drill.tanks.map((_,i)=>btn('tank'+(i+1),'TK-0'+(i+1),tank===i+1)).join('')}</div>
 <h3>${t('الريح قادمة من','Wind from')}</h3><div class="line">${['N','E','S','W','U'].map((w,i)=>btn('wind'+w,t(['شمال','شرق','جنوب','غرب','مجهولة'][i],w==='U'?'Unknown':w),w===wind)).join('')}</div>
 ${showNetwork?'':routeInfo(r)}
 <div class="line">${btn('road',blocked?t('فتح مخرج المحطة','Open road · FS'):t('إغلاق مخرج المحطة','Block road · FS'))}${btn('arrive',journey?t('إلغاء التحرك','Cancel trip'):arrived?t('عودة للمحطة','Return'):attack.phase===2?t('بدء تمرين جديد','Start new drill'):t('تحريك الآلية','Dispatch'),true,!r||(!journey&&!arrived&&missing(0).length>0))}</div>
 ${stateLine(0)}${arrived?'':deploymentControls()}
 </section>`;
}
// These views share a single in-memory exercise, not an authentication boundary.
const isMap=()=>[0,6,7].includes(tab);
let role=null;

// Lightweight inline line icons. Keys are internal, never user-supplied.
const symbols={
 haz:'M12 2 1 21h22ZM12 9v5m0 3v1',
 map:'M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3zM9 2v17m6-14v17',
 box:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M7 5l9 5',
 air:'M6 5V2h3v3m6 0V2h3v3M4 9a3.5 3.5 0 0 1 7 0v12H4zM13 9a3.5 3.5 0 0 1 7 0v12h-7zM4 16h16',
 report:'M8 4H4v18h16V4h-4M8 2h8v5H8zM8 12h8M8 17h5',
 helmet:'M2 17h20v3H2zM4 17v-3a8 8 0 0 1 16 0v3M10 12V4h4v8',
 truck:'M2 17V6h12v11H9m5-8h5l3 4v4h-2m-6 0h2M2 17h2m4-1a2 2 0 1 0 0 3 2 2 0 0 0 0-3m12 1a2 2 0 1 0-4 0 2 2 0 0 0 4 0M5 10h6m-6 3h6',
 dispatch:'M3 14v-3a9 9 0 0 1 18 0v5q0 5-6 5h-3M3 11h4v7H5q-2 0-2-2zm18 0h-4v7h3',
 users:'M14 21v-2a6 4 0 0 0-12 0v2M12 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M16 5q6 3 0 6m1 4q5 1 5 6',
 book:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
 chart:'M4 20V10m6 10V4m6 16v-7m5 7V8',
 home:'M2 11l10-9 10 9M5 9v12h5v-7h4v7h5V9',
 exit:'M10 4H3v16h7m-1-8h13m-5-5 5 5-5 5',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 moon:'M21 14A9.5 9.5 0 0 1 10 3 9.5 9.5 0 1 0 21 14Z',
 fire:'M12 2q1 6-4 9l-2-4q-8 13 6 15 16-3 0-20ZM12 14q-6 8 0 8t0-8',
 menu:'M3 6h18M3 12h18M3 18h18',
 pin:'M12 22Q4 14 4 10a8 8 0 1 1 16 0q0 4-8 12M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 scan:'M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5M7 8v8m4-8v8m3-8v8m3-8v8'
};
const icon=k=>'<svg class="glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+symbols[k]+'"/></svg>';
const tabIcons=['map','box','air','report','helmet','truck','map','map','dispatch','users','scan','book','chart','home','haz'];
let preference='',compact=false;
function themeUI(){
 const day=preference!=='night';
 document.documentElement.className=(day?'day':'night')+(compact?' compact':'')+(role!==null?' signed':'');
 $('theme').innerHTML=icon(day?'moon':'sun');
 $('view').setAttribute('data-theme',day?'day':'night');
 const title=day?t('الوضع الليلي','Dark mode'):t('الوضع النهاري','Light mode');
 $('theme').setAttribute('aria-label',title);$('theme').title=title;
}
function rail(current,titles){
 const link=(a,label,k,on=false)=>'<button aria-label="'+label+'" title="'+label+'" data-action="'+a+'" '+(on?'aria-current="page" class="active"':'')+'>'+icon(k)+'<span>'+label+'</span></button>';
 const pages=current[3].slice();

 return '<strong><bdi>'+current[0]+'</bdi><span>'+current[1]+'</span></strong>'+
 [[13,0,6,7,8,14],[9,4,5,1,2,10],[3,12,11]].map((group,index)=>{
   const list=group.filter(i=>pages.includes(i));
   const name=[t('العمليات','Operations'),t('الجاهزية','Readiness'),t('المراجعة والمراجع','Review & reference')][index];
   return list.length?'<div class="railGroup">'+name+'</div>'+list.map(i=>link('tab'+i,titles[i],tabIcons[i],tab===i)).join(''):'';
 }).join('')+
 link('switch',typeof linkedSession==='undefined'?t('تغيير الدور','Switch role'):t('خروج','Log out'),'exit');
}
function engineDrawing(){
 const wheel=x=>'<g transform="translate('+x+' 99)"><circle r="19" fill="#101d2c"/><circle r="11" fill="#a9b9c7"/><circle r="6" fill="#435064"/></g>';
 return `<svg class="rig" viewBox="0 0 340 128" aria-hidden="true">
 <ellipse cx="170" cy="112" rx="154" ry="8" fill="#8296a7" opacity=".18"/>
 <path d="M22 77h296v27H22z" fill="#243145"/>
 <path d="M34 28h179v61H22V38zM220 29h70l22 44v20h-92z" fill="#d72e27"/>
 <path d="M228 36h24v27h-24zM258 36h28l14 27h-42z" fill="#1a354c"/>
 <path d="M267 38h15l14 23h-15z" fill="#44627e"/>
 <path d="M21 78h289" stroke="#ffd264" stroke-width="6"/>
 <path d="M32 36h57v38H32zm64 0h58v38H96zm65 0h43v38h-43z" fill="#b0beca"/>
 ${[40,46,52,58,64,70].map(y=>'<path d="M32 '+y+'h57m7 0h58m7 0h43" stroke="#8494a0" stroke-width="2"/>').join('')}
 <path d="M33 21h182M33 12h182" stroke="#718195" stroke-width="4"/>
 <path d="M38 16h175" stroke="#8f9fac" stroke-width="10" stroke-dasharray="4 12"/>
 <path d="M221 26h74M19 92h39m49 0h135m46 0h35" stroke="#c0ccd7" stroke-width="6"/>
 <path d="M238 20h17" stroke="#3492ee" stroke-width="8"/><path d="M264 20h15" stroke="#fc5340" stroke-width="8"/>
 <path d="M302 84h12" stroke="#fff" stroke-width="6"/>${wheel(78)}${wheel(266)}</svg>`;
}
// Short, role-aware panel help inspired by the V7.8 guide.
function panelHelp(page){
 const map=t('اضغط على نقطة لفتح قائمة البلاغ والتحرك والخطط حسب صلاحيتك. ','Tap a marker for incident, dispatch and plan options according to your role. ')+t('اختر الموقع من الصورة أو القائمة وافتح PIP أو PDA. المسافة بالبكسل على الصورة، وليست مسافة ميدانية.','Select a site on the map or list and open PIP or PDA. Distances are image pixels, not field measurements.');
 const notes=[
 map+' '+t('اختر الخزان والريح، وتحقق من نواقص الفريق قبل تحريك الآلية.','Select the tank and wind, then check crew requirements before dispatch.'),
 t('اختر الآلية وسجّل نتيجة كل فحص. بعد تسجيل الإصلاح، أعد الفحص لتحديث الحالة.','Choose a unit and record each inspection result. Retest after recording a repair.'),
 t('اختر الدخول أو الخروج قبل مسح رقم الجهاز. راجع هوية الفرد وأكّد العملية. المؤقت لموعد الخروج ولا يقدّر الهواء المتبقي.','Select entry or exit before scanning the device ID. Check the wearer and confirm. The timer tracks scheduled exit, not remaining air.'),
 t('راجع الحضور والأعطال والبلاغات المفتوحة قبل تسليم المناوبة.','Review attendance, defects and open calls before handover.'),
 t('اختر رقمك وحدد التجهيزات التي فحصتها فقط. راجع الآلية المعيّنة لك.','Choose your ID and mark only gear you checked. Review your assigned vehicle.'),
 t('اختر الآلية وراجع عناصر الفحص الأربعة. تابع حالة الفريق المعيّن لها.','Select the vehicle, review all four checks and verify its crew.'),
 map,map,
 role===0?t('افتح بلاغ دعم للخزان ثم اختر وحدة متاحة. سجّل الوصول والعودة يدوياً وأغلق البلاغ بعد العودة.','Open a support call for a tank and assign a unit. Confirm arrival and return manually, then close the call.'):t('راجع بلاغات الدعم وتخصيص الآليات من سجل التمرين. وجهات الدعم مقترحة وليست تتبعاً مباشراً.','Review support calls and assignments in the exercise timeline. Destinations are proposed, not live tracking.'),
 role===0?t('سجّل الحضور ثم وزّع الأفراد. يتطلب سيناريو كل آلية سائقاً وإطفائيين.','Record attendance and assign personnel. Each exercise vehicle requires a driver and two firefighters.'):t('راجع الحضور وتوزيع الأفراد ونواقص كل آلية.','Review attendance, assignments and missing checks for each vehicle.'),
 t('طابق رقم الجهاز مع بطاقة التعريف قبل تنزيل الملصق. الرمز يعرّف الجهاز فقط.','Match the device ID before downloading a label. The barcode identifies the device only.'),
 t('ابحث بالاختصار أو رقم المادة، مثل RACE أو UN 1005. افتح النتيجة للاطلاع على المصدر.','Search for a term or material number such as RACE or UN 1005. Expand an entry for its source.'),
 t('اختر حدث إرسال من شريط المراجعة لعرض مساره المحفوظ على الخريطة. الحركة توضيحية.','Select a dispatch event to see its recorded route on the map. Motion is illustrative.'),
 t('قارن نواقص كل آلية بمهمتها الحالية. اضغط صورة القطاع لفتح الخريطة أو انتقل إلى مركز القيادة لمراجعة البلاغات.','Compare outstanding checks with each assignment. Select the sector image to open the map or review calls in the command center.'),
 t('راجع المادة والريح وحجم التسرب وفترة اليوم. الرسم للتمرين فقط ولا يُستخدم لتحديد حدود ميدانية.','Review material, wind, spill size and time of day. This exercise diagram must not be used for field boundaries.')
 ];
 return notes[page];
}
// V7.8 command overview, backed only by the current training session.
function shiftOverview(){
 const pages=roles()[role][3],list=calls.filter(active06);
 const mapPage=pages.includes(0)?0:7;
 const shortcut=(page,title)=>pages.includes(page)?btn('tab'+page,icon(tabIcons[page])+title):'';
 const complete=fleet.filter((_,u)=>!missing(u).length).length;
 const inside=rows.filter((_,i)=>insideBA(i)).length;
 const faults=fleet.reduce((n,f)=>n+f.faults.size,0);
 const [tx,ty]=incidentXY();
 const sketch=overview06(list).replace('0 0 768 690',field&&field.site>=8?'0 0 1536 864':'0 0 768 690').replace('</svg>','<circle cx="'+tx+'" cy="'+ty+'" r="43" fill="none" stroke="#ffce58" stroke-width="8"/></svg>');
 const eventRows=history06.slice(-3).reverse().map(e=>'<li><time dir="ltr">'+time(e.at)+'</time>'+label06(e.key)+'</li>').join('');
 return `<div class="full watchGrid">
 <section class="watchChecks"><h2>${icon('truck')}${t('اكتمال فحوص الفرق','Crew checks')}</h2>
 <div class="watchRatio"><svg aria-hidden="true" viewBox="0 0 84 84"><circle cx="42" cy="42" r="35" stroke="var(--edge)"/><circle cx="42" cy="42" r="35" pathLength="100" stroke-dasharray="${100*complete/fleet.length} 100" stroke="var(--good)" transform="rotate(-90 42 42)"/></svg><bdi dir="ltr">${complete} / ${fleet.length}</bdi></div>
 <p>${t('آليات استوفت متطلبات التمرين، بما فيها المكلّفة بمهمة.','Units meeting drill requirements, including committed units.')}</p>
 <div class="item">${t('داخل منطقة التمرين','BA entries inside')}<bdi>${inside}</bdi></div>
 <div class="item">${t('أعطال المعدات','Equipment defects')}<bdi class="${faults?'late':''}">${faults}</bdi></div>
 ${shortcut(9,t('الحضور والتوزيع','Open roster'))}</section>
 <section class="watchMap"><h2>${icon('map')}${t('قطاع الخزانات','Tank sector')}</h2>
 <button class="watchPreview" data-action="tab${mapPage}" aria-label="${t('فتح خريطة التمرين','Open exercise map')}">${sketch}<span>${t('فتح الخريطة','Open map')} ↗</span></button>
 <p><bdi dir="ltr">FE-01 · ${incidentSite().id}</bdi> · ${status()}</p>
 <p>${t('الدائرة الصفراء لخزان التمرين. خطوط الدعم وجهات مقترحة.','Yellow ring marks the exercise tank. Support lines show proposed routes.')}</p></section>
 <section class="watchCalls"><h2>${icon('dispatch')}${t('بلاغات الدعم','Support calls')} · ${list.length}</h2>
 ${list.map(c=>'<div class="item"><bdi dir="ltr">'+info06(c)+'</bdi><b>'+label06(c.state)+'</b></div>').join('')||'<p>'+t('لا توجد بلاغات دعم مفتوحة.','No open support calls.')+'</p>'}
 ${shortcut(8,t('مركز القيادة','Command center'))}
 <h3>${t('آخر الأحداث','Latest events')}</h3>
 <ol>${eventRows||'<li>'+t('لم يبدأ التسجيل بعد.','No events yet.')+'</li>'}</ol>
 ${shortcut(12,t('مراجعة التمرين','Debrief'))}</section>
 </div>
 <div class="full watchFleet">${fleet.map((f,u)=>{
   const gaps=missing(u),call=u?list.find(c=>c.unit===u-1):null;
   const task=call?info06(call)+' · '+label06(call.state):(u===0||attached(u))&&(arrived||journey)?incidentSite().id+' · '+status():busy(u)?t('دخول تنفس مفتوح','Open BA entry'):t('دون مهمة','Unassigned');
   return '<section><div class="heading"><strong dir="ltr">'+f.id+' / '+'ABC'[u]+'</strong><bdi>'+roster(u).length+' '+t('أفراد','crew')+'</bdi></div><p>'+task+'</p><div class="'+(gaps.length?'late':'complete')+'">'+(gaps.length?gaps.join(' · '):t('اكتملت متطلبات التمرين','Drill requirements met'))+'</div></section>';
 }).join('')}</div>`;
}
function dashboard(){
 const ff=people.filter(p=>!p.driver);
 const stats=[[t('الحاضرون','Present'),people.filter(p=>p.attendance).length,'users'],[t('الآليات المفحوصة','Vehicles checked'),fleet.filter(f=>f.vehicle.size===4).length,'truck'],[t('بلاغات الدعم النشطة','Active support calls'),calls.filter(active06).length,'fire']];
 const progress=[[t('توزيع الأفراد','Roster assignments'),people.filter(p=>p.attendance&&p.unit!==null).length,people.length],
 [t('التجهيز الشخصي','Personal gear'),ff.reduce((s,p)=>s+p.kit.size,0),4*ff.length],
 [t('فحص الآليات','Vehicle checks'),fleet.reduce((s,f)=>s+f.vehicle.size,0),fleet.length*4],
 [t('معدات سليمة','Equipment passed'),fleet.reduce((s,f)=>s+f.equipment.size,0),fleet.length*4]];
 return `<div class="full dashTop"><h2>${icon('home')}${t('لوحة المناوبة','Shift dashboard')}</h2>${sampleButton()}</div>
 <div class="full stats">${stats.map(([name,value,k])=>'<section>'+icon(k)+'<div>'+name+'<strong>'+value+'</strong></div></section>').join('')}</div>
 ${shiftOverview()}
 <section class="full"><h2>${t('تقدّم الفحوص والتوزيع','Checks and assignments')}</h2>
 ${progress.map(([name,n,total])=>`<div class="meter"><div class="heading">${name}<bdi dir="ltr">${n} / ${total}</bdi></div><progress aria-label="${name}" value="${n}" max="${total}"></progress></div>`).join('')}
 <p>${t('مؤشرات تمرين فقط، وليست تصريح جاهزية.','Exercise progress only. No readiness certification.')}</p></section>
`;
}

function roles(){
 return [
  ['IC',t('قائد المناوبة','Shift commander'),t('إدارة التمرين ومتابعة الفرق','Run the exercise and monitor crews'),[0,8,9,3,12]],
  ['FF',t('الإطفائي','Firefighter'),t('فحص التجهيز الشخصي ومراجعة الموقع','Check personal gear and review the site'),[4,6]],
  ['DRV',t('السائق','Driver'),t('فحص الآلية ومراجعة الطريق','Inspect the vehicle and review the route'),[5,6]],
  ['EQ',t('مسؤول المعدات','Equipment officer'),t('تسجيل نتائج الفحص والأعطال','Record inspections and defects'),[1,10]],
  ['BA',t('مراقب التنفس','BA controller'),t('تسجيل الدخول والضغط والخروج','Log entries, readings and exits'),[2,10,6]],
  ['ADM',t('رئيس الإطفاء','Fire chief'),t('مراجعة نتائج التمرين وتسليم المناوبة','Review results and shift handover'),[3,8,9,7,10,12]],
  ['SYS',t('مسؤول النظام','System administrator'),t('إعداد خريطة التدريب والخطط','Maintain training map and plans'),[7,9,8,10,3]],
  ['TRN',t('المدرب','Instructor'),t('تصميم التمرين وتقييم النتائج','Design drills and review outcomes'),[0,8,3,12]],
  ['VIEW',t('المراقب','Observer'),t('متابعة الخريطة والسجل','Follow the map and timeline'),[7,8]]
 ].map(([id,title,desc,pages],i)=>[id,title,desc,[...pages,...([0,5,6,7].includes(i)?[13]:[]),...(i===3?[]:[14]),11]]);
}
// Decorative site illustration. No facility plans are needed on the role screen.
function skyline(){
 const tower=(x,y,w)=>`<g transform="translate(${x} ${y})">
  <path d="M0 156V7Q0 -5 ${w} 0V156" fill="#24435b"/>
  <path d="M3 5V140M${w-3} 5V140" stroke="#7790a0" stroke-width="1.5"/>
  ${[12,31,56,81].map(v=>`<path d="M-4 ${v}h${w+8}v-5H-4z" stroke="#658194" fill="#183144"/>`).join('')}
  <circle cy="-3" cx="${w/2}" r="2" fill="#ff944c"/></g>`;
 return `<div class="horizon" aria-hidden="true"><svg viewBox="0 0 540 220" preserveAspectRatio="xMidYMax slice">
 <defs><linearGradient id="dusk" x2="0" y2="1"><stop stop-color="#142f44"/><stop offset=".7" stop-color="#43667b"/><stop offset="1" stop-color="#ffab58"/></linearGradient>
 <linearGradient id="sunset" x2="0" y2="1"><stop stop-color="#ffda8b"/><stop offset="1" stop-color="#ff7e4d"/></linearGradient></defs>
 <path fill="url(#dusk)" d="M0 0h540v220H0z"/>
 <circle cx="191" cy="108" r="76" fill="#ffb871" opacity=".09"/><circle cx="191" cy="108" r="59" fill="url(#sunset)"/>
 <path d="M8 81h97m117-22h65m-17 5h62M133 92H32m187 3h96" stroke="#ffe5c0" stroke-opacity=".4"/>
 <path fill="#375268" d="M0 134l68-32 52 17 41-10 54 11 101-44 75 38 82-19 67 13v95H0Z"/>
 ${tower(45,34,14)}${tower(77,59,22)}${tower(279,32,18)}${tower(315,69,20)}${tower(448,57,14)}
 <g fill="#1a3448" stroke="#7592a1"><path d="M0 168v-50l65-18 64 18v50M0 120h129M338 171v-60l49-14 49 14v60M338 113h98"/>
 <path d="M137 163v-33h109v33M143 130v-10h97v10M150 131v30m18-30v30m18-30v30m18-30v30m18-30v30"/></g>
 <path d="M0 145h175v12h103v-33h180v21h82M0 152h170v12h115v-33h168v21h87" stroke="#0c263a" stroke-width="5" fill="none"/>
 <path d="M0 157h540v63H0z" fill="#0f2537"/><path d="M0 178h540" stroke="#476176" stroke-width="2"/><path d="M0 203h540" stroke="#e3ad6d" stroke-width="2" stroke-dasharray="40 28"/>
 </svg>${engineDrawing()}</div>`;
}
function lobby(){
 const icons=['dispatch','helmet','truck','box','air','chart','map','book','users'];
 return `<div class="full intro">${skyline()}<div class="welcome"><span dir="ltr">ERT PRO &nbsp; / &nbsp; V8 · BETA 2.9</span>
 <h1>${t('اختر دورك في التمرين','Choose your training role')}</h1>
 <p>${t('يمكنك تغيير الدور ومتابعة نفس التمرين على هذا الجهاز.','Switch roles and continue the same exercise on this device.')}</p></div></div>
 <div class="full roleHeading"><h2>${t('أدوار الفريق','Team roles')}</h2><bdi>${t('٩ أدوار','9 roles')}</bdi></div>
 <div class="full deck">${roles().map(([code,title,desc],i)=>
 `<button class="card" data-action="role${i}"><span class="roleMark">${icon(icons[i])}</span><strong>${title}</strong><bdi dir="ltr">${code}</bdi><small>${desc}</small></button>`).join('')}</div>`;
}
const gear=()=>[t('جهاز التنفس','Breathing apparatus'),t('معدات الوقاية','Protective equipment'),t('الخراطيم','Hoses'),t('جهاز الاتصال','Radio')];
function brief(){
 const faults=fleet[0].faults;
 return '<section><h2>TK-0'+tank+' · FE-01</h2><p>'+t('الريح قادمة من ','Wind from ')+wind+'</p><p>'+(status())+'</p><h3>'+t('أعطال المعدات المسجلة','Recorded equipment defects')+' · '+faults.size+'</h3>'+[...faults].map(i=>'<p class="late">'+gear()[i]+'</p>').join('')+'</section>';
}
function demoSeconds(i){
 return Drill.remaining({due:demoStart+(i?240000:180000)},trainingNow());
}
function trainingNow(){
 return Date.now()+(typeof linkedSession!=='undefined'?linkedSession.offset||0:0);
}
function tick(){
 reportHousekeeping();
 opsTick();
 if(field&&$('drillClock'))$('drillClock').textContent=elapsedDrill();
 alertBA();
 rows.forEach((r,i)=>{
 const clock=$('clock'+i);if(!clock)return;
 if(arrived&&(isMap())){
   const badge=$('badge'+i);
   const seconds=crewSeconds(i);
   if(badge){
     const timer=seconds?Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):'! 00:00';
     const distressed=field?.distress?.person===i;
     badge.textContent=ffID(i)+' '+(distressed?'MAYDAY':r?.out?'OUT':timer);
     if(distressed)$('tag'+i)?.setAttribute('class','crewTag expired');
   }
   if(!seconds&&!r?.out){
     $('tag'+i)?.setAttribute('class','crewTag expired');
     $('stream'+i)?.setAttribute('display','none');
     const jet=document.querySelector('[data-action="jet'+i+'"]');
     if(jet){jet.disabled=true;jet.textContent=t('انتهى الوقت','Time up');}
     const hose=document.querySelector('[data-action="hose'+i+'"]');
     if(hose&&!assignments[i])hose.disabled=true;
     const phase=document.querySelector('.attackControls [data-action="contain"],.attackControls [data-action="extinguish"]');
     if(phase&&![0,1].some(spraying))phase.disabled=true;
   }
 }
 if(!r||r.out){
   if(r||!arrived){clock.textContent=r?t('خرج','OUT'):'—';return;}
   const left=demoSeconds(i);
   clock.textContent=left?Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):t('انتهى التمرين','Demo time up');
   return;
 }
 const s=Drill.remaining(r,trainingNow());
 if(isMap()){
 clock.textContent=r.pressure+' bar · '+Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
 clock.setAttribute('class',s?'tag':'tag late');return;
 }
 clock.textContent=s?t('للخروج ','Until exit ')+Math.floor(s/60)+':'+String(s%60).padStart(2,'0'):t('انقضى الموعد · تحقق من الحالة','Overdue · Check status');
 clock.className=s?'':'late';
 });
}
let lookup='',category='',bookLimit=18,bookState='idle';
function openKnowledge(){
 if(typeof knowledgePanel==='function')return knowledgePanel();
 if(bookState==='failed')return '<section class="full">'+btn('retryBook',t('إعادة تحميل الدليل','Retry loading guide'))+'</section>';
 if(bookState==='idle'){
   bookState='loading';
   const script=document.createElement('script');
   script.src='knowledge.js';
   script.onload=script.onerror=()=>{
     bookState=typeof knowledgePanel==='function'?'ready':'failed';
     if(role!==null&&tab===11)render();
   };
   document.head.append(script);
 }
 return '<section class="full" role="status">'+t('تحميل الدليل…','Loading guide…')+'</section>';
}
function render(){
 const old=typeof document==='undefined'?null:$('atlas');
 const savedView=old?.viewKey===atlasKey()?[old.scrollLeft,old.scrollTop]:null;
 if(tab!==12||role===null){pauseReplay();replayIndex=0;}
 document.documentElement.lang=ar?'ar':'en';document.documentElement.dir=ar?'rtl':'ltr';
 $('lang').textContent=t('English','العربية');
 if(typeof linkedSession!=='undefined'&&role===null)return;
 $('mode').textContent=exampleShift?t('محاكاة · بيانات مثال','Training · sample data'):t('محاكاة فقط','Training only');
 const titles=[t('خريطة القيادة','Command map'),t('المعدات','Equipment'),t('التنفس','BA control'),t('ملخص المناوبة','Handover'),t('تجهيزي','My gear'),t('الآلية','Vehicle'),t('الخريطة','Map'),t('المنشأة','Facility'),t('مركز القيادة','Command center'),t('الطاقم','Roster'),t('أجهزة التنفس','BA devices'),t('مركز المعرفة','Knowledge'),t('تقييم التمرين · AAR','Debrief · AAR'),t('لوحة المناوبة','Shift dashboard'),'HAZMAT'];
 const current=roles()[role];
 themeUI();
 $('menu').disabled=!current;
 $('menu').innerHTML=icon('menu');
 $('menu').setAttribute('aria-label',t('تبديل القائمة','Toggle navigation'));
 $('menu').setAttribute('aria-expanded',String(!compact));
 $('view').setAttribute('data-panel',current?String(tab):'lobby');
 $('screenTitle').textContent=current?titles[tab]:t('منصة تدريب فرق الطوارئ','Emergency response training');
 const help=$('panelHelp');
 if(help){
   help.hidden=!current;
   const key=role+'-'+tab+'-'+ar;
   if(help.panelKey!==key){
     help.panelKey=key;help.open=false;
     help.innerHTML=current?'<summary>'+icon('book')+t('دليل اللوحة','Panel guide')+' · '+titles[tab]+'</summary><p>'+panelHelp(tab)+'</p>':'';
   }
 }
 $('tools').innerHTML=current?rail(current,titles):'';
 $('view').innerHTML=current?[facilityMap,inspection,ba,summary,checklist,checklist,facilityMap,facilityMap,commandCenter,attendanceView,equipmentBA,openKnowledge,debriefPanel,dashboard,hazPanel][tab]():lobby();
 if(current&&field?.distress)$('view').insertAdjacentHTML('afterbegin','<div class="full alarmDock">'+incidentAlert()+'</div>');
 if(current&&isMap()){centerAtlas();
   const atlas=$('atlas');atlas.viewKey=atlasKey();
   if(savedView){atlas.scrollLeft=savedView[0];atlas.scrollTop=savedView[1];}
   mapGestures();animateCrew();for(const i of [0,1]){const h=$('hoseCurve'+i);if(h?.getTotalLength&&$('hoseLength'+i))$('hoseLength'+i).textContent=Math.round(h.getTotalLength())+' px';}}
 tick();
 $('foot').textContent=typeof linkedSession!=='undefined'?t('تمرين مشترك محفوظ على الخادم','Shared training saved on the server'):t('نموذج افتراضي للتدريب فقط. إعادة تحميل الصفحة تمسح التمرين.','Synthetic training only. Reloading clears the exercise.');
}
function applyAction(a){
 const last=Number(a.slice(-1));
 if(role===null){
   if(!/^role[0-8]$/.test(a))return;
   role=last;tab=roles()[role][3][0];
 }else if(a==='switch'){
   role=null;plan='';hazDraft=null;hazFull=false;
 }else if(/^tab(?:[0-9]|1[01234])$/.test(a)&&roles()[role][3].includes(Number(a.slice(3)))){
   tab=Number(a.slice(3));
 }else if(tab===10&&a==='printBA'){
   window.print();return;
 }else if(tab===10&&role===3&&/^service[0-5]$/.test(a)&&!insideBA(last)){
   service[last]=!service[last];
   drafts[last]={};log06(service[last]?'service':'restored',baID(last));
 }else if(tab===2&&(a==='scanIn'||a==='scanOut')){
   selectedBA=null;scanMode=a==='scanIn'?'in':'out';render();focusScan();return;
 }else if(tab===8&&commandAction(a)){
   // Updated command state is rendered below.
 }else if(typeof document!=='undefined'&&isMap()&&atlasAction(a)){
   // Local display settings only.
 }else if((tab===0||tab===9||tab===13)&&a==='exampleShift'){
   if(!loadExample())return;
 }else if(tab===3&&a==='printShift'){
   window.print();return;
 }else if((tab===9&&staffing(a))||(tab===3&&transferAction(a))||(tab===1&&equipmentAction(a))){
   // The role-specific handler accepted the action.
 }else if(tab===1&&/^eq[0-2]$/.test(a))gearUnit=last;
 else if(tab===4&&/^person[0-5]$/.test(a))personIndex=last;
 else if(tab===5&&/^drive[0-2]$/.test(a))driverUnit=last;
 else if((isMap())&&a==='effects'){
   effects=!effects;
 }else if(isMap()&&a==='network'){
   showNetwork=!showNetwork;
 }else if(tab===0&&[0,7].includes(role)&&/^segment[NSEW][12]$/.test(a)){
   const id=a.slice(7),open=closures.includes(id);
   closures=open?closures.filter(k=>k!==id):[...closures,id].sort();
   resetTrip(true);plan='';
   log06(open?'clear':'block',id);
   updateRoutes06();
 }else if(/^(jet[01]|contain|extinguish)$/.test(a)){
   attackAction(a);
 }else if(tab===0&&arrived&&[0,7].includes(role)&&/^hose[01]$/.test(a)&&!rows[last]?.out){
   if(!assignments[last]&&(!available(last)||attack.phase===2))return;
   stopLine(last);attack.moved[last]=Date.now();
   assignments[last]=!assignments[last];
   log06(assignments[last]?'hose':'retract',primary06()+' · FF-0'+(last+1));
 }else if(tab===0&&/^(tank[1-8]|wind[NESWU]|road|arrive|PIP|PDA)$/.test(a)){
   if(a==='road'||a.startsWith('tank')||a.startsWith('wind')){
     if(a==='wind'+wind||a==='tank'+tank&&!field)return;
     resetTrip(true);plan='';
     if(a.startsWith('tank'))log06('scene','TK-0'+last);
     if(a==='road')blocked=!blocked;else if(a.startsWith('tank'))tank=last;else wind=a.slice(-1);
     if(a==='road'||a.startsWith('wind')){
       log06(a==='road'?(blocked?'block':'clear'):'change',a==='road'?'FS':wind);
       updateRoutes06();
     }
   }
   if(a==='arrive'&&route()){if(journey||arrived)resetTrip();else if(field)goField(field.site,wind,[0],true);else dispatch();}
   if(a==='PIP'||a==='PDA')plan=plan===a?'':a;
 }else if(tab===2&&/^exit[0-5]$/.test(a)&&rows[last]&&!rows[last].out){
   log06('exit',baDetail(last));selectedBA=null;
   if(last<2){stopLine(last);assignments[last]=false;attack.moved[last]=0;}
   drafts[last]={};rows[last].out=Date.now();
 }else return;
}
function applyCheck(k,checked){
 const set=tab===4?people[personIndex].kit:fleet[driverUnit].vehicle;
 log06('inspect',(tab===4?people[personIndex].id:fleet[driverUnit].id)+' · '+(+k+1)+' · '+(checked?'✓':'—'));
 if(checked)set.add(+k);else set.delete(+k);
}
if(typeof document!=='undefined'){
$('theme').onclick=()=>{preference=document.documentElement.className.startsWith('day')?'night':'day';themeUI()};
$('menu').onclick=()=>{compact=!compact;themeUI();$('menu').setAttribute('aria-expanded',String(!compact));if(isMap())centerAtlas()};
$('lang').onclick=()=>{ar=!ar;render()};
document.addEventListener('click',e=>{
 if(leakInput(e)||opsClick(e)||freeTap(e))return;
 const a=e.target.closest?.('button[data-action],circle[data-action]')?.dataset.action??e.target.dataset.action;if(editClick(e,a)||!a)return;
 if(role!==null&&isMap()&&document.createElement){
   if(/^site\d+$/.test(a)&&sites[Number(a.slice(4))]){
     const i=Number(a.slice(4));
     atlasAction(a);render();mapChoices(i,e);return;
   }
   if(changeExercise(a)||fieldAction(a))return;
   if(a==='fieldJump'&&field&&localMap()){document.querySelector(arrived?'.parHeading':'.fieldBoard')?.scrollIntoView({block:'start'});return;}
   if(a==='fieldLaunch'&&field){mapChoices(field.site,e);return;}
   if(a==='mapMenu'){mapChoices(siteIndex,e);return;}
   if(a==='fieldStop'&&field&&localMap()){
     if(endLocalExercise())render();
     return;
   }
 }
 if(role!==null&&aarAction(a))return;
 if(role!==null&&hazClick(a))return;
 if(role!==null&&isMap()&&/^jump(PIP|PDA|HAZMAT)$/.test(a)){
   if(document.createElement&&a!=='jumpHAZMAT'){card=a.slice(4);render();mapChoices(siteIndex,e,card);return;}
   atlasAction('card'+a.slice(4));render();
   $('siteDetails').scrollIntoView({block:'start'});$('sitePick').focus({preventScroll:true});return;
 }
 if(tab===11&&a==='retryBook'){bookState='idle';render();return;}
 if(tab===11&&a==='moreBook'){
   bookLimit+=18;
   $('bookList').innerHTML=resultsBook();
   $('bookList').querySelectorAll('summary')[bookLimit-18]?.focus({preventScroll:true});
   return;
 }
 if([0,7].includes(role)&&tab===0&&/^tank[1-8]$/.test(a)){
   siteIndex=Number(a.slice(-1))-1;material=0;focusTanks=true;scale=1;
   if(siteIndex===tank-1&&!field){render();return;}
 }
 if(field&&localMap()&&/^wind[NESWU]$/.test(a)&&!journey&&!arrived&&a!=='windU'){
   goField(field.site,a.slice(-1),[],false,field.speed,field.mode,0,field.radius);render();return;
 }
 if(isMap()&&a==='arrive'&&!journey&&!arrived&&!field){focusTanks=true;scale=1;}
 if(typeof linkedSession!=='undefined'&&remoteClick(a))return;
 applyAction(a);
 if(role!==null&&isMap()&&['less','more','fit'].includes(a)&&updateZoom())return;
 if(['scanIn','scanOut','printBA','printShift'].includes(a))return;
 render();
 if(a==='switch'||a.startsWith('role')||a.startsWith('tab')){ $('view').focus({preventScroll:true}); if(typeof window!=='undefined')window.scrollTo(0,0); }
 else document.querySelector('[data-action="'+a+'"]')?.focus();
 if(isMap())revealMapAction(a);
});
document.addEventListener('change',e=>{
 if(opsChange(e.target))return;
 if(e.target.dataset?.duty!==undefined&&localMap()&&field){
   const u=Number(e.target.dataset.duty);
   setDuty(u,e.target.value);render();
   document.querySelector('[data-duty="'+u+'"]')?.focus({preventScroll:true});return;
 }
 if(tab===12&&e.target.id==='replaySpeed'){
   const wasPlaying=replayTimer!==null;
   pauseReplay();replaySpeed=Number(e.target.value);
   if(wasPlaying)aarAction('aarPlay');return;
 }
 if(e.target.dataset?.haz){hazEdit(e.target.dataset.haz,e.target.value);return;}
 if(e.target.id==='category'){category=e.target.value;bookLimit=18;$('bookList').innerHTML=resultsBook();return;}
 if(role!==null&&isMap()){
   const {id,value}=e.target;
   if(id==='sitePick'){if(!atlasAction('site'+value))return;}
   else if(id==='material'&&/^[0-8]$/.test(value))material=+value;
   else return;
   render();$(id)?.focus();return;
 }
 const k=e.target.dataset.check;if(role===null||![4,5].includes(tab)||!(/^[0-3]$/).test(k))return;
 if(typeof linkedSession!=='undefined'){
   const checked=e.target.checked;e.target.checked=!checked;
   sendAction({a:'check',k:+k,checked});return;
 }
 applyCheck(k,e.target.checked);
 render();document.querySelector('[data-check="'+k+'"]').focus();
});
document.addEventListener('input',e=>{
 const input=e.target;
 if(tab===12&&input.id==='replayRange'){
   pauseReplay();replayIndex=Number(input.value);refreshReplay();return;
 }
 if(input.id==='lookup'){lookup=input.value;bookLimit=18;$('bookList').innerHTML=resultsBook();return;}
 const f=input.form;
 if(f?.dataset?.edit){
   const {key,rev}=f.dataset;
   if(key)pendingEdits[key]={rev:+rev,value:input.value};
   else pin=pinFields(f);
   return;
 }
 if(role!==4||tab!==2)return;
 if(!input.form?.dataset?.person)return;
 input.form.elements?.pressure?.setCustomValidity('');
 if(input.form&&Number.isFinite(input.valueAsNumber))drafts[input.form.dataset.person][input.name]=input.valueAsNumber;
 else if(input.form)delete drafts[input.form.dataset.person][input.name];
});
document.addEventListener('submit',e=>{
 e.preventDefault();
 const form=e.target;
 if(form.dataset?.edit){
   const {edit:a,key,rev}=form.dataset;
   if(key)submitEdit({a,key,rev:+rev,value:form.elements.value.value});
   else{const m=pinFields(form);submitEdit({...m,a,x:+m.x,y:+m.y});}
   return;
 }
 if(role!==4||tab!==2)return;
 if(e.target.id==='reader'){scanBA(e.target);return;}
 if(/^[0-5]$/.test(e.target.dataset.person))saveBA(e.target);
});
if(typeof window!=='undefined'){
 window.addEventListener('beforeprint',()=>{
   if(role!==null&&tab===12){pauseReplay();$('printEvents').innerHTML=reportRows();}
 });
 window.addEventListener('afterprint',()=>{
   if($('printEvents')){$('printEvents').innerHTML='';if(history06.length)refreshReplay();}
 });
}
setInterval(tick,1000);
if(typeof linkedSession!=='undefined')connectTraining();else render();
}
