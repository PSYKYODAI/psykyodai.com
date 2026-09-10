// The masthead. The mark at the top of the document. Under reduced motion the
// plain HTML wordmark stays and nothing mounts.
//
// This is the only wordmark on the page — there is no static one underneath it.
// /piece/ runs the same mark with a screen to itself; every letter is written in
// clip space, so that is the same numbers in a bigger box, not a second tuning.

import { createMark } from "/mark.js";
import { roster } from "/letters/index.js";

// Earlier versions kept a visitor trace and an activity cache in localStorage.
// Both are gone; clear them so nothing of ours is left in anyone's browser.
try {
  localStorage.removeItem("psy.trace");
  localStorage.removeItem("psy.activity");
} catch {}

const HOST = document.querySelector("[data-hero]");

// The mark carries no caption. Which letter is whose is shown by the seats
// further down, and what a letter does is shown by leaning on it.
if (HOST && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const mark = createMark(HOST, {
    letters: roster,
    fontScale: 0.145,      // nine letters across the plate measure
    maxSize: 128,
    align: "left",         // the document is left-aligned; so is its mark
    density: 3.2,
    reach: 2.6,
    minSize: 46,
    autoHeight: true,      // the mark wraps, then tells the masthead how tall to be
  });

  // Pushes, pull requests, reviews and comments count; stars and follows do
  // not. It only makes the letterform denser. If the API is unreachable the
  // default stands.
  fetch("https://api.github.com/users/PSYKYODAI/events/public?per_page=100",
    { headers: { Accept: "application/vnd.github+json" } })
    .then((r) => (r.ok ? r.json() : null))
    .then((ev) => {
      if (!Array.isArray(ev)) return;
      const n = ev.filter((e) => ["PushEvent", "PullRequestEvent",
        "PullRequestReviewEvent", "IssueCommentEvent"].includes(e.type)).length;
      mark.setDensity(4.2 - n * 0.06);
    })
    .catch(() => {});
}
