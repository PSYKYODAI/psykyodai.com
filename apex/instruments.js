// Three instruments — three places a description separates from the system it
// describes. They live on /work/supply-chain/ and read on that system, so the
// units here are parcels, rates and scan events rather than anything abstract.
//
//   ENVELOPE     the edge. Tender volume past the committed capacity. It keeps
//                accepting well past the contracted number, then stops moving
//                without raising an exception — which is not the failure the
//                contract describes.
//   DRIFT        time. The quoted rate stays flat because it was quoted once.
//                The invoiced rate walks away from it, reweigh by surcharge.
//   CONSEQUENCE  distance. Drop one field from one scan event. Watch four
//                systems downstream act on it before anyone reads an exception.
//
// Vanilla canvas on purpose: every frame here is driven by state we simulate,
// so a physics or tween library would sit between us and the numbers without
// buying anything. Deps get added when they earn it.

const css = getComputedStyle(document.documentElement);
const C = (n, f) => css.getPropertyValue(n).trim() || f;
// Pen colours, from the tokens in style.css. The instruments are plotter
// traces on the same paper the text is printed on, so INK draws structure and
// the measured line — nothing here invents a colour.
const FG = C("--ink", "#161917");
const KYO = C("--ink", "#0a0a0a");
const DIM = C("--ink-2", "#4e5451");
const GHOST = C("--ghost", "#8d938f");
const WARN = C("--warn", "#9a6b1f");
const FAIL = C("--fail", "#a3302a");
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;

function fitCanvas(cv) {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const r = cv.getBoundingClientRect();
  cv.width = Math.max(1, r.width * dpr);
  cv.height = Math.max(1, r.height * dpr);
  const ctx = cv.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w: r.width, h: r.height };
}

function mono(ctx, size = 10) {
  ctx.font = `500 ${size}px "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace`;
}

/* ══ ENVELOPE ══════════════════════════════════════════════════════════════
   Committed capacity 100. The carrier keeps accepting to 137 — and past that
   the parcels stop moving without anything being rejected. Accepting and not
   moving is not the failure the contract describes. */
