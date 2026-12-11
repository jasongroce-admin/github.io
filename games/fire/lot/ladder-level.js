// Fictional Level 2 scenario and player-facing progression.
export const LADDER_RUNS={
 easy:{count:1,brief:'One warm pocket on the roof. Learn the ladder, scan the shingles, open the assigned pocket, and come back down.'},
 medium:{count:2,brief:'Two roof pockets. Plan a route that leaves the ladder within reach, open both, and return to Command.'},
 hard:{count:3,brief:'Three roof pockets, including the far end of the roof. Work around openings and get back down to report.'}
};
export const ladderDifficulty=value=>Object.hasOwn(LADDER_RUNS,value)?value:'easy';
export function ladderObjective(s){
 const d=s.structure,a=s.safety;
 if(a.injury||a.fall||a.edge)return d.feedback;
 if(a.command==='unassigned')return 'Walk to the ladder. Command checks you in automatically.';
 if(a.command==='waiting')return 'Wait for the roof assignment.';
 if(a.command==='fallback')return 'Roof access withdrawn. Confirm the alternate assignment.';
 if(a.command==='suppression')return 'Stay on the ground while the crew handles suppression.';
 if(a.command==='complete')return 'Crew reports the roof fire controlled.';
 const remaining=s.zones.filter(z=>!z.exposed).length;
 if(d.access==='ladder'||d.access==='transfer')return d.autoTravel<0?'Descending automatically.':'Climbing automatically.';
 if(d.access==='roof')return remaining?remaining+' roof '+(remaining===1?'pocket':'pockets')+' left to open. Scan, then use the pike.':'All pockets open. Return to the ladder and descend.';
 return remaining?'Walk to the ladder. The climb starts automatically.':'Report clear to Command, or cool the opened pockets from the ground.';
}

// One stable line for HUDs too small for the full objective. Warnings
// still take precedence in the separate transient cue.
export function ladderShortObjective(s){
 const d=s.structure,a=s.safety;
 if(a.injury)return 'EMS responding';
 if(a.fall||a.edge)return 'Roof edge';
 if(a.command==='unassigned')return 'Walk to ladder';
 if(a.command==='waiting')return 'Await assignment';
 if(a.command==='fallback')return 'Alternate crew';
 if(a.command==='suppression')return 'Crew suppressing';
 if(a.command==='complete')return 'Roof clear';
 const remaining=s.zones.filter(z=>!z.exposed).length;
 if(d.access==='ladder'||d.access==='transfer')return remaining?'Climb ladder':'Descend ladder';
 if(d.access==='roof')return remaining?remaining+(remaining===1?' pocket left':' pockets left'):'Return to ladder';
 return remaining?'Mount ladder':'Report to Command';
}
