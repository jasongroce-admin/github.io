# Verdant change and rollback record

## 2026-12-05 · Stage flight test

- Baseline: acf8f2d6cb15e04afd1217bce8e950d2da0fa0cb on Stage. Its file tree is the
  published f58d68099cf7597d0d214484a33b129f76fcac21 release.
- Separate archive presentation commit: c4dbacf2b6f2b45ddbf4c242b0277d48fbb21297.
- Added: games/skyward-vector-verdant, a separate single-sector edition with its
  own storage key. New original illustrated terrain and sprite atlas, directional shadows, soft
  banking, fractional scrolling, and a two-tone bomb sight.
- Changed: games/index.html lists both games, and the original
  games/skyward-vector/index.html displays the Skyward Vector Arcade name.
  The original URL, gameplay files, save key, and six-sector campaign remain.
- Verified: 19 automated tests covering the original campaign, first-sector
  combat parity and Verdant's boss finish; played in a desktop browser and
  checked the 390-pixel layout and its controls. No physical-phone FPS claim.
- To roll back Verdant, revert its commit as a new Stage commit after checking
  for later changes to the same paths. This keeps the Arcade archive. Revert
  the earlier presentation commit only if also undoing the rename. Do not reset Main or
  change GitHub Pages. Original Arcade saves do not need migration.

## 2026-12-05 · Mobile flight controls

- Baseline: Verdant Stage commit 5f667e1ee88c94c769cd0c229f3ff778e6069c6a.
- A full-viewport map is the phone default; start, pause and settings are bottom
  sheets and close during flight. Fullscreen can be selected on desktop or
  mobile. If browser fullscreen is unavailable, the map fills the available
  viewport. Flight physics and the original campaign remain unchanged.
- Added a swappable, saved thumbstick and separate Fire/Bomb controls. Their
  pointer IDs are tracked independently, and brief taps survive a frame gap
  or short weapon cooldown. Cancel, blur and menu transitions clear inputs.
- Verified 23 deterministic tests, including quick taps and concurrent input;
  tested start, weapons, pause, hand switch and fullscreen in Chrome, including
  a 390×844 layout. Physical iPhone and Android input not yet verified.
- To roll back, revert only the mobile-controls commit on Stage. This leaves
  the illustrated Verdant test flight and Arcade archive unchanged.
