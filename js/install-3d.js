/* Brand Tusker — "LED POWER-ON": scroll-lit product grids.
   Any card grid marked <div class="grid …" data-bt-3d> behaves like a wall of
   sign boards being switched on: as the visitor scrolls, every product card
   flies in from deep 3D space as a dark, unpowered board, and just before it
   locks into its slot the LED tube warms up — a deterministic neon flicker
   (dark → stutter → full glow) with a warm halo that blooms and settles.
   Scrolling back up powers the wall down and sends the boards back into the
   dark. Fully scrubbed from scroll position — no timers, no libraries.

   Mechanics: progress comes from each card's cached LAYOUT offset (measured
   with card transforms neutralised via .bt-measuring), so writing transforms
   never feeds back into the math; document-height changes (hero pin-spacers,
   font swaps) trigger a cheap re-measure. While a card is arriving it carries
   .bt-arriving (pointer-events:none + transition:none); once it lands every
   inline style is cleared so the existing hover tilt / glare / zoom systems
   take over untouched.

   Fallbacks: reduced motion or no JS → the flat CSS grid, exactly as before. */
(function () {
  "use strict";
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var grids = document.querySelectorAll("[data-bt-3d]");
  if (!grids.length) return;

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function outCubic(t) { return 1 - Math.pow(1 - t, 3); }

  // Neon warm-up: mostly off early, stuttering toward steady on.
  var FLICKER = [0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1, 1];

  /* ---------- Instances ---------- */
  var instances = [];
  Array.prototype.forEach.call(grids, function (grid) {
    var cards = Array.prototype.filter.call(grid.querySelectorAll("a.card"), function (c) {
      return c.querySelector(".thumb img");
    });
    if (cards.length < 2) return;

    grid.classList.add("bt-3d-grid");

    var items = cards.map(function (card, i) {
      card.classList.remove("reveal"); // this effect owns the card's entrance now
      return {
        card: card,
        sway: (i % 2 ? 1 : -1) * (10 + (i % 3) * 4), // alternate approach angle
        seed: (i * 5) % FLICKER.length,              // de-sync the flicker per card
        docTop: 0, p: -1, done: false
      };
    });

    instances.push({ grid: grid, items: items });
  });
  if (!instances.length) return;

  /* ---------- Layout measurement (card transforms neutralised) ---------- */
  function measure(inst) {
    inst.grid.classList.add("bt-measuring");
    var sy = window.pageYOffset || document.documentElement.scrollTop;
    inst.items.forEach(function (it) {
      var r = it.card.getBoundingClientRect();
      it.docTop = r.top + sy;
      it.p = -1; // force a re-write with fresh geometry
    });
    inst.grid.classList.remove("bt-measuring");
  }

  /* ---------- Per-frame scrub ---------- */
  function apply(inst, vh, sy) {
    inst.items.forEach(function (it) {
      var top = it.docTop - sy;
      // The board starts arriving as its slot crosses 98% of the viewport
      // and is powered on by 52% — every value is a pure function of p.
      var p = clamp01((vh * 0.98 - top) / (vh * 0.46));
      if (p === it.p) return;
      it.p = p;

      if (p >= 1) {
        if (!it.done) {
          it.done = true;
          it.card.classList.remove("bt-arriving");
          // hand the card back to the native hover tilt / glare / zoom
          it.card.style.transform = "";
          it.card.style.opacity = "";
          it.card.style.filter = "";
          it.card.style.boxShadow = "";
        }
        return;
      }

      if (it.done || it.p === -1 || !it.card.classList.contains("bt-arriving")) {
        it.done = false;
        it.card.classList.add("bt-arriving");
      }

      var e = outCubic(p);
      it.card.style.opacity = clamp01(p / 0.08).toFixed(3);
      it.card.style.transform =
        "translate3d(0," + (70 * (1 - e)).toFixed(1) + "px," + (-620 * (1 - e)).toFixed(1) + "px)" +
        " rotateX(" + (-12 * (1 - e)).toFixed(2) + "deg) rotateY(" + (it.sway * (1 - e)).toFixed(2) + "deg)";

      // LED power phases: dark board → neon stutter → steady glow
      var b; // brightness
      if (p < 0.68) {
        b = 0.26;
      } else if (p < 0.94) {
        var t = (p - 0.68) / 0.26;
        b = FLICKER[(Math.floor(t * FLICKER.length) + it.seed) % FLICKER.length] ? 1.14 : 0.3;
      } else {
        b = 1 + 0.14 * (1 - (p - 0.94) / 0.06); // settle from the bright pop to 1
      }
      var lit = b > 0.5;
      it.card.style.filter = "brightness(" + b.toFixed(3) + ") saturate(" + (lit ? 1 : 0.35) + ")";

      // warm halo blooms with power-on, fades out by touchdown (clean handoff)
      var a = p > 0.68 ? Math.sin(clamp01((p - 0.68) / 0.32) * Math.PI) * (lit ? 0.5 : 0.08) : 0;
      it.card.style.boxShadow = a > 0.01
        ? "0 0 " + (56 * a).toFixed(0) + "px rgba(255,176,32," + a.toFixed(3) + ")"
        : "none";
    });
  }

  /* ---------- Scroll / resize loop ---------- */
  var docH = 0, ticking = false;
  function frame() {
    ticking = false;
    var vh = window.innerHeight || 1;
    var sy = window.pageYOffset || document.documentElement.scrollTop;
    // Pin-spacers, font swaps and image loads all change document height —
    // that's our cue to re-measure the cached layout offsets.
    var dh = document.documentElement.scrollHeight;
    if (dh !== docH) { docH = dh; instances.forEach(measure); }
    instances.forEach(function (inst) { apply(inst, vh, sy); });
  }
  function schedule() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", function () { docH = 0; schedule(); }, { passive: true });
  window.addEventListener("load", function () { docH = 0; schedule(); });
  frame();
})();
