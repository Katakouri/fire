'use strict';
const service=Array(6).fill(false);
let scanMode='in', selectedBA=null;
const baID=i=>'BA-0'+(i+1);
const ffID=i=>'FF-0'+(i+1);
const insideBA=i=>!!(rows[i]&&!rows[i].out);
const unitBA=i=>insideBA(i)?rows[i].unit:people[i].unit;
const teamBA=i=>unitBA(i)===null?t('دون فريق','Unassigned'):'ABC'[unitBA(i)];
const baDetail=i=>baID(i)+' · '+ffID(i)+' · '+('ABC'[unitBA(i)]||'—');
// Only the fixed device identifier is encoded. Code 39 bars and spaces alternate.
function labelSVG(i){
 const symbols={'*':'bSbsBsBsb',B:'bsBsbSbsB',A:'BsbsbSbsB','-':'bSbsbsBsB',
  0:'bsbSBsBsb',1:'BsbSbsbsB',2:'bsBSbsbsB',3:'BsBSbsbsb',4:'bsbSBsbsB',5:'BsbSBsbsb',6:'bsBSBsbsb'};
 let x=15,bars='';
 for(const c of '*'+baID(i)+'*'){
   for(const e of symbols[c]){
     const w=e===e.toUpperCase()?3:1;
     if(e.toLowerCase()==='b')bars+='<rect x="'+x+'" y="4" width="'+w+'" height="32"/>';
     x+=w;
   }
   x++;
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" width="56mm" height="20mm" viewBox="0 0 141 50" direction="ltr"><rect width="141" height="50" fill="white"/><g fill="black">'+bars+'</g><text x="70.5" y="46" font-family="monospace" font-size="8" text-anchor="middle" fill="black">'+baID(i)+'</text></svg>';
}
function equipmentBA(){
 return '<section class="full"><h2>'+t('أجهزة التنفس','Breathing apparatus')+'</h2><p>'+t('ملصق تجريبي لكل جهاز. طابق الرقم قبل الاستخدام.','Training labels. Verify each device ID.')+'</p>'+
 btn('printBA',t('طباعة الملصقات','Print labels'))+'<div class="labelGrid">'+service.map((v,i)=>
 '<article><div class="code">'+labelSVG(i)+'</div><a download="'+baID(i)+'.svg" href="data:image/svg+xml;charset=utf-8,'+encodeURIComponent(labelSVG(i))+'">SVG ↓</a> '+
 (role===3?btn('service'+i,v?t('تأكيد انتهاء الصيانة','Confirm service complete'):t('إحالة للصيانة','Send for service'),v,insideBA(i)):'')+
 '<p>'+ (insideBA(i)?t('قيد الاستخدام','In use'):v?t('قيد الصيانة','In maintenance'):t('غير مستخدم','Idle'))+'</p></article>').join('')+'</div></section>'+
 '<section class="full"><h2>'+t('سجل الأجهزة','Device history')+'</h2><ol class="timeline">'+history06.filter(e=>['entry','exit','reading','service','restored'].includes(e.key)).reverse().map(e=>'<li>'+time(e.at)+' · '+label06(e.key)+' · <bdi dir="ltr">'+e.detail+'</bdi></li>').join('')+'</ol></section>';
}
function cylinder(r){
 const pct=Math.round(100*r.pressure/r.nominal);
 return '<div class="gauge"><svg viewBox="0 0 48 100" aria-hidden="true"><path stroke="#d1e1ec" stroke-width="3" d="M13 3h22M10 5v5"/><rect x="17" y="2" width="14" height="10" rx="2" fill="#91acc3"/><rect x="6" y="12" width="36" height="84" rx="14" fill="#0b192a" stroke="#91acc3" stroke-width="3"/><rect x="12" y="'+(86-pct*.64)+'" width="24" height="'+(pct*.64)+'" rx="4" fill="#43d8b4"/><path d="M12 22v62" stroke="#fff" opacity=".23" stroke-width="4"/><path d="M32 22h6m-6 16h6m-6 16h6m-6 16h6m-6 16h6" stroke="#f7fcff" stroke-width="1.5"/></svg><b dir="ltr">'+pct+'%</b></div>';
}
function baCard(r,i){
 const active=insideBA(i),d=drafts[i];
 return `<section id="person${i}" tabindex="-1" class="${selectedBA===i?'selectedBA':''}">
 <h2 dir="ltr">${icon("helmet")}${ffID(i)} · ${baID(i)} · ${teamBA(i)}</h2>
 ${r?`<div class="reading">${cylinder(r)}<div><strong dir="ltr">${r.pressure} bar</strong>
 <p>${t('آخر قياس يدوي','Last manual reading')} · ${time(r.measured)}</p>
 <p>${t('الضغط الاسمي','Rated pressure')} · ${r.nominal} bar</p></div></div>
 <p>${t('الدخول','Entry')} · ${time(r.entered)}</p><p>${t('موعد الخروج','Planned exit')} · ${time(r.due)}</p>
 ${active?'<h2 id="clock'+i+'"></h2>':'<p>'+t('تم الخروج','Exited')+' · '+time(r.out)+'</p>'}`:''}
 ${service[i]?'<p class="late">'+t('قيد الصيانة','In maintenance')+'</p>':unitBA(i)===null?'<p>'+t('عيّن الفرد في لوحة الطاقم أولاً','Assign this firefighter on the roster first')+'</p>':`
 <form data-person="${i}">
 ${active?'':'<label>'+t('الضغط الاسمي للأسطوانة','Rated cylinder pressure')+' (bar)<input name="nominal" type="number" min="1" value="'+(d.nominal??'')+'" required></label>'}
 <label>${t('ضغط يدوي','Manual pressure')} (bar)<input name="pressure" type="number" min="1" value="${d.pressure??''}" required></label>
 ${active?'':'<label>'+t('مدة التمرين بالدقائق','Exercise minutes')+'<input name="minutes" type="number" min="1" max="120" value="'+(d.minutes??'')+'" required></label>'}
 <button class="active">${active?t('تحديث القياس','Update reading'):t('تسجيل الدخول','Record entry')}</button></form>
 ${active?btn('exit'+i,t('تسجيل الخروج','Record exit')):''}`}
 </section>`;
}
function ba(){
 return '<section class="full baTop"><h2>'+icon("air")+t('مراقبة التنفس','BA control')+' · <bdi dir="ltr">'+rows.filter((_,i)=>insideBA(i)).length+' / 6</bdi></h2>'+
 '<p>'+t('النسبة من الضغط الاسمي المدخل. المؤقت لموعد الخروج التدريبي فقط، ولا يقدّر مدة الهواء.','Percentage of entered rated pressure. Timer tracks planned exit, never remaining air time.')+'</p>'+
 '<div class="line">'+btn('scanIn',t('مسح للدخول','Scan for entry'),scanMode==='in')+btn('scanOut',t('مسح للخروج','Scan for exit'),scanMode==='out')+'</div>'+
 '<form id="reader"><label>'+t('قارئ USB أو إدخال يدوي ثم تأكيد من البطاقة','USB scanner or manual ID, then confirm on the card')+'<input dir="ltr" name="code" placeholder="BA-01" required autocomplete="off"></label><button>'+t('فتح البطاقة','Find device')+'</button></form><p id="scanNotice" role="status"></p></section>'+
 rows.map(baCard).join('');
}
function focusScan(){
 const box=$('reader')?.elements?.code;
 if(box){box.value='';box.focus();}
}
function scanBA(form){
 const id=String(new FormData(form).get('code')).trim().toUpperCase();
 const i=rows.findIndex((_,i)=>baID(i)===id);
 selectedBA=null;
 if(i<0||service[i]||unitBA(i)===null||insideBA(i)!==(scanMode==='out')){
   render();$('scanNotice').textContent=t('تعذّر الاختيار. تحقق من الرقم والفريق والصيانة وحالة الدخول.','Selection rejected. Check ID, assignment, maintenance and entry state.');focusScan();return;
 }
 selectedBA=i;render();
 const card=$('person'+i);
 card?.scrollIntoView?.({block:'center'});
 card?.focus();
}
function saveBA(form){
 const i=Number(form.dataset.person),r=rows[i],data=new FormData(form),now=Date.now();
 if(service[i]||unitBA(i)===null)return;
 const pressure=Number(data.get('pressure')),active=insideBA(i);
 const nominal=active?r.nominal:Number(data.get('nominal')),minutes=Number(data.get('minutes'));
 if(!Number.isSafeInteger(nominal)||!Number.isSafeInteger(pressure)||pressure<1||pressure>nominal||
    (!active&&(!Number.isInteger(minutes)||minutes<1||minutes>120))){
   const warning=t('راجع الضغط الاسمي والقراءة ومدة التمرين.','Check rated pressure, reading and drill duration.');
   if(form.elements?.pressure){form.elements.pressure.setCustomValidity(warning);form.reportValidity();}
   return;
 }
 if(typeof linkedSession!=='undefined'){
   sendAction({a:'ba',i,pressure,nominal,minutes});return;
 }
 // A first manual entry must never restart a timed-out simulated stream.
 if(i<2&&arrived&&!active&&attack.streams[i]&&!available(i))stopLine(i);
 rows[i]=active?{...r,pressure,measured:now}:{...Drill.entry(pressure,minutes,now),unit:unitBA(i),nominal};
 log06(active?'reading':'entry',baDetail(i)+' · '+pressure+'/'+nominal+' bar · '+time(rows[i].due));
 drafts[i]={};selectedBA=null;if(typeof document!=='undefined')render();
}
function alertBA(){
 const due=rows.flatMap((r,i)=>insideBA(i)&&Drill.remaining(r,trainingNow())===0?[ffID(i)]:[]);
 const banner=$('overdue');
 const message=due.length?t('تجاوز موعد الخروج التدريبي · ','Training exit overdue · ')+due.join(' / '):'';
 if(banner&&banner.textContent!==message)banner.textContent=message;
}
