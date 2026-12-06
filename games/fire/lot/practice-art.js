import {PANEL,WORK_Z,nearPanel} from './practice.js';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function drawPanel(g,s,{pr,poly,line,glow,circle,blocked,eye,facePaint,eave}){
 const d=s.practice;if(!d||eye.z>PANEL.z+.01)return;
 const {x,y,z,halfW:w,halfH:h}=PANEL;
 const point=(u,v,depth=.021)=>({x:x+u,y:y+v,z:z-depth});
 if(blocked(point(0,0)))return;
 // A muted reach mark on the ground, not a bright prop against the wall.
 const ready=nearPanel(s.p), led=(x,z)=>({x,y:.028,z});
 if(d.step==='pike') for(const dir of [-1,1]){
  const a=x+dir*.79,b=x+dir*.54, ink=ready?'#c1d9a5bc':'#c4b88990';
  line(led(a,WORK_Z),led(b,WORK_Z),ink,2);
  line(led(a,WORK_Z),led(a,WORK_Z-.19),ink,2);
 }
 const plate=(a,b,c,e,ink,off)=>poly([point(a,b,off),point(c,b,off),point(c,e,off),point(a,e,off)],ink);
 plate(-w-.012,-h-.012,w+.012,h+.012,'#716657',.012);
 plate(-w,-h,w,h,'#3a3027',.019);
 if(d.open>.04){
  for(const u of [-w+.08,-.19,.31,w-.08]){
   plate(u-.034,-h,u+.035,h,'#6d5340',.023);
   line(point(u-.033,-h,.025),point(u-.033,h,.025),'#927153',1.05);
  }
  plate(-w,-h,w,-h+.093,'#967a56',.025);
  plate(-w,h-.073,w,h,'#7c6247',.025);
 }
 const angle=d.open*1.49,pivot=-h;
 const flap=(u,v,depth=.028)=>point(u,pivot+(v-pivot)*Math.cos(angle),depth+(v-pivot)*Math.sin(angle));
 const strip=(a,b,c,e,ink)=>poly([flap(a,b),flap(c,b),flap(c,e),flap(a,e)],ink);
 // Same paint and course spacing as the surrounding clapboard.
 strip(-w,-h,w,h,d.open>.07?'#b5a387':facePaint);
 for(let i=1;i<20;i++){
  const v=eave*i/21-y;if(v<-h||v>h)continue;
  strip(-w,Math.max(-h,v-.032*eave),w,v,i%4===1?'#686f5730':i%4===2?'#f1dcaa38':'#8d907a15');
  line(flap(-w,v),flap(w,v),'#5f655a69',1.23);
  line(flap(-w,v-.007*eave),flap(w,v-.007*eave),'#f6e6c070',.72);
 }
 if(d.open<.04){
  line(flap(-w,h),flap(w,h),'#9a8d75',.78);
  for(const u of [-w,w])line(flap(u,-h),flap(u,h),'#786f5e',1.15);
 }
 const q=pr(point(0,0,.075));if(!q)return;
 // Only the equipped thermal tool overlays the surface reading.
 if(d.tool==='thermal'&&d.open<.90){
  const r=clamp(q.k*.50,16,96);
  circle(q.x,q.y,r,r*.80,glow(q.x,q.y,r,'#ffac4b70','#da426700'));
  circle(q.x+q.k*.10,q.y+q.k*.08,r*.46,r*.39,glow(q.x+q.k*.10,q.y+q.k*.08,r*.46,'#ffe0919e','#ff8e4200'));
 }
}
export function drawPracticeTool(g,s,cameraMode,W,H,selection,pr,reduced){
 const d=s.practice||s.structure;if(!d||d.tool==='nozzle'||cameraMode!=='first')return;
 const aim=d.swing>0&&d.tip?pr(d.tip):selection?.p?pr(selection.p):null;
 const ax=clamp(aim?.x??W*.5,W*.16,W*.86),ay=clamp(aim?.y??H*.45,H*.11,H*.76);
 function stroke(a,b,col,w){g.beginPath();g.moveTo(...a);g.lineTo(...b);g.strokeStyle=col;g.lineCap='round';g.lineWidth=w;g.stroke();}
 function ellipse(x,y,w,h,col){g.fillStyle=col;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill();}
 if(d.tool==='thermal'){
  const x=W*.78,y=H*.81;
  g.save();g.translate(x,y);g.rotate(-.095);
  g.fillStyle='#171d1a';g.fillRect(-62,-52,125,109);g.fillStyle='#46504a';g.fillRect(-56,-48,117,95);
  g.fillStyle='#282658';g.fillRect(-48,-40,100,70);
  if(s.structure?s.zones.some(z=>z.surface===selection?.surface&&Math.hypot(z.p.x-selection.p.x,z.p.z-selection.p.z)<z.halfA&&Math.abs(z.p.y-selection.p.y)<.55):selection?.surface==='front'&&Math.abs(selection.p.x-PANEL.x)<PANEL.halfW){
   const hot=g.createRadialGradient(7,-4,3,7,-4,45);hot.addColorStop(0,'#ffe28c');hot.addColorStop(.43,'#ef9858');hot.addColorStop(1,'#59275d00');
   g.fillStyle=hot;g.fillRect(-48,-40,100,70);
  }
  ellipse(0,43,8,4,'#a3ab8e');g.fillStyle='#171d1a';g.fillRect(-18,54,37,77);
  ellipse(12,83,28,19,'#2e2e2b');g.restore();return;
 }
 const t=d.swing>.001?clamp(1-d.swing/(s.structure?.55:.52),0,1):0;
 const reach=d.swing>0?(reduced?.67:Math.sin(Math.PI*t)**1.6):0;
 const base=[W*(.89-reach*.09),H*(1.08-reach*.08)],tip=[W*.66+(ax-W*.66)*reach,H*.38+(ay-H*.38)*reach];
 const u=[base[0]-tip[0],base[1]-tip[1]],m=Math.hypot(...u)||1,ux=u[0]/m,uy=u[1]/m;
 const neck=[tip[0]+ux*43,tip[1]+uy*43],grip=[base[0]-ux*155,base[1]-uy*155];
 stroke(base,neck,'#493323',20);stroke(base,neck,'#a97446',14);stroke([base[0]-4,base[1]],[neck[0]-4,neck[1]],'#c9935e',3);
 stroke(neck,tip,'#303d3c',21);stroke(neck,tip,'#9baba8',13);
 const hook=[tip[0]+uy*28+ux*10,tip[1]-ux*28+uy*10];
 stroke(tip,hook,'#3d4c4d',15);stroke(tip,hook,'#a5b7b5',8);
 const hookEnd=[hook[0]+ux*20,hook[1]+uy*20];stroke(hook,hookEnd,'#657776',10);
 g.save();g.translate(grip[0],grip[1]);g.rotate(Math.atan2(uy,ux)-.7);
 ellipse(0,0,30,23,'#262a29');for(let i=0;i<4;i++)ellipse(-13+i*8,-9,5,12,i%2?'#3c4140':'#424845');
 g.restore();
}
