/* Local station documents. Each publication has its own acknowledgement list. */
(() => {
  'use strict';
  const A=window.APP,{esc}=A;
  const L=(ar,en)=>A.prefs.lang==='ar'?ar:en;
  const types=()=>({SOP:'SOP',SOG:'SOG',form:L('النماذج','Forms'),safety:L('نشرات السلامة','Safety bulletins'),reference:L('المراجع','References')});
  const editor=()=>A.can('hse');
  const valid=r=>typeof r?.id==='string'&&r.id.startsWith('doc696-')&&typeof r.title==='string'&&typeof r.code==='string'&&Object.hasOwn(types(),r.category)&&Array.isArray(r.versions)&&r.versions.length&&r.versions.every(v=>v&&typeof v.version==='string'&&typeof v.body==='string'&&Array.isArray(v.readers));
  const latest=r=>r.versions[0];
  const norm=s=>String(s||'').trim().toUpperCase();
  const docKey=s=>'doc696-'+encodeURIComponent(norm(s));
  const options=(obj,sel)=>Object.entries(obj).map(([k,v])=>'<option value="'+esc(k)+'" '+(sel===k?'selected':'')+'>'+esc(v)+'</option>').join('');
  const fail=e=>A.toast(e.message==='CONFLICT'?A.t('err_conflict'):e.message,'bad');
  const field=(key,label,value='',max=100)=>'<label class="fl">'+label+'<input name="'+key+'" maxlength="'+max+'" required value="'+esc(value)+'"></label>';
  async function fileData(file){
    if(!file?.size)return '';
    if(file.size>4*1024*1024||await file.slice(0,5).text()!=='%PDF-')throw Error(L('اختر ملف PDF حتى 4 ميغابايت','Select a PDF up to 4 MB'));
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result.split(',')[1]);
      reader.onerror=()=>reject(reader.error);reader.readAsDataURL(file);
    });
  }
  function edit(r){
    if(!editor())return;
    const m=A.modal('<form id="docForm696"><h3>'+esc(r?r.code+' · '+r.title:L('إضافة وثيقة','Add document'))+'</h3><div class="fgrid">'+
      (r?'':field('code',L('رمز الوثيقة','Document code'),'',40)+field('title',L('العنوان','Title'))+
      '<label class="fl">'+L('القسم','Category')+'<select name="category">'+options(types())+'</select></label>')+
      field('version',L('الإصدار','Version'),'',32)+field('source',L('الجهة المصدرة','Issued by'),r?latest(r).source:'')+
      '<label class="fl wide">'+L('النص أو الملخص','Text or summary')+'<textarea name="body" rows="6" maxlength="50000" required></textarea></label>'+
      '<label class="fl wide">'+L('مرفق اختياري · PDF حتى 4 ميغابايت','Optional PDF · up to 4 MB')+'<input name="pdf" type="file" accept="application/pdf,.pdf"></label></div>'+
      '<p class="ferr" role="alert"></p><div class="mact"><button class="btn" type="button" data-close696>'+esc(A.t('cancel'))+'</button><button class="btn pri" type="submit">'+L('حفظ الإصدار','Save version')+'</button></div></form>');
    m.onclick=e=>{if(e.target.closest('[data-close696]'))A.closeModal()};
    m.querySelector('form').onsubmit=async e=>{
      e.preventDefault();const form=e.target,submit=form.querySelector('[type=submit]');
      if(submit.disabled)return;submit.disabled=true;
      try{
        const d=Object.fromEntries(new FormData(form));
        for(const k of Object.keys(d))if(typeof d[k]==='string'&&!(d[k]=d[k].trim()))throw Error(L('أكمل الحقول','Complete required fields'));
        const pdf=await fileData(d.pdf);
        const id=r?.id||docKey(d.code),old=await DB.get('settings',id);
        if(!form.isConnected||!editor())return;
        if(!r&&old)throw Error(L('الرمز مستخدم. أضف إصدارًا من الوثيقة الحالية.','Code already used. Add a version to the existing document.'));
        if(r&&(!old||old.rev!==r.rev))throw Error('CONFLICT');
        if(old?.versions.some(v=>norm(v.version)===norm(d.version)))throw Error(L('الإصدار مسجل مسبقًا','Version already exists'));
        const v={version:d.version,source:d.source,body:d.body,pdf,at:Date.now(),readers:[]};
        const base=old||{id,code:d.code,title:d.title,category:d.category,rev:0};
        await DB.put('settings',{...base,versions:[v,...(base.versions||[])]});
        await A.logAct('document',base.code+' · '+v.version);
        A.closeModal();await A.render();
      }catch(err){form.querySelector('.ferr').textContent=err.message==='CONFLICT'?A.t('err_conflict'):err.message}finally{submit.disabled=false}
    };
  }
  function read(r,index=0){
    const v=r.versions[index],now=index===0;
    const people=A.staff.read().people;
    const unread=people.filter(p=>!v.readers.some(a=>a.id===p.id));
    const m=A.modal('<section id="read696"><div class="row between wrap"><bdi>'+esc(r.code)+'</bdi><button class="btn sm" data-close696>'+esc(A.t('back'))+'</button></div><h3>'+esc(r.title)+'</h3>'+
      '<label class="fl">'+L('سجل الإصدارات','Version history')+'<select id="history696">'+r.versions.map((x,i)=>'<option value="'+i+'" '+(index===i?'selected':'')+'>'+esc(x.version+' · '+A.fmtDate(x.at,true))+(i?'':L(' · الحالي',' · Current'))+'</option>').join('')+'</select></label>'+
      (!now?'<p class="bn warn">'+L('نسخة سابقة','Archived version')+'</p>':'')+
      '<p>'+esc(v.source)+'</p><article class="pre" dir="auto">'+esc(v.body)+'</article>'+
      (v.pdf?'<button class="btn" data-pdf696>'+L('تنزيل PDF','Download PDF')+'</button>':'')+
      '<details><summary>'+L('إقرارات الاطلاع','Read acknowledgements')+' · '+v.readers.length+'</summary>'+v.readers.map(a=>'<p>'+esc(a.name)+' · '+esc(A.fmtDate(a.at,true))+'</p>').join('')+'</details>'+
      (now&&A.prefs.role!=='readonly'?(unread.length?'<form id="ack696"><label class="fl">'+L('اختر اسمك','Select your name')+'<select name="person" required><option value="">—</option>'+unread.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name+' · '+p.badge)+'</option>').join('')+'</select></label><button class="btn pri">'+L('أؤكد اطلاعي على هذا الإصدار','I have read this version')+'</button></form>':'<p>'+ (people.length?L('سُجلت جميع الإقرارات','All acknowledgements recorded'):L('أضف الأفراد أولًا لتسجيل الاطلاع','Add personnel to record acknowledgements'))+'</p>'):'')+'</section>');
    m.onclick=e=>{
      if(e.target.closest('[data-close696]'))return A.closeModal();
      if(e.target.closest('[data-pdf696]')){
        try{A.download((r.code+'-'+v.version).replace(/[^a-zA-Z0-9_-]/g,'_')+'.pdf',Uint8Array.from(atob(v.pdf),x=>x.charCodeAt(0)),'application/pdf')}catch(e){fail(e)}
      }
    };
    m.querySelector('#history696').onchange=e=>read(r,Number(e.target.value));
    const form=m.querySelector('#ack696');
    if(form)form.onsubmit=async e=>{
      e.preventDefault();const b=form.querySelector('button');if(b.disabled)return;b.disabled=true;
      try{
        const p=A.staff.read().people.find(x=>x.id===form.elements.person.value),fresh=await DB.get('settings',r.id);
        if(!p||!fresh||fresh.rev!==r.rev||latest(fresh).readers.some(a=>a.id===p.id))throw Error('CONFLICT');
        if(!form.isConnected||A.prefs.role==='readonly')return;
        latest(fresh).readers.push({id:p.id,name:p.name+' · '+p.badge,at:Date.now()});
        const saved=await DB.put('settings',fresh);await A.logAct('document-read',r.code+' · '+v.version+' · '+p.id);
        await A.render();read(saved);
      }catch(err){fail(err)}finally{b.disabled=false}
    };
  }
  A.views.documents=async host=>{
    const docs=(await DB.all('settings')).filter(valid).sort((a,b)=>latest(b).at-latest(a).at);
    const groups=types(),state=A.S.docs696||(A.S.docs696={q:'',cat:''});
    host.innerHTML='<section id="docs696"><div class="card"><div class="row between wrap"><h3>'+esc(A.t('n_documents'))+' · '+docs.length+'</h3>'+
      (editor()?'<button class="btn pri" data-add696>+ '+L('إضافة وثيقة','Add document')+'</button>':'')+'</div>'+
      '<p class="muted">'+L('الوثائق وإقرارات الاطلاع محفوظة على هذا الجهاز.','Documents and acknowledgements are stored on this device.')+'</p>'+
      '<div class="toolbar"><input class="grow" type="search" value="'+esc(state.q)+'" placeholder="'+L('بحث بالرمز أو العنوان أو المحتوى','Search code, title or content')+'"><select aria-label="'+L('القسم','Category')+'">'+options({'':L('جميع الأقسام','All categories'),...groups},state.cat)+'</select></div></div><div class="grid2"></div></section>';
    const root=host.querySelector('#docs696'),grid=root.querySelector('.grid2');
    function draw(){
      grid.innerHTML=docs.filter(r=>(!state.cat||state.cat===r.category)&&norm([r.title,r.code,latest(r).source,latest(r).body].join(' ')).includes(norm(state.q))).map(r=>{
        const v=latest(r);
        return '<article class="card"><div class="row between wrap"><span class="bd bd-info">'+groups[r.category]+'</span><bdi>'+esc(r.code)+'</bdi></div><h3>'+esc(r.title)+'</h3>'+
        '<p>'+esc(v.source)+' · '+L('الإصدار ','Version ')+esc(v.version)+'</p><p class="muted">'+esc(A.fmtDate(v.at))+' · '+L('إقرارات الاطلاع','Acknowledgements')+' '+v.readers.length+'</p>'+
        '<div class="row wrap"><button class="btn pri" data-read696="'+esc(r.id)+'">'+L('فتح الوثيقة','Open document')+'</button>'+
        (editor()?'<button class="btn" data-update696="'+esc(r.id)+'">'+L('إصدار جديد','New version')+'</button>':'')+'</div></article>';
      }).join('')||'<div class="card"><h3>'+ (docs.length?esc(A.t('no_match')):L('لم تُضف وثائق بعد','No documents yet'))+'</h3><p class="muted">'+(docs.length?'':L('يضيف مدير النظام أو مسؤول السلامة وثائق المحطة هنا.','Administrators and HSE officers can add station documents here.'))+'</p></div>';
    }
    root.querySelector('input').oninput=e=>{state.q=e.target.value;draw()};
    root.querySelector('select').onchange=e=>{state.cat=e.target.value;draw()};
    root.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.hasAttribute('data-add696'))return edit();
      const r=docs.find(d=>d.id===(b.dataset.read696||b.dataset.update696));
      if(r)b.dataset.read696?read(r):edit(r);
    };
    draw();
  };
})();
