<!-- Applying for a seat? Fill this in. Changing something else? Delete it and
     say what you changed and why. -->

### Which letter

<!-- K Y O D A I — whichever one you drew. Any open one is yours to ask for. -->

### Which discipline

<!-- The collective seats six disciplines and never two of the same, so this is
     the part that decides. Name the thing you actually practise. -->

### Who you are

### What you have made

<!-- Evidence, not a description. Things that exist and that somebody other than
     you judged, accepted, published, shipped or paid for. Links where links
     exist; say where to find it when they do not. -->

### Where you are going

<!-- What you intend to build or learn next in that discipline. A seat is a
     standing claim on an area, so this is half of what it is for. -->

### The letter

<!-- The pen link — it carries the whole drawing, so we see exactly what you
     saw. You describe what your letter does under load; how it gets written is
     up to you, including describing it to a model and pasting the result. -->

### The note

<!-- Ships with your letter, in its file. A story rather than a changelog:
     where the behaviour came from, what you were looking at when you thought of
     it, why this letter. Registration throws without one. -->

---

- [ ] This adds `apex/letters/<ch>-<name>.js` and nothing else
- [ ] It does **not** touch `apex/letters/index.js` — registration is the merge's job
- [ ] `draw` is deterministic: no `Math.random`, no reading the DOM, state kept in `s`
- [ ] It runs without throwing, and it still looks like a letter

Your letter is your drawing from the first frame, at rest and under load. The
house letterform only runs on letters nobody has claimed.

The contract is [`apex/letters/README.md`](https://github.com/PSYKYODAI/psykyodai.com/blob/main/apex/letters/README.md).
