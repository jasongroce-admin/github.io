import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDrill,reading,setTool,useTool,stepBack,observeFailure,stepDrill} from './drill.js';
const frames=(s,n)=>{for(let i=0;i<n;i++)stepDrill(s,1/60);};
test('concealed practice pocket is gated by thermal survey, panel opening and real spray time',()=>{
 const s=createDrill();
 setTool(s,'nozzle');assert.equal(useTool(s),false);assert.equal(s.heat,1);
 setTool(s,'pike');assert.equal(useTool(s),false);
 setTool(s,'thermal');s.aim='reference';assert.equal(reading(s),'COOLER SURFACE');useTool(s);assert.equal(s.scan,false);
 s.aim='panel';assert.equal(reading(s),'WARMER PATCH');useTool(s);assert.equal(s.scan,true);
 setTool(s,'pike');assert.equal(useTool(s),true);frames(s,35);
 setTool(s,'nozzle');useTool(s);frames(s,28);assert.ok(s.heat<1&&s.heat>.65);
 frames(s,55);useTool(s);frames(s,78);assert.ok(s.heat<.06);
});
test('a damaged wall cannot collapse as an exercise until the player is at the observation marker',()=>{
 const s=createDrill();assert.equal(observeFailure(s),false);s.heat=0;
 assert.equal(observeFailure(s),false);s.stream=0.1;frames(s,3);assert.match(s.feedback,/Move to the observation marker first/);stepBack(s);assert.equal(observeFailure(s),true);
 assert.equal(s.wall,'falling');frames(s,38);assert.ok(s.failure>0&&s.failure<1);
 frames(s,55);assert.equal(s.wall,'down');assert.equal(s.clear,true);
 assert.equal(useTool(s),false);
});
