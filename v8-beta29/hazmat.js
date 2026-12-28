'use strict';
// Training references carried over from the project catalogue. No distance tables.
const hazBook=[
 [null,null,'مادة مجهولة','Unknown substance','التقييم متوقف إلى حين التحقق من هوية المادة.','Assessment paused until identification.'],
 ['1017',124,'الكلور','Chlorine','غاز سام بالاستنشاق. ناقش نوع الوعاء مع المختص.','Discuss toxic gas hazards and container type with the specialist.'],
 ['1005',125,'الأمونيا اللامائية','Anhydrous ammonia','سمية وتآكل. ميّزها عن محاليل الأمونيا.','Inhalation and corrosive hazards. Distinguish aqueous solutions.'],
 ['1972',115,'الغاز الطبيعي المسال','Liquefied natural gas','اشتعال وبرودة شديدة. تحقق من حالة النقل المبردة.','Flammability and cryogenic hazards. Check refrigerated shipping form.'],
 ['1075',115,'غازات بترولية مسالة','Liquefied petroleum gases','غاز قابل للاشتعال. تحقق من اسم الشحنة وتركيبها.','Flammable gas. Verify shipping name and composition.'],
 ['1049',115,'الهيدروجين المضغوط','Compressed hydrogen','غاز قابل للاشتعال. تحقق من حالة الغاز المضغوط.','Flammable gas. Confirm compressed shipping form.'],
 ['1053',117,'كبريتيد الهيدروجين','Hydrogen sulfide','سام وقابل للاشتعال. لا تعتمد على الرائحة.','Toxic and flammable. Odor is unreliable.'],
 ['1203',128,'بنزين السيارات','Gasoline','أبخرة قابلة للاشتعال. تحقق من هوية الوقود.','Flammable vapors. Confirm fuel identity.'],
 ['1230',131,'الميثانول','Methanol','سام وقابل للاشتعال. ميّزه عن الميثان.','Toxic and flammable. Distinguish from methane.']
];
const hazBearings=['U','N','NE','E','SE','S','SW','W','NW'];
const hazardName=i=>t(hazBook[i][2],hazBook[i][3])+(i?' · UN '+hazBook[i][0]:'');
let hazard={rev:0,scenario:null},hazDraft=null,hazFull=false;
const hazWrite=()=>role===0||role===7;
function validHaz(s){
 return s&&typeof s==='object'&&!Array.isArray(s)&&Object.keys(s).length===6&&
   inRange(s.site,29)&&inRange(s.mat,8)&&hazBearings.includes(s.wind)&&
   inRange(s.size,2)&&inRange(s.period,2)&&inRange(s.sketch,3)&&
   (!s.sketch||(s.mat>0&&s.wind!=='U'&&s.size>0&&s.period>0));
}
function newHaz(site=siteIndex,mat=0){
 return {site,mat,wind:'U',size:0,period:0,sketch:0};
}
function applyHaz(op){
 if(!hazWrite()||tab!==14||op.base!==hazard.rev)return false;
 const s=op.scenario;
 if(op.a==='publishHaz'?!validHaz(s):op.a!=='endHaz'||s!==null||!hazard.scenario)return false;
 hazard={rev:hazard.rev+1,scenario:s};
 const details=s?['#'+(s.site+1),s.mat?'UN '+hazBook[s.mat][0]:'?',s.wind,['?','S','L'][s.size],['?','Day','Night'][s.period],'Sketch '+s.sketch]:[];
 log06(op.a,['HAZMAT v'+hazard.rev,...details].join(' · '));
 return true;
}
function hazRef(i){
 const [un,guide,,,arNote,enNote]=hazBook[i];
 return '<div class="hazRef"><p>'+t(arNote,enNote)+'</p>'+(un?
 '<p>'+t('طابق الرقم مع وثائق الشحنة وإجراءات المنشأة.','Check shipping documents and site procedures.')+'</p>'+
 '<div class="line"><a target="_blank" rel="noopener noreferrer" href="https://cameochemicals.noaa.gov/unna/'+un+'">NOAA · UN '+un+' ↗</a>'+
 '<a target="_blank" rel="noopener noreferrer" href="https://cameochemicals.noaa.gov/erg_guides/en/Guide_'+guide+'.pdf">ERG 2024 · '+guide+' ↗</a></div>':'')+'</div>';
}
function hazmatCard(){
 return '<h3>'+t('تمرين تعريف المادة','Material identification drill')+'</h3><p>'+t('اختيار افتراضي لا يصف مخزون الموقع.','Hypothetical choice, independent of site inventory.')+'</p><select id="material" aria-label="HAZMAT">'+hazBook.map((_,i)=>'<option value="'+i+'" '+(i===material?'selected':'')+'>'+hazardName(i)+'</option>').join('')+'</select>'+
 hazRef(material)+'<p>'+t('لا توجد حدود محسوبة.','No zones calculated.')+'</p>'+
 btn('openHaz',hazWrite()?t('تجهيز تمرين تسرب لهذا الموقع','Draft leak exercise for this site'):t('عرض التمرين المشترك','View shared exercise'),true);
}
function hazSelect(key,label,values,value){
 const options=values.map((v,i)=>[key==='wind'?hazBearings[i]:i,v]);
 return '<label>'+label+'<select data-haz="'+key+'" id="hz-'+key+'">'+options.map(([k,v])=>'<option value="'+k+'" '+(k===value?'selected':'')+'>'+v+'</option>').join('')+'</select></label>';
}
function hazEdit(key,value){
 if(tab!==14||!hazWrite()||!['site','mat','wind','size','period','sketch'].includes(key))return;
 const s={...(hazDraft?.scenario||hazard.scenario||newHaz()),[key]:key==='wind'?value:Number(value)};
 if(key!=='sketch')s.sketch=0;
 if(!validHaz(s))return;
 leakNotes=null;hazDraft={base:hazDraft?.base??hazard.rev,scenario:s};
 if(key==='site')hazFull=false;
 render();$('hz-'+key)?.focus();
}
function hazClick(a){
 if(a==='openHaz'&&isMap()&&role!==null){
   if(hazWrite())hazDraft={base:hazard.rev,scenario:newHaz(siteIndex,material)};
   tab=14;hazFull=false;render();$('view').scrollIntoView?.();return true;
 }
 if(tab!==14)return false;
 if(a==='hazFull'){hazFull=!hazFull;render();return true;}
 if(a==='reloadHaz'){hazDraft=null;render();return true;}
 if(!hazWrite()||!['publishHaz','endHaz'].includes(a))return false;
 if(a==='endHaz'&&!confirm(t('إنهاء تمرين التسرب المشترك؟','End shared leak exercise?')))return true;
 const op={a,base:hazDraft?.base??hazard.rev,scenario:a==='endHaz'?null:hazDraft?.scenario};
 if(typeof linkedSession!=='undefined')sendAction(op);
 else if(applyHaz(op)){hazDraft=null;render();}
 return true;
}
// Diagram sizes are selected by the exercise author, never inferred from a UN number.
function hazGraphic(s,full=hazFull,extra=''){
 const {x,y,id}=sites[s.site],r=[0,36,60,90][s.sketch];
 const angle=(hazBearings.indexOf(s.wind)-1)*45+90;
 const view=full?'0 0 1536 864':[x-340,y-225,680,450].join(' ');
 const zones=r?[[r+66,'#50bfff','4 5'],[r+34,'#ffc43b','12 4'],[r,'#ff4545','none']].map(([radius,color,dash])=>
 '<circle r="'+radius+'" fill="'+color+'" fill-opacity=".22" stroke="'+color+'" stroke-width="4" stroke-dasharray="'+dash+'"/>').join(''):'';
 const arrow=s.mat&&s.wind!=='U'?`<g data-downwind="${angle}" transform="rotate(${angle})">
 <path d="M15 -4L190 -30L190 30L15 4Z" fill="#ece7ff" opacity=".22"/>
 <path d="M20 0H190m-18 -14 18 14-18 14" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g>`:'';
 return `<svg class="hazMap" role="img" direction="ltr" aria-label="${t('رسم تدريبي غير معاير','Uncalibrated exercise diagram')} · ${id}" viewBox="${view}">
 <image href="facility-lite.webp" width="1536" height="864" preserveAspectRatio="none" opacity=".64"/>
 <g transform="translate(${x} ${y})">${zones}${arrow}<circle r="12" stroke="white" stroke-width="4" fill="#ca2148"/>
 <text y="-19">${id}</text></g>${extra}</svg>`;
}
function hazPanel(){
 const draft=hazWrite()?hazDraft:null;
 const s=draft?.scenario||hazard.scenario||newHaz(),loc=sites[s.site];
 const stale=draft&&draft.base!==hazard.rev;
 const winds=[t('مجهولة','Unknown'),'N','NE','E','SE','S','SW','W','NW'];
 const sizes=[t('غير محدد','Unknown'),t('صغير','Small'),t('كبير','Large')];
 const periods=[t('غير محددة','Unknown'),t('نهار','Day'),t('ليل','Night')];
 const sketches=[t('بدون رسم','No sketch'),t('رسم مصغّر','Compact sketch'),t('رسم متوسط','Medium sketch'),t('رسم موسّع','Wide sketch')];
 const ready=s.mat&&s.wind!=='U'&&s.size&&s.period;
 const down=hazBearings[(hazBearings.indexOf(s.wind)+3)%8+1];
 const direction=s.wind==='U'?winds[0]:t('من ','From ')+s.wind+t(' نحو ',' toward ')+down;
 const label=draft?t('مسودة محلية','Local draft'):hazard.scenario?t('تمرين مشترك','Shared exercise'):t('لا يوجد تمرين منشور','No shared exercise');
 const status=stale?t('تغير التمرين. أعد تحميل النسخة المشتركة قبل التعديل.','Exercise changed. Reload shared version before editing.'):label;
 return `<section class="hazScene"><div class="heading"><h2>HAZMAT · ${t('تمرين تسرب','Leak drill')}</h2><bdi>v${hazard.rev}</bdi></div>
 <p class="notice" role="status">${status}</p>
 ${draft||hazard.scenario?`<h3>${loc.id} · ${hazardName(s.mat)}</h3>
 <div class="heading"><span>${t('الريح','Wind')} · <bdi>${direction}</bdi></span>${btn('hazFull',hazFull?t('تكبير الموقع','Focus site'):t('كامل المنشأة','Full facility'))}</div>
 <div class="hazFrame">${hazGraphic(s,hazFull,leakOverlay(s))}<b>${t('رسم افتراضي • غير معاير','Illustration • Not to scale')}</b></div>
 ${leakTools(s)}<p>${sizes[s.size]} · ${periods[s.period]} · ${sketches[s.sketch]}</p>
 ${s.sketch?`<div class="zoneKey"><span>${t('ساخنة · تلوث محتمل','Hot · Potential contamination')}</span><span>${t('دافئة · انتقال وإزالة التلوث','Warm · Transition and decontamination')}</span><span>${t('باردة · دعم','Cold · Support')}</span></div>`:''}
 <p>${t('السهم يوضح اتجاه هبوب الريح فقط. الحلقات مناطق عمل مرسومة يدوياً ولا تتنبأ بالانتشار أو تحدد مكاناً آمناً.','The arrow shows wind flow only. Manually selected work zones do not predict dispersion or establish safety.')}</p>${hazRef(s.mat)}`:''}
 <p>${t('تمرين مستقل عن الحريق ومسارات الآليات. لا توجد مسافات عزل محسوبة أو قياسات ميدانية.','Separate from fire and vehicle routes. No isolation distances or field readings.')}</p></section>
 <section class="hazSetup"><h2>${t('إعداد التمرين','Exercise setup')}</h2>
 ${hazWrite()?`<div class="hazFields">
 ${hazSelect('site',t('المصدر الافتراضي','Simulated source'),sites.map(v=>v.id+' · '+t(v.a,v.b)),s.site)}
 ${hazSelect('mat',t('المادة','Substance'),hazBook.map((_,i)=>hazardName(i)),s.mat)}
 ${hazSelect('wind',t('الريح قادمة من','Wind from'),winds,s.wind)}
 ${hazSelect('size',t('حجم التسرب','Release size'),sizes,s.size)}
 ${hazSelect('period',t('الفترة','Period'),periods,s.period)}
 ${ready?hazSelect('sketch',t('رسم المدرب','Instructor diagram'),sketches,s.sketch):''}</div>
 <p>${ready?t('اختر حجم الرسم بنفسك. تغيير أي معطى يمسح الحلقات للمراجعة.','Choose a diagram size. Changing an input clears the rings for review.'):t('لا يظهر خيار رسم المناطق حتى تحديد المادة والريح وحجم التسرب والفترة.','Identify the substance, wind, size and period to enable the diagram.')}</p>
 <div class="line">${btn('publishHaz',t('مشاركة التمرين','Share drill'),true,!draft||!!stale)}${btn('reloadHaz',t('استرجاع المشترك','Reload shared'),false,!draft)}
 ${hazard.scenario?btn('endHaz',t('إنهاء التمرين','End drill'),false,!!stale):''}</div>`:t('للمشاهدة فقط. يشارك القائد أو المدرب السيناريو.','Read only. The commander or instructor shares the scenario.')}
 <h3>${t('سجل التسرب','Leak drill log')}</h3><ol class="timeline">${history06.filter(e=>(['publishHaz','endHaz','meter'].includes(e.key)||e.key==='tactical'&&e.haz)).reverse().map(e=>'<li><small>'+time(e.at)+' · '+e.actor+'</small><div>'+label06(e.key)+'</div><bdi dir="ltr">'+e.detail+'</bdi></li>').join('')}</ol></section>`;
}

