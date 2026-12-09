// Chicago's enemies: a river rat on the docks (walks; stomp), a pigeon on the platforms (walks, bobbing;
// stomp), and a cyclist on the lakefront trail (rolls fast; stomp him off his bike).
import type { Ctx, EnemyDef } from '../../api';
import { R, P, E } from '../../pix';

function rat(g: Ctx, x: number, y: number, fr: number, f: number, _t: number, dead: boolean) {
  const s = (dx: number) => x + dx * f;
  if (dead) { R(g, x - 5, y - 2, 10, 2, 14); return; }
  E(g, x, y - 4, 5, 3, 14); R(g, s(3), y - 6, 4, 3, 14); P(g, s(6), y - 5, 1); P(g, s(5), y - 6, 28); P(g, s(3), y - 7, 15);
  for (let i = 0; i < 6; i++) P(g, s(-5 - i), y - 3 + (i > 3 ? 1 : 0), 27);
  const k = fr % 2; P(g, s(-2), y - 1 + k, 1); P(g, s(2), y - k, 1); P(g, s(-2), y, 1); P(g, s(2), y, 1);
}
function pigeon(g: Ctx, x: number, y: number, fr: number, f: number, _t: number, dead: boolean) {
  const s = (dx: number) => x + dx * f;
  if (dead) { R(g, x - 4, y - 2, 8, 2, 16); P(g, x, y - 3, 37); return; }
  const bob = fr % 2;
  E(g, x, y - 4, 4, 3, 16); R(g, s(-5), y - 5, 3, 2, 15);
  R(g, s(2), y - 8 + bob, 3, 3, 15); P(g, s(3), y - 7 + bob, 1); P(g, s(5), y - 7 + bob, 32);
  P(g, s(1), y - 5, 22); P(g, s(2), y - 5, 37);
  P(g, s(-1), y - 1, 28); P(g, s(1), y - 1, 28); P(g, s(-1), y, 28); P(g, s(1), y, 28);
}
function cyclist(g: Ctx, x: number, y: number, fr: number, f: number, _t: number, dead: boolean) {
  const s = (dx: number) => x + dx * f;
  const w = (cx: number) => { E(g, s(cx), y - 4, 4, 4, 1); E(g, s(cx), y - 4, 3, 3, 16); P(g, s(cx), y - 4, 1); };
  w(-5); w(5);
  R(g, Math.min(s(-5), s(2)), y - 6, 7, 1, 22); R(g, Math.min(s(2), s(5)), y - 7, 3, 1, 22);
  if (dead) return;
  const pedal = fr % 2;
  R(g, s(-2) - 1, y - 14, 4, 7, 26); R(g, s(-1), y - 18, 4, 4, 32); R(g, s(-2), y - 19, 5, 2, 22);
  R(g, s(1), y - 13, 4, 1, 26); P(g, s(-1), y - 7 + pedal, 1); P(g, s(1), y - 6 - pedal, 1);
}
export const enemies: Record<string, EnemyDef> = {
  R: { w: 12, h: 7, behavior: 'walker', speed: 22, stompable: true, paint: rat },
  P: { w: 10, h: 9, behavior: 'walker', speed: 12, stompable: true, paint: pigeon },
  C: { w: 14, h: 20, behavior: 'roller', speed: 52, stompable: true, paint: cyclist },
};