function envelope(root) {
  const cv = root.querySelector("canvas");
  const out = root.querySelector("[data-out]");
  const STATED = 100;
  const REAL = 137;

  let load = 0, target = 0, held = false, broken = false, peak = 0;
  const hist = new Array(64).fill(0);
  let raf = 0, t = 0;

  const press = (on) => { held = on; root.classList.toggle("held", on); };
  root.addEventListener("pointerdown", (e) => { e.preventDefault(); press(true); });
  addEventListener("pointerup", () => press(false));
  root.addEventListener("pointerleave", () => press(false));
  root.addEventListener("keydown", (e) => {
    if (e.key === " " || e.key === "Enter") { e.preventDefault(); press(true); }
    if (e.key === "r") { broken = false; peak = 0; load = target = 0; }
  });
  root.addEventListener("keyup", () => press(false));
  root.querySelector("[data-reset]")?.addEventListener("click", (e) => {
    e.stopPropagation(); broken = false; peak = 0; load = target = 0;
  });

  function step() {
    t++;
    target = held ? Math.min(target + 1.9, 190) : Math.max(target - 2.6, 0);
    load += (target - load) * 0.12;
    if (load > peak) peak = load;
    if (load > REAL) broken = true;
    if (broken && load < 6) broken = false;

    // Parcels moving track the tender until the real ceiling; past it they do
    // not degrade gracefully — they stop, while the tender is still accepted.
    // That is the finding.
    let through;
    if (broken) through = Math.random() < 0.12 ? Math.random() * 12 : 0;
    else if (load > STATED) through = load * (1 - (load - STATED) / 260);
    else through = load;
    hist.push(through); hist.shift();

    const { ctx, w, h } = fitCanvas(cv);
    ctx.clearRect(0, 0, w, h);
    const pad = 10, gh = h - pad * 2;
    const scale = (v) => gh * Math.min(v / 190, 1);

    // contracted capacity — dashed, because it is asserted not measured
    const sy = h - pad - scale(STATED);
    ctx.setLineDash([2, 3]); ctx.strokeStyle = GHOST; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, sy); ctx.lineTo(w, sy); ctx.stroke();
    ctx.setLineDash([]);
    mono(ctx, 8.5); ctx.fillStyle = GHOST;
    ctx.fillText("COMMITTED 100", 2, sy - 4);

    // real ceiling, only once discovered
    if (peak > REAL) {
      const ry = h - pad - scale(REAL);
      ctx.strokeStyle = FAIL; ctx.globalAlpha = .55;
      ctx.beginPath(); ctx.moveTo(0, ry); ctx.lineTo(w, ry); ctx.stroke();
      ctx.globalAlpha = 1; ctx.fillStyle = FAIL;
      ctx.fillText("ACTUAL 137", 2, ry - 4);
    }

    const bw = w / hist.length;
    for (let i = 0; i < hist.length; i++) {
      const v = scale(hist[i]);
      const over = hist[i] > STATED;
      ctx.fillStyle = broken && i > hist.length - 14 ? FAIL : over ? WARN : KYO;
      ctx.globalAlpha = .35 + .65 * (i / hist.length);
      ctx.fillRect(i * bw, h - pad - v, Math.max(bw - 1, 1), v);
    }
    ctx.globalAlpha = 1;

    if (out) {
      const n = `TENDERED ${load.toFixed(0).padStart(3, "0")}`;
      out.textContent = broken
        ? `${n}  ·  ACCEPTED AND HELD  ·  nothing rejected, no exception raised`
        : load > STATED
          ? `${n}  ·  past committed capacity, still accepting`
          : `${n}  ·  within committed capacity`;
      out.dataset.state = broken ? "fail" : load > STATED ? "warn" : "ok";
    }
    raf = requestAnimationFrame(step);
  }
  step();
  return () => cancelAnimationFrame(raf);
}

/* ══ DRIFT ════════════════════════════════════════════════════════════════
   The quoted rate is flat because it was quoted once. The invoiced rate walks.
   Scrub to watch the gap.

   Cents throughout, and the display does the dividing. The walk is a trend plus jitter rather than an accumulating random
   walk: an accumulating one wanders to several times the quote inside two
   years, which is not what invoice drift looks like and would make the
   instrument a nicer story than the truth. +16% over 78 weeks is. */
