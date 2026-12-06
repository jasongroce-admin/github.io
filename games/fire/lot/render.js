import {responderPose,drawResponder} from './responder-art.js';
import {activeThermal,drawThermal,drawThermalSweep} from './thermal-view.js';
import {drawStructureFace,drawLadder,elevatedFeet,drawClimbArms} from './structure-art.js';
import {LADDER,LANDING,SKINS,ladderPoint,roofY} from './structure.js';
import {drawPanel,drawPracticeTool} from './practice-art.js';
import {drawStream,streamPath,waterPoint as ballistic} from './water-art.js';
import {carryBounds,hoseCurve,curvePoint} from './carry.js';
import {worldLegs,pelvisPose} from './legs.js';
import {twill} from './fabric.js';
import {turnoutPanels} from './turnout.js';
import {linePose,visualDrop} from './handline.js';
import {point as P,LOWER,UPPER,FRONT,BACK,EAVE,RIDGE_Y,RIDGE,FACES,TARGETS,EN,HANDOFF,RES,TRUCK,clamp,add,sub,mul,dot,cross,normal,trace,dist,coupling,hoseRoute,launch} from './world.js';
import {WIDTH as W,HEIGHT as H,CY,project,clip,worldCam,figureProject} from './view.js';
const carries={
 carryBack:{feet:.397,tip:[.973,.383],neck:[.778,.421],inlet:[.918,.462],cut:.561},
 carrySide:{feet:.371,tip:[.981,.383],neck:[.769,.426],inlet:[.920,.466],cut:.569},
 carryFront:{feet:.407,tip:[.976,.386],neck:[.797,.428],inlet:[.925,.468],cut:.553}
};
const legTextures={bootSide:[492,6,216,248],bootFront:[549,266,102,248]};
const atlas={oak:[682,49,560,615],shrub:[691,880,544,218]};
const PALETTE=['#738b46','#8ba452','#aab35e','#607c43','#b6af65'];
const hash=n=>{const d=Math.sin(47.7111*n+19.55)*39578.134;return d-Math.floor(d);};
const ground=Array.from({length:840},(_,i)=>[hash(i*3)*69-34,hash(i*3+1)*49-13,hash(i*3+2)]);
const mod=(a,b)=>((a%b)+b)%b;
const mixGround=(a,b,f)=>({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f});
const outward={
 front:P(0,0,-1), back:P(0,0,1), left:P(-1,0,0), right:P(1,0,0),
 'front-gable':P(0,0,-1), 'back-gable':P(0,0,1),
 'roof-east':normal(P(.48,1,0)), 'roof-west':normal(P(-.48,1,0))
};
const tint={front:['#dcd0b8','#a9997c'],back:['#b7bda6','#8d927f'],left:['#bdbfa4','#92957e'],right:['#b2b2a1','#828d78'],
 'front-gable':['#e3d3ad','#b9aa8a'],'back-gable':['#b9c0a2','#84927a'],'roof-east':['#65717a','#414c4c'],'roof-west':['#798186','#4a5556']};

const routes=new WeakMap();
function visibleRoute(s,pump,end){
 let data=routes.get(s);
 if(!data||dist(data.end,end)>.16){
  data={end,points:hoseRoute(pump,end)};routes.set(s,data);
 }
 return [...data.points.slice(0,-1),end];
}

