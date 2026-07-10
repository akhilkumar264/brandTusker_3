/* =========================================================
   Brand Tusker — Cinematic Scroll Hero
   Vanilla-JS port of the "cinematic-landing-hero" React component.
   Requires GSAP + ScrollTrigger (loaded via CDN before this file).
   ========================================================= */
(function () {
  "use strict";

  var container = document.querySelector(".bt-cine");
  if (!container || typeof gsap === "undefined") return;

  gsap.registerPlugin(ScrollTrigger);

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var mainCard = container.querySelector(".main-card");
  var mockup = container.querySelector(".phone");
  var counterEl = container.querySelector(".counter-val");
  var metricValue = parseInt(container.getAttribute("data-metric"), 10) || 1200;

  /* -------------------------------------------------------
     Reduced-motion fallback: reveal everything, no pinning.
  ------------------------------------------------------- */
  if (reduceMotion) {
    gsap.set(container.querySelectorAll(".gsap-reveal"), { visibility: "visible" });
    if (counterEl) counterEl.innerHTML = metricValue;
    var pr = container.querySelector(".progress-ring");
    if (pr) pr.style.strokeDashoffset = 60;
    return;
  }

  /* -------------------------------------------------------
     1. Mouse parallax (rAF-throttled) — card sheen + phone tilt
  ------------------------------------------------------- */
  var raf = 0;
  function onMove(e) {
    if (window.scrollY > window.innerHeight * 2) return;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(function () {
      if (!mainCard || !mockup) return;
      var rect = mainCard.getBoundingClientRect();
      mainCard.style.setProperty("--mouse-x", (e.clientX - rect.left) + "px");
      mainCard.style.setProperty("--mouse-y", (e.clientY - rect.top) + "px");

      var xVal = (e.clientX / window.innerWidth - 0.5) * 2;
      var yVal = (e.clientY / window.innerHeight - 0.5) * 2;
      gsap.to(mockup, {
        rotationY: xVal * 12,
        rotationX: -yVal * 12,
        ease: "power3.out",
        duration: 1.2,
      });
    });
  }
  window.addEventListener("mousemove", onMove);

  /* -------------------------------------------------------
     2. Cinematic scroll timeline
  ------------------------------------------------------- */
  var isMobile = window.innerWidth < 768;

  var ctx = gsap.context(function () {
    gsap.set([".hero-eyebrow", ".hero-intro"], { autoAlpha: 0, y: 24 });
    gsap.set(".text-track", { autoAlpha: 0, y: 60, scale: 0.85, filter: "blur(20px)", rotationX: -20 });
    gsap.set(".text-days", { autoAlpha: 1, clipPath: "inset(0 100% 0 0)" });
    gsap.set(".main-card", { y: window.innerHeight + 200, autoAlpha: 1 });
    gsap.set([".card-left-text", ".card-right-text", ".mockup-scroll-wrapper", ".floating-badge", ".phone-widget"], { autoAlpha: 0 });

    var introTl = gsap.timeline({ delay: 0.3 });
    introTl
      .to(".hero-eyebrow", { duration: 1, autoAlpha: 1, y: 0, ease: "power3.out" })
      .to(".text-track", { duration: 1.8, autoAlpha: 1, y: 0, scale: 1, filter: "blur(0px)", rotationX: 0, ease: "expo.out" }, "-=0.6")
      .to(".text-days", { duration: 1.4, clipPath: "inset(0 0% 0 0)", ease: "power4.inOut" }, "-=1.0")
      .to(".hero-intro", { duration: 1.2, autoAlpha: 1, y: 0, ease: "power3.out" }, "-=0.8");

    var scrollTl = gsap.timeline({
      scrollTrigger: {
        trigger: container,
        start: "top top",
        end: "+=4000",
        pin: true,
        scrub: 1,
        anticipatePin: 1,
      },
    });

    scrollTl
      .to([".hero-text-wrapper", ".bg-grid-theme"], { scale: 1.15, filter: "blur(20px)", opacity: 0.2, ease: "power2.inOut", duration: 2 }, 0)
      // 3D sign boards + Spline robot recede with the intro text (opacity only — cheap)
      .to(["#hero3d", ".spline-first"], { opacity: 0.15, ease: "power2.inOut", duration: 2 }, 0)
      .to(".main-card", { y: 0, ease: "power3.inOut", duration: 2 }, 0)
      .to(".main-card", { width: "100%", height: "100%", borderRadius: "0px", ease: "power3.inOut", duration: 1.5 })
      .fromTo(".mockup-scroll-wrapper",
        { y: 300, z: -500, rotationX: 50, rotationY: -30, autoAlpha: 0, scale: 0.6 },
        { y: 0, z: 0, rotationX: 0, rotationY: 0, autoAlpha: 1, scale: 1, ease: "expo.out", duration: 2.5 }, "-=0.8"
      )
      .fromTo(".phone-widget", { y: 40, autoAlpha: 0, scale: 0.95 }, { y: 0, autoAlpha: 1, scale: 1, stagger: 0.15, ease: "back.out(1.2)", duration: 1.5 }, "-=1.5")
      .to(".progress-ring", { strokeDashoffset: 60, duration: 2, ease: "power3.inOut" }, "-=1.2")
      .to(".counter-val", { innerHTML: metricValue, snap: { innerHTML: 1 }, duration: 2, ease: "expo.out" }, "-=2.0")
      .fromTo(".floating-badge", { y: 100, autoAlpha: 0, scale: 0.7, rotationZ: -10 }, { y: 0, autoAlpha: 1, scale: 1, rotationZ: 0, ease: "back.out(1.5)", duration: 1.5, stagger: 0.2 }, "-=2.0")
      .fromTo(".card-left-text", { x: -50, autoAlpha: 0 }, { x: 0, autoAlpha: 1, ease: "power4.out", duration: 1.5 }, "-=1.5")
      .fromTo(".card-right-text", { x: 50, autoAlpha: 0, scale: 0.8 }, { x: 0, autoAlpha: 1, scale: 1, ease: "expo.out", duration: 1.5 }, "<")
      // Hold on the fully composed scene, then the pin releases and the whole scene scrolls
      // away naturally into the page below — no blank exit frame, no empty fly-up.
      .to({}, { duration: 2 });
  }, container);

  window.addEventListener("beforeunload", function () {
    window.removeEventListener("mousemove", onMove);
    cancelAnimationFrame(raf);
    ctx.revert();
  });
})();
