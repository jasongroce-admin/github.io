import {bodyMotion,stepBody} from './body-motion.js';
import {makeSafety,commandAction,checkMount,fallStep,guardedRoofMove,safetyStep} from './scene-safety.js';
import {LADDER,makeStructure,makeSections,sectionHit,operateStructure,heatStep,mountOrDescend,climbStep,roofMove,HOUSE,equipStructure,canMount as canReachLadder,approachLadder} from './structure.js';
import {PANEL,PRACTICE_START,WORK_Z,practiceState,practiceAction,animatePractice} from './practice.js';
import {angleOf,faceToward,settleWeight,velocityStep,buildMomentum,wrap} from './locomotion.js';
import {legState,walkFeet,setStandingFeet,supportMotion} from './legs.js';
// Meters in a small, fictional incident lot. Drawing and ray tests share these faces.
export const STEP=1/60, EN=point(8,0,-6.7), RES=point(-7.65,0,-2.7), TREE=point(5.70,0,6.45);
export const HANDOFF=point(8,0,-4.83);
export const TRUCK={min:point(4.79,0,-7.84),max:point(11.21,2.54,-5.56)};
export const LOWER={x:HOUSE.west,z:HOUSE.front}, UPPER={x:HOUSE.east,z:HOUSE.back}, RIDGE=HOUSE.ridge, EAVE=HOUSE.eave, RIDGE_Y=HOUSE.peak;
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function point(x,y,z){return {x,y,z};}
export const add=(a,b)=>point(a.x+b.x,a.y+b.y,a.z+b.z);
export const sub=(a,b)=>point(a.x-b.x,a.y-b.y,a.z-b.z);
export const mul=(a,s)=>point(a.x*s,a.y*s,a.z*s);
export const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
export const cross=(a,b)=>point(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export const groundDist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const normal=a=>mul(a,1/(Math.hypot(a.x,a.y,a.z)||1));
export const lerp=(a,b,t)=>add(a,mul(sub(b,a),t));
export const FRONT=LOWER.z, BACK=UPPER.z;
const L=LOWER.x,R=UPPER.x;
const V=(x,y,z)=>point(x,y,z);
const quad=(id,...v)=>({id,v});
export const FACES=[
 quad('front',V(L,0,FRONT),V(R,0,FRONT),V(R,EAVE,FRONT),V(L,EAVE,FRONT)),
 quad('back',V(R,0,BACK),V(L,0,BACK),V(L,EAVE,BACK),V(R,EAVE,BACK)),
 quad('left',V(L,0,BACK),V(L,0,FRONT),V(L,EAVE,FRONT),V(L,EAVE,BACK)),
 quad('right',V(R,0,FRONT),V(R,0,BACK),V(R,EAVE,BACK),V(R,EAVE,FRONT)),
 quad('front-gable',V(L,EAVE,FRONT),V(R,EAVE,FRONT),V(RIDGE,RIDGE_Y,FRONT)),
 quad('back-gable',V(R,EAVE,BACK),V(L,EAVE,BACK),V(RIDGE,RIDGE_Y,BACK)),
 quad('roof-west',V(L,EAVE,FRONT),V(RIDGE,RIDGE_Y,FRONT),V(RIDGE,RIDGE_Y,BACK),V(L,EAVE,BACK)),
 quad('roof-east',V(RIDGE,RIDGE_Y,FRONT),V(R,EAVE,FRONT),V(R,EAVE,BACK),V(RIDGE,RIDGE_Y,BACK))
];
export const TARGETS=[
 {id:'porch',name:'Porch',surface:'front',p:V(-3.60,.53,FRONT),radius:1.12,heat:65},
 {id:'roof',name:'Roof',surface:'roof-east',p:V(.59,4.245,1.52),radius:1.55,heat:59},
 {id:'rear',name:'Rear wall',surface:'back',p:V(.50,1.72,BACK),radius:1.47,heat:52}
];
const TRIANGLES=FACES.flatMap(f=>f.v.slice(2).map((c,i)=>({id:f.id,a:f.v[0],b:f.v[i+1],c})));
function hitTriangle(o,d,{a,b,c}){
 const ab=sub(b,a),ac=sub(c,a),h=cross(d,ac),det=dot(ab,h);
 if(Math.abs(det)<1e-7)return Infinity;
 const delta=sub(o,a),u=dot(delta,h)/det;
 if(u<-.00001||u>1.00001)return Infinity;
 const q=cross(delta,ab),v=dot(d,q)/det;
 if(v<-.00001||u+v>1.00001)return Infinity;
 const t=dot(ac,q)/det;
 return t>.00005?t:Infinity;
}
function rayBox(o,d,box){
 let a=0,b=Infinity;
 for(const key of ['x','y','z']){
  if(Math.abs(d[key])<1e-7){if(o[key]<box.min[key]||o[key]>box.max[key])return Infinity;continue;}
  let t0=(box.min[key]-o[key])/d[key],t1=(box.max[key]-o[key])/d[key];
  if(t1<t0)[t0,t1]=[t1,t0];
  a=Math.max(a,t0);b=Math.min(b,t1);
  if(a>b)return Infinity;
 }
 return a>.00005?a:b>.00005?b:Infinity;
}
export function cast(o,d,max=70,ground=true,truck=true){
 let at=max, surface=null;
 for(const tri of TRIANGLES){
  const t=hitTriangle(o,d,tri);
  if(t<at){at=t;surface=tri.id;}
 }
 if(truck){const t=rayBox(o,d,TRUCK);if(t<at){at=t;surface='engine';}}
 if(ground&&d.y<-.000001){const g=-o.y/d.y;if(g>.00005&&g<at){at=g;surface='ground';}}
 return surface?{p:add(o,mul(d,at)),surface,t:at}:null;
}
export function trace(a,b,ground=true,truck=true){const d=sub(b,a),l=Math.hypot(d.x,d.y,d.z);return l>.00001?cast(a,mul(d,1/l),l+.00002,ground,truck):null;}
export function inside(p,pad=.0){
 return p.x>LOWER.x-pad&&p.x<UPPER.x+pad&&p.z>FRONT-pad&&p.z<BACK+pad;
}
export function nearTruck(p,pad=.0){return Math.hypot(p.x-clamp(p.x,TRUCK.min.x,TRUCK.max.x),p.z-clamp(p.z,TRUCK.min.z,TRUCK.max.z))<pad+1e-7;}
export function moveBody(p,dx,dz,pad=.37){
 const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.15));
 let at={...p};
 for(let n=0;n<count;n++){
  let x=clamp(at.x+dx/count,-14,15),z=clamp(at.z+dz/count,-11,14);
  for(const [l,r,f,b] of [[LOWER.x,UPPER.x,FRONT,BACK],[TRUCK.min.x,TRUCK.max.x,TRUCK.min.z,TRUCK.max.z]]){
   const px=clamp(x,l,r),pz=clamp(z,f,b);
   const nx=x-px,nz=z-pz,d=Math.hypot(nx,nz);
   if(d<pad){
    if(d>.00001){x=px+nx*pad/d;z=pz+nz*pad/d;}
    else{
     const edge=[x-l,r-x,z-f,b-z],i=edge.indexOf(Math.min(...edge));
     if(i===0)x=l-pad;if(i===1)x=r+pad;
     if(i===2)z=f-pad;if(i===3)z=b+pad;
    }
   }
  }
  const nx=x-TREE.x,nz=z-TREE.z,r=Math.hypot(nx,nz),tree=.51+pad;
  if(r<tree){if(r>.00001){x=TREE.x+nx*tree/r;z=TREE.z+nz*tree/r;}else{x=at.x;z=at.z;}}
  at=point(x,0,z);
 }
 return at;
}
export function createLot(){
 return {p:V(6.8,0,-2.80),feet:legState(V(6.8,0,-2.8)),v:V(0,0,0),heading:V(-.78,0,.62),bodyYaw:-.90,aimYaw:-.90,pace:0,momentum:0,jogging:false,hustling:false,walkingSpeed:0,turnVelocity:0,gait:0,t:0,water:100,mode:'jet',
  resident:{state:'waiting',p:{...RES},gait:0,moving:false,trail:[]},zones:TARGETS.map(z=>({...z,wet:0,stable:0,lit:true,scorch:.38})),
  shot:0,drops:[],splashes:[],status:'active',clear:0,lastHit:null,seed:9241};
}
export function createWalkablePractice(){
 const s=createLot();
 s.p={...PRACTICE_START};s.feet=legState(s.p,0);s.aimYaw=s.bodyYaw=0;s.heading=V(0,0,1);
 s.practice=practiceState();s.resident.state='safe';
 s.zones=[{id:'pocket',name:'Practice pocket',surface:'front',p:V(PANEL.x,PANEL.y,PANEL.z),radius:.62,heat:63,wet:0,stable:0,lit:true}];
 return s;
}
export function createStructureCall(difficulty,skin,guarded=false){
 const s=createLot();s.p=V(-3.75,0,-4.1);s.feet=legState(s.p,0);
 s.aimYaw=s.bodyYaw=0;s.heading=V(0,0,1);
 s.resident.state='safe';s.structure=makeStructure(difficulty,skin);s.motion=bodyMotion();if(guarded)s.safety=makeSafety();s.zones=makeSections(s.structure.difficulty);return s;
}
export function createLadderLevel(difficulty='easy',skin='sage'){
 const s=createStructureCall(difficulty,skin,true),d=s.structure;
 s.p=V(LADDER.x+.62,0,LADDER.z-.30);
 const yaw=Math.atan2(LADDER.x-s.p.x,LADDER.z-s.p.z);
 s.feet=legState(s.p,yaw);s.aimYaw=s.bodyYaw=yaw;s.heading=V(Math.sin(yaw),0,Math.cos(yaw));
 d.level=2;d.focus='ladder';d.feedback='Check in with Command at the ladder.';
 s.zones=s.zones.filter(z=>z.surface==='roof-east');
 return s;
}
export const readyRescue=s=>s.resident.state==='waiting'&&groundDist(s.p,s.resident.p)<1.52;
export function rescue(s){
 if(!readyRescue(s))return false;
 s.resident.state='following';s.resident.trail=[{...s.p}];return true;
}
export function updateRescue(s,dt){
 const c=s.resident;if(c.state!=='following')return;
 const last=c.trail[c.trail.length-1];
 if(!last||groundDist(last,s.p)>.47)c.trail.push({...s.p});
 while(c.trail.length>1&&groundDist(c.p,c.trail[0])<.50)c.trail.shift();
 const dest=c.trail[0]||s.p,delta=sub(dest,c.p),d=groundDist(dest,c.p);
 c.moving=d>.41;
 if(c.moving){
  const k=Math.min((d-.29),dt*4.45)/d;
  const prior=c.p,next=moveBody(prior,delta.x*k,delta.z*k,.28);
  c.gait+=groundDist(prior,next)*7;c.p=next;
 }
 if(groundDist(s.p,HANDOFF)<=1.15&&groundDist(c.p,HANDOFF)<=1.48){c.state='safe';c.moving=false;c.trail.length=0;}
}
export function coupling(s){
 const o=s.heading;
 return V(s.p.x+o.x*.44+o.z*.19,s.p.y+1.07,s.p.z+o.z*.44-o.x*.19);
}
export function launch(s,aim){
 const start=coupling(s),p=aim.p||aim;
 const d=dist(start,p),range=s.mode==='fan'?12:23,k=Math.min(1,range/(d||1));
 const end=lerp(start,p,k);
 let t=clamp(Math.min(d,range)/(s.mode==='fan'?23:31),.065,.85);
 const surface=aim.surface||s.zones.find(z=>z.p===p)?.surface;
 // Give the game jet a lob over the near eave, then land it at the
 // picked shingle. Collisions still occur along every drop's path.
 if(s.mode!=='fan'&&k>.999&&s.p.y<.1&&surface?.startsWith('roof-')){
  const east=surface==='roof-east',edge=east?UPPER.x:LOWER.x;
  const grade=(RIDGE_Y-EAVE)/(RIDGE-edge),roofAt=x=>EAVE+(x-edge)*grade;
  const entry=Math.max(
   start.x>UPPER.x?(UPPER.x-start.x)/(end.x-start.x):start.x<LOWER.x?(LOWER.x-start.x)/(end.x-start.x):0,
   start.z>BACK?(BACK-start.z)/(end.z-start.z):start.z<FRONT?(FRONT-start.z)/(end.z-start.z):0
  );
  if(entry>0&&entry<.99){
   const loft=Math.sqrt(Math.max(0,roofAt(start.x)-start.y+.35)/(4.9*entry));
   t=Math.max(t,Math.min(1.18,loft));
  }
 }
 return {start,end,t,reachable:k>.999,v:mul(sub(end,start),1/t),lift:4.9*t};
}
function random(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296;}
export function absorb(s,hit,fan){
 if(s.practice&&s.practice.open<.90){
  s.lastHit={label:'Panel closed',t:s.t,wet:false};return false;
 }
 const z=s.zones.find(z=>s.structure?sectionHit(z,hit)&&dist(z.p,hit.p)<z.radius+(fan?.14:0):z.surface===hit.surface&&dist(z.p,hit.p)<z.radius+(fan?.29:0));
 if(s.structure&&z&&(!z.exposed||z.opened<.66)){s.lastHit={label:z.surface.startsWith('roof')?'Water hit the roof, but the pocket is still sealed':'Water hit the exterior only',t:s.t,wet:false};return false;}
 if(!z){s.lastHit={label:hit.surface==='ground'?'Ground':hit.surface==='engine'?'Blocked by engine':'Off target',t:s.t,wet:false};return false;}
 z.heat=Math.max(0,z.heat-(fan?.94:1.57));z.wet=Math.min(1,z.wet+(fan?.094:.061));
 s.lastHit={label:z.name,t:s.t,wet:true};s.lastWet=s.lastHit;return true;
}
// Neutral wall point: no knowledge of active or concealed hot spots.
export function nearbySideWall(p){
 const left=p.x<LOWER.x,right=p.x>UPPER.x;
 if(p.y>.05||(!left&&!right)||p.z<FRONT+.48||p.z>BACK-.48)return null;
 const x=left?LOWER.x:UPPER.x;
 if(Math.abs(p.x-x)>3.5)return null;
 return {surface:left?'left':'right',p:V(x,1.35,p.z)};
}
export function facePointInPlace(s,p){
 if(!s.structure||s.status!=='active'||s.structure.access!=='ground'||s.safety?.fall||s.safety?.injury)return false;
 const x=p?.x-s.p.x,z=p?.z-s.p.z;
 if(!Number.isFinite(x)||!Number.isFinite(z)||Math.hypot(x,z)<.10)return false;
 s.faceYaw=angleOf(x,z);
 s.v=V(0,0,0);s.momentum=0;
 return true;
}
export function stepLot(s,input={},dt=STEP){
 if(s.status!=='active')return;
 s.t+=dt;
 const aim=input.aim?.p||input.aim;
 const d=s.structure;
 if(d&&input.command)commandAction(s);
 const requested=input.move||V(0,0,0);
 let auto=0;
 if(d?.level===2&&(d.access==='ground'||d.access==='roof')){
  const near=canReachLadder(s),roof=d.access==='roof';
  if(!near){d.ladderExitLock=false;d.ladderIntent=false;}
  // Rearm on release as well as leaving the area. A player who stops
  // briefly at the ladder top should not need to walk around a boundary.
  if(d.ladderExitLock&&Math.hypot(requested.x,requested.z)<.08)d.ladderExitLock=false;
  if(!d.ladderExitLock&&approachLadder(s,requested)){
   d.ladderIntent=true;
   if(!roof&&s.safety.command==='unassigned')commandAction(s);
  }
  if(near&&d.ladderIntent&&(roof||s.safety.command==='assigned'))auto=roof?-1:1;
 }
 if(d&&(input.ladder||auto)&&checkMount(s)){
  if(d.access==='ground'&&s.safety&&d.tool==='nozzle'&&canReachLadder(s))equipStructure(s,'thermal');
  mountOrDescend(s,auto||(d.level===2?(d.access==='roof'?-1:1):0));
 }
 const previousSpeed=s.walkingSpeed;
 if(d?.waitStep&&groundDist(requested,V(0,0,0))<.02&&!(input.forwardInput||input.sideInput))d.waitStep=false;
 const priorAccess=d?.access,falling=fallStep(s,dt),climbing=d&&!falling&&!s.safety?.injury&&climbStep(s,input.forwardInput||0,dt);
 const waitingAtLadder=d?.level===2&&d.ladderIntent&&s.safety?.command==='waiting'&&approachLadder(s,requested);
 // Keep a held approach key from carrying the actor past an automatic landing.
 const move=d?.waitStep||d?.level===2&&d.ladderExitLock||waitingAtLadder?V(0,0,0):requested;
 const spraying=input.spray&&(!s.practice||s.practice.tool==='nozzle')&&(!d||(!climbing&&!falling&&!s.safety?.injury&&(!s.safety||d.access==='ground')&&d.tool==='nozzle'));
 const braced=Boolean(spraying&&aim&&s.water>.08);
 const sideInput=input.view==='third'&&!d?.waitStep?clamp(input.sideInput||0,0,1):0;
 const hasMove=Math.hypot(move.x,move.z)>.04;
 if(hasMove||braced||climbing||falling)s.faceYaw=null;
 s.wallTurn=null;
 const groundControl=d?.access==='ground'&&!climbing&&!falling&&!s.safety?.injury;
 if(groundControl&&s.wasWalking&&!hasMove&&!braced&&input.wallAssist===true){
  const wall=nearbySideWall(s.p);
  if(wall&&facePointInPlace(s,wall.p))s.wallTurn=wall;
 }
 s.wasWalking=Boolean(groundControl&&hasMove);
 if(groundControl&&!hasMove&&input.useTool&&['front','back','left','right'].includes(input.aim?.surface))
  facePointInPlace(s,aim);
 const facingInPlace=Number.isFinite(s.faceYaw);
 const relative=d&&hasMove&&Number.isFinite(input.cameraYaw)&&Number.isFinite(input.forwardInput);
 const backing=relative&&input.forwardInput<0,turnToWalk=relative&&!backing;
 const realYaw=hasMove?angleOf(move.x,move.z):s.bodyYaw;
 const aimedForward=backing?input.cameraYaw:realYaw;
 // Turn the torso before committing to a forward stride. A deliberate
 // backpedal is shorter and slower; it does not turn the body 180°.
 const alignment=turnToWalk?Math.cos(wrap(s.bodyYaw-realYaw)):1;
 const paceCap=!braced&&turnToWalk?clamp((alignment-.14)/.68,0,1):1;
 const strideInput=backing?mul(move,.63):mul(move,paceCap);
 s.momentum=buildMomentum(s.momentum,strideInput,s.v,braced,dt);
 const v=velocityStep(s.v,strideInput,input.view,braced,input.jog&&!backing,dt,sideInput,s.momentum);
 const old=s.p;
 const flat=p=>p.y?V(p.x,0,p.z):p;
 const strideMotion=supportMotion(s.feet,flat(old),v.x*dt,v.z*dt,Boolean(d));
 if(!climbing&&!falling&&!s.safety?.injury)s.p=d?.access==='roof'?guardedRoofMove(s,old,strideMotion.x*.62,strideMotion.z*.62,dt):moveBody(old,strideMotion.x,strideMotion.z);
 // A low practice barrier keeps the marked panel in the first-person frame.
 if(s.practice&&old.z<=WORK_Z&&s.p.z>WORK_Z&&Math.abs(s.p.x-PANEL.x)<.96)s.p.z=WORK_Z;
 const delta=sub(s.p,old),stride=falling?0:groundDist(s.p,old);
 s.v.x=climbing||d?.waitStep?0:delta.x/dt;s.v.z=climbing||d?.waitStep?0:delta.z/dt;s.walkingSpeed=climbing||d?.waitStep?0:stride/dt;
 s.pace=settleWeight(s.pace,s.walkingSpeed,dt);
 if(d)s.gaitSpeed=(s.gaitSpeed||0)+(s.walkingSpeed-(s.gaitSpeed||0))*(1-Math.exp(-dt*13));
 const speedForPose=d?s.gaitSpeed:s.walkingSpeed;
 s.jogging=Boolean(!braced&&(d?input.jog&&hasMove&&!backing&&speedForPose>2.42:s.walkingSpeed>2.96));
 s.hustling=Boolean(!braced&&speedForPose>1.94&&!s.jogging);
 s.gait+=stride*7.2;
 let targetYaw=braced?angleOf(aim.x-s.p.x,aim.z-s.p.z):facingInPlace?s.faceYaw:relative?aimedForward:stride>.003?angleOf(delta.x,delta.z):s.bodyYaw;
 const strafe=!relative&&!braced&&sideInput>0&&Number.isFinite(input.cameraYaw);
 if(strafe){
  const alreadyBack=Math.cos(s.bodyYaw-input.cameraYaw)<-.35;
  const base=wrap(input.cameraYaw+((input.forwardInput<0||input.forwardInput===0&&alreadyBack)?Math.PI:0));
  // Hold forward on lateral steps. At a diagonal, allow the hips to lead
  // slightly without pointing the knees down the sideways travel vector.
  const bias=input.forwardInput===0?0:clamp(wrap(targetYaw-base),-.31,.31);
  targetYaw=wrap(base+bias);
 }
 const yawDelta=Math.atan2(Math.sin(targetYaw-s.bodyYaw),Math.cos(targetYaw-s.bodyYaw));
 const desiredYawV=clamp(yawDelta*10,facingInPlace?-6.7:-8.8,facingInPlace?6.7:8.8);
 s.turnVelocity+=(desiredYawV-s.turnVelocity)*(1-Math.exp(-dt*15));
 s.bodyYaw=faceToward(s.bodyYaw,targetYaw,Math.abs(s.turnVelocity)*dt);
 s.aimYaw=faceToward(s.aimYaw,braced?targetYaw:s.bodyYaw,dt*(braced?12:10));
 if(facingInPlace&&Math.abs(wrap(s.bodyYaw-targetYaw))<.012)s.faceYaw=null;
 if(climbing){
  s.bodyYaw=s.aimYaw=(d.access==='ground'?.24:-Math.PI/2);
  s.turnVelocity=0;s.momentum=0;
  // The ladder has its own rung rig. Reset the ground rig on mount and
  // at each landing, not to old world-space boot locations.
  if(priorAccess!==d.access||d.access==='transfer')s.feet=legState(flat(s.p),s.bodyYaw);
 }else if(falling||s.safety?.injury){
  s.feet=legState(flat(s.p),s.bodyYaw);s.momentum=0;
 }else{
  const root=flat(s.p);
  walkFeet(s.feet,root,delta.x,delta.z,s.jogging,dt,s.bodyYaw,braced,relative&&!backing&&!braced?0:sideInput,strafe,Boolean(backing),Boolean(d));
  const pivot=(facingInPlace||d&&turnToWalk&&!braced&&alignment<.74&&s.walkingSpeed<.28)?faceToward(s.bodyYaw,targetYaw,.30):s.bodyYaw;
  setStandingFeet(s.feet,root,pivot,s.walkingSpeed,dt);
 }
 if(s.motion)stepBody(s.motion,s,previousSpeed,dt,{requested:hasMove,braced,backing,grounded:!climbing&&!falling&&!s.safety?.injury});
 s.heading=V(Math.sin(s.aimYaw),0,Math.cos(s.aimYaw));
 if(input.use)rescue(s);
 updateRescue(s,dt);
 if(s.practice){
  animatePractice(s.practice,s.p,dt,s.t);
  if(input.useTool)practiceAction(s.practice,s.p,input.aim,s.t);
 }
 if(d){if(input.useTool&&!climbing&&!falling&&!s.safety?.injury)operateStructure(s,input.aim);heatStep(s,dt);safetyStep(s,dt,groundDist(s.p,EN)<2.55&&s.p.y<.05);}
 if((d||s.t>=32)&&groundDist(s.p,EN)<2.55&&s.p.y<.05)s.water=Math.min(100,s.water+18*dt);
 s.spraying=Boolean(spraying&&input.aim&&s.water>.08);
 s.flowAge=s.spraying?(s.flowAge||0)+dt:0;
 if(s.spraying){
  const b=launch(s,input.aim),fan=s.mode==='fan';
  s.shot+=dt*(fan?91:72);s.water=Math.max(0,s.water-dt*(fan?6.7:5.25));
  while(s.shot>=1){
   s.shot-=1;if(s.drops.length>250)continue;
   const spread=(fan?.115:.032);
   const j=(random(s)-.5)*spread,k=(random(s)-.5)*spread;
   const D=normal(V(-b.v.z,0,b.v.x)), n=mul(D,j*Math.hypot(b.v.x,b.v.z));
   const startVelocity=add(add(b.v,n),V(0,b.lift+k*25,0));
   s.drops.push({p:{...b.start},previous:{...b.start},origin:{...b.start},v:{...startVelocity},
    startVelocity,age:0,previousAge:0,duration:b.t,life:b.t+.22,fan,intendedSurface:input.aim.surface||s.zones.find(z=>z.p===aim)?.surface});
  }
 }else s.shot=0;
 for(let i=s.drops.length-1;i>=0;i--){
  const d=s.drops[i],after=add(d.p,add(mul(d.v,dt),V(0,-4.9*dt*dt,0)));
  const hit=trace(d.p,after);
  if(hit){
   const wet=absorb(s,hit,d.fan);
   if(!wet&&d.intendedSurface&&hit.surface!==d.intendedSurface&&hit.surface!=='ground'&&hit.surface!=='engine')s.lastHit.label='Blocked by siding';
   if(s.splashes.length<95)s.splashes.push({p:hit.p,life:.27,surface:hit.surface,wet});
   s.drops.splice(i,1);continue;
  }
  d.previous=d.p;d.p=after;d.previousAge=d.age;d.age+=dt;d.v.y-=9.8*dt;d.life-=dt;
  if(d.life<=0||d.p.y<-.2)s.drops.splice(i,1);
 }
 s.splashes=s.splashes.filter(p=>(p.life-=dt)>0);
 const heats=s.zones.map(z=>z.heat);
 if(!d)s.zones.forEach((z,i)=>{
  z.wet=Math.max(0,z.wet-dt*(z.lit?.068:.03));
  const share=heats.reduce((acc,h,j)=>i===j||h<34?acc:acc+h*.008,0);
  if(z.lit){
   z.scorch=Math.min(1,(z.scorch||0)+dt*.041);
   z.heat=clamp(z.heat+dt*(2*(1-z.heat/113)-z.wet*14+share*(1-z.wet)),0,105);
   if(z.heat<13)z.lit=false;
  }else{
   z.heat=clamp(z.heat+dt*(share*(1-z.wet)-1.8-z.wet*6),0,105);
   if(z.heat>26&&z.wet<.32)z.lit=true;
  }
  z.stable=!z.lit&&z.heat<=11?z.stable+dt:0;
 });
 if(s.status!=='active')return;
 s.clear=s.zones.every(z=>z.stable>1.15)&&s.resident.state==='safe'&&(!d||d.access==='ground')&&!s.safety?.injury?s.clear+dt:0;
 if(s.clear>1.05){s.status='clear';if(s.practice)s.practice.step='cool';}
}

