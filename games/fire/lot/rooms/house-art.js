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
 const vbl=.22,eave=2.70;
 const gable=(x1,x2,z1,z2,peak)=>{
  const mid=(x1+x2)/2;
  return [
   {type:'gable',points:[v(x1,eave,z1),v(mid,peak,z1),v(x2,eave,z1)]},
   {type:'gable',points:[v(x2,eave,z2),v(mid,peak,z2),v(x1,eave,z2)]},
   {type:'roof',face:0,points:[v(x1,eave,z1),v(mid,peak,z1),v(mid,peak,z2),v(x1,eave,z2)]},
   {type:'roof',face:1,points:[v(mid,peak,z1),v(x2,eave,z1),v(x2,eave,z2),v(mid,peak,z2)]}
  ];
 };
 let roof;
 if(modelId==='cottage'){
  const z=outline[2][1]+1,x=outline[3][0]+1;
  roof=[...gable(l-vbl,r+vbl,a-vbl,z+vbl,4.09),...gable(l-vbl,x+vbl,z-.26,b+vbl,3.78)];
 }else if(modelId==='garage'){
  roof=[{type:'roof',face:0,points:[v(l-vbl,eave+.63,a-vbl),v(r+vbl,eave,a-vbl),v(r+vbl,eave,b+vbl),v(l-vbl,eave+.63,b+vbl)]},
   {type:'gable',points:[v(l-vbl,eave,a-vbl),v(l-vbl,eave+.63,a-vbl),v(r+vbl,eave,a-vbl)]}];
 }else{
  roof=gable(l-vbl,r+vbl,a-vbl,b+vbl,3.14);
 }
 const footprint=modelId==='cottage'?[[l,a,r,outline[2][1]+.99],[l,outline[2][1]+.99,outline[3][0]+1,b]]:[[l,a,r,b]];
 return {roof,eave,bounds:{l,r,a,b},footprint};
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
function plane(g,pts,p,basis,view,color){
 if(polyPath(g,pts,p,basis,view)){g.fillStyle=color;g.fill();}
}
function planeQuad(x1,z1,x2,z2,y=0){
 return [v(x1,y,z1),v(x2,y,z1),v(x2,y,z2),v(x1,y,z2)];
}
export function drawRoomGround(g,s,basis,view,inside){
 const {W,H,mid}=view;
 const sky=g.createLinearGradient(0,0,0,mid);
 sky.addColorStop(0,inside?'#524f43':'#6c9dc6');sky.addColorStop(.65,inside?'#a29b80':'#a6c7d8');sky.addColorStop(1,inside?'#807966':'#e3e4cd');
 g.fillStyle=sky;g.fillRect(0,0,W,mid);
 const ground=g.createLinearGradient(0,mid,0,H);
 ground.addColorStop(0,inside?'#544b3b':'#8b9d5e');ground.addColorStop(.34,inside?'#786145':'#7f955b');
 ground.addColorStop(1,inside?'#a48560':'#557440');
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
 if(!inside)drawRoofPlanes(g,s,basis,view);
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
 const layers=look.roof.map(p=>({...p,key:p.points.reduce((n,q)=>n+cameraSpace(q,s,basis).d,0)/p.points.length})).sort((a,b)=>b.key-a.key);
 for(const p of layers){
  if(!polyPath(g,p.points,s,basis,view))continue;
  g.save();g.clip();
  const shade=p.face===0?.77:1.08;
  g.fillStyle=p.type==='gable'?mat(palette.siding,.88):mat(palette.roof,shade);g.fillRect(0,0,view.W,view.mid);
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
  }else{
   const [a,b,c]=p.points;
   for(let i=1;i<13;i++){
    const t=i/13,n=t+.018;
    plane(g,[mix(a,b,t),mix(c,b,t),mix(c,b,n),mix(a,b,n)],s,basis,view,'#59694d51');
   }
  }
  g.restore();
  if(p.type==='gable'){
   const [a,b,c]=p.points,lip=q=>v(q.x,q.y+.071,q.z);
   plane(g,[a,b,lip(b),lip(a)],s,basis,view,'#31494e');
   plane(g,[b,c,lip(c),lip(b)],s,basis,view,'#31494e');
   const e=q=>v(q.x,q.y-.12,q.z);
   plane(g,[e(a),a,c,e(c)],s,basis,view,'#d8c5a3');
   plane(g,[e(a),e(c),v(c.x,c.y-.156,c.z),v(a.x,a.y-.156,a.z)],s,basis,view,'#54493f');
  }
 }
 if(palette===finishes.cottage){
  const {l,r,a,b}=look.bounds;
  const x=(l+r)*.5+.52,z=(a+b)*.5-1.15,lo=3.92,hi=4.73;
  const chimney=[
   [v(x,lo,z),v(x+.47,lo,z),v(x+.47,hi,z),v(x,hi,z)],
   [v(x+.47,lo,z),v(x+.47,lo,z+.45),v(x+.47,hi,z+.45),v(x+.47,hi,z)],
   [v(x+.47,lo,z+.45),v(x,lo,z+.45),v(x,hi,z+.45),v(x+.47,hi,z+.45)],
   [v(x,lo,z+.45),v(x,lo,z),v(x,hi,z),v(x,hi,z+.45)]
  ];
  const visible=chimney.map((p,i)=>({p,i,key:p.reduce((sum,a)=>sum+cameraSpace(a,s,basis).d,0)})).sort((a,b)=>b.key-a.key);
  for(const {p,i} of visible){
   const [a,b,c,d]=p;plane(g,p,s,basis,view,i%2?'#a46d54':'#bd8262');
   for(let j=1;j<8;j++){
    const t=j/8,k=t+.022;
    plane(g,[mix(a,d,t),mix(b,c,t),mix(b,c,k),mix(a,d,k)],s,basis,view,'#ddc09a');
   }
  }
  plane(g,planeQuad(x-.065,z-.065,x+.54,z+.52,hi+.02),s,basis,view,'#e0c099');
  for(const edge of chimney){
   const a=edge[3],b=edge[2];
   plane(g,[v(a.x,hi+.07,a.z),v(b.x,hi+.07,b.z),v(b.x,hi-.025,b.z),v(a.x,hi-.025,a.z)],s,basis,view,'#624c3e');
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
  // Alternating interior paints and real chair rail/baseboard layers.
  const roomTone=hit.cell.z>6?[palette.room[0]+4,palette.room[1]-4,palette.room[2]-9]:palette.room;
  const plaster=g.createLinearGradient(0,y(2.62),0,y(.74));
  plaster.addColorStop(0,tint(roomTone,.87));plaster.addColorStop(.23,tint(roomTone,1.09));plaster.addColorStop(.75,tint(roomTone,.98));plaster.addColorStop(1,tint(roomTone,.83));
  q(.72,2.62,plaster);surfaceDetail(g,'plaster',u*.53,x,y(2.62),w,k*1.9);
  q(0,.75,tint(palette.panel,.97+grain*.075));surfaceDetail(g,'wood',u*.75,x,y(.75),w,k*.75);
  if((u*2.34)%1<.063)q(.13,.73,tint(palette.panel,.63));
  if((u*2.34)%1>.93)q(.13,.73,tint(palette.panel,1.16));
  q(.04,.105,tint(palette.trim,.84));q(.70,.76,tint(palette.trim,.86));q(.754,.797,tint(palette.trim,1.04));
  q(2.465,2.58,tint(palette.trim,.89));q(2.58,2.62,tint(palette.trim));
  if(seed>.72&&seed<.96||hit.cell.z===6&&hit.cell.x%4===1){
   const off=Math.abs(cellU-.53);
   if(off<.31){
    q(1.266,2.044,'#74635056');q(1.29,2.03,tint([86,66,48]));q(1.34,1.98,tint([222,211,171]));
    if(off<.23){
     const theme=hit.cell.x%3;
     q(1.46,1.93,tint(theme===0?[142,172,177]:theme===1?[208,168,125]:[178,151,166]));
     q(1.46,1.55+Math.sin(u*8+theme)*.11,tint(theme===0?[75,108,99]:theme===1?[161,103,78]:[97,110,120]));
     if(Math.abs(cellU-.59)<.052)q(1.74,1.84,tint([233,208,155]));
    }
   }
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
