import {PANEL,WORK_Z,nearPanel} from './practice.js';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function drawPanel(g,s,{pr,poly,line,glow,circle,label,blocked,eye}){
 const d=s.practice;if(!d||eye.z>PANEL.z+.01)return;
 const {x,y,z,halfW:w,halfH:h}=PANEL;
 const ready=nearPanel(s.p);
 const led=(x,z)=>({x,y:.028,z});
 const rail=[led(x-.86,WORK_Z-.06),led(x+.86,WORK_Z-.06),led(x+.86,WORK_Z+.03),led(x-.86,WORK_Z+.03)];
 poly(rail,ready?'#b0e09c':'#e4bb6b');
 for(const u of [-.82,.82])line(led(x+u,WORK_Z-.02),led(x+u,WORK_Z-.45),ready?'#b0e09c':'#e4bb6b',2.4);
 const point=(u,v,zz=.026)=>({x:x+u,y:y+v,z:z-zz});
 if(blocked(point(0,0)))return;
 const plate=(a,b,c,e,ink,off=.027)=>poly([point(a,b,off),point(c,b,off),point(c,e,off),point(a,e,off)],ink);
 plate(-w-.08,-h-.07,w+.08,h+.07,'#362c25');
 plate(-w,-h,w,h,'#49362d',.033);
 plate(-w+.08,-h+.08,w-.08,h-.08,'#211e1b',.036);
 if(d.open<.985){
  const angle=d.open*1.57;
  const pivot=-h;
  const flap=(u,v,depth=.050)=>point(u,pivot+(v-pivot)*Math.cos(angle),depth+(v-pivot)*Math.sin(angle));
  const front=[flap(-w,-h),flap(w,-h),flap(w,h),flap(-w,h)];
  poly(front,'#b89770');
  for(let j=0;j<11;j++){
   const t=-h+j*2*h/11;
   line(flap(-w,t,.054),flap(w,t,.054),j%3?'#7a644950':'#805e42a6',1.1);
  }
  const stripes=[[-w,w,-h,-h+.095],[-w,w,h-.095,h]];
  for(const [a,b,lo,hi] of stripes)for(let i=0;i<12;i++){
   const left=a+(b-a)*i/12,right=a+(b-a)*(i+1)/12;
   poly([flap(left,lo,.066),flap(right,lo,.066),flap(right,hi,.066),flap(left,hi,.066)],i%2?'#2a2b25':'#e9b55f');
  }
  for(const u of [-w+.10,w-.10]){
   const q=pr(flap(u,h-.16,.071));
   if(q)circle(q.x,q.y,Math.max(1,q.k*.024),Math.max(1,q.k*.018),'#4d4c42');
  }
 }
 const q=pr(point(0,0,.075));if(!q)return;
 if(d.tool==='thermal'&&d.open<.90){
  const r=clamp(q.k*.52,19,100);
  circle(q.x,q.y,r,r*.89,glow(q.x,q.y,r,'#ffaf46a7','#da426700'));
  circle(q.x+q.k*.10,q.y+q.k*.08,r*.52,r*.42,glow(q.x+q.k*.10,q.y+q.k*.08,r*.52,'#ffe091c7','#ff8e4200'));
 }
 const name=d.step==='cool'?'POCKET COOL':d.open>.6?'EXPOSED POCKET':'PRACTICE PANEL';
 label(name,pr(point(0,h+.20,.11)),d.open>.6?'#ffe2ab':'#fff0b4');
}
export function drawPracticeTool(g,s,cameraMode,W,H,selection,pr,reduced){
 const d=s.practice;if(!d||d.tool==='nozzle'||cameraMode!=='first')return;
 const aim=d.swing>0&&d.tip?pr(d.tip):selection?.p?pr(selection.p):null;
 const ax=clamp(aim?.x??W*.5,W*.16,W*.86),ay=clamp(aim?.y??H*.45,H*.11,H*.76);
 function stroke(a,b,col,w){g.beginPath();g.moveTo(...a);g.lineTo(...b);g.strokeStyle=col;g.lineCap='round';g.lineWidth=w;g.stroke();}
 function ellipse(x,y,w,h,col){g.fillStyle=col;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill();}
 if(d.tool==='thermal'){
  const x=W*.78,y=H*.81;
  g.save();g.translate(x,y);g.rotate(-.095);
  g.fillStyle='#171d1a';g.fillRect(-62,-52,125,109);g.fillStyle='#46504a';g.fillRect(-56,-48,117,95);
  g.fillStyle='#282658';g.fillRect(-48,-40,100,70);
  if(selection?.surface==='front'&&Math.abs(selection.p.x-PANEL.x)<PANEL.halfW){
   const hot=g.createRadialGradient(7,-4,3,7,-4,45);hot.addColorStop(0,'#ffe28c');hot.addColorStop(.43,'#ef9858');hot.addColorStop(1,'#59275d00');
   g.fillStyle=hot;g.fillRect(-48,-40,100,70);
  }
  ellipse(0,43,8,4,'#a3ab8e');g.fillStyle='#171d1a';g.fillRect(-18,54,37,77);
  ellipse(12,83,28,19,'#2e2e2b');g.restore();return;
 }
 const t=d.swing>.001?1-d.swing/.52:0;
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
