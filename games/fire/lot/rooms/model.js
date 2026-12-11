import {houseLook,roomVisuals,roomContains,wallWindowAt} from './house-art.js';
import {buildContents,furnitureAt,furnitureHeight,sprayFurniture,stepContents} from './contents.js';
import {HOUSE_LEVELS,houseWalls,houseRemaining} from './house-call.js';
import {WALL_DISPATCH,buildCavityWall,wallFace,wallSectionAt,canCutFacing,facingCutAt,cutFacing,waterThroughFacing,advanceWall} from '../wall-cavity.js';
// Fictional incident rules. Nothing in this model estimates real door
// temperatures, flash conditions, entry procedures, or safe distances.
const outlines={
 cottage:{name:'L-shaped home',outline:[[3,2],[12,2],[12,8],[10,8],[10,10],[3,10]],divider:[3,12,5],entrance:[7,10],hot:[7,5],spawn:[7.5,12.6],engine:[10.7,12.65],fire:[7.5,3.65],trim:'#ded5b6'},
 trailer:{name:'Single-wide trailer',outline:[[4,2],[15,2],[15,9],[4,9]],divider:[4,15,5],entrance:[9,9],hot:[9,5],spawn:[9.5,11.7],engine:[12.8,11.8],fire:[9.5,3.65],trim:'#b6c8bb',roof:'low'},
 garage:{name:'Long garage and shop',outline:[[2,2],[16,2],[16,10],[9,10],[9,11],[2,11]],divider:[2,16,5],entrance:[5,11],hot:[5,5],spawn:[5.5,13.6],engine:[8.7,13.55],fire:[5.5,3.51],trim:'#d7cdb4'}
};
export const BUILDINGS=Object.keys(outlines);
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const key=(x,z)=>x+','+z;
export function buildRooms(id='cottage',dispatch='room',layout='normal',difficulty='easy'){
 const wholeHouse=dispatch==='house'?HOUSE_LEVELS[difficulty]??HOUSE_LEVELS.easy:null;
 if(wholeHouse)id='cottage';
 const a=outlines[id]||outlines.cottage,cells=new Map();
 const look=roomVisuals(id,a.outline),palette=houseLook(id);
 function wall(x1,z1,x2,z2){
  const dx=Math.sign(x2-x1),dz=Math.sign(z2-z1),n=Math.max(Math.abs(x2-x1),Math.abs(z2-z1));
  for(let i=0;i<=n;i++)cells.set(key(x1+dx*i,z1+dz*i),{kind:'wall',x:x1+dx*i,z:z1+dz*i});
 }
 for(let i=0;i<a.outline.length;i++)wall(...a.outline[i],...a.outline[(i+1)%a.outline.length]);
 const furnished=dispatch==='furniture'||Boolean(wholeHouse),northMode=furnished||Boolean(WALL_DISPATCH[dispatch]);
 const [l,r,z]=a.divider;wall(l,northMode?z+1:z,r,northMode?z+1:z);
 // Reach the side utility room through a one-cell open passage in its partition.
 if(wholeHouse){wall(9,3,9,3);wall(9,5,9,5);}
 const doors=[{id:'entry',name:'Entry door',kind:'door',x:a.entrance[0],z:a.entrance[1],risk:false,open:false,scan:false,cleared:false},{id:'interior',name:'Interior door',kind:'door',x:a.hot[0],z:a.hot[1]+Number(northMode),risk:true,open:false,scan:false,cleared:false}];
 const loX=Math.min(...a.outline.map(p=>p[0])),hiX=Math.max(...a.outline.map(p=>p[0]));
 const rearX=hiX-1,roof={kind:a.roof??(id==='garage'?'shed':'gable'),rise:id==='cottage'?1.36:id==='garage'?.64:.49};
 if(furnished)doors.push({id:'rear-exit',name:'Rear exit',kind:'door',x:rearX,z:2,risk:false,open:true,scan:false,cleared:true});
 for(const d of doors)cells.set(key(d.x,d.z),d);
 const walk=({x,z})=>x>=.1&&x<=18.9&&z>=.1&&z<=15.9;
 const contents=furnished?buildContents(a.hot[0],z+1,rearX,2,layout,wholeHouse):null;
 const at=(x,z,ignore=false)=>{
  const cx=Math.floor(x),cz=Math.floor(z),cell=cells.get(key(cx,cz));
  if(cell&&(cell.kind==='wall'||cell.kind==='door'&&!cell.open))return cell;
  const item=!ignore&&furnitureAt(contents,cx,cz);
  return item?{kind:'furniture',item,x:cx,z:cz}:cell;
 };
 const bounds={loX:Math.min(...a.outline.map(p=>p[0])),hiX:Math.max(...a.outline.map(p=>p[0])),loZ:2,hiZ:Math.max(...a.outline.map(p=>p[1]))};
 const engine=[Math.min(17.75,bounds.hiX+3.25),Math.min(15.25,bounds.hiZ+5.06)];
 const houseShell=wholeHouse?houseWalls(wholeHouse):null;
 const north=houseShell?.[0]??(northMode?buildCavityWall({start:bounds.loX+1,end:furnished?rearX:bounds.hiX,row:bounds.loZ,dispatch:furnished?'empty':dispatch}):null);
 const cavityWalls=houseShell??(north?[north]:[]);
 if(north)for(const door of doors){door.open=true;door.cleared=true;}
 return {...a,engine,cells,doors,walk,at,bounds,north,cavityWalls,wholeHouse,contents,furnished,roof,look,palette,cutFaces:new Map()};
}
const block=c=>c&&(c.kind==='wall'||c.kind==='furniture'||c.kind==='door'&&!c.open);
export const blocked=(model,x,z)=>!model.walk({x,z})||Boolean(block(model.at(x,z)));
// Grid DDA: picking, movement visibility, water and rendering agree on doors.
export const exteriorDoor=door=>door?.id==='entry'||door?.id==='rear-exit';
export function castRoom(model,x,z,dx,dz,length=23,ignoreFurniture=false,forCamera=false){
 const d=Math.hypot(dx,dz)||1;dx/=d;dz/=d;
 let cx=Math.floor(x),cz=Math.floor(z),t=0,n=0;
 const ix=Math.sign(dx),iz=Math.sign(dz),vx=Math.abs(1/dx),vz=Math.abs(1/dz);
 let nx=ix===0?Infinity:ix>0?(cx+1-x)*vx:(x-cx)*vx;
 let nz=iz===0?Infinity:iz>0?(cz+1-z)*vz:(z-cz)*vz;
 for(let i=0;i<96;i++){
  if(t>length)return null;
  const cell=model.at(cx,cz,ignoreFurniture);
  if(block(cell)||forCamera&&cell?.kind==='door'&&exteriorDoor(cell))return {cell,t,x:x+dx*t,z:z+dz*t,side:n};
  if(nx<nz){t=nx;nx+=vx;cx+=ix;n=0;}
  else{t=nz;nz+=vz;cz+=iz;n=1;}
 }
 return null;
}
export const makeRoomGame=(variant='cottage',dispatch='room',entry='inside',layout='normal',difficulty='easy')=>{
 const model=buildRooms(variant,dispatch,layout,difficulty),wall=model.north;
 const targetX=wall?.sections.find(c=>c.active)?.x;
 const preview=entry==='curb-preview',curb=entry==='approach'||preview||Boolean(model.wholeHouse);
 const spawn=preview?[Math.min(18.4,model.bounds.hiX+2.10),Math.min(15.65,model.spawn[1]+2.90)]:curb?[model.entrance[0]+(model.wholeHouse ? .5 : .08),Math.min(15.65,model.spawn[1]+2.82)]:model.furnished?[model.hot[0]+.47,3.94]:wall?[targetX,entry==='outside'?.66:5.63]:model.spawn;
 const edge=model.bounds.hiX+1.68;
 const northHose=[[edge,model.engine[1]],[edge,.82],spawn];
 const entryHose=[model.entrance.map(n=>n+.5),...model.doors.slice(1,2).map(d=>[d.x+.5,d.z+.5]),spawn];
 const yaw=preview?Math.atan2(model.entrance[0]+.22-spawn[0],spawn[1]-model.entrance[1]+.24):curb?(model.wholeHouse?0:.025):model.furnished?2.61:wall&&entry==='outside'?Math.PI:0;
 return {model,dispatch,x:spawn[0],z:spawn[1],yaw,speed:0,strafe:0,vx:0,vz:0,moveIntent:0,gait:0,tool:'thermal',water:100,ext:0,aid:false,
  t:0,hose:wall?[model.engine,...(curb?[spawn]:entry==='outside'?northHose:entryHose)]:[model.engine,model.spawn],
  heat:wall?0:73,status:'active',alarm:0,report:false,crew:0,waterOn:false,flash:0,swing:0,complete:false,
  feedback:model.wholeHouse?model.wholeHouse.brief:model.furnished?'Bookshelf on fire. Find both exits before the shelves fail.':wall?WALL_DISPATCH[dispatch].brief:'Scan the entry door. It may not read the same as the door inside.'};
};
export const nearEngine=s=>Math.hypot(s.model.engine[0]-s.x,s.model.engine[1]-s.z)<1.74;
export const forward=yaw=>[Math.sin(yaw),-Math.cos(yaw)];
export function viewedDoor(s,{lateral=0,vertical=0}={}){
 const [fx,fz]=forward(s.yaw),dx=fx-fz*lateral,dz=fz+fx*lateral;
 const hit=castRoom(s.model,s.x,s.z,dx,dz,3.65);
 const y=ROOM_EYE+vertical*(hit?.t??0)/Math.hypot(dx,dz);
 return hit?.cell.kind==='door'&&y>=0&&y<=2.24?hit:null;
}
export const ROOM_EYE=1.56;
export function viewedFurniture(s,lateral=0,vertical=0){
 if(!s.model.contents)return null;
 const [dx,dz]=forward(s.yaw),rx=dx-dz*lateral,rz=dz+dx*lateral;
 const hit=castRoom(s.model,s.x,s.z,rx,rz,10);
 const y=ROOM_EYE+vertical*(hit?.t??0)/Math.hypot(rx,rz);
 return hit?.cell.kind==='furniture'&&y>=-.08&&y<=furnitureHeight(hit.cell.item,hit.cell)+.65?hit:null;
}
// A surface ID includes the plane and the direction it is seen from.
 // The same panel can be cut from either side without a through-wall decal.
