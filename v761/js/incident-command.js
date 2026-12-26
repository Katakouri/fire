// Incident command uses the existing incident record and the shift roster.
(()=>{
'use strict';
const A=window.APP,{esc,t}=A;
const L=(a,b)=>A.prefs.lang==='ar'?a:b;
const rows=k=>A.cache[k]||[], team=i=>i.command626||{units:[],ba:[]};
const active=i=>i.status!=='closed';
const time=v=>v?A.fmtDate(v,true):'—';
const stages=['reported','confirmed','responding','onscene','control','monitoring','closed'];
const status=v=>t('e_incStatus_'+v);
const sites=()=>window.aerialSites626||[];
const crewText=u=>u.crew.map(m=>m.name).join(' · ')||L('دون طاقم محدد','No crew selected');
const unitText=u=>u.code+' · '+u.name+' — '+crewText(u);
const baText=b=>[b.team,b.wearer,b.setId,b.location].filter(Boolean).join(' · ');
const exerciseEntry=Symbol('exerciseEntry');
const liveBA=b=>b[exerciseEntry]?b:rows('ba').find(r=>r.id===b.id)||b;
const baLabel=b=>b.actualExit?L('خروج','Exited')+' '+time(b.actualExit):b.mayday?'MAYDAY':L('بالداخل','Inside');
const event=(note,extra={})=>({at:Date.now(),who:t('e_role_'+A.prefs.role),what:'note',note,...extra});
function busy(id,all=rows('incidents')){
 const used=new Set();
 for(const i of all.filter(i=>active(i)&&i.id!==id)){
   for(const u of team(i).units){used.add('u:'+u.id);for(const m of u.crew)used.add('m:'+(m.badge||m.name))}
   for(const b of team(i).ba)used.add('b:'+b.id);
   for(const k of i.assignedEq||[])used.add('u:'+k)
 }
 return used
}
function verify(i,next,all=rows('incidents')){
 const used=busy(i.id,all);
 for(const u of next.units){
   if(i.assignedEq?.includes(u.id)||used.has('u:'+u.id))return L('المركبة مكلفة بحادث آخر','Vehicle already assigned');
   for(const m of u.crew){
     if(used.has('m:'+(m.badge||m.name)))return L('تكرار تكليف فرد','Duplicate crew assignment')+' · '+m.name;
     used.add('m:'+(m.badge||m.name))
   }
 }
 if(next.ba.some(b=>used.has('b:'+b.id)))return L('سجل BA مرتبط بحادث آخر','BA entry already assigned');
 return ''
}
function change(i,next){
 const before=team(i);
 const timeline=[...(i.timeline||[])];
 for(const [k,describe] of [['units',unitText],['ba',baText]]){
   for(const old of before[k])if(!next[k].some(r=>r.id===old.id))timeline.push(event(L('إنهاء تكليف','Released')+' · '+describe(old)));
   for(const r of next[k]){
     const old=before[k].find(x=>x.id===r.id);
     if(!old||describe(old)!==describe(r))timeline.push(event((old?L('تعديل','Changed'):L('تكليف','Assigned'))+' · '+describe(r)))
   }
 }
 return {...i,command626:next,timeline}
}
function closeError(i){
 if(!(i.closure||'').trim())return t('err_closure');
 if(i.assignedEq?.length)return L('راجع المعدات المخصصة وحرّرها أولًا','Review and release assigned equipment first');
 if(team(i).ba.some(b=>!liveBA(b).actualExit))return L('يوجد سجل BA لم يُسجل خروجه بعد','Linked BA entry has no recorded exit');
 return ''
}
function transition(i,to){
 if(!stages.includes(to))throw Error('Invalid status');
 const closing=to==='closed',problem=closing&&closeError(i);
 if(problem)throw Error(problem);
 const next={...i,status:to,timeline:[...(i.timeline||[]),event(status(to),{status:to})]};
 if(closing){
   const c=team(i);
   next.command626={...c,ba:c.ba.map(b=>({...liveBA(b)})),ended:Date.now()};
   if(c.units.length)next.timeline.push(event(L('انتهى تكليف المركبات · الجاهزية تتطلب مراجعة منفصلة','Vehicle assignments ended · Readiness requires separate review')))
 }else if(!active(i))next.command626={units:[],ba:[]};
 return next
}
function intake(m,r){
 const form=m.querySelector('#rf'),field=form.elements.namedItem("location");
 form.classList.add('intake626');
 const head=document.createElement('section');head.className='hero626';
 head.innerHTML='<b>'+L('استقبال البلاغ','Incident intake')+'</b><small>'+L('اختر رمز الموقع لربطه بالخريطة أو اكتب وصفًا لموقع آخر','Select a map site or describe an unlisted location')+'</small>';
 form.prepend(head);
 const pick=document.createElement('select');pick.id='site626';pick.setAttribute('aria-label',L('موقع الخريطة','Map site'));
 pick.add(new Option(L('اختر من الخريطة','Select map site'),''));
 for(const p of sites())pick.add(new Option(p.id+' · '+L(p.a,p.b),p.id));
 pick.value=sites().find(p=>p.id===field.value)?.id||'';
 field.before(pick);pick.onchange=()=>{if(pick.value)field.value=pick.value};
 field.oninput=()=>pick.value=sites().some(p=>p.id===field.value)?field.value:'';
 const st=form.elements.namedItem("status");
 if(!r)st.value='reported';
 st.closest('.fl').hidden=true;
 const more=document.createElement('details');more.className='extra626';
 more.innerHTML='<summary>'+L('تفاصيل إضافية','Additional details')+'</summary>';
 for(const key of ['resources','actions','hazards','precautions','notes'])if(form.elements[key])more.append(form.elements[key].closest('.fl'));
 form.querySelector('.fgrid').after(more)
}
function mapLinks637(i,label){
 const plans=sites().some(p=>p.id===i.location)?['PIP','PDA']:[];
 return '<a class="btn sm" href="#/map?incident='+encodeURIComponent(i.id)+'">'+esc(label)+' ↗</a>'+
   plans.map(tab=>'<a class="btn sm" href="#/map?site66='+encodeURIComponent(i.location)+'&amp;plan='+tab+'">'+tab+'</a>').join('');
}
function overview633(host){
 const list=rows('incidents').filter(active);
 const rank={critical:4,high:3,medium:2,low:1};
 const stamp=i=>new Date(i.datetime).getTime()||0;
 const entries=new Map(list.map(i=>[i,team(i).ba.map(liveBA).filter(b=>!b.actualExit)]));
 const openBA=i=>entries.get(i);
 const distress=i=>openBA(i).some(b=>b.mayday);
 list.sort((a,b)=>Number(distress(b))-Number(distress(a))||(rank[b.severity]||0)-(rank[a.severity]||0)||stamp(b)-stamp(a));
 const groups=[
   [L('البلاغات المفتوحة','Open incidents'),()=>true],
   [L('الحالات الحرجة','Critical'),i=>i.severity==='critical'],
   [L('دون معدات مسندة','No assigned equipment'),i=>!i.assignedEq?.length&&!team(i).units.length],
   [L('أفراد BA بالداخل','BA inside'),i=>openBA(i).length>0],
   [L('دون قائد مسجّل','IC unassigned'),i=>!String(i.icsOrg?.ic||'').trim()],
   ['MAYDAY',distress]
 ];
 const root=document.createElement('section');root.className='ops633';
 const alert=list.filter(distress);
 root.innerHTML='<header><h2>'+L('مركز قيادة الحوادث','Incident command center')+'</h2></header>'+
  (alert.length?'<div class="alarm633" role="alert">MAYDAY '+alert.map(i=>'<button type="button" data-act="open" data-k="incidents" data-id="'+esc(i.id)+'">'+esc(i.no)+'</button>').join(' ')+'</div>':'')+
  '<div class="filters633">'+groups.map(([label,test],k)=>{
    const n=list.filter(test).length;
    return '<button type="button" aria-pressed="'+(!k)+'" class="'+(n&&[1,5].includes(k)?'critical633':n&&[2,4].includes(k)?'warn633':'')+'"><b>'+n+'</b>'+label+'</button>'
  }).join('')+'</div><div class="summary633"><output></output><small>'+L('الأعداد للبلاغات المفتوحة وقد يتكرر البلاغ في أكثر من فئة','Counts are open incidents. Categories may overlap.')+'</small></div><div class="queue633"></div>';
 const buttons=root.querySelectorAll('.filters633 button'),queue=root.querySelector('.queue633');
 function show(k){
   buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===k)));
   A.S.queue637=k;
   const visible=list.filter(groups[k][1]);
   root.querySelector('output').textContent=groups[k][0]+' · '+visible.length+' / '+list.length;
   queue.scrollTop=0;
   queue.innerHTML=visible.map(i=>{
     const c=team(i),ba=openBA(i);
     return '<article class="entry637"><button type="button" class="case633 '+(i.severity==='critical'||distress(i)?'critical633':'')+'" data-act="open" data-k="incidents" data-id="'+esc(i.id)+'">'+
       '<span><bdi>'+esc(i.no)+'</bdi> · '+esc(i.location||'—')+'<small>'+esc(time(i.datetime))+'</small></span>'+
       '<span>'+esc(t('e_incType_'+i.type))+'<small>'+esc(status(i.status))+'</small></span>'+
       '<span>'+esc(i.icsOrg?.ic||L('القائد غير محدد','IC unassigned'))+'<small>'+L('آليات القيادة','Command vehicles')+' '+c.units.length+' · BA '+ba.length+'</small></span>'+
       '<strong>'+(distress(i)?'MAYDAY · ':'')+esc(t('e_severity_'+i.severity))+'</strong></button>'+
       '<div role="group" aria-label="'+esc(i.no)+'">'+mapLinks637(i,L('الخريطة','Map'))+'</div></article>'
   }).join('')||'<p>'+(!list.length?L('لا توجد بلاغات مفتوحة في السجل','No open incidents on record'):L('لا توجد بلاغات تطابق الاختيار','No matching incidents'))+'</p>'
 }
 buttons.forEach((b,k)=>b.onclick=()=>show(k));show(groups[A.S.queue637]?A.S.queue637:0);
 const header=root.querySelector('header'),create=host.querySelector('.toolbar [data-act="new"][data-k="incidents"]');
 preview(header);
 if(create){create.textContent='＋ '+L('بلاغ جديد','New incident');header.append(create)}
 const log=document.createElement('h3');log.textContent=L('سجل البلاغات · بحث وفلاتر مستقلة','Incident log · Separate search and filters');
 host.prepend(root,log)
}
function alarm633(i){
 if(!active(i))return "";
 const ba=team(i).ba.map(liveBA);
 const total=ba.filter(b=>b.mayday&&!b.actualExit).length;
 return total?'<div role="alert" class="alarm633">MAYDAY · '+esc(i.no)+' · '+total+'</div>':''
}
function resources633(c,ba){
 const block=(title,content)=>'<section><h4>'+title+'</h4>'+ (content||'<small>'+L('لا توجد إسنادات مسجلة','No assignments recorded')+'</small>')+'</section>';
 return  '<div class="resources633">'+block(L('الآليات والطواقم','Vehicles & crew'),c.units.map(u=>'<div><bdi>'+esc(u.code)+'</bdi> '+esc(u.name)+'<small>'+esc(crewText(u))+'</small></div>').join(''))+
 block(L('متابعة أجهزة التنفس','BA accountability'),ba.map(b=>'<div class="'+(b.mayday&&!b.actualExit?'alarm633':'')+'">'+esc(baText(b))+'<small>'+esc(baLabel(b))+'</small></div>').join(''))+'</div>'
}
function board(i,externalAlert=false){
 const c=team(i),can=A.can('incidents')&&active(i);
 const ba=c.ba.map(b=>active(i)?liveBA(b):b);
 const stage=stages.indexOf(i.status);
 const last=(i.timeline||[]).slice().sort((a,b)=>new Date(b.at)-new Date(a.at))[0];
 return '<section class="card command626">'+(externalAlert?'':alarm633(i))+'<div class="row between wrap"><h3>'+L('قيادة الحادث','Incident command')+' · '+esc(i.no)+'</h3><span>'+esc(i.icsOrg?.ic||L('القائد غير محدد','IC unassigned'))+'</span></div>'+
 '<div class="summary633"><b>'+esc(i.location||'—')+' · '+esc(t('e_incType_'+i.type))+'</b><span>'+esc(time(i.datetime))+'</span></div>'+
 '<div class="track626">'+stages.map((s,k)=>'<span class="'+(k===stage?'now':k<stage?'past':'')+'">'+esc(status(s))+'</span>').join('')+'</div>'+
 '<div class="metrics626">'+[[c.units.length,L('المركبات','Vehicles')],[c.units.reduce((n,u)=>n+u.crew.length,0),L('أفراد الطاقم','Crew')],[ba.filter(b=>!b.actualExit).length,L('بالداخل · BA','BA inside')],[i.timeline?.length||0,L('الأحداث','Events')]].map(([v,k])=>'<div><b>'+v+'</b> '+k+'</div>').join('')+'</div>'+
 resources633(c,ba)+
 (last?'<div class="latest633">'+L('آخر تحديث','Latest update')+' · <bdi>'+esc(time(last.at))+'</bdi> · '+esc(last.note||(last.status?status(last.status):last.what)||'—')+'</div>':'')+
 '<div class="row wrap">'+mapLinks637(i,i.location||L('الخريطة','Map'))+
 (can?'<button class="btn pri sm" data-ic626="assign">'+L('المركبات والطاقم وفرق BA','Vehicles, crew & BA')+'</button>':'')+
 '<button class="btn sm" data-ic626="focus">'+L('فتح لوحة القائد','Open command board')+'</button><button class="btn sm" data-ic626="print">'+L('طباعة تقرير القيادة','Print command report')+'</button>'+
 (!active(i)?'<a class="btn sm" href="#/fleet">'+L('مراجعة جاهزية الأسطول','Review fleet readiness')+'</a>':'')+'</div></section>'
}
function report(i){
 const c=team(i);
 const block=(title,lines)=>'<h2>'+esc(title)+'</h2>'+lines.map(line=>'<p>'+esc(line)+'</p>').join('');
 return '<!doctype html><html dir="'+L('rtl','ltr')+'"><meta charset="utf-8"><style>@page{size:A4;margin:14mm}#frmccPrintSheet .frmcc-print-body{font:10pt/1.35 Arial;color:#142639;margin:0}#frmccPrintSheet h1{font-size:17pt;border-bottom:3px solid #08796f;padding-bottom:5px;margin:0 0 9px}#frmccPrintSheet h2{font-size:12pt;margin:10px 0 4px;border-bottom:1px solid #ccd7df;break-after:avoid}#frmccPrintSheet p{white-space:pre-wrap;margin:3px 0;font:10pt/1.35 Arial;break-inside:avoid;overflow-wrap:anywhere}</style><body><h1>FIRE & RESCUE · '+esc(i.no)+'</h1>'+
 block(L('ملخص الحادث','Incident summary'),[time(i.datetime)+' · '+i.location+' · '+status(i.status),t('e_incType_'+i.type)+' · '+t('e_severity_'+i.severity),i.reportedBy||'',i.desc||'',t('ics_ic')+' · '+(i.icsOrg?.ic||'—')])+
 block(L('المركبات والطواقم','Vehicles and crew'),c.units.map(unitText))+
 block('BA',c.ba.map(b=>{const r=active(i)?liveBA(b):b;return baText(r)+' · '+baLabel(r)}))+
 block(L('التسلسل الزمني','Timeline'),(i.timeline||[]).map(e=>time(e.at)+' · '+(e.who||'')+' · '+(e.note||(e.status?status(e.status):e.what||''))))+
 block(L('الإجراءات والإغلاق','Actions and closure'),[i.actions||'',i.closure||'—',L('نسخة تدريبية','Training copy')])+'</body></html>'
}
function assign(i){
 const c=team(i),used=busy(i.id),present=A.staff.team()?.present||[];
 const vehicles=c.units.slice();
 for(const {asset:e} of A.fleet.list()){
   if(!e||i.assignedEq?.includes(e.id)||vehicles.some(u=>u.id===e.id)||used.has('u:'+e.id)||A.effStatus(e)!=='available'||e.assignedInc)continue;
   vehicles.push({id:e.id,code:e.eqId,name:e.name,crew:[]})
 }
 const ba=[...c.ba.map(liveBA),...rows('ba').filter(b=>!b.actualExit&&!used.has('b:'+b.id)&&!c.ba.some(r=>r.id===b.id))];
 const m=A.modal('<h3>'+esc(i.no)+' · '+L('تخصيص الموارد','Assign resources')+'</h3><form id="assign626"><p>'+L('اختر المركبات المتاحة وأفراد المناوبة الحاضرين. هذا تكليف تدريبي مستقل عن حالة المعدة.','Select available vehicles and present shift members. Demo assignments are separate from equipment status.')+'</p>'+
 vehicles.map((u,n)=>{
   const pool=[...u.crew,...present.filter(p=>!u.crew.some(m=>m.badge===p.badge)).map(p=>({badge:p.badge,name:p.name+' · '+p.badge}))];
   return '<fieldset class="unit626"><legend><label><input type="checkbox" name="unit" value="'+n+'" '+(c.units.includes(u)?'checked':'')+'> '+esc(u.code+' · '+u.name)+'</label></legend>'+
   pool.map((p,j)=>'<label><input type="checkbox" name="crew'+n+'" value="'+j+'" '+(u.crew.includes(p)?'checked':'')+'> '+esc(p.name)+'</label>').join('')+
   (!pool.length?L('لا يوجد حضور مسجل','No checked-in crew'):'')+'</fieldset>'
 }).join('')+(!vehicles.length?'<p>'+L('لا توجد مركبات متاحة في سجل الأسطول','No available fleet vehicles')+'</p>':'')+
 '<h4>BA</h4>'+ba.map((b,n)=>'<label class="ba626"><input type="checkbox" name="ba" value="'+n+'" '+(c.ba.some(r=>r.id===b.id)?'checked':'')+'> '+esc(baText(b)+' · '+baLabel(b))+'</label>').join('')+
 (!ba.length?L('لا توجد إدخالات BA نشطة','No active BA entries'):'')+'<p class="ferr" role="alert"></p><div class="mact"><button type="button" class="btn">'+esc(t('cancel'))+'</button><button class="btn pri">'+esc(t('save'))+'</button></div></form>');
 const form=m.querySelector('form');form.querySelector('[type=button]').onclick=()=>A.closeModal();
 form.onsubmit=async e=>{
  e.preventDefault();if(!A.can('incidents'))return;
  const save=e.submitter||form.querySelector('.pri');if(save.disabled)return;save.disabled=true;
  try{
   const fd=new FormData(form),all=await DB.all('incidents'),now=all.find(x=>x.id===i.id);
   if(!now||now.rev!==i.rev||!active(now))throw Error(t('err_conflict'));
   const next={units:fd.getAll('unit').map(n=>{
    const u=vehicles[n],pool=[...u.crew,...present.filter(p=>!u.crew.some(m=>m.badge===p.badge)).map(p=>({badge:p.badge,name:p.name+' · '+p.badge}))];
    return {...u,crew:fd.getAll('crew'+n).map(j=>pool[j])}
   }),ba:fd.getAll('ba').map(n=>ba[n])};
   for(const b of next.ba){
    const fresh=await DB.get('ba',b.id);
    if(!fresh||fresh.rev!==b.rev)throw Error(t('err_conflict'))
   }
   const err=verify(now,next,all);if(err)throw Error(err);
   for(const u of next.units)if(!c.units.some(x=>x.id===u.id)){
    const asset=await DB.get('equipment',u.id);
    if(!asset||asset.assignedInc||A.effStatus(asset)!=='available')throw Error(t('err_conflict'))
   }
   await DB.put('incidents',change(now,next));await A.logAct('incident-resources',i.no);
   A.closeModal();await A.refresh()
  }catch(err){form.querySelector('.ferr').textContent=err.message}finally{save.disabled=false}
 }
}
function wire(host,i){
 const root=host.querySelector('.command626');
 root.onclick=e=>{
   const op=e.target.closest('[data-ic626]')?.dataset.ic626;
   if(op==='assign'&&active(i)&&A.can('incidents'))assign(i);
   if(op==='focus'){
     const m=A.modal(board(i)+'<ol class="tline">'+(i.timeline||[]).slice().reverse().map(e=>'<li>'+esc(time(e.at))+' · '+esc(e.note||e.status||e.what||'')+'</li>').join('')+'</ol><button class="btn" id="icBack626">'+esc(t('back'))+'</button>');
     m.querySelector('[data-ic626=focus]').remove();
     m.querySelector('#icBack626').onclick=()=>A.closeModal();
     m.querySelectorAll('a').forEach(a=>a.onclick=()=>A.closeModal());
     wire(m,i)
   }
   if(op==='print')A.printHtml(report(i),i.no)
 }
}
async function baExit(b){
 for(const i of await DB.all('incidents'))if(active(i)&&team(i).ba.some(x=>x.id===b.id))
   await A.addTimeline(i,'note',{note:L('خروج BA','BA exit')+' · '+baText(b)})
}
function preview(host){
 const launch=document.createElement('button');
 launch.className='btn pri';launch.textContent=L('معاينة دورة بلاغ تجريبي','Preview incident lifecycle');
 host.append(launch);
 launch.onclick=present;
}

