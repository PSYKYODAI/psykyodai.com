// House letters. PSY always; a KYODAI seat until someone takes it.
//
// Both call d.glyph() — the letterform the runtime sampled — because a letter
// nobody has claimed should look like a letter. A member is under no such
// obligation. See ./README.md.

import { reach, clamp, sinn } from "./pen.js";

// PSY — unresolved until you press it.
//
// At rest the points sit well off the letterform and drift, so the half reads
// as a cloud that happens to be shaped like a word. Load pulls them home,
// brightens them and shrinks them to a point: the letter arrives under your
// pointer and dissolves again behind it. Clarity under load, at an amplitude
// you can see from across the room.
//
// Reads the pointer per point, so every point answers for itself.
export function psy(d, f, t) {
  d.glyph((p) => {
    const near = clamp(1 - reach(p.x, p.y, f) / 1.4) * f.load;
    const res = near * near;                  // 0 unresolved, 1 resolved
    // Far enough off the letterform to read as unresolved, near enough that the
    // word still reads. Past about 0.2 it stops being PSY and becomes noise.
    const scatter = 0.16 * (1 - res);
    const a = p.seed * 6.283185307179586;
    const drift = t * 0.45 + p.seed * 20;
    return {
      x: p.x + Math.cos(a + Math.sin(drift) * 0.7) * scatter,
      y: p.y + Math.sin(a + Math.cos(drift) * 0.7) * scatter,
      alpha: 0.32 + 0.68 * res,
      size: 2.2 - 0.8 * res,
    };
  });
}

// KYODAI. Reads only f.load and the bearing to the pointer, never the
// point it was handed, so every point gets the same answer and the letter can
// only travel as one body. It cannot be disturbed point by point.
//
// Made per letter so the six do not move in lockstep: each carries its own
// phase, and pushing the group makes it swell like a shoal rather than slide
// like a plank. Still a collective — just not a single object.
// An open seat is drawn faint, so the word shows how much of itself is still
// unclaimed without a sentence saying so. It is not inert: bring the pointer
// near and it comes up to full ink, because the seat is available rather than
// absent. When six
// members have authored their letters nothing here runs and the word is solid.
const OPEN = 0.3;

export function kyodai(index) {
  const phase = (index * 0.37) % 1;
  return function kyodaiHouse(d, f, t) {
    const dist = Math.hypot(f.x, f.y) || 1;
    const swell = 0.72 + 0.55 * (0.5 + 0.5 * sinn(t * 0.22 + phase));
    const push = f.load * 0.22 * (f.down ? 1.5 : 1) * swell;
    const ox = (-f.x / dist) * push;
    const oy = (-f.y / dist) * push;
    d.alpha(OPEN + (1 - OPEN) * f.load);
    d.glyph((p) => ({ x: p.x + ox, y: p.y + oy }));
  };
}
