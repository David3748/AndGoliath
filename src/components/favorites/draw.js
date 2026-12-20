import { framing } from './framing.js';

// The plates are composed on a landscape spread. Keep the same drawing
// coordinates on phones and show the illustrated portion above the lettering.
export function draw(canvas, plate, theme, index, width, height, portrait, density) {
  const ctx = canvas.getContext('2d');
  if (!ctx || width < 1 || height < 1) return;
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);

  const w = 1200,
    h = 680;
  const [cx, cyArt, zoom] = framing[plate.entry + '/' + plate.id] ?? [840, 340, 1];
  const scale = Math.min(canvas.width / (portrait ? 800 : w), canvas.height / h) * zoom;
  ctx.setTransform(
    scale,
    0,
    0,
    scale,
    canvas.width * (portrait ? 0.5 : 0.705) - scale * cx,
    canvas.height / 2 - scale * cyArt,
  );

  const cy = h / 2;
  const S = h * 0.28;
  const sc = (portrait ? 2.1 : 1.6) / Math.sqrt(zoom);
  const x0 = w * 0.078;
  const title = { x: x0, y: cy - S * 0.35, w: w * 0.29, h: S * 0.54 };
  const credit = { x: x0, y: cy + S * 0.24, w: w * 0.18, h: S * 0.14 };
  const rs = [title, credit];
  const C = {
    ...theme,
    halo: theme.paper,
    tline: theme.ink,
    TF: (size) => size + 'px ' + theme.title,
  };

  // Each plate gets a fresh path and a fully settled position. Crossfade
  // the completed drawings so a stroke from a neighbor can never persist.
  ctx.beginPath();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  plate.draw(ctx, {
    w,
    h,
    S,
    sc,
    cy,
    g: w * 0.06,
    T: h * 0.1,
    x0,
    i: index,
    p: index,
    a: 1,
    r: title,
    L: { rs },
    it: { rs, en: 1, ms: credit.h, y0: title.y, my: credit.y + credit.h },
    ok: () => true,
    C,
    ink: C.ink,
    ink2: C.ink2,
    acc: C.acc,
    acc2: C.acc2,
    paper: C.fill,
    halo: C.halo,
  });
}
