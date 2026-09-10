// The pen.
//
// One letter, on the page by itself. You came here to write that letter, and
// nothing else should be competing for the box. The word is where a letter is
// judged rather than written, and that is /piece/, one press away.
//
// Nothing here claims a seat: the roster this mounts is a copy, so editing
// never touches the real letters. See ../letters/README.md.
//
// There is no backend and nothing is stored. The code lives in the URL, so a
// link is the whole artefact — and the same payload is what /piece/ reads and
// what a pull request is built from.
//
// Shared links carry code, and code from a link runs. It is always visible in
// the editor below the mark before it does anything, which is the mitigation —
// the same bargain every code playground makes.

import { createMark } from "/mark.js";
import { roster, PSY_LEN, WORD, DISCIPLINES } from "/letters/index.js";
import { encodeDraft, decodeDraft, prepare, proposeUrl } from "/letters/draft.js";

const REPO = "https://github.com/PSYKYODAI/psykyodai.com";

const stage = document.querySelector("[data-stage]");
const editor = document.querySelector("[data-code]");
const status = document.querySelector("[data-status]");
const seatBar = document.querySelector("[data-seats]");
const shareBtn = document.querySelector("[data-share]");
const wholeBtn = document.querySelector("[data-whole]");
const proposeBtn = document.querySelector("[data-propose]");
const arrival = document.querySelector("[data-arrival]");

// Where the pen starts: the letter, answering nothing. An open seat draws the
// plain letterform until somebody writes it an answer, so the pen opens on the
// same thing the front page is already showing — and every difference from here
// is yours rather than an example's.
const STARTER = `// Your letter. Right now it draws the letterform and answers nothing.
//
//   f.x, f.y   the pointer, in your letter's own space
//   f.load     0..1 — 1 anywhere over your letter
//   t          seconds
//   s          yours, kept between frames
//
// The pen is documented below. Make it answer.

d.glyph();`;

const SEATS = [...WORD].map((ch, i) => ({ ch, i })).filter(({ i }) => i >= PSY_LEN);
const isSeat = (i) => SEATS.some((s) => s.i === i);

/* ── which seat ────────────────────────────────────────────────────────── */
// ?seat= says which letter you arrived on; the fragment says what you have
// drawn. A fragment is a complete draft, so when both are present it wins.
function askedFor() {
  const raw = new URLSearchParams(location.search).get("seat");
  if (!raw) return null;
  const byIndex = parseInt(raw, 10);
  if (isSeat(byIndex)) return byIndex;
  const hit = SEATS.find((s) => s.ch.toLowerCase() === raw.trim().toLowerCase());
  return hit ? hit.i : null;
}

// ?discipline= says which practice you came for, because the front page sends
// you from a practice rather than from a letter. It travels with the draft and
// lands in the pull request; it does not decide anything here. Checked against
// the six so a hand-edited URL cannot invent a seventh.
const wanted = new URLSearchParams(location.search).get("discipline");
const discipline = DISCIPLINES.includes(wanted) ? wanted : null;

// Which letters are actually going spare. A letter somebody holds is not on
// offer — the front page promises any free letter, and a button that hands you
// an occupied one is that promise broken.
const isFree = (i) => !roster[i]?.member;

// Walking in without saying which letter, you get the first one going spare
// rather than a letter somebody already holds.
const firstOpen = roster.find((L) => L.half === "kyodai" && !L.member);

// An arrival on a taken letter is corrected rather than honoured: ?seat=K when
// Chima holds K opens on the first free letter instead. A draft link gets the
// same treatment, so a fragment cannot put code into a held letter either.
const freeOr = (i) => (i !== null && isFree(i) ? i : null) ?? firstOpen?.index ?? SEATS[0].i;
let seat = freeOr(askedFor());
let source = STARTER;
let lastGood = null;

/* ── the mark ──────────────────────────────────────────────────────────── */
// A copy of the roster, one letter long — all `createMark` needs, because it
// measures the word it is handed rather than the word it expects. The copy is
// also why editing here never mutates the real letters.
let mark = null;

function mount() {
  mark?.destroy();
  mark = createMark(stage, {
    letters: roster.filter((L) => L.index === seat).map((L) => ({ ...L })),
    fontScale: 0.42,
    maxSize: 460,
    density: 3.2,
    onError: (L, err) => fail(`${err.name}: ${err.message}`),
  });

  if (lastGood) mark.setLetter(seat, lastGood);
}

