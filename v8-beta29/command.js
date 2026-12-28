'use strict';
// Exercise log. No data entry is treated as telemetry.
const calls=[],history06=[];
const units=['FE-02 / B','FE-03 / C'];
const labels06={
 tactical:['علامة قيادة','Command mark'],resource:['موارد التمرين','Exercise resources'],extension:['امتداد افتراضي','Simulated spread'],meter:['قراءة تدريبية','Exercise reading'],
 fieldMode:['اختيار سيناريو التمرين','Scenario selected'],fieldDuty:['تكليف وحدة','Unit task assigned'],
 supplyLost:['انقطاع الإمداد التدريبي','Simulated supply loss'],supplyBack:['عودة الإمداد التدريبي','Simulated supply restored'],
 reflash:['عودة الاشتعال في التمرين','Simulated reignition'],
 ritSend:['تفعيل فريق الإنقاذ السريع','RIT activated'],ritReturn:['تسجيل عودة فريق الإنقاذ','RIT return recorded'],
 parYes:['تأكيد حصر فرد','PAR confirmed'],parUndo:['سحب تأكيد الحصر','PAR unconfirmed'],parNew:['جولة حصر جديدة','New PAR round'],
 mayRaise:['استغاثة تدريبية','Drill MAYDAY'],mayAck:['استلام الاستغاثة','MAYDAY acknowledged'],mayResolve:['انتهاء حالة الاستغاثة','MAYDAY resolved'],
 fieldEnd:['تقرير نهاية التمرين','Exercise end report'],fieldWeather:['الريح في التمرين','Exercise wind'],
 publishHaz:['مشاركة تمرين تسرب','Leak exercise shared'],endHaz:['إنهاء تمرين التسرب','Leak exercise ended'],
 jetOn:['بدء الرش التدريبي','Training spray started'],jetOff:['وقف الرش التدريبي','Training spray stopped'],
 contain:['تأكيد السيطرة في التمرين','Containment confirmed in drill'],extinguish:['تأكيد الإخماد في التمرين','Extinguishment confirmed in drill'],
 edit:['تحديث سجل التدريب','Training record updated'],
 service:['إحالة للصيانة','Maintenance started'],restored:['انتهاء الصيانة','Maintenance completed'],
 sample:['تحميل مناوبة افتراضية','Sample shift loaded'],scene:['تغيير الخزان','Tank changed'],prepare:['تجهيز التسليم','Handover prepared'],receive:['استلام المناوبة','Handover received'],
 present:['حضور','Present'],absent:['غياب','Absent'],roster:['توزيع الطاقم','Crew assignment'],inspect:['الفحص والصيانة','Inspection and maintenance'],
 open:['بلاغ جديد','New incident'],sent:['تم الإرسال','Dispatched'],onsite:['تم الوصول','Arrived'],
 back:['العودة للمحطة','Returned to station'],closed:['أُغلق البلاغ','Incident closed'],
 cancelled:['أُلغي البلاغ','Incident cancelled'],hold:['توقف التحرك','Movement paused'],
 resumed:['استئناف التحرك','Movement resumed'],change:['تغيير الريح','Wind changed'],
 block:['إغلاق الطريق','Road blocked'],clear:['فتح الطريق','Road open'],
 hose:['مدّ الخرطوم','Hose deployed'],retract:['سحب الخرطوم','Hose retracted'],
 entry:['دخول','BA entry'],reading:['تحديث الضغط','Pressure updated'],exit:['خروج','BA exit'],
 reset:['إعادة ضبط المحاكاة','Simulation reset'],
 abort:['إلغاء الرحلة','Trip cancelled']
};
const label06=k=>t(...labels06[k]);
function log06(key,detail,actor=role){
 const event={key,detail,actor:actor===null?'SIM':roles()[actor][0],at:Date.now()};
 if(key==='sent'||key==='resumed'){
   const site=Number(/TK-0([1-8])/.exec(detail)?.[1]),r=route(site);
   if(field&&detail.startsWith('FE-01 / A')&&field.route){
     event.track={site:field.site+1,path:field.route.path.map(p=>Drill.xy(p).map(Math.round).join(','))};
   }else if(r)event.track={site,path:r.path.slice()};
 }
 if(key==='entry'){
   const row=rows[Number(/^BA-0([1-6])/.exec(detail)?.[1])-1];
   if(row)event.due=row.due;
 }
 if(key==='publishHaz'&&hazard.scenario)event.haz={...hazard.scenario};
 if(field?.ops&&typeof linkedSession==='undefined'){
   event.frame={site:field.site,phase:attack.phase,wind,marks:ops.marks.slice(),points:field.units.map((u,i)=>[fleet[u].id,fieldPoint(performance.now(),i)]),crew:arrived?recordCrew():[],supply:resourceSummary()};
 }
 history06.push(event);
}
const active06=c=>!['closed','cancelled'].includes(c.state);
const free06=u=>(typeof reserved!=="function"||!reserved(u+1))&&!attached(u+1)&&!calls.some(c=>c.unit===u);
const info06=c=>'#'+c.id+' · TK-0'+c.site+(c.unit===null?'':' · '+units[c.unit]);
function record06(c,state,actor){
 c.state=state;
 log06(state,info06(c),actor);
}
function commandAction(a){
 if(role!==0||tab!==8)return false;
 const open=/^call([1-8])$/.exec(a);
 if(open){
   const site=+open[1];
   if(calls.some(c=>active06(c)&&c.site===site))return false;
   const c={site,id:calls.length+1,unit:null};
   calls.push(c);record06(c,'open');return true;
 }
 const action=/^(send0|send1|onsite|back|closed|cancelled|resumed)-(\d+)$/.exec(a);
 if(!action)return false;
 const [,key,id]=action,c=calls[Number(id)-1];
 if(!c||!active06(c))return false;
 if(key.startsWith('send')){
   const u=Number(key.at(-1));
   if(!route(c.site)||blocked||c.state!=='open'||!free06(u)||missing(u+1).length)return false;
   c.unit=u;record06(c,'sent');
 }else if(key==='onsite'&&c.state==='sent'&&!blocked&&route(c.site)){c.destination=route(c.site);record06(c,'onsite');}
 else if(key==='resumed'&&c.state==='hold'&&!blocked&&route(c.site)&&!missing(c.unit+1).length){
   c.state='sent';log06('resumed',info06(c)+' · '+wind);
 }else if(key==='back'&&['onsite','sent','hold'].includes(c.state)){
   record06(c,'back');c.unit=null;
 }else if(key==='closed'&&c.state==='back')record06(c,'closed');
 else if(key==='cancelled'&&c.state==='open')record06(c,'cancelled');
 else return false;
 return true;
}
function updateRoutes06(){
 for(const c of calls)if(c.state==='sent')record06(c,'hold',null);
}
function incidentSteps(c){
 const times={};
 for(const e of history06)if(e.detail.startsWith('#'+c.id+' · ')&&!times[e.key])times[e.key]=e.at;
 return '<div class="steps">'+[['open','fire'],['sent','truck'],['onsite','pin'],['back','home']].map(([k,g])=>
 '<div class="'+(times[k]?'done':'')+'">'+icon(g)+label06(k)+'<bdi dir="ltr">'+(times[k]?time(times[k]):'—')+'</bdi></div>').join('')+'</div>';
}
function incidentCard(c){
 const r=blocked?null:route(c.site);
 let controls='';
 if(role===0){
   if(c.state==='open')controls=units.map((u,i)=>btn('send'+i+'-'+c.id,t('إرسال ','Send ')+u,true,!free06(i)||!r||missing(i+1).length>0)).join('')+btn('cancelled-'+c.id,t('إلغاء البلاغ','Cancel incident'));
   if(c.state==='sent')controls=btn('onsite-'+c.id,t('تأكيد الوصول','Confirm arrival'),true,!r);
   if(c.state==='hold')controls=btn('resumed-'+c.id,t('اعتماد المسار الجديد','Accept new route'),true,!r||missing(c.unit+1).length>0);
   if(c.unit!==null)controls+=btn('back-'+c.id,t('تأكيد العودة','Confirm return'));
   if(c.state==='back')controls=btn('closed-'+c.id,t('إغلاق البلاغ','Close incident'),true);
 }
 return '<article><div class="heading"><strong dir="ltr">'+info06(c)+'</strong><b>'+label06(c.state)+'</b></div>'+
 incidentSteps(c)+(['sent','open','hold'].includes(c.state)?'<p>'+(r?t('المسار المقترح بالبكسل · ','Proposed route in pixels · ')+r.length+' · STG ('+r.p+')':t('لا يوجد مسار','No route'))+'</p>':'')+
 (controls?'<div class="line">'+controls+'</div>':'')+'</article>';
}
function supportLines(list){
 const lines=list.map(c=>{
   if(c.unit===null)return '';
   const r=c.state==='onsite'?c.destination:route(c.site);
   if(c.state==='hold'||!r?.image)return '';
   const overlap=c.unit===1&&list.some(o=>o.unit===0&&o.state!=='hold'&&(o.state==='onsite'?o.destination:route(o.site))?.p===r.p);
   const color=c.unit?'#ffd15e':'#54e6d7';
   return '<g stroke="'+color+'" stroke-width="6">'+(c.state==='sent'?'<polyline fill="none" stroke-dasharray="13 7" points="'+r.path.join(' ')+'"/>':'')+'<circle cx="'+r.p.split(',')[0]+'" cy="'+r.p.split(',')[1]+'" r="10"/><text x="'+(+r.p.split(',')[0]+(overlap?32:0))+'" y="'+(+r.p.split(',')[1]-23)+'">'+(c.unit?'C':'B')+'</text></g>';
 }).join('');
 return lines;
}
function overview06(list){
 return '<svg viewBox="0 0 768 690" direction="ltr" role="img" aria-label="'+t('وجهات فرق الدعم','Support destinations')+'"><image href="facility-lite.webp" width="1536" height="864" preserveAspectRatio="none"/>'+Drill.tanks.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="34" fill="'+(list.some(c=>c.site===i+1)?'#8e3532':'#253950bc')+'"/><text x="'+x+'" y="'+(y+6)+'">TK-0'+(i+1)+'</text>').join('')+roadOverlay()+supportLines(list)+'</svg>';
}
function commandCenter(){
 const list=calls.filter(active06);
 return `<section class="ops"><h2>${icon("dispatch")}${t('مركز القيادة','Command center')} · ${list.length}</h2>
 <p>${t('الريح من ','Wind from ')}${wind==='U'?t('مجهولة','Unknown'):wind} · ${blocked?label06('block')+' · FS':label06('clear')+' · FS'} ${closures.length?label06('block')+' · '+closures.join(' / '):''}</p>
 ${list.map(incidentCard).join('')}
 <div class="opsOverview">${overview06(list)}<div><h3>${t('تخصيص الوحدات','Unit assignments')}</h3>
 <div class="item">FE-01 / A · ${incidentSite().id}<b>${status()}${arrived?" · "+phaseName():""}</b></div>
 ${units.map((u,i)=>'<div class="item">'+u+'<b>'+(attached(i+1)?incidentSite().id+' · '+status():free06(i)?t('دون تكليف','Unassigned'):info06(list.find(c=>c.unit===i)))+'</b></div>').join('')}</div></div>
 <p>${t('الخطوط وجهات مقترحة لفرق الدعم. الوصول والعودة بتأكيد القائد.','Support routes show intended destinations. The commander confirms arrival and return.')}</p>
 ${fleet.map((f,u)=>'<div class="unitCheck"><strong>'+f.id+'</strong>'+stateLine(u)+'</div>').join('')}
 ${role===0?'<h3>'+t('فتح بلاغ حريق تدريبي','Open training fire incident')+'</h3><div class="line">'+[1,2,3,4,5,6,7,8].map(n=>btn('call'+n,'TK-0'+n,false,list.some(c=>c.site===n))).join('')+'</div>':''}
 </section>
 <section><h2>${t('سجل أحداث التمرين','Exercise timeline')}</h2>
 <p>${typeof linkedSession==='undefined'?t('وقت الجهاز · يُمسح عند إعادة التحميل','Device time · Cleared on reload'):t('سجل التدريب المشترك','Shared training log')}</p>
 <ol class="timeline">${history06.slice().reverse().map(e=>'<li><small dir="ltr">'+new Date(e.at).toLocaleDateString(ar?'ar-MA':'en-GB')+' · '+time(e.at)+' · '+e.actor+'</small><div>'+label06(e.key)+'</div><bdi dir="ltr">'+e.detail+'</bdi></li>').join('')||'<li>'+t('لا أحداث بعد','No events yet')+'</li>'}</ol></section>`;
}
