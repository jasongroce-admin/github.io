// Fictional incident rules. Nothing in this model estimates real door
// temperatures, flash conditions, entry procedures, or safe distances.
const outlines={
 cottage:{name:'L-shaped home',outline:[[3,2],[12,2],[12,8],[10,8],[10,10],[3,10]],divider:[3,12,5],entrance:[7,10],hot:[7,5],spawn:[7.5,12.6],engine:[10.7,12.65],fire:[7.5,3.65],trim:'#ded5b6'},
 garage:{name:'Long garage and shop',outline:[[2,2],[16,2],[16,10],[9,10],[9,11],[2,11]],divider:[2,16,5],entrance:[5,11],hot:[5,5],spawn:[5.5,13.6],engine:[8.7,13.55],fire:[5.5,3.51],trim:'#d7cdb4'}
};
export const BUILDINGS=Object.keys(outlines);
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const key=(x,z)=>x+','+z;
export function buildRooms(id='cottage'){
 const a=outlines[id]||outlines.cottage,cells=new Map();
 function wall(x1,z1,x2,z2){
  const dx=Math.sign(x2-x1),dz=Math.sign(z2-z1),n=Math.max(Math.abs(x2-x1),Math.abs(z2-z1));
  for(let i=0;i<=n;i++)cells.set(key(x1+dx*i,z1+dz*i),{kind:'wall',x:x1+dx*i,z:z1+dz*i});
 }
 for(let i=0;i<a.outline.length;i++)wall(...a.outline[i],...a.outline[(i+1)%a.outline.length]);
 const [l,r,z]=a.divider;wall(l,z,r,z);
 const doors=[{id:'entry',name:'Entry door',kind:'door',x:a.entrance[0],z:a.entrance[1],risk:false,open:false,scan:false,cleared:false},{id:'interior',name:'Interior door',kind:'door',x:a.hot[0],z:a.hot[1],risk:true,open:false,scan:false,cleared:false}];
 for(const d of doors)cells.set(key(d.x,d.z),d);
 const walk=({x,z})=>x>=.1&&x<=18.9&&z>=.1&&z<=15.9;
 const at=(x,z)=>cells.get(key(Math.floor(x),Math.floor(z)));
 const bounds={loX:Math.min(...a.outline.map(p=>p[0])),hiX:Math.max(...a.outline.map(p=>p[0])),loZ:2,hiZ:Math.max(...a.outline.map(p=>p[1]))};
 return {...a,cells,doors,walk,at,bounds};
}
const block=c=>c&&(c.kind==='wall'||c.kind==='door'&&!c.open);
export const blocked=(model,x,z)=>!model.walk({x,z})||block(model.at(x,z));
// Grid DDA: picking, movement visibility, water and rendering agree on doors.
export function castRoom(model,x,z,dx,dz,length=23){
 const d=Math.hypot(dx,dz)||1;dx/=d;dz/=d;
 let cx=Math.floor(x),cz=Math.floor(z),t=0,n=0;
 const ix=Math.sign(dx),iz=Math.sign(dz),vx=Math.abs(1/dx),vz=Math.abs(1/dz);
 let nx=ix===0?Infinity:ix>0?(cx+1-x)*vx:(x-cx)*vx;
 let nz=iz===0?Infinity:iz>0?(cz+1-z)*vz:(z-cz)*vz;
 for(let i=0;i<96;i++){
  if(t>length)return null;
  const cell=model.cells.get(key(cx,cz));
  if(block(cell))return {cell,t,x:x+dx*t,z:z+dz*t,side:n};
  if(nx<nz){t=nx;nx+=vx;cx+=ix;n=0;}
  else{t=nz;nz+=vz;cz+=iz;n=1;}
 }
 return null;
}
export const makeRoomGame=(variant='cottage')=>{
 const model=buildRooms(variant);
 return {model,x:model.spawn[0],z:model.spawn[1],yaw:0,speed:0,strafe:0,gait:0,tool:'thermal',water:100,ext:0,aid:false,
  t:0,hose:[model.engine,model.spawn],heat:73,status:'active',alarm:0,report:false,crew:0,waterOn:false,flash:0,feedback:'Scan the entry door. It may not read the same as the door inside.'};
};
export const nearEngine=s=>Math.hypot(s.model.engine[0]-s.x,s.model.engine[1]-s.z)<1.74;
export const forward=yaw=>[Math.sin(yaw),-Math.cos(yaw)];
export function viewedDoor(s){
 const [dx,dz]=forward(s.yaw),hit=castRoom(s.model,s.x,s.z,dx,dz,3.65);
 return hit?.cell.kind==='door'?hit:null;
}
export function scan(s){
 const door=viewedDoor(s)?.cell;
 if(!door){s.feedback='Center the doorway in your view, then scan.';return false;}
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
export function roomsStep(s,input={},dt=1/60){
 s.t+=dt;s.flash=Math.max(0,s.flash-dt);s.waterOn=false;
 if(s.status!=='active')return;
 if(s.crew>0){
  s.crew-=dt;
  if(s.crew<=0){s.model.doors[1].cleared=true;s.feedback='Crew all-clear for this game scenario. Check the door again.';}
 }
 const dx0=input.side||0,dz0=input.go||0,boost=input.sprint?1.17:1;
 const k=Math.max(1,Math.hypot(dx0,dz0)),ease=1-Math.exp(-dt*(dx0||dz0?7:18));
 s.speed+=(dz0/k*2.65*boost-s.speed)*ease;s.strafe+=(dx0/k*1.96*boost-s.strafe)*ease;
 s.yaw+=(input.turn||0)*dt*1.8;
 const [dx,dz]=forward(s.yaw),ux=Math.cos(s.yaw),uz=Math.sin(s.yaw);
 const x=s.x+(dx*s.speed+ux*s.strafe)*dt,z=s.z+(dz*s.speed+uz*s.strafe)*dt;
 const oldX=s.x,oldZ=s.z;
 if(safe(s,x,s.z))s.x=x;
 if(safe(s,s.x,z))s.z=z;
 s.gait+=Math.hypot(s.x-oldX,s.z-oldZ)*7.1;
 const end=s.hose.at(-1);
 if(Math.hypot(s.x-end[0],s.z-end[1])>.27){
  if(s.hose.length===160)s.hose.splice(2,1);
  s.hose.push([s.x,s.z]);
 }
 if(nearEngine(s))s.water=Math.min(100,s.water+16*dt);
 if(input.spray&&s.tool==='nozzle'&&s.water>.08){
  s.waterOn=true;s.water=Math.max(0,s.water-dt*5.25);
  const [fx,fz]=s.model.fire, vx=fx-s.x,vz=fz-s.z,d=Math.hypot(vx,vz),projection=vx*dx+vz*dz;
  if(d<9&&projection>0&&Math.abs(vx*dz-vz*dx)<.53&&!castRoom(s.model,s.x,s.z,vx,vz,Math.max(0,d-.26))){
   s.heat=Math.max(0,s.heat-dt*30);
   s.feedback='Water reaching the room fire.';
   if(s.heat<=0){s.feedback='Room clear. Both doorways are open and the visible fire is out.';s.status='clear';}
  }else s.feedback='Water is not reaching the fire.';
 }
}
