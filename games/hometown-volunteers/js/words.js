// Cuts what somebody says into sentences and gives each one a name for its recording. Used by the game and by voices/make.
const DROP = /\([^)]*\)|\[|\]/g; // stage directions in brackets are not spoken
// written short, said long: N Main St, plates, 17-1, .082, 1.7
const WAY = { N: 'North', S: 'South', E: 'East', W: 'West' };
export const spell = t => (t || '').replace(/\b([NSEW]) (?=[A-Z][a-z])/g, (m, a) => WAY[a] + ' ').replace(/\b(\d{2,3}) ([NSEW])\b(?! [A-Z]\b)/g, (m, n, a) => n + ' ' + WAY[a]).replace(/(?<=[a-z] )St\b(?!\.? [A-Z][a-z]+ (is|was)\b)/g, 'Street').replace(/(?<=[a-z] )Dr\b/g, 'Drive').replace(/(?<=[a-z] )Ct\b/g, 'Court').replace(/(?<=[a-z] )Rd\b/g, 'Road')
  .replace(/\b(\d)(\d)(\d) ([A-Z])([A-Z])([A-Z])\b/g, '$1 $2 $3 $4 $5 $6').replace(/(plate starts )(\d)(\d)(\d)/g, '$1$2 $3 $4').replace(/\b(P|C|K|M)-(\d)\b/g, '$1 $2').replace(/\b17-(\d)\b/g, '17 $1').replace(/(^|\s)\.(\d)(\d)(\d)\b/g, '$1point $2 $3 $4').replace(/(\d)\.(\d)/g, '$1 point $2').replace(/(\d),(\d{3})/g, '$1$2');
export const sentences = t => spell(t).replace(DROP, ' ').replace(/[“”"]/g, '').replace(/\s+/g, ' ').trim().split(/(?<=[a-z0-9’\u0001A-Z][.!?…]+)\s+(?=[^a-z\s])/).map(s => s.trim()).filter(s => /[A-Za-z0-9\u0001]/.test(s));
export const plain = s => s.toLowerCase().replace(/[’‘']/g, "'").replace(/[^a-z0-9'%/\u0001]+/g, ' ').replace(/(^|\s)'+|'+(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
// a short, steady name for a sentence
export function mark(s) { let a = 2166136261, b = 5381; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b, 33) ^ c; } return ((a >>> 0).toString(36).padStart(7, '0') + (b >>> 0).toString(36).padStart(7, '0')).slice(0, 12); }
// The recordings that together say a sentence: the whole thing if there is one, or the longest pieces that fit. has(name) says if one exists.
export function pieces(s, has) {
  const k = plain(s), m = mark(k); if (has(m)) return [m]; const W = k.split(' '), n = W.length, best = Array(n + 1).fill(null); best[n] = []; for (let i = n - 1; i >= 0; i--) for (let j = Math.min(n, i + 40); j > i; j--) { if (!best[j] || best[i] && best[i].length <= best[j].length + 1) continue; const q = mark(W.slice(i, j).join(' ')); if (has(q)) best[i] = [q, ...best[j]]; } return best[0];
}
