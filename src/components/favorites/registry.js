/** @typedef {{ entry: string, id: string, label: string, draw: (ctx: CanvasRenderingContext2D, layout: object) => void }} Plate */

/** @type {Record<string, Plate[]>} */
export const plates = {};

/** @param {string} id @param {Omit<Plate, 'entry'>} plate */
export function register(id, plate) {
  const list = (plates[id] ??= []);
  const index = list.findIndex((existing) => existing.id === plate.id);
  list[index < 0 ? list.length : index] = { ...plate, entry: id };
}
