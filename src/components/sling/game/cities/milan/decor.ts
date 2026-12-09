// Milan's set dressing: the Madonnina (the goal, gilded copper on the main spire), the lamp (a Galleria
// gas lamp), Vittorio Emanuele's statue, pigeons, the Galleria's glass vault and its bull mosaic, tram
// wires, the Filarete tower's clock and cupola, pinnacle spires with saints, the nave roof far below.
import type { Ctx } from '../../api';
import { R, P, E, poly } from '../../pix';

export function paintDecor(g: Ctx, name: string, x: number, y: number, t: number) {
  const r = (a: number, b: number, w: number, h: number, c: number) => R(g, x + a, y + b, w, h, c);
  const d = (a: number, b: number, c: number) => P(g, x + a, y + b, c);
  switch (name) {
    case 'goal': {
      // the Madonnina on her spire top: gilded, arms open, a spear-cross; a glint passing over her
      r(-4, -4, 9, 4, 43); r(-3, -8, 7, 4, 42); r(-2, -10, 5, 2, 43);
      r(-2, -26, 5, 16, 33); r(-3, -20, 7, 10, 33); r(-1, -30, 3, 4, 10); d(0, -29, 32);
      r(-6, -24, 3, 2, 33); r(4, -24, 3, 2, 33); r(-7, -26, 1, 3, 32); r(7, -26, 1, 3, 32);
      r(-3, -25, 1, 14, 32); r(3, -22, 1, 11, 31); r(-1, -18, 1, 6, 10);
      r(6, -38, 1, 14, 31); r(4, -36, 5, 1, 31);
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + t; d(Math.round(Math.cos(a) * 3), -34 + Math.round(Math.sin(a) * 1), 10); }
      const gl = Math.floor(t * 20) % 60; if (gl < 16) d(-2 + (gl >> 2), -28 + gl, 11);
      break;
    }
    case 'checkpoint': case 'checkpoint_lit': {
      // a Galleria gas lamp: iron post, a four-paned lantern
      const lit = name === 'checkpoint_lit';
      r(-1, -26, 3, 26, 1); r(-3, -3, 7, 3, 1); r(-2, -14, 5, 1, 1);
      r(-4, -36, 9, 10, 1); r(-3, -35, 7, 8, lit ? 10 : 3); r(0, -35, 1, 8, 1); r(-5, -38, 11, 2, 1); r(-1, -41, 3, 3, 1);
      if (lit) { r(-2, -33, 2, 3, 11); for (const [a, b] of [[-8, -32], [8, -30], [0, -46]]) if ((Math.floor(t * 4) + a) % 3) d(a, b, 10); }
      break;
    }
    case 'statue': {
      // Vittorio Emanuele II on horseback, bronze gone green, on a granite plinth
      r(-14, -14, 28, 14, 15); r(-14, -14, 28, 1, 16); r(-12, -12, 24, 1, 14);
      r(-10, -26, 20, 6, 21); r(-12, -24, 4, 4, 21); r(8, -28, 4, 4, 21); r(9, -30, 3, 2, 21);
      r(-8, -20, 2, 6, 20); r(-3, -20, 2, 6, 20); r(3, -20, 2, 6, 20); r(7, -20, 2, 6, 20);
      r(-3, -34, 5, 8, 20); r(-2, -37, 3, 3, 21); r(-6, -30, 4, 2, 20); d(-2, -37, 22); r(-10, -26, 20, 1, 22);
      break;
    }
    case 'pigeons': {
      for (let k = 0; k < 3; k++) { const px = k * 7 - 7, hop = Math.floor(t * 3 + k * 1.7) % 5 === 0 ? -1 : 0, peck = Math.floor(t * 2 + k) % 3 === 0 ? 1 : 0;
        r(px - 2, -4 + hop, 5, 3, 15); r(px - 3, -3 + hop, 2, 1, 14); d(px + 2, -5 + hop + peck, 14); d(px + 3, -5 + hop + peck, 33); d(px, -1 + hop, 27); d(px - 1, -3 + hop, 21); }
      break;
    }
    case 'vault': {
      // the Galleria's iron-and-glass barrel vault (anchored at the room's top-left), and its arcade walls
      for (let a = 0; a < 320; a += 2) { const h = Math.round(18 - 14 * Math.sqrt(Math.max(0, 1 - ((a - 160) / 170) ** 2))); R(g, x + a, y + h, 2, 2, 1); if (a % 16 === 0) R(g, x + a, y, 1, h, 2); }
      for (let a = 0; a < 320; a += 32) { R(g, x + a, y + 18, 2, 80, 30); R(g, x + a + 6, y + 30, 20, 26, 31); E(g, x + a + 6, y + 26, 20, 8, 31); R(g, x + a + 8, y + 34, 16, 20, 10); R(g, x + a + 15, y + 34, 1, 20, 31); }
      R(g, x, y + 60, 320, 2, 33); R(g, x, y + 64, 320, 1, 32);
      break;
    }
    case 'bull': {
      // the mosaic bull of Turin in the floor (a heel-worn hole where its... luck lives)
      r(-12, -1, 24, 2, 41); r(-8, -1, 16, 1, 33); r(-4, 0, 2, 1, 27); d(0, 0, 1);
      const sp = Math.floor(t * 6) % 8; d(-6 + sp, -1, 11);
      break;
    }
    case 'wires': {
      // tram catenary across the room, sagging, with its poles
      for (let a = 0; a < 320; a++) { const s = Math.round(3 * Math.sin(Math.PI * ((a % 160) / 160))); P(g, x + a, y + 70 + s, 1); }
      for (const a of [8, 168, 312]) { R(g, x + a, y + 66, 2, 82, 1); R(g, x + a - 2, y + 66, 6, 2, 1); }
      break;
    }
    case 'filarete': {
      // the Filarete tower's upper stages: a stone clock face and the cupola with its lantern
      r(-26, -30, 52, 30, 26); r(-26, -30, 52, 2, 9); for (let a = -24; a < 26; a += 6) r(a, -30, 2, 3, 25);
      r(-20, -56, 40, 26, 26); r(-20, -56, 1, 26, 27); r(19, -56, 1, 26, 24);
      E(g, x - 7, y - 52, 14, 14, 18); E(g, x - 5, y - 50, 10, 10, 41);
      const ang = t * 0.2; P(g, x + Math.round(Math.cos(ang) * 3), y - 45 + Math.round(Math.sin(ang) * 3), 1); P(g, x, y - 45, 1); P(g, x, y - 47, 1);
      r(-14, -66, 28, 10, 43); r(-14, -66, 28, 1, 41); for (let a = -12; a < 14; a += 5) r(a, -64, 2, 6, 42);
      r(-8, -74, 16, 8, 43); E(g, x - 8, y - 80, 16, 10, 42); r(-1, -86, 2, 6, 1); d(0, -87, 33);
      break;
    }
    case 'sacristyDoor': {
      r(-10, -40, 20, 40, 42); r(-8, -38, 16, 38, 2); E(g, x - 8, y - 44, 16, 12, 42); E(g, x - 6, y - 42, 12, 10, 2);
      r(-1, -38, 1, 38, 1); d(-3, -18, 33); d(2, -18, 33);
      break;
    }
    case 'highline': {
      // the walkway over the Galleria's glass roofs: a railing, a lamp post, the vault's iron ridge beside it
      r(-40, 0, 80, 1, 1); for (let a = -38; a < 40; a += 6) r(a, -9, 1, 9, 1); r(-40, -10, 80, 1, 1); r(-40, -9, 80, 1, 42);
      r(30, -28, 1, 18, 1); r(28, -31, 5, 3, 1); r(29, -30, 3, 1, 33);
      break;
    }
    case 'door': {
      // a little Gothic door in a stair turret: a pointed arch in marble, studded oak, a crack of light under it
      r(-8, -26, 16, 26, 2); r(-7, -24, 14, 24, 42); poly(g, 2, [x - 8, y - 22, x, y - 32, x + 8, y - 22]); poly(g, 42, [x - 6, y - 22, x, y - 30, x + 6, y - 22]);
      r(-5, -22, 10, 22, 30); r(-5, -22, 1, 22, 31); r(0, -22, 1, 22, 24); for (let j = -19; j < 0; j += 5) { d(-3, j, 33); d(2, j, 33); }
      r(-5, -1, 10, 1, Math.floor(t * 2) % 3 ? 33 : 11); r(-9, -30, 18, 1, 41);
      break;
    }
    case 'scaffold': {
      // timber scaffolding against the stone: poles, ledgers, braces, a rope (sepia)
      r(-2, 0, 2, 96, 30); r(14, 0, 2, 96, 30); for (let j = 8; j < 96; j += 22) r(-4, j, 22, 2, 31);
      for (let j = 8; j < 74; j += 22) for (let k = 0; k < 20; k++) d(-1 + Math.round(k * 0.8), j + k, 30);
      r(6, -20, 1, 40, 1);
      break;
    }
    case 'crane': {
      // a masons' treadwheel crane on the roof, its jib against the sky (sepia)
      r(-2, -40, 3, 40, 30); r(-2, -40, 30, 2, 30); for (let k = 0; k < 14; k++) d(1 + k * 2, -38 + Math.round(k * 0.9), 30);
      r(26, -38, 1, 18 + Math.round(Math.sin(t) * 2), 1); r(24, -20 + Math.round(Math.sin(t) * 2), 5, 4, 31);
      break;
    }
    case 'bench': {
      r(-9, -6, 18, 2, 30); r(-9, -10, 18, 1, 31); r(-8, -4, 2, 4, 1); r(6, -4, 2, 4, 1); r(-9, -9, 1, 5, 1); r(8, -9, 1, 5, 1);
      break;
    }
    case 'naveRoof': {
      // far below the gap: the nave's sloped roof slabs, in shade
      for (let a = 0; a < 7 * 16; a += 8) { poly(g, 15, [x + a, y, x + a + 8, y - 6, x + a + 16, y]); P(g, x + a + 8, y - 6, 42); }
      break;
    }
    case 'spireL': case 'spireR': case 'tiburio': {
      // pinnacles behind the play: tall shafts, crocketed spires, a saint on each
      const hgt = name === 'tiburio' ? 150 : 110;
      r(-5, -hgt, 10, hgt, 42); r(-5, -hgt, 1, hgt, 43); r(4, -hgt, 1, hgt, 15);
      for (let j = 0; j < 28; j++) { const w = Math.max(1, Math.round(5 * (1 - j / 28))); r(-w, -hgt - j, w * 2, 1, j % 4 ? 42 : 43); if (j % 5 === 2) { d(-w - 1, -hgt - j, 43); d(w, -hgt - j, 15); } }
      r(-2, -hgt - 36, 4, 8, 43); r(-1, -hgt - 39, 2, 3, 43); d(0, -hgt - 40, 41);
      for (let k = 1; k < 6; k++) { r(-3, -hgt + k * 18, 6, 10, 15); r(-2, -hgt + k * 18 + 1, 4, 8, 42); }
      break;
    }
  }
}
