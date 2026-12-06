const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const ease=(a,b,dt,k)=>a+(b-a)*(1-Math.exp(-dt*k));
export const bodyMotion=()=>({lean:0,roll:0,twist:0,drop:0,jog:0,load:0,step:0});
export function stepBody(m,s,prevSpeed,dt,{requested,braced,backing,grounded}){
 const speed=grounded?(s.gaitSpeed??s.walkingSpeed):0;
 const accelerating=clamp((s.walkingSpeed-prevSpeed)/Math.max(dt,.008)*.013,-.08,.08);
 const pace=clamp(speed/2.6,0,1),run=grounded&&!braced&&s.jogging;
 const phase=s.feet.phase||0,sign=s.feet.swing===0?-1:1,weight=(Math.cos(phase*Math.PI)*.72)*sign;
 const braking=(!requested&&speed>.06)?clamp(speed*.038,0,.071):0;
 const targetLean=grounded?(braced?.046:backing?-.031:pace*(run?.116:.069)+accelerating*.55-braking):0;
 const turn=grounded?clamp((s.turnVelocity||0)*.0085,-.055,.055):0;
 m.lean=ease(m.lean,targetLean,dt,12);
 m.roll=ease(m.roll,(run?.033:.022)*weight*pace-turn*.47,dt,13);
 m.twist=ease(m.twist,(run?.074:.051)*weight*pace-turn,dt,11);
 m.drop=ease(m.drop,(run?.049:.016)*pace+(Math.sin(phase*Math.PI)**2)*(run?.022:.012)*pace,dt,17);
 m.jog=ease(m.jog,run?1:0,dt,9);
 m.load=ease(m.load,pace,dt,15);
 m.step=ease(m.step,grounded?weight*pace:0,dt,13);
 return m;
}
