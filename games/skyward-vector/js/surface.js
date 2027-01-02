// The realistic surfaces: one switch for all of them, and the shared shader pieces.
// REAL is 0 for the first look, 1 for the cheap version (Light graphics, older phones), 2 for everything else.
import {quality} from './air.js';
export const surf={on:true};
export const real=()=>surf.on?(quality.key==='light'?1:2):0;
export const defs=(o={})=>({...o,REAL:real()});
// how glossy each sector's rock is: dry sandstone and moon dust none, sea cliffs in the rain and glacier ice a lot
export const GLOSS={forest:.16,delta:.18,desert:.03,glacier:.62,storm:.68,citadel:.14,ember:.30,moon:0};
// how rough the cliffs are cut: wind-smoothed canyon walls less, splintered sea cliffs more
export const RELIEF={forest:.95,delta:.7,desert:.95,glacier:.9,storm:.9,citadel:.9,ember:1,moon:.75};
// what settles on top of buildings: sand, snow, ash, moon dust. [colour, amount]
export const SETTLE={forest:[[.20,.22,.10],.35],delta:[[.34,.24,.13],.40],desert:[[.62,.38,.18],.70],glacier:[[.80,.88,.96],.95],storm:[[.10,.13,.10],.25],citadel:[[.15,.11,.09],.55],ember:[[.07,.058,.055],.65],moon:[[.30,.295,.285],.60]};
// light that small hollows lose first, and a soft highlight whose size follows the roughness
export const LIT=`
float microSh(float ao,float nl){return clamp(nl*inversesqrt(1.-min(ao,.995))*1.15,0.,1.);}
float gloss(vec3 N,vec3 V,vec3 S,float ro){vec3 H=normalize(V+S);float a=ro*ro;a*=a;float nh=max(dot(N,H),0.),d=nh*nh*(a-1.)+1.;float f=.04+.96*pow(1.-max(dot(V,H),0.),5.);return min(a/(3.1416*d*d)*f*.25*3.1416,1.6);}`;
