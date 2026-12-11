// Screen intervals were collected from actual nearest geometry rays.
export function addVisibleFireStrip(runs,x,w){
 const prev=runs.at(-1);
 if(prev&&x<=prev.right+.01)prev.right=Math.max(prev.right,x+w);
 else runs.push({left:x,right:x+w});
}
export function clipFireToStrips(g,runs,height,draw){
 if(!runs?.length)return;
 g.save();g.beginPath();
 for(const {left,right} of runs)g.rect(left,0,right-left,height);
 g.clip();
 try{draw();}finally{g.restore();}
}
