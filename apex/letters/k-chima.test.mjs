// Drives Chima's K with a stub pen and checks each variant is a real system:
// flow keeps ink moving and recycles it rather than drifting off the page.
//
//   node apex/letters/k-chima.test.mjs
//
// Every assertion should be breakable. Worked examples:
//   LIFE = 999 in flow    → ink stops being recycled and drifts off the page
//   LIFE = 999 in flow    → ink is never retired on age
//   discipline: "wizard"  → the roster refuses to build at all
//   variants: []          → the roster refuses to build at all
//
// Reads the letter through the registry rather than the module, because what a
// letter ends up running is the registry's answer: it validates the set, and it
// is what decides a claimed letter runs no house drawing.
import { roster, seats, slots, firstFree, DISCIPLINES } from "./index.js";

const K = roster.find((L) => L.member === "Chima");
if (!K) throw new Error("Chima is not on the roster");

function pen() {
  const seg = [], dots = [];
  let borrowed = false;
  return {
    seg, dots,
    get borrowed() { return borrowed; },
    extent() {
      return [...seg, ...dots].reduce(
        (m, [x, y]) => Math.max(m, Math.abs(x), Math.abs(y)), 0);
    },
    alpha() {},
    move(x, y) { seg.push([x, y]); },
    line(x, y) { seg.push([x, y]); },
    circle() {}, arc() {},
    dot(x, y) { dots.push([x, y]); },
    glyph(fn) {
      borrowed = true;
      // stand in for the sampled letterform so a variant that borrows it still
      // registers as having drawn something
      for (let i = 0; i < 60; i++) {
        const p = { x: -1 + (i % 10) / 5, y: -1 + Math.floor(i / 10) / 3, seed: i / 60 };
        const r = (fn ? fn(p) : null) || p;
        dots.push([r.x ?? p.x, r.y ?? p.y]);
      }
    },
  };
}

const V = Object.fromEntries(K.variants.map((v) => [v.name, v]));
const idle = { x: 9, y: 9, load: 0, down: false };

function run(variant, f, frames, s = {}, t0 = 0) {
  let p, t = t0;
  for (let i = 0; i < frames; i++) {
    t += 1 / 60;
    p = pen();
    variant.draw(p, typeof f === "function" ? f(i) : f, t, s);
  }
  return { p, s, t };
}

/* ── the set ────────────────────────────────────────────────────────────── */
const wellFormed = K.variants.every((v) => {
  try {
    const s = {};
    for (let i = 0; i < 6; i++) {
      v.draw(pen(), { x: 0.2, y: -0.1, load: 0.6, down: true }, i / 60, s);
    }
    return !!v.name && !!v.kind && typeof v.draw === "function";
  } catch { return false; }
});
const contained = K.variants.every((v) => {
  const s = {};
  let worst = 0;
  for (let i = 0; i < 300; i++) {
    const p = pen();
    v.draw(p, { x: Math.sin(i / 9) * 1.2, y: Math.cos(i / 7) * 1.2, load: 1, down: true },
      i / 60, s);
    worst = Math.max(worst, p.extent());
  }
  return worst < 1.6;
});
const borrows = Object.fromEntries(K.variants.map((v) => {
  const p = pen(), st = {};
  for (let i = 0; i < 4; i++) v.draw(p, { x: 0.2, y: -0.1, load: 0.6, down: true }, i / 60, st);
  return [v.name, p.borrowed];
}));

/* ── flow ───────────────────────────────────────────────────────────────── */
const flowA = run(V.flow, idle, 30);
const inkMarks = flowA.p.dots.length;
const before = flowA.s.p.map((p) => [p.x, p.y]);
const flowB = run(V.flow, idle, 30, flowA.s, flowA.t);
let flowMoved = 0;
for (let i = 0; i < before.length; i++) {
  flowMoved += Math.hypot(before[i][0] - flowB.s.p[i].x, before[i][1] - flowB.s.p[i].y);
}
const strayed = flowB.s.p.filter((p) => Math.abs(p.x) > 1.3 || Math.abs(p.y) > 1.3).length;
// ink has to be retired on age too, or it just accumulates wherever it drifted
const aged = run(V.flow, idle, 600, flowB.s, flowB.t);
const oldest = Math.max(...aged.s.p.map((p) => p.age));

