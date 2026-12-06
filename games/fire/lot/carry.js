// Pose and handline share one screen transform. Do not guess the end from
// body width: the rear coupling sits at a different point in each view.
export function carryBounds(foot,top,art,spec,face,bob=0){
 const h=Math.max(1,foot.y-top.y),w=h*art.naturalWidth/art.naturalHeight;
 const fx=face<0?1-spec.feet:spec.feet;
 const x=foot.x-w*fx,y=top.y-bob;
 const loc=p=>({x:x+w*(face<0?1-p[0]:p[0]),y:y+h*p[1]});
 return {x,y,w,h,face,tip:loc(spec.tip),inlet:loc(spec.inlet),neck:loc(spec.neck)};
}
export function hoseCurve(from,inlet,neck){
 const dx=inlet.x-neck.x,dy=inlet.y-neck.y,n=Math.hypot(dx,dy)||1;
 const span=Math.hypot(inlet.x-from.x,inlet.y-from.y);
 const lead=Math.min(40,Math.max(8,span*.41));
 const tail=Math.min(48,Math.max(8,span*.46));
 return [from,{x:from.x+(inlet.x-from.x)*.53,y:from.y-Math.min(10,tail*.32)},
  {x:inlet.x+dx/n*lead,y:inlet.y+dy/n*lead},inlet];
}
export function curvePoint([a,b,c,d],t){
 const q=1-t, w=[q*q*q,3*q*q*t,3*q*t*t,t*t*t];
 return {x:a.x*w[0]+b.x*w[1]+c.x*w[2]+d.x*w[3],y:a.y*w[0]+b.y*w[1]+c.y*w[2]+d.y*w[3]};
}
