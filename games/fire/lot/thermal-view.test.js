import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createStructureCall,createWalkablePractice,stepLot} from './world.js';
import {activeThermal,thermalVisibleHeat} from './thermal-view.js';
test('outside walls and HUD do not expose sealed heat until the selected tool scans',()=>{
 const s=createStructureCall('easy','cottage',true),z=s.zones[0];
 assert.equal(activeThermal(s),null);assert.equal(thermalVisibleHeat(s),0);
 stepLot(s,{aim:{p:z.p,surface:z.surface}});assert.equal(activeThermal(s),null);
 stepLot(s,{aim:{p:z.p,surface:z.surface},useTool:true});assert.equal(activeThermal(s).id,'wall');assert.ok(thermalVisibleHeat(s)>30);
 s.structure.tool='nozzle';assert.equal(activeThermal(s),null);assert.equal(thermalVisibleHeat(s),0);
 s.structure.tool='thermal';s.t+=3;assert.equal(activeThermal(s),null);
});
test('a ground scan does not reveal the siding target in the walkable drill',()=>{
 const s=createWalkablePractice();
 stepLot(s,{aim:{p:{x:0,y:0,z:0},surface:'ground'},useTool:true});
 assert.equal(activeThermal(s).kind,'clear');assert.equal(s.practice.step,'scan');
});
