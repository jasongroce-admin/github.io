// Art only. The player controller supplies the planted legs and joint
// locations. Garment pieces follow those rigs and never change reach.
import {point as P,add,sub,mul,dot,cross,normal} from './world.js';

const U=P(0,1,0),TAU=2*Math.PI,lerp=(a,b,t)=>add(a,mul(sub(b,a),t));
const fit=(t,a,b)=>Math.min(b,Math.max(a,t));
const strength=(t,center,width)=>Math.exp(-(((t-center)/width)**2));
const clamp=(t)=>fit(t,0,1);
const d2=(a,b)=>dot(a,b);
const nz=(a,b)=>Math.hypot(a.x,a.y,a.z)<1e-6?b:normal(a);
export const turnoutInk=Object.freeze({
 shell:[184,148,103],lap:[171,134,87],pocket:[163,127,81],flap:[202,162,108],crease:[158,122,83],
 thread:[211,177,132],hem:[116,86,59],inside:[76,61,49],cuff:[57,51,43],collar:[146,111,73],
 lime:[210,221,96],silver:[229,233,220],tapeEdge:[128,148,62],fastener:[98,88,64],brass:[184,154,95],
 pad:[76,79,66],padEdge:[122,106,79],harness:[46,56,49],label:[93,100,76]
});
const ease=t=>t*t*(3-2*t);
function shape(nodes,t){
 let i=1;
 while(i<nodes.length-1&&t>nodes[i][0])i++;
 const [a,wa,da]=nodes[i-1],[b,wb,db]=nodes[i];
 const f=clamp((t-a)/(b-a)),q=f*.45+ease(f)*.55;
 return [wa+(wb-wa)*q,da+(db-da)*q];
}
const signedPow=(x,p)=>Math.sign(x)*Math.pow(Math.abs(x),p);
function loft(path,frame,profile,rows,colors,opts={}){
 const {count=16,form=1,warp=()=>[0,0],capEnd,capStart}=opts;
 // An articulated frame shares each ring's position and basis. This
 // avoids repeatedly rebuilding world vectors for adjacent polygons.
 const frames=new Map();
 function getFrame(t){
  if(frames.has(t))return frames.get(t);
  const f={...frame(t),center:path(t),size:shape(profile,t)};frames.set(t,f);return f;
 }
 function pos(t,a,extra=0){
  const {right,front,center,size:[width,depth]}=getFrame(t),[vertical,pleat]=warp(t,a),s=signedPow(Math.sin(a),form),c=signedPow(Math.cos(a),form);
  return add(center,add(mul(right,s*(width+extra+pleat)),add(mul(front,c*(depth+extra+pleat)),mul(U,vertical))));
 }
 const outward=(t,a)=>{
  const {right:r,front:z}=getFrame(t);
  const expected=add(mul(r,Math.sin(a)),mul(z,Math.cos(a)));
  const u=sub(pos(t,a+.002),pos(t,a-.002)),v=sub(pos(clamp(t+.002),a),pos(clamp(t-.002),a));
  const n=nz(cross(u,v),expected);
  return d2(n,expected)<0?mul(n,-1):n;
 };
 const faces=[];
 function strip(t0,t1,a0,a1,color,lift=0,tone=1){
  if(t1<=t0||a1<=a0)return;
  const m=(t0+t1)/2;
  const v=[pos(t0,a0,lift),pos(t0,a1,lift),pos(t1,a1,lift),pos(t1,a0,lift)];
  faces.push({v,n:outward(m,(a0+a1)/2),color,tone,edges:[outward(m,a0),outward(m,a1)],detail:lift>0});
 }
 const angles=Array.from({length:count},(_,i)=>TAU*i/count);
 const rings=rows.map(t=>angles.map(a=>pos(t,a)));
 for(let j=0;j<rows.length-1;j++){
  const t=(rows[j]+rows[j+1])/2,{right,front,size:[w,d]}=getFrame(t);
  const n=angles.map(a=>nz(add(mul(right,Math.sin(a)/w),mul(front,Math.cos(a)/d)),front));
  for(let i=0;i<count;i++){
   const k=(i+1)%count,u=angles[i],a=u+Math.PI/count;
   const v=[rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i]];
   const avg=nz(add(n[i],n[k]),front);
   const geom=nz(cross(sub(v[1],v[0]),sub(v[3],v[0])),avg);
   const outward=d2(geom,avg)<0?mul(geom,-1):geom;
   const slope=mul(outward,.33);
   faces.push({v,n:nz(add(avg,slope),avg),color:colors(t,a),tone:1,edges:[nz(add(n[i],slope),n[i]),nz(add(n[k],slope),n[k])]});
  }
 }
 const axis=nz(sub(path(1),path(0)),U);
 if(capStart)faces.push({v:rings[0],n:mul(axis,-1),color:capStart,tone:.94});
 if(capEnd)faces.push({v:rings.at(-1),n:axis,color:capEnd,tone:1});
 function patch(t0,t1,a0,a1,color,lift=.006,n=4,tone=1){
  for(let i=0;i<n;i++)strip(t0,t1,a0+(a1-a0)*i/n,a0+(a1-a0)*(i+1)/n,color,lift,tone);
 }
 function stitch(t0,t1,a0,a1,color=turnoutInk.thread,width=.012,lift=.006,n=7,dash=0){
  const dw=(t1-t0)/n,da=(a1-a0)/n;
  for(let i=0;i<n;i++){
   const j=i+(1-dash),t=t0+dw*i,v=t0+dw*j,a=a0+da*i,b=a0+da*j;
   if(Math.abs(dw)<.0001){patch(t-width/2,v+width/2,Math.min(a,b),Math.max(a,b),color,lift,1);continue;}
   const verts=[pos(t,a-width,lift),pos(t,a+width,lift),pos(v,b+width,lift),pos(v,b-width,lift)];
   faces.push({v:verts,n:outward((t+v)/2,(a+b)/2),color,tone:1,detail:true});
  }
 }
 return {faces,pos,patch,stitch};
}
export function turnoutCoat(world,motion){
 const {r,d,baseHip,chest,neck}=world;
 const m=motion||{lean:0,jog:0,step:0,twist:0};
 // Long canvas tails swing around the leg rig, whereas the chest and
 // shoulder yoke remain anchored to the collar. No floating jacket.
 const bottom=add(baseHip,add(P(0,-.138,0),mul(d,(m.lean||0)*-.16)));
 const path=t=>t<.76?lerp(bottom,chest,t/.76):lerp(chest,neck,(t-.76)/.24);
 const frame=()=>({right:r,front:d});
 const prof=[[0,.236,.172],[.07,.248,.176],[.21,.249,.172],[.37,.231,.166],
  [.53,.220,.158],[.67,.235,.175],[.76,.249,.173],[.85,.251,.160],[.91,.223,.143],[1,.122,.104]];
 const I=turnoutInk, rows=[0,.025,.075,.14,.166,.213,.246,.270,.305,.38,.46,.52,.61,.69,.76,.83,.89,.94,1];
 const coat=loft(path,frame,prof,rows,(t,a)=>{
  if(t<.023)return I.hem;
  if(t>.940)return I.collar;
  if(t>=.14&&t<.305)return t<.164||t>=.270?I.tapeEdge:t>=.213&&t<.246?I.silver:I.lime;
  if(t>.83&&Math.cos(a)<-.12)return I.lap;
  return I.shell;
 },{count:20,form:.79,capStart:I.inside,capEnd:I.collar,warp(t,a){
  const hem=(1-clamp(t/.38))**2;
  const wave=(.013*Math.cos(2*a+.12)+.008*Math.sin(3*a+(m.step||0)*.38));
  const tail=-.029*Math.max(0,-Math.cos(a))+.025*Math.max(0,Math.cos(a))**10;
  const fold=hem*(.017*Math.cos(a*5)+.008*Math.sin(a*3))+.010*Math.sin(a*3+.45)*strength(t,.47,.12);
  return [hem*(wave+tail),fold];
 }});
 const {patch,stitch}=coat;
 for(const s of [-1,1]){
  // Edge seam runs down the side panel and disappears cleanly into the
  // wrap-around visibility tape, instead of pencilling over it.
  stitch(.319,.83,s*1.59,s*1.47,I.hem,.017,.007,9);
  stitch(.326,.821,s*1.55,s*1.43,I.thread,.010,.008,12,.33);
  stitch(.034,.129,s*1.59,s*1.60,I.hem,.016,.007,4);
  // Rear shoulder yoke and low bellows panels pull out the silhouette
  // from behind the large air tank.
  const rear=s*2.5;
  patch(.786,.819,Math.min(rear,s*1.77),Math.max(rear,s*1.77),I.crease,.007,5);
  stitch(.786,.786,Math.min(rear,s*1.78),Math.max(rear,s*1.78),I.thread,.012,.008,9,.36);
  stitch(.31,.405,s*2.36,s*2.02,I.hem,.031,.009,5);
  stitch(.325,.405,s*2.31,s*1.99,I.thread,.016,.009,5);
  const a0=s>0?.28:-.88,a1=s>0?.88:-.28;
  patch(.326,.535,a0-.022,a1+.022,I.hem,.006,7);
  patch(.343,.501,a0,a1,I.pocket,.010,7);
  patch(.352,.503,a0+.025,a1-.025,I.lap,.012,7);
  patch(.472,.542,a0-.015,a1+.016,I.flap,.014,7);
  patch(.462,.479,a0-.015,a1+.016,I.hem,.015,7);
  stitch(.369,.369,a0+.047,a1-.045,I.thread,.012,.015,10,.33);
  const mid=(a0+a1)/2;
  patch(.482,.507,mid-.034,mid+.033,I.fastener,.017,2);
  if(s<0){
   const stamp0=-.87,stamp1=-.39;
   patch(.645,.738,stamp0,stamp1,I.inside,.009,4);
   patch(.668,.714,stamp0+.048,stamp1-.047,I.brass,.012,4);
   patch(.698,.704,stamp0+.064,stamp1-.064,I.lime,.013,3);
  }
 }
 // The hem vent is short and stays below the reflective band. The storm
 // flap above it is raised fabric, not a dark line drawn in screen space.
 patch(.018,.136,-.060,.021,I.inside,.006,2);
 patch(.304,.898,-.104,.095,I.hem,.007,3);
 patch(.311,.888,-.073,.102,I.flap,.011,4);
 stitch(.315,.885,-.048,-.048,I.thread,.014,.014,14,.27);
 stitch(.315,.885,.071,.071,I.crease,.013,.014,14,.27);
 for(const t of [.37,.49,.61,.73,.842])patch(t,t+.026,-.019,.032,I.brass,.016,3);
 // Turned inside edge and facing of the standing collar.
 patch(.939,.969,-.15,.19,I.hem,.011,3);
 stitch(.945,.945,-2.88,2.88,I.thread,.017,.004,24,.33);
 return coat;
}

