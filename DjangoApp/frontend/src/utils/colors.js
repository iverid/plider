const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (rgb) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

export const mix = (a, b, t) => {
  const [ra, rb] = [toRgb(a), toRgb(b)];
  return toHex(ra.map((v, i) => v * (1 - t) + rb[i] * t));
};
export const lighten = (c, t) => mix(c, '#ffffff', t);
export const darken = (c, t) => mix(c, '#000000', t);

// Colors for something drawn on top of a palette color.
export const toneFor = (color, completed = false) => ({
  bg: completed ? lighten(color, 0.55) : color,
  accent: darken(color, 0.32),
  text: completed ? darken(color, 0.4) : '#212121',
});
