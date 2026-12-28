// Keeping the game small enough for a phone, and getting back up if the phone closes it anyway.
// A phone browser gives a page no warning: the page is just gone and loads again. So the game leaves itself a note while
// you play. If it finds the note at the next start, it was closed in the middle, and it comes back lighter.
import { LITE } from './util.js';

const KEY = 'hv-run', LV = 'hv-light', get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { } };
const last = get(KEY), crashed = LITE && !!last && Date.now() - last.t < 9e5; set(KEY, null);
export const level = LITE ? Math.min(3, (get(LV) || 0) + (crashed ? 1 : 0)) : 0; if (crashed) set(LV, level);
const WHERE = { drive: 'while you were driving', foot: 'while you were out of the truck', card: 'during a handoff', report: 'at the report', menu: 'at the menu' };

// Largest picture handed to the graphics chip. Shadows are not touched by this, they have their own size.
export function cap(R) { if (LITE) R.capabilities.maxTextureSize = Math.min(R.capabilities.maxTextureSize, level ? 512 : 1024); }

// The shapes of streets, lawns and parked cars never change. Once the graphics chip has its copy, the page's own copy can go.
const drop = function () { this.array = NONE; }, NONE = new Float32Array(0);
export function slim(roots) {
  if (!LITE) return; for (const r of roots) r.traverse(m => { if (!m.isMesh || m.isSkinnedMesh || m.isInstancedMesh) return; const g = m.geometry; if (g.userData.slim || Object.keys(g.morphAttributes).length) return; g.userData.slim = 1; if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingBox) g.computeBoundingBox(); for (const a of [...Object.values(g.attributes), g.index]) if (a && !a.isInterleavedBufferAttribute && !a.isInstancedBufferAttribute && a.usage === 35044) a.onUpload(drop); });
}

export function watch(G) {
  const cv = G.renderer.domElement; let t = 0; const mark = () => { const on = !document.hidden && G.state !== 'load' && G.state !== 'menu'; set(KEY, on ? { s: G.state, c: G.call?.def?.name || '', t: Date.now() } : null); };
  G.keepNote = dt => { t -= dt; if (t > 0) return; t = 3; mark(); }; if (LITE) { document.addEventListener('visibilitychange', mark); addEventListener('pagehide', () => set(KEY, null)); }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (LITE) set(LV, Math.min(3, level + 1)); set(KEY, null); const d = document.createElement('div'); d.id = 'lost'; d.innerHTML = '<div><h1>The picture stopped</h1><p>Your device ran low on graphics memory. Load the game again and it will run lighter.</p><button class="main">Load again</button></div>'; d.querySelector('button').onclick = () => location.reload(); document.body.append(d); });
  const el = document.getElementById('lightNote'); if (el && (crashed || level)) { el.hidden = false; el.firstElementChild.textContent = crashed ? `The game closed by itself ${WHERE[last.s] || 'last time'}. It is running lighter now.` : 'Running in the lighter setting for this device.'; el.lastElementChild.onclick = () => { set(LV, null); set(KEY, null); location.reload(); }; }
}
