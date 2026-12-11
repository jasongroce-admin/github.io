// Fictional fire-game presets. Footprints, failure and heat transfer are
// authored for gameplay rather than real response or structural prediction.
export function buildContents(doorX,divider,exitX,north,layout='normal',house=null){
 const primary={id:'shelf',kind:'bookshelf',name:'Bookshelf',x:doorX+1,z:divider-1,fall:{x:doorX,z:divider-1},heat:66,lit:true,active:true};
 const base=[primary,{id:'sofa',kind:'sofa',name:'Sofa',x:doorX-2,z:divider-2},
  {id:'bags',kind:'trash',name:'Trash bags',x:doorX+2,z:divider-2}];
 if(house){
  Object.assign(primary,{heat:house.id==='hard'?62:0,lit:house.id==='hard',active:house.id==='hard'});
  Object.assign(base[1],{x:5,z:8,heat:house.id==='hard'?49:56,lit:true,active:true});
  Object.assign(base[2],{x:10,z:5});
  base.push({id:'table',kind:'table',name:'Coffee table',x:4,z:7},
   {id:'cabinet',kind:'cabinet',name:'Utility cabinet',x:11,z:4},
   {id:'bed',kind:'bed',name:'Bed',x:5,z:4});
 }
 if(!house&&layout==='clutter')base.push(
  {id:'rear-shelf',kind:'bookshelf',name:'Shelf at rear exit',x:exitX-1,z:north+1,fall:{x:exitX,z:north+1},heat:57,lit:true,active:true},
  {id:'clutter',kind:'boxes',name:'Packed boxes',x:doorX-1,z:divider-1},
  {id:'stack',kind:'boxes',name:'Stacked boxes',x:exitX,z:north+2}
 );
 return base.map(o=>({heat:0,lit:false,active:false,wet:0,health:1,char:0,stable:0,cooled:false,fallTime:0,kind:'trash',...o,char:o.lit ? .30 : 0}));
}
export function furnitureAt(contents,x,z){
 return contents?.find(o=>o.x===x&&o.z===z||o.fallen&&o.fall?.x===x&&o.fall.z===z);
}
export function furnitureHeight(o,cell){
 if(o.fallen)return .52;
 return {bookshelf:1.92,sofa:.88,trash:.55,boxes:1.08,table:.57,cabinet:1.61,bed:.65}[o.kind]||.65;
}
export function sprayFurniture(o,dt){
 o.wet=Math.min(1,o.wet+dt*.96);o.heat=Math.max(0,o.heat-dt*48);
 if(o.heat<13)o.lit=false;
}
export function stepContents(contents,dt,{spread=1,growth=1,activationHeat=0,wear=1,fallDelay=.74,warningHealth=.38}={}){
 if(!contents)return;
 const source=contents.filter(x=>x.lit);
 for(const o of contents){
  o.wet=Math.max(0,o.wet-dt*.13);
  if(!o.cooled){
   const radiation=source.reduce((sum,p)=>p===o?sum:sum+Math.max(0,1-Math.hypot(p.x-o.x,p.z-o.z)/3.2)*p.heat*.026*spread,0);
   if(!o.active&&activationHeat>0){
    o.heat=Math.max(0,o.heat+dt*(radiation-.28-o.wet*12));
    if(o.heat>=activationHeat)o.active=true;
   }else if(radiation>.25)o.active=true;
   if(o.active){
    o.heat=Math.min(104,Math.max(0,o.heat+dt*((o.lit?2.1:.82)*growth+radiation-o.wet*19)));
    if(o.heat>=54)o.lit=true;
    if(o.heat<13)o.lit=false;
    o.stable=o.heat<8&&!o.lit?o.stable+dt:0;
    if(o.stable>1.1){o.cooled=true;o.heat=0;}
   }
  }
  if(o.lit){
   o.health=Math.max(.09,o.health-dt*(.025+o.heat*.00022)*wear);
   o.char=Math.min(1,o.char+dt*.046);
  }
  if(o.fall&&!o.fallen){
   if(o.health<warningHealth&&o.lit)o.fallTime+=dt;else o.fallTime=0;
   if(o.fallTime>fallDelay)o.fallen=true;
  }
 }
}
