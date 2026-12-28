// The practice lot south of town.
import * as THREE from 'three';
import { Incident } from './incident.js';
import { Kit } from './models.js';
export function atDrill(G, opt) { const [x, z] = G.town.drill, B = G.town.buildings.find(b => b.scene === 'drill'); G.setIncident(new Incident(G, B, { seed: 5, drill: true, wind: [.6, .3], ...opt })); G.inc.neighbor.root.visible = G.inc.victim.root.visible = false; G.inc.victim.state = 'none'; G.inc.victim.ghost?.(false); G.eng.place(x - 9, z + 15, Math.PI / 2 + .25); G.eng.lights = true; G.eng.siren = false; G.dest = null; G.route = null; G.stepOff(false); const p = [x + 1, z + 17]; G.me.place(p[0], p[1], Math.PI); G.yaw = Math.PI; G.pitch = -.05; G.tankFree = true; for (const s of [-12.5, 12.5]) for (const d of [5, 21]) cone(G, x + s, z + d); return [x, z, B]; }
export function cone(G, x, z) { const q = new Kit(); q.cyl('amber', .03, .15, .55, 0, .3, 0, 0, 0, 20); q.box('amber', .38, .035, .38, 0, .02, 0, .01); q.cyl('white', .078, .105, .12, 0, .33, 0, 0, 0, 20); const o = q.build(); o.position.set(x, 0, z); G.prop(o); }
