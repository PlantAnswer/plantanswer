'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const ico=(id)=>'<svg aria-hidden="true"><use href="#i-'+id+'"/></svg>';
const clamp=(a,l,h)=>Math.min(h,Math.max(l,a)), mix=(a,b,u)=>a+(b-a)*u;
const slide=(a,b,u)=>a+((b-a+5400+180)%360-180)*u;
const wrap=(angle)=>(angle%360+360)%360;
const stage=$('#stage'),canvas=$('#paths'),ctx=canvas.getContext('2d');
const icons=[
 'M10 3v7l-3 3m7-10v7l3 3M9 6C7 5 4 9 3 12c-2 6-1 10 2 9l4-2c2-1 2-2 2-4v-4M15 6c2-1 5 3 6 6 2 6 1 10-2 9l-4-2c-2-1-2-2-2-4v-4',
 'M6 18q-3 1-3-2V7Q3 3 7 4q2-2 5 0 3-2 5 0 4-1 4 3v9q0 3-3 3h-5v3M6 21v-6q2-1 1-4V8h10v7h-4q-4 0-4 4v3M3 9h3m-3 4h3m12-2h3m-3 4h3M9 4v3m4-3v3',
 'M10 2v5q0 3-3 5t-4 6v3h3q0-4 2-4c2 0 3 4 8 2 6-2 7-10 3-13-3-2-5 2-6 1V2M18 10q1 4-3 6',
 'M6 5c-3 3-3 12 .5 14 4.5 3 7-4 10-6 5-4 4-9-1-10-3-.5-7 0-9.5 2ZM8 17q1-4 6-7l1-3m-1 3 4-1m-9 5 3 1',
 'M10 7V4q3-3 6 0l1 4m-6-4V1m3 2V1m3 3 2-2M8 7Q4 6 4 13q1 7 12 9 5-6 3-11l2-3-1-2q-5 0-7 5-2-3-5-4Zm5 4-3 3m2-1 1 4M7 7l-1-4',
 'M4 6q0-2 2-2h10a4 4 0 0 1 0 8h-3m-1-4H6q-4 0-4 4t4 4h3m3 0h5q4 0 4-4M6 12h3m7-4h-1M5 20h11q4 0 4-4M9 4q0-2 3-2m0 18v2',
 'M5 2Q3 6 6 10m13-8q2 4-1 8M9 21v-2c-5-1-7-6-4-9 4-4 11-4 14 0 3 3 1 8-4 9v2m-7-9q-1 3 2 4',
 'M8 4C2 2 0 16 5 17c3 1 6-1 4-5q-1-2 1-3c2-1 1-4-2-5Zm8 0c6-2 8 12 3 13-3 1-6-1-4-5q1-2-1-3c-2-1-1-4 2-5ZM8 11q4 0 3 10m5-10q-4 0-3 10',
 'M12 21C1 14 1 9 4 6q4-4 8 1 4-5 8-1c3 3 3 8-8 15ZM8 11q-2 2 4 6 6-4 4-6-1-2-4 0-3-2-4 0Z',
 'M3 5q9-6 18 0M4 8q8 4 16 0m-16 4q8 4 16 0m-15 4q7 3 14 0m-12 4q5 3 10 0M12 4v15',
 'M13 2v6c0 3 6 4 4 9-2 6-11 6-11 0 0-4 4-5 4-9V2m3 6 5-4m-7 16q4-1 3-4',
 'M3 8q0-3 8-4 6-1 11 4-2 6-8 6c-4 0-6 4-10 5Q1 15 3 8Zm9-4q-2 5 1 9m-2-4-4 3'
];
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
let model, active,selected=-1, W=0,H=0,R=1,scale=1, full=1, t=0, play=!reduced,follow=false,spin=false,all=false,tags=true, speed=1;
let cam={yaw:0,pitch:6,zoom:1,o:[0,8.46,.13],x:0,y:0}, tween,dirty=true,dynamic=true,paths=[],buttons=[],hits=[],clock=0,turn=0,near=-1;
let gesture=new Map(),drag=null,scrub=false,prevTime=0;
const pressed=(el,f)=>el.setAttribute('aria-pressed',String(!!f));
const showIcons=()=>{$('#choices').innerHTML=atlas.map((a,i)=>'<button class="entry" style="--tint:'+a.ink+'" data-channel="'+i+'"><svg class="organ" viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[i]+'"/></svg><strong>'+a.name+'</strong><small>'+a.id+'</small></button>').join('')};
showIcons();
function dialArt(){
 let r='<svg viewBox="-300 -300 600 600" fill="none" stroke="#a88f5b"><g stroke-width=".7"><circle r="282" opacity=".5"/><circle r="252" opacity=".42" stroke-dasharray="1.25 5"/><circle r="216" opacity=".18"/>';
 for(let i=0;i<180;i++){let a=i*2,len=i%15===0?17:i%5===0?11:5;r+='<path opacity="'+(i%5===0?.63:.42)+'" d="M0 -282v'+len+'" transform="rotate('+a+')"/>'}
 for(let j=0;j<4;j++)r+='<path d="M0 -295 4 -282 0 -269 -4 -282Z" fill="#b1965c" stroke="none" transform="rotate('+90*j+')"/>';
 $('#dial').innerHTML=r+'</g></svg>'
}
dialArt();
function setPlay(on){
 play=on;const b=$('#play');b.innerHTML=ico(on?'pause':'play');
 b.title=on?'暫停循行':'播放循行';b.setAttribute('aria-label',b.title);
 if(play&&t>=.9999)t=0;
 if(on&&selected>=0){const p=t;clearFocus();t=p;goHome()}
 dynamic=true;
}
function setSpin(on){
 spin=on;pressed($('#spin'),on);if(on){setFollow(false);tween=null;turn=0}
 dirty=true;
}
function setFollow(on){
 follow=on;pressed($('#follow'),on);
 if(on){clearFocus();setSpin(false);tween=null;setPlay(true);turn=0}
 dirty=true;
}
function defaultCam(y=active.yaw,p=active.pitch){
 return {yaw:y,pitch:p,zoom:1,x:0,y:0,o:[0,8.46,.13]}
}
function go(v,ms=710){
 tween={from:{...cam},to:v,ms:reduced?1:ms,start:performance.now()};dirty=true;
}
function interpolate(a,b,u){
 return {yaw:slide(a.yaw,b.yaw,u),pitch:mix(a.pitch,b.pitch,u),zoom:mix(a.zoom,b.zoom,u),o:a.o.map((x,i)=>mix(x,b.o[i],u)),x:mix(a.x,b.x,u),y:mix(a.y,b.y,u)}
}
function shareLocation(fragment){try{history.replaceState(null,'','#'+fragment)}catch(e){}}
function clearFocus(){
 if(selected>=0 && active)shareLocation(active.id);
 selected=-1;$('#reading').hidden=true;$('.rotate-note').hidden=false;
 $$('.pointrow, #quick button').forEach(b=>pressed(b,false));dynamic=true;
}
function goHome(y=active.yaw,p=active.pitch){
 clearFocus();setSpin(false);setFollow(false);go(defaultCam(y,p))
}
function choose(index,initial=false){
 const a=active=atlas[index];clearFocus();setSpin(false);setFollow(false);t=0;near=-1;turn=0;
 document.documentElement.style.setProperty('--tint',a.ink);
 $('#title').textContent=a.name;$('#eng').textContent=a.en+' meridian';
 $('#picker span').textContent=a.name;$('#picker small').textContent=a.id;
 $('#polarity').textContent=a.name[0]+(a.name.includes('陰')?'三陰經':'三陽經');
 $('#count').textContent='單側 '+a.count+' 穴';
 $('#copy').textContent=a.description;
 $$('.entry').forEach((b,k)=>pressed(b,k===index));
 $('#points').innerHTML=a.pts.map(q=>'<button class="pointrow" data-k="'+q.k+'"><i></i><div><b>'+q.title+'</b><small>'+q.code+'</small><span>'+q.where+'</span></div>'+ico('zoom')+'</button>').join('');
 $('#labels').innerHTML=a.pts.map(q=>'<button class="tag" data-k="'+q.k+'" style="visibility:hidden"><b>'+q.title+'</b><small>'+q.code+'</small></button>').join('');
 buttons=$$('.tag').map((el,k)=>({el,k,w:el.offsetWidth,h:el.offsetHeight}));
 $('#quick').innerHTML=a.pts.map(q=>'<button data-k="'+q.k+'">'+q.title+'</button>').join('');
 $('#ticks').innerHTML=a.pts.map(q=>'<i style="left:'+(q.t*100)+'%"></i>').join('');
 if(initial)cam=defaultCam();else go(defaultCam(),820);
 if(!initial)shareLocation(a.id);
 setPlay(!reduced);dynamic=dirty=true;
}
function pointSelect(k,side=1){
 const q=active.pts[k];if(!q)return;
 if(selected===k){goHome();return}
 setPlay(false);setSpin(false);setFollow(false);selected=k;t=q.t;shareLocation(q.code);
 let o=active.path[q.idx].slice(0,3);o[0]*=side;
 const zoom=(q.code==='KI1'||q.code==='PC8'||q.code==='HT8'||q.code==='LR3'||q.code==='LI4'||q.code==='PC9')?5.6:(o[1]>15||o[1]<1||Math.abs(o[0])>3?4.65:3.24);
 go({yaw:q.y*side,pitch:q.p,zoom,o,x:0,y:-.036*H},840);
 $('#reading').hidden=false;$('#reading strong').textContent=q.title+' · '+q.code;
 $('#reading span').textContent=q.where;$('.rotate-note').hidden=true;
 $$('.pointrow, #quick button').forEach((b,i)=>pressed(b,k===(i%5)));dynamic=true;
}
function sample(){
 let l=0,r=active.length.length-1;
 while(r-l>1){const i=(l+r)>>1;if(active.length[i]<t)l=i;else r=i}
 const f=clamp((t-active.length[l])/Math.max(.000001,active.length[r]-active.length[l]),0,1);
 const here=active.path[l].map((v,i)=>mix(v,active.path[r][i],f));
 return {here,l,f};
}
function resize(){
 if(!model)return;
 W=stage.clientWidth;H=stage.clientHeight;
 if(!W||!H)return;
 R=Math.min(2.5,Math.max(1.5,window.devicePixelRatio||1),Math.sqrt(2350000/(W*H)));
 canvas.width=Math.round(W*R);canvas.height=Math.round(H*R);ctx.setTransform(R,0,0,R,0,0);
 model.setSize(W,H,R);
 full=Math.min(H/18.18,W/10.42);
 $('#dial').style.width=Math.min(W*.945,H*.89)+'px';
 buttons.forEach(b=>{b.w=b.el.offsetWidth;b.h=b.el.offsetHeight});
 dirty=dynamic=true;
}
function projectLines(){
 paths=[];hits=[];
 for(let a of (all?atlas.filter(q=>q!==active).concat([active]):[active])){
  for(let part of a.side?[a.side,a.path]:[a.path])for(let side of [-1,1]){
   let pts=part.map(q=>model.at(q,side));
   let line=new Path2D(),ghost=new Path2D();
   pts.forEach((v,i)=>{
    let path=v.on?line:ghost;
    if(!i||v.on!==pts[i-1].on){path.moveTo(v.x,v.y);if(i)(v.on?ghost:line).lineTo(v.x,v.y)}
    else path.lineTo(v.x,v.y);
   });
   const isMain=part===a.path&&a===active;
   if(isMain)a.pts.forEach(q=>hits.push({...pts[q.idx],k:q.k,side}));
   paths.push({a,pts,line,ghost,side,isMain})
  }
 }
}
function circle(x,y,r,color,edge,width=1){
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
 if(color){ctx.fillStyle=color;ctx.fill()}
 if(edge){ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke()}
}
function stroke(path,color,width,dash=[]){
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke(path);ctx.setLineDash([]);
}
function glow(p,size,filled){
 const {x,y}=p;
 let g=ctx.createRadialGradient(x,y,.4,x,y,size);
 g.addColorStop(0,'#fffdd6');g.addColorStop(.18,'#ffe282eb');g.addColorStop(.42,'#ffae2ba1');g.addColorStop(1,'#ff9d0c00');
 ctx.globalAlpha=filled?1:.62;circle(x,y,size,g);
 circle(x,y,4.9,'#fff9c2','#ba6a0b',1);circle(x,y,2.8,'#fffef5');
 ctx.globalAlpha=1;
}
function drawLines(pos,now){
 ctx.clearRect(0,0,W,H);ctx.lineCap='round';ctx.lineJoin='round';
 const lw=clamp(1.04+scale*.028,1.63,4.1);
 for(const {a,pts,line,ghost,isMain,side} of paths){
   if(a!==active){stroke(line,a.ink+'ac',lw*.65);continue}
   const tint=a.ink;
   if(selected<0)stroke(ghost,tint+'65',lw*.69,[2,4]);
   stroke(line,'#fff9e3b5',lw+1.85);stroke(line,tint+'ee',lw);
   if(!isMain)continue;
   const tail=new Path2D();
   let start= Math.max(0,pos.l-Math.ceil(35/Math.max(.48,cam.zoom)));
   for(let i=start;i<=pos.l;i++){
     const {x,y,on}=pts[i];if(!on||i===start)tail.moveTo(x,y);else tail.lineTo(x,y)
   }
   stroke(tail,'#ed8f26b3',lw*.97);
   for(const q of a.pts){
     const v=pts[q.idx];
     if(!v.on||v.outer)continue;
     const rad=(selected===q.k?6.1:W<440?3.65:4.5);
     circle(v.x,v.y,rad,'#fff6d8',tint,1.4);
     circle(v.x,v.y,rad*.51,tint);
   }
 }
 if(selected>=0){
   for(const p of hits.filter(q=>q.k===selected&&!q.outer&&q.on)){
     circle(p.x,p.y,16,active.ink+'25',active.ink,1.2);
     circle(p.x,p.y,7.4,'#fff9db',active.ink,1.8);circle(p.x,p.y,3.95,active.ink)
   }
 }else{
   for(let s of [-1,1]){
    let p=model.at(pos.here,s);if(p.outer)continue;
    let pulse=reduced||!play?.4:(Math.sin(now*.005)+1)*.5;
    circle(p.x,p.y,8.5+pulse*6,null,'#aa580e98',1);
    glow(p,16+pulse*6,p.on)
   }
 }
 placeLabels();
}

function placeLabels(){
 const used=[];
 const busy=[{x:W-48,y:H*.97-129,w:48,h:139},{x:0,y:H-39,w:W<480?100:158,h:40}];
 const order=selected>=0?[selected]:[0,4,2,1,3];
 const isMobile=W<480;
 const hide=new Set(buttons);
 if(tags)for(let k of order){
   let b=buttons[k],candidates=hits.filter(p=>p.k===k&&p.on&&!p.outer);
   if(selected>=0) candidates=hits.filter(p=>p.k===k&&!p.outer&&Math.abs(p.x-W/2)<W*.25&&p.on);
   const sidePref=[-1,1,-1,1,-1][k];
   if(!candidates.length)continue;
   let winner=null,min=Infinity;
   for(let p of candidates){
     for(let sign of [-1,1]){
       const signX=p.x>W/2?1:-1;
       const far=Math.abs(p.x-W/2)>W*.17;
       const rad=Math.min(W*.294,full*3.8);
       const desired=sign===1?Math.max(p.x+32,W*.5+rad):Math.min(p.x-b.w-32,W*.5-rad-b.w);
       const x=clamp(desired,5,Math.max(6,W-b.w-6));
       if((sign===1?x-p.x:p.x-x-b.w)<(isMobile?-12:5))continue;
       if(far&&sign!==signX&&selected<0)continue;
       for(let shift of [-19,20,-44,46,-69,70,-103,104]){
         const y=clamp(p.y+shift-b.h+4,3,H-b.h-5);
         const diff=Math.abs(y+b.h-4-p.y);
         if(used.concat(busy).some(box=>x<box.x+box.w+4&&x+b.w+4>box.x&&y<box.y+box.h+4&&y+b.h+4>box.y))continue;
         const score=(sign!==sidePref?22:0)+(sign!==signX?far?196:51:0)+Math.abs(desired-x)*.4+Math.abs(shift)*.55+(shift>0?5:0)+Math.max(0,10-diff)+Math.abs(p.x-(x+b.w/2))*.05;
         if(score<min){min=score;winner={p,x,y,sign,w:b.w,h:b.h}}
       }
     }
   }
   if(!winner)continue;
   used.push(winner);hide.delete(b);
   const {x,y,w,h,sign,p}=winner;
   const end=sign>0?x:x+w, far=sign>0?x+w:x;
   const ey=y+h-3;
   const dx=(end-p.x),dy=(ey-p.y);
   const con=new Path2D();let elbow=end;
   if(Math.abs(dx)>Math.abs(dy)+3)elbow=p.x+Math.sign(dx)*Math.abs(dy);
   let angle=Math.atan2(dy,elbow-p.x);
   con.moveTo(p.x+Math.cos(angle)*6,p.y+Math.sin(angle)*6);
   con.lineTo(elbow,ey);con.lineTo(far,ey);
   stroke(con,'#fffdf2ce',2.4);stroke(con,active.ink+'ae',.94);
   const tr='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)';
   if(b.el.style.transform!==tr)b.el.style.transform=tr;
   b.el.style.visibility='visible';b.el.dataset.side=p.side;b.el.classList.toggle('current',near===b.k||selected===b.k);
 }
 hide.forEach(b=>b.el.style.visibility='hidden');
}
function updatePlayer(){
 let k=0;for(let j=1;j<active.pts.length;j++)if(t>=(active.pts[j].t+active.pts[j-1].t)/2)k=j;
 if(k!==near){near=k;$$('.pointrow, #quick button').forEach((b,i)=>b.classList.toggle('is',i%5===near))}
 const q=active.pts[k],txt=(selected>=0?'定位':play?'循行':'暫停')+' · '+q.title;
 const timer=s=>'0:'+String(Math.floor(s)).padStart(2,'0');
 const tm=timer(active.duration*t)+' / '+timer(active.duration);
 if($('#moment').textContent!==tm)$('#moment').textContent=tm;
 if($('#place').textContent!==txt){$('#place').textContent=txt;$('#time').setAttribute('aria-valuetext',active.name+q.title+'附近')}
 $('.line').style.setProperty('--pct',(t*100)+'%');
 if(!scrub)$('#time').value=Math.round(t*1000);
}
function trackTo(pos,dt){
 let k=0;
 while(k<3&&active.pts[k+1].t<t)k++;
 const q=active.pts[k],v=active.pts[k+1],pct=clamp((t-q.t)/(v.t-q.t),0,1);
 let y=slide(q.y,v.y,pct),p=mix(q.p,v.p,pct);
 const n=pos.here;
 const normalAngle=Math.atan2(n[3],n[5])*180/Math.PI;
 y=slide(y,normalAngle,Math.abs(n[4])>.8?.035:.36);
 p=clamp(mix(p,Math.asin(clamp(n[4],-1,1))*180/Math.PI,.25),-82,72);
 const dest={yaw:y,pitch:p,zoom:2.25,o:n.slice(0,3),x:0,y:0};
 cam=interpolate(cam,dest,scrub?1:1-Math.exp(-dt*5.1));dirty=true;
}
function syncPose(){
 const mobile=matchMedia('(max-width:640px)').matches;
 scale=full*cam.zoom;
 model.pose(cam.yaw,cam.pitch,scale,W*.5+cam.x,H*.498+cam.y,cam.o);model.nearFoot=cam.o[1]<1.12&&cam.pitch< -38&&cam.zoom>3.1;
 model.render();
 projectLines();
 const u=wrap(cam.yaw);
 $('#dial').style.opacity=String(.88*clamp(2.08-cam.zoom,0,1));
 $('.pedestal').style.opacity=String(clamp(2-cam.zoom,0,1)*clamp((24-Math.abs(cam.pitch))/12,0,1));
 $$('.views [data-view]').forEach(b=>pressed(b,!spin&&Math.abs(((u-Number(b.dataset.view)+540)%360)-180)<13&&Math.abs(cam.pitch)<26&&cam.zoom<1.1));
 if(mobile&&cam.zoom>1.12||follow) $('.rotate-note').hidden=true;
 else if(selected<0)$('.rotate-note').hidden=false;
 dirty=false;dynamic=true;
}
function tick(now){
 requestAnimationFrame(tick);
 if(!model||!W||!active)return;
 const dt=Math.min(.075,(now-(prevTime||now))/1000);prevTime=now;
 if($('#help').open||document.body.classList.contains('choosing')||document.hidden)return;
 if(cast.open){renderCast(dt);return}
 if(play&&!scrub){
  clock+=dt;
  if(t<1)t=Math.min(1,t+dt*speed/active.duration);
  else if(clock>1.3){t=0;clock=0}
  if(t<1)clock=0;dynamic=true;
 }
 const pos=sample();
 if(tween){
   const v=clamp((now-tween.start)/tween.ms,0,1);
   cam=interpolate(tween.from,tween.to,v*v*(3-2*v));dirty=true;
   if(v>=1)tween=null
 }else if(spin){cam.yaw=wrap(cam.yaw+dt*18);dirty=true}
 else if(follow&&(play||scrub||dynamic))trackTo(pos,dt);
 else if(Math.abs(turn)>.7){
  cam.yaw=wrap(cam.yaw+turn*dt);turn*=Math.exp(-6.4*dt);dirty=true
 }
 if(dirty)syncPose();
 if(dynamic){updatePlayer();drawLines(pos,now);dynamic=false}
}
function zoomBy(r,ox=0,oy=0){
 setSpin(false);setFollow(false);turn=0;
 const next=clamp(cam.zoom*r,.76,8.25),f=next/cam.zoom;
 cam.x=(cam.x-ox)*f+ox;cam.y=(cam.y-oy)*f+oy;cam.zoom=next;
 const limx=W*.25+full*4*cam.zoom,limy=H*.2+full*7.3*cam.zoom;
 cam.x=clamp(cam.x,-limx,limx);cam.y=clamp(cam.y,-limy,limy);dirty=true;
}
function manual(){setSpin(false);setFollow(false);turn=0;tween=null}
function pointFrom(e){let r=stage.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
function pinchState(){
 let [a,b]=Array.from(gesture.values());return {d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),x:(a.x+b.x)/2,y:(a.y+b.y)/2}
}
stage.addEventListener('pointerdown',e=>{
 if(e.target.closest('button,#reading,.tools')||e.button!==0)return;
 e.preventDefault();manual();stage.setPointerCapture(e.pointerId);
 const p=pointFrom(e);
 gesture.set(e.pointerId,p);
 drag={start:p,date:performance.now(),moved:gesture.size>1,lastVelocity:0,pan:e.shiftKey};stage.classList.add('dragging')
});
stage.addEventListener('pointermove',e=>{
 if(!gesture.has(e.pointerId)||!drag)return;
 const p=pointFrom(e),prev=gesture.get(e.pointerId);
 const dx=p.x-prev.x,dy=p.y-prev.y;
 const first=gesture.size>=2?pinchState():null;
 gesture.set(e.pointerId,p);
 if(first){
   const after=pinchState();drag.moved=true;
   zoomBy(after.d/first.d,first.x-W/2,first.y-H/2);cam.x+=after.x-first.x;cam.y+=after.y-first.y;
 }else{
   if(Math.hypot(p.x-drag.start.x,p.y-drag.start.y)>4)drag.moved=true;
   const now=performance.now(),diff=Math.max(10,now-drag.date);
   if(drag.pan){cam.x+=dx;cam.y+=dy;zoomBy(1)}
   else if(drag.moved){
     let delta=-dx*255/Math.max(300,W);
     cam.yaw=wrap(cam.yaw+delta);cam.pitch=clamp(cam.pitch+dy*164/H,-89,89);
     drag.lastVelocity=clamp(delta*1000/diff,-180,180)
   }
   drag.date=now;
 }
 dirty=true;
});
function endDrag(e){
 if(!gesture.has(e.pointerId))return;
 gesture.delete(e.pointerId);
 if(gesture.size){drag.lastVelocity=0;drag.moved=true;return}
 stage.classList.remove('dragging');
 if(!drag)return;
 if(!drag.moved&&e.type==='pointerup'){
  const p=pointFrom(e),good=hits.filter(v=>v.on&&Math.hypot(v.x-p.x,v.y-p.y)<19).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
  if(good)pointSelect(good.k,good.side)
 }else if(!reduced&&performance.now()-drag.date<75&&e.type==='pointerup')turn=drag.lastVelocity*.56;
 drag=null;
}
for(let ev of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(ev,endDrag);
stage.addEventListener('wheel',e=>{
 e.preventDefault();manual();let p=pointFrom(e);zoomBy(Math.exp(-clamp(e.deltaY,-160,160)*.00175),p.x-W/2,p.y-H/2);
},{passive:false});
stage.addEventListener('dblclick',e=>{if(!e.target.closest('button'))goHome()});
function showPicker(visible){
 document.body.classList.toggle('choosing',visible);$('#picker').setAttribute('aria-expanded',visible);
 if(visible){$('#directory').setAttribute('role','dialog');$('#directory').setAttribute('aria-modal','true');$('.entry[aria-pressed=true]').focus()}
 else{$('#directory').removeAttribute('role');$('#directory').removeAttribute('aria-modal');$('#picker').focus({preventScroll:true})}
}
$('#picker').onclick=()=>showPicker(true);
$('#cover').onclick=$('.close-picker').onclick=()=>showPicker(false);
$('#choices').onclick=e=>{const b=e.target.closest('.entry');if(!b)return;
 if(document.body.classList.contains('choosing'))showPicker(false);
 choose(+b.dataset.channel)
};
$('#points').onclick=e=>{const b=e.target.closest('.pointrow');if(!b)return;
 pointSelect(+b.dataset.k);
 if(matchMedia('(max-width:960px)').matches)$('#viewer').scrollIntoView({block:'start',behavior:reduced?'instant':'smooth'});
};
$('#quick').onclick=e=>{const b=e.target.closest('button');if(b)pointSelect(+b.dataset.k)};
$('#labels').onclick=e=>{const b=e.target.closest('.tag');if(b)pointSelect(+b.dataset.k,Number(b.dataset.side))};
$('#reading button').onclick=()=>goHome();
$('.views').onclick=e=>{const b=e.target.closest('[data-view]');if(b)goHome(+b.dataset.view,6)};
$('#spin').onclick=()=>setSpin(!spin);
$('#play').onclick=()=>setPlay(!play);
$('#follow').onclick=()=>setFollow(!follow);
$('#all').onclick=()=>{all=!all;pressed($('#all'),all);dirty=true};
$('#tags').onclick=()=>{tags=!tags;pressed($('#tags'),tags);dynamic=true};
$('#speed').onclick=()=>{speed=({1:1.5,1.5:2,2:.5,.5:1})[speed];$('#speed').textContent=speed+'×';$('#speed').setAttribute('aria-label','播放速度 '+speed+' 倍')};
$('#time').oninput=e=>{
 if(selected>=0){clearFocus();go(defaultCam())}
 t=+e.target.value/1000;clock=0;dynamic=true
};
$('#time').onpointerdown=()=>scrub=true;
for(let ev of ['pointerup','pointercancel','change'])window.addEventListener(ev,()=>scrub=false);
$('#next').onclick=()=>choose((active.number+1)%atlas.length);
$('#plus').onclick=()=>{manual();zoomBy(1.32)};
$('#minus').onclick=()=>{manual();zoomBy(1/1.32)};
$('#origin').onclick=()=>goHome();
$('#guide').onclick=()=>$('#help').showModal();
$('#dismiss').onclick=()=>$('#help').close();
$('#help').onclick=e=>{if(e.target===$('#help')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()}};
$('#focus').onclick=()=>{
 const on=document.body.classList.toggle('focused');const b=$('#focus');
 pressed(b,on);b.innerHTML=ico(on?'exit':'focus')+'<span>'+(on?'離開專注':'專注模式')+'</span>';b.setAttribute('aria-label',on?'離開專注':'專注模式');
 window.scrollTo(0,0);resize();
};
window.addEventListener('keydown',e=>{
 if($('#help').open||cast.open)return;
 if(document.body.classList.contains('choosing')){
   if(e.key==='Escape')showPicker(false);
   if(e.key==='Tab'){
    const a=$('.close-picker'),b=$('.entry:last-child');
    if(e.shiftKey&&document.activeElement===a){e.preventDefault();b.focus()}
    else if(!e.shiftKey&&document.activeElement===b){e.preventDefault();a.focus()}
   }return
 }
 if(e.key==='Escape'){if(selected>=0)goHome();else if(document.body.classList.contains('focused'))$('#focus').click();else goHome();return}
 if(e.target.closest('input,button'))return;
 if(e.key===' '){e.preventDefault();setPlay(!play);return}
 if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Home','+','=','-'].includes(e.key))return;
 e.preventDefault();manual();
 if(e.key==='Home')goHome();
 else if(e.key==='+'||e.key==='=')zoomBy(1.25);
 else if(e.key==='-')zoomBy(.8);
 else{cam.yaw=wrap(cam.yaw+(e.key==='ArrowRight'?10:e.key==='ArrowLeft'?-10:0));cam.pitch=clamp(cam.pitch+(e.key==='ArrowUp'?8:e.key==='ArrowDown'?-8:0),-89,89);dirty=true}
});
// A second camera shares the same mesh, skin and renderer as the meridian viewer.
const cast=$('#cast'), frame=$('.artframe'), figure=$('#castCanvas');
let castView, castAngle=0, castPitch=0, castRotating=false, castMode='bust', castDrag, castDirty=true;
function castSpin(on){
 castRotating=on;pressed($('#castSpin'),on);
}
function setCastMode(mode){
 castMode=mode;castDirty=true;castDrag=null;
 const original=mode==='ref';
 if(original)castSpin(false);
 $('#turntable').hidden=original;$('#plates').hidden=!original;
 $$('#castMode button').forEach(b=>pressed(b,b.dataset.mode===mode));
 $('#castTip').textContent=original?'原畫雙手垂放，立體版掌心朝前。':'左右拖曳即可轉動人像。';
}
function renderCast(dt){
 if(!castView||castMode==='ref')return;
 if(castRotating){castAngle=wrap(castAngle+dt*21);castDirty=true}
 if(!castDirty)return;
 const w=frame.clientWidth,h=frame.clientHeight;
 if(!w||!h)return;
 const ratio=Math.min(2,Math.max(1.5,window.devicePixelRatio||1),Math.sqrt(1080000/(w*h)));
 if(castView.w!==Math.round(w*ratio)||castView.h!==Math.round(h*ratio))castView.setSize(w,h,ratio);
 const bust=castMode==='bust';
 const px=bust?Math.min(h/5.65,w/3.49):Math.min(h/18.18,w/9.3);
 const o=bust?[0,14.75,.21]:[0,8.54,.18];
 const oy=bust?Math.max(h*.452,h-3.16*px):h*.5;
 castView.pose(castAngle,castPitch,px,w*.5,oy,o);
 castView.render();castDirty=false;
}
function castOpen(){
 if(!model||cast.open)return;
 if($('#help').open)$('#help').close();
 castView=Object.create(model);
 castView.canvas=figure;castView.ctx=figure.getContext('2d',{alpha:true});
 castView.w=0;castView.nearFoot=false;castAngle=0;castPitch=1;
 castSpin(false);setCastMode('bust');
 cast.showModal();renderCast(0);
}
$('#castButton').onclick=castOpen;
$('#castClose').onclick=()=>cast.close();
$('#castEnter').onclick=()=>{cast.close();goHome();setPlay(true)};
cast.onclick=e=>{if(e.target===cast){
 const r=cast.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)cast.close();
}};
cast.onclose=()=>{
 castView=null;castDrag=null;figure.width=figure.height=1;
 if(isPortraitLink())shareLocation(active.id);
 dirty=true;
};
$('#castMode').onclick=e=>{const b=e.target.closest('button[data-mode]');if(b)setCastMode(b.dataset.mode)};
$('#castSpin').onclick=()=>castSpin(!castRotating);
figure.onpointerdown=e=>{
 if(e.button!==0||castDrag)return;
 e.preventDefault();castSpin(false);
 castDrag={id:e.pointerId,x:e.clientX,y:e.clientY,angle:castAngle,pitch:castPitch};
 figure.setPointerCapture(e.pointerId);
};
figure.onpointermove=e=>{
 if(!castDrag||e.pointerId!==castDrag.id)return;
 castAngle=wrap(castDrag.angle-(e.clientX-castDrag.x)*288/Math.max(260,figure.clientWidth));
 castPitch=clamp(castDrag.pitch+(e.clientY-castDrag.y)*120/figure.clientHeight,-44,44);
 castDirty=true;
};
figure.onlostpointercapture=()=>{castDrag=null};
figure.onkeydown=e=>{
 if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home',' '].includes(e.key))return;
 e.preventDefault();
 if(e.key===' '){castSpin(!castRotating);return}
 castSpin(false);
 if(e.key==='Home'){castAngle=0;castPitch=1}
 else{
  castAngle=wrap(castAngle+(e.key==='ArrowRight'?12:e.key==='ArrowLeft'?-12:0));
  castPitch=clamp(castPitch+(e.key==='ArrowUp'?7:e.key==='ArrowDown'?-7:0),-44,44);
 }
 castDirty=true;
};
new ResizeObserver(()=>{castDirty=true}).observe(frame);


const isPortraitLink=()=>['#PORTRAIT','#YH'].includes(location.hash.toUpperCase());
const fromHash=()=>atlas.findIndex(a=>a.id===location.hash.slice(1).toUpperCase().replace(/[0-9]+$/,''));
function hashPoint(){const pt=active.pts.find(v=>v.code===location.hash.slice(1).toUpperCase());if(pt)pointSelect(pt.k)}
window.addEventListener('hashchange',()=>{if(isPortraitLink()){castOpen();return}if(cast.open)cast.close();if(fromHash()>=0){selected=-1;choose(fromHash(),true);hashPoint()}});
choose(fromHash()>=0?fromHash():atlas.findIndex(a=>a.id==='PC'),true);
Promise.all([bodyData,textureData]).then(([buffer,tex])=>{
 model=new Sculpture($('#bodyCanvas'),buffer,tex);
 $('#castButton').disabled=false;
 resize();hashPoint();
 if(isPortraitLink()){syncPose();drawLines(sample(),0);castOpen()}
 else if(!reduced && selected===-1 && active.id==='PC'&&!location.hash){
   cam={...defaultCam(-19,3),zoom:2.62,o:[0,13.86,.18]};
   go(defaultCam(),2850)
 }
 new ResizeObserver(resize).observe(stage);document.fonts.ready.then(resize);
 $('.loader').hidden=true;requestAnimationFrame(tick)
}).catch(e=>{$('.loader').innerHTML='人體模型尚未載入。<button onclick="location.reload()">重新載入</button>';console.error(e)});

