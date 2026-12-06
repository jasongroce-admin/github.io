// Short-lived, aimed tool display. A sealed cavity is not visible in
// normal view. A reading describes the surface in this game, not a
// claim about actual temperatures, visibility or structural safety.
export function thermalCapture(device,t,hit,spot){
 device.thermal={until:t+2.45,hit:hit?.p?{...hit.p}:null,id:spot?.id??null,heat:spot?.heat??0,kind:!hit?.surface?'none':spot?'warm':'clear'};
 return device.thermal;
}
export function activeThermal(s){
 const device=s.practice||s.structure,reading=device?.thermal;
 return device?.tool==='thermal'&&reading?.until>s.t?reading:null;
}
export function thermalVisibleHeat(s){
 const r=activeThermal(s);return Math.max(r?.heat??0,...s.zones.filter(z=>s.structure?z.exposed||z.breached:z.lit).map(z=>z.heat),0);
}
export function drawThermal(g,reading,W,H,position){
 const panel={x:W*.5-142,y:H*.49-96,w:284,h:176};
 const {x,y,w,h}=panel;
 g.save();
 g.fillStyle='#171622f8';g.strokeStyle='#829086';g.lineWidth=3;
 g.beginPath();g.roundRect(x-9,y-9,w+18,h+18,13);g.fill();g.stroke();
 g.save();g.beginPath();g.roundRect(x,y,w,h,6);g.clip();
 const bg=g.createLinearGradient(x,y,x+w,y+h);
 bg.addColorStop(0,'#24234e');bg.addColorStop(.68,'#402d60');bg.addColorStop(1,'#252748');
 g.fillStyle=bg;g.fillRect(x,y,w,h);
 const q=position&&position.x>0&&position.x<W&&position.y>0&&position.y<H?position:null;
 if(reading.kind==='warm'){
  const px=x+w*.5+(q?Math.max(-60,Math.min(60,(q.x-W*.5)*.26)):0);
  const py=y+h*.5+(q?Math.max(-43,Math.min(43,(q.y-H*.49)*.25)):0),r=58+reading.heat*.17;
  const gradient=g.createRadialGradient(px,py,0,px,py,r);
  for(const [v,c] of [[0,'#fff1a8'],[.15,'#f5cb72'],[.33,'#ec8b56'],[.50,'#b35470'],[.70,'#744777'],[1,'#42295800']])gradient.addColorStop(v,c);
  g.fillStyle=gradient;g.fillRect(x,y,w,h);
 }
 g.strokeStyle='#dbe9ce38';g.lineWidth=1;
 for(let i=1;i<6;i++){g.beginPath();g.moveTo(x+w*i/6,y);g.lineTo(x+w*i/6,y+h);g.stroke();}
 for(let i=1;i<4;i++){g.beginPath();g.moveTo(x,y+h*i/4);g.lineTo(x+w,y+h*i/4);g.stroke();}
 g.restore();
 g.textAlign='left';g.font='700 12px system-ui';g.fillStyle='#ebf3ce';g.fillText('THERMAL • SURFACE READING',x+13,y+19);
 g.font='600 13px system-ui';g.fillText(({warm:'Warm surface detected',clear:'No hotspot in this view',none:'Aim at a surface and scan again'})[reading.kind],x+13,y+h-12);
 g.strokeStyle='#f0e5cda0';g.lineWidth=1.5;g.beginPath();g.moveTo(x+w*.5-7,y+h*.5);g.lineTo(x+w*.5+7,y+h*.5);g.moveTo(x+w*.5,y+h*.5-7);g.lineTo(x+w*.5,y+h*.5+7);g.stroke();
 g.restore();
}
