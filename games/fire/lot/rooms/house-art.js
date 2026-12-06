import {drawRoomSkyline,drawYardTrees} from './yard-art.js';
import {surfaceDetail} from './surface-detail.js';
// Shared, world-anchored styling for both sides of the same home.
// All rendering is separate from picking, collision and fire simulation.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const hash=n=>{const t=Math.sin(n*143.217+.81)*37817.77;return t-Math.floor(t);};
const ink=(rgb,m=1)=>`rgb(${rgb.map(t=>Math.round(clamp(t*m,0,255))).join(',')})`;
const v=(x,y,z)=>({x,y,z});
const mix=(a,b,t)=>v(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t);
const mat=(a,light)=>ink(a,light);
export const finishes={
 cottage:{siding:[153,178,151],trim:[243,217,179],roof:[68,89,94],room:[219,201,174],panel:[95,120,109],entry:[124,64,47]},
 garage:{siding:[166,181,172],trim:[215,215,192],roof:[85,100,108],room:[187,184,163],panel:[109,123,119],entry:[97,103,83]},
 trailer:{siding:[212,211,183],trim:[228,216,188],roof:[107,124,126],room:[206,188,170],panel:[132,114,112],entry:[113,129,108]}
};
export function houseLook(build){
 return finishes[build]||finishes.cottage;
}
export function roomContains(shell,x,z){
 // Use the actual concave footprint; the missing leg of the L is a yard.
 let inside=false;
 for(let i=0,j=shell.length-1;i<shell.length;j=i++){
  const [ax,az]=shell[i],[bx,bz]=shell[j];
  if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside;
 }
 return inside;
}
export function roomVisuals(modelId,outline){
 const [l,r]=[Math.min(...outline.map(x=>x[0])),Math.max(...outline.map(x=>x[0]))+1];
 const [a,b]=[Math.min(...outline.map(x=>x[1])),Math.max(...outline.map(x=>x[1]))+1];
 const over=.24,eave=2.75,wallTop=2.60,peak=modelId==='cottage'?4.12:3.18;
 const ridge=modelId==='cottage'?(l+outline[3][0]+1)*.5:(l+r)*.5;
 const left=l-over,right=r+over;
 const height=x=>modelId==='garage'?eave+.69*(right-x)/(right-left):
  x<=ridge?eave+(peak-eave)*(x-left)/(ridge-left):eave+(peak-eave)*(right-x)/(right-ridge);
 const roof=[],edge=(x,z)=>v(x,height(x),z);
 const slices=(x1,x2)=>modelId==='garage'||ridge<=x1||ridge>=x2?[x1,x2]:[x1,ridge,x2];
 const run=(x1,x2,z1,z2)=>{
  const split=slices(x1,x2);
  for(let i=1;i<split.length;i++){
   const L=split[i-1],R=split[i];
   roof.push({type:'roof',face:L>=ridge?1:0,points:[edge(L,z1),edge(R,z1),edge(R,z2),edge(L,z2)]});
   roof.push({type:'soffit',points:[v(L,eave-.09,z1),v(R,eave-.09,z1),v(R,eave-.09,z2),v(L,eave-.09,z2)]});
  }
  for(const [x,z,X,Z] of [[x1,z1,x1,z2],[x2,z2,x2,z1]]){
   roof.push({type:'fascia',points:[edge(x,z),edge(X,Z),v(X,height(X)-.095,Z),v(x,height(x)-.095,z)]});
  }
 };
 const end=(x1,x2,z,lipZ)=>{
  const split=slices(x1,x2);
  for(let i=1;i<split.length;i++){
   const L=split[i-1],R=split[i],A=edge(L,z),B=edge(R,z);
   roof.push({type:'gable',points:[v(L,wallTop,z),A,B,v(R,wallTop,z)]});
  }
  const lip=slices(x1===l?left:x1,x2===r?right:x2+over);
  for(let i=1;i<lip.length;i++){
   const A=edge(lip[i-1],lipZ),B=edge(lip[i],lipZ);
   roof.push({type:'fascia',points:[A,B,v(B.x,B.y-.114,B.z),v(A.x,A.y-.114,A.z)]});
  }
 };
 const side=(x,z1,z2)=>roof.push({type:'gable',points:[v(x,wallTop,z1),edge(x,z1),edge(x,z2),v(x,wallTop,z2)]});
 if(modelId==='cottage'){
  const z=outline[2][1]+1,x=outline[3][0]+1;
  // Continuous ridge across the main house and front leg. There is no
  // internal gable between the two. Close only the exposed L-shaped return.
  run(left,right,a-over,z);run(left,x+over,z,b+over);
  end(l,r,a,a-over);end(l,x,b,b+over);end(x,r,z,z);
  side(l,a,b);side(r,a,z);side(x,z,b);
 }else{
  run(left,right,a-over,b+over);end(l,r,a,a-over);end(l,r,b,b+over);side(l,a,b);side(r,a,b);
 }
 const footprint=modelId==='cottage'?[[l,a,r,outline[2][1]+1],[l,outline[2][1]+1,outline[3][0]+1,b]]:[[l,a,r,b]];
 const chimney=modelId==='cottage'?{x:ridge+.44,z:a+4.65,w:.56,depth:.53,top:5.16}:null;
 return {roof,eave,bounds:{l,r,a,b},footprint,chimney,height};
}

