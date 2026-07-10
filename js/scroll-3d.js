/* Brand Tusker — site-wide scroll-driven 3D conveyor.
   Every content section rides a gentle 3D arc as you scroll: it tips up
   from depth while entering the viewport, settles flat through the middle,
   then recedes over the top as it leaves. Fully scrubbed — scrolling back
   reverses it. The JS only writes two CSS vars per section (--s3p signed
   tilt, --s3a depth amount); the "Scroll-driven 3D conveyor" block in
   style.css maps them to perspective/rotation/opacity.

   Excluded on purpose: the GSAP-pinned cinematic hero (.bt-cine) and the
   experience page's scrollytelling stage (.scrolly) — both already own
   their scroll animation, and transforms would break sticky/pinned layout.
   Reduced motion → no-op. rAF-throttled, culls off-screen sections. */
(function () {
  "use strict";
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var els = Array.prototype.slice.call(
    document.querySelectorAll("section.section, section.page-hero")
  ).filter(function (el) {
    return !el.closest(".bt-cine") && !el.closest(".scrolly");
  });
  if (!els.length) return;

  document.documentElement.classList.add("bt-scroll3d");
  els.forEach(function (el) { el.classList.add("s3d"); });

  var vh = window.innerHeight || 1;
  window.addEventListener("resize", function () { vh = window.innerHeight || 1; onScroll(); });

  function update() {
    ticking = false;
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      var r = el.getBoundingClientRect();
      if (r.bottom < -vh * 0.2 || r.top > vh * 1.2) { // far off-screen: rest flat
        el.style.removeProperty("--s3p");
        el.style.removeProperty("--s3a");
        continue;
      }
      // Entering from below: tilt while the section's top edge is still in
      // the lower 45% of the viewport; flat once it climbs past 55%.
      var enter = (r.top - vh * 0.55) / (vh * 0.45);
      if (enter < 0) enter = 0; else if (enter > 1) enter = 1;
      // Leaving over the top: tilt back once the bottom edge rises above 30%.
      var leave = (vh * 0.3 - r.bottom) / (vh * 0.45);
      if (leave < 0) leave = 0; else if (leave > 1) leave = 1;

      var p = leave > 0 ? -leave : enter;
      var a = leave > enter ? leave : enter;
      el.style.setProperty("--s3p", p.toFixed(3));
      el.style.setProperty("--s3a", a.toFixed(3));
    }
  }

  var ticking = false;
  function onScroll() {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  update();
})();
