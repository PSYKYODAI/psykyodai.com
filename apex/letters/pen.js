// Helpers a letter may use. Angles are in turns, 0..1, because nobody thinks
// in radians and every letter here is periodic.

export const sinn = (turns) => Math.sin(turns * 6.283185307179586);
export const cosn = (turns) => Math.cos(turns * 6.283185307179586);

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const norm = (v, lo, hi) => (v - lo) / (hi - lo);
export const mix = (a, b, u) => a + (b - a) * u;

// Distance from (x, y) to the pointer, in clip space. The pointer is always a
// number, so this falls off on its own when nobody is touching the letter.
export const reach = (x, y, f) => Math.hypot(x - f.x, y - f.y);
