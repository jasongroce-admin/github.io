// Art-only layers: a cooler distant tree line, painted sky, and close
// trees in world space. Canvas projection is supplied by the room view;
// this layer never changes hit tests or adds a walkable blocker.
const tau=2*Math.PI;
const hash=n=>{const r=Math.sin(n*271.331+1.33)*16753.13;return r-Math.floor(r);};
const wrap=t=>Math.atan2(Math.sin(t),Math.cos(t));

function cloud(g,x,y,w,alpha){
 if(w<12)return;
 const h=w*.14,color=`rgba(232,241,238,${alpha})`;
 const fade=g.createLinearGradient(0,y-h,0,y+h*.54);
 fade.addColorStop(0,color);fade.addColorStop(1,'rgba(215,230,232,0)');
 g.fillStyle=fade;g.beginPath();g.moveTo(x-w*.56,y+h*.27);
 g.bezierCurveTo(x-w*.58,y-h*.17,x-w*.34,y-h*.43,x-w*.21,y-h*.33);
 g.bezierCurveTo(x-w*.17,y-h*.96,x+w*.06,y-h*1.07,x+w*.17,y-h*.55);
 g.bezierCurveTo(x+w*.28,y-h*.63,x+w*.38,y-h*.43,x+w*.39,y-h*.13);
 g.bezierCurveTo(x+w*.55,y-h*.12,x+w*.63,y+h*.20,x+w*.49,y+h*.43);
 g.closePath();g.fill();
}

export function drawRoomSkyline(g,yaw,view){
 const {W,mid,focal}=view;
 for(let i=0;i<13;i++){
  const angle=i/13*tau+.40,off=wrap(angle-yaw);
  if(Math.abs(off)>.99)continue;
  const x=W*.5+Math.tan(off)*focal,h=mid*(.19+hash(i*13)*.48),w=150+hash(i*17)*158;
  cloud(g,x,mid-h,w,.34+hash(i*19)*.35);
  cloud(g,x+w*.54,mid-h*.91,w*.68,.21);
 }
 const ridges=[
  {size:.27,base:mid-27,ink:'#8ca9aa',shift:.39},
  {size:.22,base:mid-11,ink:'#789594',shift:1.29},
  {size:.18,base:mid+3,ink:'#648582',shift:2.27}
 ];
 for(const {size,base,ink,shift} of ridges){
  g.fillStyle=ink;g.beginPath();g.moveTo(0,mid+12);
  for(let x=0;x<=W+16;x+=12){
   const a=yaw+Math.atan((x-W*.5)/focal),y=base-mid*size*(.44+.26*Math.sin(a*3+shift)+.12*Math.sin(a*7+shift)+.10*Math.cos(a*13));
   g.lineTo(x,y);
  }
  g.lineTo(W,mid+18);g.closePath();g.fill();
 }
 for(let i=0;i<112;i++){
  const angle=i/112*tau,off=wrap(angle-yaw);
  if(Math.abs(off)>.98)continue;
  const x=W*.5+Math.tan(off)*focal,n=hash(i*19),h=10+n*25,base=mid+7+hash(i*7)*7;
  g.fillStyle=i%4?'#56766b':'#62857a';g.beginPath();g.moveTo(x-h*.43,base);
  g.bezierCurveTo(x-h*.44,base-h*.32,x-h*.26,base-h*.97,x,base-h);
  g.bezierCurveTo(x+h*.28,base-h*.77,x+h*.44,base-h*.37,x+h*.44,base);g.closePath();g.fill();
 }
}

