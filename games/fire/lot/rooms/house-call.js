import {buildCavityWall} from '../wall-cavity.js';

// Authored game presets, not operational predictions.
export const HOUSE_LEVELS={
 easy:{id:'easy',name:'Easy',brief:'A couch is burning in the front living room. Put it out and check that the area stays cool.',spread:0,activationHeat:15,growth:.62},
 medium:{id:'medium',name:'Medium',brief:'Fire in the living room, with possible heat in the wall between rooms. Clear the visible fire, then sweep the partition with Thermal.',spread:.30,activationHeat:15,growth:.78},
 hard:{id:'hard',name:'Hard',brief:'Smoke in both rooms. Check the front room, partition and rear wall while keeping an exit clear.',spread:.65,activationHeat:15,growth:1.03,wear:.35,fallDelay:3.1,warningHealth:.47}
};
export function houseWalls(d){
 const hard=d.id==='hard',medium=d.id==='medium';
 // Each wall keeps its own two faces and persists damage independently.
 return [
  buildCavityWall({id:'north',start:4,end:11,row:2,dispatch:'empty',slots:[.24,.46,.69,.88],
   seeds:[null,null,hard?{heat:24}:null,null]}),
  buildCavityWall({id:'partition',start:4,end:12,row:6,dispatch:'empty',hasWindow:false,slots:[.18,.31,.63,.81],
   seeds:[null,medium?{heat:27}:hard?{heat:32}:null,null,null]}),
  buildCavityWall({id:'front',start:3.8,end:10.5,row:10,dispatch:'empty',hasWindow:false,slots:[.12,.22,.39,.72,.94],
   seeds:[null,null,null,hard?{heat:23}:null,null]})
 ];
}
export function houseRemaining(model){
 const visible=model.contents.filter(o=>o.active&&!o.cooled).length;
 const concealed=model.cavityWalls.reduce((n,w)=>n+w.sections.filter(o=>o.active&&!o.cooled).length,0);
 return {visible,concealed,total:visible+concealed};
}
