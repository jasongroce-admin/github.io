import {W,H,GROUND,G,solve,nozzle,hose} from './sim.js';
export const WALL=176, WALK=-60, ENGINE=-84;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const v=(x=0,y=0,z=0)=>({x,y,z});
const plus=(a,b)=>v(a.x+b.x,a.y+b.y,a.z+b.z);
const sub=(a,b)=>v(a.x-b.x,a.y-b.y,a.z-b.z);
const mul=(a,k)=>v(a.x*k,a.y*k,a.z*k);
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const mix=(a,b,t)=>plus(a,mul(sub(b,a),t));
const norm=a=>mul(a,1/(Math.hypot(a.x,a.y,a.z)||1));
const cross=(a,b)=>v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);
const incident=(x,y,z=WALL)=>v(x,GROUND-y,z);
export function makeCamera(s,view){
 const px=s.mounted?s.truck-48:s.person;
 const targetX=s.c.scene==='orchard'?421:s.c.scene==='workshop'?386:350;
 const eye=view==='first'?v(px,68,WALK-29):v(px+111,111,WALK-230);
 const target=v(targetX+(px-targetX)*.18,77,WALL+28);
 const f=norm(sub(target,eye)),right=norm(cross(v(0,1,0),f)),up=cross(f,right);
 return {eye,f,right,up,lens:view==='first'?570:633,cx:W*.49,cy:H*.51};
}
function local(cam,p){
 const d=sub(p,cam.eye);
 return v(dot(d,cam.right),dot(d,cam.up),dot(d,cam.f));
}
function screen(cam,p){return {x:cam.cx+p.x*cam.lens/p.z,y:cam.cy-p.y*cam.lens/p.z,z:p.z,k:cam.lens/p.z};}
export function project(cam,p){const q=local(cam,p);return q.z>12?screen(cam,q):null;}
export function aimOnWall(cam,x,y){
 const direction=plus(cam.f,plus(mul(cam.right,(x-cam.cx)/cam.lens),mul(cam.up,(cam.cy-y)/cam.lens)));
 if(direction.z<=.06)return null;
 const hit=plus(cam.eye,mul(direction,(WALL-cam.eye.z)/direction.z));
 return {x:hit.x,y:GROUND-hit.y};
}
export function incidentScreen(cam,x,y){return project(cam,incident(x,y));}
function clipNear(poly){
 return poly.flatMap((p,i)=>{
  const before=poly[(i+poly.length-1)%poly.length], ok=p.z>=13, prev=before.z>=13;
  const crossing=ok!==prev?[mix(before,p,(13-before.z)/(p.z-before.z))]:[];
  return ok?[...crossing,p]:crossing;
 });
}
const groundPatches=Array.from({length:840},(_,i)=>[Math.sin(i*11.936)*1400+605,Math.sin(i*21.751)*440+318,1+(i*.71)%5]);
const patchCols=['#c1b18474','#8ca34bba','#a2b269aa','#5a773ab0'];
const rgba=(r,g,b,a)=>'rgba('+r+','+g+','+b+','+a+')';
const planeCache=new Map();
const crop={house:[15,159,663,477],oak:[682,49,560,615],shrub:[691,880,544,218]};
export function paintPerspective(g,art,s,mode,aim,crew,reduce){
 const cam=makeCamera(s,mode);
 const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
 const poly=(points,paint)=>{
  const pts=clipNear(points.map(p=>local(cam,p))).map(p=>screen(cam,p));
  if(pts.length<3)return;
  g.beginPath();g.moveTo(pts[0].x,pts[0].y);
  for(const p of pts.slice(1))g.lineTo(p.x,p.y);
  g.closePath();g.fillStyle=paint;g.fill();
 };
 const fillPoly=(pts,color)=>{
  g.beginPath();g.moveTo(...pts[0]);for(const p of pts.slice(1))g.lineTo(...p);
  g.closePath();g.fillStyle=color;g.fill();
 };
 const span=(a,b,color,width)=>{
  if(!a||!b)return;
  g.lineWidth=width;g.lineCap='round';g.strokeStyle=color;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();
 };
 const ellipse=(x,y,rx,ry,c)=>{
  g.fillStyle=c;g.beginPath();g.ellipse(x,y,Math.max(.25,rx),Math.max(.25,ry),0,0,Math.PI*2);g.fill();
 };
 const grad=(y1,y2,stops)=>{const p=g.createLinearGradient(0,y1,0,y2);for(const [t,c] of stops)p.addColorStop(t,c);return p;};
 const radial=(x,y,r,stops)=>{const a=g.createRadialGradient(x,y,0,x,y,Math.max(1,r));for(const [p,c] of stops)a.addColorStop(p,c);return a;};
 const txt=(t,x,y,c='#fff0cc')=>{
  g.save();g.textAlign='center';g.font='800 15px system-ui';g.lineWidth=4;g.strokeStyle='#2e3b2d';g.strokeText(t,x,y);g.fillStyle=c;g.fillText(t,x,y);g.restore();
 };
 function tile(img,uv,x,y,z,w,h,face=1,scale=1,fromGround=false){
  if(!img?.complete||!img.naturalWidth)return;
  const p=project(cam,v(x,y,z)),head=project(cam,v(x,y+h,z));
  if(!p||!head)return;
  const hh=clamp(p.y-head.y,1,650),ww=clamp(w*p.k*scale,1,1400);
  const startX=(fromGround?p.x:head.x)-ww/2,startY=p.y-hh;
  if(startX+ww<-20||startX>W+20||p.y<0||startY>H+55)return;
  g.save();
  if(face<0){g.translate(startX+ww,startY);g.scale(-1,1);}
  else g.translate(startX,startY);
  if(uv)g.drawImage(img,...uv,0,0,ww,hh);
  else g.drawImage(img,0,0,ww,hh);
  g.restore();
 }
 function triangle(img,src,to){
  const [a,b,c]=src,[p,q,r]=to;
  if(!p||!q||!r)return;
  const ux=b.x-a.x,uy=b.y-a.y,vx=c.x-a.x,vy=c.y-a.y,d=ux*vy-uy*vx;
  const ax=((q.x-p.x)*vy-(r.x-p.x)*uy)/d,bx=((r.x-p.x)*ux-(q.x-p.x)*vx)/d;
  const ay=((q.y-p.y)*vy-(r.y-p.y)*uy)/d,by=((r.y-p.y)*ux-(q.y-p.y)*vx)/d;
  g.save();g.beginPath();g.moveTo(p.x,p.y);g.lineTo(q.x,q.y);g.lineTo(r.x,r.y);g.closePath();g.clip();
  g.transform(ax,ay,bx,by,p.x-ax*a.x-bx*a.y,p.y-ay*a.x-by*a.y);
  g.drawImage(img,0,0);g.restore();
 }
 function plane(kind,cx,z,w,h){
  if(!art.atlas?.complete||!art.atlas.naturalWidth)return;
  if(!planeCache.has(kind)){
   const source=document.createElement('canvas'),[x,y,sw,sh]=crop[kind];source.width=sw;source.height=sh;
   source.getContext('2d').drawImage(art.atlas,x,y,sw,sh,0,0,sw,sh);
   planeCache.set(kind,source);
  }
  const im=planeCache.get(kind);
  for(let i=0;i<6;i++){
   const a=i/6,b=(i+1)/6,x1=cx-w/2+a*w,x2=cx-w/2+b*w;
   const tl=project(cam,v(x1,h,z)),tr=project(cam,v(x2,h,z)),bl=project(cam,v(x1,0,z)),br=project(cam,v(x2,0,z));
   const u=v(a*im.width,0),q=v(b*im.width,0),r=v(b*im.width,im.height),l=v(a*im.width,im.height);
   triangle(im,[u,q,r],[tl,tr,br]);triangle(im,[u,r,l],[tl,br,bl]);
  }
 }
 function prop(kind,x,z,w,h){if(kind==='house')plane(kind,x,z,w,h);else tile(art.atlas,crop[kind],x,0,z,w,h);}
 function shadeGround(x,z,rx,rz){
  const a=[];for(let i=0;i<24;i++){const t=i*Math.PI/12;a.push(v(x+Math.cos(t)*rx,.9,z+Math.sin(t)*rz));}
  poly(a,'#24351b4b');
 }
 // Projected ground polygons make the lane and grass respond to the camera.
 const yaw=cam.f.x, horizon=project(cam,plus(cam.eye,v(cam.f.x*4000,0,cam.f.z*4000)))?.y??290;
 box(0,0,W,H,grad(0,H,[[0,'#85aadd'],[.56,'#c8daf0'],[1,'#759444']]));
 if(art.yard?.complete&&art.yard.naturalWidth){
  const im=art.yard, sy=Math.round(im.naturalHeight*.72);
  g.drawImage(im,(yaw+1)*23,0,im.naturalWidth-49,sy,0,0,W,Math.max(180,horizon+54));
 }
 const sheet=(z1,z2,c,y=0)=>poly([v(-18000,y,z1),v(19000,y,z1),v(19000,y,z2),v(-18000,y,z2)],c);
 sheet(40,5800,grad(190,H,[[0,'#b3b57b'],[.48,'#749448'],[1,'#507340']]));
 sheet(-330,44,grad(250,H,[[0,'#82857a'],[.30,'#747a6f'],[1,'#53605a']]),.2);
 sheet(39,47,'#a99978',.4);sheet(45,55,'#b2ad775f',.5);
 for(let x=-900;x<1800;x+=94)poly([v(x,.7,-171),v(x+50,.7,-171),v(x+50,.7,-166),v(x,.7,-166)],'#dbc68498');
 for(const [i,[x,z,n]] of groundPatches.entries()){
  if(z<56||z>495)continue;
  const p=project(cam,v(x,.6,z));if(!p||p.x<0||p.x>W||p.y<0||p.y>H+8)continue;
  const a=clamp(p.k,.2,4);span(p,{x:p.x+n*a*.7,y:p.y-n*a},patchCols[i%4],clamp(a*.82,.8,2.1));
 }
 function bark(x,z){
  for(let i=0;i<4;i++){
   const end=project(cam,v(x+8+i*4,2,z+8+i*3)),p=project(cam,v(x,9+i*2,z));
   span(p,end,'#584a27',2);
  }
 }
 function shed(x,w,h,color){
  const b=WALL,back=b+82,roof=h*.73,peak=h;
  shadeGround(x+w*.54,b+21,w*.61,60);
  poly([v(x+w,0,b),v(x+w,roof,b),v(x+w,roof,back),v(x+w,0,back)],'#735345');
  poly([v(x,0,b),v(x+w,0,b),v(x+w,roof,b),v(x,roof,b)],color);
  poly([v(x-10,roof-8,b-5),v(x+w*.47,peak,b-5),v(x+w*.47,peak,back),v(x-10,roof-8,back)],'#78827b');
  poly([v(x+w*.47,peak,b-5),v(x+w+10,roof-8,b-5),v(x+w+10,roof-8,back),v(x+w*.47,peak,back)],'#535d5a');
  poly([v(x-10,roof-8,b-6),v(x+w*.47,peak,b-6),v(x+w+10,roof-8,b-6)],'#646d69');
  for(let y=11;y<roof;y+=13)span(project(cam,v(x,y,b-1)),project(cam,v(x+w,y,b-1)),'#533e344f',1.6);
  const dx=x+w*.52;
  poly([v(dx,0,b-1),v(dx+w*.36,0,b-1),v(dx+w*.36,h*.49,b-1),v(dx,h*.49,b-1)],'#9b8d75');
  for(let y=12;y<h*.49;y+=12)span(project(cam,v(dx,y,b-2)),project(cam,v(dx+w*.36,y,b-2)),'#605746',1);
 }
 const things=[];
 function add(z,x,draw){things.push({depth:local(cam,v(x,0,z)).z,draw});}
 function tree(x,z,w,h){add(z,x,()=>{shadeGround(x,z,w*.51,23);prop('oak',x,z,w,h);bark(x,z);});}
 if(s.c.scene==='cottage'){
  add(WALL,311,()=>{
   shadeGround(310,WALL+45,231,69);
   // The familiar illustrated façade sits on a small projected foundation and side wall.
   poly([v(512,0,WALL+5),v(512,152,WALL+5),v(512,151,WALL+85),v(512,0,WALL+85)],'#a8aa90');
   poly([v(512,152,WALL+4),v(512,152,WALL+91),v(421,221,WALL+91),v(421,220,WALL+4)],'#727b73');
   prop('house',304,WALL,432,237);
  });
  tree(565,WALL+13,216,219);
  add(WALL-20,482,()=>prop('shrub',482,WALL-20,114,46));
 }else if(s.c.scene==='workshop'){
  add(WALL,310,()=>shed(170,272,206,'#a96e53'));tree(564,WALL+11,201,219);
  add(WALL-6,477,()=>{for(let i=0;i<5;i++){
   const p=project(cam,v(440+i*15,8+(i%2)*7,WALL-5));
   if(p)ellipse(p.x,p.y,p.k*9,p.k*7,'#b09161');
  }});
 }else{
  tree(232,WALL+10,199,226);tree(417,WALL+5,186,216);tree(561,WALL+13,178,220);
  add(WALL,619,()=>shed(561,117,122,'#a59b75'));
 }
 function paintFires(){
  for(const z of s.zones){
   if(z.pending||z.heat<=4)continue;
   const p=incidentScreen(cam,z.x,z.y);if(!p)continue;
   const hot=clamp(z.heat/100,0,1),sz=clamp(p.k*(.5+.7*hot),.37,2.5);
   for(let i=0;i<(z.lit?8:4);i++){
    const u=((s.t*.65+i*.124)%1),xx=p.x+(s.c.wind*u*.44+Math.sin(i+u*3)*22)*sz,yy=p.y-(18+u*144)*sz,d=(16+u*37)*sz;
    const fog=radial(xx,yy,d,[[0,rgba(52,50,47,(1-u)*.59*hot)],[1,'#58565400']]);
    ellipse(xx,yy,d,d*.82,fog);
   }
   if(!z.lit)continue;
   const aura=radial(p.x,p.y,55*sz,[[0,'#ff985478'],[1,'#fb712100']]);
   ellipse(p.x,p.y,55*sz,46*sz,aura);
   for(let j=0;j<5;j++){
    const a=j*2.72,dx=(j-2)*13*sz,hh=(40+20*Math.sin(1+a)**2)*(1+(reduce?0:Math.sin(s.t*10+a)*.18))*sz;
    const x=p.x+dx,y=p.y+10*sz,w=(9.5+Math.sin(a)**2*5)*sz,lean=(5+Math.sin(a+s.t*4)*6+s.c.wind*.10)*sz;
    g.beginPath();g.moveTo(x-w,y);
    g.bezierCurveTo(x-w*1.4,y-hh*.37,x+w*.04,y-hh*.64,x+lean,y-hh);
    g.bezierCurveTo(x+w*1.18+lean,y-hh*.46,x+w*1.32,y-hh*.17,x+w*.56,y+2*sz);
    g.quadraticCurveTo(x,y+6*sz,x-w,y);g.fillStyle=grad(y-hh,y,[[0,'#ff6b2000'],[.20,'#ff7627c9'],[.62,'#ff8921'],[.9,'#ffcf62'],[1,'#ffc454']]);g.fill();
   }
  }
 }
 function shadowTruck(x,z){shadeGround(x,z,153,29);}
 const rigX=s.truck+58,rigZ=42;
 if(!s.mounted||mode==='third'){
  add(rigZ,rigX,()=>{shadowTruck(rigX,rigZ);tile(art.truck,null,rigX,0,rigZ,180,88,-1,1,true);});
 }
 if(s.t>=s.c.tanker){
  const sx=1360-clamp((s.t-s.c.tanker)/3,0,1)*305;
  add(-130,sx,()=>{shadowTruck(sx,-130);tile(art.tanker,null,sx,0,-130,285,105,-1,1,true);});
 }
 if(s.resident?.status&&s.resident.status!=='safe'){
  const rx=s.resident.x;
  add(WALK+15,rx,()=>{
   const p=project(cam,v(rx,86,WALK+15));
   shadeGround(rx,WALK+15,17,8);tile(art.resident,null,rx,0,WALK+15,29,77,s.resident.status==='following'?1:-1);
   if(p)txt(s.resident.status==='waiting'?'HELP':'FOLLOWING',p.x,p.y);
  });
 }
 things.sort((a,b)=>b.depth-a.depth).forEach((item)=>item.draw());
 if(s.resident?.status==='following'){
  const pin=project(cam,v(s.truck-48,1,WALK+20)),above=project(cam,v(s.truck-48,36,WALK+20));
  if(pin&&above&&above.x>24&&above.x<W-24&&above.y>85&&above.y<H-50){
   ellipse(pin.x,pin.y,14,4,'#ffdf8990');span(above,pin,'#ffe2a59a',2);txt('ENGINE',above.x,above.y-7);
  }
 }
 paintFires();
 const exit=s.mounted?s.truck-48:s.person;
 const outZ=WALK+13, anchor=nozzle(s);
 const hook=v(exit+(s.mounted?4:12),s.mounted?56:40,outZ);
 const bp=hose(s), route=bp.map((p,i)=>project(cam,i===7?hook:incident(p.x+Math.max(0,3-i)*18,p.y,rigZ+(outZ-rigZ)*i/7)));
 if(route.every(Boolean)){
  for(const [w,c] of [[9,'#353c30'],[5.5,'#a68a62'],[1.4,'#e9c489']]){
   const [a,b,c0,d,e,f0,g0,h]=route;
   g.strokeStyle=c;g.lineCap='round';g.lineJoin='round';g.lineWidth=w;
   g.beginPath();g.moveTo(a.x,a.y);g.bezierCurveTo(b.x,b.y,c0.x,c0.y,d.x,d.y);g.bezierCurveTo(e.x,e.y,f0.x,f0.y,h.x*.89+g0.x*.11,f0.y);
   g.quadraticCurveTo(g0.x,g0.y,h.x,h.y);g.stroke();
  }
 }
 const choice=solve(s,aim), q=incidentScreen(cam,choice.x,choice.y);
 for(const d of s.drops){
  const corr=clamp(Math.hypot(d.x-anchor.x,d.y-anchor.y)/Math.max(32,Math.hypot(d.targetX-anchor.x,d.targetY-anchor.y)),0,1);
  const k=clamp(corr+.07,0,1), z=outZ+(WALL-outZ)*k;
  const p=project(cam,v(d.x+((hook.x-anchor.x)*(1-k)),GROUND-d.y+(s.mounted?-17:0)*(1-k),z));
  const prev=project(cam,v(d.px+((hook.x-anchor.x)*(1-k)),GROUND-d.py+(s.mounted?-17:0)*(1-k),Math.max(outZ,z-5)));
  if(!p||!prev)continue;
  g.globalAlpha=clamp(d.life*2,.22,.86);span(prev,p,d.spent?'#e7fbff':'#7adcf0',d.fan?2:3);
  if(!d.fan)span(mix(prev,p,.30),p,'#e7ffff',.95);
 }
 g.globalAlpha=1;
 if(!s.pressing&&choice.t&&q){
  const wind=s.c.wind*(s.mode==='fan'?1:.39);
  for(let i=1;i<8;i++){
   const u=i/8,t=choice.t*u,x=choice.p.x+choice.vx*t+.5*wind*t*t,y=choice.p.y+choice.vy*t+.5*G*t*t;
   const p=project(cam,v(x+(hook.x-anchor.x)*(1-u),GROUND-y+(s.mounted?-17:0)*(1-u),outZ+(WALL-outZ)*u));
   if(p)ellipse(p.x,p.y,1.4,1.4,'#f0ffff82');
  }
 }
 if(mode==='third'){
  const back=crew==='woman'?art.backWoman:art.backMan;
  const body=back?.complete&&back.naturalWidth?back:art[crew];
  shadeGround(exit,WALK,26,13);
  tile(body,null,exit,0,WALK,48,80,1,1,true);
  const end=project(cam,hook);
  if(end){ellipse(end.x,end.y,7,4,'#283b38');ellipse(end.x-2,end.y-1,4,2.6,'#c2c2a1');}
 }else{
  // First-person gallery frame: turnout sleeve, gloved hand and no visible body.
  const tx=clamp(q?.x??W*.60,W*.40,W*.81),ty=clamp(q?.y??H*.61,H*.22,H*.67);
  const root=[W*.85,H+6], mouth=[W*.63+(tx-W*.60)*.16,H*.79+(ty-H*.5)*.24];
  fillPoly([[root[0]-74,root[1]],[mouth[0]-18,mouth[1]+23],[mouth[0]+37,mouth[1]+9],[root[0]+68,root[1]]],grad(mouth[1],H,[[0,'#ba915e'],[1,'#866342']]));
  fillPoly([[root[0]-47,H-26],[root[0]-27,H-49],[root[0]+31,H-49],[root[0]+52,H-25]],'#dbc85c');
  const n={x:mouth[0]-22,y:mouth[1]-12};
  span({x:mouth[0]+36,y:mouth[1]+44},{x:n.x,y:n.y},'#202b29',53);
  span({x:mouth[0]+31,y:mouth[1]+38},{x:n.x,y:n.y},'#9aa19a',34);
  span({x:mouth[0]+28,y:mouth[1]+36},{x:n.x,y:n.y},'#465451',23);
  ellipse(n.x,n.y,15,11,'#c6c8ae');ellipse(n.x-2,n.y-1,10,7,'#1f2c2b');
  if(s.pressing&&q){span(n,mix(n,q,.13),'#9adcf3a0',s.mode==='fan'?17:11);span(n,mix(n,q,.18),'#e0fcffae',4);}
 }
 if(q&&q.x>=0&&q.x<=W&&q.y>=0&&q.y<=H){
  const ra=s.mode==='fan'?19:10;
  g.beginPath();g.arc(q.x,q.y,ra,0,Math.PI*2);g.strokeStyle='#102c31a8';g.lineWidth=3.4;g.stroke();g.strokeStyle='#e7fbfa';g.lineWidth=1.3;g.stroke();
  if(mode==='first'){
   span({x:q.x-29,y:q.y},{x:q.x-16,y:q.y},'#f1fff5d0',1.2);
   span({x:q.x+16,y:q.y},{x:q.x+29,y:q.y},'#f1fff5d0',1.2);
  }
 }
}
