// Readable incident checklist. A cold-looking fire is not called clear
// until the heat has stayed down; the mission also needs a safe handoff.
export const condition=z=>z.lit?'Burning':z.stable>1.15?'Cool':'Cooling';
export function missionSummary(s){
 const allCool=s.zones.every(z=>condition(z)==='Cool');
 const resident=s.resident.state;
 if(resident==='following')return 'Lead the resident to the engine';
 if(resident==='safe')return allCool?'Confirming the scene is safe':'Resident safe. Cool any remaining hot spots.';
 if(allCool)return 'Fires cool. Find and escort the resident.';
 return 'Find the resident and cool the hot spots';
}
export function incidentSignal(s,near,refill,focused){
 if(near)return {message:'Press E or Escort to bring the resident with you',tone:'action'};
 if(s.water<.09)return {message:refill?'Out of water. Refill at the marked engine.':'Out of water. Supply is still setting up.',tone:'warn'};
 if(s.spraying){
  if(s.lastWet&&s.t-s.lastWet.t<.55)return {message:s.lastWet.label+' · Water on target',tone:'good'};
  const hit=s.lastHit;
  if(hit&&s.t-hit.t<.58){
   const message=hit.label==='Blocked by engine'?'Engine blocks the stream. Move for a clear shot.':
    hit.label==='Blocked by siding'?'Siding blocks the stream. Move around the house.':
    hit.label==='Ground'?'Water hit the ground. Aim at the base of the fire.':'Aim at the base of the flames.';
   return {message,tone:'warn'};
  }
 }
 return focused?{message:focused,tone:'action'}:null;
}