function cameraSpace(p,pos,[fx,fz]){
 const x=p.x-pos.x,z=p.z-pos.z;
 return {lat:x*-fz+z*fx,y:p.y,d:x*fx+z*fz};
}
export function clipRoomPoly(poly,pos,basis,near=.19){
 const raw=poly.map(p=>cameraSpace(p,pos,basis)),out=[];
 for(let i=0;i<raw.length;i++){
  const b=raw[i],a=raw[(i+raw.length-1)%raw.length],keep=b.d>=near,prior=a.d>=near;
  if(keep!==prior){
   const t=(near-a.d)/(b.d-a.d);
   out.push({lat:a.lat+(b.lat-a.lat)*t,y:a.y+(b.y-a.y)*t,d:near});
  }
  if(keep)out.push(b);
 }
 return out;
}
function polyPath(g,points,p,basis,view){
 const clipped=clipRoomPoly(points,p,basis);
 if(clipped.length<3)return false;
 g.beginPath();
 for(const [i,q] of clipped.entries()){
  const k=view.focal/q.d,x=view.W*.5+q.lat*k,y=view.mid+(view.eye-q.y)*k;
  if(i)g.lineTo(x,y);else g.moveTo(x,y);
 }
 g.closePath();return true;
}
function screenFace(points,pos,basis,view){
 const p=clipRoomPoly(points,pos,basis).map(q=>({x:view.W*.5+q.lat*view.focal/q.d,y:view.mid+(view.eye-q.y)*view.focal/q.d,inv:1/q.d}));
 if(p.length<3)return null;
 const a=p[0];
 let eq;
 for(let i=1;i<p.length-1&&!eq;i++){
  const b=p[i],c=p[i+1],bx=b.x-a.x,by=b.y-a.y,cx=c.x-a.x,cy=c.y-a.y,det=bx*cy-cx*by;
  if(Math.abs(det)<.006)continue;
  const A=((b.inv-a.inv)*cy-(c.inv-a.inv)*by)/det,B=(bx*(c.inv-a.inv)-cx*(b.inv-a.inv))/det;
  eq={A,B,C:a.inv-A*a.x-B*a.y};
 }
 if(!eq)return null;
 return {p,eq,x0:Math.min(...p.map(q=>q.x)),x1:Math.max(...p.map(q=>q.x)),y0:Math.min(...p.map(q=>q.y)),y1:Math.max(...p.map(q=>q.y))};
}
function occlusionEdge(front,back){
 const a=front.eq,b=back.eq;
 const diff=p=>(a.A-b.A)*p.x+(a.B-b.B)*p.y+a.C-b.C-.00006;
 return front.p.flatMap((q,i)=>{
  const prev=front.p[(i+front.p.length-1)%front.p.length],dq=diff(q),dp=diff(prev),out=[];
  if((dq>0)!==(dp>0)){
   const f=dp/(dp-dq);
   out.push({x:prev.x+(q.x-prev.x)*f,y:prev.y+(q.y-prev.y)*f});
  }
  if(dq>0)out.push(q);
  return out;
 });
}
// Perspective triangles have planar inverse depth in screen space. Clip
// the distant plane out only where a closer solid surface overlaps it.
// Sorting whole quads by their average distance cannot fix an intersecting
// gable or a chimney seen through the wrong side of a roof.
function clipByRoof(g,face,roof,view){
 if(!face)return false;
 for(const f of roof){
  if(!f||f===face||f.x0>=face.x1||f.x1<=face.x0||f.y0>=face.y1||f.y1<=face.y0)continue;
  const p=occlusionEdge(f,face);
  if(p.length<3)continue;
  g.beginPath();g.rect(0,0,view.W,view.H);
  p.forEach((q,i)=>i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y));g.closePath();
  g.clip('evenodd');
 }
 return true;
}

