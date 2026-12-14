# London, blue midnight on the Thames

The homepage fall leaves New York's reach and drops over Westminster at night: the Palace's river front and the Elizabeth Tower on the far bank, Westminster Bridge running from the near embankment to the tower's foot, the river turning away downriver to St Paul's, and a turquoise moon up to Goliath's right. The set is hand-modelled in set metres (`spatial/london.ts`, plan and landmark coordinates in [held-sets/spatial-london.md](held-sets/spatial-london.md)); the paint is `spatial/paint/thames.ts`, procedural only, in the New York style bible's terms on its own colour script (ultramarine and violet shadow, a butterscotch lamplit pool on the Palace and tower, moon-cyan edges, halftone only in shadow).

## Staging

- **Registered** in `spatial/world.ts` like College Park: lazy-loaded with its painter when the fall comes within .06 of the chapter, travel 24 m toward the river over the chapter (the walk at z −55 stays on the promenade).
- **Lens** (`spatialLens('London', …)`): the caption is on screen for local .2–.8 (fp .667–.744, page ?p= .667–.730), a cream box at the top-left on desktop and a full-width band at the top of a phone. The lens orbits east so it turns west onto the tower. On desktop (azimuth .33 → .36) the south dial stands just right of the box, between the words and the actor, with St Paul's and the moon to his right; it looks down on the set early (elevation .2) and levels off as he drops past the clock. On a phone (azimuth .26 → .32, elevation .26 → −.06, looking down early so the dial clears his outstretched arm) the dial holds at 25–30% across, under the band and left of the actor; the moon is out of a phone's frame.
- **Moon** at normalized direction (.16, .25, −1) in both the sky and the walls' edge light and the water's column (moved in from (.33, .29, −1) so the disc lands at ~85% across on desktop instead of on the frame edge).
- Tested in `scripts/tests/spatial-world.test.mjs`: the painted-set budget (draws < 45, triangles < 175k) and the dial/caption/moon placement at 1440×900, 850×530 and 390×844 through the caption window.

## Cost

34 set draws in the browser (33 instanced and bespoke batches plus the dial mesh), ~92 renderer calls per frame with Goliath and the post pass, ~320k triangles on screen. Network: the set chunk is 31 KB (13 KB gzipped) and the painter 15 KB (6 KB gzipped), fetched only on approach; one 256² canvas texture for the dials, drawn at build.

## Review points

Page (?p=) .667 (caption arrives, the clock below and right of it), .706 (hero: tower full height beside the caption, St Paul's and the moon right), .744 (the drop past the clock, bridge, bus and boats on the water).
