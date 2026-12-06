# Fire | Two-level developer playtest

This is a private browser-game slice, not operational firefighting instruction or an approved training product. Main and the original VFD Defender are not part of this release.

## Start here

- **Level 1: Whole cottage** (`rooms/`). Easy starts with a visible living-room fire. Medium adds a concealed partition pocket. Hard adds another burning item and additional hidden wall pockets. Interior and exterior share the same walls; the pike can open the wrong place, and an unburning opening is not a bug.
- **Level 2: Up the Ladder** (`?level=2`). Check in, mount the ladder, use Thermal to locate roof heat, use the pike while close enough, then climb down and report. Easy has one roof pocket, Medium two, Hard three. The assigned crew handles suppression on this call. The truck stays parked.
- **Desktop.** Start captures the mouse in a supported browser tab. Move the mouse to look; **WASD** moves. **Esc** releases the mouse for menus; a scene click recaptures without using a tool. On Level 1 use **1** Hose, **T** Thermal, **2** Pike. Hold left-click to spray or click once to scan/swing. On Level 2 use **C** for Command, **E** for the ladder, **1** Thermal, **2** Pike.
- **Touch.** Left joystick moves. Swipe the scene to turn and tap to aim/use the selected tool. Use the dedicated **Spray** button for the hose and **Tools** to switch gear. The game fills the browser viewport while playing.

## What this art pass changes

The firefighter has a tailored turnout jacket, separate breathing harness, wrapped reflective tape and matching trousers. Indoor tool hands and climbing arms use the same fabric, reinforced elbows and knit cuffs. The cottage art includes layered wall finishes, casing, porch trim and light, and furniture volumes built from separate upholstery or wood pieces. The roof cottage uses true model planes for shingle courses, sill and frame bevels, foundations, planting and gravel. Artwork does not change the heat grids, collision footprints, pike contact point or nozzle aim.

## Review checks

1. Walk through the Level 1 front door and back out. Confirm automatic first-person only inside, an unobstructed view, and no camera snap or jump on cursor exit. Aim the hose directly at the visible fire and confirm water begins at the nozzle. Verify a scan identifies heat and a pike opening persists where struck.
2. Check in on Level 2, climb, check hand/ladder contact, step onto the roof, scan and open the assigned pocket, then descend and report. Verify the view returns to third person when off the ladder.
3. Run the same interaction checks in a narrow/short browser viewport. Check Esc and recapture while a tool is selected; the resume press itself should not use that tool. Verify the mouse, touchscreen and camera layouts separately.
4. Run `node --test *.test.js tools/*.test.js rooms/*.test.js` from the level folder. Browser and simulation tests answer different questions: geometry/difficulty passing does not guarantee correct physical mouse or touchscreen behavior.

## Known review limits

The hosted playtest is private. A local Windows Chrome/Edge retest and a physical iPhone retest depend on access to those devices. An instructor should review accuracy before anyone presents this as operational training. Additional calls, structures and public release are outside this slice.

## Reference direction

- [Rockstar's Grand Theft Auto VI gameplay presentation](https://www.rockstargames.com/videos/rk721912?embed=&resolution=1080p): use believable weight transfer as the target. A start needs a committing foot, direction changes need a planted turn, and the hips should decelerate over the support foot without taking control away.
- [The Repair House](https://store.steampowered.com/app/1759870): useful principle is to model a prop as its recognizable parts, not one silhouette. Give cloth, wood, and ceramic different profiles, construction details, and highlights.
- [House Flipper 2](https://store.steampowered.com/app/1190970/House_Flipper_2/): useful principle is structure and finish as separate layers. A doorway joins real spaces; trim and material changes belong to the room or wall they sit on. Damage exposes those same assemblies.
- These are design references. Fire uses original implementation and art; the renderer and scope are not equivalent to those games.
