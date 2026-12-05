// Animation is driven by traveled distance, not a time-only bob.
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const mix=(a,b,t)=>a+(b-a)*t;
const length=(x,z)=>Math.hypot(x,z);
const smooth=t=>t*t*(3-2*t);
const copy=p=>({x:p.x,z:p.z,y:0});
function stance(x,z,dir,leg,reach=0){
 const sign=leg===0?-1:1;
 return {x:x+dir.x*reach+dir.z*sign*10.8,z:z+dir.z*reach-dir.x*sign*10.8,y:0};
}
export function newFootRig(x,z){
 const dir={x:-1,z:0};
 return {dir,feet:[stance(x,z,dir,0),stance(x,z,dir,1)],moving:false,phase:0,swing:1,begin:null,goal:null,idle:0};
}
export function updateFootRig(rig,x,z,dx,dz,dt){
 const distance=length(dx,dz);
 if(distance<.09){
  rig.idle+=dt;
  if(rig.moving&&rig.idle>.095){
   // Set the swinging boot down where it already is rather than teleporting both feet.
   const boot=rig.feet[rig.swing];boot.y=Math.max(0,boot.y-dt*100);
   if(!boot.y){rig.moving=false;rig.phase=0;rig.swing=1-rig.swing;}
  }
  return;
 }
 rig.idle=0;
 const nx=dx/distance,nz=dz/distance;
 const turn=rig.dir.x*nx+rig.dir.z*nz;
 const l=length(rig.dir.x+nx,rig.dir.z+nz)||1;
 rig.dir=turn<-.55?{x:nx,z:nz}:{x:(rig.dir.x+nx)/l,z:(rig.dir.z+nz)/l};
 if(!rig.moving||turn<-.55){
  rig.moving=true;rig.phase=0;rig.begin=copy(rig.feet[rig.swing]);
  rig.goal=stance(x,z,rig.dir,rig.swing,33);
 }
 rig.phase+=distance/35;
 if(rig.phase>=1){
  rig.feet[rig.swing]=copy(rig.goal);
  rig.swing=1-rig.swing;
  rig.begin=copy(rig.feet[rig.swing]);rig.goal=stance(x,z,rig.dir,rig.swing,37);
  rig.phase%=1;
 }
 // Early in the swing a change in travel can adjust the landing spot; a
 // supporting boot never tracks the hips while it is in contact.
 if(rig.phase<.45){
  const desired=stance(x,z,rig.dir,rig.swing,36-rig.phase*12);
  rig.goal.x=mix(rig.goal.x,desired.x,.11);rig.goal.z=mix(rig.goal.z,desired.z,.11);
 }
 const t=clamp(rig.phase,0,1),p=smooth(t);
 rig.feet[rig.swing]={x:mix(rig.begin.x,rig.goal.x,p),z:mix(rig.begin.z,rig.goal.z,p),y:Math.sin(Math.PI*t)*8.2};
}
export const ENGINE_WHEELS=[[202,190,40],[597,190,40]];
export const TANKER_WHEELS=[[151,207,43],[262,208,44],[677,207,43]];
export const wheelAngle=(distance,radius,face=1)=>distance*Math.sign(face||1)/radius;
export function drawRollingWheels(g,img,w,h,distance,wheels,face){
 if(!img?.naturalWidth||!Number.isFinite(distance)||Math.abs(distance)<.01)return;
 g.save();g.scale(w/img.naturalWidth,h/img.naturalHeight);
 for(const [x,y,r] of wheels){
  g.save();g.translate(x,y);g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.clip();
  g.rotate(wheelAngle(distance,r===40?12.5:13.6,face));
  g.drawImage(img,x-r,y-r,r*2,r*2,-r,-r,r*2,r*2);
  // Subtle tread glints rotate with the actual captured rim and lug nuts.
  g.strokeStyle='rgba(195,188,150,.15)';g.lineWidth=1.1;
  for(let i=0;i<17;i++){
   const a=i*Math.PI*2/17;g.beginPath();
   g.moveTo(Math.cos(a)*(r-5),Math.sin(a)*(r-5));g.lineTo(Math.cos(a)*(r-1.5),Math.sin(a)*(r-1.5));g.stroke();
  }
  g.restore();
 }
 g.restore();
}
