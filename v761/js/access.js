/* Offline station workspace. The local gate is not a server authentication boundary. */
(()=>{
'use strict';
const A=window.APP,{esc,ico,t}=A;
const L=(a,b)=>A.S.lang==='ar'?a:b, names=()=>A.desks634.names();
const key='station650.access635',ids=Object.keys(A.desks634.roles);
const colors={training:'#59dec3',admin:'#c6abff',chief:'#ffda85',commander:'#ff937c',equipment:'#ffb26b',ba:'#54f2d6',driver:'#85c7ff',firefighter:'#ff866b',readonly:'#cedae6'};
const pages={
 training:['training','simulation'],
 admin:['access','personnel','settings','map','floors','documents','notices'],
 chief:['reports','incidents','fleet','personnel','training','aar','defects','map'],
 commander:['incidents','shifts','personnel','map','fleet','ba','simulation','tools','aar','reports','notices'],
 equipment:['equipment','defects','fleet','records'],
 ba:['ba','map','records'], driver:['equipment','records'], firefighter:['equipment','map'], readonly:['map']
};
const label=id=>({access:L('كلمات المرور والصلاحيات','Passwords & permissions'),records:L('تقاريري','My reports'),
 personnel:L('الأفراد','Personnel'),settings:L('إعدادات النظام','System settings'),shifts:L('المناوبة','Shift'),
 map:L('الخريطة','Map'),ba:L('أجهزة التنفّس','BA control')})[id]||t('n_'+id);
let session=null,cfg,last=0,ending=false,resolveLogin,verifyOld;
const active=()=>!!session&&!ending;
const allows=id=>active()&&(id==='dashboard'||pages[session.role].includes(id)&&!session.denied.includes(id));
const admin=()=>active()&&session.role==='admin';
const who=()=>active()?[names()[session.role],session.badge].filter(Boolean).join(' · '):'—';
const attemptsKey=id=>key+'.attempts.'+id;
const attempts=id=>JSON.parse(localStorage.getItem(attemptsKey(id))||'{}');
function checkWait(id){
 const wait=Math.ceil((Number(attempts(id).until)-Date.now())/1000);
 if(wait>0)throw Error(L('أعد المحاولة بعد ','Retry in ')+wait+L(' ثانية',' seconds'));
}
async function failed(id){
 const count=(attempts(id).count||0)+1;
 const seconds=count>=5?Math.min(300,30*2**(count-5)):0;
 localStorage.setItem(attemptsKey(id),JSON.stringify({count,until:Date.now()+1000*seconds}));
 await window.DB.log('login-denied',id,'Access');
 checkWait(id);
 throw Error(L('راجع كلمة المرور والدور المختار.','Check the password and selected role.'));
}
const bytes=n=>crypto.getRandomValues(new Uint8Array(n));
const encode=a=>btoa(String.fromCharCode(...a));
async function derive(value,salt){
 const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(value),'PBKDF2',false,['deriveBits']);
 const hash=await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},material,256);
 return encode(new Uint8Array(hash));
}
async function secret(value){
 const salt=bytes(16);
 return {salt:encode(salt),hash:await derive(value,salt)};
}
async function matches(value,entry){
 return await derive(value,Uint8Array.from(atob(entry.salt),c=>c.charCodeAt(0)))===entry.hash;
}
function read(){
 const text=localStorage.getItem(key);
 if(text===null)return null;
 const data=JSON.parse(text);
 // V6.36 profiles keep all eight credentials. Only an admin can provision the ninth.
 if(data?.accounts && !Object.hasOwn(data.accounts,'training'))
   data.accounts.training={disabled:true,denied:[],pending:true};
 const validAccount=id=>{
   const entry=data?.accounts?.[id];
   if(!Array.isArray(entry?.denied))return false;
   if(entry.pending)return id==='training'&&entry.disabled===true;
   return !!(entry.hash&&entry.salt);
 };
 if(!data?.accounts||!data.revision||!ids.every(validAccount)||data.accounts.admin.disabled)throw Error(L('إعدادات الدخول غير صالحة.','Invalid access settings.'));
 return data;
}
function save(next,previous){
 if(read()?.revision!==previous?.revision)throw Error(L('تغيّرت الإعدادات في نافذة أخرى. أعد فتح الصفحة.','Settings changed in another window. Reload first.'));
 next.revision=encode(bytes(16));
 localStorage.setItem(key,JSON.stringify(next));cfg=next;
}
const pair=()=>'<label>'+L('كلمة المرور الجديدة','New password')+'<input type="password" autocomplete="new-password" name="secret" required minlength="10" maxlength="128"></label>'+
 '<label>'+L('تأكيد كلمة المرور','Confirm password')+'<input type="password" name="again" autocomplete="new-password" required minlength="10" maxlength="128"></label>';
