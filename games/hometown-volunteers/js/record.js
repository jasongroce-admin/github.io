// What the player has done, added up across every shift and all three services, for the file on the police computer.
// The rest of the game keeps its own books (calls finished, gnomes, pets). This only keeps what used to be forgotten.
const KEY = 'hv-record', ZERO = { calls: 0, met: 0, helped: 0, crashes: 0, water: 0, stops: 0, right: 0, svc: {} };
const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return { ...ZERO, ...v, svc: { ...v?.svc } }; } catch { return { ...ZERO, svc: {} }; } }, save = r => { try { localStorage.setItem(KEY, JSON.stringify(r)); } catch { } };
/** Adds this call or shift to the books, once. done: it was finished, not walked away from. */
export function tally(G, done) {
  const s = G.stats, L = (G.pd?.shift?.stops || []).filter(q => !q.booked), r = read(); if (done) r.calls++;
  if (s && !s.booked) { s.booked = 1; for (const k of ['met', 'helped', 'crashes', 'water']) r[k] += Math.round(s[k] || 0); }
  for (const q of L) { q.booked = 1; r.stops++; if (q.ok) r.right++; } if (done || s || L.length) save(r);
}
/** How many of a service's calls are finished. Each service only knows its own list, so it is written down when seen. */
export function count(role, n, of) { const r = read(); r.svc[role] = [n, of]; save(r); }
/** The books, with the shift going on right now added in but not saved yet. */
export function totals(G) {
  const r = read(), s = G.stats, L = (G.pd?.shift?.stops || []).filter(q => !q.booked); if (s && !s.booked) for (const k of ['met', 'helped', 'crashes', 'water']) r[k] += Math.round(s[k] || 0);
  r.stops += L.length; r.right += L.filter(q => q.ok).length; return r;
}
