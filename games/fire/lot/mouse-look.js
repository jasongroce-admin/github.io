const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
export function lookAngles(from,dx,dy,width,height,mode='drag'){
 // Left/right rotate yaw, up/down rotate pitch. Drag scales to the
 // scene, while free mouse look uses consistent browser-pixel motion.
 const sx=mode==='mouse'?.00365:4.15/Math.max(300,width);
 const sy=mode==='mouse'?.00320:2.35/Math.max(200,height);
 const yaw=from.yaw+clamp(dx,-210,210)*sx;
 return {yaw:Math.atan2(Math.sin(yaw),Math.cos(yaw)),pitch:clamp(from.pitch-clamp(dy,-170,170)*sy,-.74,.73)};
}
export function recoverBoom(old,wanted,dt){
 return wanted<old?wanted:old+(wanted-old)*(1-Math.exp(-Math.min(.08,Math.max(0,dt))*11));
}
