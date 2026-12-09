// Budapest's props at their anchors (top-left of their cell, i.e. most stand with their feet at y; the
// goal at its bottom-centre): the steam plumes, the yellow tram, the baths' chess players, the Chain
// Bridge's lions and its triumphal-arch tower, the Sikló station, the palace's dome, the bastion's cone
// roofs and the Matthias Church with its diamond-tiled roof.
import type { Ctx } from '../../api';
import { R, P, E, poly, hash } from '../../pix';

function cone(g: Ctx, x: number, y: number, w: number, h: number) {
  // a Fisherman's Bastion turret roof: a white cone with dark slit bands
  for (let j = 0; j < h; j++) { const hw = Math.round((w / 2) * (j / h)); R(g, x - hw, y - h + j, hw * 2 + 1, 1, j % 5 === 4 ? 42 : 41); R(g, x + hw - 1, y - h + j, 1, 1, 18); }
  R(g, x, y - h - 4, 1, 4, 30); P(g, x, y - h - 5, 33);
}

export function paintDecor(g: Ctx, name: string, x: number, y: number, t: number) {
  const r = (a: number, b: number, w: number, h: number, c: number) => R(g, x + a, y + b, w, h, c);
  const d = (a: number, b: number, c: number) => P(g, x + a, y + b, c);
  if (name.startsWith('steam|') || name.startsWith('steamOld|')) {
    const old = name.startsWith('steamOld|');
    // a plume: puffs rising and spreading, brighter while the vent breathes out
    const [, ws, hs, ps] = name.split('|'); const w = Number(ws) * 16, h = Number(hs) * 16, per = Number(ps);
    const k = per > 0 ? 0.35 + 0.65 * Math.max(0, Math.sin((t * 2 * Math.PI) / per)) : 1;
    const n = Math.round(10 + 18 * k);
    for (let i = 0; i < n; i++) {
      const s = hash(i, w + h), life = (t * (0.6 + s * 0.5) + s * 7) % 1;
      const py = h - life * h * (0.7 + 0.3 * k), spread = 2 + life * 6;
      const px = w / 2 + (hash(i, 3) - 0.5) * (w - 4) + Math.sin(t * 2 + i) * spread;
      const c = old ? (life < 0.3 ? 11 : life < 0.7 ? 10 : 32) : life < 0.3 ? 41 : life < 0.7 ? 18 : 16;
      if (life > 0.9 && i % 2) continue;
      R(g, Math.round(x + px), Math.round(y + py), life < 0.5 ? 2 : 3, life < 0.5 ? 2 : 3, c);
    }
    return;
  }
  switch (name) {
    case 'tram': {
      // a yellow Ganz tram, number 2, on the embankment line
      r(-24, -22, 48, 18, 33); r(-24, -22, 48, 2, 10); r(-24, -6, 48, 2, 31); r(-26, -4, 52, 2, 1);
      for (let a = -20; a < 20; a += 9) { r(a, -18, 6, 6, Math.sin(t + a) > 0.9 ? 11 : 10); r(a, -12, 6, 1, 31); }
      r(-22, -26, 2, 4, 1); r(-16, -28, 30, 1, 1); E(g, x - 16, y - 1, 3, 3, 1); E(g, x + 16, y - 1, 3, 3, 1);
      r(19, -16, 3, 4, 1); d(20, -15, 33);
      break;
    }
    case 'lamppost': {
      r(7, -36, 2, 36, 1); r(5, -2, 6, 2, 1); r(4, -40, 8, 4, 1); r(5, -39, 6, 2, Math.sin(t * 5 + x) > -0.95 ? 10 : 33);
      if (Math.sin(t * 2 + x) > 0) { d(2, -38, 33); d(13, -38, 33); }
      break;
    }
    case 'chess': {
      // two old men at a floating chessboard, waist-deep, one thinking
      r(-2, -6, 20, 2, 41); for (let a = 0; a < 16; a += 2) d(a, -6, 1);
      for (const [px, c] of [[-8, 9], [20, 8]] as [number, number][]) { E(g, x + px, y - 14, 4, 5, c); r(px - 3, -10, 7, 6, c); r(px - 2, -19, 5, 2, 42); }
      if (Math.floor(t) % 4 === 0) { r(5, -12, 2, 4, 1); d(6, -13, 41); }
      r(-12, -4, 40, 4, 21); r(-12, -4, 40, 1, 23);
      break;
    }
    case 'bather': { const b = Math.round(Math.sin(t * 1.5) * 1); E(g, x, y - 3 + b, 4, 4, 9); r(-3, -1 + b, 7, 2, 21); d(-1, -4 + b, 1); break; }
    case 'bench': { r(0, -8, 22, 2, 30); r(0, -12, 22, 2, 30); r(2, -6, 2, 6, 1); r(18, -6, 2, 6, 1); break; }
    case 'lion': {
      // the Chain Bridge's stone lions (famously without tongues)
      r(-14, -10, 28, 10, 42); r(-14, -10, 28, 1, 43); E(g, x - 6, y - 16, 7, 7, 43); E(g, x - 7, y - 17, 5, 5, 41);
      r(-2, -16, 12, 6, 43); r(8, -14, 4, 4, 43); d(-9, -17, 1); r(-13, -12, 3, 2, 42);
      break;
    }
    case 'tower': {
      // the bridge's tower: a triumphal arch in honey stone, chains swinging down from its top
      r(-26, -120, 52, 120, 31); r(-26, -120, 52, 2, 32); r(-10, -64, 20, 64, 0); E(g, x, y - 64, 10, 10, 0);
      r(-30, -128, 60, 8, 32); r(-30, -128, 60, 1, 33); for (let a = -22; a < 22; a += 8) r(a, -110, 4, 30, 30);
      for (const s of [-1, 1]) for (let i = 0; i < 18; i++) { const px = s * (26 + i * 9), py = -116 + Math.round(i * i * 0.35 + i * 0.5); R(g, x + px, y + py, 4, 2, 1); }
      break;
    }
    case 'gellertArch': {
      // the Gellért's tiled arch over the hot pool: turquoise Zsolnay tiles and gold
      for (let j = 0; j < 60; j++) { const w = Math.round(60 * Math.sqrt(1 - (j / 60) ** 2)); R(g, x - w, y - 30 - j, 2, 1, 21); R(g, x + w - 2, y - 30 - j, 2, 1, 21); }
      r(-64, -30, 4, 40, 22); r(60, -30, 4, 40, 22); r(-60, -92, 120, 2, 33);
      break;
    }
    case 'station': { r(-2, -30, 40, 30, 32); r(-4, -34, 44, 4, 25); r(2, -24, 8, 10, 10); r(26, -24, 8, 10, 10); break; }
    case 'palace': {
      // Buda Castle's green dome over the palace's long front
      r(-60, -70, 120, 70, 43); r(-60, -70, 120, 2, 41); for (let a = -54; a < 60; a += 12) { r(a, -60, 4, 8, 13); r(a, -40, 4, 8, 13); }
      for (let j = 0; j < 22; j++) { const w = Math.round(22 * Math.sqrt(1 - (j / 22) ** 2)); R(g, x - w, y - 92 - j, w * 2, 1, j > 16 ? 22 : 21); }
      r(-24, -92, 48, 22, 43); r(-2, -124, 4, 10, 22); d(0, -126, 33);
      break;
    }
    case 'cone': cone(g, x + 16, y, 26, 26); break;
    case 'danubeFar': { for (let k = 0; k < 7; k++) r(-40 + k * 13, 6 + (k % 3) * 9, 6, 1, 15); break; }
    case 'matthias': {
      // the Matthias Church: its Gothic spire and the diamond-patterned Zsolnay roof
      r(-40, -64, 80, 64, 43); r(-40, -64, 80, 1, 41); poly(g, 25, [x - 44, y - 64, x, y - 100, x + 44, y - 64]);
      for (let j = 0; j < 30; j += 5) for (let a = -40; a < 40; a += 8) { const ww = 44 * (1 - (j + 4) / 36); if (Math.abs(a) < ww) { d(a + ((j / 5) % 2) * 4, -66 - j, 33); d(a + 1 + ((j / 5) % 2) * 4, -67 - j, 21); } }
      r(34, -150, 14, 150, 43); r(34, -150, 14, 1, 41); poly(g, 42, [x + 32, y - 150, x + 41, y - 186, x + 50, y - 150]); P(g, x + 41, y - 188, 33);
      r(-8, -36, 16, 36, 30); E(g, x, y - 36, 8, 6, 30); r(-6, -30, 12, 30, 0); r(-24, -50, 6, 16, 13); r(18, -50, 6, 16, 13);
      break;
    }
    case 'roofTerrace': {
      // the Gellért's roof terrace: a balustrade and a striped parasol, nobody up here at this hour
      r(-38, 0, 76, 2, 41); for (let a = -36; a < 38; a += 4) r(a, -8, 2, 8, 43); r(-38, -9, 76, 2, 41);
      r(20, -34, 1, 26, 1); for (let a = -14; a < 15; a++) { const yy = -36 + Math.round(Math.abs(a) * 0.4); R(g, x + 20 + a, y + yy, 1, 2, ((a + 14) >> 2) % 2 ? 41 : 21); }
      break;
    }
    case 'door': {
      // a low iron door into the rock (the Labyrinth's), studded, a lantern beside it
      r(-8, -24, 16, 24, 1); r(-7, -23, 14, 23, 30); r(-7, -23, 14, 1, 32);
      for (let j = -20; j < 0; j += 6) for (let a = -5; a <= 4; a += 3) d(a, j, 32);
      r(-1, -12, 2, 2, 33); r(9, -20, 3, 5, 1); r(10, -19, 1, 3, Math.floor(t * 5) % 4 ? 33 : 11);
      break;
    }
    case 'labLamp': {
      // a miner's lamp on a hook, its light trembling (sepia)
      r(0, -26, 1, 6, 1); r(-2, -20, 5, 6, 30); r(-1, -19, 3, 4, Math.floor(t * 7) % 5 ? 10 : 11); r(-2, -14, 5, 1, 1);
      break;
    }
    case 'labWine': {
      // the old wine cellar: barrels stacked on their sides
      for (const [a, b] of [[-14, -10], [-4, -10], [6, -10], [-9, -19], [1, -19]] as [number, number][]) { E(g, x + a + 4, y + b + 5, 5, 5, 30); E(g, x + a + 4, y + b + 5, 3, 3, 31); r(a + 3, b + 4, 2, 2, 1); }
      break;
    }
    case 'goal': {
      // the church bell over the door: it rings when he reaches it
      const sw = Math.round(Math.sin(t * 4) * 2);
      r(-1, -40, 2, 8, 1); E(g, x + sw, y - 27, 6, 6, 33); r(-7 + sw, -24, 14, 3, 32); d(sw, -20, 31);
      break;
    }
  }
}
