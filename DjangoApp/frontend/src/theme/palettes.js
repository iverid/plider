// Colors are chosen here (forms) and sent to the backend, which just stores them.
//
// Both palettes are built from the same 10 hues:
//   TASK_PALETTE - the base hues, lightened (soft cards)
//   HUB_PALETTE  - the same hues, desaturated and a bit deeper (calm, muted)
export const TASK_PALETTE = [
  '#f49488', // red
  '#f6b177', // orange
  '#fbcf69', // yellow
  '#dae174', // lime
  '#abd794', // green
  '#a6beb5', // sage
  '#a3c3d4', // blue
  '#a5a3d4', // indigo
  '#bd99cd', // purple
  '#d99fae', // pink
];

export const HUB_PALETTE = [
  '#c17268', // red
  '#be8658', // orange
  '#bf9d4c', // yellow
  '#9fa554', // lime
  '#82a46f', // green
  '#7c8f87', // sage
  '#7d97a5', // blue
  '#7f7da5', // indigo
  '#8e729b', // purple
  '#a97a87', // pink
];

export const randomFrom = (palette) => palette[Math.floor(Math.random() * palette.length)];
