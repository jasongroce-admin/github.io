import {legState,setStandingFeet,walkFeet,worldLegs} from '../legs.js';
import {bodyMotion,stepBody} from '../body-motion.js';
import {drawResponder,responderPose} from '../responder-art.js';
import {projectRoomView} from './room-view.js';

const p=(x,y,z)=>({x,y,z});
export function roomResponderState(s){
 const root=p(s.x,0,s.z),yaw=Math.PI-s.yaw;
 return {root,yaw,feet:legState(root,yaw),motion:bodyMotion(),walkingSpeed:0,pace:0,turnVelocity:0,jogging:false};
}
export function stepRoomResponder(r,s,dt){
 const root=p(s.x,0,s.z),yaw=Math.PI-s.yaw,dx=root.x-r.root.x,dz=root.z-r.root.z;
 const prev=r.walkingSpeed,d=Math.hypot(dx,dz);
 // A restart or future staging teleport is not a long stride.
 if(d>.55){Object.assign(r,roomResponderState(s));return;}
 const moving=d>.001,braced=s.waterOn,backing=s.speed<-.1;
 r.walkingSpeed=d/Math.max(dt,1/60);r.pace=Math.min(1,r.walkingSpeed/2.5);
 r.jogging=!braced&&r.walkingSpeed>2.82;
 r.turnVelocity=Math.atan2(Math.sin(yaw-r.yaw),Math.cos(yaw-r.yaw))/dt;
 walkFeet(r.feet,root,dx,dz,r.jogging,dt,yaw,braced,Math.abs(s.strafe)/2,true,backing,true);
 setStandingFeet(r.feet,root,yaw,r.walkingSpeed,dt);
 stepBody(r.motion,r,prev,dt,{requested:moving,braced,backing,grounded:true});
 r.root=root;r.yaw=yaw;
}
export function drawRoomResponder(g,s,r,view,pike,reduced){
 const project=q=>projectRoomView(view,q.x,q.y,q.z);
 const [fx,fz]=view.basis;
 const root=r.root;
 const poseS={p:root,bodyYaw:r.yaw,motion:r.motion,spraying:false,
  structure:{tool:s.tool,swing:s.swing*.55/.42,tip:pike?{x:pike.hit.x,y:pike.y,z:pike.hit.z}:null}};
 const c={eye:p(view.x,view.eye,view.z),face:p(fx,0,fz),up:p(0,1,0),right:p(-fz,0,fx)};
 const limbs=worldLegs(root,r.yaw,r.feet,r.pace);
 const pose=responderPose(poseS,c,project,null,project,limbs,reduced);
 const feet=project(root);
 g.save();
 g.globalAlpha=Math.max(.20,Math.min(1,view.clearance*3));
 if(feet){
  g.beginPath();g.ellipse(feet.x,feet.y,feet.k*.32,feet.k*.109,0,0,Math.PI*2);
  g.fillStyle='#1a2a226a';g.fill();
 }
 drawResponder(g,poseS,pose);
 g.restore();
 return pose.tip;
}
