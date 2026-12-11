import test from 'node:test';
import assert from 'node:assert/strict';
import {wheelSector,wheelPosition,wheelVector,wheelChoice} from './tool-wheel.js';
import {bindHoldTools} from './hold-tools.js';
test('relative movement picks the correct sector and center cancels',()=>{
 assert.equal(wheelChoice({x:0,y:0}),null);
 for(const [i,id] of ['thermal','pike','kit','extinguisher','nozzle'].entries()){
  const {at}=wheelSector(i);
  assert.equal(wheelChoice(wheelVector({x:0,y:0},at[0]-144,at[1]-144,288)),id);
 }
 assert.ok(Math.hypot(...Object.values(wheelVector({x:0,y:0},400,420,157)))<=116.001);
 assert.ok(wheelPosition({width:240,height:230},{x:2,y:5}).x>20);
});
test('Q repeat never closes the wheel; release commits and Escape cancels',()=>{
 const target=new EventTarget(),log=[];
 bindHoldTools(target,{enabled:()=>true,open:()=>log.push('open'),close:()=>log.push('commit'),cancel:()=>log.push('cancel')});
 const emit=(type,code,repeat=false)=>{
  const e=new Event(type,{cancelable:true});
  Object.assign(e,{code,repeat});
  target.dispatchEvent(e);
 };
 emit('keydown','KeyQ');emit('keydown','KeyQ',true);emit('keyup','KeyQ');
 emit('keydown','KeyQ');emit('keydown','Escape');emit('keyup','KeyQ');
 emit('keydown','KeyQ');target.dispatchEvent(new Event('blur'));emit('keyup','KeyQ');
 assert.deepEqual(log,['open','commit','open','cancel','open','cancel']);
});

test('Tab holds the wheel only during focused gameplay; Shift+Tab keeps browser navigation',()=>{
 const target=new EventTarget(),log=[];
 let focused=false;
 bindHoldTools(target,{enabled:()=>true,allowTab:()=>focused,open:key=>log.push(key),close:()=>log.push('commit'),cancel:()=>log.push('cancel')});
 function send(type,opts={}){
  const e=new Event(type,{cancelable:true});
  Object.assign(e,{code:'Tab',...opts});target.dispatchEvent(e);
  return e.defaultPrevented;
 }
 assert.equal(send('keydown'),false);
 focused=true;
 assert.equal(send('keydown',{shiftKey:true}),false);
 assert.equal(send('keydown'),true);
 assert.equal(send('keydown',{repeat:true}),true);
 assert.equal(send('keyup'),true);
 assert.deepEqual(log,['Tab','commit']);
});
