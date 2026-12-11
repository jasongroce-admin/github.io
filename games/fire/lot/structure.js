import {thermalCapture} from './thermal-view.js';
// Fictional game rules for the staged house. Not operational training.
export const HOUSE=Object.freeze({west:-6.5,east:2.8,front:-.1,back:6.2,ridge:-1.85,eave:3.20,peak:5.40});
export const roofY=x=>HOUSE.eave+(HOUSE.east-x)*(HOUSE.peak-HOUSE.eave)/(HOUSE.east-HOUSE.ridge);
export const LADDER={x:HOUSE.east+1.11,z:2.70,width:.62,topX:HOUSE.east+.09,topY:HOUSE.eave+.33,rung:.30};
export const LANDING={x:2.34,y:roofY(2.34),z:LADDER.z};
// Regions attach to model faces, never to a skin. Skin material and
// the selected incident only affect appearance and the active region set.
export const SKINS={
 cottage:{name:'Sand clapboard',wall:['#dcd0b8','#a9997c'],roof:['#65717a','#414c4c'],door:'#87352c',doorInset:'#9b4837',trim:'#ebdcc0',lap:'#5f655a69',roofSeam:'#303b3d9f'},
 sage:{name:'Sage clapboard',wall:['#b7c5b4','#849281'],roof:['#80786e','#4e4b4a'],door:'#414d51',doorInset:'#586767',trim:'#e8e5d8',lap:'#526a5975',roofSeam:'#39352e8e'}
};
export const INCIDENTS={
 easy:{name:'Easy',regions:['wall','attic'],growth:.84,visibleDelay:4},
 medium:{name:'Medium',regions:['wall','eave','attic'],growth:1,visibleDelay:0},
 hard:{name:'Hard',regions:['wall','left-wall','eave','attic','rear-roof'],growth:1.14,visibleDelay:-4}
};
// U runs left to right on the front wall and eave to ridge on the
// east roof. V runs up the wall or from the front to back of the roof.
const materialSites=[
 {id:'wall',name:'Front wall',surface:'front',uv:[.30645,.43750],halfA:.69,halfB:.53,heat:32,ignite:73},
 {id:'attic',name:'East roof',surface:'roof-east',uv:[.34839,.61111],halfA:.51,halfB:.50,heat:26,ignite:79},
 {id:'left-wall',name:'Left siding',surface:'left',uv:[.42,.42],halfA:.34,halfB:.36,heat:21,ignite:76},
 {id:'eave',name:'Front roof',surface:'roof-east',uv:[.32688,.17460],halfA:.45,halfB:.48,heat:26,ignite:82},
 {id:'rear-roof',name:'Back roof slope',surface:'roof-east',uv:[.37634,.83016],halfA:.49,halfB:.46,heat:24,ignite:86}
];
export function facePoint(surface,[u,v],house=HOUSE){
 if(surface==='front')return {x:house.west+(house.east-house.west)*u,y:house.eave*v,z:house.front};
 if(surface==='left')return {x:house.west,y:house.eave*v,z:house.front+(house.back-house.front)*u};
 if(surface==='roof-east')return {x:house.east+(house.ridge-house.east)*u,y:house.eave+(house.peak-house.eave)*u,z:house.front+(house.back-house.front)*v};
 throw new Error('Unknown host face: '+surface);
}
export const SECTIONS=materialSites.map(z=>({...z,p:facePoint(z.surface,z.uv)}));
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const smooth=u=>u*u*(3-2*u);
const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export function makeStructure(difficulty='easy',skin='cottage'){
 difficulty=Object.hasOwn(INCIDENTS,difficulty)?difficulty:'easy';
 skin=Object.hasOwn(SKINS,skin)?skin:'cottage';
 return {difficulty,skin,tool:'thermal',access:'ground',climb:0,climbV:0,enter:0,transfer:null,tip:null,swing:0,queued:null,
  kit:{aid:false,extinguisher:false},nozzlePark:{x:-3.22,y:.045,z:-3.93},focus:'wall',feedback:'Scan the front wall with the thermal camera.',feedbackAt:0};
}
export const makeSections=(difficulty='easy')=>{
 const incident=INCIDENTS[difficulty]||INCIDENTS.easy;
 return SECTIONS.filter(z=>incident.regions.includes(z.id)).map(z=>({...z,p:{...z.p},ignite:z.ignite+incident.visibleDelay,wet:0,stable:0,lit:false,scanned:false,opened:0,exposed:false,breached:false,scorch:0,radius:.68}));
};
export function sectionHit(z,hit){
 if(hit?.surface!==z.surface)return false;
 const a=Math.abs(z.surface==='left'?hit.p.z-z.p.z:hit.p.x-z.p.x);
 const b=Math.abs(z.surface.startsWith('roof')?hit.p.z-z.p.z:hit.p.y-z.p.y);
 return a<=z.halfA&&b<=z.halfB;
}
// First visible surface only. Hovering samples the tool; a click still
// records the scan. Use the same face-local regions as pike and water.
export function sampleThermalSweep(s,hit){
 const d=s.structure;
 if(s.status!=='active'||d?.tool!=='thermal'||!['ground','roof'].includes(d.access)||s.safety?.injury||s.safety?.fall)return null;
 if(!hit?.p||!['front','left','right','back','front-gable','back-gable','roof-east','roof-west'].includes(hit.surface))return null;
 // Do not read the far side merely because the shoulder camera can see it.
 if(hit.surface==='left'&&s.p.x>=HOUSE.west||hit.surface==='right'&&s.p.x<=HOUSE.east||
    hit.surface.startsWith('front')&&s.p.z>=HOUSE.front||hit.surface.startsWith('back')&&s.p.z<=HOUSE.back)return null;
 const z=s.zones.find(z=>sectionHit(z,hit));
 if(!z||z.heat<11)return {hit:hit.p,strength:0};
 const a=Math.abs(z.surface==='left'?hit.p.z-z.p.z:hit.p.x-z.p.x)/z.halfA;
 const b=Math.abs(z.surface.startsWith('roof')?hit.p.z-z.p.z:hit.p.y-z.p.y)/z.halfB;
 const center=1-Math.max(a,b);
 return {hit:hit.p,strength:clamp(.29+center*.59+(z.heat-20)/240,.25,1)};
}
export const boundaryStatus=z=>z.stable>1.15?'Cool':z.exposed?'Open':z.breached?'Burning':z.scanned?'Hot (sealed)':'Unscanned';
export function feedback(s,text){s.structure.feedback=text;s.structure.feedbackAt=s.t;}
export function equipStructure(s,tool){
 if(!['thermal','pike','nozzle'].includes(tool)||['ladder','transfer'].includes(s.structure.access))return;
 if(s.safety&&s.structure.access==='roof'&&tool==='nozzle'){feedback(s,'The nozzle stays on the ground in this exercise.');return;}
 if(s.structure.tool==='nozzle'&&tool!=='nozzle'&&s.structure.access==='ground')
  s.structure.nozzlePark={x:s.p.x+.24,y:.045,z:s.p.z-.20};
 s.structure.tool=tool;
 feedback(s,{thermal:'Aim at a surface and scan.',pike:'Left-click to swing. Get within reach of the wall or shingles to make contact.',nozzle:'Hold spray on the exposed hot spot.'}[tool]);
}
export function reachableSection(s,z){
 if(z.surface.startsWith('roof'))return s.structure.access==='roof'&&near(s.p,z.p)<1.64&&!insideOpening(s.p.x,s.p.z,z);
 const side={left:s.p.x<HOUSE.west,right:s.p.x>HOUSE.east,front:s.p.z<HOUSE.front,back:s.p.z>HOUSE.back};
 return s.structure.access==='ground'&&dist({...s.p,y:s.p.y+1.13},z.p)<1.92&&Boolean(side[z.surface]);
}
export function operateStructure(s,hit){
 const d=s.structure;
 if(['ladder','transfer'].includes(d.access)||d.tool==='nozzle'||d.swing>0)return false;
 const swingMiss=message=>{
  d.swing=.55;d.queued=null;
  d.tip=hit?.p?{...hit.p}:{x:s.p.x+Math.sin(s.bodyYaw),y:s.p.y+1.1,z:s.p.z+Math.cos(s.bodyYaw)};
  feedback(s,message);return false;
 };
 const z=s.zones.find(x=>sectionHit(x,hit));
 if(d.tool==='thermal')thermalCapture(d,s.t,hit,z);
 if(!z){
  if(d.tool==='thermal'){feedback(s,'Scan did not find a hot spot at that point.');return false;}
  const roof=hit?.surface==='roof-east'||hit?.surface==='roof-west';
  const wall=['front','back','left','right'].includes(hit?.surface);
  if(!hit?.p||!(wall||roof))return swingMiss('Pike swung. Aim at siding or shingles to make contact.');
  const point={surface:hit.surface,p:hit.p};
  if(!reachableSection(s,point))return swingMiss(roof?'Move closer to reach the shingles.':'Get closer to reach the wall.');
  d.swing=.43;d.queued=null;d.tip={...hit.p};
  feedback(s,'Pike struck the surface. No pocket opened at this spot.');return true;
 }
 d.focus=z.id;
 if(d.tool==='thermal'){
  z.scanned=z.readByThermal=true;
  feedback(s,z.exposed?`${z.name}: cavity exposed.`:`${z.name}: warm surface detected in this exercise.`);
  return true;
 }
 if(z.exposed)return swingMiss(s.safety&&z.surface==='roof-east'?'Roof opening already recorded. Return via the ladder and report to Command.':'Opening clear. Use the nozzle on the hot spot.');
 if(!reachableSection(s,z))return swingMiss(z.surface.startsWith('roof')?'Find a spot beside the hot shingles, within reach.':'Get closer to reach the wall.');
 d.swing=.55;d.queued=z.id;d.tip={...hit.p};feedback(s,`Opening ${z.name.toLowerCase()}…`);return true;
}
export function heatStep(s,dt){
 const d=s.structure;
 if(d.swing>0){
  d.swing=Math.max(0,d.swing-dt);
  if(d.queued&&d.swing<=.25){
   const z=s.zones.find(q=>q.id===d.queued);d.queued=null;
   if(reachableSection(s,z)){z.exposed=z.scanned=true;z.lit=z.heat>=13;feedback(s,s.safety&&z.surface==='roof-east'?`${z.name} opening recorded. No roof hose in this exercise. Return via the ladder when the roof assignment is complete.`:`${z.name} open. Switch to the nozzle and cool it.`);}
   else feedback(s,'Out of reach at impact. Move closer and swing again.');
  }
 }
 const first=s.zones.map(n=>({p:n.p,heat:n.heat,lit:n.lit}));
 for(const [i,z] of s.zones.entries()){
  const nearby=first.reduce((value,n,j)=>{
   const range=dist(z.p,n.p);
   return value+(i===j||range>3.45?0:Math.max(0,n.heat-52)*(n.lit?.013:.005)*Math.max(0,1-range/3.45));
  },0);
  z.wet=Math.max(0,z.wet-dt*(z.lit?.082:.033));
  if(z.resolvedByCrew){z.stable+=dt;z.heat=0;z.lit=false;continue;}
  if(z.exposed){
   z.opened=Math.min(1,z.opened+dt*3.25);
   if(z.lit){z.heat=clamp(z.heat+dt*(2.7+nearby-z.wet*14),0,104);if(z.heat<13)z.lit=false;}
   else{z.heat=clamp(z.heat-dt*(2.3+z.wet*5),0,104);}
  }else{
   z.heat=Math.min(104,z.heat+dt*(INCIDENTS[d.difficulty].growth*(z.surface.startsWith('roof')?1.18:1.32)+nearby));
   if(z.heat>=z.ignite){
    if(!z.breached)feedback(s,`${z.name} has caught fire. Open the surface to reach the hot spot.`);
    z.breached=z.lit=true;
   }
  }
  z.scorch=Math.max(z.scorch,clamp((z.heat-z.ignite+6)/30,0,1));
  z.stable=z.exposed&&!z.lit&&z.heat<=10?z.stable+dt:0;
 }
}
export function ladderPoint(up){
 const t=clamp(up/LADDER.topY,0,1);
 return {x:LADDER.x+(LADDER.topX-LADDER.x)*t,y:up,z:LADDER.z};
}
export function canMount(s){
 const d=s.structure;
 const dx=s.p.x-LADDER.x,dz=Math.abs(s.p.z-LADDER.z);
 return d.access==='ground'?dx>=-.26&&dx<=1.30&&dz<=.74
  :d.access==='roof'&&Math.abs(s.p.x-LANDING.x)<=.75&&dz<=.49;
}
// Moving toward the correct side is intentional; walking across the face,
// past a rail, or standing in the approach does not grab the ladder.
export function approachLadder(s,move){
 if(!canMount(s)||s.structure.waitStep)return false;
 const speed=Math.hypot(move.x,move.z);
 if(speed<.14)return false;
 const ascending=s.structure.access==='ground';
 const offset=LADDER.z-s.p.z;
 // Walk up from the front or enter sideways close to center; a
 // player merely passing across the outside of a rail stays in control.
 if(Math.abs(offset)>(ascending?.68:.43))return false;
 const toward=ascending?-move.x:move.x;
 return toward/speed>=.42||
  (Math.abs(offset)>.15&&Math.abs(offset)<.58&&move.z*Math.sign(offset)/speed>.73);

}
export function mountOrDescend(s,automatic=0){
 const d=s.structure;if(!canMount(s))return false;
 d.autoTravel=automatic;d.ladderIntent=false;
 d.climbV=0;d.swing=0;d.queued=null;
 if(d.access==='ground'){
  d.access='transfer';d.transfer={kind:'mount',t:0,from:{...s.p}};d.climb=0;
  feedback(s,automatic?'Climbing to the roof.':'Hold ▲ to climb or ▼ to back down.');
 }else{
  d.access='transfer';d.transfer={kind:'leave-roof',t:0,from:{...s.p}};d.climb=LADDER.topY;
  feedback(s,automatic?'Descending to the ground.':'Hold ▼ to climb down.');
 }
 return true;
}
export function climbStep(s,axis,dt){
 const d=s.structure;
 if(d.access==='transfer'){
  const a=d.transfer;
  const duration=a.kind==='disembark'?.59:a.kind==='leave-roof'?.60:a.kind==='ground-step'?.42:.40;
  a.t=Math.min(1,a.t+dt/duration);
  const u=smooth(a.t),end=a.kind==='disembark'?LANDING:a.kind==='ground-step'?{x:LADDER.x+.64,y:0,z:LADDER.z-.46}:ladderPoint(d.climb),start=a.from;
  s.p={x:start.x+(end.x-start.x)*u,y:start.y+(end.y-start.y)*u+Math.sin(Math.PI*u)*(a.kind==='disembark'||a.kind==='leave-roof'?.16:0),z:start.z+(end.z-start.z)*u};
  if(a.t===1){
   d.access=a.kind==='disembark'?'roof':a.kind==='ground-step'?'ground':'ladder';d.transfer=null;
   if(d.access==='ground'||d.access==='roof'){
    d.waitStep=!d.autoTravel;
    d.ladderExitLock=Boolean(d.autoTravel);
    d.autoTravel=0;
   }
   if(d.access==='ground')feedback(s,'Back on the ground.');
   if(d.access==='roof'){d.reachedRoof=true;d.focus='attic';feedback(s,'On the roof. Find the hot shingles with the thermal camera.');}
  }
  return true;
 }
 if(d.access!=='ladder')return false;
 axis=d.autoTravel||axis;
 const want=clamp(axis,-1,1)*1.25;
 d.climbV+=(want-d.climbV)*(1-Math.exp(-dt*15));
 d.climb=clamp(d.climb+dt*d.climbV,0,LADDER.topY);
 s.p=ladderPoint(d.climb);
 if(d.climb>=LADDER.topY&&axis>0){
  d.access='transfer';d.transfer={kind:'disembark',t:0,from:{...s.p}};d.climbV=0;
 }else if(d.climb<=.001&&axis<0){
  d.access='transfer';d.transfer={kind:'ground-step',t:0,from:{...s.p}};d.climbV=0;
 }
 return true;
}
const insideOpening=(x,z,o)=>Math.abs(x-o.p.x)<o.halfA+.22&&Math.abs(z-o.p.z)<o.halfB+.17;
export function roofMove(p,dx,dz,openings=[]){
 const blocked=(x,z)=>openings.some(o=>o.surface.startsWith('roof')&&o.opened>.42&&insideOpening(x,z,o));
 let x=clamp(p.x+dx,-.55,2.43),z=clamp(p.z+dz,.46,5.67);
 if(blocked(x,z)){
  if(!blocked(p.x,z))x=p.x;
  else if(!blocked(x,p.z))z=p.z;
  else {x=p.x;z=p.z;}
 }
 return {x,y:roofY(x),z};
}