export function facingPlane(hit,from){
 const axis=hit.side===1?'z':'x',along=axis==='z'?'x':'z',at=Math.round(hit[axis]);
 const dir=from[axis]<at?-1:1;
 return {axis,at,along,dir,key:axis+':'+at+':'+dir};
}
export function facingInside(model,hit,from){
 const plane=facingPlane(hit,from);
 return roomContains(model.outline,
  hit.x-.49+(plane.axis==='x'?plane.dir*.058:0),
  hit.z-.49+(plane.axis==='z'?plane.dir*.058:0));
}
export function cavityForHit(model,hit){
 if(hit?.cell.kind!=='wall'||hit.side!==1)return null;
 return model.cavityWalls.find(w=>hit.cell.z===w.row&&hit.x>=w.start- .83&&hit.x<=w.end+.83)||null;
}
export function viewedFacing(s,lateral=0,vertical=0){
 const [dx,dz]=forward(s.yaw),rx=dx-dz*lateral,rz=dz+dx*lateral;
 const hit=castRoom(s.model,s.x,s.z,rx,rz,12);
 if(hit?.cell.kind!=='wall')return null;
 const y=ROOM_EYE+vertical*hit.t/Math.hypot(rx,rz);
 if(y<.12||y>2.51)return null;
 const cavity=cavityForHit(s.model,hit),plane=facingPlane(hit,s);
 const north=cavity!==null&&cavity===s.model.north;
 const face=cavity?wallFace(cavity,hit.z):facingInside(s.model,hit,s)?'inside':'outside';
 return {hit,y,face,plane,north,cavity,section:cavity?wallSectionAt(cavity,hit.x,y):null};
}
export function viewedWall(s,lateral=0,vertical=0){
 const target=viewedFacing(s,lateral,vertical);
 return target?.north?target:null;
}
function genericCutAt(model,target){
 const {hit,y,plane}=target;
 return model.cutFaces.get(plane.key)?.find(c=>((hit[plane.along]-c.x)/c.halfW)**2+((y-c.y)/c.halfH)**2<.95);
}
function pikeFacingAllowed(s,t){
 return t.cavity?canCutFacing(t.cavity,t.hit.x,t.y)&&!(t.cavity.id==='front'&&!facingInside(s.model,t.hit,s)&&wallWindowAt(t.hit)&&t.y>.92&&t.y<2.21):t.y>=.18&&t.y<=2.46&&
  !(t.face==='outside'&&wallWindowAt(t.hit)&&t.y>.92&&t.y<2.21);
}
export function pikeHint(s,target=viewedFacing(s)){
 if(!target)return 'Aim at wall material';
 if(target.hit.t>1.78)return 'Move closer';
 if(!pikeFacingAllowed(s,target))return 'Aim away from window or trim';
 return 'In reach · click to swing';
}
export function pikeWall(s,target=viewedFacing(s)){
 if(!s.model.north||s.swing>0)return false;
 if(!target){s.feedback='Aim the pike at a solid wall, then click.';return false;}
 if(target.hit.t>1.78){s.feedback='Step closer to the wall to use the pike.';return false;}
 const {x,z}=target.hit,y=target.y,face=target.face;
 if(!pikeFacingAllowed(s,target)){s.feedback='Aim at the wall facing, not the window or edge trim.';return false;}
 const skin=target.section?.skin[face];
 const existing=target.cavity?facingCutAt(target.cavity,face,x,y):genericCutAt(s.model,target);
 if(existing||skin?.opening>.67&&(!skin.manual||skin.burnThrough)){
  s.feedback='This spot is already open.';return false;
 }
 s.swing=.42;s.cut={...target,x,z};
 s.feedback='Swinging the pike…';return true;
}
// The animation also acknowledges an ordinary miss. Only a reachable
// strike can queue damage; the impact check still validates that cut.
export function swingRoomPike(s,target){
 if(!s.model.north||s.swing>0)return null;
 const contact=pikeWall(s,target===null?null:target);
 if(!contact){s.swing=.42;s.cut=null;}
 return {contact};
}
export function scan(s,target=viewedWall(s),sight){
 if(s.model.north){
  const c=target?.section,hot=Boolean(c?.heat>=11);
  s.thermal={until:s.t+1.65,hit:target?.hit,hot};
  if(hot)c.scanned=true;
  s.feedback=!target?'Aim Thermal at the wall surface.':hot?'Warm surface detected. Follow the heat to the cavity.':'No heat detected at this point.';
  return hot;
 }

 const door=viewedDoor(s,sight)?.cell;
 if(!door){s.feedback='Aim Thermal at the doorway, then scan.';return false;}
 door.scan=true;s.thermal={until:s.t+2.45,door:door.id};s.feedback=door.risk&&!door.cleared?'Hot door · simulated pressure alert. Report it to your crew.':'No hot-door cue in this exercise. A scan does not establish safety.';
 return true;
}
export function report(s){
 const door=viewedDoor(s)?.cell;
 if(!door?.scan||!door.risk||door.cleared||s.crew>0){s.feedback='Report the flagged interior door after scanning it.';return false;}
 s.report=true;s.crew=1.65;s.feedback='Crew acknowledged. Wait for the game’s all-clear cue.';return true;
}
export function openDoor(s){
 const h=viewedDoor(s);
 if(!h||h.t>1.42){s.feedback='Move closer to the door before opening it.';return false;}
 const door=h.cell;
 if(door.risk&&!door.cleared){
  s.alarm++;s.flash=.58;s.status='halted';
  s.feedback='Simulated backdraft event. This run stopped after opening a flagged door. Review the cue and restart.';
  return false;
 }
 door.open=true;s.feedback=door.id==='entry'?'Entry open. Find the interior door.':'Interior door open. Locate and cool the remaining fire.';return true;
}
const safe=(s,x,z)=>[[-.20,-.20],[-.20,.20],[.20,-.20],[.20,.20]].every(([a,b])=>!blocked(s.model,x+a,z+b));
export function furnishedRoutes(s){
 const contents=s.model.contents;if(!contents)return null;
 const indoors=roomContains(s.model.outline,s.x-.48,s.z-.47);
 const rear=indoors&&s.z<s.model.doors[1].z+.42;
 const frontBlocked=Boolean(contents[0].fallen),rearBlocked=Boolean(contents.find(o=>o.id==='rear-shelf')?.fallen);
 return {indoors,rear,frontBlocked,rearBlocked,
  label:!indoors?'Outside':!rear?(frontBlocked?'Front door open · Rear passage blocked':'Front door open · Rear passage open'):
  'Front route '+(frontBlocked?'blocked':'open')+' · Rear exit '+(rearBlocked?'blocked':'open')};
}
// Acceleration is in world space. Turning the camera must not rotate
// existing momentum, and a direction reversal should pass through a stop.
export function moveRoom(s,input,dt){
 const side=input.side||0,go=input.go||0,boost=input.sprint?1.35:1;
 const braced=(input.spray&&s.tool==='nozzle'&&s.water>.08)||s.swing>0;
 const [fx,fz]=forward(s.yaw),ux=-fz,uz=fx,k=Math.max(1,Math.hypot(side,go));
 const along=go/k*(go<0?1.52:2.85)*(braced?.64:boost),cross=side/k*2.34*(braced?.62:boost);
 const tx=fx*along+ux*cross,tz=fz*along+uz*cross;
 const stopped=s.speed===0&&s.strafe===0;
 const vx=stopped?0:s.vx||0,vz=stopped?0:s.vz||0,oldSpeed=Math.hypot(vx,vz);
 s.moveIntent=Math.hypot(along,cross);s.backIntent=go<0&&Math.abs(go)>=Math.abs(side);
 const reversing=oldSpeed>.18&&tx*vx+tz*vz<-.22;
 const ramp=!s.moveIntent?20:reversing?15:braced?12:8.9;
 const step=1-Math.exp(-dt*ramp);
 s.vx=vx+(tx-vx)*step;s.vz=vz+(tz-vz)*step;
 if(!s.moveIntent&&Math.hypot(s.vx,s.vz)<.035)s.vx=s.vz=0;
 const trial=input.support?.(s.vx*dt,s.vz*dt)??{x:s.vx*dt,z:s.vz*dt};
 const x=s.x+trial.x,z=s.z+trial.z,oldX=s.x,oldZ=s.z;
 if(safe(s,x,z)){s.x=x;s.z=z;}
 else{
  // Slide along a face without favoring the global X axis at every corner.
  const axes=Math.abs(trial.x)>=Math.abs(trial.z)?['x','z']:['z','x'];
  for(const axis of axes){
   if(axis==='x'){if(safe(s,x,s.z))s.x=x;else s.vx=0;}
   else if(safe(s,s.x,z))s.z=z;else s.vz=0;
  }
 }
 const dx=s.x-oldX,dz=s.z-oldZ;
 s.speed=(fx*dx+fz*dz)/dt;s.strafe=(ux*dx+uz*dz)/dt;
 s.gait+=Math.hypot(dx,dz)*7.1;
}
export function roomsStep(s,input={},dt=1/60){
 s.t+=dt;s.flash=Math.max(0,s.flash-dt);s.waterOn=false;
 if(s.status!=='active')return;
 if(s.model.contents){
  stepContents(s.model.contents,dt,s.model.wholeHouse??undefined);
  const props=s.model.contents;
  const {frontBlocked:lostFront,rearBlocked:lostRear,rear:inRear}=furnishedRoutes(s);
  const caught=props.some(o=>o.fallen&&o.fall&&Math.floor(s.x)===o.fall.x&&Math.floor(s.z)===o.fall.z);
  if(caught){s.status='trapped';s.caught=true;s.feedback='Falling furniture blocked your position. Scenario ended.';return;}
  if(inRear&&lostFront&&lostRear){
   s.status='trapped';s.feedback='Both exits are blocked by fallen furniture. Scenario ended. Replay and cool the shelves or get out earlier.';return;
  }
  if(!s.complete&&inRear&&(lostFront||lostRear))s.feedback=lostFront?'Front route blocked. The rear exit is still open.':'Rear exit blocked. The front route is still open.';
  else if(!s.complete&&inRear&&props.some(o=>o.fallTime>0&&!o.fallen))s.feedback=s.model.wholeHouse?'The bookshelf is giving way. Keep the rear exit available.':'A shelf is failing and may block the exit.';
 }
 if(s.model.north){
  for(const wall of s.model.cavityWalls)advanceWall(wall,dt,s.model.wholeHouse??undefined);
  for(const holes of s.model.cutFaces.values())for(const c of holes)c.opening=Math.min(1,c.opening+dt*3);
  if(s.swing>0){
   s.swing=Math.max(0,s.swing-dt);
   if(s.cut&&s.swing<.19){
    const cut=s.cut;s.cut=null;
    const sameSide=cut.plane.dir*(s[cut.plane.axis]-cut.plane.at)>.035;
    const dist=Math.hypot(s.x-cut.x,s.z-cut.z);
    const recheck=dist>.02&&castRoom(s.model,s.x,s.z,cut.x-s.x,cut.z-s.z,dist+.02);
    if(dist<=1.78&&sameSide&&recheck?.cell.kind==='wall'&&facingPlane(recheck,s).key===cut.plane.key){
     if(cut.cavity){
      const opening=cutFacing(cut.cavity,cut.face,cut.x,cut.y);
      if(opening){
       const c=opening.section;
       s.feedback=c?.active&&!c.cooled?'Facing opened. This cavity has heat.':c?.cooled?'Facing opened. This cavity has already cooled.':'Facing opened. No fire in this pocket.';
      }else s.feedback='This spot is already open.';
     }else if(!genericCutAt(s.model,cut)){
      const list=s.model.cutFaces.get(cut.plane.key)||[];
      list.push({x:cut.hit[cut.plane.along],y:cut.y,halfW:.31,halfH:.29,opening:0,section:null});
      s.model.cutFaces.set(cut.plane.key,list);
      s.feedback='Facing opened. No fire in this pocket.';
     }
    }else s.feedback='The pike missed. Stay within reach and keep the wall clear.';
   }
  }
 }
 if(s.crew>0){
  s.crew-=dt;
  if(s.crew<=0){s.model.doors[1].cleared=true;s.feedback='Crew all-clear for this game scenario. Check the door again.';}
 }
 s.yaw+=(input.turn||0)*dt*1.8;
 moveRoom(s,input,dt);
 const end=s.hose.at(-1);
 if(Math.hypot(s.x-end[0],s.z-end[1])>.27){
  if(s.hose.length===160)s.hose.splice(2,1);
  s.hose.push([s.x,s.z]);
 }
 if(nearEngine(s))s.water=Math.min(100,s.water+16*dt);
 if(input.spray&&s.tool==='nozzle'&&s.water>.08){
  s.waterOn=true;s.water=Math.max(0,s.water-dt*5.25);
  const sight=input.aimFor?.()??input;
  const prop=viewedFurniture(s,sight.lateral,sight.vertical)?.cell.item;
  if(prop){sprayFurniture(prop,dt);s.feedback='Water reaching the '+prop.name.toLowerCase()+'.';}
  else if(s.model.north){
   const target=viewedFacing(s,sight.lateral,sight.vertical);
   const hit=target&&(target.cavity?waterThroughFacing(target.cavity,target.face,target.hit.x,target.y,dt):genericCutAt(s.model,target)?.opening>.67?'empty':null);
   s.feedback=hit==='hot'?'Water reaching the open cavity.':hit==='empty'?'Water entering an empty pocket.':target?'Water hits the facing. Find an opening into the cavity.':'Aim at the open cavity.';
  }else{
  const [fx,fz]=s.model.fire,vx=fx-s.x,vz=fz-s.z,d=Math.hypot(vx,vz);
  const [ax,az]=forward(s.yaw),lateral=sight.lateral??0,vertical=sight.vertical??0;
  const rx=ax-az*lateral,rz=az+ax*lateral,mag=Math.hypot(rx,rz);
  const projection=(vx*rx+vz*rz)/mag,height=ROOM_EYE+vertical*projection/mag;
  if(d<9&&projection>0&&height>=0&&height<=2.05&&Math.abs(vx*rz-vz*rx)/mag<.58&&!castRoom(s.model,s.x,s.z,rx,rz,Math.max(0,projection-.26))){
   s.heat=Math.max(0,s.heat-dt*30);
   s.feedback='Water reaching the room fire.';
   if(s.heat<=0){s.feedback='Room clear. Both doorways are open and the visible fire is out.';s.status='clear';}
  }else s.feedback='Water is not reaching the fire.';
  }
 }
 if(s.model.north&&!s.complete&&s.model.cavityWalls.every(w=>w.sections.every(c=>!c.active||c.cooled))&&(!s.model.contents||s.model.contents.every(o=>!o.active||o.cooled))){
  s.complete=true;s.feedback=s.model.wholeHouse?'House clear. All fire and hot spots cooled. Walk the rooms to inspect the remaining damage.':s.model.furnished?'Contents cool. You can walk around and inspect the damage.':'All cavities cool. Walk around and inspect the damage from either side.';
 }
}
