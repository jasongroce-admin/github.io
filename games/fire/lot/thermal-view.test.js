import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createStructureCall,createWalkablePractice,stepLot} from './world.js';
import {activeThermal,thermalVisibleHeat} from './thermal-view.js';
import {sampleThermalSweep} from './structure.js';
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

test('live sweep goes cool to warm and back without recording or uncovering a spot',()=>{
 const s=createStructureCall('hard','cottage',true),z=s.zones[0];
 const at=(p,surface=z.surface)=>sampleThermalSweep(s,{p,surface});
 assert.equal(at({...z.p,x:z.p.x+1}).strength,0);
 const center=at(z.p);
 assert.ok(center.strength>.8);
 const nearEdge=at({...z.p,x:z.p.x+z.halfA*.9});
 assert.ok(nearEdge.strength>0&&nearEdge.strength<center.strength);
 assert.equal(at({...z.p,x:z.p.x-1}).strength,0);
 assert.equal(z.scanned,false);
 assert.equal(thermalVisibleHeat(s),0);
 assert.equal(at(z.p,'engine'),null);
 s.structure.tool='pike';assert.equal(at(z.p),null);
});
test('left-wall preview requires a visible side and stows during ladder travel',()=>{
 const s=createStructureCall('hard'),z=s.zones.find(z=>z.surface==='left');
 const hit={p:z.p,surface:z.surface};
 assert.equal(sampleThermalSweep(s,hit),null);
 s.p={x:z.p.x-1.4,y:0,z:z.p.z};
 assert.ok(sampleThermalSweep(s,hit).strength>.8);
 s.structure.access='ladder';assert.equal(sampleThermalSweep(s,hit),null);
});