/* ── compiling ─────────────────────────────────────────────────────────── */
function ok(msg) {
  status.textContent = msg;
  status.dataset.state = "ok";
}
function fail(msg) {
  status.textContent = msg;
  status.dataset.state = "fail";
}

function apply() {
  source = editor.value;
  const { draw, error } = prepare(source);
  if (error) { fail(error); return; }

  lastGood = draw;
  mark.setLetter(seat, draw);
  ok(`running in ${WORD[seat]} · ${seat}`);
  writeHash();
}

/* ── the link is the letter ────────────────────────────────────────────── */
function writeHash() {
  history.replaceState(null, "", `#${encodeDraft(seat, source)}`);
}

/* ── controls ──────────────────────────────────────────────────────────── */
function buildSeats() {
  seatBar.textContent = "";
  for (const { ch, i } of SEATS) {
    const b = document.createElement("button");
    b.type = "button";
    const free = isFree(i);
    b.className = `seat-btn${i === seat ? " on" : ""}${free ? "" : " taken"}`;
    b.textContent = ch;
    // A held letter stays in the row — the word is six letters whoever is
    // sitting in them — but it is not on offer, and says whose it is.
    b.disabled = !free;
    b.title = free ? `letter ${i} — free` : `letter ${i} — ${roster[i].member}`;
    b.addEventListener("click", () => {
      if (i === seat) return;
      // Nothing to hand back — the letter being left is the whole mark, and the
      // next one is mounted from scratch.
      seat = i;
      buildSeats();
      mount();
      if (lastGood) ok(`running in ${ch} · ${i}`);
      writeHash();
    });
    seatBar.appendChild(b);
  }
}

shareBtn.addEventListener("click", async () => {
  writeHash();
  try {
    await navigator.clipboard.writeText(location.href);
    ok("link copied — it carries the letter");
  } catch {
    ok("link is in the address bar");
  }
});

// The word is where a letter is judged. Same payload, read by /piece/.
wholeBtn?.addEventListener("click", () => {
  if (!lastGood) { fail("fix the letter before showing it"); return; }
  location.href = `/piece/#${encodeDraft(seat, source)}`;
});

// GitHub caps how much it will take on a URL. A letter is small, but a letter
// that is not says so here rather than arriving as a truncated file.
proposeBtn?.addEventListener("click", () => {
  if (!lastGood) { fail("fix the letter before proposing it"); return; }
  const url = proposeUrl(REPO, seat, WORD[seat], source, discipline ?? "");
  if (url.length > 7500) {
    fail("too long to carry on a URL — copy the link and open a pull request by hand");
    return;
  }
  open(url, "_blank", "noopener");
});

let debounce = 0;
editor.addEventListener("input", () => {
  clearTimeout(debounce);
  debounce = setTimeout(apply, 250);
});

/* ── boot ──────────────────────────────────────────────────────────────── */
function load({ seat: asked, source: src }) {
  const next = freeOr(asked);
  if (next !== seat) {
    seat = next;
    buildSeats();
    mount();
  }
  editor.value = src;
  apply();
}

// Pasting a link into an already-open tab is a same-document navigation, so the
// module never re-runs. Without this the address bar changes and nothing else
// does.
addEventListener("hashchange", () => {
  const next = decodeDraft(location.hash.slice(1), isSeat);
  if (next && next.source !== editor.value) load(next);
});

const fromLink = decodeDraft(location.hash.slice(1), isSeat);
if (fromLink) seat = freeOr(fromLink.seat);

// Coming in from a practice on the front page, say so — and say plainly that
// the letter you landed on is not the one you are owed. The front page promises
// any free letter and this is where that promise is kept or quietly broken.
// Written after the fragment is read: a copied link carries both, and the draft
// decides the letter.
if (arrival && discipline) {
  arrival.hidden = false;
  const on = fromLink
    ? `This draft is on ${WORD[seat]}`
    : `We opened you on ${WORD[seat]} because it was the first letter going spare`;
  arrival.textContent =
    `You came in as the ${discipline}. ${on} — take any other free one above if ` +
    `you would rather. Whichever you draw is the letter that becomes yours.`;
}

editor.value = fromLink ? fromLink.source : source;
buildSeats();
mount();
apply();
