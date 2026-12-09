// Rome's props at their anchors (top-left of their cell; the goal at its bottom-centre). The big ones
// (the temple's columns, the arches, the Colosseum's orders, the rotunda) are drawn by the world layer.
import type { Ctx } from '../../api';
import { R, P, L, E, poly, dither } from '../../pix';

function column(g: Ctx, x: number, y: number, h: number, broken = 0) {
  // a fluted column: base, shaft with flutes, capital (unless broken off)
  R(g, x - 6, y - 4, 12, 4, 43); R(g, x - 6, y - 4, 12, 1, 41); R(g, x - 5, y - h, 10, h - 4, 43);
  for (let a = -4; a < 5; a += 2) R(g, x + a, y - h + 4, 1, h - 8, a < 0 ? 41 : 42);
  R(g, x + 4, y - h, 1, h - 4, 15);
  if (!broken) { R(g, x - 7, y - h - 4, 14, 4, 43); R(g, x - 7, y - h - 4, 14, 1, 41); R(g, x - 8, y - h - 2, 2, 2, 42); R(g, x + 6, y - h - 2, 2, 2, 42); }
  else { poly(g, 42, [x - 5, y - h, x - 1, y - h - broken, x + 2, y - h - 2, x + 5, y - h - broken + 2, x + 5, y - h]); }
}

