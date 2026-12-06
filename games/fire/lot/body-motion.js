const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const ease=(a,b,dt,k)=>a+(b-a)*(1-Math.exp(-dt*k));
export const bodyMotion=()=>({lean:0,roll:0,twist:0,drop:0,jog:0,load:0,step:0});
export function stepBody(m,s,prevSpeed,dt,{requested,braced,backing,grounded}){
 const speed=grounded?(s.gaitSpeed??s.walkingSpeed):0;
 const accelerating=clamp((s.walkingSpeed-prevSpeed)/Math.max(dt,.008)*.013,-.08,.08);
 const pace=clamp(speed/2.6,0,1),run=grounded&&!braced&&s.jogging;
 const phase=s.feet.phase||0,sign=s.feet.swing===0?-1:1;
 const groundRig=Boolean(grounded&&s.feet.groundStyle);
 // Torso counter-rotates the planted hip instead of swaying in perfect
 // sine waves. Weight arrives shortly after contact, peaks mid-stance,
 // and transfers just before the next step.
 const transfer=groundRig
  ?Math.sin(Math.PI*clamp((phase+.07)/.94,0,1))**1.3*sign
  :(Math.cos(phase*Math.PI)*.72)*sign;
 const weight=groundRig?transfer*(s.feet.supportBlend||0):transfer;
 const impact=groundRig?(s.feet.landingLoad||0):0;
 const push=groundRig?(s.feet.push||0):0;
 const braking=(!requested&&speed>.06)?clamp(speed*.038,0,.071):0;
 const targetLean=grounded?(braced?.046:backing?-.031:pace*(run?.116:.069)+accelerating*.55+push*.026-braking):0;
 const turn=grounded?clamp((s.turnVelocity||0)*.0085,-.055,.055):0;
 m.lean=ease(m.lean,targetLean,dt,12);
 m.roll=ease(m.roll,(run?.041:.030)*weight*pace-turn*.57,dt,13);
 m.twist=ease(m.twist,(run?.095:.074)*weight*pace-turn-((s.feet.pelvisTurn||0)*.54),dt,11);
 m.drop=ease(m.drop,(run?.049:.016)*pace+(groundRig?impact*(run?.032:.023):(Math.sin(phase*Math.PI)**2)*(run?.022:.012)*pace),dt,17);
 m.jog=ease(m.jog,run?1:0,dt,9);
 m.load=ease(m.load,pace,dt,15);
 m.step=ease(m.step,grounded?weight*pace:0,dt,13);
 return m;
}