export function renderLot(g,c,s,art,{selection=null,reduced=false,look=false,sweep=null}={}){
 g.clearRect(0,0,W,H);
 const pr=p=>project(c,p),clip0=ps=>clip(c,ps);
 function grad(x,y,a,b,st){const z=g.createLinearGradient(x,y,a,b);for(const [p,c0] of st)z.addColorStop(p,c0);return z;}
 function circle(x,y,rx,ry,col){
  g.beginPath();g.ellipse(x,y,Math.max(.25,rx),Math.max(.25,ry),0,0,Math.PI*2);g.fillStyle=col;g.fill();
 }
 function glow(x,y,r,a,b){const z=g.createRadialGradient(x,y,0,x,y,Math.max(1,r));z.addColorStop(0,a);z.addColorStop(1,b);return z;}
 function poly(ps,color){
  const a=clip0(ps);if(a.length<3)return;
  g.beginPath();g.moveTo(a[0].x,a[0].y);for(const p of a.slice(1))g.lineTo(p.x,p.y);g.closePath();g.fillStyle=color;g.fill();
 }
 function stroke2(a,b,col,w){
  if(!a||!b)return;
  g.lineCap='round';g.lineWidth=w;g.strokeStyle=col;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();
 }
 // Project the UV-mapped cloth as two triangles, clipped inside the
 // screen-space quad. The colored backing prevents tiny antialias gaps.
 function flatPoly(a,ink){
  if(a.some(p=>!p)||a.length<3)return;
  g.beginPath();g.moveTo(a[0].x,a[0].y);for(const p of a.slice(1))g.lineTo(p.x,p.y);g.closePath();g.fillStyle=ink;g.fill();
 }
 function textile(v,uv,shade,color,projector=pr){
  const q=v.map(projector);if(q.some(x=>!x))return;flatPoly(q,color);
  const src=twill(shade), u=uv.map(([x,y])=>({x:x*src.width,y:y*src.height}));
  const draw=(i,j,k)=>{
   const [a,b,d]=[u[i],u[j],u[k]],[p,r,s0]=[q[i],q[j],q[k]];
   const ux=b.x-a.x,uy=b.y-a.y,vx=d.x-a.x,vy=d.y-a.y,T=ux*vy-uy*vx;
   if(Math.abs(T)<.000001)return;
   const A=((r.x-p.x)*vy-(s0.x-p.x)*uy)/T,B=((s0.x-p.x)*ux-(r.x-p.x)*vx)/T;
   const C=((r.y-p.y)*vy-(s0.y-p.y)*uy)/T,D=((s0.y-p.y)*ux-(r.y-p.y)*vx)/T;
   g.save();g.beginPath();g.moveTo(p.x,p.y);g.lineTo(r.x,r.y);g.lineTo(s0.x,s0.y);g.closePath();g.clip();
   g.transform(A,C,B,D,p.x-A*a.x-B*a.y,p.y-C*a.x-D*a.y);
   g.drawImage(src,0,0);g.restore();
  };
  draw(0,1,2);draw(0,2,3);
 }
 const line=(a,b,col,w=1)=>stroke2(pr(a),pr(b),col,w);
 function label(text,at,color='#ffebbd'){
  if(!at||at.x<-8||at.x>W+8||at.y<-8||at.y>H+8)return;
  g.font='900 13px system-ui';g.textAlign='center';g.lineWidth=4;g.strokeStyle='#19241e';g.strokeText(text,at.x,at.y);
  g.fillStyle=color;g.fillText(text,at.x,at.y);
 }
 function tile(img,p,h,w,crop,face=1,bob=0){
  if(!img?.naturalWidth)return;
  const floor=pr(p),top=pr(add(p,P(0,h,0)));
  if(!floor||!top)return;
  const hh=clamp(floor.y-top.y,2,735),ww=clamp(floor.k*w,1,1110);
  const x=floor.x-ww/2,y=floor.y-hh+bob;
  if(x+ww<0||x>W||y>H||y+hh<0)return;
  g.save();g.translate(face<0?x+ww:x,y);g.scale(face,1);
  if(crop)g.drawImage(img,...crop,0,0,ww,hh);else g.drawImage(img,0,0,ww,hh);
  g.restore();
 }
 function blocked(a,ignoreEngine=false){
  const b=trace(c.eye,a,false,!ignoreEngine);
  return b&&dist(c.eye,b.p)<dist(c.eye,a)-.11;
 }
 const hor=pr(add(c.eye,P(c.face.x*400,0,c.face.z*400)))?.y??H*.48;
 g.fillStyle=grad(0,0,0,H,[[0,'#83b2e0'],[.46,'#c7daf1'],[1,'#a7ab72']]);g.fillRect(0,0,W,H);
 if(art.yard?.naturalWidth){
  const im=art.yard, n=Math.round(im.naturalHeight*.74);
  g.drawImage(im,0,0,im.naturalWidth,n,0,0,W,clamp(hor+45,170,H*.91));
 }
 const plane=(x,z,xx,zz,col,y=0)=>poly([P(x,y,z),P(xx,y,z),P(xx,y,zz),P(x,y,zz)],col);
 plane(-160,-160,160,160,grad(0,hor,0,H,[[0,'#9da96a'],[.55,'#78974c'],[1,'#5c7c39']]));
 plane(-160,-9.1,160,-4.5,grad(0,hor+25,0,H,[[0,'#838782'],[1,'#515c58']]),.012);
 plane(-160,-4.5,160,-4.25,'#aaa280',.015);
 plane(-160,-9.35,160,-9.1,'#aaa280',.015);
 for(let x=-70;x<70;x+=2.9)plane(x,-6.856,x+1.35,-6.79,'#d4bd799c',.021);
 plane(-3.43,-4.40,-1.45,FRONT,'#b1a786',.028);
 plane(-3.72,-1.12,-1.12,FRONT,'#816243',.10);
 for(let i=0;i<8;i++)plane(-3.68+.31*i,-1.09,-3.39+.31*i,FRONT,'#ab8761',.116);
 plane(-3.53,-1.37,-1.32,-1.12,'#9c7b56',.061);
 for(let i=1;i<7;i++)plane(-3.53+i*.28,-1.37,-3.50+i*.28,-1.12,'#c4a37c',.066);
 for(const [i,[x,z,n]] of ground.entries()){
  if(z> -9.4&&z< -4.34)continue;
  if(x>-3.6&&x< -1.4&&z>-4.5&&z<FRONT)continue;
  const p=pr(P(x,.012,z));if(!p||p.x<0||p.x>W||p.y<hor-18||p.y>H+4)continue;
  const k=clamp(p.k*.025,.8,7);
  stroke2(p,{x:p.x+(n-.5)*k*1.7,y:p.y-k*(.61+n)},PALETTE[i%5],Math.max(.8,k*.31));
 }
 const boxShadow=(x,z,sx,sz,alpha=.27)=>{
  const pts=Array.from({length:24},(_,i)=>P(x+Math.cos(i/24*6.283)*sx,.038,z+Math.sin(i/24*6.283)*sz));
  poly(pts,'rgba(29,51,23,'+alpha+')');
 };
 boxShadow(-.6,3.8,7.1,4.8,.22);
 const UV=(face,x,y)=>{
  const [a,b,,d]=face.v;
  return add(a,add(mul(sub(b,a),x),mul(sub(d,a),y)));
 };
 const localQuad=(face,x,y,w,h,color)=>poly([UV(face,x,y),UV(face,x+w,y),UV(face,x+w,y+h),UV(face,x,y+h)],color);
 function paintGlass(face,u,v,w,h){
  localQuad(face,u-.018,v-.018,w+.036,h+.052,'#827d63');
  localQuad(face,u-.009,v-.006,w+.018,h+.015,'#f0e3c3');
  localQuad(face,u,v,w,h,'#3d5252');
  localQuad(face,u+.013,v+.015,w*.86,h*.84,'#627b7d');
  localQuad(face,u+.014,v+h*.59,w*.84,h*.21,'#a4b8af');
  localQuad(face,u+w*.48,v+.008,.012,h-.016,'#e9dfbf');
  localQuad(face,u+.009,v+h*.46,w-.016,.015,'#e4d9bc');
  localQuad(face,u-.015,v-.025,w+.029,.024,'#a19c7d');
 }
 let frontPaint=null;
 function drawFace(f){
  const mid=f.v.reduce((a,b)=>add(a,b),P(0,0,0)),m=pr(mul(mid,1/f.v.length));
  const roof=f.id.startsWith('roof'), skin=s.structure&&SKINS[s.structure.skin];
  const shades=skin?(roof?skin.roof:skin.wall):tint[f.id],high=shades[0],low=shades[1];
  const paint=m?grad(m.x,m.y-135,m.x+21,m.y+105,[[0,high],[1,low]]):low;
  if(f.id==='front')frontPaint=paint;
  poly(f.v,paint);
  if(f.v.length===3){
   for(let i=1;i<=10;i++){
    const s=i/13;
    const a=add(f.v[0],mul(sub(f.v[2],f.v[0]),s)),b=add(f.v[1],mul(sub(f.v[2],f.v[1]),s));
    line(a,b,'#8b907a75',1.2);
   }
   return;
  }
  if(roof){
   for(let z=1;z<13;z++){
    const k=z/13;line(UV(f,0,k),UV(f,1,k),skin?.roofSeam||'#303b3d9f',1.45);
    for(let a=0;a<11;a++){
     const x=(a+((z%2)?.57:0))/11;if(x>=.99)continue;
     line(UV(f,x,k),UV(f,x,k+.077),'#3946499e',.92);
    }
   }
   line(UV(f,0,0),UV(f,1,0),'#e4d7b5c0',2.3);return;
  }
  for(let i=1;i<20;i++){
   const y=i/21;
   const c=i%4===1?'#686f5730':i%4===2?'#f1dcaa38':'#8d907a15';
   localQuad(f,0,y-.032,1,.032,c);
   line(UV(f,0,y),UV(f,1,y),skin?.lap||'#5f655a69',1.23);
   line(UV(f,0,y-.007),UV(f,1,y-.007),'#f6e6c070',.72);
   const x=hash(i*91+f.id.length)*.77, len=.035+hash(i*7)*.14;
   line(UV(f,x,y+.025),UV(f,x+len,y+.021),'#6a6a5632',.8);
  }
  if(f.id==='front'){
   const wx=(s.practice||s.structure)?.051:.13, ww=(s.practice||s.structure)?.155:.18;
   paintGlass(f,wx,.36,ww,.42);paintGlass(f,.61,.34,.21,.44);
   for(const [x,w] of [[wx-.008,ww+.013],[.600,.230]]){
    localQuad(f,x,.266,w,.060,'#786c55');localQuad(f,x+.006,.308,w-.012,.024,'#adb377');
    for(let i=0;i<8;i++)localQuad(f,x+.009+i*w/8,.318,w*.037,.011+hash(i*3)*.016,i%3?'#658052':'#dc7650');
   }
   localQuad(f,.015,0,.022,1,'#f0e3c5');localQuad(f,.963,0,.022,1,'#e9debe');
   localQuad(f,.372,0,.205,.743,skin?.trim||'#ebdcc0');localQuad(f,.393,.013,.162,.711,skin?.door||'#87352c');
   localQuad(f,.410,.435,.114,.225,'#5b7b83');localQuad(f,.405,.095,.130,.210,skin?.doorInset||'#9b4837');
   const knob=pr(UV(f,.525,.355));if(knob)circle(knob.x,knob.y,2.5,2.4,'#edc076');
  }else if(f.id==='back'){paintGlass(f,.22,.39,.22,.38);paintGlass(f,.59,.38,.21,.39);}
  else {paintGlass(f,.29,.34,.19,.42);paintGlass(f,.66,.33,.17,.42);}
  line(UV(f,0,0),UV(f,1,0),'#4f5848',3);
  line(UV(f,0,1),UV(f,1,1),'#e5dbbb',2);
 }
 const queue=[];
 const enqueue=(p,paint)=>queue.push({z:worldCam(c,p).z,paint});
 for(const f of FACES){
  if(dot(sub(c.eye,f.v[0]),outward[f.id])<=0.002)continue;
  enqueue(mul(f.v.reduce((a,b)=>add(a,b),P(0,0,0)),1/f.v.length),()=>{
   drawFace(f);
   if(s.structure)for(const z of s.zones)if(z.surface===f.id)drawStructureFace(g,s,z,{pr,poly,line,circle,glow});
  });
 }
 if(s.structure)enqueue(P(3.43,1.65,LADDER.z),()=>drawLadder(s,{P,pr,line,poly}));
 const tree=P(5.70,0,6.45),shrubA=P(-5.35,0,-.48),shrubB=P(.85,0,-.52);
 for(const [p,kind,h,w] of [[tree,'oak',6.0,5.15],[shrubA,'shrub',.84,2.35],[shrubB,'shrub',.80,1.99]]){
  if(blocked(add(p,P(0,h*.45,0))))continue;
  enqueue(p,()=>{boxShadow(p.x+.25,p.z+.32,w*.46,w*.24);tile(art.atlas,p,h,w,atlas[kind]);});
 }
 function truckSide(z){
  const im=art.engine;if(!im?.naturalWidth)return;
  const aw=im.naturalWidth,ah=im.naturalHeight;
  function textured(src,dst){
   const [a,b,d]=src,[i,j,k]=dst;
   if(!i||!j||!k)return;
   const ux=b.x-a.x,uy=b.y-a.y,vx=d.x-a.x,vy=d.y-a.y,T=ux*vy-uy*vx;
   if(!T)return;
   const A=((j.x-i.x)*vy-(k.x-i.x)*uy)/T,B=((k.x-i.x)*ux-(j.x-i.x)*vx)/T;
   const C=((j.y-i.y)*vy-(k.y-i.y)*uy)/T,D=((k.y-i.y)*ux-(j.y-i.y)*vx)/T;
   g.save();g.beginPath();g.moveTo(i.x,i.y);g.lineTo(j.x,j.y);g.lineTo(k.x,k.y);g.closePath();g.clip();
   g.transform(A,C,B,D,i.x-A*a.x-B*a.y,i.y-C*a.x-D*a.y);g.drawImage(im,0,0);g.restore();
  }
  const x0=TRUCK.max.x,x1=TRUCK.min.x,up=TRUCK.max.y;
  for(let i=0;i<10;i++){
   const a=i/10,b=(i+1)/10,pa=x0+(x1-x0)*a,pb=x0+(x1-x0)*b;
   const l=pr(P(pa,up,z)),r=pr(P(pb,up,z)),d=pr(P(pb,0,z)),k=pr(P(pa,0,z));
   const t0=P(aw*a,0,0),t1=P(aw*b,0,0),t2=P(aw*b,ah,0),t3=P(aw*a,ah,0);
   textured([t0,t1,t2],[l,r,d]);textured([t0,t2,t3],[l,d,k]);
  }
 }
 function truckEnd(x,front){
  const a=TRUCK.min.z,b=TRUCK.max.z,w=b-a;
  const face=(u,v,y,yy,color)=>poly([P(x,y,a+u*w),P(x,y,a+v*w),P(x,yy,a+v*w),P(x,yy,a+u*w)],color);
  face(.02,.98,.39,2.37,front?'#b9332d':'#9b3329');
  face(.00,1,.35,.53,'#998f79');face(.02,.98,.68,.79,'#e7b64a');
  if(front){
   face(.10,.90,1.57,2.20,'#334c52');
   face(.13,.87,1.69,2.11,'#56747a');
   face(.489,.518,1.57,2.22,'#92332d');
   face(.22,.78,.72,1.32,'#485351');
   for(let i=0;i<5;i++)face(.239,.760,.74+i*.11,.78+i*.11,'#919789');
   face(.08,.21,.84,1.03,'#f2d991');face(.79,.92,.84,1.03,'#f2d991');
  }else{
   face(.21,.79,.89,2.12,'#5b6460');
   for(let n=0;n<10;n++)face(.22,.78,.93+n*.115,.96+n*.115,'#96988a');
   face(.06,.14,.65,.91,'#f58659');face(.86,.94,.65,.91,'#f58659');
  }
 }
 function stagedEnginePanels(cabFront,cabBack,cap=false){
  const t=TRUCK,from=t.min.x,to=t.max.x,za=t.min.z,zb=t.max.z;
  const bridge=(x,h,w)=>[P(x,h,za+(1-w)*.5*(zb-za)),P(x,h,zb-(1-w)*.5*(zb-za))];
  const profile=[[from+.025,1.14,.79],[from+.46,1.33,.87],[from+.91,1.96,.91],[from+1.31,2.40,.91],
    [from+2.56,2.40,.96],[from+2.70,2.20,.99],[from+3.40,2.10,.98],
    [from+3.65,2.26,.985],[to-.17,2.25,.995],[to-.017,2.17,.995]];
  if(!cap)for(let i=1;i<profile.length;i++){
   const a=bridge(...profile[i-1]),b=bridge(...profile[i]);
   if(c.eye.y>Math.min(a[0].y,b[0].y)){
    poly([a[0],b[0],b[1],a[1]],i===3?'#2e444a':i===6?'#887b67':i===8?'#73312b':'#aa3f33');
    if(i===3)line(add(a[0],P(.12,.075,.058)),add(a[1],P(.12,.075,-.058)),'#99a69e',1.5);
   }
  }
  if(!cap)for(const x of [from+1.46,from+1.74]){
   const z=(za+zb)*.5,h=2.427;
   plane(x,z-.63,x+.10,z+.63,'#91302f',h);
   plane(x+.012,z-.58,x+.085,z-.38,'#d15e48',h+.004);
   plane(x+.012,z+.39,x+.085,z+.58,'#d15e48',h+.004);
  }
  if(!cap)return;
  const end=(x,a,b,y,Y,ink)=>poly([P(x,y,a),P(x,y,b),P(x,Y,b),P(x,Y,a)],ink);
  if(cabFront){
   const a=za+.18,b=zb-.18,x=from-.007,w=b-a;
   for(const z of [za,zb]){
    const k=z===za?a:b;
    poly([P(x,.45,k),P(x+.51,.41,z),P(x+.68,1.45,z),P(x,1.15,k)],'#8d3329');
    poly([P(x-.023,.32,k),P(x+.45,.32,z),P(x+.47,.43,z),P(x-.025,.44,k)],'#9e9384');
   }
   const pr0=pr(P(x,.4,a)),pr1=pr(P(x,1.16,b));
   const paint=pr0&&pr1?grad(pr0.x,pr0.y,pr1.x,pr1.y,[[0,'#813127'],[.44,'#b34231'],[1,'#994138']]):'#a33c31';
   end(x,a,b,.34,1.16,paint);end(x-.022,a-.08,b+.08,.31,.44,'#c4baa5');
   end(x-.025,a+w*.20,a+w*.80,.47,1.03,'#626761');
   for(let i=0;i<6;i++)end(x-.031,a+w*.23,a+w*.77,.50+i*.079,.527+i*.079,i%2?'#b4ada0':'#9b9a8d');
   for(const f of [.02,.85]){end(x-.021,a+w*f,a+w*(f+.12),.73,.95,'#ded1a3');end(x-.024,a+w*f,a+w*(f+.12),.62,.71,'#ca8650');}
  }
  if(cabBack){
   const a=za+.048,b=zb-.048,w=b-a,x=to+.008;
   end(x,a,b,.37,2.18,'#9b3c34');end(x+.015,a+w*.17,a+w*.83,.73,1.98,'#6f776f');
   for(let i=0;i<10;i++)end(x+.018,a+w*.185,a+w*.815,.76+i*.119,.792+i*.119,'#a2a398');
   end(x+.02,a,b,.38,.52,'#a09b88');
   for(const f of [.04,.88]){end(x+.022,a+w*f,a+w*(f+.072),.60,.81,'#ee8b64');end(x+.023,a+w*f,a+w*(f+.072),1.77,1.91,'#bd5848');}
  }
 }
 if(!blocked(add(EN,P(0,1.28,0)),true))enqueue(EN,()=>{
  boxShadow(EN.x,EN.z,3.3,1.22,.32);
  const t=TRUCK,top=t.max.y-.14;
  if(!s.safety&&c.eye.y>top)poly([P(t.min.x,top,t.min.z),P(t.max.x,top,t.min.z),P(t.max.x,top,t.max.z),P(t.min.x,top,t.max.z)],'#a83e30');
  const viewFront=c.eye.x<t.min.x,viewRear=c.eye.x>t.max.x;
  if(s.safety)stagedEnginePanels(viewFront,viewRear);
  if(c.eye.z>t.max.z)truckSide(t.max.z);
  else if(c.eye.z<t.min.z)truckSide(t.min.z);
  if(s.safety)stagedEnginePanels(viewFront,viewRear,true);
  else if(viewFront)truckEnd(t.min.x,true);
  else if(viewRear)truckEnd(t.max.x,false);
  const p=pr(P(EN.x-.5,.61,t.max.z));
  if(p)circle(p.x,p.y,Math.max(1,p.k*.075),Math.max(1,p.k*.061),'#b7a57e');
  label(s.structure?'ENGINE STAGING':s.t>=32?'REFILL':'ENGINE',pr(add(EN,P(0,3.00,0))),s.t>=32||s.structure?'#acdbc3':'#ffe7af');
 });
 const ems=s.safety?.ems;
 if(ems){
  const u=clamp((s.t-ems.from)/(ems.at-ems.from),0,1),goal=ems.location;
  const p=P(ems.start.x+(goal.x+.57-ems.start.x)*u,0,ems.start.z+(goal.z-.42-ems.start.z)*u);
  if(!blocked(add(p,P(0,.9,0))))enqueue(p,()=>{
   boxShadow(p.x,p.z,.30,.22);tile(art.crew,p,1.78,.59,null,1,reduced?0:-Math.abs(Math.sin(s.t*9))*2.1*(1-u));
   label('RESCUE / EMS',pr(add(p,P(0,1.96,0))),'#e9eab6');
  });
 }
 if(s.resident.state!=='safe'&&!blocked(add(s.resident.p,P(0,.85,0))))enqueue(s.resident.p,()=>{
  const r=s.resident,bob=!reduced&&r.moving?-Math.abs(Math.sin(r.gait))*.8:0;
  boxShadow(r.p.x,r.p.z,.31,.24,.30);tile(art.resident,r.p,1.76,.61,null,1,bob);
  label(r.state==='waiting'?'RESIDENT':'FOLLOWING',pr(add(r.p,P(0,2.03,0))));
 });
 queue.sort((a,b)=>b.z-a.z).forEach(x=>x.paint());
 if(s.structure?.guide&&s.structure.access==='ground'){
  const q=s.structure.guide;
  // A game navigation hint, shown only after choosing Ladder.
  for(let i=0;i<3;i++){
   const x=q.x-.26+i*.26;
   plane(x-.047,q.z-.105,x+.047,q.z+.105,'#d0de9cba',.028);
  }
 }
 if(s.practice&&frontPaint)drawPanel(g,s,{pr,poly,line,glow,circle,blocked,eye:c.eye,facePaint:frontPaint,eave:EAVE});

 if(s.resident.state==='following'){
  const ring=(radius)=>Array.from({length:20},(_,i)=>{
   const a=i*Math.PI/10;return add(HANDOFF,P(Math.sin(a)*radius,.024,Math.cos(a)*radius));
  });
  const footprint=ring(.86);
  poly(footprint,'#8bd79847');
  for(let i=0;i<footprint.length;i++)if(i%5!==4)line(footprint[i],footprint[(i+1)%footprint.length],'#b1efb9ae',2.6);
  const p=add(HANDOFF,P(0,.47,0));if(!blocked(p))label('SAFE HANDOFF',pr(p),'#c2f8ca');
 }
 const outlet=coupling(s),pump=P(EN.x-.5,.61,TRUCK.max.z+.021);
 const access=s.structure?.access,climbing=access==='ladder'||access==='transfer',high=access==='roof'||climbing;
 const hoseBase=P(LADDER.x+.04,.035,LADDER.z+.43);
 const staged=s.structure&&((high&&s.safety)||s.structure.tool!=='nozzle');
 const groundEnd=staged?(s.structure.nozzlePark||hoseBase):P(s.p.x,outlet.y,s.p.z);
 const route=visibleRoute(s,pump,high&&!staged?hoseBase:groundEnd);
 const fix=(p,i)=>P(p.x,i===0?pump.y:i===route.length-1&&!high&&!staged?outlet.y:.045,p.z);
 const hose=[];
 const tool=s.practice?.tool||s.structure?.tool;
 const toolEquipped=climbing||s.safety?.fall||s.safety?.injury||tool&&tool!=='nozzle';
 const feet=high?elevatedFeet(s,climbing):s.feet;
 const bodyPr=c.mode==='third'?figureProject(c,s.p):pr;
 const viewFoot=c.mode==='third'?bodyPr(s.p):null,viewHead=c.mode==='third'?bodyPr(add(s.p,P(0,1.85,0))):null;
 const bodyDirection=P(Math.sin(s.bodyYaw),0,Math.cos(s.bodyYaw));
 const bodySide=dot(bodyDirection,c.right),bodyForward=dot(bodyDirection,c.face);
 const profile=Math.abs(bodySide)>.75,facing=bodySide>=0?1:-1;
 const key=climbing?'carryBack':profile?'carrySide':bodyForward>=0?'carryBack':'carryFront', carryArt=art[key];
 // Root the gear and nozzle in the same pelvis used by the leg rig.
 // When the planted leg takes weight, the whole figure (not just the
 // knees) moves over it. Keep the hose endpoints in this transform.
 const hips0=c.mode==='third'?bodyPr(add(s.p,P(0,1.012,0))):null;
 const hips1=c.mode==='third'?bodyPr(pelvisPose(s.p,s.bodyYaw,feet)):null;
 const dx=hips1&&hips0?(hips1.x-hips0.x):0;
 const dy=hips1&&hips0?(hips0.y-hips1.y):0;
 const coherent=s.structure&&c.mode==='third'&&!climbing&&!s.safety?.injury&&!s.safety?.fall?responderPose(s,c,bodyPr,selection,pr,worldLegs(s.p,s.bodyYaw,feet,reduced?0:s.pace),reduced,sweep):null;
 const pose=coherent||(viewFoot&&viewHead&&carryArt?.naturalWidth?carryBounds({x:viewFoot.x+dx,y:viewFoot.y},viewHead,carryArt,carries[key],profile?facing:1,dy):null);
 for(let i=0;i<route.length-1&&(!toolEquipped||s.structure);i++){
  const a0=fix(route[i],i),a1=fix(route[i+1],i+1);
  const last=i===route.length-2;
  const span=Math.max(.02,Math.hypot(a1.x-a0.x,a1.z-a0.z));
  const end=last&&pose&&!high&&!staged?Math.max(0,1-Math.min(.68,span*.82)/span):1;
  const steps=Math.max(7,Math.min(65,Math.ceil(span*5)));
  for(let j=0;j<=steps;j++){
   const f=end*j/steps, d0=f*span,d1=(1-f)*span;
   const lift0=i===0?(a0.y-.035)*Math.max(0,1-d0/.67)**2:0;
   const lift1=last&&!pose&&!high&&!staged?(a1.y-.035)*Math.max(0,1-d1/.67)**2:0;
   const p=P(a0.x+(a1.x-a0.x)*f,.035+lift0+lift1,a0.z+(a1.z-a0.z)*f);
   const q=blocked(p)?null:pr(p);hose.push(q);
  }
 }
 if(high&&!toolEquipped&&!staged){
  const top=ladderPoint(3.27), edge=P(top.x,top.y,LADDER.z+.45);
  const tether=[hoseBase,edge,P(LANDING.x,LANDING.y+.04,LADDER.z+.47),P(s.p.x,s.p.y+.07,s.p.z)];
  for(let i=1;i<tether.length;i++)for(let j=0;j<=12;j++){
   const a=tether[i-1],b=tether[i],f=j/12;
   const p=add(a,mul(sub(b,a),f));if(i===3)p.y=Math.max(p.y,roofY(p.x)+.052);
   hose.push(blocked(p)?null:pr(p));
  }
 }
 if(pose&&!toolEquipped){
  const last=hose[hose.length-1]||pr(add(s.p,P(-.13,.045,.22)));
  if(last){
   const c0=hoseCurve(last,pose.inlet,pose.neck);
   for(let i=1;i<=14;i++)hose.push({...curvePoint(c0,i/14),k:viewFoot.k});
  }
 }
 for(const [color,mult,dy0] of [['#3a4535',1.28,0],['#b89462',1,0],['#f1ca88',.19,-.20]]){
  for(let i=1;i<hose.length;i++){
   const a=hose[i-1],b=hose[i];if(!a||!b)continue;
   const w=clamp(b.k*.069,1.2,10);
   stroke2({x:a.x,y:a.y+w*dy0},{x:b.x,y:b.y+w*dy0},color,Math.max(.6,w*mult));
  }
 }
 if(staged&&!blocked(groundEnd)){
  const connector=pr(groundEnd),nozzleTip=pr(add(groundEnd,P(.15,.027,.23)));
  if(connector&&nozzleTip){
   const size=clamp(connector.k*.065,2,10);stroke2(connector,nozzleTip,'#3b4440',size*1.22);
   stroke2(connector,mixGround(connector,nozzleTip,.29),'#baa779',size*1.19);
  }
 }
 // Fire grows out of each actual surface. Dark hot cores remain
 // visible low down; smoke and hot chips drift with a shared breeze.
 for(const [i,z] of s.zones.entries()){
  if(s.practice&&s.practice.open<.75||s.structure&&!z.exposed&&!z.breached)continue;
  if(z.heat<=3&&z.wet<.13)continue;
  const direction=outward[z.surface], base=add(z.p,mul(direction,.065)),q=pr(base);
  if(!q||blocked(base))continue;
  const k=clamp(q.k*.019,.30,3.4),heat=clamp(z.heat/100,.04,1),flameH=(36+z.heat*.72)*k;
  const wind=.38, smoke=(z.lit?.19:0)+heat*.17, rhythm=reduced?0:s.t;
  for(let j=0;j<(z.lit?16:9);j++){
   const u=mod(rhythm*.46+j*.079,1), n=hash(j*13+i*41), spread=(n-.5)*(17+u*58);
   const x=q.x+(u*u*99*wind+spread)*k, y=q.y-flameH*(.52+u*1.15)-u*53*k,r=(14+u*39+n*8)*k;
   circle(x,y,r,r*.76,glow(x,y,r,`rgba(45,41,38,${(1-u)*smoke})`,'#302c2800'));
  }
  if(!z.lit){
   if(z.wet>.17)for(let j=0;j<6;j++){
    const u=mod(rhythm*.93+j*.21,1),x=q.x+((j-2.5)*11+u*22)*k,y=q.y-(7+u*54)*k;
    const r=(5+u*13)*k;
    circle(x,y,r,r*.61,glow(x,y,r,`rgba(232,242,234,${z.wet*(1-u)*.36})`,'#edf6ed00'));
   }
   continue;
  }
  circle(q.x,q.y+2*k,31*k,16*k,glow(q.x,q.y,33*k,'#34251aa6','#5b311300'));
  circle(q.x,q.y-10*k,45*k,38*k,glow(q.x,q.y,48*k,'#ff9b3159','#ff8c2000'));
  for(let j=0;j<10;j++){
   const salt=j*13+i*59,seed=hash(salt+.33),phase=seed*6.283;
   const flicker=reduced?1:1+Math.sin(s.t*(7+j*.31)+phase)*.24+Math.sin(s.t*14.5+phase)*.10;
   const x=q.x+(j-4.5)*6.4*k,y=q.y+(seed*6-3)*k;
   const len=flameH*(.27+.75*seed)*flicker, w=(7+hash(salt+.53)*9)*k;
   const lean=(wind*len*.67+Math.sin(rhythm*9+phase)*w*.32);
   g.beginPath();g.moveTo(x-w*.78,y);
   g.bezierCurveTo(x-w*.98,y-len*.29,x+lean*.16-w*.47,y-len*.55,x+lean,y-len);
   g.bezierCurveTo(x+lean*.42+w*.78,y-len*.59,x+w*1.25,y-len*.31,x+w*.68,y+.04*len);
   g.quadraticCurveTo(x,y+6*k,x-w*.78,y);
   g.fillStyle=grad(x,y-len,x,y,[[0,'#ff713508'],[.18,'#e63b19a3'],[.51,'#ff801bd9'],[.80,'#ffbd43f0'],[1,'#ffffc1']]);g.fill();
  }
  if(!reduced)for(let j=0;j<10;j++){
   const u=mod(s.t*(.45+hash(j+i)*.32)+j*.103,1);
   const x=q.x+(Math.sin(j*12.1+u*6)*19+52*u*u)*k,y=q.y-flameH*(u+.10)-u*48*k;
   const r=Math.max(.6,1.7*k*(1-u));
   circle(x,y,r,r*.64,`rgba(255,188,96,${(1-u)*.85})`);
  }
 }
 const im=art.nozzle, arm=c.mode==='first'&&!toolEquipped&&im?.naturalWidth?im:null;
 let handline=null;
 if(arm){
  const aim0=selection?pr(selection.p):null,flight=selection?launch(s,selection):null;
  const t=flight?Math.min(flight.t*.47,.24):0;
  const early=flight?pr(ballistic(flight.start,add(flight.v,P(0,flight.lift,0)),t)):null;
  // Aim the illustrated barrel at the early trajectory, not at an
  // independently drawn beam or a static diagonal.
  const aim=early&&early.y>-100&&early.x>-100&&early.x<W+100?early:aim0||{x:W*.50,y:H*.44};
  const sway=reduced?0:Math.sin(s.gait)*Math.min(6.8,Math.hypot(s.v.x,s.v.z)*1.3);
  const pressure=s.spraying&&!reduced?Math.sin(s.t*37)*.68:0;
  handline=linePose(aim,W,H,arm.naturalHeight/arm.naturalWidth,sway+pressure);
 }
 if(s.spraying&&selection){
  const flight=launch(s,selection),fan=s.mode==='fan',t=Math.min(.19,Math.max(.036,flight.t*.40));
  const join=pr(ballistic(flight.start,add(flight.v,P(0,flight.lift,0)),t));
  const d=pose&&join?{muzzle:pose.tip,direction:normal(P(join.x-pose.tip.x,join.y-pose.tip.y,0))}:null;
  drawStream(g,streamPath(flight,s.flowAge,{pr,device:handline||d,joinTime:t,join,blocked}),fan,reduced?0:s.t*62);
 }
 for(const d of s.drops){
  if(blocked(d.p))continue;
  let a=pr(d.previous),b=pr(d.p);
  if(pose){
   const t=Math.min(.17,Math.max(.03,d.duration*.32));
   const join=pr(ballistic(d.origin,d.startVelocity,t));
   if(join){
    const dirLen=Math.hypot(join.x-pose.tip.x,join.y-pose.tip.y)||1;
    const device={muzzle:pose.tip,direction:{x:(join.x-pose.tip.x)/dirLen,y:(join.y-pose.tip.y)/dirLen}};
    a=visualDrop(device,join,a,d.previousAge,t);b=visualDrop(device,join,b,d.age,t);
   }
  }
  if(handline){
   let t=Math.min(.23,Math.max(.043,d.duration*.43)),join=pr(ballistic(d.origin,d.startVelocity,t));
   if(!join){t=Math.min(.31,d.duration*.71);join=pr(ballistic(d.origin,d.startVelocity,t));}
   if(!join)continue;
   a=visualDrop(handline,join,a,d.previousAge,t);b=visualDrop(handline,join,b,d.age,t);
  }
  const w=clamp((b?.k||pr(d.p)?.k||110)*(.009+Math.min(.020,d.age*.046)),.85,3.6);
  stroke2(a,b,d.fan?'#d0ebeb9c':'#dcecef86',w);
  if(b&&d.age>.037&&hash(d.duration*1000+d.startVelocity.x*23)>.73)
   circle(b.x,b.y,w*.88,w*.59,'#f2fcf7a8');
 }
 for(const [i,d] of s.splashes.entries()){
  if(blocked(d.p))continue;
  const q=pr(d.p);if(!q)continue;
  const u=clamp(1-d.life/.27,0,1),k=clamp(q.k*.010,.42,3.1);
  const a=(1-u)**1.6;
  const r=(4.5+u*23)*k;
  circle(q.x,q.y,r,r*.67,glow(q.x,q.y,r,`rgba(218,235,231,${a*.37})`,'#dbeae000'));
  if(i%2!==0)continue;
  const n=outward[d.surface]||P(0,1,0);
  const across=normal(cross(Math.abs(n.y)>.95?P(0,0,1):P(0,1,0),n));
  for(let j=0;j<7;j++){
   const r0=hash(j*13+d.p.x*31+d.p.y*118),r1=hash(j*29+d.p.z*43+d.p.y*71);
   const bounce=add(d.p,add(mul(n,(.035+u*(.12+r0*.49))),add(mul(across,(r0-.5)*u*1.12),P(0,u*(.17+r1*.72)-u*u*.35,0))));
   const p=pr(bounce);
   if(p)circle(p.x,p.y,k*(.56+r0*.96),k*(.45+r1*.74),`rgba(242,249,240,${a*.68})`);
  }
 }
 function bootArt(pose){
  const heel=bodyPr(pose.heel),toe=bodyPr(pose.toe),sole=bodyPr(pose.foot),kit=art.legKit;
  if(!heel||!toe||!sole||!kit?.naturalWidth)return;
  const dir=toe.x>=heel.x?1:-1,dx=toe.x-heel.x,dy=toe.y-heel.y;
  const side=Math.abs(dx)>sole.k*.133,strideWidth=Math.max(sole.k*.178,Math.hypot(dx,dy)+sole.k*.085);
  const width=side?strideWidth:sole.k*.170,h=sole.k*.159;
  if(pose.foot.y<.008)circle(sole.x,sole.y+1,sole.k*.144,sole.k*.052,'#2532214a');
  const [sx,sy,sw,sh]=legTextures[side?'bootSide':'bootFront'],crop=side?.43:.48;
  g.save();g.translate((toe.x+heel.x)*.50,sole.y+sole.k*.026);
  g.rotate(clamp(Math.atan2(dy,Math.abs(dx)||1),-.34,.34)*dir);g.scale(dir,1);
  g.drawImage(kit,sx,sy+sh*crop,sw,sh*(1-crop),-width*.50,-h,width,h);g.restore();
 }
 if(c.mode==='third'&&s.safety?.injury){
  const q=pr(s.p),kit=art.backCrew;
  if(q&&kit?.naturalWidth){
   const width=clamp(q.k*.66,20,208),length=clamp(q.k*1.71,38,284);
   boxShadow(s.p.x,s.p.z,.78,.39,.25);
   g.save();g.translate(q.x,q.y-3);g.rotate(-1.33);
   g.drawImage(kit,-width*.5,-length*.82,width,length);g.restore();
  }
 }else if(coherent){
  if(!high)boxShadow(s.p.x,s.p.z,.35,.26,.30);
  drawResponder(g,s,coherent,art);
 }else if(c.mode==='third'){
  if(viewFoot&&viewHead&&pose&&carryArt){
   if(!high)boxShadow(s.p.x,s.p.z,.35,.25,.30);
   const limbs=worldLegs(s.p,s.bodyYaw,feet,reduced?0:s.pace);
   const panels=limbs.flatMap((limb,i)=>turnoutPanels(limb,s.bodyYaw,c.eye,i===0));
   const pieces=panels.map(({v,center,color,uv,shade})=>({depth:worldCam(c,center).z,paint:()=>uv?textile(v,uv,shade,color,bodyPr):flatPoly(v.map(bodyPr),color)}));
   for(const limb of limbs)pieces.push({depth:worldCam(c,limb.ankle).z-.086,paint:()=>bootArt(limb)});
   pieces.sort((a,b)=>b.depth-a.depth).forEach(p=>p.paint());
   const cut=carries[key].cut;
   g.save();g.translate(pose.face<0?pose.x+pose.w:pose.x,pose.y);g.scale(pose.face,1);
   const portion=climbing?.79:1;
   g.drawImage(carryArt,0,0,carryArt.naturalWidth*portion,carryArt.naturalHeight*cut,0,0,pose.w*portion,pose.h*cut);g.restore();
   // A small alloy ring makes the boundary between the equipment art
   // and the world hose legible even against tan clothing.
   if(tool==='pike'&&!climbing){
    const action=s.practice||s.structure;
    const shaft=pose.inlet,phase=action.swing>0?Math.sin(Math.PI*(1-action.swing/(s.structure?.55:.52))):0;
    const q=action.tip&&phase>.02?pr(action.tip):null;
    const goal=q?{x:shaft.x+(q.x-shaft.x)*phase,y:shaft.y+(q.y-shaft.y)*phase}:null;
    const end=goal||{x:shaft.x+(profile?facing:-1)*pose.h*.21,y:shaft.y-pose.h*.35};
    const width=clamp(viewFoot.k*.048,2.5,8);
    stroke2({x:shaft.x-(end.x-shaft.x)*.48,y:shaft.y-(end.y-shaft.y)*.48},end,'#503726',width*1.5);
    stroke2(shaft,end,'#bc855a',width);
    stroke2(end,{x:end.x+width*2.5,y:end.y+width*.31},'#aab7b3',width*1.2);
   }
   const coupled=hose[hose.length-1];
   if(coupled){
    stroke2({x:pose.inlet.x+(pose.inlet.x-pose.neck.x)*.14,y:pose.inlet.y+(pose.inlet.y-pose.neck.y)*.14},
      pose.inlet,'#443e2f',clamp(viewFoot.k*.082,2.2,12));
    stroke2({x:pose.inlet.x+(pose.inlet.x-pose.neck.x)*.10,y:pose.inlet.y+(pose.inlet.y-pose.neck.y)*.10},
      pose.inlet,'#ac9a78',clamp(viewFoot.k*.050,1.3,8));
   }
  }
 }else if(handline){
  const v=handline;
  g.save();g.translate(v.x,v.y);g.rotate(v.angle);g.scale(v.mirror,1);
  g.drawImage(arm,-v.w*v.cx,-v.h*v.cy,v.w,v.h);g.restore();
 }
 if(climbing)drawClimbArms(g,s,{P,pr,stroke2,circle},c.mode==='first',art.nozzle);
 else if(toolEquipped&&!s.safety?.injury&&!s.safety?.fall)drawPracticeTool(g,s,c.mode,W,H,selection,pr,reduced);
 const reading=activeThermal(s);
 if(selection&&!look&&!reading&&!sweep){
  const p=pr(selection.p);if(p&&p.x>=14&&p.y>=16&&p.x<W-14&&p.y<H-14){
   g.beginPath();g.arc(p.x,p.y,s.mode==='fan'?13:8,0,Math.PI*2);g.strokeStyle='#254038';g.lineWidth=3.2;g.stroke();
   g.strokeStyle=launch(s,selection).reachable?'#e6fafa':'#ffca84';g.lineWidth=1.15;g.stroke();
  }
 }
 if(sweep)drawThermalSweep(g,pr(sweep.hit),sweep,W,H);
 else if(reading)drawThermal(g,reading,W,H,reading.hit?pr(reading.hit):null);
}