const errorBox='<div role="alert" class="error635"></div>';
function validate(f){
 const value=f.elements.secret.value;
 if(value.trim().length<10||value.length>128)throw Error(L('استخدم 10 أحرف على الأقل.','Use at least 10 characters.'));
 if(value!==f.elements.again.value)throw Error(L('كلمتا المرور مختلفتان.','Passwords do not match.'));
 return value;
}
function submit(f,cb){
 const btn=f.querySelector('[type=submit]'),msg=f.querySelector('[role=alert]');
 f.onsubmit=async ev=>{
   ev.preventDefault();if(btn.disabled)return;
   btn.disabled=true;btn.setAttribute('aria-busy','true');msg.textContent='';
   try{await cb(f)}catch(err){msg.textContent=err.message;f.querySelector('input[type=password]')?.focus()}
   finally{btn.disabled=false;btn.removeAttribute('aria-busy')}
 };
}
function banner(title,body){
 document.documentElement.dir=L('rtl','ltr');
 document.documentElement.lang=A.S.lang;
 document.body.className='locked635';
 document.body.innerHTML='<main class="gate635"><div class="entry634"><aside aria-hidden="true"><div class="art634 poster634"></div></aside><section>'+
  '<header>' + (A.studio638?.brand||'FIRE &amp; RESCUE') + '<button type="button" class="btn sm" id="lang635">'+L('EN','العربية')+'</button></header>'+
  '<h1>'+title+'</h1>'+body+'</section></div></main>';
 document.getElementById('lang635').onclick=()=>{
   if(document.querySelector('[aria-busy=true]'))return;
   A.prefs.lang=A.S.lang=L('en','ar');A.lsSet('station650.lang',A.S.lang);startScreen();
 };
}
function firstRun(){
 const legacy=!!A.prefs.pinHash;
 banner(L('إعداد دخول المحطة','Set up station access'),
   '<p>'+L('أنشئ كلمة مرور مدير النظام. سنولّد كلمة مستقلة لكل دور من الأدوار الثمانية الأخرى ونعرضها مرة واحدة.','Create the administrator password. Eight separate role passwords will be generated and displayed once.')+'</p>'+
   '<form id="setup635">'+(legacy?'<label>'+L('رمز الحماية السابق','Previous administrator PIN')+'<input name="old" type="password" required autocomplete="current-password"></label>':'')+
   pair()+'<small>'+L('10 أحرف على الأقل. احفظ كلمة المدير في مكان آمن، فلا توجد استعادة عبر البريد في هذه النسخة المحلية.','Use at least 10 characters. Save the administrator password securely. No email recovery in this offline version.')+'</small>'+
   errorBox+'<button class="btn pri" type="submit">'+L('تهيئة الأدوار التسعة','Set up nine roles')+'</button></form>'+
   '<small>'+L('تُحفظ الإعدادات في هذا المتصفح. استخدم نافذة عادية للاحتفاظ بها بعد الإغلاق.','Local to this browser. Use a regular window to retain settings after closing.')+'</small>');
 submit(document.querySelector('#setup635'),async form=>{
   const value=validate(form);
   if(legacy){checkWait('admin');if(!await verifyOld(form.elements.old.value))return failed('admin')}
   const passwords=new Map([['admin',value]]),set=new Set([value]);
   for(const id of ids.slice(1)){
     let pw;
     do{pw=Array.from(bytes(12),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('')}while(set.has(pw));
     passwords.set(id,pw);set.add(pw);
   }
   const accounts={};
   await Promise.all(ids.map(async id=>{accounts[id]={...await secret(passwords.get(id)),disabled:false,denied:[]}}));
   if(!form.isConnected)return;
   save({accounts,minutes:15},null);
   localStorage.removeItem(attemptsKey('admin'));
   passwords.delete('admin');
   await window.DB.log('access-setup',String(ids.length),'admin');
   banner(L('كلمات المرور الأولية','Initial passwords'),
     '<p>'+L('احفظ هذه الكلمات الآن وشارك كل مستخدم كلمة دوره فقط. يمكنك تغييرها لاحقًا من لوحة مدير النظام.','Save these now. Give each user only their role password. Reset them in the administrator workspace.')+'</p>'+
     '<div class="issued635">'+[...passwords].map(([id,pw])=>'<div><span>'+names()[id]+'</span><bdi data-issued="'+id+'">'+esc(pw)+'</bdi></div>').join('')+'</div>'+
     '<button id="saved635" class="btn pri">'+L('حفظت الكلمات · انتقل إلى الدخول','Passwords saved · Continue to login')+'</button>');
   document.querySelector('#lang635').remove();
   document.querySelector('#saved635').onclick=()=>{passwords.clear();startScreen()};
 });
}
function startScreen(){
 try{
  if(!window.crypto?.subtle)throw Error(L('افتح الملف المحلي في Chrome أو استخدم HTTPS لتفعيل التشفير.','Open the local file in Chrome or use HTTPS to enable browser cryptography.'));
  cfg=read();
  if(!cfg)return firstRun();
  banner(L('دخول المحطة','Station access'),
   '<p>'+L('اختر دورك للمتابعة','Choose your role to continue')+'</p><div class="pick634">'+
   ids.filter(id=>!cfg.accounts[id].disabled).map(id=>{
    const [ar,en,icon]=A.desks634.roles[id];
    return '<button type="button" data-login="'+id+'" style="--tone:'+colors[id]+'">'+(A.studio638?.symbol(id)||ico(icon))+'<span>'+esc(L(ar,en))+'<small>'+esc(L(en,ar))+'</small></span></button>';
   }).join('')+'</div><small>'+L('دخول محلي · يلزم إدخال كلمة مرور الدور في كل جلسة','Local access · Each session requires a role password')+'</small>');
  document.querySelectorAll('[data-login]').forEach(btn=>btn.onclick=()=>login(btn.dataset.login));
 }catch(e){
  document.body.className='locked635';
  document.body.innerHTML='<main class="gate635"><p role="alert">'+esc(e.message)+'</p></main>';
 }
}
function login(role){
 const exercise=['ba','commander','firefighter','readonly'].includes(role);
 const profiles=['driver','firefighter'].includes(role)?A.staff.read().people.filter(p=>p.desk634===role):[];
 const idField=profiles.length>0;
 const demoBadges=profiles.filter(p=>p.demo636&&p.vehicle);
 const sample=demoBadges.find(p=>p.shift===A.computeShiftAt(Date.now()).activeShift)||demoBadges[0];
 banner(names()[role],'<form id="login635">'+
    '<label>'+L('كلمة مرور الدور','Role password')+'<input required type="password" autocomplete="current-password" maxlength="128" name="password"></label>'+
    (idField?'<label>'+L('الرقم الوظيفي لتحديد التكليف','Employee ID for assignments')+'<input name="badge" dir="ltr" required maxlength="32" autocomplete="off" list="demoBadges636"></label>':'')+
    (sample?'<small>'+L('مثال تجريبي','Demo example')+' · <bdi>'+esc(sample.badge)+'</bdi> · '+esc(sample.shift)+'</small><datalist id="demoBadges636">'+
      demoBadges.map(p=>'<option value="'+esc(p.badge)+'">'+esc(p.shift)+'</option>').join('')+'</datalist>':'')+
    (exercise?'<label class="practice634"><input type="checkbox" name="preview"> '+L('عرض محاكاة معزولة · DEMO-633','Isolated exercise · DEMO-633')+'</label>':'')+
    errorBox+'<button type="submit" class="btn pri">'+L('دخول','Sign in')+'</button><button type="button" class="btn" id="back635">'+L('رجوع','Back')+'</button></form>');
 const form=document.getElementById('login635');
 form.elements.password.focus();
 document.getElementById('back635').onclick=()=>{if(!form.querySelector('[aria-busy=true]'))startScreen()};
 submit(form,async f=>{
   checkWait(role);
   const data=read(),entry=data?.accounts[role];
   if(!entry||entry.disabled||!await matches(f.elements.password.value,entry)){
     f.elements.password.value='';return failed(role);
   }
   const preview=!!f.elements.preview?.checked;
   const employee=String(f.elements.badge?.value||'').trim().normalize('NFKC').replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).toUpperCase();
   const profile=idField&&!preview?A.staff.read().people.find(p=>p.desk634===role&&p.badge===employee):null;
   if(idField&&!preview&&!profile)throw Error(L('الرقم غير مرتبط بهذا الدور.','This ID is not assigned to this role.'));
   if(!f.isConnected||read()?.revision!==data.revision)throw Error(L('أعد فتح شاشة الدخول.','Reload the login page.'));
   cfg=data;localStorage.removeItem(attemptsKey(role));
   session={role,denied:entry.denied,badge:profile?.badge,vehicle:profile?.vehicle,profileId:profile?.id};
   last=Date.now();
   await window.DB.log('login',preview?'DEMO-633':role,who());
   document.body.className='';
   document.body.dataset.desk635=role;
   document.body.style.setProperty('--accent635',colors[role]);
   history.replaceState(null,'','#/dashboard');
   resolveLogin({role,profile,preview});
 });
 if(idField&&exercise)form.elements.preview.onchange=()=>{form.elements.badge.disabled=form.elements.preview.checked};
}
function enter(checkOld){
 verifyOld=checkOld;
 return new Promise(resolve=>{resolveLogin=resolve;startScreen()});
}
async function logout(reason='logout'){
 if(!active())return;
 const actor=who();
 ending=true;
 document.body.className='locked635';document.body.replaceChildren();
 history.replaceState(null,'','#/dashboard');
 try{await Promise.race([window.DB.log(reason,'',actor),new Promise(resolve=>setTimeout(resolve,700))])}finally{location.reload()}
}
function expired(){
 if(!active())return true;
 if(Date.now()-last>=cfg.minutes*60000){logout('idle-lock');return true}
 return false;
}
for(const type of ['pointerdown','keydown','wheel','touchstart','input'])document.addEventListener(type,e=>{
 if(!active()||!e.isTrusted)return;
 if(expired()){e.preventDefault();e.stopImmediatePropagation();return}
 last=Date.now();
},{capture:true,passive:false});
setInterval(()=>{if(active())expired()},2000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&active())expired()});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
window.addEventListener('storage',e=>{
 if(e.key===key||e.key===null){
  if(active())logout('access-updated');else location.reload();
 }else if(active()&&session.profileId&&e.key==='station650.staff63'&&!A.staff.read().people.some(p=>p.id===session.profileId&&p.desk634===session.role&&p.vehicle===session.vehicle))logout('assignment-updated');
});
function logLink(){return '<a href="#/settings" data-log635 class="btn">'+L('سجل النشاط','Activity log')+'</a>'}
function tile(to,icon,heading,detail=''){
 return '<a href="#/'+to+'" class="tile635">'+ico(icon)+'<div><strong>'+heading+'</strong><small>'+detail+'</small></div><span>↗</span></a>';
}
function adminDesk(host){
 if(!admin())return;
 const enabled=ids.filter(id=>!cfg.accounts[id].disabled).length;
 host.innerHTML='<section class="role634 system635"><div class="systemHead635"><div><small dir="ltr">FIRE &amp; RESCUE · V'+esc(A.VERSION)+'</small><h2>'+names().admin+'</h2><p>'+L('إدارة الوصول وبيانات المحطة','Access control and station data')+'</p></div>'+
 '<div><strong>'+enabled+' / '+ids.length+'</strong><small>'+L('أدوار مفعّلة','Enabled roles')+'</small></div><div><strong>'+cfg.minutes+' '+L('د','min')+'</strong><small>'+L('قفل الخمول','Idle lock')+'</small></div></div>'+
 '<div class="grid635">'+tile('access','set',label('access'),L('إدارة الدخول والقفل التلقائي','Manage access and automatic lock'))+
 tile('personnel','people',label('personnel'),L('الرقم الوظيفي وتكليف الآلية','Employee IDs and vehicle assignments'))+
 tile('map','map',L('إدارة خريطة المنشأة','Manage facility map'),L('المواقع والطبقات','Sites and layers'))+
 tile('settings','set',label('settings'),L('المزامنة والنسخ الاحتياطي','Sync and backups'))+
 tile('documents','aar',t('n_documents'))+tile('notices','bell',t('n_notices'))+'</div>'+
 '<nav><button type="button" class="btn pri" id="review651">NFPA · '+L('مركز المعايير','Standards center')+'</button>'+logLink()+'</nav><div id="host651" hidden></div></section>';
 host.querySelector('#review651').onclick=()=>{
   const target=host.querySelector('#host651');
   target.hidden=!target.hidden;
   if(!target.hidden){A.standards651(target);target.scrollIntoView({block:'start'})}
 };
 host.querySelector('[data-log635]').onclick=()=>{A.S.sub_settings='activity'};
}
function editRole(id){
 if(!admin()||!ids.includes(id))return;
 const a=cfg.accounts[id],primary=id==='admin',snapshot=cfg;
 const form=A.modal('<form class="edit635"><header><h2>'+names()[id]+'</h2><button type="button" class="btn" data-dismiss>'+t('close')+'</button></header>'+
  (!primary?'<label class="check635"><input type="checkbox" name="enabled" '+(!a.disabled?'checked':'')+'>'+L('السماح بالدخول','Enable login')+'</label>'+
  '<fieldset><legend>'+L('الأدوات المتاحة داخل اللوحة','Workspace tools')+'</legend>'+pages[id].map(p=>'<label class="check635"><input name="page" type="checkbox" value="'+p+'" '+(!a.denied.includes(p)?'checked':'')+'>'+esc(p==='equipment'&&['driver','firefighter'].includes(id)?L('فحص الآلية','Vehicle checks'):label(p))+'</label>').join('')+'</fieldset>':'')+
  '<label class="check635"><input type="checkbox" name="change">'+L('تعيين كلمة مرور جديدة','Set a new password')+'</label>'+
  '<fieldset hidden disabled id="new635">'+pair()+'<small>'+L('10 أحرف على الأقل. اختر كلمة مختلفة عن جميع الأدوار.','At least 10 characters. Choose a distinct password.')+'</small></fieldset>'+
  '<label>'+L('للتأكيد أدخل كلمة مرور مدير النظام','Confirm with the administrator password')+'<input type="password" name="adminpw" autocomplete="current-password" required></label>'+
  errorBox+'<button type="submit" class="btn pri">'+t('save')+'</button></form>').querySelector('form');
 form.querySelector('[data-dismiss]').onclick=A.closeModal;
 const change=form.elements.change,fields=form.querySelector('#new635');
 change.onchange=()=>{fields.disabled=fields.hidden=!change.checked};
 if(primary||a.pending){change.checked=true;change.disabled=true;change.onchange()}
 submit(form,async f=>{
   checkWait('admin');
   const reset=change.checked,pw=reset?validate(f):null;
   const data=structuredClone(snapshot),account=data.accounts[id];
   const fd=new FormData(f);
   if(!await matches(fd.get('adminpw'),snapshot.accounts.admin))return failed('admin');
   if(reset){
    if((await Promise.all(ids.filter(k=>!snapshot.accounts[k].pending).map(k=>matches(pw,snapshot.accounts[k])))).some(Boolean))throw Error(L('هذه الكلمة مستخدمة. اختر كلمة أخرى.','Already in use. Choose a new password.'));
    Object.assign(account,await secret(pw));
    delete account.pending;
   }
   if(!primary){
    account.denied=pages[id].filter(p=>!fd.getAll('page').includes(p));
    account.disabled=!fd.has('enabled');
   }
   if(!admin()||!form.isConnected)return;
   save(data,snapshot);localStorage.removeItem(attemptsKey('admin'));
   if(reset)localStorage.removeItem(attemptsKey(id));
   await A.logAct('role-policy',id+' · '+(account.disabled?'disabled':'enabled')+(reset?' · reset':'')+' · '+account.denied.join(','));
   A.closeModal();await A.render();A.toast(t('saved'),'ok');
 });
}
A.views.access=async host=>{
 if(!admin())return;
 host.innerHTML='<section class="role634"><header><h2>'+label('access')+'</h2><label>'+L('قفل الخمول','Idle lock')+' <select id="timeout635">'+[1,5,10,15,30,60].map(n=>'<option value="'+n+'" '+(cfg.minutes===n?'selected':'')+'>'+n+' '+L('دقيقة','min')+'</option>').join('')+'</select></label></header>'+
 '<small>'+L('كل دور له كلمة مرور مستقلة. تعديل الصلاحيات ينهي الجلسات الأخرى في هذا المتصفح.','Each role has a separate password. Changing access signs out other sessions in this browser.')+'</small>'+
 '<div class="grid635">'+ids.map(id=>{
   const a=cfg.accounts[id];
   return '<button type="button" class="tile635" data-account="'+id+'" style="--tone:'+colors[id]+'">'+ico(A.desks634.roles[id][2])+
    '<div><strong>'+names()[id]+'</strong><small>'+(a.pending?L('عيّن كلمة مرور وفعّل الدور','Set password and enable'):a.disabled?L('متوقف','Disabled'):id==='admin'?L('إدارة النظام','Administration'):L('أدوات متاحة','Tools enabled')+' · '+(pages[id].length-a.denied.length)+' / '+pages[id].length)+'</small></div><span>'+t('edit')+'</span></button>';
 }).join('')+'</div></section>';
 host.querySelectorAll('[data-account]').forEach(el=>el.onclick=()=>editRole(el.dataset.account));
 host.querySelector('#timeout635').onchange=async e=>{
   if(!admin())return;
   const minutes=Number(e.target.value);if(![1,5,10,15,30,60].includes(minutes))return;
   save({...cfg,minutes},cfg);await A.logAct('idle-lock-minutes',String(minutes));A.toast(t('saved'),'ok');
 };
};
const vehicleScope=()=>['firefighter','driver'].includes(session?.role);
const vehicles=()=>active()?Object.keys(A.APPARATUS_CONFIGS).filter(k=>!session.profileId||session.vehicle===k):[];
function permitted(path){
 const [v,q='']=String(path).replace(/^#\//,'').split('?');
 if(!allows(v))return false;
 if(v==='equipment'&&vehicleScope())return q?vehicles().includes(q):vehicles().length>0;
 if(v==='map'&&!['commander','admin','chief'].includes(session.role)){
   const p=new URLSearchParams(q);
   if([...p.keys()].some(k=>!['site66','ba','allBA'].includes(k)))return false;
   if(session.role!=='ba'&&(p.has('ba')||p.has('allBA')))return false;
 }
 return true;
}
function writable(perm){
 if(!active())return false;
 const v=({vehicle:'equipment',annot:'map',actions:'equipment',inspections:'equipment','incidents:timeline':'dashboard'})[perm]||perm;
 return admin()||allows(v);
}
function top(route){
 if(!active())return;
 const main=route==='dashboard';
 const html='<div class="head635">'+(main?'<span class="brand635">'+ico('dash')+'<b dir="ltr">FIRE &amp; RESCUE</b></span>':
  '<a class="btn" href="#/dashboard">'+ico('dash')+L('لوحتي','My desk')+'</a>')+
  '<div class="page635">'+esc(main?names()[session.role]:label(route))+'</div>'+
  '<button type="button" class="btn" data-lang="'+L('en','ar')+'">'+L('EN','عربي')+'</button>'+
  '<button type="button" class="btn" id="logout635">'+L('تسجيل الخروج','Sign out')+'</button></div>';
 const h=document.getElementById('top');if(!h)return;
 if(h.dataset.scope===route+A.S.lang)return;
 h.dataset.scope=route+A.S.lang;h.innerHTML=html;
 h.querySelector('#logout635').onclick=()=>logout();
 document.body.dataset.page632=route;
 A.studio638.shell(h,route,session.role,['dashboard',...pages[session.role]].filter(permitted),label);
}
const adminActions=new Set(['portable','backup','encbackup','resetprefs','saveset','savebd','wipe','savesync','syncnow','syncpkt','syncpull','verifyaudit','cres','demo','rmdemo','goset','install','checkupdate','applyupdate']);
const retiredActions=new Set(['role692','setpin','search','shortcuts','splitmap','more','wallboard','demoguide','livetour']);
const incidentActions=new Set(['open','incback','incst','saveclosure','increp','ics214','increplay','incassign','increlease']);
function actionAllowed(act){
 if(!active()||retiredActions.has(act))return false;
 if(adminActions.has(act))return admin();
 if(incidentActions.has(act))return allows('incidents');
 if(act==='bamap'||act==='bamapall')return allows('ba')&&allows('map');
 if(act==='handover'||act==='supbrief')return allows('reports');
 if(act==='scbacalc')return allows('tools');
 if(act==='iapmodal')return allows('incidents');
 if(act==='launchsim'||act==='launchquiz')return allows('simulation');
 return true;
}
function prune(root){
 root.querySelectorAll('[data-act]').forEach(el=>{if(!actionAllowed(el.dataset.act))el.remove()});
 for(const el of root.querySelectorAll('a[href^="#/"]')){
   if(permitted(el.getAttribute('href')))continue;
   if(el.closest('.counts634')){
    const plain=document.createElement('div');plain.className='plain635';plain.innerHTML=el.innerHTML;el.replaceWith(plain);
   }else el.remove();
 }
 if(!allows('map'))root.querySelectorAll('[data-desk=map],[data-desk=mine],.report634').forEach(el=>el.remove());
 if(!allows('ba'))root.querySelectorAll('[data-desk=toggle],[data-desk=resetDrill]').forEach(el=>el.remove());
 if(!allows('incidents')&&!['firefighter','readonly'].includes(session.role))root.querySelectorAll('[data-desk=incident]').forEach(el=>el.remove());
 if(!allows('simulation'))root.querySelectorAll('[data-desk=exercise]').forEach(el=>el.remove());
}
function checkVehicle(id){return allows('equipment')&&vehicles().includes(id)}
document.addEventListener('click',e=>{
 if(!active())return;
 const node=e.target.closest('a[href^="#/"],[data-act],[data-sub],[data-apptab],[data-open-inc]');
 if(!node)return;
 const d=node.dataset;
 if(expired()||node.matches('a')&&!permitted(node.getAttribute('href'))||
  d.apptab&&!checkVehicle(d.apptab)||d.openInc&&!allows('incidents')||
  d.sub&&!allows(d.sub.split(':')[0])||!actionAllowed(d.act)){
   e.preventDefault();e.stopImmediatePropagation();
 }
},true);
A.access635={active,admin,allows,permitted,enter,logout,who,top,prune,writable,adminDesk,vehicleScope,vehicles,checkVehicle};
A.views.records=async host=>{
 if(!allows('records'))return;
 const role=session.role;
 const codes=vehicles().map(k=>A.APPARATUS_CONFIGS[k].code);
 const ba=role==='ba';
 const records=ba?A.cache.ba:role==='driver'?A.cache.inspections.filter(row=>row.vehicleChecks&&codes.includes(row.area)):A.cache.equipment;
 const value=r=>ba?[r.setId,r.wearer,r.team,r.location,r.cylinderCode,r.pressure==null?'':r.pressure+' bar',r.entry&&A.fmtDate(r.entry,true),r.actualExit?A.fmtDate(r.actualExit,true):L('بالداخل','Inside')]:
 role==='driver'?[r.area,r.ref,r.inspector,r.date,r.result,r.findings,r.handover693]:[r.eqId,r.name,r.location,r.status,r.nextInsp];
 const heading=ba?L('سجل التنفّس','BA register'):role==='driver'?L('تقارير الآلية','Vehicle reports'):L('تقارير المعدات','Equipment reports');
 host.innerHTML='<section class="role634"><header><h2>'+heading+' · '+records.length+'</h2><button type="button" class="btn">'+L('طباعة','Print')+'</button></header><div class="records635">'+
  (records.map(r=>'<article>'+value(r).filter(Boolean).map((v,j)=>j?'<span>'+esc(v)+'</span>':'<bdi>'+esc(v)+'</bdi>').join('')+'</article>').join('')||'<p>'+L('لا توجد سجلات للمحطة','No station records')+'</p>')+'</div></section>';
 host.querySelector('button').onclick=()=>window.print();
};
})();
