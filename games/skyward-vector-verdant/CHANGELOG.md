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

### Orientation follow-up

- Phones stay in map mode in either orientation. Rotating releases any
  active gestures without pausing, preserves the chosen hand layout, and
  reflows controls into the new safe area. Landscape adds quiet wooded
  flanks around the unstretched playfield. Desktop fullscreen uses the
  same full-width map and keeps mouse/keyboard play.
- Verified a continuous flight through 390×844 → 844×390 → 390×844 in
  Chrome with the stick on the right throughout. Fullscreen was verified
  at a 1363×936 desktop viewport and could be exited back to normal view.
- Roll back this follow-up first if restoring the initial touch layout.

## 2026-12-05 · Desktop full-screen default

- Verdant now opens in the full-width map layout. Begin Flight requests native
  fullscreen on desktop where allowed; restricted browsers keep the full-width
  viewport. Small Window restores the original sidebars without restarting the
  flight. It can also be selected before starting. New page loads default to
  the map view again. Mobile remains full-width by default.
- Verified default start, changing modes mid-flight, Small Window before
  launch, pause/resume, reload, and the unchanged mobile layout in Chrome.
  All 23 automated tests pass. Arcade gameplay and production are unchanged.
- Roll back only this commit to restore the prior desktop launch behavior.

## 2026-12-05 · More forgiving first boss

- For Arcade and Relaxed, the fortress moves between short stops instead of
  continuously weaving, and fires less often with a visible warning pulse.
  Arcade takes 8 confirmed bomb hits, Relaxed 6. Veteran retains its original
  movement, volley rate, bomb tolerance, and health.
- A dashed reactor ring and an in-range sight/HUD cue show the effective bomb
  target. A confirmed reactor hit has an audio cue when sound is enabled.
  Air fire and other targets are unchanged.
- Verified the guide in Chrome; 26 tests pass, including a full Arcade clear
  with 800 ms changes of rough steering targets, off-center hit tolerance, and
  Veteran health. Revert this Stage commit to restore the original balance.

## 2026-12-11 · Fortress practice

- Added an optional Practice Fortress launch that skips the approach and escorts.
  It keeps the chosen difficulty, the actual fortress behavior and the ordinary
  bomb controls. Retry restores the same drill immediately.
- The boss HUD shows confirmed bomb hits remaining. Practice neither changes
  campaign unlocks nor adds to the saved best score.
- Changed only the separate Verdant build. To roll back, revert this Stage
  commit without resetting Stage or touching Arcade or Main.

## 2026-12-11 · Wide valley

- Replaced mirrored or stretched side crops with one original painted panorama:
  a forest trail on the left, a single winding river, and broad meadow and stone
  bluffs on the right. Terrain scrolls at a fixed world scale; a short blended
  join aligns the river, and very wide displays have seeded terrain beyond the
  painting instead of repeated image strips.
- Wide views grant up to 82 extra world units per side. The original mission
  corridor, enemies, bomb sight, and pace do not change. Narrow portrait and
  Small Window retain their original flight bounds; rotating clamps the player
  back in view without resetting the encounter.
- Roll back by reverting the Verdant changes only. Arcade and Main are unchanged.

## 2026-12-11 · Canyon and Frostline campaign (Stage)

- The original forest approach remains first. Copper Canyon has crossing
  skimmers, bombable moving convoys, and a gate with alternating salvos.
- Frostline Pass has shield supplies, triple-shot ground sentries, and tenders
  that release small drones if not intercepted. Its relay changes between a
  vulnerable gold reactor and a blue shield, with matching aim instructions.
- Two original wide terrain paintings preserve the wide flight view. Full
  campaign clears unlock sectors on this device, retain score/equipment and
  replenish the starting fleet between sectors. The existing save key remains.
- Open with `?preview=1` to pick any sector without touching campaign scores or
  unlocks. Practice Boss skips the approach in the selected sector.
- Roll back only this Stage commit. No change to the Arcade folder, Patrol, or Main.
