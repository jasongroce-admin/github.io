// The title pictures: still scenes from the game, in a new order every visit, changing by themselves.
// A plain script on purpose. It runs while the page is still arriving, so the first picture is asked for before anything else.
// Each picture comes in four files: w and ws are wide (computer), t and ts are tall (phone). The s ones are for small screens.
(() => {
  const PICS = { 'house-fire': 'fire', engine: 'fire', shed: 'fire', barn: 'fire', crew: 'fire', 'foot-chase': 'police', 'main-street': 'police', 'wet-road': 'police', patrol: 'police', cpr: 'ems', rescue: 'ems', medic: 'ems', station: 'fire police ems' };
  const STAY = 8000, FADE = 800, KEY = 'hv-still'; let box, deck = [], all = [], now, timer, shape, turn = 0;
  const tall = () => innerWidth / innerHeight < .95, small = () => navigator.connection?.saveData || (tall() ? innerWidth * Math.min(devicePixelRatio || 1, 3) <= 760 : Math.max(innerWidth, innerHeight * 16 / 9) * Math.min(devicePixelRatio || 1, 2) <= 1320);
  const url = n => `img/title/${n}-${tall() ? 't' : 'w'}${small() ? 's' : ''}.webp`;
  // Every picture gets its turn before one comes back, and never the same one twice in a row.
  const deal = () => { if (!deck.length) { deck = all.slice(); for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; } if (deck.length > 1 && deck.at(-1) === now) deck.unshift(deck.pop()); } return deck.pop(); };
  const seen = () => box && !document.hidden && getComputedStyle(box).display !== 'none';
  function put(name, tries = 3) {
    const mine = ++turn, img = new Image(), first = !box.firstChild; img.alt = ''; img.decoding = 'async'; img.fetchPriority = first ? 'high' : 'low'; if (first) { img.className = 'on'; box.append(img); } // the first one shows as it arrives
    const on = () => { if (mine !== turn) { if (!first) img.remove(); return; } now = name; try { sessionStorage.setItem(KEY, name); } catch { } if (!first) { box.append(img); img.getBoundingClientRect(); img.className = 'on'; } setTimeout(() => { if (mine === turn) for (const o of [...box.children]) if (o !== img) o.remove(); }, FADE + 100); next(); };
    img.onload = () => img.decode ? img.decode().then(on, on) : on(); img.onerror = () => { if (first) img.remove(); if (mine === turn) tries ? put(deal(), tries - 1) : next(); }; img.src = url(name);
  }
  function next() { clearTimeout(timer); if (all.length < 2 || matchMedia('(prefers-reduced-motion:reduce)').matches) return; timer = setTimeout(() => seen() ? put(deal()) : next(), STAY); }
  window.STILLS = { start(role) { box = document.getElementById('still'); if (!box) return; box.replaceChildren(); all = Object.keys(PICS).filter(n => role === 'all' || PICS[n].includes(role)); deck = []; try { now = sessionStorage.getItem(KEY); } catch { } shape = tall(); put(deal()); } };
  addEventListener('resize', () => { if (now && shape !== tall()) { shape = tall(); if (box?.isConnected) put(now); } });
  STILLS.start(document.body.dataset.service || 'all');
})();
