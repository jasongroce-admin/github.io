// Only these locally confirmed points join the street graph. No proximity
// joins to driveways, paths, parcels or other lanes.
const ties={
  A1:{0:'W Plum St',3:'N Main St'},
  A2:{0:'N Vine St',4:'N Main St',5:'N East St'},
  A3:{0:'W Broad St'},
  A4:{0:'E Broad St'},
  A5:{1:'S Main St',3:'S Vine St'},
  A6:{0:'S Rosewood St',4:'S Vine St'},
  A7:{0:'S Rosewood St',2:'S Vine St'},
  A8:{0:'S Vine St',2:'S Main St'},
  A9:{0:'S Vine St',1:'S Main St',2:'S Hinshaw St'},
};
export function withAlleys(base,source){
  const map=structuredClone(base),{roads,nodes,links}=map;
  const aliases=new Map();
  const add=p=>{nodes.push(p);return nodes.length-1;};
  function streetNode(p,name){
    let hit=null;
    for(let i=0;i<links.length;i++){
      const [a,b,k]=links[i];if(roads[k].name!==name)continue;
      const u=nodes[a],v=nodes[b],dx=v[0]-u[0],dy=v[1]-u[1];
      const t=Math.max(0,Math.min(1,((p[0]-u[0])*dx+(p[1]-u[1])*dy)/(dx*dx+dy*dy)));
      const point=[u[0]+t*dx,u[1]+t*dy],d=Math.hypot(p[0]-point[0],p[1]-point[1]);
      if(!hit||d<hit.d)hit={i,a,b,k,point,d};
    }
    if(!hit||hit.d>5.5)throw Error('Review alley junction with '+name);
    const {i,a,b,k,point}=hit;
    if(Math.hypot(point[0]-nodes[a][0],point[1]-nodes[a][1])<.7)return a;
    if(Math.hypot(point[0]-nodes[b][0],point[1]-nodes[b][1])<.7)return b;
    const n=add(point);
    links.splice(i,1,[a,n,k],[n,b,k]);
    let inserted=false;
    for(const path of roads[k].paths)for(let j=1;j<path.length;j++){
      if((path[j-1]===a&&path[j]===b)||(path[j-1]===b&&path[j]===a)){
        path.splice(j,0,n);inserted=true;break;
      }
    }
    if(!inserted)throw Error('Missing road path for '+name);
    return n;
  }
  for(const a of source)for(const [index,name] of Object.entries(ties[a.k]??{})){
    const p=a.path[index],key=p.join(',');
    if(!aliases.has(key))aliases.set(key,streetNode(p,name));
  }
  for(const a of source){
    const k=roads.length;
    const ids=a.path.map(p=>{
      const key=p.join(',');
      if(!aliases.has(key))aliases.set(key,add(p));
      return aliases.get(key);
    }).filter((v,i,seq)=>i===0||v!==seq[i-1]);
    roads.push({name:'Alley '+a.k,major:false,alley:true,surface:a.surface,paths:[ids]});
    for(let i=1;i<ids.length;i++)links.push([ids[i-1],ids[i],k]);
  }
  return map;
}
