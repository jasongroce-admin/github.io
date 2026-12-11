import test from 'node:test';
import assert from 'node:assert/strict';
import {addVisibleFireStrip,clipFireToStrips} from './source-art.js';
import {buildContents,sprayFurniture,stepContents} from './contents.js';
import {HOUSE_LEVELS} from './house-call.js';
import {nozzlePose,jetSamples} from './room-water.js';

test('fire masks preserve gaps owned by intervening geometry',()=>{
 const runs=[];for(const x of [0,2,8,10])addVisibleFireStrip(runs,x,2);
 assert.deepEqual(runs,[{left:0,right:4},{left:8,right:12}]);
 const calls=[];const g=Object.fromEntries(['save','beginPath','rect','clip','restore'].map(k=>[k,(...args)=>calls.push([k,...args])]));
 clipFireToStrips(g,runs,200,()=>calls.push(['paint']));
 assert.deepEqual(calls,[['save'],['beginPath'],['rect',0,0,4,200],['rect',8,0,4,200],['clip'],['paint'],['restore']]);
});
test('the Level 1 sofa retains burn damage after suppression',()=>{
 const level=HOUSE_LEVELS.easy,things=buildContents(7,6,5,2,'normal',level);
 const sofa=things.find(o=>o.kind==='sofa'),table=things.find(o=>o.kind==='table');
 assert.ok(sofa.lit&&sofa.char>=.30);assert.equal(table.char,0);
 const old=sofa.char;
 for(let i=0;i<130;i++){sprayFurniture(sofa,1/60);stepContents(things,1/60,level);}
 assert.ok(sofa.cooled&&!sofa.lit&&sofa.char>=old);assert.equal(table.char,0);
});
test('larger jet begins at the exact nozzle and ends at the same aim point',()=>{
 const pose=nozzlePose({x:300,y:220},1100,660),p=jetSamples(pose,{fill:1,time:.2});
 assert.ok(p[0].spread>9&&p.at(-1).spread>29);
 assert.deepEqual({x:p[0].x,y:p[0].y},pose.muzzle);
 assert.ok(Math.hypot(p.at(-1).x-pose.target.x,p.at(-1).y-pose.target.y)<1e-8);
});
