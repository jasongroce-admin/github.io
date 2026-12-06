# Fire: house and tool review

## Review scope
One polished first-person house in **Inside the Call**, keeping the same
wall, room, and fire state while moving outside and inside. This is a
desktop final-review candidate, not approval for a public release.

## Verification passes
1. **Exterior and threshold.** The angled pre-brief view shows roof slopes,
   chimney, walls, trim and glazing. In Furniture Fire, use the Front walk
   start and walk through the door. In the first visual pass the roof and
   chimney could draw over the interior ceiling near the doorway and the
   siding texture was too dark. The roof now draws behind the ceiling,
   and texture contrast was reduced. Checked the transition again.
2. **Tools and impact.** Check the first-person pike in rest, draw-back,
   impact and recovery. Both glove grips remain on the shaft and within
   frame in normal play. Swing at cold front siding and interior drywall.
   Check that only the side struck opens. An accepted click latches a
   specific world hit even if the pointer moves during the swing.
3. **Thermal and water.** Start Smell of smoke inside. Scan the north wall,
   open the indicated hot pocket, spray it, and verify the damaged face
   remains. Verified the visible result and completion state in Chrome.
4. **Route readout.** During a playtest the HUD called the front route
   blocked while the player was on the front-door side of the fallen shelf.
   The HUD now distinguishes that side from being trapped in the rear.
   Added a regression test for the front compartment.
5. **Regression suite.** 112 checks pass in the lot, tool, and room suites.
   No page script errors observed in the final desktop browser pass.

## Final gates before public release
- Physical phone playtest, including touch aim/reach, landscape and portrait,
  and switching between scan, pike, and nozzle.
- Jason's visual/feel sign-off on this review pass. The attic and playable
  roof remain in the separate Wall & Roof call; joining them to the furnished
  house is not part of this review slice.
- Qualified review if the game is presented as training rather than fiction.
- Publish only after explicit approval. Stage-only rollback:
  669edffa63a4707aa1193e3d2c05e4288a4e2c4b.
