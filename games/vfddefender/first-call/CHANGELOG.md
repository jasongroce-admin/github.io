# VFD Defender: First Call visual test, December 5, 2026

A separate playable look for **Cottage Front Fire 1**, inspired by the warm
lighting, lush grass, and smooth stylized detail of Groundwork Simulator.
This replaces the in-call artwork rather than layering a few assets on top.
New cutouts cover the player engine, both tanker variants, firefighter and
civilian. The new scenery includes the cottage, oak, shrubs, fence, bench,
textured road and distant meadow. Animated flame tongues grow and shrink from
the original active fire zones and health. Smoke, embers, individual water
particles, hoses, and day/dusk/night lighting are also redrawn. The original
guide's labels and hit targets stay in place; its illustrations use the new art.

## How to review

Open `games/vfddefender/first-call/index.html` from a static server rooted at
the Stage checkout. Choose **Recruit**, advance to **Cottage Front Fire 1**,
and use **New graphics** and **Classic** at any time to compare the same call.
Classic remains the default outside this independent test page or on other
missions. The test was not linked from the public homepage or published to Main.

## Behavior preserved

The parent page loads the unchanged game in a same-origin frame and adds a
drawing adapter. It does not change the reducer, mission layout, controls,
hit boxes, movement, hose physics or reach, scoring, rescue criteria, tanker
timers, difficulty, or save logic. The flame bases use the same burn-zone
centers as the original particles; a thin visual shadow and longer flame tips
do not enlarge any hit area. Render animation uses the original elapsed time
and a stateless visual hash, never the game's random-number sequence. The
truck and support vehicles keep their original facing and computed extents.
Mounted and on-foot hose art uses the original nozzle and hand anchors.
The cottage is intentionally dominant; both truck silhouettes were reduced and the
crew and civilians share roughly the same height. The selector switches between
fireman and firewoman art without changing the player or controls. The hose
now hangs and rises in smooth, slack curves without moving its real endpoints.
The first Stage sketch remains at `../groundwork/` unchanged.

## Rollback

Remove only `games/vfddefender/first-call/` from Stage, or revert the commit that
adds this directory. The game at `games/vfddefender/index.html` and Main need no
rollback; their content was not changed for this test.
