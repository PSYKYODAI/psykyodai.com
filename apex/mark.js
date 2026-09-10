// The mark, as a thing you can mount anywhere.
//
// Four surfaces use it: the masthead on the homepage, the full-screen piece at
// /piece/, the playground at /playground/ where a letter you are writing runs
// on its own, and a member's page, which runs their letter as a portrait. They
// differ only in size and in which letters they are handed.
//
// A member gets a pen, their letter's box, the pointer, a clock and a scratch
// space, and draws. The runtime keeps only what has to stay shared: colour,
// stroke weight, the box a letter may not draw outside of, and the letterform
// itself, offered as d.glyph() to anyone who wants to start from it.
//
// Every frame is redrawn from nothing. The only thing carried between frames
// is each letter's own `s`, and nothing about the visitor is kept.
//
// Spec: /letters/README.md

const PSY_LEN = 3;

export function createMark(host, opts = {}) {
  const {
    letters,                       // [{ ch, draw, index }]
    density = 3.4,                 // px between sampled points — lower is denser
    // Stroke weight as a fraction of cap height, not pixels. A sampled letter
    // is a dot field roughly 40% covered, so a drawn stroke has to be about
    // this wide to carry the same optical weight as its neighbours — and it has
    // to scale with the box, or a drawn letter reads as a hairline at /piece/
    // size and a slab in the playground.
    weight = 0.05,
    fontScale = 0.155,             // of host width
    maxSize = 132,                 // cap on cap-height, px
    reach = 2.2,                   // pointer falloff, in letter-box widths
    align = "center",              // "center" for a screen of its own, "left" in a document
    minSize = 54,                  // cap height below which the word wraps to more rows
    autoHeight = false,            // let the mark set the host height as it wraps
    onError = null,
    onVariant = null,              // (letter, index, count) when a click cycles one
  } = opts;

  // Both halves take the same ink. PSY reads as a drifting cloud and KYODAI as
  // a solid travelling body, so the split is already visible in the behaviour —
  // colouring it too would assert what the mark is busy demonstrating.
  const cs = getComputedStyle(document.documentElement);
  const COL_PSY = cs.getPropertyValue("--ink").trim() || "#0a0a0a";
  const COL_KYO = COL_PSY;

  const cv = document.createElement("canvas");
  cv.setAttribute("aria-hidden", "true");
  const ctx = cv.getContext("2d", { alpha: true });

  // A letter is a set, not a single drawing. The first one a member lists is the
  // default and is what greets you — a claimed letter loads as its member's own
  // drawing, never as the house letterform — and clicking walks through the rest.
  const variantsOf = (L) => (L.variants?.length ? L.variants : [{ draw: L.draw }]);

  let W = 0, H = 0, cells = [], raf = 0, t = 0, gap = density, capSize = 0;
  let last = 0;
  const failed = new Set();
  const roster = letters.slice();

  // The pointer is eased here, once, so every letter stays a pure function of
  // where it is. `pres` fades in place when the pointer leaves, rather than the
  // load sweeping off across the other letters.
  const ptr = { x: 0, y: 0, ex: 0, ey: 0, on: 0, pres: 0, down: 0, dn: 0 };

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  // A letter that hands back NaN gets the house value rather than a hole.
  const num = (v, d) => (Number.isFinite(v) ? v : d);

  /* ── the pen ───────────────────────────────────────────────────────── */
  // Clip space is -1..1 with the origin at the centre of the letter's box and
  // y pointing down. A letter never sees a pixel.
  let cx = 0, cy = 0, hw = 1, hh = 1, glyph = [], alpha = 1, px = 0, py = 0;

  const X = (x) => cx + num(x, 0) * hw;
  const Y = (y) => cy + num(y, 0) * hh;
  const strokeIt = () => { ctx.globalAlpha = alpha; ctx.stroke(); };

  const d = {
    alpha(v) { alpha = clamp(num(v, 1), 0, 1); },
    move(x, y) { px = X(x); py = Y(y); },
    line(x, y) {
      const nx = X(x), ny = Y(y);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(nx, ny); strokeIt();
      px = nx; py = ny;
    },
    circle(x, y, r) {
      const rr = Math.abs(num(r, 0));
      ctx.beginPath();
      ctx.ellipse(X(x), Y(y), rr * hw, rr * hh, 0, 0, 6.283185307179586);
      strokeIt();
    },
    arc(x, y, r, from, to) {
      const T = 6.283185307179586, rr = Math.abs(num(r, 0));
      ctx.beginPath();
      ctx.ellipse(X(x), Y(y), rr * hw, rr * hh, 0, num(from, 0) * T, num(to, 1) * T);
      strokeIt();
    },
    dot(x, y, size) {
      const s = clamp(num(size, 1.8), 0.5, 4);
      ctx.globalAlpha = alpha;
      ctx.fillRect(X(x), Y(y), s, s);
    },
    // The letterform, for anyone who wants to start from it. Returning nothing
    // draws the point where it sits.
    glyph(fn) {
      for (const p of glyph) {
        const r = (fn ? fn(p) : null) || p;
        const s = clamp(num(r.size, 1.8), 0.5, 4);
        ctx.globalAlpha = clamp(num(r.alpha, alpha), 0, 1);
        ctx.fillRect(X(num(r.x, p.x)), Y(num(r.y, p.y)), s, s);
      }
      ctx.globalAlpha = alpha;
    },
  };

  /* ── boxes and letterforms ─────────────────────────────────────────── */
  // How the word may break, widest first. A letter needs room to be anything
  // more than a letterform, so when nine across would leave each one too narrow
  // the word wraps rather than shrinking: PSY / KYO / DAI puts the three method
  // letters on one line and the six seats on the two below, and one-per-line is
  // the last resort on a phone.
  //
  // The three-way break is the word's own: PSY against KYODAI. A mark showing
  // some other number of letters — the pen, drawing one seat on its own — has
  // no such seam, so it takes one row and the sizing above does the rest.
  const GROUPINGS = roster.length === 9
    ? [[9], [3, 3, 3], Array(9).fill(1)]
    : [[roster.length]];

  // Two ways to choose. A mark with a fixed box has to fit inside it; a mark in
  // the flow of a document picks its break from the width alone and then tells
  // the host how tall to be, so the breakpoints live here and not in the CSS.
  const rowGap = 1.28;
  function grouping() {
    const fits = (g) => {
      const cols = Math.max(...g);
      const byW = (W / cols) * 0.82;
      return Math.min(maxSize, autoHeight ? byW : Math.min(byW, (H / g.length) * 0.72));
    };
    for (const g of GROUPINGS) {
      const size = fits(g);
      if (size >= minSize) return { rows: g, size };
    }
    const g = GROUPINGS[GROUPINGS.length - 1];
    return { rows: g, size: fits(g) };
  }

  // how tall this host needs to be for the break the width implies
  function neededHeight() {
    const { rows, size } = grouping();
    return Math.round(rows.length * size * rowGap);
  }

  function sample() {
    const off = document.createElement("canvas");
    off.width = W; off.height = H;
    const o = off.getContext("2d", { willReadFrequently: true });

    const { rows, size } = grouping();
    capSize = size;
    // The letterform every letter is sampled from. Archivo at 600 — the
    // stems carry enough weight to survive being cut into dots.
    o.font = `600 ${size}px Archivo, ui-sans-serif, system-ui, sans-serif`;
    o.textBaseline = "middle";

    const step = Math.max(2, Math.round(gap));
    const rowH = H / rows.length;
    const wid = roster.map((L) => o.measureText(L.ch).width);

    cells = [];
    let li = 0;
    rows.forEach((count, ri) => {
      const slice = wid.slice(li, li + count);
      const total = slice.reduce((a, b) => a + b, 0);
      // A mark set into a left-aligned document starts on the same edge as the
      // prose; one with a screen to itself centres.
      let x = align === "left" ? 0 : (W - total) / 2;
      const rowTop = ri * rowH;
      const midY = rowTop + rowH / 2;

      for (let k = 0; k < count; k++, li++) {
        const L = roster[li];
        o.clearRect(0, 0, W, H);
        o.fillStyle = "#fff";
        o.fillText(L.ch, x, midY);

        // The cell is the room this letter is given — wider than the letterform
        // it was sampled from, so a letter that wants to be more than a glyph
        // has somewhere to put it.
        const cellL = x, cellR = x + wid[li];
        const x0 = clamp(Math.floor(cellL) - 2, 0, W);
        const x1 = clamp(Math.ceil(cellR) + 2, 0, W);
        const yTop = clamp(Math.floor(rowTop), 0, H);
        const yBot = clamp(Math.ceil(rowTop + rowH), 0, H);
        x += wid[li];

        const bw = Math.max(1, x1 - x0);
        const bh = Math.max(1, yBot - yTop);
        const data = o.getImageData(x0, yTop, bw, bh).data;

        const raw = [];
        let lo = Infinity, hi = -Infinity, top = Infinity, bot = -Infinity;
        for (let sy = 0; sy < bh; sy += step) {
          for (let sx = 0; sx < bw; sx += step) {
            if (data[(sy * bw + sx) * 4 + 3] < 128) continue;
            const ax = x0 + sx, ay = yTop + sy;
            raw.push([ax, ay]);
            if (ax < lo) lo = ax;
            if (ax > hi) hi = ax;
            if (ay < top) top = ay;
            if (ay > bot) bot = ay;
          }
        }
        if (!raw.length) { lo = x0; hi = x1; top = yTop; bot = yBot; }

        const bx = (lo + hi) / 2, by = (top + bot) / 2;
        const bhw = Math.max((hi - lo) / 2, 1), bhh = Math.max((bot - top) / 2, 1);

        cells.push({
          letter: L,
          // A letter's own scratch space, kept across frames so it can
          // integrate: momentum, a queue, a trail. The runtime owns it — cleared
          // when the letter or variant changes — but never read.
          state: {},
          // which of this letter's variants is showing
          vi: 0,
          cx: bx, cy: by, hw: bhw, hh: bhh,
          left: lo, right: hi, top, bottom: bot,
          // the room it may draw into, which is the cell and not the glyph
          clipL: cellL, clipR: cellR, clipT: rowTop, clipB: rowTop + rowH,
          reach: Math.max(bhw, bhh) * reach,
          kyo: li >= PSY_LEN,
          glyph: raw.map(([ax, ay]) => ({
            x: (ax - bx) / bhw,
            y: (ay - by) / bhh,
            seed: Math.abs(Math.sin(ax * 12.9898 + ay * 78.233) * 43758.5453) % 1,
          })),
        });
      }
    });
  }

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const r = host.getBoundingClientRect();
    W = Math.max(1, r.width | 0); H = Math.max(1, r.height | 0);
    if (autoHeight) {
      H = Math.max(1, neededHeight());
      host.style.height = H + "px";
    }
    cv.width = W * dpr; cv.height = H * dpr;
    cv.style.width = W + "px"; cv.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sample();
  }

  /* ── frame ─────────────────────────────────────────────────────────── */
  // rAF hands us a real timestamp, and the clock has to come from that rather
  // than a fixed 1/60. On a 30Hz display or a throttled tab, assuming 60 makes
  // every letter run at half speed; on a 120Hz one it runs at double. Clamped so
  // a backgrounded tab does not come back and teleport everything forward.
  function frame(now) {
    const gap = last === 0 ? 1 / 60 : (now - last) / 1000;
    last = now;
    t += clamp(gap, 0, 0.05);
    ctx.clearRect(0, 0, W, H);

    ptr.ex += (ptr.x - ptr.ex) * 0.22;
    ptr.ey += (ptr.y - ptr.ey) * 0.22;
    ptr.pres += (ptr.on - ptr.pres) * 0.12;
    ptr.dn += (ptr.down - ptr.dn) * 0.2;

    for (const c of cells) {
      // distance from the pointer to this letter's box, zero once inside it
      const gx = Math.max(c.left - ptr.ex, 0, ptr.ex - c.right);
      const gy = Math.max(c.top - ptr.ey, 0, ptr.ey - c.bottom);
      const load = clamp(1 - Math.hypot(gx, gy) / c.reach, 0, 1) * ptr.pres;

      const f = {
        x: (ptr.ex - c.cx) / c.hw,
        y: (ptr.ey - c.cy) / c.hh,
        load,
        down: ptr.dn > 0.5,
      };

      // pen state for this letter
      cx = c.cx; cy = c.cy; hw = c.hw; hh = c.hh;
      glyph = c.glyph; alpha = 1; px = cx; py = cy;

      ctx.save();
      ctx.beginPath();
      ctx.rect(c.clipL, c.clipT, c.clipR - c.clipL, c.clipB - c.clipT);
      ctx.clip();
      ctx.strokeStyle = ctx.fillStyle = c.kyo ? COL_KYO : COL_PSY;
      ctx.lineWidth = Math.max(1, capSize * weight);
      ctx.lineCap = ctx.lineJoin = "round";

      const L = c.letter;
      const vs = variantsOf(L);
      const fn = failed.has(L.index) && L.house ? L.house : vs[c.vi % vs.length].draw;
      try {
        fn(d, f, t, c.state);
      } catch (err) {
        // One member's letter does not get to take the mark down.
        if (!failed.has(L.index)) {
          failed.add(L.index);
          console.warn(`letter ${L.index} "${L.ch}" failed`, err);
          onError?.(L, err);
        }
      }
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    raf = requestAnimationFrame(frame);
  }

  /* ── input ─────────────────────────────────────────────────────────── */
  const move = (e) => {
    const r = cv.getBoundingClientRect();
    const s = e.touches ? e.touches[0] : e;
    ptr.x = s.clientX - r.left;
    ptr.y = s.clientY - r.top;
    if (!ptr.on) { ptr.ex = ptr.x; ptr.ey = ptr.y; }   // arrive where you are
    ptr.on = 1;
  };
  const leave = () => { ptr.on = 0; ptr.down = 0; };
  const cellAt = (px, py) => cells.find(
    (c) => px >= c.clipL && px <= c.clipR && py >= c.clipT && py <= c.clipB);

  // Pressing a letter is how you load it, so cycling has to be the gesture that
  // is not a press: a click that never turned into a drag.
  let downCell = null, downX = 0, downY = 0;
  const onDown = (e) => {
    ptr.down = 1; move(e);
    downCell = cellAt(ptr.x, ptr.y); downX = ptr.x; downY = ptr.y;
  };
  const onUp = () => {
    ptr.down = 0;
    if (downCell && Math.hypot(ptr.x - downX, ptr.y - downY) < 6) {
      const vs = variantsOf(downCell.letter);
      if (vs.length > 1) {
        downCell.vi = (downCell.vi + 1) % vs.length;
        downCell.state = {};
        failed.delete(downCell.letter.index);
        onVariant?.(downCell.letter, downCell.vi, vs.length);
      }
    }
    downCell = null;
  };
  const onResize = () => { cancelAnimationFrame(raf); resize(); last = 0; frame(performance.now()); };

  host.addEventListener("pointermove", move);
  host.addEventListener("pointerdown", onDown);
  host.addEventListener("pointerleave", leave);
  host.addEventListener("touchmove", move, { passive: true });
  host.addEventListener("touchend", leave);
  addEventListener("pointerup", onUp);
  addEventListener("resize", onResize);

  // Sampling before the webfont lands would lock in the wrong letterforms.
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    host.classList.add("live");
    host.appendChild(cv);
    resize();
    frame(performance.now());
  });

  return {
    // swap one letter live — the playground's whole job
    setLetter(index, draw) {
      const L = roster.find((x) => x.index === index);
      if (!L) return;
      L.draw = draw;
      L.variants = [{ name: "yours", kind: "interactive", draw }];
      failed.delete(index);
      // the incoming letter must not inherit the outgoing one's scratch space
      for (const c of cells) if (c.letter.index === index) { c.state = {}; c.vi = 0; }
    },
    setDensity(v) { gap = clamp(v, 2, 8); sample(); },
    resize,
    destroy() {
      cancelAnimationFrame(raf);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerdown", onDown);
      host.removeEventListener("pointerleave", leave);
      host.removeEventListener("touchmove", move);
      host.removeEventListener("touchend", leave);
      removeEventListener("pointerup", onUp);
      removeEventListener("resize", onResize);
      cv.remove();
    },
  };
}