export function turnoutSleeve(shoulder,elbow,wrist,right,forward,index){
 // Sample the same continuous bend for cuff tapes and sleeve seams.
 const e1=lerp(shoulder,elbow,.80),e2=lerp(elbow,wrist,.22);
 const curve=t=>{const a=lerp(e1,elbow,t),b=lerp(elbow,e2,t);return lerp(a,b,t);};
 const path=t=>t<.44?lerp(shoulder,e1,t/.44):t<.64?curve((t-.44)/.20):lerp(e2,wrist,(t-.64)/.36);
 function frame(t){
  const axis=nz(sub(path(clamp(t+.018)),path(clamp(t-.018))),forward);
  const r0=nz(sub(right,mul(axis,d2(right,axis))),U);
  return {right:r0,front:nz(cross(axis,r0),forward)};
 }
 const I=turnoutInk,sign=index===0?-1:1;
 const prof=[[0,.100,.086],[.15,.105,.087],[.34,.094,.081],[.47,.085,.074],[.57,.090,.080],
 [ .66,.081,.072],[.79,.073,.065],[.87,.071,.063],[.94,.063,.058],[1,.054,.049]];
 const rows=[0,.103,.16,.24,.294,.34,.39,.418,.45,.515,.577,.64,.695,.721,.768,.82,.858,.883,.942,.968,1];
 const sleeve=loft(path,frame,prof,rows,(t,a)=>{
  if(t>.943)return t>.968?I.cuff:I.hem;
  if(t>.695&&t<.884)return t<.721||t>.858?I.tapeEdge:t>=.768&&t<.82?I.silver:I.lime;
  if(t>.294&&t<.42)return t>.34&&t<.39?I.silver:I.lime;
  return t>.515&&t<.64&&Math.cos(a)>.38?I.crease:I.shell;
 },{count:12,capStart:I.shell,capEnd:I.cuff,warp(t,a){
  const fold=Math.cos(a*2.0+.36*sign)*strength(t,.53,.185)*.011 + Math.sin(a*3-.6)*strength(t,.88,.105)*.006;
  return [0,fold];
 }});
 const {patch,stitch}=sleeve,side=sign*Math.PI*.56;
 stitch(.064,.289,side,side+sign*.11,I.hem,.027,.006,6);
 stitch(.071,.286,side+sign*.051,side+sign*.155,I.thread,.016,.007,11,.30);
 stitch(.423,.686,side+sign*.11,side+sign*.27,I.hem,.028,.006,8);
 stitch(.449,.68,side+sign*.168,side+sign*.32,I.thread,.017,.007,10,.38);
 stitch(.908,.937,side+sign*.18,side+sign*.23,I.thread,.03,.004,2);
 patch(.162,.253,side-.32,side+.29,I.lap,.005,4);
 stitch(.225,.225,side-.22,side+.20,I.thread,.017,.007,6,.24);
 return sleeve;
}

