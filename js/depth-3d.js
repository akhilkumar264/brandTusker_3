/* Brand Tusker — shared 3D depth language.
   Powers the CSS in the "3D DESIGN LANGUAGE" block of style.css:
   - adds html.bt-depth so depth styles only apply when JS is running
   - footer columns rise from depth via IntersectionObserver (.d3d-in)
   - pointer-follow tilt vars (--rx / --ry) on quotes, steps, CTA band
   - cursor glare vars (--mx / --my) on cards, tiles, the quote form
   - scroll parallax var (--pp, -1…1 viewport progress) on section
     headers, CTA bands and the footer glow.
   All writes are CSS custom properties (no layout reads in hot paths
   beyond one getBoundingClientRect per event, rAF-throttled).
   Guards: prefers-reduced-motion users get static depth only; coarse
   pointers never receive tilt/glare listeners. */
(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.add("bt-depth");

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- Footer: columns rise from depth when scrolled into view ---------- */
  var footer = document.querySelector(".site-footer");
  if (footer) {
    if (reduceMotion || !("IntersectionObserver" in window)) {
      footer.classList.add("d3d-in");
    } else {
      var fio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add("d3d-in"); fio.unobserve(en.target); }
        });
      }, { threshold: 0.12 });
      fio.observe(footer);
    }
  }

  if (reduceMotion) return; /* calm fallback: no tilt, glare or parallax */

  /* ---------- Pointer tilt + glare (fine pointers only) ---------- */
  if (finePointer) {
    /* Elements that lean toward the cursor (CSS reads --rx / --ry).
       amp = degrees edge-to-edge. */
    var TILT = [
      { sel: ".quote", amp: 10 },
      { sel: ".step", amp: 5 },
      { sel: ".cta-band", amp: 2.6 }
    ];
    TILT.forEach(function (cfg) {
      Array.prototype.forEach.call(document.querySelectorAll(cfg.sel), function (el) {
        var raf = null, rx = "0deg", ry = "0deg";
        function apply() {
          el.style.setProperty("--rx", rx);
          el.style.setProperty("--ry", ry);
          raf = null;
        }
        el.addEventListener("pointermove", function (e) {
          var r = el.getBoundingClientRect();
          var px = (e.clientX - r.left) / r.width - 0.5;
          var py = (e.clientY - r.top) / r.height - 0.5;
          ry = (px * cfg.amp).toFixed(2) + "deg";
          rx = (-py * cfg.amp).toFixed(2) + "deg";
          if (!raf) raf = requestAnimationFrame(apply);
        });
        el.addEventListener("pointerleave", function () {
          el.style.removeProperty("--rx");
          el.style.removeProperty("--ry");
        });
      });
    });

    /* Soft light glare that follows the cursor (--mx / --my).
       The WebGL product grid (#products) has its own system — skip it.
       The CTA band uses the vars in its background, not .bt-glare::after
       (its ::after is the parallax dot layer). */
    Array.prototype.forEach.call(
      document.querySelectorAll(".card, .tile, .form-card, .cta-band"),
      function (el) {
        if (el.closest("#products")) return;
        if (!el.classList.contains("cta-band")) el.classList.add("bt-glare");
        var raf = null, mx = "50%", my = "50%";
        function apply() {
          el.style.setProperty("--mx", mx);
          el.style.setProperty("--my", my);
          raf = null;
        }
        el.addEventListener("pointermove", function (e) {
          var r = el.getBoundingClientRect();
          mx = ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%";
          my = ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%";
          if (!raf) raf = requestAnimationFrame(apply);
        });
      }
    );
  }

  /* ---------- Scroll parallax: --pp is -1…1 viewport progress ---------- */
  var pxEls = Array.prototype.slice.call(document.querySelectorAll(".sec-head, .cta-band, .site-footer"));
  if (pxEls.length) {
    var ticking = false;
    var update = function () {
      var vh = window.innerHeight || 1;
      pxEls.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < -120 || r.top > vh + 120) return; /* off-screen: skip */
        var p = (r.top + r.height / 2 - vh / 2) / vh;
        if (p > 1) p = 1; else if (p < -1) p = -1;
        el.style.setProperty("--pp", p.toFixed(3));
      });
      ticking = false;
    };
    var onScroll = function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  }
})();
