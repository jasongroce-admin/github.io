import {drawFlameBank} from './flame-art.js';
import {paintCottageMaterials} from './lot-surface-art.js';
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
const windbreak=[[-23,-14,5.8],[-18,-17,4.4],[-28,-4,6.7],[-25,6,5.0],[-23,16,6.2],[-16,20,5.4],[-11,24,6.4],[-1,21,4.4],[5,24,6.1],[11,20,5.4],[17,18,6.5],[23,13,5.1],[23,2,6.4],[21,-13,5.0],[12,-17,5.9],[3,-18,4.8]];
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
 if(s.structure?.level===2){
  // Warm gravel under the ladder, deeper eave shade, and two irrigated
  // planting beds give the approach a readable ground plane.
  poly([P(-6.48,.017,6.05),P(2.76,.017,6.05),P(5.46,.017,7.34),P(-4.91,.017,8.28)],'#344d3238');
  plane(2.79,.22,4.43,5.98,'#687953',.024);
  plane(2.84,.25,3.15,5.95,'#45483b',.030);
  plane(3.16,1.79,4.45,3.55,'#a59b79',.032);
  plane(3.19,1.82,4.41,3.51,'#c1ae86',.034);
  for(let i=0;i<57;i++){
   const x=3.20+hash(i*33+5)*1.18,z=1.86+hash(i*85+7)*1.59;
   const k=.014+hash(i*11)*.030;
   plane(x,z,x+k,z+k*.68,['#d4c3a2','#a89b7f','#796e5e','#928263','#d9cfaa'][i%5],.039);
  }
  for(const [l,r] of [[-6.15,-4.02],[-1.20,2.45]]){
   plane(l,-.81,r,-.16,'#657345',.033);
   plane(l+.05,-.77,r-.07,-.17,'#534d3f',.035);
   for(let i=0;i<18;i++){
    const x=l+.12+hash(i*17)*Math.max(.2,r-l-.19),z=-.73+hash(i*21)*.49;
    const k=hash(i*13)*.04+.03;
    const p=pr(P(x,.048,z));
    if(p)circle(p.x,p.y,Math.max(.6,p.k*k),Math.max(.45,p.k*k*.49),['#7b7460','#716147','#46493c'][i%3]);
   }
  }
 }
 const UV=(face,x,y)=>{
  const [a,b]=face.v,d=face.v.at(-1);
  return add(a,add(mul(sub(b,a),x),mul(sub(d,a),y)));
 };
 let frontPaint=null;
 function drawFace(f){
  const mid=f.v.reduce((a,b)=>add(a,b),P(0,0,0)),m=pr(mul(mid,1/f.v.length));
  const roof=f.id.startsWith('roof'),skin=s.structure&&SKINS[s.structure.skin];
  const [high,low]=skin?(roof?skin.roof:skin.wall):tint[f.id];
  const paint=paintCottageMaterials(f,{skin,high,low,m,grad,poly,uv:UV,line,circle,pr,wideWindow:!(s.practice||s.structure)});
  if(f.id==='front')frontPaint=paint;
 }
 const queue=[];
 const enqueue=(p,paint)=>queue.push({z:worldCam(c,p).z,paint});
 for(const f of FACES){
  if(dot(sub(c.eye,f.v[0]),outward[f.id])<=0.002)continue;
  enqueue(mul(f.v.reduce((a,b)=>add(a,b),P(0,0,0)),1/f.v.length),()=>{
   drawFace(f);
   if(s.structure)for(const z of s.zones)if(z.surface===f.id)drawStructureFace(g,s,z,{pr,poly,line,circle,glow});
   if(!s.structure&&!s.practice)for(const z of s.zones){
    if(z.surface!==f.id||!z.scorch)continue;
    const radius=z.id==='porch'?.28:.44,roof=f.id.startsWith('roof');
    const center=add(z.p,mul(outward[f.id],.018));
    for(const [layer,opacity] of [[1,.50],[.74,.50],[.45,.34]]){
     const edge=Array.from({length:15},(_,j)=>{
      const a=j*2*Math.PI/15,scale=layer*radius*(.82+hash(j*12.9+layer)*.31);
      const dx=Math.cos(a)*scale,dy=Math.sin(a)*scale*(roof?1:1.53);
      return add(center,roof?P(dx,-dx*.475,dy):P(dx,Math.max(.12-center.y,dy+.15*layer),0));
     });
     poly(edge,'rgba(40,30,23,'+(opacity*z.scorch)+')');
    }
   }

  });
 }
 if(!s.structure&&!s.practice)enqueue(P(-3.59,.41,FRONT-.21),()=>{
  // The wood planter is the porch fire source, beside the door.
  const z=s.zones.find(z=>z.id==='porch'),darkness=z?.scorch||0;
  const x0=-3.92,x1=-3.25,front=FRONT-.32,back=FRONT-.055,y0=.118,y1=.46;
  const ink=darkness>.30?'#453026':'#795837';
  poly([P(x0,y0,front),P(x1,y0,front),P(x1,y1,front),P(x0,y1,front)],ink);
  poly([P(x0,y1,front),P(x1,y1,front),P(x1,y1,back),P(x0,y1,back)],'#29241c');
  for(let i=1;i<4;i++)line(P(x0,y0+(y1-y0)*i/4,front-.004),P(x1,y0+(y1-y0)*i/4,front-.004),'#b18b6556',1);
 });
 if(s.structure)enqueue(P(3.43,1.65,LADDER.z),()=>drawLadder(s,{P,pr,line,poly}));
 if(s.structure?.level===2){

  for(const [i,[x,z,h]] of windbreak.entries()){
   const p=P(x,0,z);
   if(blocked(add(p,P(0,h*.49,0))))continue;
   enqueue(p,()=>{g.save();g.globalAlpha=.86+(i%3)*.05;boxShadow(x+.6,z+.4,h*.34,h*.21,.18);tile(art.atlas,p,h,h*(.73+(i%4)*.043),atlas.oak,i%2?-1:1);g.restore();});
  }
  for(let k=1;k<8;k++){
   const z=-4.42+(FRONT+4.42)*k/8;
   plane(-3.46,z,-1.40,z+.019,'#6f7163',.039);
   plane(-3.46,z+.020,-1.40,z+.034,'#ded3b2',.039);
  }
 }
 const tree=P(5.70,0,6.45),shrubA=P(-5.35,0,-.48),shrubB=P(.85,0,-.52);
 for(const [p,kind,h,w] of [[tree,'oak',s.structure?.level===2?5.15:6.0,s.structure?.level===2?4.34:5.15],[shrubA,'shrub',.84,2.35],[shrubB,'shrub',.80,1.99]]){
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
  if(!z.lit){
   if(z.wet>.15)for(let j=0;j<7;j++){
    const u=mod((reduced?0:s.t)*.81+j*.19,1),x=q.x+((j-3)*9+u*25)*k,y=q.y-(7+u*44)*k;
    const r=(5+u*14)*k;
    circle(x,y,r,r*.66,glow(x,y,r,`rgba(234,246,241,${z.wet*(1-u)*.42})`,'#edf6ed00'));
   }
   continue;
  }
  drawFlameBank(g,{x:q.x,y:q.y,width:(z.id==='porch'?29:68)*k,height:z.id==='porch'?flameH*.72:flameH,heat,time:s.t,seed:2.2+i*.87,wind:.32,reduced});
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