export function turnoutTrousers(leg,heading,right,index){
 const {hip,knee,ankle}=leg,I=turnoutInk, side=index===0?-1:1;
 const path=t=>t<.53?lerp(add(hip,mul(U,.061)),knee,t/.53):lerp(knee,ankle,(t-.53)/.47);
 function frame(t){
  const axis=nz(sub(path(clamp(t-.066)),path(clamp(t+.066))),U);
  const f=nz(sub(heading,mul(axis,d2(axis,heading))),heading);
  return {right:nz(cross(axis,f),right),front:f};
 }
 const prof=[[0,.123,.115],[.22,.116,.107],[.44,.103,.095],[.53,.100,.092],[.65,.099,.092],
  [.75,.098,.091],[.84,.100,.091],[.92,.095,.089],[1,.092,.083]];
 const rows=[0,.13,.23,.33,.43,.50,.552,.61,.69,.729,.753,.795,.839,.868,.9,.977,1];
 const pants=loft(path,frame,prof,rows,(t)=>{
  if(t>.977)return I.hem;
  if(t>.729&&t<.868)return t<.753||t>.839?I.tapeEdge:t>=.795&&t<.839?I.silver:I.lime;
  return I.shell;
 },{count:12,capEnd:I.inside,warp(t,a){
  const crease=(.008*Math.cos(a*2+.4*side)*strength(t,.60,.15)+.007*Math.cos(a*3)*strength(t,.93,.09));
  return [0,crease];
 }});
 const {patch,stitch}=pants;
 patch(.445,.656,-.60,.60,I.padEdge,.007,6);
 patch(.463,.629,-.51,.51,I.pad,.012,6);
 stitch(.486,.486,-.44,.44,I.label,.014,.015,7,.24);
 const ca=side*1.38;
 patch(.162,.362,ca-.36,ca+.36,I.hem,.005,4);
 patch(.18,.346,ca-.30,ca+.30,I.pocket,.008,4);
 patch(.175,.221,ca-.33,ca+.33,I.flap,.010,5);
 stitch(.341,.341,ca-.22,ca+.22,I.thread,.015,.010,5,.25);
 stitch(.373,.71,ca+side*.26,ca+side*.35,I.hem,.017,.006,9);
 stitch(.374,.702,ca+side*.31,ca+side*.39,I.thread,.010,.008,12,.35);
 return pants;
}
