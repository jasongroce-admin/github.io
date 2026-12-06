import assert from 'node:assert/strict';
import test from 'node:test';
import {furnitureParts,slicePart,drawFurnitureVolume} from './furniture-volume.js';

test('furnished cottage artwork stays inside the existing gameplay cells',()=>{
 for(const kind of ['sofa','table','cabinet','bed','bookshelf']){
  const parts=furnitureParts(kind);
  assert.ok(parts.length>=7,kind);
  for(const p of parts){
   assert.ok(p.x1>=0&&p.x1<p.x2&&p.x2<=1,kind);
   assert.ok(p.z1>=0&&p.z1<p.z2&&p.z2<=1,kind);
   assert.ok(p.lo>=0&&p.lo<p.hi,kind);
  }
 }
 assert.equal(furnitureParts('boxes'),null);
});

test('sofa shell presents real side and near/far depth when turning around it',()=>{
 const shell=furnitureParts('sofa')[4];
 const end=slicePart(shell,5,8,8,8.5,-1,0),side=slicePart(shell,5,8,5.5,11,0,-1);
 assert.ok(end&&side);
 assert.equal(end.side,false);assert.equal(side.side,true);
 assert.ok(end.f>end.n&&side.f>side.n);
 assert.equal(slicePart(shell,5,8,8,9.1,-1,0),null);
 assert.equal(slicePart(shell,5,8,8,8.5,1,0),null);
});

test('couch art draws separate cushions and persists a coal shade after cooling',()=>{
 const draw=char=>{
  const fills=[];
  const g={fillRect(...args){fills.push([this.fillStyle,...args]);}};
  const view={x:7.8,z:8.31,eye:1.56,mid:289,H:600,focal:430,basis:[-1,0]};
  const hit={cell:{x:5,z:8,item:{kind:'sofa',lit:false,char}}};
  assert.equal(drawFurnitureVolume(g,hit,450,3,view,-1,0),true);
  assert.ok(fills.length>10);
  assert.ok(fills.every(row=>row.slice(1).every(Number.isFinite)));
  return fills;
 };
 assert.notDeepEqual(draw(0),draw(.63));
});

test('rounded cushions cut away their corners and the ceramic mug has a circular silhouette',()=>{
 const cushion=furnitureParts('sofa')[6];
 const mid=(cushion.z1+cushion.z2)*.5;
 const flat=slicePart(cushion,0,0,2,mid,-1,0);
 const bevel=slicePart(cushion,0,0,2,cushion.z1+.003,-1,0);
 assert.ok(flat&&bevel&&bevel.n>flat.n);
 assert.ok(bevel.curvature&&bevel.f<flat.f);
 const mug=furnitureParts('table').find(p=>p.material==='mug');
 const radial=(mug.z1+mug.z2)/2;
 const cyl=slicePart(mug,0,0,2,radial,-1,0);
 const edge=slicePart(mug,0,0,2,mug.z1+.002,-1,0);
 assert.ok(cyl&&edge&&edge.f-edge.n<(cyl.f-cyl.n)*.5);
 assert.equal(cyl.curvature.x,1);
});