function plane(g,pts,p,basis,view,color){
 if(polyPath(g,pts,p,basis,view)){g.fillStyle=color;g.fill();}
}
function planeQuad(x1,z1,x2,z2,y=0){
 return [v(x1,y,z1),v(x2,y,z1),v(x2,y,z2),v(x1,y,z2)];
}
export function drawRoomGround(g,s,basis,view,inside){
 const {W,H,mid}=view;
 const sky=g.createLinearGradient(0,0,0,mid);
 sky.addColorStop(0,'#6c9dc6');sky.addColorStop(.65,'#a6c7d8');sky.addColorStop(1,'#e3e4cd');
 g.fillStyle=sky;g.fillRect(0,0,W,mid);
 const ground=g.createLinearGradient(0,mid,0,H);
 ground.addColorStop(0,'#8b9d5e');ground.addColorStop(.34,'#7f955b');
 ground.addColorStop(1,'#557440');
 g.fillStyle=ground;g.fillRect(0,mid,W,H-mid);
 const vx=Math.floor(s.x),vz=Math.floor(s.z);
 {
  drawRoomSkyline(g,s.yaw,view);
  for(let j=vz-6;j<=vz+6;j++)for(let i=vx-6;i<=vx+6;i++){
   const n=hash(i*119+j*71),tone=[104+7*n,133+6*n,75+5*n];
   plane(g,planeQuad(i,j,i+1,j+1),s,basis,view,ink(tone,.94));
   if(Math.hypot(i-s.x,j-s.z)>4.9)continue;
   for(let k=0;k<7;k++){
    const x=i+.08+hash(i*13+j*836+k*27)*.83,z=j+.05+hash(j*18+i*863+k*857)*.88;
    const r=.023+hash(k+i*j)*.04;
    plane(g,[v(x,0,z),v(x+r,(k%3+1)*.027,z+r*.5),v(x+r*1.7,0,z+r)],s,basis,view,k%3?'#405a3060':'#a7aa6475');
   }
  }
  const [x,z]=s.model.entrance,b=s.model.look.bounds;
  const street=z+5.75;
  plane(g,planeQuad(-55,street,55,street+5.2,.004),s,basis,view,'#5c6a6c');
  const curb=planeQuad(-55,street-.22,55,street+.02,.006);
  plane(g,curb,s,basis,view,'#d5c6a6');
  plane(g,planeQuad(-55,street+.04,55,street+.16,.007),s,basis,view,'#3b5356');
  for(let i=-30;i<=30;i++){
   const x=i*2.27;plane(g,planeQuad(x,street+2.66,x+1.37,street+2.735,.008),s,basis,view,'#bdb7a2');
  }
  const driveX=b.r+.89;
  plane(g,planeQuad(driveX,street-4.2,driveX+2.66,street,.007),s,basis,view,'#aeb0a3');
  plane(g,planeQuad(driveX-1.13,street-.18,driveX+2.96,street+.61,.008),s,basis,view,'#acada1');
  for(let i=1;i<4;i++)plane(g,planeQuad(driveX,street-i,driveX+2.66,street-i+.025,.008),s,basis,view,'#727c75');
  for(const [l,a,r,b] of s.model.look.footprint){
   plane(g,planeQuad(l-.73,a-.65,r+.95,b+.83,.008),s,basis,view,'#30432d26');
   plane(g,planeQuad(l-.43,a-.40,r+.61,b+.61,.009),s,basis,view,'#2d3e2a33');
   plane(g,planeQuad(l-.12,a-.19,r+.33,b+.34,.010),s,basis,view,'#23332542');
  }
  for(let i=0;i<10;i++){
   const off=i*.474;
   plane(g,planeQuad(x-.247,z+1+off,x+1.23,z+1.446+off,.013),s,basis,view,i%3?'#beb7a5':'#cac1ab');
   plane(g,planeQuad(x-.242,z+1+off,x+1.22,z+1.022+off,.014),s,basis,view,'#e3d5ba');
   plane(g,planeQuad(x-.247,z+1.446+off,x+1.23,z+1.474+off,.013),s,basis,view,'#585c55');
  }
  for(const spread of [-1,1]){
   const center=x+.47+spread*1.52;
   plane(g,planeQuad(center-.75,z+.91,center+.67,z+1.75,.016),s,basis,view,'#6b6246');
   plane(g,planeQuad(center-.74,z+1.735,center+.65,z+1.77,.019),s,basis,view,'#b0a888');
   for(let j=0;j<29;j++){
    const a=center-.67+hash(j*73+spread*19)*1.24,zz=z+1.40+hash(j*11.3+spread)*.31,r=.012+hash(j*17)*.020;
    plane(g,[v(a-r,.014,zz),v(a+r*.8,.11+hash(j)*.082,zz+.05),v(a+r,.014,zz+.09)],s,basis,view,j%4?'#456e48':'#c5a66b');
   }
  }
  drawYardTrees(g,s,basis,view);
 }
 if(!inside&&view.eye<=2.63)drawRoofPlanes(g,s,basis,view);
 // Draw wood floors inside the actual outline, even when viewed through
 // the open front door from the yard, and keep grass beyond open doors.
 for(const bounds of s.model.look.footprint){
  if(!polyPath(g,planeQuad(...bounds,.012),s,basis,view))continue;
  g.save();g.clip();
  // Long, staggered boards. Color and joints are fixed in world space.
  for(let j=Math.floor(bounds[1]/.24);j<Math.ceil(bounds[3]/.24);j++){
   const z=j*.24,shift=j%2?.92:0;
   for(let i=Math.floor((bounds[0]-.92)/1.84);i<Math.ceil(bounds[2]/1.84);i++){
    const x=i*1.84+shift,n=hash(i*133+j*17),d=Math.hypot(x-s.x,z-s.z),light=clamp(1.06-d*.036,.60,1);
    const tone=[149+n*29,115+n*23,78+n*17];
    plane(g,planeQuad(x,z,x+1.831,z+.235),s,basis,view,mat(tone,light));
    if(d<4.4){
     const tone2=n>.5?'#5c411f24':'#e7b97d26';
     for(let streak=0;streak<3;streak++){
      const nz=z+.043+streak*.060+hash(i*13+j*8+streak)*.035;
      plane(g,planeQuad(x+.06+n*.18,nz,x+.94+n*.70,nz+.006),s,basis,view,tone2);
     }
    }
   }
  }
  if(s.model.palette===finishes.cottage){
   const x=s.model.entrance[0]+.47,z=s.model.entrance[1]-2.04;
   plane(g,planeQuad(x-.55,z-1.13,x+.57,z+1.18,.018),s,basis,view,'#382f2869');
   plane(g,planeQuad(x-.50,z-1.05,x+.50,z+1.04,.02),s,basis,view,'#80534c');
   plane(g,planeQuad(x-.435,z-.98,x+.435,z+.98,.0202),s,basis,view,'#d2b28b');
   plane(g,planeQuad(x-.383,z-.915,x+.383,z+.915,.021),s,basis,view,'#617879');
   for(let i=0;i<7;i++){
    const zz=z-.76+i*.25;
    plane(g,[v(x-.18,.022,zz),v(x,.022,zz-.094),v(x+.18,.022,zz),v(x,.022,zz+.094)],s,basis,view,i%2?'#c1a77c':'#af8874');
   }
   // Warm spill from the open entrance falls across the same boards.
   const door=s.model.doors[0];
   if(door.open){
    plane(g,[v(x-.51,.026,z+2.96),v(x+.46,.026,z+2.96),v(x-.16,.026,z-.82),v(x-.73,.026,z-.59)],s,basis,view,'#ffe0a43d');
    plane(g,[v(x-.42,.027,z+2.96),v(x+.29,.027,z+2.96),v(x-.18,.027,z-.18),v(x-.58,.027,z-.15)],s,basis,view,'#ffdb912d');
   }
  }
  // Small pools of warm light with soft graduated edges.
  for(const [xx,zz] of [[s.model.entrance[0]+.5,s.model.entrance[1]-1.76],[s.model.hot[0]+.48,s.model.hot[1]-1.06]]){
   for(const [r,alpha] of [[1.18,.030],[.91,.037],[.67,.047],[.38,.052]]){
    const points=Array.from({length:18},(_,i)=>v(xx+r*Math.cos(i*Math.PI/9),.024,zz+r*Math.sin(i*Math.PI/9)));
    plane(g,points,s,basis,view,`rgba(255,213,137,${alpha})`);
   }
  }
  g.restore();
 }
 for(const bounds of s.model.look.footprint){
  if(!polyPath(g,planeQuad(...bounds,2.62),s,basis,view))continue;
  g.save();g.clip();
  const warm=g.createLinearGradient(0,0,0,mid);warm.addColorStop(0,'#a09b84');warm.addColorStop(1,'#716751');
  g.fillStyle=warm;g.fillRect(0,0,W,mid);
  // Ceiling rafters belong to the room projection, not the HUD.
  for(let i=vx-6;i<vx+7;i++){
   if(i%2!==0)continue;
   plane(g,planeQuad(i,vz-6,i+.10,vz+7,2.61),s,basis,view,'#3a392845');
   plane(g,planeQuad(i-.023,vz-6,i+.007,vz+7,2.607),s,basis,view,'#d5cfaa36');
  }
  g.restore();
 }
}
export function drawRoofPlanes(g,s,basis,view){
 const look=s.model.look,palette=s.model.palette;
 const layers=look.roof.map(p=>({...p,screen:screenFace(p.points,s,basis,view),key:p.points.reduce((n,q)=>n+cameraSpace(q,s,basis).d,0)/p.points.length}))
  .filter(p=>p.screen&&p.screen.x1>0&&p.screen.x0<view.W&&p.screen.y1>0&&p.screen.y0<view.H).sort((a,b)=>b.key-a.key);
 const roofScreen=layers.map(p=>p.screen);
 for(const p of layers){
  g.save();
  clipByRoof(g,p.screen,roofScreen,view);
  polyPath(g,p.points,s,basis,view);g.clip();
  const shade=p.face===0?.80:1.13;
  const opaque=p.type==='roof'?mat(palette.roof,shade):p.type==='gable'?mat(palette.siding,.87):
   p.type==='fascia'?'#33484c':'#695d48';
  // Fill the actual clipped surface, including portions below the
  // horizon or above an open door. Then tint the tile texture.
  g.fillStyle=opaque;g.fill();
  if(p.type==='roof'){
   const [a,b,c,d]=p.points;
   const fade=g.createLinearGradient(0,0,0,view.mid);
   fade.addColorStop(0,'#bbddcb31');fade.addColorStop(.55,'#7b9c9612');fade.addColorStop(1,'#172a3567');
   g.fillStyle=fade;g.fillRect(0,0,view.W,view.mid);
   for(let i=0;i<13;i++){
    const t=i/13,next=(i+.21)/13;
    plane(g,[mix(a,b,t),mix(a,b,next),mix(d,c,next),mix(d,c,t)],s,basis,view,i%2?'#cad8cf32':'#172b2b65');
    for(let j=1;j<15;j++){
     const z=(j+(i%2)*.47)/15,z2=z+.0048,nt=(i+1)/13;
     const sh=(t,z)=>mix(mix(a,b,t),mix(d,c,t),z);
     plane(g,[sh(t,z),sh(nt,z),sh(nt,z2),sh(t,z2)],s,basis,view,'#263e4170');
     const grain=hash(j*41+i*13+p.face*.56);
     if(grain>.56)plane(g,[sh(t+.011,z+.008),sh(t+.043,z+.008),sh(t+.043,z+.043),sh(t+.011,z+.043)],s,basis,view,grain>.83?'#cfdfd631':'#192b2946');
    }
   }
  }else if(p.type==='gable'){
   const [a,b,c,d]=p.points;
   for(let i=1;i<13;i++){
    const t=i/13,n=t+.018;
    plane(g,[mix(a,b,t),mix(d,c,t),mix(d,c,n),mix(a,b,n)],s,basis,view,'#59694d51');
   }
  }
  g.restore();
 }
 if(look.chimney){
  const {x,z,w,depth,top}=look.chimney;
  const points=[[x,z],[x+w,z],[x+w,z+depth],[x,z+depth]];
  const here=(a,h)=>v(a[0],h,a[1]);
  const base=(a,lift=0)=>here(a,look.height(a[0])+lift);
  const apron=[[x-.098,z-.092],[x+w+.098,z-.092],[x+w+.098,z+depth+.092],[x-.098,z+depth+.092]];
  const mounted=(poly,fill)=>{
   g.save();
   if(clipByRoof(g,screenFace(poly,s,basis,view),roofScreen,view))plane(g,poly,s,basis,view,fill);
   g.restore();
  };
  mounted(apron.map(a=>base(a,.014)),'#414e50');
  const visible=points.map((a,i)=>{
   const b=points[(i+1)%4],mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
   return {a,b,i,front:(b[1]-a[1])*(s.x-mx)-(b[0]-a[0])*(s.z-mz)>0};
  }).filter(f=>f.front);
  for(const {a,b,i} of visible){
   const face=[base(a,-.026),base(b,-.026),here(b,top),here(a,top)];
   g.save();
   if(!clipByRoof(g,screenFace(face,s,basis,view),roofScreen,view)||!polyPath(g,face,s,basis,view)){g.restore();continue;}
   g.fillStyle=['#be8866','#98664d','#b67e5d','#805b48'][i];g.fill();g.clip();
   for(let j=0;j<8;j++){
    const h=top-.082-j*.114;
    plane(g,[here(a,h),here(b,h),here(b,h+.013),here(a,h+.013)],s,basis,view,'#624e438f');
    const q=j%2?.66:.31,a1=mix(here(a,h),here(b,h),q),b1=mix(here(a,h),here(b,h),q+.026);
    plane(g,[a1,b1,v(b1.x,h+.112,b1.z),v(a1.x,h+.112,a1.z)],s,basis,view,'#ddc9a366');
   }
   g.restore();
   mounted([base(a,.018),base(b,.018),base(b,.117),base(a,.117)],'#576365');
   const cap=(q,h)=>v(q[0]+Math.sign(q[0]-x-w*.5)*.055,h,q[1]+Math.sign(q[1]-z-depth*.5)*.055);
   mounted([cap(a,top-.024),cap(b,top-.024),cap(b,top+.067),cap(a,top+.067)],'#553e34');
   mounted([cap(a,top+.042),cap(b,top+.042),cap(b,top+.079),cap(a,top+.079)],'#dbba8f');
  }
 }
}

