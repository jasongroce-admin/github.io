# Fire: camera direction and development plan
December 5, 2026. Personal-site Stage only; no change to either original VFD Defender release.

## Direction
Make **third person** the default: it should feel like you arrived in a real place, can read the scene, and can see yourself work the hose. The reference is the readability and sense of place of a third-person open-world game, not its assets, map, characters, or combat.

Use **first person** to get an unobstructed view down the nozzle. The initial version is a shooting-gallery-style spray interaction: point at roof edges, windows or tree canopies and watch the water arc in. The player can enter and leave this view on demand without restarting, resetting fire or reloading water. Keep the existing **side view** as a comparison and accessibility option until normal desktop and phone testing shows whether the perspective view should replace it.

## Implemented in the camera lab
- Three camera modes during all three prototype calls, with a third-person default.
- First-person reticle, rendered hose and spray, projected road and relative depth, camera-specific crew art; in third person the camera follows horizontally behind the player.
- One shared mission clock, truck/crew movement, fire/heat state, rescues, pressure and water budget. Projected click-to-aim maps to the same hotspot positions as the side view.
- The optional cab arrival is separate from first-person firefighting.

This is a **2.5D camera prototype**, not fully free roaming yet. Some art is drawn as scene cards in perspective. Movement still uses the original horizontal lane, and firefighting targets share a common working plane. This keeps the view experiment testable before investing in a new navigation engine.

## Next milestones
1. Compare each view on mouse and a physical phone. Can a normal player find the resident, spray the roof and return to the truck without explaining the controls? Record where players lose sight of an objective.
2. If shoulder view wins, build one actual 3D lot with free movement around the truck and house, occlusion and a true curved ground hose. Start with one small parcel and an explicit 2D fallback, not an open world.
3. Split a hotspot into surface sections, with readable heat and wetness. Start with continuous jet vs fan, blockage and hose slack. Validate water and fire behavior at varied frame rates before adding more pressure mechanics.
4. Build and polish calls 4–6 around that decision, then expand toward 20 calls. Keep exactly one simulation, no separate campaign per camera.

## NAS: optional and private
Use it for source-art masters, Blender files, audio, versioned ZIP snapshots and local build backups if Jason wants that. Keep the working source and small web assets in GitHub and ship the playable build through GitHub Pages. Do not make the browser connect to the NAS or expose the NAS to the internet. No NAS was accessed or changed.

## Rollback
Revert the camera-lab commit on Stage, or restore only this project's changed files to its previous Stage commit. Do not change Main or merge unrelated Stage work.
