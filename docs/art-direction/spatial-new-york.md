# Fifth, looking downtown

Only New York is activated. This is a compressed cinematic street, not an address-accurate scan. Looking from the Empire State side toward East 31st, east is screen left. The Empire State Building and Chrysler are not part of this sightline. The sun is a graphic lighting choice rather than a solar simulation.

- Entry: look down the avenue from 137 m. Follow the two verticals of 277 and 262; keep the sky visible through the crown.
- Drop past the barrel roofs and planted terrace at 295 Fifth. The camera travels 35 m toward 31st while descending. The actor stays in his planned screen quadrant, with the lens arriving frontally on the reach.
- Release toward the arched lobby, street blades and crosswalk. The banner, evening cloud shapes and sign treatments are authored graphics, not claims about current signage. The park and wedge are compressed in the far distance. Vehicles and pedestrians retrace their routes when scrolling backward.
- The sky shader, actor and street render in one depth buffer. During the dissolves the outgoing/incoming 2D scene is under the fading city (not the old New York artwork). Reduced motion and `?world=plates` retain the prior plates. `?p=.612` jumps to the reach.

## Architectural references

- [295 Fifth, East 30th–31st](https://www.nytimes.com/2022/04/29/nyregion/textile-building-new-york.html) and [historic elevation photo](https://landmarkbranding.com/295-fifth-avenue-the-textile-building/) for the bay rhythm. The latter's block number in the text conflicts with the Times.
- [STUDIOS rooftop addition](https://newyorkyimby.com/2022/03/295-fifth-avenues-two-story-penthouse-addition-nears-completion-in-midtown-manhattan.html) and [paired arched forms](https://www.costar.com/article/1413280996/manhattans-textile-building-shows-appeal-of-old-structures-to-new-tenants).
- [277 Fifth / Viñoly](https://www.vinoly.com/works/277-fifth-avenue/), [262 Fifth / Meganom](https://newyorkyimby.com/2026/04/rendering-reveals-rooftop-infinity-pool-at-262-fifth-avenue-in-nomad-manhattan.html), [Empire State location](https://portal.311.nyc.gov/article/?kanumber=KA-01441). No reference pixels or third-party building assets shipped.

## Review

`node --test scripts/tests/{spatial-world,fall-direction,goliath-asset}.test.mjs` covers 25 cases including framing, the left/right binding, depth projection, moving instances and draw batching. `bash scripts/qa/fifth-film.sh /absolute/output` is a muted, virtual-time scroll review, not a real-time performance measurement. The software renderer is not representative of phone GPU performance.
