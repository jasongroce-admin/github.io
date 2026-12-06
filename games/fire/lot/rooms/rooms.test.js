import assert from 'node:assert/strict';
import {test} from 'node:test';
import {BUILDINGS,makeRoomGame,castRoom,scan,report,openDoor,roomsStep,forward} from './model.js';
const go=(s,input,n)=>{for(let i=0;i<n;i++)roomsStep(s,input);};
function entry(s){go(s,{go:1},56);assert.ok(scan(s));assert.ok(openDoor(s));go(s,{go:1},123);}
for(const layout of BUILDINGS){
 test(layout+': clear, blocked passage, flagged room and crew-assisted alternate path',()=>{
  const s=makeRoomGame(layout);entry(s);
  const [x,z]=forward(s.yaw),a=castRoom(s.model,s.x,s.z,x,z);
  assert.equal(a.cell.id,'interior');
  s.tool='nozzle';go(s,{spray:true},12);assert.equal(s.heat,73);
  assert.ok(scan(s));assert.ok(report(s));assert.equal(s.model.doors[1].open,false);
  go(s,{},110);assert.ok(s.model.doors[1].cleared);assert.ok(openDoor(s));
  go(s,{go:1},55);go(s,{spray:true},155);
  assert.equal(s.status,'clear');
 });
 test(layout+': opening the unresolved flagged door ends the simulated exercise',()=>{
  const s=makeRoomGame(layout);entry(s);assert.ok(scan(s));assert.equal(openDoor(s),false);
  assert.equal(s.status,'halted');assert.equal(s.alarm,1);assert.equal(s.model.doors[1].open,false);
 });
}

test('mouse-selected thermal target may differ from the center of the room view',()=>{
 const s=makeRoomGame();entry(s);s.z=7.3;s.yaw=.52;
 assert.equal(scan(s,undefined,{lateral:0,vertical:0}),false);
 assert.equal(scan(s,undefined,{lateral:Math.tan(-s.yaw),vertical:3}),false);
 assert.equal(scan(s,undefined,{lateral:Math.tan(-s.yaw),vertical:0}),true);
 assert.equal(s.thermal.door,'interior');
});

test('room fire responds to an off-center nozzle ray but not center or ceiling spray',()=>{
 const s=makeRoomGame();entry(s);scan(s);report(s);go(s,{},110);openDoor(s);go(s,{go:1},55);
 s.tool='nozzle';s.z=4.98;s.yaw=.60;
 go(s,{spray:true,lateral:0,vertical:0},10);
 go(s,{spray:true,lateral:Math.tan(-s.yaw),vertical:3},10);
 assert.equal(s.heat,73);
 go(s,{spray:true,lateral:Math.tan(-s.yaw),vertical:0},155);
 assert.equal(s.status,'clear');
});
