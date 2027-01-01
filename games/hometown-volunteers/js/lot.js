// The lot at the Kennard Apartments and the alley that joins it to Main Street. Both are paved, and the alley is as wide as
// North Vine. Only the yard behind the building is gravel, up to the parking pad at the back. Traced from an overhead view.
import * as THREE from 'three';
import { inPoly } from './util.js';

const OUT = [[-129.7,-253.1],[-129.4,-285.8],[-129,-294.1],[-117.4,-305.9],[-107.8,-314.9],[-93,-326.6],[-79.3,-336.4],[-80.4,-340.8],[-83.4,-344.6],[-83.4,-354.8],[-54.2,-354.7],[-54.3,-343.8],[-66.8,-332.4],[-67.6,-329.7],[-68.2,-301.3],[-120.6,-254.2],[-121,-253]];
const GRASS = [[[-80.5,-319.5],[-76.7,-321.2],[-75.8,-319.5],[-75.8,-314.9],[-77.7,-313.3]],[[-76,-311.6],[-76,-303.8],[-77.2,-302.7],[-81.3,-307]],[[-120.5,-284.4],[-114.8,-280.1],[-120.4,-275.4]],[[-120.3,-274.1],[-116,-270.1],[-119.8,-266.7],[-120.6,-267.2]]];
const MID = [[-120.1,-274.7],[-76,-313]], GRAVEL = [[-136.3,-384.6],[-128.8,-387.5],[-117,-391.4],[-108.5,-391.4],[-106.4,-380.3],[-102.7,-371.6],[-102,-359],[-97.4,-354.3],[-90.6,-351.5],[-82.9,-350.1],[-82.9,-344.6],[-88.4,-345.7],[-102.8,-345.5],[-108.7,-340.1],[-112.7,-342.9],[-118.7,-351.2],[-122.5,-356.4],[-130,-358.4],[-136.4,-358]], PAD = [[-152.1,-384.5],[-136,-384.4],[-136.1,-356.8],[-152.2,-356.9]], SLAB = [[-152.4,-398.9],[-128.7,-399.4],[-128.8,-387.9],[-152.4,-387.7]], PATH = [[-137.8,-356.8],[-137.2,-346.6],[-140.4,-338.3]];
const WAY = [[-126.6, -259.4], [-125.2, -280.3], [-122.7, -291.3], [-78.6, -328.9], [-65.6, -343.1], [-58, -349.3], [0.4, -350.2]], WALK = [[-130.5, -262], [-130.3, -285.9], [-129.9, -294.6], [-118.1, -306.6], [-108.5, -315.7], [-93.7, -327.5], [-80.6, -336.9]], WIDE = 8.5;

export function prepare(data) {
  if (!data.roads.some(r => r.id === 'r40')) return data; data.roads = data.roads.filter(r => !['r38', 'r39', 'r40'].includes(r.id)); data.roads.push({ id: 'rlot', kind: 'street', width: WIDE, name: 'N Vine St', lot: true, pts: WAY });
  const P = data.features?.parking, i = P ? P.findIndex(p => inPoly(p.poly, -100, -300)) : -1; if (i >= 0) P[i] = { poly: OUT, holes: GRASS, lot: true }; return data;
}
// Firm ground under a wheel, where no street's own width covers it.
export const paved = (x, z) => x > -131 && x < -54 && z > -355 && z < -253 && inPoly(OUT, x, z) && !GRASS.some(p => inPoly(p, x, z));
// What the road builder adds here: the alley, the painted stalls, the islands' kerbs and the walk along the building.
export function draw(ribbon, geo) {
  geo.paved.push(ribbon([[-57, -349.3], [0.4, -350.2]], 0, WIDE, .034, 5)); const [a, b] = MID, l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-d[1], d[0]], at = (t, s) => [a[0] + d[0] * t + n[0] * s, a[1] + d[1] * t + n[1] * s], line = (p, q) => geo.white.push(ribbon([p, q], 0, .1, .05, 1));
  line(at(4.4, 0), at(l - 4.2, 0)); for (const s of [-1, 1]) for (let t = 6.4; t < l - 5; t += 2.75) { const e = at(t, s * 5.4); if (paved(...e) && paved(...at(t, s * 2.6))) line(at(t, 0), e); }
  for (const P of GRASS) geo.conc.push(ribbon([...P, P[0]], 0, .16, .07, 3)); geo.conc.push(ribbon(WALK, 0, 1.5, .05, 3));
}
export function slabs(T) { T.slabs.push({ kind: 'gravel', poly: GRAVEL }, { kind: 'conc', poly: PAD }, { kind: 'conc', poly: SLAB }); for (let i = 1; i < PATH.length; i++) { const a = PATH[i - 1], b = PATH[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = -(b[1] - a[1]) / l * .65, z = (b[0] - a[0]) / l * .65; T.slabs.push({ kind: 'conc', poly: [[a[0] + x, a[1] + z], [b[0] + x, b[1] + z], [b[0] - x, b[1] - z], [a[0] - x, a[1] - z]] }); } }
export const holes = (shape, p) => { for (const h of p.holes || []) shape.holes.push(new THREE.Path(h.map(q => new THREE.Vector2(q[0], -q[1])))); return shape; };
