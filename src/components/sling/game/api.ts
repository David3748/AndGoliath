// Sling 2: the contract between the tile engine (engine*.ts, player*.ts) and the city packs
// (cities/<id>/*.ts). A city pack is data plus pixel painters; the engine runs everything.
// Read DESIGN.md first. Units: 320x180 screen, 16 px tiles, y down. All painting is whole-pixel on a
// low-res CanvasRenderingContext2D (no anti-aliasing: fillRect on integers, or the helpers in pix.ts).

export const T = 16, SW = 320, SH = 180;
export type Ctx = CanvasRenderingContext2D;

export type Solid =
  | 'none'      // decoration only
  | 'full'      // solid block
  | 'oneway'    // land on it from above, pass from below
  | 'slopeR'    // 45° rising to the right ( / )
  | 'slopeL'    // 45° rising to the left  ( \ )
  | 'hazard'    // hurts (spikes, broken glass, hot grate)
  | 'water'     // falls in: splash, back to the checkpoint
  | 'climb'     // ladders, vines, rigging: hold ↑/↓ to climb
  | 'bump'      // hit from below: gives what the map says (see '?', '!')
  | 'break'     // breaks when hit from below at speed or flung into
  | 'bouncy';   // awnings, trampolines: bounce higher

export interface TileRule {
  solid: Solid;
  tile: string;          // a name passed to paintTile ('granite', 'granite_top', 'awning', ...)
  animated?: boolean;    // repainted every frame (water, flags); otherwise cached
}

/**
 * Map characters every city shares (the engine knows these; don't redefine them):
 *   ' ' '.'  empty          '@' David's start          'o' smooth stone (5 per city)
 *   '*'      spark          'y' Y-stake pickup         '?' bump block (sparks)   '!' bump block (a Y stake)
 *   'K'      checkpoint     'G' goal                   '~' water surface         'w' water body
 *   '^'      spikes         '=' generic one-way ledge  '#' generic solid (rarely; prefer your own tiles)
 * Everything else is the city's: tile letters in `legend`, enemy letters in `enemies`.
 */
export const COMMON = '.@o*y?!KG~w^=#';

/** What touches this tile (same solid kind), for autotiling edges and corners. */
export interface Neighbors { u: boolean; d: boolean; l: boolean; r: boolean; ul: boolean; ur: boolean; dl: boolean; dr: boolean; variant: number /* 0..3, stable per tile position */ }

export interface Entity {
  kind:
    | 'mover'      // moving platform: x,y,w (tiles), path [dx,dy] tiles, period s, tile name; or orbit {r (tiles), period s, phase 0..1}: (x,y) is the centre, the top-left goes to x + r cos(2πt/period + 2π phase) - w/2, y + r sin(...)
    | 'faller'     // falls a moment after he stands on it: x,y,w
    | 'train'      // a long moving platform crossing the level: x,y,w, speed, period, tile
    | 'boat'       // a bobbing moving platform on water: x,y,w, path, period (a planted Y rides with it)
    | 'conveyor'   // x,y,w, speed (+ right)
    | 'wind'       // x,y,w,h, fx, fy (px/s^2), gust period
    | 'flood'      // rising water: startX (tile where it starts rising), speed (tiles/s), maxY
    | 'sign'       // x,y, text (a short tutorial line)
    | 'door'       // x,y, to (room name): ↑ enters a secret room; in the room, a door with to:'back'
    | 'blink'      // x,y,w, on/off rhythm: period, phase, duty (Domino letters)
    | 'decor'      // x,y, name: an animated sprite the city paints with paintDecor (flags, birds, smoke, lights)
    | 'room'       // x,y,w,h (tiles; default 20x12 = one screen), optional sx,sy: the respawn point (tile of his feet)
    | 'goliath';   // NYC only: the arena trigger
  x: number; y: number;
  [k: string]: unknown;
}

export interface EnemyDef {
  w: number; h: number;              // hitbox, px
  behavior: 'walker' | 'hopper' | 'flyer' | 'swooper' | 'crab' | 'roller';
  speed: number;                     // px/s
  stompable: boolean;                // jumping on it defeats it
  /** Paint one frame, feet at (x, y) in screen px, facing ±1; frame counts up with its animation clock. */
  paint(g: Ctx, x: number, y: number, frame: number, facing: number, t: number, dead: boolean): void;
}