export function wallWindowAt(hit){
 const coord=hit.side?hit.x:hit.z,u=coord-Math.floor(coord);
 const seed=hash(hit.cell.x*39+hit.cell.z*73);
 return (seed>.61&&seed<.81||hit.cell.z>8&&hit.cell.x%4===1)&&Math.abs(u-.51)<.36;
}
export function paintFaceStrip(g,hit,x,w,top,k,light,inside,palette){
 const u=hit.side?hit.x:hit.z,cellU=u-Math.floor(u),seed=hash(hit.cell.x*39+hit.cell.z*73);
 const y=h=>top+(2.62-h)*k;
 const q=(a,b,c)=>{g.fillStyle=c;g.fillRect(x,y(b),w,Math.max(1,k*(b-a)));};
 const tint=(base,n=1)=>mat(base,light*n);
 const grain=hash(Math.floor(u*143));
 if(inside){
  const cottage=palette===finishes.cottage;
  const service=cottage&&hit.cell.z<5,entry=cottage&&hit.cell.z>=8&&hit.cell.x>=5&&hit.cell.x<=9;
  const roomTone=service?[173,187,177]:entry?[229,206,171]:cottage?[206,206,178]:palette.room;
  const rail=service?[117,144,139]:entry?[118,124,105]:palette.panel;
  const wood=entry?[130,109,81]:[112,99,77],base=service?[66,80,75]:[68,63,50];
  const plaster=g.createLinearGradient(0,y(2.62),0,y(.68));
  plaster.addColorStop(0,tint(roomTone,.88));plaster.addColorStop(.18,tint(roomTone,1.08));
  plaster.addColorStop(.69,tint(roomTone,.99));plaster.addColorStop(1,tint(roomTone,.84));
  q(.68,2.62,plaster);
  if(k>18)surfaceDetail(g,'plaster',u*.53,x,y(2.62),w,k*1.92);
  const panel=(u*2.04)%1;
  q(0,.765,tint(rail,.96+grain*.038));
  q(.16,.68,tint(rail,panel<.062?.65:panel>.929?1.14:.96));
  if(panel>.122&&panel<.87){q(.179,.198,tint(rail,.75));q(.63,.65,tint(rail,1.16));}
  if(k>33&&!service){g.save();g.globalAlpha*=.40;surfaceDetail(g,'wood',u*.65,x,y(.758),w,k*.60);g.restore();}
  q(0,.035,tint(base));q(.035,.104,tint(palette.trim,.82));
  q(.104,.123,tint(palette.trim,1.03));q(.123,.144,tint(wood,.62));
  q(.712,.741,tint(wood,.57));q(.741,.776,tint(wood,.88));q(.776,.803,tint(palette.trim,1.04));
  q(.803,.826,tint(palette.trim,.90));q(.826,.855,tint(wood,.75));
  q(2.449,2.478,tint(base,.86));q(2.478,2.512,tint(palette.trim,.80));
  q(2.512,2.561,tint(palette.trim,1.05));q(2.561,2.62,tint(palette.trim,.90));
  // Decorative details are fixed to world faces and unrelated to concealed heat.
  const {x:cx,z:cz}=hit.cell,edge=Math.abs(cellU-.51);
  const landscape=cottage&&((hit.side&&cz>=8&&cx===5)||(!hit.side&&cx===3&&cz===7));
  const hooks=cottage&&hit.side&&cz>=8&&cx===8;
  const notice=cottage&&!hit.side&&cx===12&&cz===4;
  const smallFrame=!cottage&&seed>.75&&seed<.84;
  if((landscape||smallFrame||notice)&&edge<.318){
   const top=notice?1.93:2.057,bottom=notice?1.31:1.39;
   q(bottom-.054,top-.014,'#2a2b2465');q(bottom,top,tint([87,66,48],.81));
   if(edge<.29){
    q(bottom+.025,top-.018,tint([170,130,80]));q(bottom+.063,top-.057,tint([226,209,172]));
    if(edge<.228){
     const a=bottom+.121,b=top-.124;
     if(notice){
      q(a,b,tint([170,185,158]));q(b-.07,b,tint([128,151,131]));
      for(let i=0;i<4;i++)if(edge<.15-(i%2)*.047)q(a+.078+i*.049,a+.086+i*.049,tint([89,122,101],.76));
     }else{
      q(a,b,tint([151,174,172]));
      const lo=a+(b-a)*(.28+Math.sin(cellU*10)*.11),hi=a+(b-a)*(.53+Math.sin(cellU*15+2)*.16);
      q(a,hi,tint([104,136,114]));q(a,lo,tint([65,105,91]));
      if(cellU>.596&&cellU<.68){const r=Math.sqrt(Math.max(0,1-((cellU-.638)/.042)**2))*(b-a)*.16;q(b-.11-r,b-.11+r,tint([238,202,134]));}
      if(cellU>.438&&cellU<.514){q(a+.016,a+.067,tint([182,152,111]));q(a+.065,a+.098,tint([117,77,51]));}
     }
    }
   }
  }
  if(hooks&&edge<.41){
   const h=.76+Math.max(0,.31-edge)*.08;
   q(1.508,1.662,tint(wood,.66));q(1.534,1.659,tint([154,121,82]));q(1.639,1.657,tint(palette.trim,.92));
   if(Math.min(Math.abs(cellU-.29),Math.abs(cellU-.52),Math.abs(cellU-.73))<.019){
    q(1.475,1.596,tint([108,105,82],h));q(1.475,1.497,tint([213,197,144],h));
   }
   if(cellU>.63&&cellU<.84){
    const f=Math.sin((cellU-.63)/.21*Math.PI),a=1.17-f*.17;
    q(a,1.475+f*.052,tint([133,108,89],.70+f*.28));
    if(cellU>.762&&cellU<.79)q(a+.035,1.421,tint([165,138,111],1.02));
   }
  }
  if(k>24&&(((hit.side?cx:cz)%5===2)&&Math.abs(cellU-.78)<.055)){
   q(.29,.41,tint([203,192,169]));q(.397,.414,tint([240,225,191]));
   if(Math.abs(cellU-.78)<.025){q(.315,.327,tint([99,99,82]));q(.363,.375,tint([99,99,82]));}
  }
 }else{
  for(let i=0;i<15;i++){
   const a=i*.174,b=a+.175,variation=.95+hash(i*31+Math.floor(u*11))*.07+grain*.018;
   q(a,b,tint(palette.siding,variation));
   q(b-.037,b-.020,tint(palette.siding,1.16));q(b-.017,b,tint(palette.siding,.66));
  }
  surfaceDetail(g,'siding',u*.48,x,y(2.62),w,k*2.43);
  const trimShade=g.createLinearGradient(0,y(2.55),0,y(2.22));
  trimShade.addColorStop(0,'#25322669');trimShade.addColorStop(1,'#23312c00');q(2.22,2.55,trimShade);
  q(0,.19,tint([113,119,104]));surfaceDetail(g,'foundation',u*.63,x,y(.19),w,k*.19);q(.18,.22,tint([181,186,156]));q(2.53,2.62,tint(palette.trim,1.03));
  if(cellU<.037)q(.22,2.62,tint(palette.siding,.92));
  if(wallWindowAt(hit)){
   const d=Math.abs(cellU-.51);
   if(d<.36){
    q(.92,2.21,tint([47,55,48],.75));q(.96,2.17,tint(palette.trim));q(.92,.985,tint(palette.trim,1.12));
    if(d<.276){
     const glass=g.createLinearGradient(0,y(2.1),0,y(1.026));glass.addColorStop(0,tint([79,124,156]));glass.addColorStop(.55,tint([131,165,177]));glass.addColorStop(1,tint([66,86,74]));
     q(1.026,2.10,glass);
     const reflection=2.04-(cellU-.21)*1.22;
     q(reflection-.048,reflection+.034,'#d6e4de63');q(reflection-.149,reflection-.105,'#d6e4de29');
     q(1.71,1.78,tint(palette.trim));q(1.704,1.719,'#383b2a68');
    }else if(d>.317){
     q(.99,2.16,tint([75,105,96]));
     for(let h=0;h<10;h++)q(1.03+h*.106,1.047+h*.106,'#d2d6ae55');
    }
    if(d<.028)q(1.02,2.10,tint(palette.trim));
   }
  }
 }
}

