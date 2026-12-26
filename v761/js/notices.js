(() => {
  'use strict';
  const A=window.APP,{esc}=A;
  const L=(ar,en)=>A.prefs.lang==='ar'?ar:en;
  const shifts=['ALPHA','BRAVO','CHARLIE','DELTA'];
  const publish=()=>['admin','chief','commander','hse'].includes(A.prefs.role);
  const active=(r,date)=>!r.archived&&r.until>=date;
  const matches=(r,s)=>!s||!r.team||r.team===s;
  const pending=(r,people)=>people.filter(p=>(!r.team||r.team===p.shift)&&!r.readers.some(x=>x.id===p.id));
  const options=()=>'<option value="">'+L('جميع المناوبات','All shifts')+'</option>'+shifts.map(s=>'<option>'+s+'</option>').join('');
  const error=e=>e.message==='CONFLICT'?A.t('err_conflict'):e.message;
  function compose(){
    if(!publish())return;
    const m=A.modal('<form id="notice698"><h3>'+L('نشر تعميم','Publish notice')+'</h3><div class="fgrid">'+
      '<label class="fl wide">'+L('العنوان','Title')+'<input name="title" required maxlength="120"></label>'+
      '<label class="fl wide">'+L('نص التعميم','Message')+'<textarea name="body" required maxlength="3000" rows="6"></textarea></label>'+
      '<label class="fl">'+L('الناشر','Publisher')+'<input name="author" required maxlength="80"></label>'+
      '<label class="fl">'+L('المناوبة المعنية','Audience')+'<select name="team">'+options()+'</select></label>'+
      '<label class="fl">'+L('آخر يوم للعرض','Display through')+'<input type="date" min="'+A.today()+'" name="until" required></label>'+
      '<label><input type="checkbox" name="urgent"> '+L('عاجل','Urgent')+'</label></div><p class="ferr" role="alert"></p><div class="mact"><button type="button" class="btn">'+A.t('cancel')+'</button><button class="btn pri">'+L('نشر محلي','Publish locally')+'</button></div></form>');
    const f=m.querySelector('form');
    f.querySelector('button').onclick=()=>A.closeModal();
    f.onsubmit=async e=>{
      e.preventDefault();
      const b=f.querySelector('.pri');
      if(b.disabled||!publish())return;
      b.disabled=true;
      try{
        const d=Object.fromEntries(new FormData(f));
        for(const k in d)d[k]=d[k].trim();
        if(!d.title||!d.body||!d.author||d.until<A.today())throw Error(L('راجع الحقول المطلوبة','Check required fields'));
        await DB.put('settings',{...d,id:'notice698-'+crypto.randomUUID(),rev:0,at:Date.now(),urgent:!!d.urgent,readers:[]});
        A.closeModal();await A.logAct('notice-publish',d.title);await A.refresh();
      }catch(err){f.querySelector('.ferr').textContent=error(err)}finally{b.disabled=false}
    };
  }
  function card(r,people){
    const open=active(r,A.today()),left=pending(r,people);
    return '<article class="card notice698" data-key="'+esc(r.id)+'"><div class="row wrap">'+
      (r.urgent?'<strong style="color:var(--red)">'+L('عاجل','Urgent')+'</strong>':'')+
      '<b>'+esc(r.team||L('الجميع','Everyone'))+'</b> · '+esc(r.archived?L('مؤرشف','Archived'):open?L('حتى ','Through ')+r.until:L('منتهي','Expired'))+'</div>'+
      '<h3>'+esc(r.title)+'</h3><p style="white-space:pre-wrap">'+esc(r.body)+'</p><p class="muted">'+esc(r.author)+' · '+esc(new Date(r.at).toLocaleString(A.prefs.lang))+'</p>'+
      '<details><summary>'+L('اطّلع ','Read ')+r.readers.length+' · '+L('متبقٍ ','Pending ')+left.length+'</summary>'+
      r.readers.map(x=>'<p>✓ '+esc(x.name)+' · '+esc(new Date(x.at).toLocaleString(A.prefs.lang))+'</p>').join('')+
      '<p>'+esc(left.map(p=>p.name).join(' · '))+'</p></details>'+
      (open&&left.length&&A.prefs.role!=='readonly'?'<form class="row wrap"><select required name="person"><option value="">'+L('اختر اسمك','Select your name')+'</option>'+left.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name+' · '+p.badge)+'</option>').join('')+'</select><button class="btn pri">'+L('أؤكد الاطلاع','Acknowledge')+'</button></form>':'')+
      (open&&publish()?'<button class="btn sm" data-archive>'+L('أرشفة','Archive')+'</button>':'')+'</article>';
  }
  A.views.notices=async host=>{
    const list=(await DB.all('settings')).filter(r=>r.id?.startsWith?.('notice698-')&&Array.isArray(r.readers)).sort((a,b)=>Number(b.urgent)-Number(a.urgent)||b.at-a.at);
    host.innerHTML='<section id="board698"><section class="card"><div class="row wrap"><h2>'+esc(A.t('n_notices'))+'</h2>'+
      (publish()?'<button class="btn pri" data-compose>'+L('تعميم جديد','New notice')+'</button>':'')+'</div><p class="muted">'+L('التعاميم وتأكيدات الاطلاع محفوظة على هذا الجهاز فقط.','Notices and acknowledgements are local to this device.')+'</p>'+
      '<div class="row wrap"><select aria-label="'+L('المناوبة','Shift')+'">'+options()+'</select><label><input type="checkbox"> '+L('الأرشيف والمنتهي','Archived and expired')+'</label></div></section><div class="grid2"></div></section>';
    const root=host.querySelector('#board698'),select=root.querySelector('select'),archive=root.querySelector('input'),grid=root.querySelector('.grid2');
    select.value=A.S.team698||'';archive.checked=!!A.S.archive698;
    function draw(){
      A.S.team698=select.value;A.S.archive698=archive.checked;
      const people=A.staff.read().people;
      grid.innerHTML=list.filter(r=>matches(r,select.value)&&active(r,A.today())!==archive.checked).map(r=>card(r,people)).join('')||'<p>'+L('لا توجد تعاميم في هذا العرض','No notices in this view')+'</p>';
    }
    select.onchange=archive.onchange=draw;
    if(publish())root.querySelector('[data-compose]').onclick=compose;
    async function update(el,closing){
      const key=el.closest('article').dataset.key;
      if(closing&&!confirm(L('أرشفة التعميم؟','Archive notice?')))return;
      try{
        const r=await DB.get('settings',key);
        if(!r||!active(r,A.today())||r.rev!==list.find(x=>x.id===key)?.rev)throw Error('CONFLICT');
        if(closing&&publish())r.archived=Date.now();
        else if(!closing&&A.prefs.role!=='readonly'){
          const p=pending(r,A.staff.read().people).find(x=>x.id===el.elements.person.value);
          if(!p)throw Error('CONFLICT');
          r.readers.push({id:p.id,name:p.name,at:Date.now()});
        }else return;
        await DB.put('settings',r);await A.logAct(closing?'notice-archive':'notice-read',r.title);await A.refresh();
      }catch(err){A.toast(error(err),'bad')}
    }
    grid.onsubmit=e=>{e.preventDefault();update(e.target,false)};
    grid.onclick=e=>{const b=e.target.closest('[data-archive]');if(b)update(b,true)};
    draw();
    if(A.S.notice699){
      const selected=Array.from(grid.children).find(el=>el.dataset.key===A.S.notice699);
      A.S.notice699='';
      if(selected){grid.prepend(selected);selected.style.outline='2px solid #0c9caa';selected.querySelector('details').open=true}
    }
  };
  A.notices={active,matches,pending};
})();