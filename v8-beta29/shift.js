'use strict';
// Exercise staffing is illustrative. It is not a staffing or safety standard.
const fleet=Array.from({length:3},(_,i)=>({
 id:'FE-0'+(i+1),equipment:new Set(),vehicle:new Set(),faults:new Set(),repair:new Set()
}));
const people=Array.from({length:9},(_,i)=>({
 id:i<6?'FF-0'+(i+1):'DRV-0'+(i-5),driver:i>=6,attendance:null,unit:null,kit:new Set()
}));
let exampleShift=false;
function loadExample(){
 if(role!==0||history06.some(e=>e.key!=='tactical')||exampleShift)return false;
 exampleShift=true;
 people.forEach((p,i)=>{
   p.attendance=true;
   p.unit=p.driver?i-6:Math.floor(i/2);
   if(!p.driver)p.kit=new Set([0,1,2,3]);
 });
 for(const f of fleet){
   f.vehicle=new Set([0,1,2,3]);f.equipment=new Set([0,1,2,3]);
 }
 log06('sample','A / B / C',null);
 return true;
}
function sampleButton(){
 return typeof linkedSession==='undefined'&&role===0&&history06.every(e=>e.key==='tactical')?btn('exampleShift',t('تحميل مثال بحضور وفحوص افتراضية','Load sample attendance and checks'),true):'';
}
let gearUnit=0,driverUnit=0,personIndex=0,transfer=null;
const busy=u=>(typeof reserved==="function"&&reserved(u))||attached(u)||rows.some(r=>r&&!r.out&&r.unit===u)||(u===0?!!(journey||arrived):!free06(u-1));
const roster=u=>people.filter(p=>p.unit===u&&p.attendance===true);
const kitItems=()=>[t('الخوذة','Helmet'),t('القفازات','Gloves'),t('الملابس الواقية','Protective clothing'),t('جهاز الاتصال','Radio')];
const vehicleItems=()=>[t('الإطارات','Tyres'),t('الإنارة','Lights'),t('الوقود','Fuel'),t('مستوى الماء','Water level')];
function missing(u){
 const f=fleet[u],members=roster(u),issues=[];
 if(!members.some(p=>p.driver))issues.push(t('السائق','Driver'));
 if(members.filter(p=>!p.driver).length<2)issues.push(t('طاقم غير مكتمل','Missing crew'));
 for(const p of members)if(!p.driver&&p.kit.size!==4)issues.push(p.id+' · '+t('التجهيز الشخصي','Personal gear'));
 for(const p of members)if(!p.driver&&service[people.indexOf(p)])issues.push(baID(people.indexOf(p))+' · '+t('صيانة','Maintenance'));
 if(f.vehicle.size!==4)issues.push(t('فحص الآلية','Vehicle inspection'));
 if(f.equipment.size+f.faults.size!==4)issues.push(t('فحص المعدات','Equipment inspection'));
 for(const k of f.faults)issues.push(gear()[k]+' · '+(f.repair.has(k)?t('بانتظار إعادة الفحص','Retest pending'):t('عطل','Defect')));
 return issues;
}
function stateLine(u){
 const reasons=missing(u);
 return '<p class="'+(reasons.length?'late':'complete')+'">'+(reasons.length?t('نواقص · ','Pending · ')+reasons.join(' / '):t('اكتملت متطلبات التمرين','Exercise checks complete'))+'</p>';
}
function assignable(i,u){
 const p=people[i];
 if(p.attendance!==true||busy(u)||(p.unit!==null&&busy(p.unit)))return false;
 if(p.unit===u)return true;
 if(!p.driver&&(i<2)!==(u===0))return false;
 return roster(u).filter(m=>m.driver===p.driver).length<(p.driver?1:2);
}
function staffing(a){
 if(role!==0||tab!==9)return false;
 const m=/^(present|absent|unit[012])-([0-8])$/.exec(a);
 if(!m)return false;
 const i=+m[2],p=people[i];
 if(p.unit!==null&&busy(p.unit))return false;
 if(m[1].startsWith('unit')){
   const u=+m[1].at(-1);
   if(!assignable(i,u))return false;
   p.unit=p.unit===u?null:u;
   log06('roster',p.id+' → '+(p.unit===null?'—':fleet[u].id));
 }else{
   p.attendance=m[1]==='present';
   if(!p.attendance){p.unit=null;p.kit.clear();}
   log06(m[1],p.id);
 }
 return true;
}
function attendanceView(){
 const editable=role===0;
 return '<section><h2>'+t('الحضور والتوزيع','Attendance and allocation')+'</h2>'+sampleButton()+'<p>'+t('لكل آلية في السيناريو سائق وإطفائيان. يرتبط FF-01 وFF-02 بلوحة تنفس FE-01. اضغط الآلية المحددة لإلغاء التكليف.','This drill uses one driver and two firefighters per unit. FF-01 and FF-02 use the FE-01 BA board. Select an assigned unit again to release it.')+'</p>'+
 people.map((p,i)=>{
 const lock=p.unit!==null&&busy(p.unit);
 return '<article><strong>'+p.id+'</strong> · '+attendanceText(p)+(editable?'<div class="line">'+btn('present-'+i,t('حاضر','Present'),p.attendance===true,lock)+btn('absent-'+i,t('غائب','Absent'),p.attendance===false,lock)+'</div>':'')+
 (editable&&p.attendance?'<div class="line">'+fleet.map((f,u)=>btn('unit'+u+'-'+i,f.id,p.unit===u,!assignable(i,u))).join('')+'</div>':'')+'</article>';
 }).join('')+'</section><section><h2>'+t('حالة الآليات','Fleet status')+'</h2>'+fleet.map(unitReport).join('')+'</section>';
}
function attendanceText(p){
 return p.attendance===null?t('لم يُسجّل','Not recorded'):p.attendance?t('حاضر','Present')+' · '+(p.unit===null?t('غير مكلّف','Unassigned'):fleet[p.unit].id):t('غائب','Absent');
}
function unitReport(f,u){
 const members=roster(u);
 return '<article><strong>'+f.id+'</strong> · '+(busy(u)?t('مرتبطة بمهمة','Committed'):t('دون مهمة','No assignment'))+
 '<p>'+members.map(p=>p.id+(p.driver?'':' ('+p.kit.size+'/4)')).join(' · ')+'</p><p>'+t('فحص الآلية','Vehicle checks')+' '+f.vehicle.size+'/4 · '+t('المعدات السليمة','Equipment passed')+' '+f.equipment.size+'/4</p>'+stateLine(u)+'</article>';
}
function inspection(){
 const f=fleet[gearUnit];
 return '<section class="full"><h2>'+t('فحص المعدات والصيانة','Equipment and maintenance')+'</h2>'+picker('eq',fleet,gearUnit)+
 '<p>'+t('تم فحص','Inspected')+' '+(f.equipment.size+f.faults.size)+' / 4 · '+t('أعطال','Defects')+' '+f.faults.size+'</p>'+gear().map((item,i)=>{
 const failed=f.faults.has(i),retest=f.repair.has(i);
 return '<div class="item"><strong>'+item+'</strong><div class="line">'+
 (failed&&!retest?btn('repair'+i,t('تسجيل الإصلاح','Record repair')):btn('good'+i,retest?t('نجحت إعادة الفحص','Pass retest'):t('سليم','Pass'),f.equipment.has(i)))+
 btn('fail'+i,t('عطل','Defect'),failed)+btn('clear'+i,t('إلغاء','Clear'),false,failed||!f.equipment.has(i))+'</div></div>';
 }).join('')+stateLine(gearUnit)+'</section>';
}
function equipmentAction(a){
 const m=/^(good|fail|clear|repair)([0-3])$/.exec(a);
 if(tab!==1||role!==3||!m)return false;
 const f=fleet[gearUnit],k=+m[2],action=m[1];
 if(action==='repair'){
   if(!f.faults.has(k)||f.repair.has(k))return false;
   f.repair.add(k);
 }else{
   if(f.faults.has(k)&&(action==='clear'||(action==='good'&&!f.repair.has(k))))return false;
   f.repair.delete(k);f.equipment.delete(k);f.faults.delete(k);
   if(action==='good')f.equipment.add(k);
   if(action==='fail')f.faults.add(k);
 }
 log06('inspect',f.id+' · EQ-0'+(k+1)+' · '+action.toUpperCase());
 return true;
}
function picker(prefix,list,index){
 return '<div class="line">'+list.map((v,i)=>btn(prefix+i,v.id,i===index)).join('')+'</div>';
}
function checklist(){
 const ff=tab===4, set=ff?people[personIndex].kit:fleet[driverUnit].vehicle;
 const items=ff?kitItems():vehicleItems();
 const u=ff?people[personIndex].unit:driverUnit;
 return '<section><h2>'+t('فحص تدريبي','Practice inspection')+'</h2>'+
 (ff?picker('person',people.slice(0,6),personIndex):picker('drive',fleet,driverUnit))+
 '<progress aria-label="'+t('التقدم','Progress')+'" max="4" value="'+set.size+'"></progress><p>'+set.size+' / 4</p>'+
 items.map((item,i)=>'<label><input type="checkbox" data-check="'+i+'" '+(set.has(i)?'checked':'')+'>'+item+'</label>').join('')+'</section>'+
 '<section><h2>'+icon(ff?'helmet':'truck')+t('حالة التكليف','Assignment status')+'</h2>'+(ff?'':engineDrawing())+(u===null?attendanceText(people[personIndex]):unitReport(fleet[u],u))+'</section>';
}