export interface Layer {
  parallax: number;                  // 0 = fixed to the screen, 1 = moves with the tiles
  parallaxY?: number;                // default 0.5 * parallax
  paint(g: Ctx, camX: number, camY: number, t: number): void;   // paint the whole screen strip for this camera
}

export interface Room { map: string[]; legend?: Record<string, TileRule>; entities?: Entity[]; sky?: (g: Ctx, t: number) => void }

export interface CityPack {
  id: string;                        // a city id from src/data/cities.ts
  title: string;                     // HUD line, e.g. 'Main Street, Ellicott City'
  map: string[];                     // rows of equal length; 14 rows tall for most, taller for climbs
  legend: Record<string, TileRule>;  // the city's tile letters
  enemies: Record<string, EnemyDef>; // the city's enemy letters
  entities: Entity[];
  rooms?: Record<string, Room>;
  sky(g: Ctx, t: number, camX: number, camY: number): void;   // fills the screen first
  layers: Layer[];                   // back to front, drawn after the sky, before tiles
  fore?: Layer[];                    // in front of David, sparingly
  paintTile(g: Ctx, name: string, px: number, py: number, t: number, nb: Neighbors): void;
  paintDecor?(g: Ctx, name: string, px: number, py: number, t: number): void;
  /** Optional: the city's own palette tint for the HUD and card accents (indices into the shared palette). */
  accent?: number;
  /** Optional: a tiny chiptune loop: notes as 'C4 E4 G4 -' strings per voice, and a tempo in bpm. */
  music?: { bpm: number; voices: string[] };
}

/*
 * How the engine reads a pack (engine-side conventions; nothing here changes the types above):
 * - Coordinates: entity x, y, w, h are in tiles (fractions ok); path [dx, dy] in tiles; speeds in tiles/s
 *   except EnemyDef.speed (px/s) and wind fx, fy (px/s^2). An enemy's feet sit on the bottom of its cell.
 * - Layers: the engine applies the parallax: paint(g, camX * parallax, camY * parallaxY, t), whole px.
 * - Neighbors: true where the touching tile has the same Solid kind (map edges count as touching).
 *   variant = floor(hash(tx, ty) * 4).
 * - Common tiles: the engine asks paintTile for 'water_top' (~), 'water' (w) (both animated), 'spikes' (^),
 *   'ledge' (=), 'solid' (#), 'bump' / 'bump_used' (? !). If the pack paints nothing for a name the engine
 *   draws its own. Checkpoint, goal: paintDecor 'checkpoint' / 'checkpoint_lit' / 'goal' (else engine default;
 *   the goal decor is painted with (px, py) = the G cell's bottom-centre).
 * - Platform entities (mover, faller, train, boat, blink) are painted cell by cell with paintTile(tile ?? kind,
 *   ..., nb) (nb.l / nb.r set inside the run); blink also gets tile + '_off' while off. They are one-way tops.
 * - Rooms (the Celeste bar): {kind:'room', x, y, w, h, sx?, sy?} in tiles. Rooms tile the level; the camera is
 *   held inside the current room (a room bigger than 20x12 scrolls within itself) and slides to the next
 *   (~0.35 s) when David's centre crosses into it. Death (any hazard, enemy, pit, water) is a quick burst and
 *   an instant respawn at the room's spawn: (sx, sy) if given (the cell his feet stand in, i.e. feet at the
 *   bottom of cell sy), else where he first stood on the ground after entering. Falling out of a room with no
 *   room below is a death. No hearts in the levels (hearts are only for Goliath); deaths are counted kindly.
 *   No room entities: every 20-tile-wide slice of the map (full height) is a room. A smooth stone is kept
 *   only once he stands safely on the ground after taking it; die first and it goes back.
 *   Hazard tiles hurt only in their lower 10 px, inset 3 px each side (paint spikes there); they don't block.
 *   Decor entities are painted at (x*T, y*T) exactly.
 * - Entity fields: mover {w, path, period, tile} or {w, orbit: {r, period, phase}, tile} (orbit: x, y = centre); faller {w, tile}; train {w, speed, period, tile} (crosses
 *   from x to x + speed * period then repeats); boat {w, path, period, tile}; conveyor {w, speed};
 *   wind {w, h, fx, fy, period}; flood {startX, speed, maxY}; sign {text}; door {to}; blink {w, period, phase,
 *   duty, tile}; decor {name}; goliath {}.
 */
