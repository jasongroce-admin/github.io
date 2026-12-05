import {drawRollingWheels,ENGINE_WHEELS,TANKER_WHEELS} from './animation.js';
import {W,H,GROUND,G,solve,nozzle} from './sim.js';
import {WALL,WALK,rootPose} from './motion.js';
export {WALL,WALK};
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
export function makeCamera(s,view,options={}){
 const root=options.anchor||rootPose(s),px=root.x,pz=root.z;
 const yaw=options.yaw||0,pitch=options.pitch||0, bob=options.bob||0;
 const targetX=s.c.scene==='orchard'?421:s.c.scene==='workshop'?386:350;
 let eye=view==='first'?v(px,68+bob,pz-15):v(px+111,111+bob,pz-230);
 const target=v(targetX+(px-targetX)*.18,77,WALL+28);
 const rotate=(x,z,a)=>v(x*Math.cos(a)+z*Math.sin(a),0,z*Math.cos(a)-x*Math.sin(a));
 if(view==='third'&&yaw){
  const offset=rotate(eye.x-px,eye.z-pz,yaw*.70);
  eye=v(px+offset.x,eye.y,Math.min(108,pz+offset.z));
 }
 const base=norm(sub(target,eye)),dir=rotate(base.x,base.z,yaw);
 const f=norm(v(dir.x,base.y+pitch,dir.z)),right=norm(cross(v(0,1,0),f)),up=cross(f,right);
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
export function paintPerspective(g,art,s,mode,aim,crew,reduce,cam=makeCamera(s,mode)){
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
 function tile(img,uv,x,y,z,w,h,face=1,scale=1,fromGround=false,walk=0,rolling=null){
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
  else if(Math.abs(walk)<.04)g.drawImage(img,0,0,ww,hh);
  else {
   // Hips stay anchored while boots move on alternating phases.
   const iw=img.naturalWidth,ih=img.naturalHeight,cut=Math.floor(ih*.66),legs=hh*(ih-cut)/ih;
   const mid=Math.floor(iw*.5), bob=Math.abs(walk)*hh*.013;
   for(const side of [-1,1]){
    const sx=side<0?0:mid,sw=side<0?mid:iw-mid;
    const shift=side*walk*ww*.080, lift=Math.max(0,side*walk)*hh*.055;
    g.drawImage(img,sx,cut,sw,ih-cut,sx*ww/iw+shift,hh-legs-bob-lift,sw*ww/iw,legs);
   }
   g.save();g.translate(ww*.5,hh-legs);g.rotate(walk*.023);g.drawImage(img,0,0,iw,cut,-ww*.5,-(hh-legs)-bob,ww,hh-legs+1.5);g.restore();
  }
  if(rolling)drawRollingWheels(g,img,ww,hh,rolling.distance,rolling.wheels,face);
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
 function plantedCrew(img,x,z,back,face,rig){
  if(!img?.naturalWidth||!rig)return;
  const base=project(cam,v(x,0,z)),top=project(cam,v(x,80,z));
  if(!base||!top)return;
  const h=clamp(base.y-top.y,4,650),w=clamp((back?46:57)*base.k,4,420);
  const iw=img.naturalWidth,ih=img.naturalHeight;
  const cutting=back?.58:.60;
  const screenX=(xNorm)=>base.x+(xNorm-.5)*w*face;
  const pace=rig.moving?Math.sin(rig.phase*Math.PI):0;
  const tY=top.y-pace*h*.010;
  const source=back?[
    [[.27,.555,.191],[.20,.744,.17],[.13,.916,.123],[.137,1,.135]],
    [[.63,.555,.195],[.66,.744,.185],[.69,.916,.14],[.733,1,.185]]
  ]:[
    [[.33,.557,.168],[.21,.75,.14],[.088,.912,.098],[.113,1,.126]],
    [[.63,.557,.143],[.78,.75,.153],[.84,.912,.104],[.87,1,.137]]
  ];
  const legs=rig.feet.map((p,i)=>({p,i,render:project(cam,v(p.x,p.y,p.z))})).filter(q=>q.render);
  legs.sort((a,b)=>b.render.z-a.render.z);
  for(const {i,p,render:boot} of legs){
   const m=source[i],a=m[0],hip={x:screenX(a[0]),y:tY+h*a[1]};
   const bootScale=clamp(boot.k/base.k,.74,1.28), bend=p.y*.48*boot.k;
   const ankle={x:boot.x-(back?0:face*w*.045),y:boot.y-h*.087*bootScale};
   const knee={x:hip.x*.50+ankle.x*.50+face*bend,y:hip.y*.50+ankle.y*.50-h*.019};
   const centers=[hip,knee,ankle,boot];
   function edges(j){
    const [u,y,r]=m[j],sr=r*iw;
    const src=[{x:u*iw-sr,y:y*ih},{x:u*iw+sr,y:y*ih}];
    const width=r*w*(j>1?bootScale:1);
    const point=centers[j],to=[{x:point.x-width*face,y:point.y},{x:point.x+width*face,y:point.y}];
    return {src,to};
   }
   for(let j=0;j<3;j++){
    const a0=edges(j),a1=edges(j+1);
    triangle(img,[a0.src[0],a0.src[1],a1.src[1]],[a0.to[0],a0.to[1],a1.to[1]]);
    triangle(img,[a0.src[0],a1.src[1],a1.src[0]],[a0.to[0],a1.to[1],a1.to[0]]);
   }
   if(p.y<.8)ellipse(boot.x,boot.y+1,w*.105,Math.max(1,w*.038),'#242e2155');
  }
  g.save();g.translate(base.x,tY);g.scale(face,1);
  if(pace)g.rotate((rig.swing===0?1:-1)*pace*.027);
  g.drawImage(img,0,0,iw,ih*cutting,-w*.5,0,w,h*cutting+1);g.restore();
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
  add(rigZ,rigX,()=>{shadowTruck(rigX,rigZ);tile(art.truck,null,rigX,0,rigZ,180,88,-1,1,true,0,{distance:s.truckOdo,wheels:ENGINE_WHEELS});});
 }
 if(s.t>=s.c.tanker){
  const sx=1360-clamp((s.t-s.c.tanker)/3,0,1)*305;
  add(-130,sx,()=>{shadowTruck(sx,-130);tile(art.tanker,null,sx,0,-130,285,105,-1,1,true,0,{distance:sx-1360,wheels:TANKER_WHEELS});});
 }
 if(s.resident?.status&&s.resident.status!=='safe'){
  const rx=s.resident.x,rz=s.resident.z;
  add(rz,rx,()=>{
   const p=project(cam,v(rx,86,rz));
   shadeGround(rx,rz,17,8);
   tile(art.resident,null,rx,0,rz,29,77,s.resident.facing,1,true,!reduce&&s.resident.moving?Math.sin(s.resident.gait):0);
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
 const root=rootPose(s),outZ=root.z+11,anchor=nozzle(s);
 const hook=v(root.x+(s.mounted?4:s.facing*12),s.mounted?56:40,outZ);
 const pump=v(rigX-20,29,rigZ-8);
 const delta=sub(hook,pump), slant=Math.hypot(delta.x,delta.z), wiggle=reduce?0:Math.sin(s.t*4)*Math.min(2.8,slant*.016);
 const bend=clamp(31-slant*.033,7,29);
 const c1=v(pump.x+delta.x*.10,2,pump.z+delta.z*.22+bend);
 const c2=v(pump.x+delta.x*.37,1.3,pump.z+delta.z*.42+bend*.55+wiggle);
 const floor=v(pump.x+delta.x*.68,1.5,pump.z+delta.z*.62-bend*.62);
 const lift=v(hook.x-delta.x*.13,1.5,hook.z-delta.z*.15+wiggle);
 const bendUp=v(hook.x-delta.x*.035,hook.y*.47,hook.z-delta.z*.07);
 function cubic(a,b,c,d,t){const u=1-t;return plus(plus(mul(a,u*u*u),mul(b,3*u*u*t)),plus(mul(c,3*u*t*t),mul(d,t*t*t)));}
 const course=[];
 for(let i=0;i<=12;i++)course.push(cubic(pump,c1,c2,floor,i/12));
 for(let i=1;i<=12;i++)course.push(cubic(floor,lift,bendUp,hook,i/12));
 const path=course.map(p=>project(cam,p)), end=project(cam,hook);
 const foot=mode==='third'?project(cam,v(root.x,0,root.z)):null;
 const head=mode==='third'?project(cam,v(root.x,80,root.z)):null;
 const away=s.mounted||s.pressing||dot(v(s.heading.x,0,s.heading.z),cam.f)>.35;
 const handed=away?1:(dot(v(s.heading.x,0,s.heading.z),cam.right)>0?1:-1);
 const hand=foot&&head?{x:foot.x+handed*22*foot.k,y:head.y+(foot.y-head.y)*.40}:end;
 const handOffset=hand&&end?{x:hand.x-end.x,y:hand.y-end.y}:{x:0,y:0};
 if(hand)for(let i=1;i<=6;i++){
  const point=path[path.length-i],u=(7-i)/6;
  if(point){point.x+=handOffset.x*u*u;point.y+=handOffset.y*u*u;}
 }
 // Paint each continuous layer as a complete pass so outline joints never
 // stripe the hose. Only width varies along the projected slack.
 for(const [color,mult,offset] of [['#303a2e',1.30,0],['#a1875e',1,0],['#ebc98d',.23,-.19]]){
  for(let i=1;i<path.length;i++){
   const prev=path[i-1],p=path[i];if(!p||!prev)continue;
   const thick=clamp(p.k*3.1,1.1,9);
   span({x:prev.x,y:prev.y+thick*offset},{x:p.x,y:p.y+thick*offset},color,Math.max(.65,thick*mult));
  }
 }
 const choice=solve(s,aim,true), q=incidentScreen(cam,choice.x,choice.y);
 for(const d of s.drops){
  const depth=d.z??WALL, priorDepth=d.pz??(depth-5);
  const blend=clamp((depth-outZ)/Math.max(22,WALL-outZ),0,1);
  const p=project(cam,v(d.x+((hook.x-anchor.x)*(1-blend)),GROUND-d.y+(s.mounted?-17:0)*(1-blend),depth));
  const prev=project(cam,v(d.px+((hook.x-anchor.x)*(1-blend)),GROUND-d.py+(s.mounted?-17:0)*(1-blend),priorDepth));
  if(!p||!prev)continue;
  if(mode==='first'&&blend<.30)continue;
  if(mode==='third'){
   p.x+=handOffset.x*(1-blend)**2;p.y+=handOffset.y*(1-blend)**2;
   prev.x+=handOffset.x*(1-blend)**2;prev.y+=handOffset.y*(1-blend)**2;
  }
  g.globalAlpha=clamp(d.life*2,.22,.86);span(prev,p,d.spent?'#e7fbff':'#7adcf0',d.fan?2:3);
  if(!d.fan)span(mix(prev,p,.30),p,'#e7ffff',.95);
 }
 g.globalAlpha=1;
 if(!s.pressing&&choice.t&&q){
  const wind=s.c.wind*(s.mode==='fan'?1:.39);
  for(let i=1;i<8;i++){
   const u=i/8,t=choice.t*u,x=choice.p.x+choice.vx*t+.5*wind*t*t,y=choice.p.y+choice.vy*t+.5*G*t*t;
   const p=project(cam,v(x+(hook.x-anchor.x)*(1-u),GROUND-y+(s.mounted?-17:0)*(1-u),outZ+(choice.z-outZ)*u));
   if(p)ellipse(p.x,p.y,1.4,1.4,'#f0ffff82');
  }
 }
 if(mode==='third'){
  const back=crew==='woman'?art.backWoman:art.backMan;
  const walking=!s.mounted&&Math.hypot(s.vx,s.vz)>20;
  const body=away&&back?.complete&&back.naturalWidth?back:art[crew];
  const facing=away?1:handed;
  shadeGround(root.x,root.z,26,13);
  if(!reduce&&!s.mounted&&(walking||s.footRig?.moving||s.footRig?.phase>0)){
   plantedCrew(body,root.x,root.z,body===back,facing,s.footRig);
  }else tile(body,null,root.x,0,root.z,48,80,facing,1,true);
  if(hand){ellipse(hand.x,hand.y,7,4,'#283b38');ellipse(hand.x-2,hand.y-1,4,2.6,'#c2c2a1');}
 }else{
  // Illustrated foreground rig: the visual water starts at the calibrated outlet.
  const im=art.fpsNozzle;
  if(im?.complete&&im.naturalWidth){
   const sway=reduce?0:Math.sin(s.gait)*Math.min(10,Math.hypot(s.vx,s.vz)*.060);
   const pressure=s.pressing&&!reduce?Math.sin(s.t*31)*1.5:0;
   const tx=clamp(q?.x??W*.53,W*.14,W*.88),ty=clamp(q?.y??H*.50,H*.16,H*.76);
   const x=W*.56+(tx-W*.50)*.24+sway+pressure;
   const y=H*.72+(ty-H*.50)*.34+Math.abs(sway)*.24+pressure;
   const w=W*.51,h=w*im.naturalHeight/im.naturalWidth;
   const angle=clamp((ty-H*.51)/H*.35+.15*(tx-W*.57)/W,-.17,.16);
   const mouthX=.066,mouthY=.204;
   if(s.pressing&&q&&choice.t){
    const t=choice.t*.32, wind=s.c.wind*(s.mode==='fan'?1:.39);
    const meeting=project(cam,v(choice.p.x+choice.vx*t+.5*wind*t*t,GROUND-(choice.p.y+choice.vy*t+.5*G*t*t),outZ+(choice.z-outZ)*.32))||q;
    const spread=s.mode==='fan'?19:8;
    for(let i=-2;i<=2;i++){
     g.strokeStyle=i===0?'#e5fbffce':'#a8e9f280';g.lineWidth=i===0?3.2:2.2;g.lineCap='round';
     g.beginPath();g.moveTo(x,y+i*.8);
     g.quadraticCurveTo(x+(meeting.x-x)*.49,y+(meeting.y-y)*.44-9+i*spread*.47,meeting.x,meeting.y+i*spread*.64);
     g.stroke();
    }
   }
   g.save();g.translate(x,y);g.rotate(angle);g.drawImage(im,-w*mouthX,-h*mouthY,w,h);g.restore();
  }
 }
 if(q&&q.x>=0&&q.x<=W&&q.y>=0&&q.y<=H){
  const ra=s.mode==='fan'?19:10;
  g.beginPath();g.arc(q.x,q.y,ra,0,Math.PI*2);g.strokeStyle='#102c31a8';g.lineWidth=3.4;g.stroke();g.strokeStyle=choice.z<WALL-30?'#ffd083':'#e7fbfa';g.lineWidth=1.3;g.stroke();
  if(mode==='first'){
   span({x:q.x-29,y:q.y},{x:q.x-16,y:q.y},'#f1fff5d0',1.2);
   span({x:q.x+16,y:q.y},{x:q.x+29,y:q.y},'#f1fff5d0',1.2);
  }
 }
}
