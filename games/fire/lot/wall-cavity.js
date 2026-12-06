// Fictional game state: one cavity, two independent skins. Dimensions and
// fire behavior are for play, not an estimate of fire or structural safety.
const bound=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
export const WALL_DISPATCH={
 smoke:{name:'Smell of smoke',brief:'A smoke odor was reported. No flames are visible. Sweep the north wall with Thermal.',seeds:[{heat:28}]},
 overhaul:{name:'Recheck after knockdown',brief:'The visible fire was knocked down before you arrived. Look for residual heat in the north wall.',seeds:[null,{heat:24,scorch:.42}]},
 active:{name:'Fire showing',brief:'Fire is showing on the north wall. Cool the exposed pocket, then check for heat left behind the siding.',seeds:[{heat:84,lit:true,opened:'outside',scorch:.58},{heat:29}]}
};
const skins=()=>({opening:0,scorch:0,health:1,knocked:false});
export function buildCavityWall({start,end,row,dispatch='smoke',slots=[.46,.72]}){
 const incident=WALL_DISPATCH[dispatch]||WALL_DISPATCH.smoke,length=end-start;
 return {start,end,row,sections:slots.map((u,i)=>{
  const seed=incident.seeds[i],scorch=seed?.scorch??0;
  const section={id:'north-'+(i+1),label:'North wall cavity '+(i+1),x:start+u*length,y:1.54,halfW:Math.min(.44,length*.05),halfH:.39,
   active:Boolean(seed),heat:seed?.heat??0,ignite:65+i*3,lit:Boolean(seed?.lit),wet:0,health:1-scorch*.65,stable:0,cooled:false,
   skin:{inside:{...skins(),scorch:scorch*.65,health:1-scorch*.39},outside:{...skins(),scorch,health:1-scorch*.46}}};
  if(seed?.opened){section.skin[seed.opened].knocked=true;section.skin[seed.opened].opening=1;}
  return section;
 })};
}
export const wallFace=(wall,z)=>z<wall.row+.5?'outside':'inside';
export const wallSectionAt=(wall,x,y)=>wall.sections.find(c=>Math.abs(x-c.x)<=c.halfW&&Math.abs(y-c.y)<=c.halfH);
export const wallFireShows=(c,face)=>c.lit&&(c.skin[face].opening>.28||c.skin[face].scorch>.64);
export const touchableCavity=(c,face)=>c.skin[face].opening>.67;
export function openCavity(c,face){
 if(!c||!c.skin[face]||c.skin[face].knocked)return false;
 c.skin[face].knocked=true;
 c.skin[face].health=Math.min(c.skin[face].health,.38);
 return true;
}
export function wetCavity(c,face,dt){
 if(!c||!touchableCavity(c,face))return false;
 c.heat=Math.max(0,c.heat-48*dt);c.wet=bound(c.wet+dt*.95);
 if(c.heat<16)c.lit=false;
 return true;
}
export function advanceWall(wall,dt){
 const sections=wall.sections;
 const heat=sections.map(c=>c.lit?c.heat:0);
 for(const [i,c] of sections.entries()){
  for(const face of Object.values(c.skin))if(face.knocked)face.opening=bound(face.opening+dt*3);
  if(!c.active||c.cooled)continue;
  const nearby=heat.reduce((n,h,j)=>i===j?n:n+Math.max(0,h-40)*Math.max(0,1-Math.abs(sections[j].x-c.x)/4)*.011,0);
  c.wet=Math.max(0,c.wet-dt*(c.lit?.18:.12));
  c.heat=bound(c.heat+dt*((c.lit?2.6:1.42)+nearby-c.wet*19),0,106);
  if(!c.lit&&c.heat>=c.ignite){
   c.lit=true;c.health=Math.min(c.health,.91);
   for(const surface of Object.values(c.skin))surface.scorch=Math.max(.17,surface.scorch);
  }
  if(c.lit&&c.heat<16)c.lit=false;
  if(c.lit){
   const fire=Math.max(.42,c.heat/98);
   c.health=Math.max(.14,c.health-fire*dt*.020);
   for(const surface of Object.values(c.skin)){
    surface.scorch=bound(surface.scorch+dt*fire*(surface.opening>.1?.072:.032));
    surface.health=Math.max(.12,surface.health-dt*fire*.019);
    // Facing boards can burn through. The remaining studs still block passage.
    if(surface.health<.30)surface.knocked=true;
   }
  }
  c.stable=c.heat<9&&!c.lit?c.stable+dt:0;
  if(c.stable>=1.15){c.cooled=true;c.heat=0;}
 }
}
