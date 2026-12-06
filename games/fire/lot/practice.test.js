import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createLot,createWalkablePractice,stepLot,point as P,trace} from './world.js';
import {equipPractice,PANEL,nearPanel} from './practice.js';
const frame=(s,n,input)=>{for(let i=0;i<n;i++)stepLot(s,{view:'first',...input});};
const aim={surface:'front',p:P(PANEL.x,PANEL.y,PANEL.z)};
test('the walkable prop gates the aimed pike by survey, distance and timed impact',()=>{
 const s=createWalkablePractice(),d=s.practice;
 frame(s,1,{aim,useTool:true});assert.equal(d.step,'pike');
 equipPractice(d,'pike',s.t);
 frame(s,1,{aim,useTool:true});assert.match(d.feedback,/Walk closer/);
 frame(s,96,{move:P(0,0,1)});assert.ok(nearPanel(s.p));
 frame(s,1,{aim:{surface:'ground',p:P(PANEL.x,0,-1)},useTool:true});assert.equal(d.swing,0);
 frame(s,1,{aim,useTool:true});assert.ok(d.swing>0);assert.equal(d.step,'pike');
 frame(s,25,{aim});assert.equal(d.step,'open');assert.ok(d.open>0);
 assert.equal(trace(P(PANEL.x,1,-1.4),P(PANEL.x,1,1)).surface,'front');
});
test('water cannot cool the covered pocket; the exposed pocket can clear and Level 1 is separate',()=>{
 assert.equal(createLot().practice,undefined);
 const s=createWalkablePractice(),d=s.practice;
 equipPractice(d,'nozzle',s.t);frame(s,105,{aim,spray:true});assert.ok(s.zones[0].heat>55);
 equipPractice(d,'thermal',s.t);frame(s,1,{aim,useTool:true});equipPractice(d,'pike',s.t);
 frame(s,95,{move:P(0,0,1)});frame(s,1,{aim,useTool:true});frame(s,61,{aim});
 equipPractice(d,'nozzle',s.t);frame(s,135,{aim,spray:true});frame(s,162,{aim});
 assert.equal(s.status,'clear');assert.equal(s.practice.step,'cool');assert.ok(s.water>0);
});
