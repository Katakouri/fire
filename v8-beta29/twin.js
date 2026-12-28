'use strict';
// Orthographic projection of local training coordinates. Only XY site centres
// come from the plan. Volumes, roof heights and equipment are illustrative.
const facilityTwin=(()=>{
 const defaults={angle:-.38,tilt:.87,zoom:1,mode:'sector',x:0,y:0,labels:true};
 const liveCamera={...defaults,mode:'all'};
 const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
 function crewCard(r,i){
   if(r?.out)return '';
   const pct=r&&r.nominal?clamp(100*r.pressure/r.nominal,0,100):null;
   return `<div class="crewCard${field?.distress?.person===i?' distress':''}" id="crewCard${i}" dir="ltr" hidden>
     <strong>${ffID(i)} <span id="crewTime${i}"></span></strong>
     <span>${r?baID(i)+' · '+r.pressure+' bar':'SIM · — bar'}</span>
     <small>${field?.distress?.person===i?'MAYDAY':service[i]?t('صيانة','Service'):r?t('للخروج','Exit due'):t('مؤقت تدريبي','Drill timer')}</small>
     <i aria-hidden="true" class="airGauge ${pct===null?'unknown':''}"><i data-pct="${pct??0}"></i></i>
   </div>`;
 }
 function panel(){
   const key=(id,label)=>'<button type="button" data-camera="'+id+'">'+label+'</button>';
   return `<div class="twin" id="atlas">
    <div class="twinBar">${arrived?key('crew',t('الفريق','Crew')+' · '+incidentSite().id):''}${key('sector',t('الخزانات','Tanks'))}${key('all',t('المنشأة','Facility'))}${key('focus',t('تركيز','Focus'))}${key('reset',t('إعادة ضبط','Reset'))}</div>
    <div class="crewScene">
    ${arrived?rows.slice(0,2).map(crewCard).join(''):''}
    <canvas id="twinCanvas" tabindex="0" aria-label="${t('مجسم تدريبي. استخدم الأسهم للتدوير والميل.','Training model. Use arrow keys to rotate and tilt.')}"></canvas></div>
    ${arrived?'<p>'+t('العدّ لموعد الخروج أو نهاية التمرين. الأسطوانة تبيّن آخر ضغط مُدخل فقط.','Timer to scheduled exit or demo end. Cylinder shows the last manual reading only.')+'</p>':''}
    <div class="twinBar" dir="ltr">${key('left','↶')}${key('right','↷')}${key('down','▽')}${key('up','△')}${key('out','−')}${key('in','+')}${key('labels',t('الأسماء','Labels'))}</div>
    <label>${t('الموقع المحدد','Selected site')}<select id="twinSite">${sites.map((v,i)=>'<option value="'+i+'" '+(i===siteIndex?'selected':'')+'>'+v.id+' · '+t(v.a,v.b)+'</option>').join('')}</select></label>
    <p>${t('اسحب للتدوير واضغط على موقع لاختياره. الأبعاد والارتفاعات تقريبية للتدريب فقط.','Drag to orbit and tap a site to select it. Dimensions and heights are illustrative only.')}</p>
    <p class="notice">${t('حالة التمرين','Exercise state')} · ${incidentSite().id} · ${phaseName()} · ${status()}</p>
   </div>`;
 }
 function review(){
   const key=(id,label)=>'<button type="button" data-camera="'+id+'">'+label+'</button>';
   return `<div class="twin" id="atlas">
    <p>${t('مسار محفوظ · حركة توضيحية حسب المسافة، بلا توقيت ميداني','Recorded route · Illustrative movement by distance, no field timing')}</p>
    <canvas id="twinCanvas" tabindex="0" aria-label="${t('مسار الإرسال المحفوظ','Recorded dispatch route')}"></canvas>
    <div class="twinBar" dir="ltr">${key('left','↶')}${key('right','↷')}${key('out','−')}${key('in','+')}${key('reset',t('ضبط الكاميرا','Reset camera'))}</div>
    <label for="routeProgress">${t('نسبة المسافة على المسار','Distance along route')} <output id="routePercent">0%</output></label>
    <input id="routeProgress" dir="ltr" type="range" min="0" max="100" value="0">
    <button type="button" id="runRoute"></button>
   </div>`;
 }
 function mount(record=null){
   const cam=record?{...defaults}:liveCamera;
   if(!record&&field&&!focusTanks&&cam.mode==='sector')frameScene(false,arrived);
   if(!record&&!arrived&&cam.mode==='crew')commandReset();
   function commandReset(){Object.assign(cam,defaults);}
   let moving=false;
   let duration=record?.autoplay||6000;
   let progress=0,started=null;
   function setProgress(value){
     progress=clamp(value,0,100);
     $('routeProgress').value=Math.round(progress);
     $('routePercent').textContent=Math.round(progress)+'%';
     if(progress>=100)started=null;
     $('runRoute').textContent=started!==null?t('إيقاف الحركة','Pause route'):t('تشغيل المسار','Play route');
   }
   if(record){
     if(record.autoplay)started=performance.now();
     setProgress(0);
     $('routeProgress').oninput=e=>{record.manual();duration=6000;started=null;setProgress(+e.target.value);invalidate()};
     $('runRoute').onclick=()=>{
       record.manual();duration=6000;
       if(progress>=100)progress=0;
       started=started===null?performance.now()-duration*progress/100:null;
       setProgress(progress);invalidate();
     };
   }
   const canvas=$('twinCanvas'),root=$('atlas'),c=canvas.getContext('2d',{alpha:false});
   if(!c)throw Error('Canvas unavailable');
   for(const fill of root.querySelectorAll('.airGauge i'))fill.style.height=fill.dataset.pct+'%';
   const nav=root.querySelectorAll('[data-camera]');
   const names={left:t('تدوير يساراً','Rotate left'),right:t('تدوير يميناً','Rotate right'),down:t('خفض زاوية الرؤية','Lower view'),up:t('رفع زاوية الرؤية','Raise view'),in:t('تكبير','Zoom in'),out:t('تصغير','Zoom out')};
   for(const button of nav){
     const id=button.dataset.camera;
     if(names[id]){button.title=names[id];button.setAttribute('aria-label',names[id]);}
     button.onclick=()=>command(id);
   }
   let w,h,dpr,raf=0,last=0,alive=true,drag=null,hits=[],dirty=true,deadlineTimer;
   function size(){
     w=canvas.clientWidth;h=canvas.clientHeight;dpr=Math.min(1.5,window.devicePixelRatio||1);
     canvas.width=Math.max(1,Math.round(w*dpr));canvas.height=Math.max(1,Math.round(h*dpr));invalidate();
   }
   function invalidate(){
     dirty=true;if(!raf&&alive)raf=requestAnimationFrame(paint);
   }
   function paint(now){
     raf=0;if(!alive||!w||!h)return;
     if(dirty||now-last>=65){
       try{
         if(started!==null)setProgress((now-started)*100/duration);
         draw();
       }
       catch(error){console.warn('3D draw unavailable',error);if(record){reviewFallback();return;}wantTwin=false;twinError=true;render();return;}
       last=now;dirty=false;
     }
     if((record?started!==null:(journey||moving)&&!reduced())&&!document.hidden)raf=requestAnimationFrame(paint);
   }
   function command(id){
     if(id==='left'||id==='right')cam.angle+=(id==='left'?-1:1)*Math.PI/8;
     if(id==='up'||id==='down')cam.tilt=clamp(cam.tilt+(id==='up'?.13:-.13),.43,1.38);
     if(id==='in'||id==='out')cam.zoom=clamp(cam.zoom*(id==='in'?1.25:.8),.55,4);
     if(id==='labels')cam.labels=!cam.labels;
     if(['all','sector','focus','crew'].includes(id)){cam.mode=id;cam.zoom=1;}
     if(id==='reset')commandReset();
     invalidate();
   }
   function select(i,event){
     if(!sites[i])return;
     siteIndex=i;material=0;
     if(i>=8)focusTanks=false;
     if(cam.mode==='sector'&&i>=8)cam.mode='focus';
     render();$('twinCanvas')?.focus({preventScroll:true});if(event)mapChoices(i,event);
   }
   if(!record)$('twinSite').onchange=e=>select(+e.target.value);
   canvas.onkeydown=e=>{
     const id=({ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down','+':'in','-':'out',Home:'reset'})[e.key];
     if(id){e.preventDefault();command(id);}
   };
   canvas.onpointerdown=e=>{
     if(drag)return;
     drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:cam.angle,t:cam.tilt,turned:false};
     canvas.setPointerCapture(e.pointerId);
   };
   canvas.onpointermove=e=>{
     if(!drag||drag.id!==e.pointerId)return;
     const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
     if(Math.hypot(dx,dy)<5&&!drag.turned)return;
     drag.turned=true;cam.angle=drag.a+dx*.008;cam.tilt=clamp(drag.t+dy*.005,.43,1.38);invalidate();
   };
   canvas.onpointercancel=canvas.onlostpointercapture=()=>{drag=null};
   canvas.onpointerup=e=>{
     if(!drag||drag.id!==e.pointerId)return;
     const turn=drag.turned;drag=null;if(turn)return;
     const rect=canvas.getBoundingClientRect();
     const hit=hits.map(v=>({...v,d:Math.hypot(v.x-e.clientX+rect.left,v.y-e.clientY+rect.top)})).filter(v=>v.d<v.radius).sort((a,b)=>a.d-b.d)[0];
     if(!record&&hit)select(hit.i,e);
   };
   const visible=()=>{
     if(document.hidden&&started!==null){started=null;setProgress(progress);}
     if(!document.hidden)invalidate();
   };
   function draw(){
     const tankID=record?record.site:field?field.site+1:tank,selectedID=record?record.site-1:siteIndex;
     hits=[];
     for(const b of nav){
       const id=b.dataset.camera;
       if(['sector','all','focus','crew','labels'].includes(id)){
         const on=id==='labels'?cam.labels:id===cam.mode;
         b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));
       }
     }
     c.setTransform(dpr,0,0,dpr,0,0);c.lineJoin='round';c.lineCap='round';
     const ca=Math.cos(cam.angle),sa=Math.sin(cam.angle),st=Math.sin(cam.tilt),ct=Math.cos(cam.tilt);
     const all=cam.mode==='all',focus=cam.mode==='focus',selected=sites[selectedID];
     const r=record?{path:record.path,p:record.path.at(-1)}:route();
     const crew=cam.mode==='crew'&&r;
     const [sx0,sy0]=crew?Drill.xy(r.p):[0,0];
     const target=crew&&field?incidentSite():{x:sx0,y:sy0};
     const [cx,cy]=crew?[(sx0+target.x)/2,(sy0+target.y)/2]:all?[768,432]:focus?[selected.x,selected.y]:[380,334];
     const [sx,sy]=crew?[240+Math.abs(sx0-target.x),240+Math.abs(sy0-target.y)]:all?[1580,920]:focus?[440,390]:[790,700];
     const band=!record&&arrived&&rows.slice(0,2).some(row=>!row?.out)?70:0;
     const k=cam.zoom*Math.min(w/(sx*Math.abs(ca)+sy*Math.abs(sa)),(h-band)/((sy*Math.abs(ca)+sx*Math.abs(sa))*st+100*ct));
     function project(x,y,z=0){
       x-=cx;y-=cy;
       return [w/2+k*(x*ca-y*sa),(h+band)/2+k*((x*sa+y*ca)*st+(36-z)*ct)];
     }
     function line(points,color,width=1,dash=[]){
       c.beginPath();points.forEach(([x,y,z],i)=>{const p=project(x,y,z);if(i)c.lineTo(...p);else c.moveTo(...p)});
       c.strokeStyle=color;c.setLineDash(dash);c.lineWidth=width;c.stroke();c.setLineDash([]);
     }
     function poly(points,color){
       c.beginPath();points.forEach((v,i)=>{const p=project(...v);if(i)c.lineTo(...p);else c.moveTo(...p)});
       c.closePath();c.fillStyle=color;c.fill();
     }
     function pad(x,y,a,b,color,z=0){poly([[x,y,z],[x+a,y,z],[x+a,y+b,z],[x,y+b,z]],color)}
     function disc(x,y,z,r,color,edge){
       c.beginPath();c.ellipse(...project(x,y,z),r*k,r*k*st,0,0,Math.PI*2);
       c.fillStyle=color;c.fill();if(edge){c.lineWidth=Math.max(.7,k);c.strokeStyle=edge;c.stroke();}
     }
     function box(x,y,a,b,height,roof,front='#577082',side='#384d62',z=0){
       const l=x-a/2,r=x+a/2,u=y-b/2,d=y+b/2,X=sa>0?r:l,Y=ca>0?d:u,H=z+height;
       poly([[l,Y,z],[r,Y,z],[r,Y,H],[l,Y,H]],front);
       poly([[X,u,z],[X,d,z],[X,d,H],[X,u,H]],side);
       pad(l,u,a,b,roof,H);
     }
     function drum(x,y,r,height,base=0,metal=true){
       const [X,Y]=project(x,y,base),top=project(x,y,height+base)[1],R=r*k;
       const grad=c.createLinearGradient(X-R,0,X+R,0);
       for(const [p,color] of [[0,'#708698'],[.22,'#e6eff3'],[.48,'#bccad2'],[1,'#486071']])grad.addColorStop(p,color);
       c.fillStyle=grad;c.beginPath();c.moveTo(X-R,top);c.lineTo(X-R,Y);
       c.ellipse(X,Y,R,R*st,0,Math.PI,0,true);c.lineTo(X+R,top);c.fill();
       if(metal)for(const offset of [.18,.84]){
         c.beginPath();c.ellipse(X,top+(Y-top)*offset,R,R*st,0,0,Math.PI);
         c.strokeStyle='#a76638';c.lineWidth=Math.max(1,2*k);c.stroke();
       }
       disc(x,y,base+height,r,'#dae4e6','#577488');
       if(metal){
         disc(x,y,base+height+.5,r*.86,'#b7c7cb','#eff9ff');
         disc(x,y,base+height+1,r*.17,'#758e9f');
       }
     }
     function caption(x,y,z,name,bg='#11243ae8',i=-1){
       const [X,Y]=project(x,y,z);c.font='bold 12px system-ui';c.textAlign='center';c.textBaseline='middle';
       const width=c.measureText(name).width+12;
       c.fillStyle=bg;c.beginPath();c.roundRect(X-width/2,Y-10,width,20,5);c.fill();
       c.fillStyle='white';c.fillText(name,X,Y);
       if(i>=0)hits.push({x:X,y:Y,i,radius:19});
     }
     const bg=c.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#142a3c');bg.addColorStop(1,'#103b51');c.fillStyle=bg;c.fillRect(0,0,w,h);
     for(let y=0;y<864;y+=48)line([[0,y],[1536,y]],'#ffffff0b');
     box(768,328,1536,656,16,'#445664','#213f50','#132d40',-16);
     pad(3,6,1530,645,'#566977');
     for(let i=0;i<8;i++){
       const [x,y]=Drill.tanks[i];pad(x-55,y-52,110,104,'#7d8d91');
       disc(x+10,y+12,0,46,'#17293866');
     }
     const road=(points,width=15)=>{
       line(points,'#95a3a9',width*k+2);line(points,'#263440',width*k);
       line(points,'#ecdcad',Math.max(.5,k),[6,6]);
     };
     for(const path of Object.values(Drill.roads))road(path.map(Drill.xy));
     road([[398,614],[1490,614]]);road([[637,585],[637,614]]);
     for(const x of [822,1355])road([[x,614],[x,38]],13);
     for(const x of [222,231,240,427,434])line([[x,70],[x,588],[435,588]],'#bbc8ce',Math.max(1,4*k));
     if(!record)for(const id of closures)line(Drill.roads[id].map(Drill.xy),'#ff4c46',Math.max(3,k*9),[9,4]);
     if(!record&&blocked)line([[615,602],[658,602]],'#ff4c46',5);
     if(r&&(record||sceneVisible())){
       line(r.path.map(Drill.xy),'#30f3e2',Math.max(2,k*6));
       const [x,y]=Drill.xy(r.p);disc(x,y,1,12,'#25e3d0','#f2ffff');
     }
     const objects=[];
     const add=(x,y,fn)=>objects.push({depth:x*sa+y*ca,fn});
     const heights=[];
     for(const [i,s] of sites.entries()){
       const {x,y,id}=s;
       const code=id.split('-')[0];
       const height=heights[i]=({TK:52,TR:48,MT:65,FL:122,FS:32,E:14,JT:9,LNG:27})[code]||32;
       if(code==='TK'){
         add(x,y,()=>{drum(x,y,43,52);box(x+27,y,7,14,4,'#f29d45','#875837','#62422c',52)});
       }else if(code==='TR'||code==='MT'){
         const large=code==='MT',width=large?370:308;
         pad(x-width/2,y-36,width,72,'#778793');
         for(let n=-2;n<=2;n++){
           const X=x+n*width/5;
           add(X,y,()=>{
             box(X,y,width/5-8,49,15,'#94a9b6');
             drum(X,y,13,n%2?height-16:23,15,false);
             box(X+20,y+6,6,7,height*.8,'#ffad45','#a25932','#7c4c38');
           });
         }
         for(const dy of [-33,33])line([[x-width/2,y+dy,8],[x+width/2,y+dy,8]],'#e7a654',3*k);
       }else if(code==='FL'){
         add(x,y,()=>{drum(x,y,6,116,0,false);disc(x,y,120,7,'#ff7b31')});
       }else if(code==='E'){
         pad(x-13,y-10,26,20,'#d9c79a');
       }else if(code==='JT'){
         add(x,y,()=>{box(x,y-55,20,130,7,'#97a5b2');box(x+98,y,224,24,9,'#b7c3cc')});
       }else if(code==='LNG'){
         add(x,y,()=>{
           box(x,y,244,60,14,'#afc4ce','#992e2e','#682833');
           for(let n=-2;n<=2;n++)drum(x+n*42,y,19,12,14,false);
         });
       }else{
         const station=code==='FS';
         add(x,y,()=>{
           box(x,y,station?152:108,station?40:66,height,station?'#f29a5a':'#bdccd5',station?'#b14a34':'#658499');
           if(station)for(let n=-2;n<=2;n++)box(x+n*28,y+20,20,2,22,'#e8d8bc','#24384b');
           else box(x+15,y,32,26,7,'#e3ebed','#7793a3','#527084',height);
         });
       }
       const [X,Y]=project(x,y,height);
       hits.push({i,x:X,y:Y,radius:Math.max(15,(i<8?42:25)*k)});
     }
     objects.sort((a,b)=>a.depth-b.depth).forEach(o=>o.fn());
     const [tx,ty]=record?Drill.tanks[tankID-1]:incidentXY();
     const [dx,dy]=record?[0,0]:Drill.directions[wind]||[0,0];
     if(!record&&sceneVisible()&&attack.phase!==2){
       const intensity=attack.phase===1?.53:1;
       if(wind!=='U')for(let j=0;j<6;j++)disc(tx-dx*j*13,ty-dy*j*13,78+j*10,12+j*3,'#10192580');
       for(let j=-1;j<=1;j++){
         const [X,Y]=project(tx+17*j,ty,54),a=k*intensity;
         c.fillStyle='#ff5424';c.beginPath();c.moveTo(X-16*a,Y);
         c.quadraticCurveTo(X-23*a,Y-16*a,X-10*dx*a,Y-(j?40:63)*a);
         c.quadraticCurveTo(X+24*a,Y-8*a,X+13*a,Y);c.fill();
         c.fillStyle='#ffce56';c.beginPath();c.arc(X,Y-7*a,10*a,0,7);c.fill();
       }
     }
     const ground=!record&&arrived&&r?Drill.xy(r.p):Drill.xy(Drill.depot);
     const engine=record?Drill.position(record.path,Drill.length(record.path)*progress/(100*Drill.speed)):journey&&!reduced()?field?fieldPoint(performance.now()):Drill.position(journey.path,performance.now()-journey.start):{x:ground[0],y:ground[1]};
     if(!record&&field)field.units.slice(1).forEach((u,i)=>{
       const p=fieldPoint(reduced()?0:performance.now(),i+1);
       if(arrived){
         p.y+=(p.y<100?1:-1)*(i+1)*35;
         line([[p.x,p.y,5],[engine.x,engine.y,5]],'#98ddff',2,[5,3]);
       }
       box(p.x,p.y,46,22,19,'#5cb9ec','#226898','#154671');
       box(p.x+13,p.y,14,23,9,'#e3fafb','#18314b','#284567',9);
       caption(p.x,p.y,41,field.rescue===u?'RIT '+fleet[u].id:fleet[u].id,field.rescue===u?'#94244f':'#145788');
     });
     const {x:ex,y:ey}=engine;
     box(ex,ey,48,23,20,'#ff6447','#c8332c','#8a2c26');
     box(ex+14,ey,14,24,9,'#d2e7ef','#203d4e','#15304a',9);
     box(ex-6,ey,21,12,2,'#c6d1d7','#70828f','#70828f',20);
     if(!record&&showWater)for(const [i,[x,y]] of [[397,310],[228,613]].entries()){
       drum(x,y,7,17);caption(x,y,38,'H'+(i+1),'#0666a2');
     }
     if(cam.labels&&!crew)for(const [i,s] of sites.entries()){
       if(i===selectedID||i===tankID-1||s.id.startsWith('E-'))continue;
       if(k<.45&&![0,8,13,18,29].includes(i))continue;
       if(k<.75&&s.id.startsWith('FL-')&&i!==15)continue;
       if(i<8||all||focus||i===18)caption(s.x,s.y,heights[i]+10,s.id,undefined,i);
     }
     if(selectedID!==tankID-1){
       const {x,y,id}=selected;
       disc(x,y,heights[selectedID]+1,selectedID<8?46:19,'#ffb74844','#ffca56');
       caption(x,y,heights[selectedID]+26,id,'#985300',selectedID);
     }
     if(!crew)caption(tx,ty,54,sites[tankID-1].id,!record&&!sceneVisible()?'#11243a':record?'#985300':attack.phase===2?'#147567':'#ae3025',tankID-1);
     caption(ex,ey,42,record?(record.unit||t('مسار','Route')):'FE-01','#a73125');
     moving=false;
     const cards=[];
     if(!record&&arrived)for(let i=0;i<2;i++){
       if(rows[i]?.out)continue;
       const card=$('crewCard'+i),on=assignments[i],moved=attack.moved[i];
       const now=trainingNow(),ease=n=>1-(1-clamp(n,0,1))**2;
       const walk=reduced()?1:ease((now-demoStart)/1250);
       const step=!moved||reduced()?1:ease((now-moved)/850);
       const reach=on?step:1-step,walking=walk<1||step<1;
       moving=moving||walking;
       const [a,b,d]=crewOffset(i,ex,ey,tx,ty,dx,dy);
       const x=ex+(a-dx*d*reach)*walk,y=ey+(b-dy*d*reach)*walk;
       const color=i?'#78deff':'#ffcb54';
       const size=clamp(1.05/k,.8,2.2);
       const point=(u,v,z)=>[x+size*u,y+size*v,size*z];
       const nozzle=point(-dx*9,-dy*9,16);
       if(on||reach>0){
         const mid=[ex+(x-ex)*.4+(i?9:-9),ey+(y-ey)*.6+7,2];
         const hose=[[ex,ey,4],mid,[x,y,2],nozzle];
         line(hose,'#102335',6);line(hose,color,3);
       }
       const flow=!!spraying(i);
       if(flow){
         const jet=Array.from({length:13},(_,j)=>{
           const f=j/12;
           return nozzle.map((v,n)=>v+([tx,ty,55][n]-v)*f+(n===2?120*f*(1-f):0));
         });
         line(jet,'#167db9',5);line(jet,'#cefaff',2);
       }
       const stride=walking?Math.sin((now-demoStart)*.019)*4:0;
       disc(x,y,1,10*size,'#051a3080');
       for(const side of [-1,1]){
         const foot=point(side*4-dx*stride*side,-dy*stride*side,1);
         line([foot,point(side*3,0,11)],'#102333',Math.max(3,4*k*size));
         line([point(side*5,0,18),on?nozzle:point(side*7,0,11)],'#ff983a',Math.max(3,4*k*size));
       }
       box(x,y,11*size,9*size,11*size,'#ffbd44','#ea762c','#d35a21',9*size);
       box(x,y,12*size,10*size,2*size,'#f5ff96','#f5ff96','#f5ff96',12*size);
       drum(x+dx*6*size,y+dy*6*size,3*size,11*size,9*size,false);
       disc(x,y,22*size,6*size,'#112335');
       disc(x,y,25*size,8*size,color,'#142534');
       disc(x,y,27*size,6*size,color);
       const [X,Y]=project(x,y,28*size);
       card.hidden=X<0||X>w||Y<0||Y>h;
       card.dataset.motion=walking?'walking':'still';
       card.dataset.flow=String(flow);
       card.dataset.hose=String(on);
       if(!card.hidden)cards.push({card,X,Y,color});
     }
     // Keep the two labels apart even when both responders project onto one point.
     cards.sort((a,b)=>a.X-b.X);
     cards.forEach(({card,X,Y,color},j)=>{
       const width=Math.min(145,(w-12)/2);
       const left=cards.length===2?4+j*(w-8-width):clamp(X-width/2,4,w-width-4);
       card.style.left=left+'px';card.style.width=width+'px';
       c.beginPath();c.moveTo(left+width/2,63);c.lineTo(X,Y);
       c.strokeStyle='#031728ba';c.lineWidth=3;c.stroke();
       c.strokeStyle=color;c.lineWidth=1.4;c.stroke();
     });
     if(!record)for(const m of edits.markers)caption(m.x,m.y,10,'M'+m.id,'#026c77');
     // North and wind vectors use the same orientation as the projected roads.
     function pointer(x,y,vx,vy,color,name){
       const angle=Math.atan2((vx*sa+vy*ca)*st,vx*ca-vy*sa);
       c.save();c.translate(x,y);c.fillStyle='#081b30eb';c.beginPath();c.arc(0,0,22,0,7);c.fill();
       c.fillStyle=color;c.font='bold 12px system-ui';c.fillText(name,0,0);
       if(vx||vy){c.rotate(angle);c.beginPath();c.moveTo(21,0);c.lineTo(10,-5);c.lineTo(10,5);c.fill();}
       c.restore();
     }
     pointer(w-30,band+30,0,-1,'#f3fbff','N');
     if(!record)pointer(w-30,band+80,-dx,-dy,'#ffb13b',wind==='U'?'?':'↝');
     canvas.dataset.status=record?'TK-0'+tankID:status();
     if(record)canvas.dataset.position=ex+','+ey;
   }
   const observer=new ResizeObserver(size);observer.observe(canvas);
   document.addEventListener('visibilitychange',visible);
   size();
   // A stream can expire without a UI action. Static scenes need no redraw.
   const streams=()=>Number(!!spraying(0))+2*Number(!!spraying(1));
   let active=!record&&arrived&&streams();
   if(active)deadlineTimer=setInterval(()=>{
     if(document.hidden)return;
     const next=streams();
     if(next!==active){active=next;invalidate();}
     if(!active)clearInterval(deadlineTimer);
   },1000);
   return ()=>{alive=false;observer.disconnect();cancelAnimationFrame(raf);clearInterval(deadlineTimer);document.removeEventListener('visibilitychange',visible)};
 }
 function frameScene(sector,close=false){
   Object.assign(liveCamera,defaults,{mode:close?'crew':sector?'sector':'all'});
 }
 return {panel,review,mount,frameScene};
})();
