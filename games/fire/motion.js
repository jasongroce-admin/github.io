// Shared spatial layout. Screen cameras can change without resetting these positions.
export const WALK=-60, WALL=176, MIN_DEPTH=-175, MAX_DEPTH=143, TETHER=654;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function walkBasis(right,forward,view,cam){
 if(view==='side'||!cam)return {x:clamp(right,-1,1),z:0};
 const mag=Math.max(1,Math.hypot(right,forward));
 const n=Math.hypot(cam.f.x,cam.f.z)||1;
 return {x:(cam.right.x*right+cam.f.x/n*forward)/mag,z:(cam.right.z*right+cam.f.z/n*forward)/mag};
}
export function legalWalk(x,z,truck){
 x=clamp(x,42,1162);z=clamp(z,MIN_DEPTH,MAX_DEPTH);
 const dx=x-truck,dz=z-WALK,d=Math.hypot(dx,dz);
 if(d>TETHER){x=truck+dx*TETHER/d;z=WALK+dz*TETHER/d;}
 return {x,z};
}
export function followCamera(prior,target,dt,reduced){
 if(!prior||reduced)return {...target};
 const a=1-Math.exp(-Math.min(.08,Math.max(0,dt))*13);
 return {x:prior.x+(target.x-prior.x)*a,z:prior.z+(target.z-prior.z)*a};
}
export function rootPose(s){
 return {x:s.mounted?s.truck-48:s.person,z:s.mounted?WALK:s.depth};
}
