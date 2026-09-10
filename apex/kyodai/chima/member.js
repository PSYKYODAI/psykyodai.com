// A member page.
//
// Everything on it that is not prose comes from the letter module, because that
// module is the member's entry in the collective — the seat, the note, the
// variants and the dates are all already declared there. A page that kept its
// own copies would drift from the mark on the front page, and the drift would be
// invisible until somebody noticed the roster disagreed with itself.
//
// The letter runs here the same way it runs in the masthead: same runtime, same
// clip space, one letter instead of nine. Pressing it cycles the variants, which
// is the runtime's own behaviour and not something this page implements.

import { createMark } from "/mark.js";
import { roster } from "/letters/index.js";

const SLUG = "chima";

const L = roster.find((x) => x.member?.toLowerCase() === SLUG);
if (!L) throw new Error(`no seat held by "${SLUG}"`);

/* ── what he practises ─────────────────────────────────────────────────── */
// Printed from the registry rather than typed into the page: it is the one
// claim here that has to agree with the roster, and a page that named its own
// discipline could claim one the collective never agreed to.
const disciplineEl = document.querySelector("[data-seat-discipline]");
if (disciplineEl) disciplineEl.textContent = L.discipline;

/* ── the letter, running ───────────────────────────────────────────────── */
const host = document.querySelector("[data-seat-letter]");
const nameEl = document.querySelector("[data-variant-name]");
const hintEl = document.querySelector("[data-variant-hint]");

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Nothing is running under reduced motion, so there is nothing to name. The
// readout is written from the registry rather than sitting in the markup as
// text, because the entry variant is the member's and the page must not be able
// to name a drawing the letter is not on.
if (!host || still) document.querySelector(".seat-read")?.remove();

// Nothing runs, so the box shows the plain letterform rather than standing
// empty above the name — the same fallback the masthead keeps.
if (host && still) {
  const glyph = document.createElement("span");
  glyph.className = "seat-still";
  glyph.setAttribute("aria-hidden", "true");
  glyph.textContent = L.ch;
  host.append(glyph);
}

// Pressing only cycles drawings, so one drawing has nothing to press for.
if (L.variants.length < 2) hintEl?.remove();

if (host && !still) {
  let pressed = false;

  createMark(host, {
    letters: [{ ...L }],
    fontScale: 0.5,
    maxSize: 200,
    density: 3,
    align: "left",
    // Name the variant that is actually on screen. The runtime reports it rather
    // than the page guessing, because which one a click lands on is its business.
    onVariant: (_letter, i, count) => {
      const v = L.variants[i % L.variants.length];
      if (nameEl) nameEl.textContent = v.name;
      if (!pressed) {
        pressed = true;
        if (hintEl) hintEl.textContent = `${i + 1} of ${count}`;
      }
    },
  });

  if (nameEl) nameEl.textContent = L.variants[0].name;
}

/* ── the facts the registry already knows ──────────────────────────────── */
const facts = document.querySelector("[data-seat-facts]");
if (facts) {
  // The join year, and nothing else, because nothing else here is new. The
  // discipline is already printed under his name off this same field; the
  // letter he signed is running at portrait size above; and the variant readout
  // beside it names what is on screen. A row that repeated
  // all three around one fact read as a summary of the page you had just read.
  //
  // Every variant listed anywhere is his own now — the house letterform is what
  // an unclaimed letter runs, and no longer stands in front of this one.
  facts.textContent = `since ${L.since}`;
}
