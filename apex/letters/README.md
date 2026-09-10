# Letters

**Two sixes, paired by you.** KYODAI is six letters, so the collective seats six
people, and there are six disciplines. A member is one of each. No gap is held
for a discipline and no letter is kept back for a kind of person: you take
whichever letter you want from the ones going spare, and it belongs to you and
to what you practise from then on.

**You declare one discipline**, not everything you can do. Plenty of programmers
can do economics; what is being asked for is the practice you are here as.

PSY is method rather than people and is nobody's to sign — it runs the house
letter always, and so does an unsigned KYODAI letter, which is why the mark is
whole from the first day.

An unsigned letter is drawn **faint**, and comes up to full ink as the pointer
nears it, so the word shows how much of itself is still unwritten without a caption
saying so. Signing one is what makes it solid. When all six are authored no
house KYODAI letter runs at all, and the branding gets its makeover then — not
before.

**PSY versions as a whole.** The method can change — it is the initial state of
things, not a fixed point — but P, S and Y change together, as one behaviour,
in one version. They are never separately authored, phased or parameterised.
`index.js` refuses to build a roster where the three do not share a single house
function, so this survives somebody deciding `psy(index)` looks tidier.

A claimed letter is yours from the first frame. The registry used to put the
house letterform in front of your drawings as variant 0, so your seat looked
exactly like an open one until somebody pressed it; it does not any more. The
page loads on one of your drawings, and the house letterform is what an
*unclaimed* letter runs and nothing else.

You draw in the letterform's place, every frame, and you may remember what
happened in the last one. Add as many drawings as you like; pressing the letter
cycles them. A letter with a member and no drawing does not register.

## The contract

```js
export default {
  index: 3,                 // position in PSYKYODAI — 3-8, the KYODAI half
  ch: "K",                  // must match WORD[index]
  member: "Chima",
  discipline: "programmer", // what you practise — one of the six in ./index.js
  url: "https://...",       // optional — the seat on the front page links here
  since: "2025",            // member since — the join date, not this letter's
  claimed: "2025",          // when the letter was taken
  note: `...`,              // why this letter; registration throws without one
  draw(d, f, t, s) { ... },
};
```

`discipline` is what you practise. Registration throws on a missing one, on a
name that is not one of the six, and on one somebody here already practises.
`index` is only which letter was free, and the two have nothing to do with each
other.

`draw` runs once per letter per frame. No `Math.random`, no reading the DOM, no
closures over module-level mutable state — but you **may** keep state, in `s`.

### Your scratch space — `s`

```
draw(d, f, t, s) { ... }
```

`s` is a plain object, yours, kept across frames and untouched by the runtime.
It is where momentum, a queue, a trail or a score lives. Without it a letter can
only ever be a function of where the pointer is *right now*, which rules out
anything that accumulates, drains, or answers how fast you moved — so it ruled
out most of what makes a letter worth pressing twice.

The runtime clears `s` when your letter is swapped out and when the box is
resampled on resize. Do not assume a fixed frame rate: derive `dt` from `t` and
clamp it, because a backgrounded tab comes back with a large gap.

### The pen — `d`

Clip space is `-1..1`, origin at the centre of your letter's box, **y pointing
down**. You never see a pixel.

```
d.move(x, y)              move without drawing
d.line(x, y)              draw from the pen to (x, y)
d.circle(x, y, r)
d.arc(x, y, r, from, to)  angles in turns, 0..1
d.dot(x, y, size)         size 0.5..4
d.alpha(a)                0..1, applies until you change it
d.glyph(fn)               your letterform, as points
```

`d.glyph()` hands you the sampled letterform — call it and you get a plain
letter; pass `fn(p) => ({ x, y, alpha, size })` and you get to move it around;
never call it and nobody will ask why. `p` is `{ x, y, seed }` in clip space,
where `seed` is a stable 0..1 hash of the point — use it instead of random.

### The pointer and the clock — `f`, `t`

