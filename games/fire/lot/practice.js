import {thermalCapture} from './thermal-view.js';
// A walk-up prop in the fictional yard; all distances, states, and tool
// effects are game rules. This is not operational firefighting instruction.
export const PANEL={x:-3.65,y:1.40,z:-.10,halfW:.71,halfH:.61};
export const WORK_Z=PANEL.z-1.33;
export const PRACTICE_START={x:PANEL.x,y:0,z:-4.38};
export const practiceState=()=>({tool:'thermal',step:'scan',open:0,swing:0,queued:false,tip:null,feedback:'Aim the thermal camera at the siding panel.',feedbackAt:0});
export const nearPanel=p=>p.z<PANEL.z&&Math.hypot(p.x-PANEL.x,p.z-PANEL.z)<1.82;
export function panelHit(hit){
 return hit?.surface==='front'&&Math.abs(hit.p.x-PANEL.x)<=PANEL.halfW&&Math.abs(hit.p.y-PANEL.y)<=PANEL.halfH;
}
function message(d,t,value){d.feedback=value;d.feedbackAt=t;}
export function equipPractice(d,tool,t){
 if(!['thermal','pike','nozzle'].includes(tool))return;
 d.tool=tool;
 const hint={thermal:'Aim at the siding panel and use the thermal camera.',pike:'Walk close to the panel, aim at it, then swing the pike.',nozzle:'Aim into the exposed pocket and hold Spray.'};
 message(d,t,hint[tool]);
}
export function practiceAction(d,body,hit,t){
 if(d.tool==='nozzle'||d.swing>0)return false;
 if(d.tool==='thermal')thermalCapture(d,t,hit,panelHit(hit)?{id:'pocket',heat:63}:null);
 if(!panelHit(hit)){message(d,t,'Aim at the siding panel.');return false;}
 if(d.tool==='thermal'){
  if(d.step==='scan'){d.step='pike';message(d,t,'Warm patch found. Equip the pike and walk up to the panel.');}
  else message(d,t,'This is the marked practice pocket.');
  return true;
 }
 if(d.step==='scan'){message(d,t,'Scan the panel with the thermal camera first.');return false;}
 if(d.step!=='pike'){message(d,t,'Panel is open. Switch to the nozzle.');return false;}
 if(!nearPanel(body)){message(d,t,'Too far for the pike. Walk closer to the panel.');return false;}
 d.swing=.52;d.queued=true;d.tip={...hit.p};message(d,t,'Pike swinging…');return true;
}
export function animatePractice(d,body,dt,t){
 if(d.swing>0){
  d.swing=Math.max(0,d.swing-dt);
  if(d.queued&&d.swing<=.23){
   d.queued=false;
   if(nearPanel(body)){d.step='open';message(d,t,'Panel open. Equip the nozzle and spray into the pocket.');}
   else message(d,t,'You stepped out of reach. Move closer and try again.');
  }
 }
 if(d.step==='open'||d.step==='cool')d.open=Math.min(1,d.open+dt*2.75);
}