// The exercise clock and records are local to this presentation.
function present(){
 const minutes=[0,2,4,9,19,30,36];
 const start=Math.floor(Date.now()/60000)*60000-36*60000;
 const at=k=>start+minutes[k]*60000;
 const notes=[
   L('ورد بلاغ عن رائحة غاز قرب الخزان TK-02.','Gas odor reported near tank TK-02.'),
   L('أكّدت غرفة التحكم موقع البلاغ وسجّلت قائد التمرين.','Control room confirmed the location and recorded the exercise commander.'),
   L('سجّل التمرين إسناد آلية الإطفاء وآلية الإنقاذ من محطة FS-01.','The exercise assigned the engine and rescue unit from FS-01.'),
   L('وصلت الآليتان وسُجّل دخول فردين من فريق التنفس.','Both units arrived. Two BA entries were logged.'),
   L('أبلغ قائد التمرين عن السيطرة على الحالة. ما زال سجلا التنفس مفتوحين.','Exercise command reported control. Both BA entries remain open.'),
   L('سُجّل خروج الفردين وبدأت مرحلة المراقبة.','Both exits were recorded and monitoring began.'),
   L('أُغلق البلاغ التدريبي وانتهى تكليف الآليتين.','Exercise incident closed and both units released.')
 ];
 const crew=[L('سالم','Salem'),L('يوسف','Yusuf'),L('ناصر','Nasser'),L('علي','Ali')].map((name,j)=>({name,badge:['D01','FF-025','D03','FF-031'][j]}));
 const units=[{id:'demo-engine',code:'E-01',name:L('إطفاء','Engine'),crew:crew.slice(0,2)},
   {id:'demo-rescue',code:'R-01',name:L('إنقاذ','Rescue'),crew:crew.slice(2)}];
 const entries=[crew[1],crew[3]].map((p,j)=>({[exerciseEntry]:true,id:'demo-ba-626-'+j,team:'BA-01',wearer:p.name,setId:'BA-0'+(j+1),location:'TK-02',entry:at(3)}));
 const commander=L('قائد التمرين','Exercise commander');
 let i={no:'DEMO-633',type:'gas',severity:'high',location:'TK-02',status:'reported',datetime:start,
   reportedBy:L('غرفة التحكم التجريبية','Demo control room'),desc:notes[0],timeline:[]};
 const frames=stages.map((stage,k)=>{
   const first=i.timeline.length;
   if(k===1)i={...i,icsOrg:{ic:commander}};
   if(k===2)i=change(i,{units,ba:[]});
   if(k===3)i=change(i,{units,ba:entries});
   if(k===5)i={...i,command626:{units,ba:entries.map(b=>({...b,actualExit:at(k)}))}};
   if(k===6)i={...i,actions:L('الوصول بعد ٩ دقائق · مدة التمرين ٣٦ دقيقة · خروج فردين من أصل فردين','Arrival in 9 min · Exercise duration 36 min · 2 of 2 BA exits'),
     closure:L('انتهى التمرين. تُراجع جاهزية الآليات بشكل مستقل.','Exercise complete. Vehicle readiness requires separate review.')};
   i=transition(i,stage);
   if(k===6)i.command626.ended=at(k);
   for(const e of i.timeline.slice(first)){e.at=at(k);e.who=commander;if(e.status)e.note=status(stage)+' · '+notes[k]}
   return i;
 });
 const m=A.modal('<section class="showcase6330"><header><strong>DEMO-633 · TK-02</strong><button class="btn sm" id="close626">'+esc(t('close'))+'</button></header>'+
   '<small>'+L('محاكاة فقط · لا إرسال فعلي ولا تعديل لسجلات المحطة','Simulation only · No dispatch or station record changes')+'</small>'+
   '<div class="steps6330">'+stages.map((s,k)=>'<button data-step6330="'+k+'">'+esc(status(s))+'</button>').join('')+'</div>'+
   '<div class="stage6330"></div><footer><button class="btn" id="prev626">'+L('السابق','Previous')+'</button><button class="btn" id="auto6330"></button><button class="btn pri" id="next626"></button></footer></section>','wide');
 const root=m.querySelector('.showcase6330'),auto=root.querySelector('#auto6330'),next=root.querySelector('#next626'),prev=root.querySelector('#prev626');
 let pos=0,timer;
 function stop(){clearInterval(timer);timer=null;auto.textContent=L('تشغيل تلقائي','Auto play');auto.setAttribute('aria-pressed','false')}
 function draw(k){
   pos=k;
   if(pos===6)stop();
   const item=frames[k],c=team(item),inside=c.ba.filter(b=>!b.actualExit).length;
   root.querySelectorAll('[data-step6330]').forEach((b,j)=>{b.setAttribute('aria-current',j===k?'step':'false');b.classList.toggle('past',j<k)});
   prev.disabled=k===0;auto.hidden=k===6;
   next.textContent=k===6?L('إعادة العرض','Restart'):k===5?L('تقرير الاستجابة','Response report'):L('التالي','Next');
   const stage=root.querySelector('.stage6330');
   stage.innerHTML='<div class="brief6330"><div class="site6330"><img src="'+esc(A.plan616)+'" alt="'+L('خريطة المنشأة التجريبية','Demo facility map')+'"><b>TK-02</b><span>FS-01</span></div>'+
     '<div><small><bdi>T+'+String(minutes[k]).padStart(2,'0')+'</bdi> '+L('دقيقة','min')+' · <bdi>'+esc(time(at(k)))+'</bdi></small><h2 aria-live="polite">'+(k===6?L('تقرير الاستجابة','Response report'):esc(status(item.status)))+'</h2><p>'+notes[k]+'</p>'+
     '<p>'+esc(item.icsOrg?.ic||L('بانتظار تأكيد البلاغ','Awaiting confirmation'))+'</p>'+
     (k===6?'<p>'+item.actions+'</p><button class="btn pri" data-ic626="print">'+L('طباعة التقرير / PDF','Print report / PDF')+'</button>':'')+'</div></div>'+
     '<div class="teams6330">'+c.units.map(u=>'<div><bdi>'+u.code+'</bdi> · '+esc(u.name)+'<small>'+esc(crewText(u))+'</small></div>').join('')+
     (c.ba.length?'<div>BA-01 · '+L('بالداخل','Inside')+' '+inside+'<small>'+c.ba.map(b=>esc(b.wearer+' · '+b.setId)).join(' / ')+'</small></div>':'')+'</div>'+
     (k===6?'<p>'+item.closure+'</p>':'')+
     '<details '+(k===6?'open':'')+'><summary>'+L('سجل الاستجابة','Response timeline')+'</summary><ol class="tline">'+item.timeline.map(e=>'<li><bdi>'+esc(time(e.at))+'</bdi> · '+esc(e.note)+'</li>').join('')+'</ol></details>';
   if(k===6)stage.querySelector('[data-ic626=print]').onclick=()=>A.printHtml(report(item),item.no);
 }
 root.querySelectorAll('[data-step6330]').forEach((b,j)=>b.onclick=()=>{stop();draw(j)});
 prev.onclick=()=>{stop();draw(Math.max(0,pos-1))};
 next.onclick=()=>{stop();draw((pos+1)%7)};
 root.querySelector('#close626').onclick=()=>{stop();A.closeModal()};
 auto.onclick=()=>{
   if(timer)return stop();
   auto.textContent=L('إيقاف مؤقت','Pause');auto.setAttribute('aria-pressed','true');
   timer=setInterval(()=>{if(!root.isConnected||m.hidden)return stop();draw(pos+1)},10000);
 };
 stop();draw(0);
}
A.ic626={alarm633,overview633,preview,present,intake,board,wire,transition,report,verify,change,busy,baExit,team};
})();
