const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
export function lookAngles(from,dx,dy,width,height,mode='drag'){
 // Left/right rotate yaw, up/down rotate pitch. Drag scales to the
 // scene, while free mouse look uses consistent browser-pixel motion.
 const direct=mode==='mouse'||mode==='precision',gain=mode==='precision'?.45:1;
 const sx=direct?.00365*gain:4.15/Math.max(300,width);
 const sy=direct?.00320*gain:2.35/Math.max(200,height);
 const yaw=from.yaw+clamp(dx,-210,210)*sx;
 return {yaw:Math.atan2(Math.sin(yaw),Math.cos(yaw)),pitch:clamp(from.pitch-clamp(dy,-170,170)*sy,-.74,.73)};
}
export function recoverBoom(old,wanted,dt){
 return wanted<old?wanted:old+(wanted-old)*(1-Math.exp(-Math.min(.08,Math.max(0,dt))*11));
}
