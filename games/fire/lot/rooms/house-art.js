// Shared, world-anchored styling for both sides of the same home.
// All rendering is separate from picking, collision and fire simulation.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const hash=n=>{const t=Math.sin(n*143.217+.81)*37817.77;return t-Math.floor(t);};
const ink=(rgb,m=1)=>`rgb(${rgb.map(t=>Math.round(clamp(t*m,0,255))).join(',')})`;
const v=(x,y,z)=>({x,y,z});
const mix=(a,b,t)=>v(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t);
const mat=(a,light)=>ink(a,light);
export const finishes={
 cottage:{siding:[171,192,165],trim:[239,225,190],roof:[73,102,104],room:[206,194,167],panel:[104,130,114],entry:[118,64,46]},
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
  // Distant crowns behind the actual house, no billboards in collision.
  for(let i=0;i<47;i++){
   const step=i*.134+s.yaw*.62,w=18+hash(i+19)*58;
   const x=((i*44-s.yaw*1092)%(W+128)+W+128)%(W+128)-58;
   const peak=mid-(15+hash(i+33)*52)+Math.sin(step)*9;
   g.fillStyle=i%3===0?'#597158':'#718564';g.beginPath();g.moveTo(x-w,mid+9);
   g.quadraticCurveTo(x-w*.44,peak-16,x,peak);g.quadraticCurveTo(x+w*.55,peak-14,x+w,mid+8);g.fill();
  }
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
  const [x,z]=s.model.entrance;
  for(let i=0;i<9;i++){
   const off=i*.51;
   plane(g,planeQuad(x-.22,z+1+off,x+1.21,z+1.48+off),s,basis,view,i%3?'#aaa792':'#bab39e');
   plane(g,planeQuad(x-.24,z+1.46+off,x+1.25,z+1.49+off,.006),s,basis,view,'#5e64518c');
  }
  const b=s.model.look.bounds;
  for(const [l,a,r,b] of s.model.look.footprint)
   plane(g,planeQuad(l-.38,a-.42,r+.55,b+.62,.006),s,basis,view,'#2b382a4c');
 }
 // Draw wood floors inside the actual outline, even when viewed through
 // the open front door from the yard, and keep grass beyond open doors.
 for(const bounds of s.model.look.footprint){
  if(!polyPath(g,planeQuad(...bounds,.012),s,basis,view))continue;
  g.save();g.clip();
  // Long, staggered boards. Color and joints are fixed in world space.
  for(let j=Math.floor(bounds[1]/.24);j<Math.ceil(bounds[3]/.24);j++){
   const z=j*.24,shift=j%2?.92:0;
   for(let i=Math.floor((bounds[0]-.92)/1.84);i<Math.ceil(bounds[2]/1.84);i++){
    const x=i*1.84+shift,n=hash(i*133+j*17),d=Math.hypot(x-s.x,z-s.z),light=clamp(.99-d*.044,.60,1);
    const tone=[149+n*29,115+n*23,78+n*17];
    plane(g,planeQuad(x,z,x+1.831,z+.235),s,basis,view,mat(tone,light));
    if(d<4.4){
     const tone2=n>.5?'#5c411f24':'#e7b97d26';
     plane(g,planeQuad(x+.06,z+.185,x+1.47,z+.192),s,basis,view,tone2);
    }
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
   for(let i=0;i<13;i++){
    const t=i/13,next=(i+.21)/13;
    plane(g,[mix(a,b,t),mix(a,b,next),mix(d,c,next),mix(d,c,t)],s,basis,view,i%2?'#cad8cf32':'#172b2b65');
    for(let j=1;j<15;j++){
     const z=(j+(i%2)*.47)/15,z2=z+.0035;
     plane(g,[mix(mix(a,b,t),mix(d,c,t),z),mix(mix(a,b,(i+1)/13),mix(d,c,(i+1)/13),z),mix(mix(a,b,(i+1)/13),mix(d,c,(i+1)/13),z2)],s,basis,view,'#263e415b');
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
   const [a,b,c]=p.points,lip=q=>v(q.x,q.y+.065,q.z);
   plane(g,[a,b,lip(b),lip(a)],s,basis,view,'#304748');
   plane(g,[b,c,lip(c),lip(b)],s,basis,view,'#304748');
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
  for(let band=0;band<8;band++)q(.72+band*.239,.72+(band+1)*.241,tint(roomTone,.89+band*.018+grain*.018));
  q(0,.75,tint(palette.panel,.97+grain*.075));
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
  q(0,.19,tint([113,119,104]));q(.18,.22,tint([181,186,156]));q(2.53,2.62,tint(palette.trim,1.03));
  if(cellU<.037)q(.22,2.62,tint(palette.siding,.92));
  if(wallWindowAt(hit)){
   const d=Math.abs(cellU-.51);
   if(d<.36){
    q(.92,2.21,tint([47,55,48],.75));q(.96,2.17,tint(palette.trim));q(.92,.985,tint(palette.trim,1.12));
    if(d<.276){q(1.026,2.10,tint([91,126,144]));q(1.06,1.37,tint([148,183,182]));q(1.73,1.775,tint(palette.trim));}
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