export function paintDecor(g: Ctx, name: string, x: number, y: number, t: number) {
  const r = (a: number, b: number, w: number, h: number, c: number) => R(g, x + a, y + b, w, h, c);
  const d = (a: number, b: number, c: number) => P(g, x + a, y + b, c);
  switch (name) {
    case 'stand': {
      // a souvenir stand: tiny Colosseums, magnets, a "SPQR" cap; a striped awning
      r(-4, -24, 40, 24, 30); r(-3, -23, 38, 22, 31);
      for (let a = -6; a < 38; a += 6) { r(a, -32, 6, 6, (a / 6) % 2 ? 41 : 26); }
      r(-6, -26, 44, 2, 25);
      for (let k = 0; k < 6; k++) { r(-1 + k * 6, -18, 4, 4, 43); r(k * 6, -17, 2, 1, 1); d(-1 + k * 6 + 1, -12, [26, 21, 33][k % 3]); }
      r(2, -8, 30, 2, 32);
      break;
    }
    case 'umbrellaPine': {
      const X = 8; r(X - 1, -40, 3, 40, 30); L(g, x + X, y - 30, x + X - 8, y - 40, 30); L(g, x + X, y - 34, x + X + 10, y - 42, 30);
      E(g, x + X, y - 48, 22, 8, 19); E(g, x + X - 4, y - 51, 16, 5, 20); for (let a = -18; a < 20; a += 5) d(X + a, -53 + Math.abs(a) / 4, 21);
      break;
    }
    case 'pedestal': { r(-2, 0, 28, 16, 43); r(-2, 0, 28, 2, 41); r(24, 2, 2, 14, 15); r(2, 4, 20, 1, 42); r(2, 10, 20, 1, 42); break; }
    case 'brokenColumn': column(g, x + 8, y, 30 + (x % 3) * 6, 6); break;
    case 'saturnCols': {
      // the Temple of Saturn: eight granite columns and a fragment of entablature with its inscription
      for (let k = 0; k < 6; k++) column(g, x - 100 + k * 40, y - 40, 76);
      r(-110, -132, 220, 14, 43); r(-110, -132, 220, 2, 41); r(-110, -120, 220, 2, 15);
      for (let k = 0; k < 18; k++) r(-100 + k * 11, -127, 6, 2, 42);
      break;
    }
    case 'trench': { break; }
    case 'arch': {
      // the Arch of Titus: a single bay, engaged columns, an attic with its inscription
      r(-8, -150, 128, 150, 43); r(-8, -150, 128, 2, 41); r(118, -150, 2, 150, 42);
      poly(g, 1, [x + 32, y, x + 32, y - 80, x + 56, y - 104, x + 80, y - 80, x + 80, y]);
      dither(g, x + 33, y - 80, 46, 80, 1, 2, 0.5);
      for (const a of [8, 22, 90, 104]) { r(a, -112, 6, 112, 41); r(a + 5, -112, 1, 112, 42); }
      r(-8, -150, 128, 34, 42); r(-6, -148, 124, 30, 43);
      for (let k = 0; k < 4; k++) r(8 + k * 26, -140 + (k % 2) * 6, 22, 2, 15);
      r(-8, -116, 128, 3, 41);
      break;
    }
    case 'bench': { r(-10, -6, 22, 2, 43); r(-10, -6, 22, 1, 41); r(-8, -4, 3, 4, 42); r(7, -4, 3, 4, 42); break; }
    case 'colosseumArt': {
      // the outer ring: three orders of arches (Doric, Ionic, Corinthian) and the attic, partly fallen
      const X = 0, top = -330;
      r(X - 170, top, 340, 330, 32); dither(g, x + X - 170, y + top, 340, 330, 32, 31, 0.35);
      const rows = [[-60, 56], [-120, 56], [-180, 56]];
      for (const [by, h] of rows) {
        for (let k = -4; k <= 4; k++) { const ax = X + k * 36; poly(g, 1, [x + ax - 11, y + by, x + ax - 11, y + by - h + 14, x + ax, y + by - h + 4, x + ax + 11, y + by - h + 14, x + ax + 11, y + by]); dither(g, x + ax - 11, y + by - h + 14, 22, h - 14, 1, 44, 0.35); r(ax + 13, by - h, 6, h, 43); r(ax + 13, by - h, 1, h, 41); }
        r(X - 170, by - h - 4, 340, 4, 43); r(X - 170, by - h - 4, 340, 1, 41);
      }
      for (let k = -4; k <= 4; k++) r(X + k * 36 - 4, -230, 8, 10, 1);
      // the fallen part of the ring, stepping down to the left
      for (let k = 0; k < 6; k++) r(X - 170 + k * 14, top - 2, 14, 40 + (5 - k) * 26 - 40, 2);
      break;
    }
    case 'hypogeum': {
      // under the arena: the hypogeum's walls and corridors in shadow, a sliver of last light
      r(-160, -40, 320, 120, 44); for (let k = 0; k < 9; k++) { r(-150 + k * 36, -40, 8, 120, 30); r(-150 + k * 36, -40, 2, 120, 31); }
      for (let k = 0; k < 4; k++) r(-160, -20 + k * 24, 320, 3, 30);
      dither(g, x - 160, y - 40, 320, 10, 44, 1, 0.5);
      break;
    }
    case 'porticoArt': {
      r(-160, -114, 320, 114, 2); dither(g, x - 160, y - 114, 320, 114, 2, 1, 0.45);
      // the Pantheon's portico: granite columns, the pediment and M·AGRIPPA·L·F·COS·TERTIVM·FECIT
      for (let k = 0; k < 8; k++) { const cx = x - 140 + k * 40; R(g, cx - 6, y - 110, 12, 110, 15); R(g, cx - 6, y - 110, 2, 110, 16); R(g, cx + 5, y - 110, 1, 110, 14); R(g, cx - 8, y - 114, 16, 4, 43); R(g, cx - 8, y - 4, 16, 4, 43); }
      r(-160, -134, 320, 20, 43); r(-160, -134, 320, 1, 41); r(-160, -116, 320, 2, 42);
      for (let k = 0; k < 24; k++) r(-130 + k * 11, -127, 7, 3, 15);
      poly(g, 43, [x - 160, y - 134, x, y - 170, x + 160, y - 134]); poly(g, 42, [x - 140, y - 136, x, y - 164, x + 140, y - 136]);
      poly(g, 30, [x - 20, y, x - 20, y - 64, x + 20, y - 64, x + 20, y]); r(-19, -63, 38, 62, 31); r(-1, -63, 2, 63, 30); for (let k = 0; k < 4; k++) { r(-17, -58 + k * 15, 14, 1, 32); r(3, -58 + k * 15, 14, 1, 32); }
      break;
    }
    case 'vaticanSign': { r(-14, -30, 30, 12, 26); r(-13, -29, 28, 10, 41); r(-11, -26, 18, 1, 26); r(-11, -23, 14, 1, 26); r(-1, -18, 2, 18, 1); L(g, x + 9, y - 27, x + 12, y - 24, 26); L(g, x + 12, y - 24, x + 9, y - 21, 26); break; }
    case 'rotunda': {
      // inside the Pantheon: niches and aediculae around the drum, the shaft of light from the oculus
      const W = 320, H = 384;
      r(0, 0, W, H, 14); dither(g, x, y, W, H, 14, 13, 0.3);
      for (let k = 0; k < 4; k++) { const nx = 30 + k * 76; r(nx, 270, 34, 60, 13); poly(g, 43, [x + nx - 4, y + 270, x + nx + 17, y + 254, x + nx + 38, y + 270]); r(nx - 2, 270, 4, 60, 43); r(nx + 32, 270, 4, 60, 43); r(nx + 4, 276, 26, 54, 12); }
      r(0, 250, W, 4, 43); r(0, 250, W, 1, 41); r(0, 336, W, 4, 43);
      // the light from the oculus, a slanting column of dust and sun
      const sx = 160 + Math.round(Math.sin(t * 0.05) * 6);
      for (let j = 0; j < H; j += 1) { const w = 34 + j * 0.12, cx = sx + j * 0.35; dither(g, Math.round(x + cx - w / 2), y + j, Math.round(w), 1, 14, 10, 0.22); }
      for (let k = 0; k < 14; k++) { const py = (k * 29 + t * 6) % H, px = sx + py * 0.35 + Math.sin(t + k) * 12; d(Math.round(px), Math.round(py), 11); }
      E(g, x + sx + 120, y + H - 40, 26, 6, 10); dither(g, x + sx + 94, y + H - 46, 52, 12, 10, 11, 0.4);
      break;
    }
    case 'chimneyPots': { r(0, -12, 10, 12, 30); r(-1, -14, 12, 2, 31); r(2, -18, 3, 4, 26); r(6, -17, 3, 3, 26); const s = Math.floor(t * 3) % 4; d(3, -21 - s, 43); break; }
    case 'trinita': {
      // Trinità dei Monti: twin bell towers, the façade between them, and the Sallustiano obelisk in front
      const X = 8;
      r(X - 70, -110, 140, 110, 43); r(X - 70, -110, 140, 2, 41);
      for (const s of [-1, 1]) { const tx = X + s * 52; r(tx - 16, -170, 32, 170, 43); r(tx - 16, -170, 2, 170, 41); r(tx + 14, -170, 2, 170, 42); r(tx - 8, -160, 16, 22, 1); E(g, x + tx, y - 160, 8, 6, 1); E(g, x + tx, y - 176, 12, 8, 15); E(g, x + tx, y - 178, 9, 5, 16); r(tx - 1, -192, 2, 8, 1); r(tx - 4, -188, 8, 1, 1); E(g, x + tx, y - 150, 3, 3, 33); }
      poly(g, 42, [x + X - 36, y - 110, x + X, y - 132, x + X + 36, y - 110]);
      r(X - 14, -80, 28, 80, 30); poly(g, 30, [x + X - 14, y - 80, x + X, y - 92, x + X + 14, y - 80]);
      r(X + 90, -130, 8, 130, 31); r(X + 90, -130, 2, 130, 32); poly(g, 31, [x + X + 90, y - 130, x + X + 94, y - 140, x + X + 98, y - 130]); r(X + 86, -6, 16, 6, 43);
      break;
    }
    case 'barcaccia': {
      // Bernini's sinking boat fountain at the foot of the steps
      const b = Math.round(Math.sin(t * 2) * 1);
      poly(g, 43, [x - 20, y - 10, x + 20, y - 10, x + 14, y, x - 14, y]); r(-18, -12, 36, 2, 41);
      r(-12, -9, 24, 4, 21); for (let k = 0; k < 4; k++) d(-10 + k * 7, -9 + ((Math.floor(t * 6) + k) % 2), 23);
      E(g, x, y - 16 + b, 3, 3, 42); d(0, -22 + b, 23); d(-1, -24, 23);
      break;
    }
    case 'arrowLeft': case 'arrowRight': {
      const s = name === 'arrowLeft' ? -1 : 1; r(-1, -26, 2, 26, 30); r(-12, -34, 24, 10, 33); r(-11, -33, 22, 8, 10);
      L(g, x - 7 * s, y - 29, x + 6 * s, y - 29, 30); L(g, x + 6 * s, y - 29, x + 3 * s, y - 32, 30); L(g, x + 6 * s, y - 29, x + 3 * s, y - 26, 30);
      break;
    }
    case 'checkpoint': case 'checkpoint_lit': {
      const lit = name === 'checkpoint_lit';
      r(-1, -28, 3, 28, 1); r(-3, -3, 7, 3, 1); r(-4, -38, 9, 10, 1); r(-3, -37, 7, 8, lit ? 10 : 3); r(-5, -40, 11, 2, 1); r(-2, -42, 5, 2, 1);
      if (lit) { r(-1, -34, 3, 3, 11); for (const [a, b] of [[-7, -34], [7, -34], [0, -47]]) if ((Math.floor(t * 4) + a) % 3) d(a, b, 10); }
      break;
    }
    case 'goal': {
      // the cross on the church's pediment, catching the last of the light; a bell swinging
      const sw = Math.round(Math.sin(t * 3) * 3);
      r(-1, -44, 3, 16, 33); r(-5, -40, 11, 2, 33); d(0, -44, 11);
      E(g, x + sw, y - 20, 5, 6, 32); r(-5 + sw, -15, 11, 2, 31); d(sw, -12, 30); d(-2 + sw, -23, 33);
      if (Math.floor(t * 3) % 6 < 2) { d(-8, -40, 11); d(7, -34, 11); }
      break;
    }
    case 'sign': { r(-1, -10, 2, 10, 1); r(-6, -18, 12, 8, 43); r(-5, -17, 10, 6, 41); r(-4, -15, 7, 1, 15); r(-4, -13, 5, 1, 15); break; }
    case 'door': {
      r(-9, -26, 18, 26, 43); r(-8, -25, 16, 25, 41); r(-6, -22, 12, 22, 30); r(-5, -21, 10, 21, 31); r(0, -21, 1, 21, 30);
      r(-4, -1, 8, 1, 10); d(2, -10, 33);
      break;
    }
  }
}
