// Painterly flame shape, independent of heat simulation and tool targeting.
// All tongues originate inside the burning footprint and curl in one breeze.
const hash=i=>{const r=Math.sin(i*42.37+17.3)*84932.913;return r-Math.floor(r);};
const unit=t=>t-Math.floor(t);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

export function flameTongue(i,count,time,seed=1,wind=.25){
 const n=hash(i*11.37+seed*135.26),a=hash(i*47.38+seed*17.27);
 const u=1-2*(i+.5)/count,rate=5.1+a*4.4,phase=a*6.283;
 const flicker=.90+Math.sin(time*rate+phase)*.14+Math.sin(time*(rate+5.4)+phase*1.7)*.07;
 return {
  offset:u*.42 + (a-.5)*.081,
  height:(.43+n*.58)*(1-Math.abs(u)*.31)*flicker,
  width:.116+a*.13,
  floor:(n-.51)*.11,
  bend:wind*(.21+n*.37)+Math.sin(time*(3.75+a*2.15)+phase)*(.037+n*.07),
  fold:(a-.45)*.21+Math.sin(time*5.2+phase)*.06,
  temper: hash(i*16.2+seed*7.38)
 };
}

export function drawFlameBank(g,{x,y,width,height,heat=.6,time=0,seed=1,wind=.24,reduced=false,air=true}){
 if(width<2||height<2||heat<=0)return;
 const w=width,h=height,alpha=clamp(.44+heat*.64,0,.99),t=reduced?0:time;
 const puff=(x,y,rx,ry,rgb,amount)=>{
  const g0=g.createRadialGradient(x,y,1,x,y,Math.max(2,rx));
  g0.addColorStop(0,'rgba('+rgb+','+amount+')');
  g0.addColorStop(.51,'rgba('+rgb+','+amount*.43+')');g0.addColorStop(1,'rgba('+rgb+',0)');
  g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=g0;g.fill();
 };
 if(air)for(let i=0;i<10;i++){
  const a=hash(seed+i*7),u=unit(t*(.25+a*.16)+i*.109),drift=h*(wind*u*u+(a-.5)*.28);
  puff(x+drift,y-h*(.45+u*.93),w*(.19+u*.41),w*(.16+u*.32),'56,43,36',alpha*(1-u)*(.18+a*.12));
 }
 puff(x,y-h*.12,w*.72,h*.38,'255,143,39',alpha*.39);
 puff(x,y+h*.019,w*.52,w*.103,'255,175,63',alpha*.51);
 const count=11;
 function tongue(j,k=1){
  const a=flameTongue(j,count,t,seed,wind),base=x+w*a.offset,v=y+h*a.floor,hh=h*a.height*k,ww=w*a.width*k;
  const dx=hh*a.bend,fold=ww*a.fold,b=v-hh;
  const roll=Math.sin(j*8.4+t*4.2)*ww*.20;
  g.beginPath();g.moveTo(base-ww*.54,v);
  g.bezierCurveTo(base-ww*.99,v-hh*.22,base+fold-ww*.49,v-hh*.40,base+dx*.23-ww*.38,v-hh*.56);
  g.bezierCurveTo(base+dx*.62-ww*.29,v-hh*.73,base+dx+roll*.44,v-hh*.78,base+dx,b);
  g.bezierCurveTo(base+dx+ww*.63,v-hh*.86,base+dx*.89+ww*.38,v-hh*.66,base+dx*.52+ww*.19,v-hh*.57);
  g.bezierCurveTo(base+fold+ww*.19,v-hh*.43,base+ww*.93,v-hh*.27,base+ww*.61,v+hh*.015);
  g.quadraticCurveTo(base,v+ww*.21,base-ww*.54,v);g.closePath();
  const c=g.createLinearGradient(base+dx,b,base,v+ww*.09);
  c.addColorStop(0,'rgba(231,53,14,0)');
  c.addColorStop(.18,'rgba(241,62,11,'+alpha*(k===1?.44:.22)+')');
  c.addColorStop(.47,'rgba(255,112,18,'+alpha*.75+')');
  c.addColorStop(.72,'rgba(255,172,53,'+alpha*.86+')');
  c.addColorStop(.91,'rgba(255,226,133,'+alpha*.96+')');
  c.addColorStop(1,'rgba(255,246,196,'+alpha*.81+')');g.fillStyle=c;g.fill();
 }
 for(let j=0;j<count;j++)tongue((j*7)%count);
 for(const j of [7,2,4,8])tongue(j,.63);
 if(reduced)return;
 for(let i=0;i<8;i++){
  const a=hash(i+seed),u=unit(t*(.43+a*.32)+i*.15),life=Math.sin(Math.PI*u),r=Math.max(.45,w*(.004+a*.011)*(1-u*.59));
  const xx=x+w*(a-.5)*.73+h*wind*u*u+Math.sin(u*6+i)*w*.07,yy=y-h*(.21+u*(.99+a*.78));
  puff(xx,yy,r*2.25,r*1.7,'254,133,39',life*.38);
  g.fillStyle='rgba(255,219,138,'+life*.86+')';
  g.beginPath();g.ellipse(xx,yy,r*.77,r*1.34,u*.75,0,Math.PI*2);g.fill();
 }
}