// Route the hose outside the house, parked engine and tree trunk.
// Waypoints are clearance corners, not movement points for either character.
export function hoseRoute(from,to){
 const pad=.47, X=[LOWER.x-pad,UPPER.x+pad],Z=[FRONT-pad,BACK+pad];
 const nodes=[from,to,V(X[0],0,Z[0]),V(X[1],0,Z[0]),V(X[1],0,Z[1]),V(X[0],0,Z[1])];
 for(const x of [TRUCK.min.x-.19,TRUCK.max.x+.19])for(const z of [TRUCK.min.z-.19,TRUCK.max.z+.19])nodes.push(V(x,0,z));
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4;nodes.push(V(TREE.x+Math.cos(a)*.86,0,TREE.z+Math.sin(a)*.86));
 }
 const cost=new Array(nodes.length).fill(Infinity),prev=[],remaining=new Set(nodes.keys());
 cost[0]=0;
 function visible(a,b){
  const dx=b.x-a.x,dz=b.z-a.z,f=clamp(((TREE.x-a.x)*dx+(TREE.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);
  if(Math.hypot(a.x+dx*f-TREE.x,a.z+dz*f-TREE.z)<.642)return false;
  return !trace(V(a.x,.11,a.z),V(b.x,.11,b.z),false,true);
 }
 while(remaining.size){
  const i=[...remaining].sort((a,b)=>cost[a]-cost[b])[0];
  remaining.delete(i);if(i===1)break;
  for(const j of remaining){
   if(!visible(nodes[i],nodes[j]))continue;
   const target=groundDist(nodes[i],nodes[j])+cost[i];
   if(target<cost[j]){cost[j]=target;prev[j]=i;}
  }
 }
 if(!Number.isFinite(cost[1]))return [from,to];
 const ids=[1];while(ids[0]!==0)ids.unshift(prev[ids[0]]);
 return ids.map(i=>nodes[i]);
}
