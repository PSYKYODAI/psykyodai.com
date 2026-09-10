# Design language

The site is a **specification sheet for a system you can put load on**, and the
mark at the top of it is the first instrument on the sheet.

PSYKYODAI designs the layer people coordinate through — deliberately, rather
than letting it accrete out of defaults and whoever shipped first. So the site
is built out of the things you use when you actually measure something:
graticules, hairline rules, tabular figures, an asserted limit drawn dashed and
a measured one drawn solid. Not out of the things that merely signal "technical".

## The mistake this replaces

v1–v4 were near-black with a single cyan accent, set in Space Grotesk. That is
the default look of every developer-tool landing page of the last five years,
and it made the mark compete with a background that was already shouting. It
also meant the site had no quiet register at all: when everything is intense,
the mark cannot be a moment.

## One ground

Everything is on paper: the statement, the areas, the collective, and
**the mark**. The mark is drawn in ink on the same white the text is printed
on, at the top of the document, at masthead size.

An earlier version gave the mark a full-viewport black screen of its own with
the static wordmark below the fold. It printed the word twice, once live and
once dead. There is one wordmark and it is the live one.

Drawing the mark in ink rather than reversing it out of black is what keeps it
part of the document instead of an object parked in front of it: not white
line-art on a black field, a black halftone printed on the page it belongs to.

## Colour: there isn't any

```
--paper    #FFFFFF   ground for the document
--paper-2  #F1F1F1   recessed field on paper
--ink      #0A0A0A   text, rules at full strength
--ink-2    #4A4A4A   secondary prose, captions
--rule     #DCDCDC   hairlines, graticules
--rule-2   #B4B4B4   rules that carry weight
--ghost    #767676   labels — quiet, still AA on paper
```

Black and white, no accent, no exceptions. **State is carried by form** — weight,
rule, dash, fill, inversion — never by hue. A node the change reached inverts to
solid black. A failed reading thickens its rule and gains weight. An asserted
limit is dashed and a measured one is solid. A link sits at full ink against
secondary prose and thickens its underline under the pointer.

This is stricter than a colour system, not a concession to one. Colour is the
lazy way to encode state and it stops working the moment two states need to be
compared at a glance; form survives greyscale, projection, and print.

## The mark is monochrome

Earlier versions coloured PSY white and KYODAI cyan. That was a comment
claiming a split that should be visible in *behaviour* rather than asserted. PSY already reads as a drifting
cloud and KYODAI as a solid travelling body — the difference is legible without
help. So both halves are drawn in `--ink` and the texture does the work. The
site's own argument, applied to the site.

## Two sixes, paired by the member and nobody else

There are six KYODAI letters and six disciplines — **programmer, economist,
cognitive scientist, historian, artist, biologist**. The number matching is a
coincidence of the word, but a member is one of each: a letter they chose and
the one thing they practise, held together.

Six disciplines because a coordination layer fails in six ways that do not
reduce to each other, and each practice is the one that can see its own. That is
the test a seventh would have to pass. Cryptographer was cut under it — a
programmer can learn cryptography, so it was not a sixth failure.

**The collective is one strip of six boxes**, each box a member the collective
has or a member it is missing:

- **A claimed box** carries the letter, the name, and the practice. `K · Chima ·
  programmer` is one fact and is drawn once.
- **An open box** carries the practice and *no letter at all*. It goes to the
  pen, opened on the first letter going spare and carrying the practice. Which
  leftover position a practice is printed in says nothing: it is not the
  practice's letter, and there is no letter drawn there to make it one.

**The strip is the word.** Box n is KYODAI's nth letter and stays that way: a
claimed letter is drawn where it actually falls, so O sits third because O is
the third letter of KYODAI, whoever took it and whenever. The open practices
take the positions nobody is sitting in.

A version packed the claimed boxes to the left instead, so K and O came out as
`K O` with O second. That is not how the word goes, and a strip of the word
that reorders the word is not a strip of it — it was reading the boxes as a
queue of arrivals when they are places in a name.

**The design mistake this replaces, and how this differs from it.** An earlier
seats strip listed the six disciplines as six boxes in the row where the six
letters had been. Box two read as *the second letter is the economist's*, and
hovering a gap offered `/playground/?discipline=cognitive scientist` — so every
gap looked spoken for when nothing of the sort was true. The fix at the time was
to tear the two lists apart and forbid pairing them anywhere.

