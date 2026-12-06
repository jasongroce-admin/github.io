const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const mix=(a,b,t)=>a+(b-a)*t;
// Source calibration for the illustrated asset: muzzle center and rear coupling.
const TIP={x:.066,y:.204},COUPLER={x:.70,y:.70};
export function linePose(target,width,height,ratio,sway=0){
 const aim={x:clamp(target.x,3,width-3),y:clamp(target.y,2,height-2)};
 const gx=clamp(Math.max(width*.795,aim.x+width*.118),width*.795,width*.981)+sway;
 const spanPerPixel=Math.hypot(TIP.x-COUPLER.x,(TIP.y-COUPLER.y)*ratio);
 const w=width*.47,h=w*ratio,minDistance=w*spanPerPixel/.83;
 const neutral=height*.934+(aim.y-height*.50)*.07;
 // Translate the grip below the frame as needed instead of shrinking the
 // nozzle when the player tracks a target on the near/right side.
 const down=Math.sqrt(Math.max(0,minDistance**2-(aim.x-gx)**2));
 const gy=Math.max(neutral,aim.y+down);
 const dir=Math.atan2(aim.y-gy,aim.x-gx);
 const mirror=aim.x>gx?-1:1;
 const sx=(TIP.x-COUPLER.x)*mirror*w,sy=(TIP.y-COUPLER.y)*h;
 const a=dir-Math.atan2(sy,sx);
 return {x:gx,y:gy,angle:a,mirror,w,h,cx:COUPLER.x,cy:COUPLER.y,
  muzzle:{x:gx+sx*Math.cos(a)-sy*Math.sin(a),y:gy+sx*Math.sin(a)+sy*Math.cos(a)},
  direction:{x:Math.cos(dir),y:Math.sin(dir)}};
}
export function visualDrop(pose,join,projected,age,joinTime){
 if(age>=joinTime)return projected;
 if(!join)return null;
 const u=clamp(age/joinTime,0,1),m=pose.muzzle;
 const bend=Math.hypot(join.x-m.x,join.y-m.y)*.43;
 const a={x:m.x+pose.direction.x*bend,y:m.y+pose.direction.y*bend};
 const x=mix(mix(m.x,a.x,u),mix(a.x,join.x,u),u),y=mix(mix(m.y,a.y,u),mix(a.y,join.y,u),u);
 return {x,y};
}
