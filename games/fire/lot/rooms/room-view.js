import {roomContains} from './house-art.js';
import {castRoom,forward,ROOM_EYE,clamp} from './model.js';

export function insideRoom(model,x,z){
 // The outside shell occupies a full grid cell; start first person only
 // once the center crosses its inner edge, not halfway through a doorway.
 const X=x-.5,Z=z-.5,d=.48;
 return [[-d,-d],[d,-d],[-d,d],[d,d]].every(([a,b])=>roomContains(model.outline,X+a,Z+b));
}
export function homeYawOffset(s){
 if(insideRoom(s.model,s.x,s.z))return 0;
 const shell=s.model.outline;
 let best=null;
 for(let i=0;i<shell.length;i++){
  const [x,z]=shell[i].map(v=>v+.5),[x2,z2]=shell[(i+1)%shell.length].map(v=>v+.5);
  const dx=x2-x,dz=z2-z,t=clamp(((s.x-x)*dx+(s.z-z)*dz)/(dx*dx+dz*dz),0,1);
  const d=Math.hypot(x+dx*t-s.x,z+dz*t-s.z);
  if(!best||d<best.d)best={x:x+dx*(t*.68+.16),z:z+dz*(t*.68+.16),d};
 }
 if(!best||best.d>8)return 0;
 const yaw=Math.atan2(best.x-s.x,s.z-best.z),delta=Math.atan2(Math.sin(yaw-s.yaw),Math.cos(yaw-s.yaw));
 // Modest guidance at a corner, never a shove when the player deliberately
 // turns away or backs off. The window tapers off before a reverse bearing.
 const influence=clamp((1.9-Math.abs(delta))/.54,0,1)*clamp((8-best.d)/3,0,1);
 return clamp(delta*.37,-.27,.27)*influence;
}
export function roomView(s,{W,H,mid,focal,homeOffset=0,boomLimit=1},showPlayer=true){
 const inside=insideRoom(s.model,s.x,s.z),bearing=forward(s.yaw),[fx,fz]=bearing;
 if(inside||!showPlayer)return {mode:'first',inside,x:s.x,z:s.z,yaw:s.yaw,eye:ROOM_EYE,W,H,mid,focal,basis:bearing,clearance:0};
 const boom=4.24,shoulder=.93,dx=-fx*boom-fz*shoulder,dz=-fz*boom+fx*shoulder;
 const distance=Math.hypot(dx,dz),wall=castRoom(s.model,s.x,s.z,dx,dz,distance);
 const naturalClearance=wall?clamp((wall.t-.13)/distance,.07,1):1;
 const clearance=Math.min(naturalClearance,boomLimit);
 const lens=Math.min(focal*.87,65+focal*.78*clearance);
 const yaw=s.yaw+homeOffset*clamp(clearance*2.5,0,1);
 return {mode:'third',inside,x:s.x+dx*clearance,z:s.z+dz*clearance,yaw,
  eye:ROOM_EYE+(2.83*clearance),W,H,mid:mid-H*.216*clearance,focal:lens,basis:forward(yaw),clearance,naturalClearance};
}
export function projectRoomView(view,x,y,z){
 const [fx,fz]=view.basis,dx=x-view.x,dz=z-view.z,d=dx*fx+dz*fz;
 if(d<=.14)return null;
 const k=view.focal/d;
 return {x:view.W*.5+(dx*-fz+dz*fx)*k,y:view.mid+(view.eye-y)*k,d,z:d,k};
}
export function viewportAim(s,view,pixel){
 const lateral=(pixel.x-view.W*.5)/view.focal,vertical=(view.mid-pixel.y)/view.focal;
 const [fx,fz]=view.basis,rx=fx-fz*lateral,rz=fz+fx*lateral,mag=Math.hypot(rx,rz);
 const wall=castRoom(s.model,view.x,view.z,rx,rz,26);
 // Choose a genuine camera ray but convert it to the player's eye, so the
 // shoulder camera cannot let the pike reach further or spray past a wall.
 const floor=vertical<-.003?view.eye/-vertical:Infinity;
 const depth=Math.min(wall?wall.t/mag:Infinity,floor,22);
 const world={x:view.x+rx*depth,y:view.eye+vertical*depth,z:view.z+rz*depth};
 if(view.mode==='first')return {lateral,vertical,world};
 const [px,pz]=forward(s.yaw),dx=world.x-s.x,dz=world.z-s.z,d=dx*px+dz*pz;
 return d>.10
  ? {lateral:(dx*-pz+dz*px)/d,vertical:(world.y-ROOM_EYE)/d,world}
  : {lateral:Math.sign(lateral||1)*50,vertical:50,world};
}

// Respect an incoming wall immediately. When it clears, release the
// camera smoothly instead of visibly snapping back to full boom length.
export function easeRoomBoom(previous,available,dt,reduced=false){
 if(reduced||available<previous)return available;
 return available-(available-previous)*Math.exp(-dt*11);
}
