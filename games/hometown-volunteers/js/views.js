// Where you look from, on foot and behind the wheel. A tap of V goes to the next view, holding V opens the round menu,
// and a line at the bottom right always says which view you are in. On a phone the View button opens the menu.
const I = p => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const EYE = I('<path d="M4 24c5-9 12-13 20-13s15 4 20 13c-5 9-12 13-20 13S9 33 4 24z"/><circle cx="24" cy="24" r="6"/>'), CAR = 'M4 31v-7l5-2 5-8h15l6 8 7 2v7z', WHEELS = '<circle cx="13" cy="32" r="4"/><circle cx="34" cy="32" r="4"/>';
const FOOT = [
  { id: 'near', name: 'Over the shoulder', tag: 'Shoulder', does: 'Close behind you', icon: I('<circle cx="19" cy="15" r="7"/><path d="M6 42c0-11 5-16 13-16s13 5 13 16M36 10l6 5-6 5"/>') },
  { id: 'eyes', name: 'First person', tag: 'First person', does: 'Through your own eyes', icon: EYE },
  { id: 'far', name: 'Farther back', tag: 'Farther back', does: 'See yourself and what is around you', icon: I('<circle cx="24" cy="17" r="4"/><path d="M17 34c0-7 2-10 7-10s7 3 7 10M5 13V5h8M35 5h8v8M43 35v8h-8M13 43H5v-8"/>') }];
const DRIVE = [
  { id: 'near', name: 'Behind', tag: 'Behind', does: 'Follow close behind', icon: I(`<path d="${CAR}"/>${WHEELS}`) },
  { id: 'eyes', name: 'Driver’s seat', tag: 'Driver’s seat', does: 'Look out through the windshield', icon: I('<circle cx="24" cy="24" r="17"/><circle cx="24" cy="24" r="5"/><path d="M7 22l12 1M41 22l-12 1M24 29v12"/>') },
  { id: 'far', name: 'Farther back', tag: 'Farther back', does: 'Higher up, to see more of the road', icon: I(`<g transform="translate(12 13) scale(.5)"><path d="${CAR}" stroke-width="5"/></g><path d="M5 13V5h8M35 5h8v8M43 35v8h-8M13 43H5v-8"/>`) }];
const HOLD = .28; // seconds before a press counts as holding

export class Views {
  constructor(G) {
    this.G = G; this.now = { foot: 'near', drive: 'near' }; this.mine = { ...this.now }; this.back = { ...this.now }; this.menu = { item: v => v, num: (kit, v) => kit.indexOf(v) + 1, now: () => this.item(), pick: v => this.pick(v) };
    // A lesson can ask for your own eyes and give the view back after. Only what you pick yourself is kept for the next call.
    const share = (key, mode, eyes) => Object.defineProperty(G, key, { get: () => (this.now[mode] === 'eyes') === eyes, set: on => { if (on === eyes) this.now[mode] = 'eyes'; else if (this.now[mode] === 'eyes') this.now[mode] = this.back[mode]; } }); share('view3', 'foot', false); share('cab', 'drive', true);
  }
  mode() { const G = this.G, s = G.state === 'pause' ? G.was : G.state; return s === 'drive' ? 'drive' : 'foot'; }
  list() { return this.mode() === 'drive' ? DRIVE : FOOT; }
  item() { return this.list().find(v => v.id === this.now[this.mode()]); }
  get far() { return this.now[this.G.state === 'drive' ? 'drive' : 'foot'] === 'far'; }
  tight() { const G = this.G; return this.mode() === 'foot' && G.view3 && !!G.tight; }
  reset(first) { this.out = null; if (first) this.mine.foot = 'eyes'; this.now = { ...this.mine }; }
  // Through a door you look through your own eyes, and back outside the view is the one you had. A view picked inside
  // holds until you leave.
  indoors(on) {
    if (on && !this.out) { this.out = [this.now.foot, this.back.foot]; this.now.foot = 'eyes'; } else if (!on && this.out) { [this.now.foot, this.back.foot] = this.out; this.out = null; }
  }
  pick(v) {
    const m = this.mode(), G = this.G; this.now[m] = v.id; if (m !== 'foot' || !this.out) this.mine[m] = v.id; if (v.id !== 'eyes') this.back[m] = v.id; this.at = G.time; G.sound.tone(520, .05, 0, .06, 'triangle');
    if (this.tight()) G.hint('It is too tight here to see yourself. The view opens up again as soon as there is room.', 5);
  }
  // In a tight spot you already see through your own eyes, so first person is passed over. Otherwise a press there would
  // seem to do nothing, and then leave you in first person once you were back outside.
  next() { const L = this.list(); let i = L.indexOf(this.item()); do i = (i + 1) % L.length; while (this.tight() && L[i].id === 'eyes'); this.pick(L[i]); }
  open() { this.G.wheel.show(this.list(), this.menu); }
  // True when the keys were for the view menu, so nothing else should use them.
  keys(I) {
    const G = this.G, W = G.wheel, down = !!I.k.KeyV; if ('sfst' in document.body.dataset || G.pd.talk || G.fading) { this.t0 = null; return false; }
    if (W.open && W.menu === this.menu) {
      for (let i = 0; i < 3; i++) if (I.hit('tool' + i)) { W.point(i); W.close(true); this.held = false; return true; }
      if (I.hit('wheelno') || I.hit('views')) W.close(false); else if (I.hit('wheelup') || this.held && !down || I.hit('view')) W.close(true); if (!W.open) this.held = false; return true;
    }
    if (W.open) return false; if (I.hit('views')) { this.held = false; this.open(); return true; }
    if (I.hit('view')) { this.t0 = performance.now(); } if (this.t0 == null) return false;
    if (!down) { this.t0 = null; this.next(); } else if (performance.now() - this.t0 > HOLD * 1000) { this.t0 = null; this.held = true; this.open(); return true; } return false;
  }
  // The line on screen, the phone button and the pause button.
  hud(touch) {
    const v = this.item(), t = this.tight(), h = touch ? `View<small>${v.name}</small>` : `${v.icon}<div><b>View: ${v.name}</b><small>${t ? 'Tight spot. It opens up when there is room' : '<kbd>V</kbd> next view, hold <kbd>V</kbd> for the menu'}</small></div>`, e = document.getElementById(touch ? 'viewBtn' : 'viewTag'); if (this.html !== h) { this.html = h; e.innerHTML = h; } e.classList.toggle('ping', this.G.time - (this.at ?? -9) < .8);
  }
  label() { return 'View: ' + this.item().name; }
}
