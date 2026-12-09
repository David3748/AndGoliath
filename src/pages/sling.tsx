// /sling: Sling, the &Goliath platformer (work in progress). David's journey through nineteen cities,
// from Ellicott City to New York, and Goliath. ?city=<id> starts at a city's title card, ?map opens the
// journey map. The game lives in components/sling/ (ported from the /play branch).
import PlayShell from '../components/sling/game/PlayShell';

export default function Sling() {
  return <PlayShell title="Sling (work in progress) | &Goliath" wip />;
}