function transferAction(a){
 if(role!==0||tab!==3)return false;
 if(a==='prepare'){
   log06('prepare','IC');
   transfer={size:history06.length,created:Date.now(),accepted:null};
 }else if(a==='receive'&&transfer&&!transfer.accepted&&transfer.size===history06.length){
   log06('receive','IC');transfer.accepted=Date.now();transfer.size=history06.length;
 }else return false;
 return true;
}
function summary(){
 const pending=transfer&&transfer.size===history06.length;
 const counts=[true,false,null].map(v=>people.filter(p=>p.attendance===v).length);
 const active=calls.filter(active06);
 return `<section class="full"><h2>${t('تسليم المناوبة','Shift handover')} · ${t('تقرير الجاهزية اليومي','Daily readiness report')}</h2>
 <p>${new Date().toLocaleString(ar?'ar-MA':'en-GB')} · ${t('لقطة من جلسة تدريب، وليست اعتماداً للجاهزية','Exercise snapshot, not a readiness certification')}</p>
 ${exampleShift?'<p>'+t('يتضمن التقرير بيانات مثال جاهز','Includes prefilled sample data')+'</p>':''}
 <div class="line">${btn('printShift',t('طباعة أو حفظ PDF','Print or save PDF'))}
 ${role===0?(pending?(transfer.accepted?'':btn('receive',t('محاكاة استلام المناوبة','Simulate receipt'),true)):btn('prepare',t('تجهيز التسليم','Prepare handover'),true)):''}</div>
 <p>${!transfer?t('لم يجهز التسليم','No handover prepared'):!pending?t('تغيّرت البيانات. أعد تجهيز التسليم.','Data changed. Prepare handover again.'):t('تم التجهيز ','Prepared ')+time(transfer.created)+(transfer.accepted?t(' · تم الاستلام ',' · Received ')+time(transfer.accepted):t(' · بانتظار الاستلام',' · Awaiting receipt'))}</p>
 </section><section><h2>${t('الحضور','Attendance')}</h2>
 <p>${t('حاضر','Present')} ${counts[0]} · ${t('غائب','Absent')} ${counts[1]} · ${t('لم يُسجّل','Not recorded')} ${counts[2]}</p>
 ${people.map(p=>'<div class="item"><bdi>'+p.id+'</bdi>'+attendanceText(p)+'</div>').join('')}
 <h3>${t('داخل منطقة التمرين','Inside exercise area')} · ${rows.filter(r=>r&&!r.out).length}</h3>
 ${rows.map((r,i)=>r&&!r.out?'<p>FF-0'+(i+1)+' · '+t('موعد الخروج','Exit due')+' '+time(r.due)+'</p>':'').join('')}
 </section><section><h2>${t('الآليات والمهام المفتوحة','Fleet and open incidents')}</h2>
 ${fleet.map(unitReport).join('')}<p>FE-01 · TK-0${tank} · ${status()}</p>
 <h3>${t('بلاغات الدعم','Support calls')} · ${active.length}</h3>
 ${active.map(c=>'<p>'+info06(c)+' · '+label06(c.state)+'</p>').join('')}</section>`;
}
