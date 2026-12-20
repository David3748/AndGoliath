import { framing } from './framing.js';

// The plates are composed on a landscape spread. Keep the same drawing
// coordinates on phones and show the illustrated portion above the lettering.
export function draw(canvas, plate, theme, index, width, height, portrait, density, position = index) {
  const ctx = canvas.getContext('2d');
  if (!ctx || width < 1 || height < 1) return;
  const targetWidth = Math.round(width * density);
  const targetHeight = Math.round(height * density);
  if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
    canvas.width = targetWidth;
    canvas.height = targetHeight;
  } else {
    ctx.clearRect(0, 0, targetWidth, targetHeight);
  }

  ctx.save();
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

  const S = h * 0.28;
  const distance = index - position;
  const proximity = Math.max(0, 1 - Math.abs(distance));
  const weight = proximity * proximity * (3 - 2 * proximity);
  const cy = h / 2 + (S * distance) / Math.sqrt(1 + 0.12 * distance * distance);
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

  // The artists use continuous p for movement and a for how much ink
  // to reveal. In a gallery thumbnail the two positions coincide.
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
    p: position,
    a: weight,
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
  ctx.restore();
}
