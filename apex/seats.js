// The collective: six boxes, one per member the collective will have.
//
// A box is a person or the absence of one. A claimed box carries the letter its
// member chose, their name, and the discipline they practise — one fact, drawn
// once. An unclaimed box carries the discipline and nothing else: no letter, no
// placeholder, no held gap.
//
// That missing letter is load-bearing. The version this replaces put six
// discipline boxes exactly where the six letters go, so box two read as *the
// second letter is the economist's* when no such pairing existed. The pairing
// exists now, but only after somebody makes it — so until then there is no
// letter in the box to make it with.
//
// Pressing an unclaimed box goes to the pen, opened on the first letter going
// spare and carrying the discipline. Both are defaults the applicant can
// overrule: every free letter is a button in the playground, and whichever one
// they end up drawing is the one that becomes theirs.

import { slots, firstFree } from "/letters/index.js";

const strip = document.querySelector("[data-seat-slots]");

for (const s of slots) {
  const taken = Boolean(s.member);
  const el = document.createElement("a");
  el.className = `slot ${taken ? "kyo seated" : "open"}`;

  if (taken) {
    if (s.url) el.href = s.url;
    el.innerHTML =
      `<span class="ch">${s.ch}</span>` +
      `<span class="holder">${s.member}</span>` +
      `<span class="practice-tag">${s.discipline}</span>`;
    el.setAttribute(
      "aria-label",
      `${s.ch} — ${s.member}, ${s.discipline}`,
    );
  } else {
    // No letter is named in the label either. The href carries one because the
    // pen has to open on something, not because this discipline is owed it.
    const q = new URLSearchParams({ discipline: s.discipline });
    if (firstFree) q.set("seat", firstFree.ch);
    el.href = `/playground/?${q}`;
    el.innerHTML = `<span class="practice-tag">${s.discipline}</span>`;
    el.setAttribute("aria-label", `${s.discipline} — open, take any free letter`);
  }

  strip?.appendChild(el);
}
