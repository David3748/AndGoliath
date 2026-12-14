# Florence, dawn over the Arno

The homepage fall leaves London and drops over Florence at dawn, looking north across the Arno: the near (Oltrarno) lungarno at the foot of the frame, the river, the far lungarno where the little David walks, a sea of terracotta roofs, and Santa Maria del Fiore rising ahead-left with Giotto's campanile beside its facade. Palazzo Vecchio and Arnolfo's tower stand right, the Uffizi's river wing and the Ponte Vecchio lower right, Fiesole's hills last. The set is hand-modelled in set metres (`spatial/florence3D.ts`, `buildFlorence`); the paint is `spatial/paint/arno.ts`, procedural only, in the New York style bible's terms on a warm dawn colour script (coral dome sails against a celadon sky, ochre/plum/terracotta roof patchwork, blue-violet cut shadows, honey glints, a mint-and-blue Arno with broken reflection columns, sun low in the east).

## Set coordinates the camera and paint rely on

- Dome centre (-22, -108), drum corner radius 20; drum from y 29 to 40, the shell springs at y 40, lantern cross at ~82.6.
- Arnolfo's tower at (84, -104.6), top ~70. Giotto's campanile at about (-69, -85), cornice ~63.
- Ponte Vecchio at x 23–37 across the river (z 3 to -40); the far lungarno walk at z -45, x -40 to 19.
- Fall height 95 → 14 m over the chapter; travel 0 (the lens holds over the south lungarno and the river while he drops).

## Staging

- **Registered** in `spatial/world.ts` like London: lazy-loaded with its painter when the fall comes within .06 of the chapter (fp .769–.923), travel 0.
- **Lens** (`spatialLens('Florence', …)`): the caption ("Florence, the location of many a Gallery", kicker IV) is on screen for local .1–.5 (fp .785–.846), a cream box at the top centre on desktop and a full-width band at the top of a phone. From fp .76 to .80 the lens drops to elevation −.12 (a little under him, looking up), so he falls against the sky above the horizon while the dome rises into the lower left under the words. On desktop the orbit is azimuth −.2 (turned east), which holds him between the dome (lantern at ~23–25% across) and Arnolfo's tower (~83%); on a phone azimuth +.09 keeps the lantern at ~28% across, below the band. Slight Dutch (desktop −.025, phone +.03) while the words show.
- **After the words** (fp .848–.905) the lens swings east and looks down (elevation +.3; azimuth −.45 desktop, −.75 phone) onto the river, the lungarni and the Ponte Vecchio, which enters lower right on desktop by local ~.85 and is fully up by local .9, just before the hand-off to the clouds.
- **Paint** fix: the coral dome mask in `arno.ts` now starts at the real shell springing (y 37→40), not y 32.
- Tested in `scripts/tests/spatial-world.test.mjs` (the camera follows a focus 2.25 m under the actor's origin, LEAP_AIM, as the page does): the painted-set budget (draws < 45, triangles < 175k) and, at 1440×900, 900×562 and 390×844 through the caption window, the giant above the horizon, the lantern in the lower left clear of the caption, the giant between dome and tower on desktop, and the Ponte Vecchio lower right at local .9 on desktop. The old "Florence keeps the frontal lens" check now uses Washington, a plate-only backdrop.

## Cost

33 set draws in the browser (three instanced hip-roof batches plus the kit's instanced and bespoke batches), ~87–92 renderer calls per frame with Goliath and the post pass, ~314k–397k triangles on screen (88,388 in the set itself, 6,910 kit parts); no textures of its own. Network: the set chunk is 29 KB (12.4 KB gzipped) and the painter 15.5 KB (6.0 KB gzipped), fetched only on approach. No shader errors in the production console.

## Review (production export, WebGL)

Page p = .12 + .82 × fp.

- **Desktop 900×562.** p .764: the caption arriving over sky, he above the horizon, the dome's lantern rising lower left, Arnolfo's tower right in the sun. p .788 and .814 (hero): the dome lower left and the Palazzo Vecchio's tower right of him, the caption box clear over the sky. p .842: the swing east, the dome leaving top left, the Palazzo Vecchio and the Uffizi under the sun. p .858–.86: the far lungarno and its lamps left, the Ponte Vecchio's shops and Vasari corridor lower right, the Arno at the foot.
- **Phone 390×844.** The dome is about three-quarters of the frame's width, so he overlaps its right flank; the lantern and ribbed sails read above and left of his arm from p .788, under the caption band. After the words the lens turns onto the Palazzo Vecchio and the river with the bridge's shops at the right edge.
- The first frame captured right after a cold load can show only the sky plate (no giant); retake after a warm-up frame.