export function openCasing(doors,pos,rx,rz,blockDepth){
 if(Math.abs(rz)<.015)return null;
 let nearest=null;
 for(const door of doors){
  if(!door.open)continue;
  const planeZ=door.z+(rz<0?1:0);
  const k=(planeZ-pos.z)/rz;
  if(k<.22||k>blockDepth||nearest&&k>nearest.t)continue;
  const u=pos.x+rx*k-door.x;
  if(u>=0&&u<=1)nearest={t:k,u,door};
 }
 return nearest;
}
export function paintOpenCasing(g,frame,x,w,mid,focal,palette){
 if(!frame)return;
 const k=focal/frame.t,y=h=>mid+(1.56-h)*k;
 const band=(a,b,c)=>{g.fillStyle=c;g.fillRect(x,y(b),w,Math.max(1,(b-a)*k));};
 const light=clamp(1-frame.t*.027,.54,1);
 band(2.27,2.62,mat(palette.siding,light*.86));
 band(2.17,2.29,mat(palette.trim,light*.76));
 band(2.20,2.255,mat(palette.trim,light));
 band(.008,.039,mat([94,84,69],light));
 if(frame.u<.105||frame.u>.895){
  band(.025,2.25,mat(palette.trim,light*.80));
  if(frame.u<.052||frame.u>.948)band(.025,2.258,mat(palette.trim,light));
 }
}