function drift(root) {
  const cv = root.querySelector("canvas");
  const out = root.querySelector("[data-out]");
  const QUOTED = 1250;
  const WEEKS = 78;

  // Deterministic so the artefact is the same for everyone who reads it.
  const series = (() => {
    const a = []; let s = 7;
    for (let i = 0; i < WEEKS; i++) {
      s = (s * 16807) % 2147483647;
      a.push(QUOTED + i * 2.6 + ((s / 2147483647) - 0.5) * 55);
    }
    return a;
  })();

  let cursor = WEEKS - 1, hover = false, raf = 0, shown = cursor;

  const at = (e) => {
    const r = cv.getBoundingClientRect();
    cursor = Math.round(((e.clientX - r.left) / r.width) * (WEEKS - 1));
    cursor = Math.max(0, Math.min(WEEKS - 1, cursor));
  };
  root.addEventListener("pointermove", (e) => { hover = true; at(e); });
  root.addEventListener("pointerleave", () => { hover = false; cursor = WEEKS - 1; });

  function step() {
    shown += (cursor - shown) * 0.25;
    const i = Math.round(shown);
    const { ctx, w, h } = fitCanvas(cv);
    ctx.clearRect(0, 0, w, h);
    const pad = 12, gh = h - pad * 2;
    // Windowed on the quote rather than zeroed: the drift is 16%, so a zero
    // floor would flatten it into the top of the plot and hide the finding.
    const lo = QUOTED * 0.96, hi = Math.max(...series) * 1.02;
    const X = (n) => (n / (WEEKS - 1)) * w;
    const Y = (v) => h - pad - ((v - lo) / (hi - lo)) * gh;

    // the gap
    ctx.beginPath();
    ctx.moveTo(0, Y(QUOTED));
    for (let n = 0; n < WEEKS; n++) ctx.lineTo(X(n), Y(series[n]));
    ctx.lineTo(X(WEEKS - 1), Y(QUOTED));
    ctx.closePath();
    ctx.fillStyle = WARN; ctx.globalAlpha = .1; ctx.fill(); ctx.globalAlpha = 1;

    ctx.setLineDash([2, 3]); ctx.strokeStyle = GHOST; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, Y(QUOTED)); ctx.lineTo(w, Y(QUOTED)); ctx.stroke();
    ctx.setLineDash([]);
    // Right-aligned and under the rule: the trace dips below the quote in the
    // first few weeks and sits well above it by the last, so this is the one
    // corner of the plot the line never reaches.
    mono(ctx, 8.5); ctx.fillStyle = GHOST; ctx.textAlign = "right";
    ctx.fillText(`QUOTED $${(QUOTED / 100).toFixed(2)}`, w - 2, Y(QUOTED) + 11);
    ctx.textAlign = "left";

    ctx.strokeStyle = KYO; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let n = 0; n < WEEKS; n++) n ? ctx.lineTo(X(n), Y(series[n])) : ctx.moveTo(X(n), Y(series[n]));
    ctx.stroke();

    ctx.strokeStyle = hover ? FG : GHOST; ctx.globalAlpha = hover ? .5 : .25;
    ctx.beginPath(); ctx.moveTo(X(i), pad); ctx.lineTo(X(i), h - pad); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = FG;
    ctx.beginPath(); ctx.arc(X(i), Y(series[i]), 2.6, 0, 7); ctx.fill();

    if (out) {
      const d = ((series[i] - QUOTED) / QUOTED) * 100;
      const usd = (c) => `$${(c / 100).toFixed(2)}`;
      out.textContent =
        `WEEK ${String(i).padStart(2, "0")}  ·  quoted ${usd(QUOTED)}  ·  invoiced ${usd(series[i])}  ·  ${d >= 0 ? "+" : ""}${d.toFixed(1)}%`;
      out.dataset.state = Math.abs(d) > 8 ? "warn" : "ok";
    }
    raf = requestAnimationFrame(step);
  }
  step();
  return () => cancelAnimationFrame(raf);
}

/* ══ CONSEQUENCE ══════════════════════════════════════════════════════════
   One field dropped from a scan event. Four systems downstream act on it. */
function consequence(root) {
  const out = root.querySelector("[data-out]");
  const nodes = [...root.querySelectorAll("[data-node]")];
  const btn = root.querySelector("[data-toggle]");
  let on = false, timers = [];

  function apply() {
    timers.forEach(clearTimeout); timers = [];
    if (!on) {
      nodes.forEach((n) => n.classList.remove("hit"));
      out.textContent = "all fields present";
      out.dataset.state = "ok";
      btn.textContent = "Drop weight from scan event";
      return;
    }
    btn.textContent = "Restore field";
    nodes.forEach((n, k) =>
      timers.push(setTimeout(() => {
        n.classList.toggle("hit", n.dataset.node !== "safe");
        const hit = nodes.filter((x) => x.classList.contains("hit")).length;
        out.textContent = `1 field dropped  ·  ${hit} system${hit === 1 ? "" : "s"} acted on it`;
        out.dataset.state = hit ? "fail" : "ok";
      }, REDUCED ? 0 : k * 260)));
  }
  btn.addEventListener("click", () => { on = !on; apply(); });
  apply();
  return () => timers.forEach(clearTimeout);
}

const BOOT = { envelope, drift, consequence };
for (const el of document.querySelectorAll("[data-instrument]")) {
  const fn = BOOT[el.dataset.instrument];
  if (!fn) continue;
  try { fn(el); } catch (err) { console.warn("instrument failed:", el.dataset.instrument, err); }
}
