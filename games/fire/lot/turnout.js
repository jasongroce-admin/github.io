// Continuous turnout pants, with equipment on the body-facing surface
// rather than painted into a billboard that turns with travel direction.
import {point as P,add,sub,mul,dot,cross,normal,lerp} from './world.js';
const N=20, TURN=Math.PI*2, light=normal(P(-.62,.35,-.75));
const rgb=(value,k)=>'rgb('+value.map(x=>Math.round(Math.min(255,x*k))).join(' ')+')';
const cloth=[162,137,101], gray=[160,159,140], lime=[198,191,80], dark=[55,57,51];
const mean=v=>mul(v.reduce(add,P(0,0,0)),1/v.length);
export function turnoutPanels(leg,yaw,eye,isLeft){
 const heading=P(Math.sin(yaw),0,Math.cos(yaw));
 function section(center,axis,w,d){
  const forward=normal(sub(heading,mul(axis,dot(axis,heading))));
  const right=normal(cross(forward,axis));
  const offset=(ang,extra=0)=>add(mul(forward,Math.cos(ang)*(d+extra)),mul(right,Math.sin(ang)*(w+extra)));
  return {center,forward,right,w,d,offset};
 }
 const {hip,knee,ankle}=leg, thigh=normal(sub(knee,hip)), shin=normal(sub(ankle,knee));
 const joint=normal(add(thigh,shin));
 const above=(t,w,d,axis=thigh)=>section(lerp(hip,knee,t),axis,w,d);
 const below=(t,w,d,axis=shin)=>section(lerp(knee,ankle,t),axis,w,d);
 const rings=[
  above(-.11,.130,.119), above(.18,.128,.114), above(.57,.112,.098), above(.88,.100,.093,joint),
  above(1,.098,.094,joint),below(.18,.099,.092),below(.64,.097,.089),
  below(.69,.100,.091), below(.76,.100,.091), below(.81,.101,.091),
  below(.94,.103,.092),below(1.025,.099,.093)
 ];
 const faces=[];
 function face(v,n,base,kind,tone=1,uv=null){
  const center=mean(v);
  if(dot(n,sub(eye,center))<=-.005)return;
  const shade=(.82+.18*dot(n,light))*tone;
  faces.push({v,center,color:rgb(base,shade),kind,normal:n,shade,uv});
 }
 const vertex=(ring,t,shell=0)=>add(ring.center,ring.offset(t,shell));
 for(let j=0;j<rings.length-1;j++){
  const a=rings[j],b=rings[j+1],colors=[cloth,cloth,cloth,cloth,cloth,cloth,cloth,lime,gray,lime,cloth];
  for(let i=0;i<N;i++){
   const l=TURN*i/N,r=TURN*(i+1)/N,t=(l+r)*.5;
   const n=normal(add(mul(a.forward,Math.cos(t)),mul(a.right,Math.sin(t))));
   const bounds=[0,.118,.355,.468,.529,.610,.774,.815,.846,.873,.946,1];
   const uv=colors[j]===cloth?[[i/N,bounds[j]],[(i+1)/N,bounds[j]],[(i+1)/N,bounds[j+1]],[i/N,bounds[j+1]]]:null;
   face([vertex(a,l),vertex(a,r),vertex(b,r),vertex(b,l)],n,colors[j],'pants',j===5?.963:j===2?1.025:1,uv);
  }
 }
 // A flat cargo pocket and just one faint seam instead of a wash of
 // repeated creases. They sit on the outside of the corresponding leg.
 const outward=isLeft?-1:1;
 const pocketTop=above(.29,.124,.109), pocketBottom=above(.58,.114,.101);
 for(let i=0;i<3;i++){
  const l=(.94+i*.30)*outward,r=(.94+(i+1)*.30)*outward,m=(l+r)*.5;
  const n=normal(add(mul(pocketTop.forward,Math.cos(m)),mul(pocketTop.right,Math.sin(m))));
  face([vertex(pocketTop,l,.012),vertex(pocketTop,r,.012),vertex(pocketBottom,r,.010),vertex(pocketBottom,l,.010)],n,[138,116,85],'pocket',.98);
 }
 // One subdued crease under the pad, plus a short top stitch on the
 // pocket. They follow the material round the leg instead of repeating
 // the same photographic wrinkle pattern on every piece.
 for(const [top,bottom,l,r,color,kind] of [
  [below(.305,.101,.094),below(.337,.101,.094),-.72,.52,[147,121,87],'seam'],
  [above(.31,.124,.109),above(.326,.124,.109),1.04*outward,1.70*outward,[169,144,106],'seam']
 ]){
  for(let i=0;i<4;i++){
   const a=l+(r-l)*i/4,b=l+(r-l)*(i+1)/4,t=(a+b)*.5;
   const n=normal(add(mul(top.forward,Math.cos(t)),mul(top.right,Math.sin(t))));
   face([vertex(top,a,.015),vertex(top,b,.015),vertex(bottom,b,.015),vertex(bottom,a,.015)],n,color,kind,.98);
  }
 }
 // Pad curves about the actual forward knee plane and foreshortens
 // naturally. It is never rendered on the rear of the trousers.
 const capTop=above(.80,.102,.094,joint),padTop=above(.90,.102,.094,joint);
 const padBottom=below(.21,.102,.095,joint),capBottom=below(.29,.103,.095,joint);
 const caps=[capTop,padTop,padBottom,capBottom],widths=[.57,.77,.77,.57];
 for(let j=0;j<3;j++)for(let i=0;i<4;i++){
  const a=caps[j],b=caps[j+1],l=-1+i*.5,r=l+.5,t=(l+r)*.5;
  const n=normal(add(mul(a.forward,Math.cos(t*.77)),mul(a.right,Math.sin(t*.77))));
  // Do not let the front shell show through when looking from the rear.
  if(dot(a.forward,sub(eye,a.center))<-.13)continue;
  face([vertex(a,l*widths[j],.019),vertex(a,r*widths[j],.019),
    vertex(b,r*widths[j+1],.019),vertex(b,l*widths[j+1],.019)],n,dark,'pad',j===1?1.20:1);
 }
 return faces;
}
