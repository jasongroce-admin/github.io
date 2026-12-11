import test from 'node:test';
import assert from 'node:assert/strict';
import {roofNotes,cottageNotes} from './field-notes.js';
import {createLadderLevel,stepLot,point as P} from './world.js';
import {makeRoomGame,roomsStep} from './rooms/model.js';
import {insideRoom} from './rooms/room-view.js';

test('roof notes distinguish entry, scan, opening, descent and crew fallback',()=>{
 const s=createLadderLevel('medium'),d=s.structure;
 assert.deepEqual(roofNotes(s).steps.map(x=>x.done),[false,false,false,false,false]);
 d.access='roof';d.reachedRoof=true;s.zones[0].readByThermal=true;
 assert.match(roofNotes(s).steps[1].detail,/1\/2/);
 for(const z of s.zones)z.scanned=z.exposed=true;
 assert.equal(roofNotes(s).steps[1].done,false,'opening a pocket does not count as a thermal scan');
 for(const z of s.zones)z.readByThermal=true;
 d.access='ground';
 assert.deepEqual(roofNotes(s).steps.map(x=>x.done),[true,true,true,true,false]);
 const alt=createLadderLevel('easy');alt.safety.command='suppression';
 assert.match(roofNotes(alt).steps[0].title,/withdrawn/);
});

test('whole-cottage entry walks down the center and notes reflect scenario difficulty',()=>{
 for(const difficulty of ['easy','medium','hard']){
  const s=makeRoomGame('cottage','house','approach','normal',difficulty);
  assert.equal(s.x,s.model.entrance[0]+.5);
  assert.equal(cottageNotes(s).steps[0].done,false);
  for(let i=0;i<245;i++)roomsStep(s,{go:1});
  assert.ok(insideRoom(s.model,s.x,s.z));
  const steps=cottageNotes(s,true).steps;
  assert.equal(steps[0].done,true);
  assert.equal(steps.some(x=>x.title==='Check for concealed heat'),difficulty!=='easy');
 }
});

test('an approach key held through automatic ladder travel does not walk the player off the landing',()=>{
 const s=createLadderLevel('easy'),d=s.structure;
 for(let i=0;i<420;i++)stepLot(s,{move:P(-1,0,0),forwardInput:1});
 assert.equal(d.access,'roof');
 assert.equal(d.ladderExitLock,true);
 const landing={...s.p};
 for(let i=0;i<80;i++)stepLot(s,{move:P(-1,0,0),forwardInput:1});
 assert.deepEqual(s.p,landing);
 stepLot(s,{});
 assert.equal(d.ladderExitLock,false);
 assert.deepEqual(s.p,landing);
});