const cache=new Map();
function treeSprite(seed){
 if(cache.has(seed))return cache.get(seed);
 const a=document.createElement('canvas');a.width=272;a.height=330;const g=a.getContext('2d');
 const trunk=g.createLinearGradient(112,311,149,151);trunk.addColorStop(0,'#60533c');trunk.addColorStop(.38,'#856e48');trunk.addColorStop(1,'#574737');
 g.fillStyle=trunk;g.beginPath();g.moveTo(106,324);g.bezierCurveTo(130,287,129,242,133,194);
 g.lineTo(153,158);g.bezierCurveTo(149,225,148,288,166,324);g.closePath();g.fill();
 g.lineCap='round';
 for(let i=0;i<9;i++){
  const n=hash(seed*99+i*6),x=38+hash(seed+13*i)*197,y=103+85*n;
  g.beginPath();g.moveTo(140,255-24*n);g.quadraticCurveTo((x+141)*.5,y+35,x,y);
  g.strokeStyle=i%2?'#61513c':'#765f40';g.lineWidth=4+n*9;g.stroke();
 }
 for(let i=0;i<9;i++){g.beginPath();g.moveTo(120+i*4.4,316);g.quadraticCurveTo(141+i*.7,282,133+i*1.93,228);g.strokeStyle='#a58a544f';g.lineWidth=.7;g.stroke();}
 const palettes=[['#b2c377','#819e5c','#506e49'],['#b7bd79','#81925a','#527050'],['#96ae78','#6f9268','#466d56']];
 const [top,main,dark]=palettes[seed%palettes.length];
 const lobes=[];
 for(let row=0;row<4;row++){
  const n=6+row*2;
  for(let i=0;i<n;i++){
   const q=hash(seed*73+row*19+i*37.1),t=i/(n-1);
   const edge=.38+.62*Math.sin(Math.PI*t);
   const w=22+q*28,x=Math.max(w+4,Math.min(268-w,26+t*222+(q-.5)*28));
   lobes.push({x,y:183-row*31-(edge-.60)*38+(q-.5)*24,w,h:18+q*19,n:q});
  }
 }
 lobes.sort((a,b)=>b.y-a.y);
 for(const {x,y,w,h,n} of lobes){
  const color=g.createLinearGradient(x-w*.35,y-h,x+w*.40,y+h);
  color.addColorStop(0,n>.35?top:main);color.addColorStop(.51,main);color.addColorStop(1,dark);
  g.fillStyle=color;g.beginPath();g.moveTo(x-w,y+h*.17);
  g.bezierCurveTo(x-w*1.03,y-h*.48,x-w*.56,y-h*.87,x-w*.27,y-h*.71);
  g.bezierCurveTo(x-w*.16,y-h*1.16,x+w*.37,y-h*1.00,x+w*.52,y-h*.64);
  g.bezierCurveTo(x+w*.97,y-h*.77,x+w*1.05,y+h*.06,x+w*.81,y+h*.43);
  g.bezierCurveTo(x+w*.48,y+h*.91,x-w*.61,y+h*.96,x-w,y+h*.17);g.fill();
  for(let j=0;j<11;j++){
   const rr=hash(seed+iFloat(x,y,j)),xx=x+(rr-.5)*w*1.19,yy=y-h*.33+hash(rr*711)*h*.48;
   g.fillStyle=j%3?'#c8cc8741':'#3f664335';g.beginPath();g.ellipse(xx,yy,2+rr*3.1,1.1+rr*1.6,rr*2,0,tau);g.fill();
  }
 }
 cache.set(seed,a);return a;
}
const iFloat=(x,y,i)=>x*7.16+y+33.7*i;
export function drawYardTrees(g,s,basis,view){
 const b=s.model.look.bounds,[fx,fz]=basis;
 const candidates=[
  [b.l-3.6,b.a-2.3,4.8,1],[b.r+4.8,b.a-.9,4.2,2],
  [b.l-4.9,b.b-3.8,5.1,3],[b.r+5.3,b.b+.18,4.5,4],
  [b.l-7.7,b.a-2.1,4.1,5],[b.r+2.2,b.a-5.9,5.5,6]
 ];
 const trees=candidates.map(([x,z,h,seed])=>{
  const dx=x-s.x,dz=z-s.z,d=dx*fx+dz*fz,l=-dx*fz+dz*fx;
  return {d,l,h,seed};
 }).filter(t=>t.d>1.7).sort((a,b)=>b.d-a.d);
 for(const {d,l,h,seed} of trees){
  const k=view.focal/d,x=view.W*.5+l*k;
  const y=view.mid+view.eye*k,tall=k*h,w=tall*.82;
  if(x+w*.6<0||x-w*.6>view.W)continue;
  const shadow=g.createRadialGradient(x+w*.17,y,0,x+w*.17,y,w*.55);
  shadow.addColorStop(0,'#273c2260');shadow.addColorStop(1,'#263c2600');
  g.save();g.translate(x+w*.17,y);g.scale(1,.29);g.translate(-x-w*.17,-y);
  g.fillStyle=shadow;g.beginPath();g.ellipse(x+w*.17,y,w*.55,w*.48,0,0,tau);g.fill();g.restore();
  g.drawImage(treeSprite(seed),x-w*.5,y-tall,w,tall);
 }
}
