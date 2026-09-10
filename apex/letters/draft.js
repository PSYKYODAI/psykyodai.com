// A draft letter, and the URL it lives in.
//
// There is no backend. A draft is a seat index and a body of code packed into
// the fragment, so a link is the whole artefact — the pen writes one, the piece
// reads one, and a pull request is made out of one.
//
// Compiling lives here too. The pen and the piece must agree on what a letter
// is, down to which helpers are in scope, or a draft would run one way while
// you write it and another way when you show it.

import { sinn, cosn, clamp, norm, mix, reach } from "./pen.js";

export const HELPERS = ["sinn", "cosn", "clamp", "norm", "mix", "reach"];

/* ── the fragment ──────────────────────────────────────────────────────── */

export function encodeDraft(seat, source) {
  const bytes = new TextEncoder().encode(`${seat}|${source}`);
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// Returns null rather than throwing: a fragment is user input arriving from
// anywhere, and every caller's answer to a bad one is the same — ignore it.
export function decodeDraft(raw, isSeat) {
  if (!raw) return null;
  try {
    const b64 = raw.replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const text = new TextDecoder().decode(bytes);
    const cut = text.indexOf("|");
    if (cut < 0) return null;
    const seat = parseInt(text.slice(0, cut), 10);
    if (!Number.isInteger(seat)) return null;
    if (isSeat && !isSeat(seat)) return null;
    return { seat, source: text.slice(cut + 1) };
  } catch {
    return null;
  }
}

/* ── compiling ─────────────────────────────────────────────────────────── */

// The helpers are passed as arguments rather than left on the global, so a
// letter reads the same here as it does in a module under /letters/.
export function compile(src) {
  const fn = new Function("d", "f", "t", "s", ...HELPERS, src);
  return (d, f, t, s) => fn(d, f, t, s, sinn, cosn, clamp, norm, mix, reach);
}

// A pen that records nothing — just enough surface for a dry run.
const PROBE = {
  alpha() {}, move() {}, line() {}, circle() {}, arc() {}, dot() {},
  glyph(fn) { if (fn) fn({ x: 0.1, y: -0.1, seed: 0.42 }); },
};

/* ── a draft, as a letter module ───────────────────────────────────────── */

// The pen edits the body of `draw`. A letter on disk is a module around it, so
// proposing one means writing that module — the same shape letters/README.md
// specifies, with only the helpers the body actually reaches for imported.
//
// `index.js` is deliberately not touched. Registration is what turns a seat
// solid, and that is the merge's job, not the applicant's.
export function asModule(seat, ch, source, discipline = "") {
  const used = HELPERS.filter((h) => new RegExp(`\\b${h}\\b`).test(source));
  const imports = used.length
    ? `import { ${used.join(", ")} } from "./pen.js";\n\n`
    : "";
  const year = String(new Date().getFullYear());
  const body = source
    .split("\n")
    .map((line) => (line.trim() ? `    ${line}` : ""))
    .join("\n");

  return `${imports}export default {
  index: ${seat},
  ch: "${ch}",
  member: "your name",

  // What you practise — one of the six in letters/index.js. Not everything you
  // can do: the one thing you are here as. Prefilled from the practice you came
  // in on; change it if that was not the one. The letter above is whichever you
  // chose to draw, and is yours and this practice's once this merges.
  // Registration throws on an unknown name, and on one somebody already
  // practises here.
  discipline: "${discipline}",

  url: "",              // optional — your seat on the front page links here
  since: "${year}",     // member since
  claimed: "${year}",   // when you took this letter

  // Where the behaviour came from, what you were looking at when you thought
  // of it, why this letter. A story rather than a changelog. Registration
  // throws without one, so this is not a convention anybody enforces by hand.
  note: \`\`,

  draw(d, f, t, s) {
${body}
  },
};
`;
}

// GitHub prefills a new file from the query string and forks on your behalf if
// you cannot push, so the pen can hand somebody a pull request that already
// contains their letter.
export function proposeUrl(repo, seat, ch, source, discipline = "") {
  const url = new URL(`${repo}/new/main`);
  url.searchParams.set("filename", `apex/letters/${ch.toLowerCase()}-your-name.js`);
  url.searchParams.set("value", asModule(seat, ch, source, discipline));
  return url.toString();
}

/* ── running one ───────────────────────────────────────────────────────── */

// Compile, then run one frame off-canvas before it goes near a mark, so a
// letter that throws on its first frame reports here rather than failing
// silently there. Returns { draw } or { error }.
export function prepare(src) {
  let draw;
  try {
    draw = compile(src);
  } catch (err) {
    return { error: `${err.name}: ${err.message}` };
  }
  try {
    draw(PROBE, { x: 0.3, y: -0.2, load: 0.5, down: false }, 1.234, {});
  } catch (err) {
    return { error: `${err.name}: ${err.message}` };
  }
  return { draw };
}
