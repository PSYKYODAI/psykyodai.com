// The mark with a whole screen to itself.
//
// Same runtime as the masthead, same letters. It is louder only because the
// boxes are larger — every letter is written in clip space, so amplitude scales
// with the room it is given and nobody had to tune a second set of numbers.
//
// It is also where a draft letter is judged, because a letter is only worth
// anything next to the other eight. The pen sends one here in the fragment.

import { createMark } from "/mark.js";
import { roster, PSY_LEN, WORD } from "/letters/index.js";
import { decodeDraft, prepare } from "/letters/draft.js";

const HOST = document.querySelector("[data-stage]");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const isSeat = (i) => i >= PSY_LEN && i < WORD.length;

const mark = HOST && !still
  ? createMark(HOST, {
      letters: roster,
      fontScale: 0.115,      // nine letters across a full viewport
      maxSize: 460,
      density: 3.2,
      reach: 2.6,
    })
  : null;

mountDraft(mark);

/* ── a draft, arriving in the fragment ─────────────────────────────────── */

// A draft that cannot run still says why, rather than the link doing nothing:
// the letter is held by a member, or nothing is running under reduced motion.
function blocked(draft) {
  const L = roster[draft.seat];
  if (L.member) return `${L.ch} is ${L.member}'s — a draft cannot run on a taken letter`;
  if (!mark) return `${L.ch} · a draft letter, not run — motion is reduced`;
  return null;
}

function mountDraft(mark) {
  const draft = decodeDraft(location.hash.slice(1), isSeat);
  if (!draft) return;

  const bar = document.querySelector("[data-draft]");
  const what = document.querySelector("[data-draft-what]");
  const runBtn = document.querySelector("[data-draft-run]");
  const srcBtn = document.querySelector("[data-draft-source]");
  const pen = document.querySelector("[data-draft-pen]");
  const code = document.querySelector("[data-draft-code]");

  code.textContent = draft.source;
  pen.href = `/playground/${location.hash}`;
  bar.hidden = false;

  // Coming straight from the pen, you are looking at code you just wrote. A
  // link opened from anywhere else — another site, a message, no referrer at
  // all — is somebody else's code, and gets read before it runs. A sender
  // cannot forge the referrer the recipient's browser sends, so this holds.
  let sameOrigin = false;
  try {
    sameOrigin = Boolean(document.referrer) &&
      new URL(document.referrer).origin === location.origin;
  } catch {}

  function run() {
    const { draw, error } = prepare(draft.source);
    if (error) {
      what.textContent = `draft letter — ${error}`;
      return;
    }
    mark.setLetter(draft.seat, draw);
    what.textContent = `${WORD[draft.seat]} · a draft letter`;
    runBtn.hidden = true;
  }

  srcBtn.addEventListener("click", () => { code.hidden = !code.hidden; });
  runBtn.addEventListener("click", run);

  const why = blocked(draft);
  if (why) {
    what.textContent = why;
  } else if (sameOrigin) {
    run();
  } else {
    what.textContent = `${WORD[draft.seat]} · a draft letter, not yet run`;
    runBtn.hidden = false;
    code.hidden = false;
  }
}