// Local tabletop annotations, independent of shared exercise geometry.
let leakNotes=null;
const leakID=s=>JSON.stringify([hazard.rev,s.site,s.mat,s.wind,s.period,s.size,s.sketch]);
function leakOverlay(s){
 if(!leakNotes||leakNotes.key!==leakID(s)||typeof linkedSession!=='undefined')return '';
 const {r,l,marks}=leakNotes,site=sites[s.site],angle=(hazBearings.indexOf(s.wind)-1)*45+90;
 return (r?'<g transform="translate('+site.x+' '+site.y+') rotate('+angle+')"><circle r="'+r+'" stroke="white" stroke-width="3" fill="none" stroke-dasharray="6 4"/><rect x="0" y="'+(-l/2)+'" width="'+l+'" height="'+l+'" fill="#e4c6ff30" stroke="#e4c6ff" stroke-width="3" stroke-dasharray="12 8"/></g>':'')+drawMarks(marks);
}
function leakTools(s){
 if(!hazWrite()||typeof linkedSession!=='undefined'||!s.sketch)return '';
 return '<div class="opsBox"><strong>'+t('مخطط المدرب · بكسل فقط','Instructor sketch · pixels only')+'</strong><p>'+t('الدائرة للعزل والمستطيل للحماية في اتجاه الريح. أدخل أبعاداً افتراضية للرسم فقط. ليست مسافات ERG.','Circle for isolation and downwind rectangle for protection. Enter fictional drawing dimensions only. These are not ERG distances.')+'</p>'+
 '<div class="opGrid"><label>'+t('نصف القطر','Radius')+'<input id="leakR" type="number" min="1" max="300" required></label><label>'+t('الامتداد','Extent')+'<input id="leakL" type="number" min="1" max="600" required></label>'+btn('leakApply',t('رسم','Sketch'))+'</div>'+
 '<label>'+t('اختر ثم اضغط على الرسم','Choose then tap diagram')+'<select id="leakPin"><option value="">—</option><option>DECON</option><option>EMS</option><option>ICP</option><option>EXIT</option></select></label>'+
 '<div class="opGrid"><label>'+t('قراءة محاكاة','Simulated reading')+'<input id="leakValue" type="number" min="0" max="1000000" step="any" required></label><select id="leakUnit" aria-label="'+t('الوحدة','Unit')+'"><option>ppm</option><option>% LEL</option><option>% vol</option></select>'+btn('leakSave',t('تسجيل','Record'))+btn('leakClear',t('مسح الرسم','Clear sketch'))+'</div></div>';
}
function leakInput(e){
 if(tab!==14||!hazWrite()||typeof linkedSession!=='undefined')return false;
 const s=hazDraft?.scenario||hazard.scenario;
 if(!s?.sketch)return false;
 const action=e.target.closest?.('button')?.dataset.action;
 const svg=e.target.closest?.('.hazMap');
 if(!['leakApply','leakSave','leakClear'].includes(action)&&!(svg&&$('leakPin')?.value))return false;
 if(!leakNotes||leakNotes.key!==leakID(s))leakNotes={key:leakID(s),r:0,l:0,marks:[]};
 const h=leakNotes;
 let info=sites[s.site].id+' · UN '+hazBook[s.mat][0]+' · '+s.wind+' · SIM · ';
 if(svg){
   const key=$('leakPin').value;
   if(!['DECON','EMS','ICP','EXIT'].includes(key))return true;
   const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
   const x=Math.round(pt.x),y=Math.round(pt.y);
   if(x<0||x>1536||y<0||y>864)return true;
   h.marks.push({x,y,key});info+=key+' '+x+','+y;
 }else if(action==='leakApply'){
   if(!$('leakR').reportValidity()||!$('leakL').reportValidity())return true;
   h.r=+$('leakR').value;h.l=+$('leakL').value;info+='R '+h.r+' px · L '+h.l+' px';
 }else if(action==='leakClear'){leakNotes=null;info+='CLEAR';}
 else{
   if(!$('leakValue').reportValidity())return true;
   info+=Number($('leakValue').value)+' '+['ppm','% LEL','% vol'][$('leakUnit').selectedIndex];
 }
 log06(action==='leakSave'?'meter':'tactical',info);
 const event=history06.at(-1);event.haz={...s};event.diagram=leakOverlay(s);
 render();return true;
}
