// K — Chima. The first letter of KYODAI and the first seat taken.
//
// One reading, and it is what the letter loads as:
//
//   flow     the K as a source, shedding ink into a current you can stir.
//
// flow integrates over `s`: it is not a function of the current pointer alone,
// which is the difference between a toy and a lookup table.

const SPINE = [[-0.62, -0.95], [-0.62, 0.95]];
const UPPER = [[0.86, -0.95], [-0.62, 0.08]];
const LOWER = [[-0.62, 0.08], [0.92, 0.95]];
const STROKES = [SPINE, UPPER, LOWER];

const step = (t, s) => Math.min(Math.max(t - s.t, 0), 0.05);

// stable per-index noise, so a letter has a grain rather than a shimmer
const hash = (i) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const lerp = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];

export default {
  index: 3,
  ch: "K",
  member: "Chima",
  discipline: "programmer",   // the one he practises here

  url: "/kyodai/chima/",
  since: "2025",        // member before the first polkadot-sdk contribution
  claimed: "2025",      // took the K the year he joined

  note: `I took the K because it starts the half of the word that means brother,
and because I was the first one here. Nobody had to give it to me. That is worth
saying out loud once.

The letter runs flow from the moment the page loads. It used to sit as the
letterform the runtime hands out until you clicked it, which meant my seat looked
like an empty one to anybody who never pressed anything. A taken letter should
say so on its own.

I drew the strokes rather than borrowing them, so they are three lines whose ends
I chose, and then I made them leak.

Flow says the letter is a source and the page is a current. Ink comes off the
strokes without stopping, gets carried away, and is put back on the letter when
it has drifted long enough — so the K is always coming apart and always being
written again. Put your hand in and you are a slow vortex in the middle of it.

Three strokes. I never move the ends.`,

  // Everything the K does is here. The house letterform is what an unclaimed
  // letter runs, and the registry no longer puts it in front of a claimed one.
  variants: [{
    name: "flow",
    kind: "interactive",
    // The strokes are a source. Ink leaves them continuously, gets carried by a
    // slow curl in the page, and is respawned on the letter when it ages out —
    // so the K is always dissolving and always being rewritten. The pointer is
    // a vortex you can drag through the current.
    draw(d, f, t, s) {
      const N = 190, LIFE = 2.6;
      if (!s.p) {
        s.p = [];
        for (let i = 0; i < N; i++) s.p.push({ x: 0, y: 0, age: hash(i) * LIFE, seed: i });
        s.t = t;
      }
      const dt = step(t, s); s.t = t;

      const seed = (p) => {
        const seg = STROKES[Math.floor(hash(p.seed * 5 + Math.floor(t * 7)) * 3) % 3];
        const u = hash(p.seed * 13 + Math.floor(t * 11));
        const [x, y] = lerp(seg[0], seg[1], u);
        p.x = x; p.y = y; p.age = 0;
      };

      for (const p of s.p) {
        p.age += dt;
        if (p.age > LIFE || Math.abs(p.x) > 1.25 || Math.abs(p.y) > 1.25) seed(p);

        // curl of a cheap scalar field — divergence-free, so it swirls
        const a = p.x * 2.4 + t * 0.35, b = p.y * 2.4 - t * 0.28;
        let vx = Math.sin(b) * 0.42, vy = Math.cos(a) * 0.42;

        if (f.load > 0.02) {
          const dx = p.x - f.x, dy = p.y - f.y;
          const dd = Math.max(Math.hypot(dx, dy), 0.12);
          const k = (f.down ? 1.5 : 0.85) * f.load / dd;
          vx += (-dy / dd) * k; vy += (dx / dd) * k;
        }

        p.x += vx * dt; p.y += vy * dt;

        const fade = 1 - p.age / LIFE;
        d.alpha(0.12 + 0.72 * fade * fade);
        d.dot(p.x, p.y, 1.1 + 1.5 * fade);
      }
      d.alpha(1);
    },
  }],
};