/* ── what a claimed letter loads as ─────────────────────────────────────── */
// The K is drawn by its member from the first frame. No house letterform stands
// in front of it, so a taken seat never loads looking like a free one.
const opensOwn = K.variants[0].kind !== "house" && K.draw === K.variants[0].draw;
const noHouse = K.variants.every((v) => v.kind !== "house" && v.draw !== K.house);

const checks = [
  ["the letter ships one variant", K.variants.length === 1],
  ["every variant is named, kinded and runs", wellFormed],
  ["no variant escapes its cell", contained],
  ["it loads as its member's drawing, not the house letterform", opensOwn],
  ["no variant of a claimed letter is the house letterform", noHouse],
  ["an unclaimed letter still runs the house letterform",
   seats.filter((s) => !s.member).every(
     (s) => s.variants.length === 1 && s.variants[0].draw === s.house)],
  ["the set is flow", K.variants.map((v) => v.name).join() === "flow"],

  /* ── two sixes, paired by the member and nobody else ──────────────────── */
  ["Chima practises one discipline, and it is programmer",
   K.discipline === "programmer" && DISCIPLINES.includes(K.discipline)],
  ["six letters, one signed",
   seats.length === 6 && seats.filter((s) => s.member).length === 1],
  ["six slots, one filled",
   slots.length === 6 && slots.filter((s) => s.member).length === 1],
  ["no discipline appears twice",
   new Set(slots.map((s) => s.discipline)).size === slots.length],
  ["every discipline is on the strip exactly once",
   DISCIPLINES.every((d) => slots.filter((s) => s.discipline === d).length === 1)],

  // The bug this replaces: six discipline boxes drawn where the six letters go,
  // which made every free letter look reserved for whatever sat in its column.
  // The pairing is real now, so it cannot be forbidden — instead it must be
  // impossible to read one off a box nobody has claimed. These are the two
  // halves of that: an unclaimed letter declares no discipline, and an open box
  // shows no letter to attach one to.
  ["a free letter carries no discipline",
   seats.filter((s) => !s.member).every((s) => !s.discipline)],
  ["an open slot carries no letter",
   slots.filter((s) => !s.member).every((s) => s.ch === null && s.index === null)],

  // The strip is the word. Box n is KYODAI's nth letter, so a claimed letter is
  // drawn where it falls in the word rather than shuffled to the front.
  ["the strip is the word — box n is KYODAI's nth letter",
   slots.length === seats.length
   && slots.every((s, i) => !s.member || (s.ch === seats[i].ch && s.index === seats[i].index))],
  ["a claimed letter keeps its place in the word",
   seats.every((L, i) => !L.member || slots[i].member === L.member)],
  ["open practices fill the seats nobody is sitting in, in order",
   (() => {
     const want = DISCIPLINES.filter((d) => !seats.some((L) => L.discipline === d));
     const got = slots.filter((s) => !s.member).map((s) => s.discipline);
     return got.length === want.length && got.every((d, i) => d === want[i]);
   })()],

  // The letter an applicant is opened on. A default and never a reservation:
  // the only thing that may be true of it is that it is the first one free.
  ["firstFree is the first unclaimed letter in word order",
   firstFree === seats.find((s) => !s.member)],
  ["firstFree is not reserved for anybody",
   firstFree === null || !firstFree.discipline],

  ["the letter is only where he signed",
   K.ch === "K" && K.half === "kyodai"],

  /* ── PSY moves as one ─────────────────────────────────────────────────── */
  ["P, S and Y share one behaviour",
   new Set(roster.filter((L) => L.half === "psy").map((L) => L.house)).size === 1],
  ["PSY is nobody's seat",
   roster.filter((L) => L.half === "psy").every((L) => !L.member && !L.discipline)],

  ["flow keeps ink on the page", inkMarks > 100],
  ["flow actually moves it", flowMoved > 1],
  ["flow recycles ink that drifts off", strayed === 0],
  ["flow retires ink on age", oldest < 3],

  ["flow draws its own", !borrows.flow],
];

let bad = 0;
for (const [name, ok] of checks) {
  console.log(`${ok ? "ok  " : "FAIL"}  ${name}`);
  if (!ok) bad++;
}
console.log(`\nflow   ${inkMarks} marks, moved ${flowMoved.toFixed(1)}, ${strayed} strayed`);
process.exit(bad ? 1 : 0);
