// The front page. It stays tiny: no 3D here. While you read, the big shared files are fetched so the first shift opens sooner.
import { NOTICE } from './notice.js';
document.getElementById('notice').innerHTML = NOTICE;
const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
let any = false;
for (const a of document.querySelectorAll('[data-join],[data-roam]')) {
  const role = a.dataset.join || a.dataset.roam, n = a.dataset.join && get('hometown-' + role); if (n?.[0]) { any = true; a.querySelector('em').textContent = `${n[0]} of ${n[1]} done`; }
  // Inside a preview frame one page can not always open another, so the service opens right here instead.
  if (!/(^|\.)jasongroce\.com$|\.github\.io$|^localhost$|^127\./.test(location.hostname)) a.onclick = async e => { e.preventDefault(); const c = document.createElement('link'); c.rel = 'stylesheet'; c.href = 'game.css'; await new Promise(r => { c.onload = c.onerror = r; document.head.append(c); }); document.querySelector('link[href="front.css"]').remove(); globalThis.hvCall = new URL(a.href).searchParams.get('call'); (await import('./boot.js')).start(role); };
}
if (any) document.getElementById('hello').textContent = 'Welcome back, volunteer.';
const net = navigator.connection;
if (!net?.saveData && !/2g/.test(net?.effectiveType || '')) addEventListener('load', () => setTimeout(() => { for (const f of ['three/three.core.js', 'three/three.module.js', 'people/body.data.json', 'people/motion.data.json', 'people/wear.data.json', 'data/terrain.json', 'data/kennard.json']) { const l = document.createElement('link'); l.rel = 'prefetch'; l.href = f; document.head.append(l); } }, 600));
