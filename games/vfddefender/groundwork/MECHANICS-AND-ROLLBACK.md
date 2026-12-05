# VFD Defender: Cottage art test

December 5, 2026. Stage-only A/B preview for **Cottage Front Fire 1**. The
original game file is byte-identical to the live version (Git blob
2cf6d3bc1136e07c850a9227c7deae9e0880ae95). The comparison loads that game and
swaps only drawing functions. Classic and Groundwork-style switch the look
in the same live call without restarting the fire, score, or clock.

## Mechanics mapped before changing the art

- The original 1200×600 logical canvas has a side view, not Verdant's top-down
  camera. The engine lane is at y=525, the tanker lane at y=575, and the thin
  road strip marks engine reach. Level 1 uses the right-side engine approach;
  use the original left/right limits, scale, and hose attachment point.
- Rank selection opens the game’s story, then dispatch, then Let's Roll.
  Dispatch, the first-call guide, truck entrance and control-availability
  checks remain in the original loop. Tutorial controls stop spraying while
  the guide is open; the observed tanker clock can continue after dispatch has
  been dismissed. Do not assume a visual pause freezes every timer.
- The cottage and oak use model-defined burn zones, not the painted flames or
  the replacement image alpha. Existing sprite fitting and alpha bounds are
  still used by the game when it computes hit areas, the roof and porch,
  and actor positioning. Only the final draw uses the new atlas.
- Short nozzle aim is wider and shorter; aim farther for a tight, longer
  stream. Droplets contact the original fire-zone rectangles. A firefighter
  on foot changes where water originates and what the arrows move; enter the
  truck from within 64 logical pixels of its door. Existing rescue emitters,
  bonus points, and reach are untouched.
- Recruit Level 1 shows unlimited water and a first tanker trigger at
  26 seconds, followed by a reset to a 52-second repeat timer. These are
  scheduled triggers, not promises about when the truck becomes visible:
  arrival, pull-up, refill and exit are separate states. In other ranks and
  missions those values are tuned or overridden. A fire zone can rekindle
  while another remains active; clearing all zones ends a normal fire call.
- Later missions have additional gates, including tornado travel, delayed
  ignition, special arrivals, civilian events, and later combat mode.
  Not validated for the new art. The art adapter falls back to Classic
  outside the named first call and outside Day/Dusk/Night.

## Art and validation

Original illustrated cottage, oak, shrubs, red engine and layered Indiana
meadow; softer particles are painted from the existing position, velocity,
lifetime and color. Reference: [Groundwork Simulator's official screenshots](https://groundworksimulator.com/#screenshots);
no external art ships. Anchors, controls, timing, depth order, score,
tanker, fire spread and construction/builder logic are unchanged.

Played the live first call in Chrome; verified the same case in the art
preview, including hose spray, score increases, civilian movement, look
switching mid-call, and tanker on scene. Three automated renderer tests
cover scope/fallback, unchanged destination positions, and visual-only
particle changes. This is not a completed campaign reskin or a physical
mobile-device playtest.

For local review, serve the repo using a plain HTTP static server and open
`/games/vfddefender/groundwork/`. If a preview host rewrites the original
HTML's embedded template strings, serve its classic script separately
without modifying the committed source. Do not publish the review path
without approval.

## Rollback

Only this preview folder is added to Stage. Reverting that commit removes
the comparison and new art; no restoration of the original game, level
data, saves, or production is needed.
