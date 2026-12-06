import {roomContains} from './house-art.js';
import {castRoom,forward,ROOM_EYE,clamp,exteriorDoor} from './model.js';

export function insideRoom(model,x,z){
 // The outside shell occupies a full grid cell; start first person only
 // once the center crosses its inner edge, not halfway through a doorway.
 const X=x-.5,Z=z-.5,d=.48;
 return [[-d,-d],[d,-d],[-d,d],[d,d]].every(([a,b])=>roomContains(model.outline,X+a,Z+b));
}
// Keep first person until the player clears the outer jamb. A brief step
// back into the frame doesn't flip the camera or restart the exercise.
export function firstPersonRoom(s,wasFirst=false){
 if(insideRoom(s.model,s.x,s.z))return true;
 return wasFirst&&s.model.doors.some(d=>d.open&&exteriorDoor(d)&&s.x>=d.x&&s.x<=d.x+1&&
  (d.id==='entry'?s.z>=d.z-.05&&s.z<d.z+1.20:s.z>=d.z-.20&&s.z<d.z+1.05));
}
export function cursorRoomTurn(x,width){
 if(!Number.isFinite(x)||width<=0)return 0;
 const n=clamp(2*x/width-1,-1,1),edge=clamp((Math.abs(n)-.53)/.47,0,1);
 return edge>0?Math.sign(n)*Math.pow(edge,1.40)*1.66:0;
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
export function roomView(s,{W,H,mid,focal,homeOffset=0,boomLimit=1,firstPerson,exitEase=1},showPlayer=true){
 const inside=insideRoom(s.model,s.x,s.z),bearing=forward(s.yaw),[fx,fz]=bearing;
 if((firstPerson??inside)||!showPlayer)return {mode:'first',inside,x:s.x,z:s.z,yaw:s.yaw,eye:ROOM_EYE,W,H,mid,focal,basis:bearing,clearance:0};
 const boom=4.24,shoulder=.93;
 const fraction=(dx,dz)=>{
  const distance=Math.hypot(dx,dz),wall=castRoom(s.model,s.x,s.z,dx,dz,distance,false,true);
  return wall?clamp((wall.t-.13)/distance,0,1):1;
 };
 const normalX=-fx*boom-fz*shoulder,normalZ=-fz*boom+fx*shoulder;
 const straight=fraction(normalX,normalZ);
 // If the exit is immediately behind the player, keep the rig outdoors
 // and favor a right-shoulder angle along the wall instead of looking
 // back through its open doorway. The rig returns behind the player as
 // there is sufficient clearance.
 const orbit=1-clamp((straight-.08)/.54,0,1);
 const nearX=-fx*.26-fz*2.68,nearZ=-fz*.26+fx*2.68;
 const dx=normalX+(nearX-normalX)*orbit,dz=normalZ+(nearZ-normalZ)*orbit;
 const naturalClearance=fraction(dx,dz);
 const ease=clamp(exitEase,0,1);
 const clearance=Math.min(naturalClearance,boomLimit)*ease;
 const x=s.x+dx*clearance,z=s.z+dz*clearance;
 const toward=Math.atan2(s.x+fx*1.7-x,z-(s.z+fz*1.7));
 const delta=Math.atan2(Math.sin(toward-s.yaw),Math.cos(toward-s.yaw));
 const yaw=s.yaw+delta*orbit*.89+homeOffset*clamp(clearance*2.5,0,1);
 const reach=Math.min(clearance,Math.hypot(x-s.x,z-s.z)/boom);
 const frame=forward(yaw),eye=ROOM_EYE+2.83*reach,horizon=mid-H*.216*reach;
 const depth=(s.x-x)*frame[0]+(s.z-z)*frame[1];
 const lens=Math.min(focal*.87,105+focal*.71*clearance);
 // Orbiting a wall can shorten the rig without changing its normalized
 // clearance. Fit the full figure using actual projected depth, not just
 // the boom fraction, so the boots don't drop below the view at the exit.
 const fit=Math.min(lens,Math.max(78,(H*.91-horizon)*Math.max(0,depth)/eye));
 return {mode:'third',inside,x,z,yaw,eye,W,H,mid:horizon,
  focal:focal+(fit-focal)*ease,basis:frame,clearance,naturalClearance,modelFade:ease};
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
