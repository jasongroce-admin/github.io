// Small frame-time overlay. F3 or ?fps=1. For checking stutter, not a hardware benchmark.
const WANT_FPS = new URLSearchParams(location.search).has('fps');
export function installFps(G) {
  const want = WANT_FPS;
  const el = document.createElement('div');
  el.id = 'fpsBox';
  el.hidden = !want;
  el.setAttribute('aria-live', 'off');
  document.body.append(el);
  const samples = [];
  let last = performance.now();
  G.fpsOn = want;
  G.fpsTick = now => {
    const dt = now - last; last = now;
    if (dt > 0 && dt < 5000) samples.push({ t: now, dt });
    while (samples.length && now - samples[0].t > 10000) samples.shift();
    if (!G.fpsOn) return;
    const recent = samples.slice(-120).map(s => s.dt);
    if (!recent.length) return;
    const avg = recent.reduce((a, b) => a + b, 0) / recent.length;
    const sorted = recent.slice().sort((a, b) => b - a);
    const n = Math.max(1, Math.ceil(sorted.length * 0.01));
    const low = 1000 / (sorted.slice(0, n).reduce((a, b) => a + b, 0) / n);
    const worst = Math.max(...samples.map(s => s.dt));
    el.hidden = false;
    el.textContent = `${(1000 / avg).toFixed(0)} fps  ${avg.toFixed(1)} ms  1% low ${low.toFixed(0)}  worst 10s ${worst.toFixed(0)} ms  ${G.gfxTier || ''}`;
  };
  addEventListener('keydown', e => {
    if (e.code !== 'F3') return;
    e.preventDefault();
    G.fpsOn = !G.fpsOn;
    el.hidden = !G.fpsOn;
  });
}

export function watchStutter(G, onDrop) {
  let bad = 0, last = performance.now(), stepped = false, warm = 0;
  G.stutterTick = now => {
    if (stepped || !G.ready || G.state === 'menu' || G.state === 'load' || G.state === 'pause') { last = now; return; }
    const dt = now - last; last = now;
    warm += dt;
    if (warm < 5000) return;
    if (dt > 25) bad += dt; else bad = Math.max(0, bad - dt * 0.35);
    if (bad > 4000) { stepped = true; onDrop(); }
  };
}
