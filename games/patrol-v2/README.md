# Patrol V2 · Kennard evening shift

A separate browser driving prototype. Run a static server in this folder
(`python -m http.server 8000`) and open the page. Start with **Begin shift**,
then drive with WASD/arrows, hold Space to brake, and follow the amber route.
E clears dispatch actions; L toggles warning lights and M switches to the
labeled town overview. Touch controls are available on phones.

## Map provenance

The playable portion of Kennard, Indiana (47351), uses clipped public road
polylines from the [Indiana Geographic Information Office 2025 GIS Data Harvest
centerlines](https://gisdata.in.gov/server/rest/services/Hosted/Road_Centerlines_of_Indiana_Current/FeatureServer/0),
supplied by Henry County. Downloaded as GeoJSON with the original prototype's
area as an envelope and clipped to the game view before projecting to local
meters. The game data contains geometry and road names only, no address ranges,
parcel/house data or other fields. The cleaned graph has 46 source segments,
23 distinct street labels, and one connected network.

The [INDOT Kennard functional-class map](https://www.in.gov/indot/div/public/FuncClassMaps/Cities%20and%20Towns/Kennard.pdf)
provided a separate layout check, including SR 234’s diagonal connection to
Main, Vine west of Main, and the north-to-south order of Plum, Broad, Madison,
Martindale and Washington. It is historical (2009), not a complete or current
street list; the newer centerline names take precedence, including Plum instead
of the older map's Plumb label. Missing alleys, newer or private roads, and
actual posted signs/limits are not inferred. Scenery, calls, and traffic
rules are fictional; this is not a navigation map or operational training.

Run tests: `node --test tests.mjs`. Original Patrol lives separately at
`games/patrol/`. Only Stage gets `games/patrol-v2/`; revert its own commit
to remove it without changing the original or the production branch.

## 2026-12-11 · Closer cruiser camera

The driving view now defaults to Close, about 82% larger on desktop than the
first prototype, with more road visible in the direction of travel. Press
`Z` or the camera button to select Close, Closer, or Wide. Town map stays an
independent overview. Detail is rendered at a higher resolution in the closer view. Camera changes do not affect the road layout or driving.

## 2026-12-11 · Forgiving steering and shoulders

Paved widths grew from 9.0 to 12.8 world meters on local streets and 11.9
to 15.4 on main roads, without moving any mapped centerline. The visible
verge includes 2.15 m of forgiving shoulder on each side. Beyond that, grass
ramps in rolling resistance rather than abruptly capping speed. Lower
acceleration, a lower speed ceiling, and speed-sensitive steering make
lane corrections and neighborhood turns easier.

- 2026-12-11: Begin shift and the road surface focus the driving view. Keyboard bindings recognize physical keys and arrows; desktop Pedals exposes the existing on-screen controls.

## 2026-12-11 · Classic overhead driving keys

The original GTA and GTA 2 PC manuals both list the same default driving
keys: up for forward, down for backward, left and right to turn, and
Space for the brake. Patrol puts those arrows first and keeps WASD.
Down now stops the cruiser before backing up; Space holds the brake
without backing up. Enter was vehicle interaction in those games; it
is the main shift/dispatch action here (E also works).

References: https://gtamp.com/GTA1/gta1manual.pdf#page=4
and https://gtamp.com/GTA2/gta2manual.pdf#page=5

## 2026-12-11 · Kennard street-familiarization playtest

A fresh, wider query of the IGIO Current road centerline layer on Dec. 11,
2026 returned 59 Henry County-area records for the audit rectangle. The
playable window now includes 51 clipped source records, 27 source street
labels, and 245 connected nodes. All 27 unique road labels tagged Kennard
in the wider audit are represented. Earlier bounds clipped out Lake Drive,
Lake Court, the northern SR 234 approach and the County Road 200 S
continuation. Lake Court connects to Lake Drive, which connects via Brandon
Drive to SR 234. East Madison Street continues as West County Road 200 South
in the source. The historical INDOT map is a secondary alignment reference,
not evidence of present-day signs or comprehensive coverage.

The GIS query used envelope [-85.542,39.888,-85.504,39.920], EPSG:4326, and
objectid, geofulladdress, st_name, source_originator, incmuni_l, incmuni_r,
and oneway with GeoJSON output. Rebuild with `python build-roads.py <export>`.
This is a game map, not emergency navigation or an official street
inventory. Verify posted names, unsurveyed/private lanes, turn restrictions,
and landmarks locally before classroom use. Buildings and road widths
are illustrative and boundary cutoffs are game limits.

Practice provides free driving with live street labels and no route hints
or dispatch. The town map labels more roads; Controls lists every on-map
street label. Low-speed throttle is stronger, tapers at speed, and retains
the earlier steering and shoulder behavior.

## 2026-12-11 · Volunteer patrol calls and landmarks

Eight fictional dispatch scenarios use street directions, public landmarks,
and scene markers only. Stop at the correct spot to open the case card;
choose what to log and see the outcome before the next call. The scenarios
are for street familiarization, not traffic-stop procedures or actual
Kennard incident records. North East Street and Railroad Street open
the rotation. Call locations were checked against the game GIS network.
The progressive aid is a full line for calls 1–2, a short local line for
3–4, then only the marker visible near the scene. No map help turns off
the map and line from the outset and keeps the spoken-style directions
and nearby marker. Practice remains dispatch-free.

The Town's public ADA hearing description references the park by South Vine;
Jason identified that park and the one across from Brandon Drive. Both
positions were checked against IGIO road centerlines and nearby
city-owned parcels (DLGF class 640) in the IGIO 2025 parcel layer.
Open-space art is illustrative; no amenities, patrol schedules, actual
incident details, addresses, or ownership identifiers are included.

References: https://www.youtube.com/watch?v=ALF_aLvbtnI
and https://gisdata.in.gov/server/rest/services/Hosted/Parcel_Boundaries_of_Indiana_2025/FeatureServer/0

## 2026-12-11 · South Vine crossing and handling

Joined the missing South Vine segment between SR 234 and West Madison;
these are two intersections, not a jog or dead end. The local repair
follows Jason's description and the continuous Vine alignment on the
INDOT Kennard map. The Railroad Street endpoint now also joins Vine,
matching the Town's 2027 resurfacing notice. No broad snapping,
turn-permission, or lane-marking assumptions were added.

Acceleration is stronger off the line, lifting off the pedal coasts
farther, and steering has quicker low-speed response and quicker
recentering. High-speed inputs remain damped. The camera follows more
closely and updates independently of the render rate. Vehicle sprites
occupy less of the pavement so the lane is easier to read.

## 2026-12-11 · Nine one-car-wide alleys

Jason confirmed that A1–A9 from the street review are in use and one car
wide. They are now drivable with narrow pavement, smaller shoulders and
their own HUD labels. The labels A1–A9 are map references only. The review's
B1–B5 are not included. No posted one-way direction or actual width was
established; the game treats the alleys as two-way, single-car lanes.
Random civilian traffic stays on the wider named streets. Dispatch can use
the alley graph but prefers regular streets for comparable routes.

OpenStreetMap-derived alley geometry is isolated in `alleys.json` and
licensed under the ODbL (© OpenStreetMap contributors,
https://www.openstreetmap.org/copyright); the county road source remains
separate in `map.json`. Each source way ID is recorded in the alley file.
Only explicit local junctions are attached to the live network. Neighboring
driveways, other service roads and unconfirmed connections are excluded.

## 2026-12-11 · Mud and solid buildings

Grass leaves two tire tracks under the cruiser. Ruts last up to 45 game
seconds, and are not painted on streets, gravel alleys or the decorative
driveway strips. Starting a new shift clears them. Houses and sheds use
rotated collision footprints from the same geometry that draws them.
A bump stops the cruiser without pushing it through the building;
the player can reverse away. Harder bumps count as vehicle damage.
