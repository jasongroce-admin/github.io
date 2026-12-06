import {test} from 'node:test';
import assert from 'node:assert/strict';
import {camera,frameTarget,project,pick,MID,CY,HEIGHT} from './view.js';
import {createLot,point as P,TARGETS} from './world.js';
import {condition,missionSummary,incidentSignal} from './mission.js';
import {clothShade} from './fabric.js';
test('objective camera centers a visible real roof in either view without selecting through siding',()=>{
 for(const view of ['first','third']){
  const position=P(9,0,1.45), roof=TARGETS[1],a=frameTarget(position,roof.p,view);
  const c=camera(position,a.yaw,a.pitch,view),q=project(c,roof.p);
  assert.ok(Math.abs(q.x-MID)<5&&q.y>12&&q.y<HEIGHT-40,JSON.stringify(q));
  assert.equal(pick(c,q.x,q.y).surface,'roof-east');
  if(view==='third')assert.ok(project(c,position).y<=HEIGHT*.945);
  const start=P(0,0,-7), back=TARGETS[2], b=frameTarget(start,back.p,view);
  assert.notEqual(pick(camera(start,b.yaw,b.pitch,view),MID,CY).surface,'back');
 }
});
test('incident feedback distinguishes hot spots, actual water contact and a safe handoff',()=>{
 const s=createLot(),z=s.zones[0];
 assert.match(missionSummary(s),/Find the resident/);
 assert.equal(condition(z),'Burning');
 z.lit=false;assert.equal(condition(z),'Cooling');
 z.stable=1.16;assert.equal(condition(z),'Cool');
 s.spraying=true;s.lastWet={label:'Roof',t:s.t};assert.equal(incidentSignal(s,false,true,null).tone,'good');
 s.resident.state='following';assert.match(missionSummary(s),/engine/);
 assert.equal(incidentSignal(s,true,true,null).tone,'action');
 s.resident.state='safe';assert.match(missionSummary(s),/Resident safe/);
});
test('fabric has a repeatable mostly smooth weave with localized fold and seam shading',()=>{
 const values=Array.from({length:120},(_,i)=>clothShade((i%12)/12,Math.floor(i/12)/10));
 assert.ok(values.every(Number.isFinite));
 assert.ok(Math.max(...values)-Math.min(...values)>15);
 assert.equal(clothShade(.21,.55),clothShade(.21,.55));
});
