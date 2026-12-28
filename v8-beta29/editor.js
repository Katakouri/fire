'use strict';
const safeText=s=>String(s).replace(/[&<>"']/g,ch=>'&#'+ch.charCodeAt(0)+';');
const markTypes={water:['ماء','Water'],gate:['مدخل','Gate'],stage:['تجمع','Staging'],block:['عائق','Obstacle'],note:['ملاحظة','Note']};
const blankEdits=()=>({records:{},markers:[],serial:0});
let edits=blankEdits(),pendingEdits={},pin=null,picking=false;
const inRange=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
const validText=(v,max)=>typeof v==='string'&&v.trim().length&&v.length<=max&&!/[\x00-\x08\x0b-\x1f\u202a-\u202e\u2066-\u2069]/.test(v);
function canEdit(r,page,a){
 if(a==='saveReview')return r===7&&page===12;
 if(!(r===6&&page===7||r===7&&page===0||r===0&&page===0))return false;
 return a==='savePlan'||(r!==0&&['savePin','removePin'].includes(a));
}
function applyEdit(r,op){
 const {page,a,key,value,rev,id,x,y,kind}=op;
 if(!canEdit(r,page,a))return false;
 if(a==='saveReview'||a==='savePlan'){
   if(typeof key!=='string'||!(a==='saveReview'?['goal','finding','next'].includes(key):/^(PIP|PDA)-([0-9]|[12][0-9])$/.test(key))||!validText(value,1000))return false;
   const versions=edits.records[key]||[];
   if(rev!==(versions.at(-1)?.rev||0))return false;
   edits.records[key]=[...versions,{rev:rev+1,value:value.trim(),at:Date.now(),by:r}].slice(-10);
   log06('edit',key+' · v'+(rev+1));
 }else{
   if(rev!==edits.serial||!inRange(id,edits.serial))return false;
   const i=edits.markers.findIndex(m=>m.id===id);
   if(id&&i<0)return false;
   if(a==='removePin'){
     if(!id)return false;
     edits.markers.splice(i,1);
   }else{
     if(!validText(value,48)||typeof kind!=='string'||!Object.hasOwn(markTypes,kind)||!inRange(x,1535)||!inRange(y,863)||(!id&&edits.markers.length>=64))return false;
     edits.markers[i<0?edits.markers.length:i]={id:id||rev+1,x,y,kind,value:value.trim()};
   }
   edits.serial++;
   log06('edit',a+' · M'+(id||edits.serial));
 }
 return true;
}
function recordPanel(key,label,a){
 const versions=edits.records[key]||[],last=versions.at(-1),rev=last?.rev||0;
 const d=pendingEdits[key]||{value:last?.value||'',rev};
 const display=v=>'<p><small dir="ltr">v'+v.rev+' · '+roles()[v.by][0]+' · '+new Date(v.at).toISOString().slice(0,16)+' UTC</small></p><div class="memo" dir="auto">'+safeText(v.value)+'</div>';
 return `<div class="study"><h3>${label}</h3>${last?display(last):t('لا يوجد سجل بعد','No entry yet')}
 ${versions.length>1?'<details><summary>'+t('النسخ السابقة','Previous versions')+'</summary>'+versions.slice(0,-1).reverse().map(display).join('')+'</details>':''}
 ${canEdit(role,tab,a)?`<form data-edit="${a}" data-key="${key}" data-rev="${d.rev}">
 <label>${t('مسودة تدريبية','Training draft')} · ${label}<textarea dir="auto" required maxlength="1000" name="value">${safeText(d.value)}</textarea></label>
 ${d.rev!==rev?t('تغير السجل. انسخ مسودتك ثم أعد تحميل النسخة.','Record changed. Copy your draft before reloading.'):''}
 <button type="submit" ${d.rev!==rev?'disabled':''}>${t('حفظ نسخة','Save revision')}</button> ${btn('discard-'+key,t('تحميل المحفوظ','Reload saved'))}
 </form>`:''}</div>`;
}
// AAR reads the append-only training log. The cursor never dispatches an action.
let replayIndex=0,replayTimer=null,replaySpeed=1;
function pauseReplay(){
 if(replayTimer!==null)clearInterval(replayTimer);
 replayTimer=null;
}
function aarStats(events){
 const starts=new Map(),spans=[],entries=new Map();
 function pair(id,key,n,finish=true){
   const prev=starts.get(id);
   if(prev!==undefined)spans.push({key,id,from:prev,to:n,ms:events[n].at-events[prev].at});
   if(finish)starts.delete(id);
 }
 events.forEach(({key,detail},n)=>{
   const call=detail.match(/^#\d+/)?.[0],ba=detail.match(/^BA-\d+/)?.[0];
   if(ba){
     if(key==='entry')entries.set(ba,n);
     if(key==='exit'&&entries.has(ba)){
       const from=entries.get(ba);
       spans.push({key:'ba',id:ba,from,to:n,ms:events[n].at-events[from].at,due:events[from].due});
       entries.delete(ba);
     }
     return;
   }
   if(!call&&!detail.startsWith('FE-01 / A · TK-'))return;
   const id=call||'FE-01';
   if(key==='open')starts.set('open'+id,n);
   if(key==='sent'){
     if(call&&starts.has('open'+id)){
       const from=starts.get('open'+id);spans.push({key:'response',id,from,to:n,ms:events[n].at-events[from].at});
       starts.delete('open'+id);
     }
     starts.set(id,n);
   }
   if(key==='onsite'){pair(id,'trip',n);if(!call)starts.set('attack',n);}
   if(key==='contain')pair('attack','contain',n,false);
   if(key==='extinguish')pair('attack','extinguish',n);
   if(['abort','reset','back','cancelled','closed'].includes(key)){
     starts.delete(id);starts.delete('open'+id);if(!call)starts.delete('attack');
   }
 });
 return {spans,entries};
}
function spanText(ms){
 if(!Number.isFinite(ms)||ms<0)return t('راجع التوقيت','Check timestamps');
 const s=Math.floor(ms/1000);
 return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
}
function aarTime(e){return new Date(e.at).toISOString().slice(0,19).replace('T',' ')+' UTC'}
function spanLabel(row){
 const titles={response:['البلاغ إلى الإرسال','Call to dispatch'],trip:['الإرسال إلى الوصول','Dispatch to arrival'],contain:['الوصول إلى السيطرة','Arrival to containment'],extinguish:['الوصول إلى الإخماد','Arrival to extinguishment'],ba:['الدخول إلى الخروج','Entry to exit']};
 const suffix=row.key!=='ba'?'':!row.due?t(' · دون موعد موثق',' · No recorded deadline'):history06[row.to].at>row.due?t(' · بعد الموعد',' · Past deadline'):t(' · ضمن الموعد',' · By deadline');
 return (row.id==='attack'?'FE-01':row.id)+' · '+t(...titles[row.key])+suffix;
}
let review3D=false,reviewError=false;
function reviewFallback(){
 review3D=false;reviewError=true;refreshReplay();
}
function mountReview(){
 if(!review3D||!$('routeProgress'))return;
 const e=history06[replayIndex];
 const record={...e.track,unit:/\bFE-0[1-3]\b/.exec(e.detail)?.[0],
   autoplay:replayTimer!==null&&!reduced()?1450/replaySpeed:0,
   manual(){
     pauseReplay();
     document.querySelector('[data-action=aarPlay]').textContent=t('تشغيل','Play');
   }};
 try{twinDispose=facilityTwin.mount(record);}
 catch(error){console.warn('Route view unavailable',error);reviewFallback();}
}
function replayPicture(e){
 if(e.haz&&validHaz(e.haz))return '<div class="hazFrame">'+hazGraphic(e.haz,false)+'<b>'+t('رسم تمرين محفوظ','Recorded drill diagram')+'</b></div>';
 if(!e.track)return '';
 const {path,site}=e.track;
 if(!Array.isArray(path)||path.length<2||!path.every(p=>typeof p==='string'&&/^\d{1,4},\d{1,4}$/.test(p))||!Number.isInteger(site)||!Drill.tanks[site-1])return '';
 const controls='<div class="line">'+btn('aarFlat',t('المسار الثنائي · 2D','Route · 2D'),!review3D)+btn('aarTwin',t('المسار الثلاثي · 3D','Route · 3D'),review3D,twinLoading)+'</div>';
 if(review3D&&typeof facilityTwin!=='undefined')return controls+facilityTwin.review();
 const note=reviewError?'<p role="status">'+t('تعذر تحميل المشهد. يمكنك متابعة المسار الثنائي.','Scene unavailable. Continue in 2D.')+'</p>':'';
 const [x,y]=Drill.tanks[site-1], [sx,sy]=Drill.xy(path.at(-1));
 const motion=replayTimer!==null&&!reduced()?'<animateMotion path="M'+path.join(' L')+'" dur="'+(1.45/replaySpeed)+'s" fill="freeze"/>':'';
 return controls+note+`<svg class="replayMap" role="img" aria-label="${t('مسار محفوظ','Recorded route')}" viewBox="0 0 768 690"><image href="facility-lite.webp" width="1536" height="864" opacity=".73"/>
 <circle cx="${x}" cy="${y}" r="42" fill="#ed482688" stroke="#ffab48" stroke-width="5"/>
 <polyline points="${path.join(' ')}" fill="none" stroke="#43ffe5" stroke-width="9"/>
 <text x="${x}" y="${y+8}">TK-0${site}</text>
 <circle cx="${motion?0:sx}" cy="${motion?0:sy}" r="13" fill="#ffac33" stroke="#091624" stroke-width="4">${motion}</circle></svg>
 <p>${t('مسار الإرسال المسجّل · حركة توضيحية','Recorded dispatch route · Illustrative motion')} · ${Math.round(Drill.length(path))} px</p>`;
}
function replayFrame(){
 const e=history06[replayIndex];
 if(!e)return '';
 return '<div class="heading"><bdi>#'+(replayIndex+1)+' / '+history06.length+'</bdi><bdi dir="ltr">'+aarTime(e)+'</bdi></div><h3>'+label06(e.key)+'</h3><bdi dir="ltr">'+safeText(e.detail)+'</bdi><p>'+safeText(e.actor)+' · '+t('من أول حدث','Since first event')+' '+spanText(e.at-history06[0].at)+'</p>'+replayPicture(e);
}
function refreshReplay(){
 if(tab!==12||!$('replayFrame')){pauseReplay();return;}
 disposeTwin();
 $('replayFrame').innerHTML=replayFrame();
 mountReview();
 $('replayRange').value=replayIndex;
 for(const [key,off] of [['Prev',!replayIndex],['Next',replayIndex>=history06.length-1]]){
   document.querySelector('[data-action=aar'+key+']').disabled=off;
 }
 document.querySelector('[data-action=aarPlay]').textContent=replayTimer===null?t('تشغيل','Play'):t('إيقاف مؤقت','Pause');
}
function aarAction(a){
 if(tab!==12||!a.startsWith('aar'))return false;
 const playing=replayTimer!==null;
 pauseReplay();
 if(a==='aarTwin'||a==='aarFlat'){
   review3D=a==='aarTwin';reviewError=false;
   if(review3D)loadTwin();
   refreshReplay();return true;
 }
 if(a==='aarPrint'){if(history06.length)refreshReplay();window.print();return true;}
 if(!history06.length)return true;
 if(a==='aarPlay'&&!playing&&history06.length>1){
   if(replayIndex===history06.length-1)replayIndex=0;
   replayTimer=setInterval(()=>{
     if(tab!==12||role===null){pauseReplay();return;}
     if(replayIndex>=history06.length-1)pauseReplay();else replayIndex++;
     refreshReplay();
   },1600/replaySpeed);
 }else if(a==='aarNext')replayIndex=Math.min(history06.length-1,replayIndex+1);
 else if(a==='aarPrev')replayIndex=Math.max(0,replayIndex-1);
 else if(/^aarGo\d+$/.test(a)){
   replayIndex=Math.min(history06.length-1,Number(a.slice(5)));
   $('replayFrame').scrollIntoView({block:'center'});
 }
 refreshReplay();return true;
}
function reportRows(){
 return '<ol class="aarLog">'+history06.map((e,i)=>'<li><bdi>#'+(i+1)+' · '+aarTime(e)+'</bdi> · '+label06(e.key)+' · <bdi>'+safeText(e.actor)+'</bdi> · <bdi>'+safeText(e.detail)+'</bdi></li>').join('')+'</ol>';
}
function debriefPanel(){
 const n=history06.length,{spans,entries}=aarStats(history06);
 replayIndex=Math.min(replayIndex,Math.max(0,n-1));
 const metrics=spans.map(row=>'<li><span>'+spanLabel(row)+'</span> <strong dir="ltr">'+spanText(row.ms)+'</strong> <bdi>#'+(row.from+1)+' → #'+(row.to+1)+'</bdi>'+btn('aarGo'+row.to,t('عرض','Review'))+'</li>').join('');
 return `<section class="full aarHead"><div class="heading"><h2>AAR · ${t('تقرير ما بعد التمرين','After-action report')}</h2>${btn('aarPrint',t('طباعة أو حفظ PDF','Print or save PDF'),true)}</div>
 <p>${t('جلسة تدريب · كامل السجل · الوقت العالمي','Training session · Entire log · UTC')} · ${n} ${t('حدث','events')}</p>
 <p>${t('بلاغات الدعم','Support incidents')} · ${calls.length} / ${t('المغلقة','Closed')} · ${calls.filter(c=>c.state==='closed').length}</p>
 <p>${t('دخول تنفس دون خروج مسجل','BA entries without recorded exit')} · ${entries.size} <bdi>${[...entries.keys()].join(' · ')}</bdi></p>
 <p class="screenNote">${t('الطباعة تشمل الملاحظات المحفوظة والسجل الكامل.','Printing includes saved notes and the complete log.')}</p></section>
 ${n?`<section class="replay"><h2>${t('إعادة الأحداث','Event replay')}</h2>
 <p>${t('خطوة لكل حدث، دون تغيير التمرين. تظهر الخريطة للأحداث ذات الرسم المحفوظ فقط.','One step per event. Playback leaves the exercise unchanged. Only recorded graphics appear.')}</p>
 <div id="replayFrame">${replayFrame()}</div>
 <input type="range" id="replayRange" min="0" max="${n-1}" value="${replayIndex}" aria-label="${t('رقم الحدث','Event number')}" dir="ltr">
 <div class="line">${btn('aarPrev',t('السابق','Previous'),false,!replayIndex)}${btn('aarPlay',replayTimer===null?t('تشغيل','Play'):t('إيقاف مؤقت','Pause'),true,n<2)}${btn('aarNext',t('التالي','Next'),false,replayIndex===n-1)}</div>
 <label>${t('سرعة العرض','Playback speed')}<select id="replaySpeed">${[1,2,4].map(v=>'<option '+(v===replaySpeed?'selected':'')+' value="'+v+'">'+v+'×</option>').join('')}</select></label></section>`:''}
 <section class="aarMetrics ${n?'':'full'}"><h2>${t('مؤشرات الأداء','Performance indicators')}</h2>
 <p>${t('دقائق وثوانٍ بين حدثين مسجلين، تشمل فترات التوقف. لا درجة نجاح تلقائية.','Minutes and seconds between recorded events, including pauses. No automatic score.')}</p>
 <ul>${metrics||'<li>'+t('لا توجد أزواج أحداث مكتملة','No complete event pairs')+'</li>'}</ul></section>
 <section class="full aarNotes"><h2>${t('مراجعة المدرب','Instructor review')}</h2>
 ${[t('هدف التمرين','Drill objective'),t('الملاحظة والدليل من السجل','Observation and log evidence'),t('الإجراء والمسؤول وموعد المراجعة','Action, owner and review date')].map((title,i)=>recordPanel(['goal','finding','next'][i],title,'saveReview')).join('')}</section>
 <section class="full aarPrintLog"><h2>${t('سجل الأحداث','Event log')}</h2><div id="printEvents"></div></section>`;
}
function overlayPins(){
 return edits.markers.map(m=>`<g pointer-events="none" transform="translate(${m.x} ${m.y})"><path fill="#88f9db" stroke="#001124" stroke-width="3" d="M0 0l-12 -20h24Z"/><text y="-24">M${m.id}</text></g>`).join('');
}
function pinPanel(){
 const write=canEdit(role,tab,'savePin'),m=pin||{id:0,x:Math.round(sites[siteIndex].x),y:Math.round(sites[siteIndex].y),value:'',kind:'note',rev:edits.serial};
 if(!write&&!edits.markers.length)return '';
 const stale=m.rev!==edits.serial;
 return `<section class="full study" id="pins"><h2>${t('علامات التمرين','Training markers')} · ${edits.markers.length}/64</h2>
 <p>${t('للتوضيح فقط. لا تغيّر المسارات أو تثبت توفر المياه.','Annotations only. These do not change routes or verify water availability.')}</p>
 ${edits.markers.map(v=>'<div class="line"><bdi>M'+v.id+' · '+t(...markTypes[v.kind])+' · '+safeText(v.value)+' ('+v.x+', '+v.y+')</bdi>'+(write?btn('pin-'+v.id,t('تعديل','Edit')+' M'+v.id,m.id===v.id):'')+'</div>').join('')}
 ${write?`<form data-edit="savePin" data-rev="${m.rev}" data-id="${m.id}">
 <h3>${m.id?'M'+m.id:t('علامة جديدة','New marker')}</h3><div class="line">
 <label>${t('النوع','Type')}<select name="kind">${Object.entries(markTypes).map(([k,p])=>'<option value="'+k+'" '+(m.kind===k?'selected':'')+'>'+t(...p)+'</option>').join('')}</select></label>
 <label>${t('الوصف','Label')}<input name="value" required maxlength="48" value="${safeText(m.value)}"></label>
 ${['x','y'].map(k=>'<label>'+k.toUpperCase()+'<input type="number" name="'+k+'" required min="0" max="'+(k==='x'?1535:863)+'" value="'+safeText(m[k])+'"></label>').join('')}
 ${btn('pickPin',picking?t('ألغِ الاختيار','Cancel picking'):t('اختر من الصورة','Pick on map'),picking)}
 <button type="submit" ${stale?'disabled':''}>${t('حفظ العلامة','Save marker')}</button>${btn('pin-0',t('بدء من جديد','Reset'))}
 ${m.id?btn('removePin',t('حذف العلامة','Delete marker'),false,stale):''}</div>
 ${stale?t('تغيرت العلامات. افتح العلامة من جديد.','Markers changed. Reopen the marker.') : ''}</form>`:''}</section>`;
}
function pinFields(form){
 const {kind,value,x,y}=form.elements;
 return {id:+form.dataset.id,rev:+form.dataset.rev,kind:kind.value,value:value.value,x:x.value,y:y.value};
}
function acceptEdit(op){
 if(op.key)delete pendingEdits[op.key];else{pin=null;picking=false;}
}
function submitEdit(op){
 if(!canEdit(role,tab,op.a))return;
 if(typeof linkedSession!=='undefined'){sendAction(op);return;}
 if(!applyEdit(role,{...op,page:tab})){alert(t('راجع النص والإحداثيات والإصدار','Check text, coordinates and revision'));return;}
 acceptEdit(op);render();
}
function editClick(e,a){
 if(picking&&isMap()&&pin&&e.target.closest?.('#atlas .canvas05')){
   const b=document.querySelector('#atlas svg').getBoundingClientRect();
   pin.x=Math.min(1535,Math.max(0,Math.floor(1536*(e.clientX-b.left)/b.width)));
   pin.y=Math.min(863,Math.max(0,Math.floor(864*(e.clientY-b.top)/b.height)));
   picking=false;render();$('pins').scrollIntoView();return true;
 }
 if(!a)return false;
 if(a==='switch'){pendingEdits={};pin=null;lookup=category='';bookLimit=18;}
 if(a!=='pickPin')picking=false;
 if(a.startsWith('discard-')){delete pendingEdits[a.slice(8)];render();return true;}
 if(!canEdit(role,tab,'savePin'))return false;
 if(a==='pickPin'){
   wantTwin=false;pin=pinFields(e.target.closest('form'));picking=!picking;render();
   if(picking)$('atlas').scrollIntoView({block:'center'});
 }else if(a.startsWith('pin-')){
   const m=edits.markers.find(v=>v.id===Number(a.slice(4)));
   pin=m?{...m,rev:edits.serial}:null;render();
 }else if(a==='removePin'){
   if(pin&&confirm(t('حذف العلامة؟','Delete marker?')))submitEdit({...pin,a});
 }else return false;
 return true;
}
