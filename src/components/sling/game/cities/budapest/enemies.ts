// Budapest's nuisances: a pigeon off the Chain Bridge's chains, and a gull over the Danube.
// (The birds are the same species that bother David in Rome; the sprites are shared from there.)
import type { EnemyDef } from '../../api';
import { enemies as rome } from '../rome/enemies';

export const enemies: Record<string, EnemyDef> = {
  P: rome.P,
  S: rome.S,
};
