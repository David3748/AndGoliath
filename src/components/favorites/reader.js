// Keep the original index for each drawing's coordinates and random seeds.
export function shuffle(count) {
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

// The prototype follows the scroll position by 16% each frame at 60 Hz.
// Use elapsed time so trackpads, high-refresh screens and phones feel alike.
export function follow(position, target, elapsed) {
  if (Math.abs(target - position) < 0.0005) return target;
  return target + (position - target) * Math.pow(0.84, elapsed * 0.06);
}