That fixed the lie by deleting the claim. This fixes it by making the claim
true. The pairing now exists, but it is **made by the member at the moment they
claim, never asserted by the site on their behalf** — which is exactly what an
open box's missing letter guarantees. There is nothing in an open box to read a
reservation off. The applicant is opened on the first free letter because the
pen has to start somewhere, is told in as many words that it is a default, and
every other free letter is one press away; whichever they actually draw is the
one that becomes theirs. A held letter is struck through and unpressable, so
"take any letter" is never offered and then refused.

Nobody is holding a place for a historian, and no letter is waiting for one. A
free letter is free to anybody, whatever they practise.

## PSY versions as a whole

PSY is the method, and the method is the initial state of things rather than a
fixed point — it will change. When it does it changes **entirely, on the record,
as a version**: P, S and Y are one behaviour and are never separately authored,
phased or parameterised. `letters/index.js` hands all three the same function
and throws if they ever stop sharing it; `kyodai(index)` is deliberately the
opposite, giving every letter its own phase, because members are plural and the
method is not.

This is also why the artist seat is safe. A method that can only move as one
whole cannot quietly annex one member's contribution — it either changes all at
once, visibly, or it does not change.

## The mark is provisional, and says so

An unclaimed seat runs the house letter — `kyodai(index)` for the KYODAI half,
`psy` for PSY — so the word is whole from the first day and you can still read
which seats are free. `letters/index.js` gives every seat `draw: house` until
somebody claims it; a member replaces only their own letter's behaviour. That is
already how the roster works and it should stay that way.

A claimed seat is the opposite and must stay that way too: it loads on one of its
member's own drawings, with no house letterform in front of it. The registry used
to prepend one as variant 0, which meant a taken seat and a free one looked the
same until somebody pressed them — the word read as less written than it is.

**When all six seats are filled, the branding gets a makeover.** Everything in
this document is the design for a collective that is one-sixth assembled: the
restraint is doing a job, which is keeping five house letters from looking like
placeholder. Once six authored letters sit in the word, the mark carries the
identity on its own and the surface around it can afford to change. Do not spend
that makeover early — it is the reward for the seats being full, and it is the
one thing on this site that should be designed for six authors rather than one.

## Type

Three faces, three jobs, no overlap.

- **Archivo** — display. The wordmark's sampled letterform, headings, the
  statement's lede. A sturdy grotesque with enough weight in the stems to
  survive being sampled into dots, which Space Grotesk did not have.
- **IBM Plex Serif** — prose. Anything written in sentences. A collective whose
  thesis is that descriptions drift from systems should look like it reads and
  writes, and a serif at a comfortable measure is the cheapest honest way to
  say so.
- **IBM Plex Mono** — data. Labels, keys, meters, instrument output, code,
  anything with digits. Always `tabular-nums`.

Prose sits near 65 characters. Mono labels take `.18em` tracking and uppercase;
prose never does.

## Layout

A 46rem measure, and a spec-sheet grid: a narrow mono label column against a
wide content column. The existing key/value rows were already the right idea and
they set the pattern for everything else.

Rules are hairlines in `--rule`, never boxes with radius. Nothing is a card.
Instruments — the mark included — are drawn as pen traces on a graticule, the
way a plotter would put them on the same paper the text is printed on.

## Motion

One orchestrated moment — the mark, which runs continuously because it is the
instrument. Everything else is still. Hover states change weight and rule, not
position. `prefers-reduced-motion` drops the mark to its static letterform and
the page loses nothing but the animation.

## Outstanding

### The logo is not decided

There is a running wordmark and there is no logo. Everywhere the site has to
hand a single fixed image to something outside it, that gap shows:

- **Favicon.** No page declares one, so all five show the browser's blank
  document glyph — on a site whose argument is that the mark is the first
  instrument on the sheet.
- **Share card.** No `og:` or `twitter:` tags anywhere, so `psykyodai.com`
  posted to X renders as a bare grey link. The site links out to X and GitHub
  from its own colophon, so this is the common case, not an edge one.

Both want the same decision and neither should be drawn separately. When the
logo is settled, cut both assets from the **live pen** — render `mark.js`
against the registry in `letters/` and freeze a frame — rather than redrawing
the letterform by hand in a vector editor. A hand-drawn stand-in would be a
second wordmark, and the whole reason the masthead has no static duplicate is
that there is one wordmark and it is the live one.

Note this is also entangled with the makeover: the mark carries the identity on
its own once six authored letters sit in the word. A logo settled now is a logo
settled for a collective that is one-sixth assembled.

### Smaller, not blocked on the logo

- **Canonical URLs.** No page declares one. Goes in the same `<head>` pass as
  the tags above.
