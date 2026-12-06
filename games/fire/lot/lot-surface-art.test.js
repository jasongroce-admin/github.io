import {test} from 'node:test';
import assert from 'node:assert/strict';
import {paintCottageMaterials} from './lot-surface-art.js';
import {FACES,cast,point as P,normal,sub} from './world.js';
import {SKINS,SECTIONS} from './structure.js';

function sample(f){
 const polys=[],lines=[];
 const uv=(face,u,v)=>{
  const [a,b]=face.v,d=face.v.at(-1);
  return P(a.x+(b.x-a.x)*u+(d.x-a.x)*v,a.y+(b.y-a.y)*u+(d.y-a.y)*v,a.z+(b.z-a.z)*u+(d.z-a.z)*v);
 };
 const [high,low]=f.id.startsWith('roof')?SKINS.sage.roof:SKINS.sage.wall;
 const fill=paintCottageMaterials(f,{skin:SKINS.sage,high,low,m:{x:0,y:0,k:85},grad:()=>high,poly:(pts)=>polys.push(pts),uv,
  line:(a,b)=>lines.push([a,b]),pr:p=>({x:p.x*10,y:-p.y*10+p.z*2}),circle:()=>{}});
 return {polys,lines,fill};
}
test('each cottage surface paints dimensional detail on its original model plane',()=>{
 for(const f of FACES){
  const {polys,lines,fill}=sample(f);
  assert.ok(typeof fill==='string');
  assert.ok(polys.length+lines.length>22,f.id);
  const [a,b,c]=f.v,ab=sub(b,a),ac=sub(c,a),n=P(ab.y*ac.z-ab.z*ac.y,ab.z*ac.x-ab.x*ac.z,ab.x*ac.y-ab.y*ac.x);
  for(const p of [...polys.flat(),...lines.flat()]){
   const d=sub(p,a);
   assert.ok(Math.abs(d.x*n.x+d.y*n.y+d.z*n.z)<1e-7,'ornament left '+f.id);
  }
 }
});
test('decorative roof courses leave heat targets on exactly the same pike ray',()=>{
 const roof=FACES.find(f=>f.id==='roof-east');
 sample(roof);
 for(const z of SECTIONS.filter(z=>z.surface==='roof-east')){
  const eye=P(z.p.x+.9,z.p.y+1.55,z.p.z+.1),h=cast(eye,normal(sub(z.p,eye)));
  assert.equal(h?.surface,'roof-east');assert.ok(Math.hypot(h.p.x-z.p.x,h.p.y-z.p.y,h.p.z-z.p.z)<1e-8);
 }
});