```
f.x, f.y   the pointer, in your clip space (outside -1..1 when it is elsewhere)
f.load     0..1 — 1 anywhere over your box, falling off with distance
f.down     whether the pointer is held
t          seconds
```

Helpers live in [`./pen.js`](./pen.js): `sinn`, `cosn` (turns, not radians),
`clamp`, `norm`, `mix`, `reach`.

### What is not yours

Ink, stroke weight, and the box. Every letter is drawn in the same ink — the
split between the halves is in the behaviour, not in a colour — and the runtime
fixes the weight as a fraction of cap height, so a drawn stroke carries the same
optical weight as a sampled one at any size. It clips your drawing to your own
box plus a little bleed, so no letter can draw over its neighbours. Non-finite numbers are replaced
rather than propagated. A letter that throws is dropped back to the house letter
for the rest of the session, logged once, and the mark carries on.

We will only delicately hint that your letter had best look like a letter.

## The argument the API makes

Measure each point against the pointer and every point answers for itself.
Work out one offset from the pointer and apply it to every point, and the
letter can only move as one body.

PSY is written the first way. An unclaimed KYODAI letter is written the second.
That is the etymology, enforced by how you use the pointer rather than by a
comment claiming it. A claimed letter is written however its member chose.

## Getting a seat

You do not take one. Seats are given, so spending one is a decision about what
the collective is missing rather than about drawing.

The six disciplines are **programmer**, **economist**, **cognitive scientist**,
**historian**, **artist** and **biologist** — never two of the same. A
coordination layer fails in six ways that do not reduce to each other — it does
not execute as written, it is rational to break, nobody can hold it in their
head, it has no memory of having been tried, it is worth nothing to look at, and
a living system solved it long ago — and each practice is the one that can see
its own failure. That is the test a seventh would have to pass.

Nothing decides in advance which letter goes with which discipline — you do,
when you claim. Pick whichever letter is free and it is yours and your
practice's once the pull request merges.

Ask by opening a pull request with your letter in it.

1. Press an open practice on the [front page](/#collective). The pen opens on
   the first letter going spare, with that practice carried along. Both are
   defaults: switch to any other free letter in the pen, and correct the
   discipline in the pull request if you pressed the wrong box. A letter
   somebody already holds is struck through and cannot be picked.
2. Draw it — at rest and under load, since your drawing is what the letter runs
   from the moment a page loads. Nothing is saved anywhere; the code
   lives in the URL, so the link is the whole artefact.
3. **See it whole.** A letter alone tells you very little; the word is where it
   is judged, next to the other eight.
4. **Propose it.** That hands you a pull request against this repository with
   your letter already written as a module, and asks you the rest: which
   discipline, what you have made, and where you intend to take it.

You do not have to write the code yourself. Describe what your letter should do
under load to any model, paste what it gives you into the pen, and press until
it is the thing you meant. The pen compiles and runs a frame before anything is
proposed, so a broken drawing never reaches a pull request. What is being asked
for is the idea and the judgement about when it is right — not the JavaScript.

Your pull request adds `letters/<ch>-<name>.js` and **nothing else**. It does
not touch `letters/index.js`. Registration is what makes a seat solid, and that
is the merge's job rather than the applicant's — which is the whole difference
between asking for a seat and taking one.

The pen is the instrument, not the door. Drawing there claims nothing.

## Once you have one

This is the part that is yours, and the only part.

1. Your letter is one of the KYODAI indices, 3-8. It is how you sign, and once
   registered it is the letter your practice sits at on the front page.
2. Your letter lives at `letters/<ch>-<name>.js`, and the merge registers it in
   `letters/index.js`.
3. Write the `note`, and write it as a story rather than a changelog: where the
   behaviour came from, what you were looking at when you thought of it, why
   this letter. A letter without a note does not ship. Registration throws on
   one, so this is not a convention anybody has to enforce by hand.

Once it is registered your letter runs your drawing instead of the faint house
letter, and your box on the front page carries your letter, name and practice.
