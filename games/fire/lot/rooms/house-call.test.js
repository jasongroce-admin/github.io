import {test} from 'node:test';
import assert from 'node:assert/strict';
import {houseRemaining} from './house-call.js';
import {makeRoomGame,blocked,viewedFacing,scan,pikeWall,roomsStep,viewedFurniture} from './model.js';

const dt=1/60;
const step=(s,time,input={})=>{for(let i=0;i<Math.ceil(time/dt);i++)roomsStep(s,input,dt);};
const make=level=>makeRoomGame('cottage','house','approach','normal',level);
const set=(s,x,z,yaw)=>Object.assign(s,{x,z,yaw,speed:0,strafe:0,vx:0,vz:0});
function water(s,lateral=0,vertical=0,seconds=1.85){
 s.tool='nozzle';step(s,seconds,{spray:true,lateral,vertical});step(s,1.23);
}
function wall(s,id,fromNorth=false){
 const shell=s.model.cavityWalls.find(x=>x.id===id);
 const c=shell.sections.find(x=>x.active);
 const z=fromNorth?shell.row-1.09:shell.row+2.09;
 set(s,c.x,z,fromNorth?Math.PI:0);
 assert.ok(!blocked(s.model,s.x,s.z),id+' must have a playable standing point');
 const facing=viewedFacing(s);
 assert.equal(facing?.section,c,id+' must be visible from standing point');
 s.tool='thermal';assert.equal(scan(s,facing),true);
 s.tool='pike';assert.ok(pikeWall(s,facing),s.feedback);
 step(s,.71);
 assert.ok(shell.cuts[facing.face][0].opening>.67);
 water(s);
 assert.ok(c.cooled);
 assert.ok(shell.cuts[facing.face].some(o=>o.section===c));
 return {shell,c,facing};
}
function item(s,id,x,z,yaw){
 set(s,x,z,yaw);
 const prop=viewedFurniture(s,0,-.27);
 assert.equal(prop?.cell.item.id,id);
 water(s,0,-.27);
 assert.ok(prop.cell.item.cooled);
 assert.ok(prop.cell.item.char>0);
}

test('one full cottage and furnishings across three meaningfully different incident presets',()=>{
 const runs=['easy','medium','hard'].map(make);
 assert.deepEqual(runs.map(s=>houseRemaining(s.model).total),[1,2,5]);
 assert.deepEqual(runs[0].model.outline,runs[2].model.outline);
 assert.deepEqual(runs[0].model.contents.map(o=>[o.kind,o.x,o.z]),runs[2].model.contents.map(o=>[o.kind,o.x,o.z]));
 assert.ok(runs.every(s=>s.model.doors.filter(d=>d.id!=='interior').every(d=>d.open)));
 for(const s of runs){
  const {doors}=s.model;
  assert.ok(!blocked(s.model,doors[0].x+.5,doors[0].z+.5));
  assert.ok(!blocked(s.model,doors[1].x+.5,doors[1].z+.5));
  assert.ok(!blocked(s.model,doors[2].x+.5,doors[2].z+.5));
 }
});

test('Easy: enter through the front and cool the visible living-room fire',()=>{
 const s=make('easy');step(s,2.83,{go:1});
 assert.ok(s.z<10);
 item(s,'sofa',6.42,8.49,-Math.PI/2);step(s,2);
 assert.ok(s.complete);assert.equal(houseRemaining(s.model).total,0);
});

test('Medium: putting out the visible fire is not completion; scan, open and cool a partition',()=>{
 const s=make('medium');item(s,'sofa',6.42,8.49,-Math.PI/2);
 assert.equal(s.complete,false);
 const {c,facing}=wall(s,'partition');
 const opposite=facing.face==='inside'?'outside':'inside';
 assert.equal(c.skin[opposite].opening,0);
 assert.ok(s.complete);assert.equal(houseRemaining(s.model).total,0);
});

test('Hard: cool both visible starting targets and three independent hidden spots',()=>{
 const s=make('hard');
 item(s,'shelf',7.52,5.53,Math.PI/2);
 set(s,6.42,8.49,-Math.PI/2);water(s,0,-.27);
 assert.ok(s.model.contents.find(o=>o.id==='sofa').cooled);
 wall(s,'partition');wall(s,'front');wall(s,'north',true);
 // Any brief radiant heating has also subsided and no new threats appear.
 step(s,4);
 assert.ok(s.complete);assert.equal(houseRemaining(s.model).total,0);
});

test('misses create empty holes and untreated heat becomes fire, not instant clearance',()=>{
 const s=make('medium');set(s,8.25,8.09,0);
 const t=viewedFacing(s);
 assert.ok(t?.cavity?.id==='partition'&&!t.section);
 assert.ok(pikeWall(s,t));step(s,1);assert.equal(t.cavity.cuts[t.face][0].section,null);
 step(s,44);
 assert.ok(t.cavity.sections.find(c=>c.active).lit);
 assert.equal(s.complete,false);
});

test('the side utility room is navigable from the front, with a continuous route to the rear exit',()=>{
 const s=make('hard'),visited=new Set(),todo=[[7,10]];
 for(let i=0;i<todo.length;i++){
  const [x,z]=todo[i],k=x+':'+z;
  if(visited.has(k)||x<4||x>11||z<2||z>10||blocked(s.model,x+.5,z+.5))continue;
  visited.add(k);
  todo.push([x+1,z],[x-1,z],[x,z+1],[x,z-1]);
 }
 for(const k of ['7:10','7:7','7:6','7:4','9:4','10:4','10:3','11:3','11:2'])assert.ok(visited.has(k),k);
 step(s,.2);assert.equal(houseRemaining(s.model).total,5,'nearby cold furniture is not a phantom objective');
});

test('Hard leaves time to traverse the house, then warns before the shelf blocks a route',()=>{
 const s=make('hard');step(s,23);
 const shelf=s.model.contents.find(o=>o.id==='shelf');
 assert.equal(shelf.fallen,undefined);
 let warning=0;
 for(let i=0;i<60*52&&!shelf.fallen;i++){
  roomsStep(s);
  if(shelf.fallTime>0&&!shelf.fallen)warning+=dt;
 }
 assert.ok(warning>=3);
 assert.equal(shelf.fallen,true);
 assert.equal(s.status,'active','the rear route remains open');
});

test('on Hard a continuous walk reaches the rear yard without crossing any solid tile',()=>{
 const s=make('hard'),waypoints=[[7.49,13.8],[7.49,9.2],[7.49,7.6],[7.49,4.5],[10.5,4.5],[10.5,3.51],[11.5,3.51],[11.5,1.58]];
 for(const [x,z] of waypoints){
  for(let n=0;n<450&&Math.hypot(x-s.x,z-s.z)>.093;n++){
   const d=Math.hypot(x-s.x,z-s.z);
   s.yaw=Math.atan2(x-s.x,s.z-z);
   roomsStep(s,{go:Math.min(1,d*1.8)},dt);
  }
  assert.ok(Math.hypot(x-s.x,z-s.z)<.10,`blocked at ${x},${z}`);
  step(s,.22);
 }
 assert.ok(s.z<1.82);
 assert.ok(s.t<23);
 assert.equal(s.status,'active');
});
