import assert from 'node:assert/strict';
import {test} from 'node:test';
import {ladderCamera} from './fire-view.js';
test('ladder locks first person and restores the previous view at both ends',()=>{
 for(const v of ['first','third']){
  let c=ladderCamera(v,null,'ground','transfer');assert.deepEqual(c,{view:'first',saved:v});
  c=ladderCamera(c.view,c.saved,'transfer','ladder');assert.deepEqual(c,{view:'first',saved:v});
  c=ladderCamera(c.view,c.saved,'ladder','transfer');assert.deepEqual(c,{view:'first',saved:v});
  assert.deepEqual(ladderCamera(c.view,c.saved,'transfer','roof'),{view:v,saved:null});
  assert.deepEqual(ladderCamera(c.view,c.saved,'ladder','ground'),{view:v,saved:null});
 }
});
