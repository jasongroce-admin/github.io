import {legState,setStandingFeet,supportMotion,walkFeet,worldLegs} from '../legs.js';
import {bodyMotion,stepBody} from '../body-motion.js';
import {drawResponder,responderPose} from '../responder-art.js';
import {projectRoomView} from './room-view.js';

const p=(x,y,z)=>({x,y,z});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const shortest=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const angle=(x,z)=>Math.atan2(x,z);
export function roomResponderState(s){
 const root=p(s.x,0,s.z),yaw=Math.PI-s.yaw;
 return {root,yaw,feet:legState(root,yaw),motion:bodyMotion(),walkingSpeed:0,pace:0,turnVelocity:0,jogging:false,
  reversing:false,lastSight:yaw,restYaw:yaw,carry:{x:0,y:0}};
}
export function roomStrideSupport(r,x,z){
 const q=supportMotion(r.feet,r.root,x,z,true);
 // Keep the planted sole from getting dragged while the next boot lands.
 // The collision solver still has the final word about each component.
 return {x:q.x*.83+x*.17,z:q.z*.83+z*.17};
}
export function stepRoomResponder(r,s,dt,workAim=null){
 const root=p(s.x,0,s.z),sightYaw=Math.PI-s.yaw,dx=root.x-r.root.x,dz=root.z-r.root.z;
 const prev=r.walkingSpeed,d=Math.hypot(dx,dz);
 // A restart or future staging teleport is not a long stride.
 if(d>.55){Object.assign(r,roomResponderState(s));return;}
 const moving=d>.0025,braced=Boolean(s.waterOn||s.swing>0);
 const backing=Boolean(s.backIntent||s.speed<-.16&&Math.abs(s.strafe)<Math.abs(s.speed)*.78);
 r.reversing=backing;r.walkingSpeed=d/Math.max(dt,.001);r.pace=Math.min(1,r.walkingSpeed/2.85);
 r.jogging=!braced&&!backing&&r.walkingSpeed>(r.jogging?2.86:3.04);
 const turnInput=shortest(sightYaw,r.lastSight);r.lastSight=sightYaw;
 // Finishing a left/right step must not turn the firefighter back toward
 // the camera. Follow deliberate look while stationary, then hold pose.
 let desired=r.restYaw+turnInput;
 if(braced&&workAim&&Math.hypot(workAim.x-s.x,workAim.z-s.z)>.2){
  // Face the active tool target without redirecting the simulation's sight.
  desired=sightYaw+clamp(shortest(angle(workAim.x-s.x,workAim.z-s.z),sightYaw),-.65,.65);
 }else if(moving&&!backing){
  desired=angle(dx,dz);
 }
 r.restYaw=desired;
 const diff=shortest(desired,r.yaw);
 const yaw=r.yaw+clamp(diff*(1-Math.exp(-dt*(braced?16:10))),-dt*7.6,dt*7.6);
 r.turnVelocity=(yaw-r.yaw)/dt;
 const sideSpeed=moving?Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw))/d:0;
 const sidestepping=sideSpeed>.58&&(braced||Math.abs(diff)>.33);
 walkFeet(r.feet,root,dx,dz,r.jogging,dt,yaw,braced,sidestepping?sideSpeed:0,sidestepping,backing,true);
 setStandingFeet(r.feet,root,yaw,r.walkingSpeed,dt);
 stepBody(r.motion,r,prev,dt,{requested:s.moveIntent>.05,braced,backing,grounded:true});
 // First person has quiet tool carry motion, not a shaking aiming camera.
 // Derive it from actual planted-foot cadence, so it dies on contact with a wall.
 const amp=braced?0:r.pace;
 const side=r.feet.swing===0?-1:1,phase=r.feet.phase;
 const k=1-Math.exp(-dt*16);
 r.carry.x+=(side*Math.cos(Math.PI*phase)*2.65*amp-r.carry.x)*k;
 r.carry.y+=(Math.sin(Math.PI*phase)**2*2.45*amp-r.carry.y)*k;
 r.root=root;r.yaw=yaw;
}
export function drawRoomResponder(g,s,r,view,pike,reduced,workAim=null,hoseEnd=null){
 const project=q=>projectRoomView(view,q.x,q.y,q.z);
 const [fx,fz]=view.basis;
 const root=r.root;
 const spraying=s.tool==='nozzle'&&s.waterOn;
 const poseS={p:root,bodyYaw:r.yaw,motion:r.motion,spraying,mode:'straight',heading:p(Math.sin(r.yaw),0,Math.cos(r.yaw)),
  structure:{tool:s.tool,swing:s.swing*.55/.42,tip:pike?{x:pike.hit.x,y:pike.y,z:pike.hit.z}:null}};
 const c={eye:p(view.x,view.eye,view.z),face:p(fx,0,fz),up:p(0,1,0),right:p(-fz,0,fx)};
 const limbs=worldLegs(root,r.yaw,r.feet,r.pace);
 const pose=responderPose(poseS,c,project,workAim,project,limbs,reduced);
 const feet=project(root);
 g.save();
 g.globalAlpha=(view.modelFade??1)*Math.max(.20,Math.min(1,view.clearance*3));
 if(feet){
  g.beginPath();g.ellipse(feet.x,feet.y,feet.k*.32,feet.k*.109,0,0,Math.PI*2);
  g.fillStyle='#1a2a226a';g.fill();
 }
 if(pose.inlet&&hoseEnd&&feet){
  // The animated riser meets the grounded hose and the actual tool
  // connector before the glove/nozzle depth pass draws over its lip.
  const q=pose.inlet,k=feet.k,controlX=(q.x+hoseEnd.x)*.5+k*.21;
  g.lineCap='round';
  g.beginPath();g.moveTo(hoseEnd.x,hoseEnd.y);
  g.bezierCurveTo(controlX,feet.y+k*.04,controlX,q.y+k*.53,q.x,q.y);
  for(const [w,color] of [[.052,'#504437'],[.037,'#bb9f70'],[.013,'#e3c38f']]){
   g.lineWidth=Math.max(1,k*w);g.strokeStyle=color;g.stroke();
  }
 }
 drawResponder(g,poseS,pose);
 g.restore();
 return {muzzle:pose.tip,inlet:pose.inlet};
}
