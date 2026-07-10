/* Brand Tusker — site interactions */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasHover = window.matchMedia && window.matchMedia("(hover: hover)").matches;

  /* ---------- Scroll progress bar ---------- */
  var bar = document.createElement("div");
  bar.className = "scroll-progress";
  document.body.appendChild(bar);

  /* ---------- Header shadow on scroll ---------- */
  var header = document.querySelector(".site-header");
  function onScroll() {
    var st = window.pageYOffset || document.documentElement.scrollTop;
    var h = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (h > 0 ? (st / h) * 100 : 0) + "%";
    if (header) header.classList.toggle("scrolled", st > 12);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Seamless trust marquee ---------- */
  var logos = document.querySelector(".trust .logos");
  if (logos && !logos.querySelector(".logos-track")) {
    var track = document.createElement("div");
    track.className = "logos-track";
    while (logos.firstChild) track.appendChild(logos.firstChild);
    // duplicate for a seamless loop
    track.innerHTML = track.innerHTML + track.innerHTML;
    logos.appendChild(track);
  }

  /* ---------- Hero parallax (mouse) ---------- */
  if (hasHover && !reduceMotion) {
    var hv = document.querySelector(".hero-visual");
    if (hv) {
      var big = hv.querySelector(".hero-card.big"), small = hv.querySelector(".hero-card.small");
      hv.addEventListener("mousemove", function (e) {
        var r = hv.getBoundingClientRect();
        var dx = (e.clientX - r.left - r.width / 2) / r.width;
        var dy = (e.clientY - r.top - r.height / 2) / r.height;
        if (big) big.style.transform = "translate(" + dx * 16 + "px," + dy * 16 + "px)";
        if (small) small.style.transform = "translate(" + dx * -22 + "px," + dy * -22 + "px)";
      });
      hv.addEventListener("mouseleave", function () {
        if (big) big.style.transform = ""; if (small) small.style.transform = "";
      });
    }

    /* ---------- Magnetic buttons (skip form submit) ---------- */
    document.querySelectorAll('.btn:not([type="submit"])').forEach(function (b) {
      b.addEventListener("mousemove", function (e) {
        var r = b.getBoundingClientRect();
        b.style.transform = "translate(" + (e.clientX - r.left - r.width / 2) * 0.18 + "px," +
          (e.clientY - r.top - r.height / 2) * 0.28 + "px)";
      });
      b.addEventListener("mouseleave", function () { b.style.transform = ""; });
    });

    /* ---------- 3D tilt on cards & gallery tiles ---------- */
    document.querySelectorAll(".card, .tile").forEach(function (el) {
      var rafT = null, targetX = 0, targetY = 0;
      el.style.transformStyle = "preserve-3d";
      el.style.willChange = "transform";
      function apply() {
        el.style.transform = "perspective(820px) rotateX(" + targetY + "deg) rotateY(" + targetX +
          "deg) translateY(-8px)";
        rafT = null;
      }
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        targetX = px * 9;   // rotateY
        targetY = -py * 9;  // rotateX
        if (!rafT) rafT = requestAnimationFrame(apply);
      });
      el.addEventListener("pointerleave", function () {
        el.style.transition = "transform .5s cubic-bezier(.22,1,.36,1)";
        el.style.transform = "";
        setTimeout(function () { el.style.transition = ""; }, 500);
      });
    });
  }

  /* ---------- Service mega-menus (built from each page's own offerings) ---------- */
  // Icons kept as small inline SVG paths; `g` maps to the site's gradient chips.
  var IC = {
    sticker: '<path d="M15 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8l6-6V5a2 2 0 0 0-2-2z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M14 21v-4a2 2 0 0 1 2-2h4" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    window: '<rect x="3" y="4" width="18" height="16" rx="2" stroke="currentColor" stroke-width="1.7"/><path d="M3 10h18M12 4v16" stroke="currentColor" stroke-width="1.7"/>',
    vehicle: '<path d="M3 13l2-5a2 2 0 0 1 1.9-1.3h8.2A2 2 0 0 1 17 8l2 5v4H3z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="7" cy="17" r="1.8" stroke="currentColor" stroke-width="1.7"/><circle cx="17" cy="17" r="1.8" stroke="currentColor" stroke-width="1.7"/>',
    floor: '<path d="M3 20l9-15 9 15z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M8 20l4-7 4 7" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    banner: '<path d="M6 3h12v14l-6-3-6 3z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    backlit: '<rect x="4" y="5" width="16" height="11" rx="2" stroke="currentColor" stroke-width="1.7"/><path d="M9 20h6M12 16v4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    led: '<rect x="3" y="5" width="18" height="12" rx="2" stroke="currentColor" stroke-width="1.7"/><path d="M7 20h10M8 9l2 2 2-3 2 3 2-2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    acrylic: '<path d="M5 18l4-12h2l4 12M7 13h6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 6h3v12" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    neon: '<path d="M13 3L5 13h5l-1 8 8-11h-5z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    acp: '<rect x="3" y="4" width="18" height="16" rx="1.5" stroke="currentColor" stroke-width="1.7"/><path d="M3 12h18M9 4v16" stroke="currentColor" stroke-width="1.7"/>',
    safety: '<path d="M12 3l8 4.5v4c0 5-3.4 7.7-8 9-4.6-1.3-8-4-8-9v-4z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 8v4m0 3h.01" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>'
  };
  var GRAD = ["g-orange", "g-teal", "g-gold", "g-plum"];
  var MEGAS = {
    "vinyl-printing.html": {
      eyebrow: "Vinyl Printing",
      blurb: "Vivid, durable film",
      items: [
        { t: "Custom Stickers & Labels", d: "Die-cut, gloss, matte & clear", p: "₹8 /sq.ft", i: "sticker", img: "assets/voucher-coupon.jpg" },
        { t: "Wall & Window Graphics", d: "Murals, frosted & one-way vision", p: "₹45 /sq.ft", i: "window", img: "assets/signage.jpeg" },
        { t: "Vehicle Branding", d: "Partial & full fleet wraps", p: "₹9,999 /veh", i: "vehicle", img: "assets/branding-kit.jpg" },
        { t: "Floor Vinyl", d: "Anti-slip, high-traffic graphics", p: "₹90 /sq.ft", i: "floor", img: "assets/floor-vinyl.jpeg" },
        { t: "Banners", d: "Fabric, Sunpack & Sunboard", p: "₹12 /sq.ft", i: "banner", img: "assets/banners.jpg" },
        { t: "Backlit & Translite", d: "Even-glow light-box film", p: "₹120 /sq.ft", i: "backlit", img: "assets/led-boards.jpg" }
      ]
    },
    "sign-boards.html": {
      eyebrow: "Sign Boards",
      blurb: "Built & installed in-house",
      items: [
        { t: "LED Sign Boards", d: "Bright, day-and-night visible", p: "₹450 /sq.ft", i: "led", img: "assets/led-boards.jpg" },
        { t: "Acrylic Letters", d: "3D acrylic & metal lettering", p: "₹250 /letter", i: "acrylic", img: "assets/signage.jpeg" },
        { t: "Backlit & Glow Signs", d: "Soft, premium light boxes", p: "₹350 /sq.ft", i: "backlit", img: "assets/branding-kit.jpg" },
        { t: "LED Neon Signs", d: "Flexible neon, any shape", p: "₹1,200 /ft", i: "neon", img: "assets/led-boards.jpg" },
        { t: "ACP & Flex Boards", d: "Facades, gantries & frames", p: "₹180 /sq.ft", i: "acp", img: "assets/metal-poster-stand.jpg" },
        { t: "Directional & Safety", d: "Wayfinding & name plates", p: "₹499 /plate", i: "safety", img: "assets/standees.jpg" }
      ]
    }
  };

  /* Keep an open mega panel inside the viewport: centre it on its trigger when
     there's room, otherwise slide it in so neither edge overflows. Driven via
     the --mega-shift CSS var the panel's transform reads. No-op in the mobile
     drawer, where the panel is a static full-width accordion. */
  function positionMega(li, panel) {
    if (window.innerWidth <= 940) { panel.style.removeProperty("--mega-shift"); return; }
    var margin = 12;
    var vw = document.documentElement.clientWidth;
    var w = panel.offsetWidth;                       // capped by CSS to <= vw-24
    var liRect = li.getBoundingClientRect();
    var anchorX = liRect.left + liRect.width / 2;     // panel's pre-transform centre
    var desiredLeft = anchorX - w / 2;               // where translateX(-50%) puts it
    var clampedLeft = Math.max(margin, Math.min(desiredLeft, vw - margin - w));
    panel.style.setProperty("--mega-shift", (clampedLeft - anchorX).toFixed(1) + "px");
  }

  var megaPairs = [];

  document.querySelectorAll(".nav-links > li").forEach(function (li) {
    var link = li.querySelector("a");
    if (!link) return;
    var key = (link.getAttribute("href") || "").split("/").pop();
    var cfg = MEGAS[key];
    if (!cfg) return;

    li.classList.add("has-mega");

    // wrap the label + a caret button so the panel opens without navigating on mobile
    var trigger = document.createElement("span");
    trigger.className = "mega-trigger";
    var caret = document.createElement("button");
    caret.type = "button";
    caret.className = "mega-caret";
    caret.setAttribute("aria-label", "Show " + cfg.eyebrow + " services");
    caret.setAttribute("aria-expanded", "false");
    caret.innerHTML = '<svg viewBox="0 0 24 24" fill="none"><path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    li.insertBefore(trigger, link);
    trigger.appendChild(link);
    trigger.appendChild(caret);

    var rows = cfg.items.map(function (s, n) {
      // Glassy card: 3D image tile + title/desc + price pill (kept inside the card)
      return '<a class="mega-item" href="quote.html">' +
        '<span class="mega-ic ' + GRAD[n % GRAD.length] + '">' +
        '<img src="' + s.img + '" alt="" loading="lazy" draggable="false">' +
        '<span class="mega-ic-glyph"><svg viewBox="0 0 24 24" fill="none">' + (IC[s.i] || "") + '</svg></span>' +
        '<span class="mega-ic-sheen" aria-hidden="true"></span></span>' +
        '<span class="mega-tx">' +
        '<span class="mega-tx-top"><b>' + s.t + '</b><span class="mega-price">' + s.p + '</span></span>' +
        '<span class="mega-desc">' + s.d + '</span>' +
        '<span class="mega-go">Get a quote <svg viewBox="0 0 24 24" fill="none"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
        '</span></a>';
    }).join("");

    var panel = document.createElement("div");
    panel.className = "mega";
    panel.setAttribute("role", "menu");
    panel.innerHTML =
      '<div class="mega-head"><span class="eyebrow">' + cfg.eyebrow + '</span>' +
      '<small>' + cfg.blurb + '</small></div>' +
      '<div class="mega-grid">' + rows + '</div>' +
      '<a class="mega-foot" href="' + key + '">View all ' + cfg.eyebrow +
      ' <svg viewBox="0 0 24 24" fill="none"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></a>';
    li.appendChild(panel);
    megaPairs.push([li, panel]);

    // Re-clamp just before the panel becomes visible (hover, keyboard focus, click)
    li.addEventListener("mouseenter", function () { positionMega(li, panel); });
    li.addEventListener("focusin", function () { positionMega(li, panel); });

    caret.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      var open = li.classList.toggle("open");
      caret.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) { positionMega(li, panel); }
      // in desktop popover mode, only one menu open at a time
      document.querySelectorAll(".has-mega.open").forEach(function (other) {
        if (other !== li) { other.classList.remove("open"); }
      });
    });
  });

  // Keep any visible panel correctly clamped as the viewport resizes.
  window.addEventListener("resize", function () {
    megaPairs.forEach(function (p) { positionMega(p[0], p[1]); });
  });

  /* ---------- Cursor-following 3D tilt on the service icons ---------- */
  // Each icon leans toward the pointer via CSS vars (--rx / --ry) read by the
  // :hover transform. Skipped on coarse/touch pointers and reduced-motion.
  var finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (finePointer && !reduceMotion) {
    document.querySelectorAll(".mega-item").forEach(function (item) {
      var ic = item.querySelector(".mega-ic");
      if (!ic) return;
      item.addEventListener("pointermove", function (e) {
        var r = ic.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;   // -0.5 … 0.5
        var py = (e.clientY - r.top) / r.height - 0.5;
        ic.style.setProperty("--ry", (px * 26).toFixed(2) + "deg");
        ic.style.setProperty("--rx", (-py * 22).toFixed(2) + "deg");
      });
      item.addEventListener("pointerleave", function () {
        ic.style.removeProperty("--rx");
        ic.style.removeProperty("--ry");
      });
    });

    /* ---------- 3D pointer-tilt on the Products & Services cards ---------- */
    // Each card leans toward the pointer (--rx / --ry) and a soft light glare
    // tracks the cursor (--mx / --my); read by the :hover rules in CSS.
    document.querySelectorAll("#products .card").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;   // 0 … 1
        var py = (e.clientY - r.top) / r.height;
        card.style.setProperty("--ry", ((px - 0.5) * 12).toFixed(2) + "deg");
        card.style.setProperty("--rx", (-(py - 0.5) * 12).toFixed(2) + "deg");
        card.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
        card.style.setProperty("--my", (py * 100).toFixed(1) + "%");
      });
      card.addEventListener("pointerleave", function () {
        card.style.removeProperty("--rx");
        card.style.removeProperty("--ry");
        card.style.removeProperty("--mx");
        card.style.removeProperty("--my");
      });
    });
  }

  // click-away closes any open mega popover (desktop)
  document.addEventListener("click", function (e) {
    if (!e.target.closest(".has-mega")) {
      document.querySelectorAll(".has-mega.open").forEach(function (li) {
        li.classList.remove("open");
        var c = li.querySelector(".mega-caret");
        if (c) c.setAttribute("aria-expanded", "false");
      });
    }
  });

  /* ---------- Mobile nav toggle ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var menu = document.querySelector(".nav-menu");
  if (toggle && menu) {
    toggle.addEventListener("click", function () {
      var open = menu.classList.toggle("open");
      toggle.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    menu.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        menu.classList.remove("open");
        toggle.classList.remove("open");
      });
    });
  }

  /* ---------- Reveal on scroll ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && revealEls.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- Animated counters ---------- */
  var counters = document.querySelectorAll("[data-count]");
  if ("IntersectionObserver" in window && counters.length) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target, target = parseFloat(el.getAttribute("data-count"));
        var suffix = el.getAttribute("data-suffix") || "";
        var start = 0, dur = 1400, t0 = performance.now();
        function tick(now) {
          var p = Math.min((now - t0) / dur, 1);
          var val = Math.floor((0.5 - Math.cos(p * Math.PI) / 2) * (target - start) + start);
          el.textContent = val.toLocaleString() + suffix;
          if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
        cio.unobserve(el);
      });
    }, { threshold: 0.4 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  /* ---------- Gallery filter ---------- */
  var filters = document.querySelectorAll(".filter");
  var tiles = document.querySelectorAll(".tile");
  if (filters.length) {
    filters.forEach(function (f) {
      f.addEventListener("click", function () {
        filters.forEach(function (x) { x.classList.remove("active"); });
        f.classList.add("active");
        var cat = f.getAttribute("data-filter");
        tiles.forEach(function (t) {
          var show = cat === "all" || t.getAttribute("data-cat") === cat;
          t.classList.toggle("hide", !show);
        });
      });
    });
  }

  /* ---------- Lightbox ---------- */
  var lb = document.querySelector(".lightbox");
  if (lb) {
    var lbInner = lb.querySelector(".lb-inner");
    document.querySelectorAll(".tile").forEach(function (t) {
      t.addEventListener("click", function () {
        var img = t.querySelector("img");
        var block = t.querySelector(".imgblock");
        if (img) {
          lbInner.className = "lb-inner";
          lbInner.innerHTML = '<img src="' + img.getAttribute("src") + '" alt="' + (img.getAttribute("alt") || "") + '">';
        } else if (block) {
          lbInner.className = "lb-inner imgblock " + block.className.replace("imgblock", "").trim();
          lbInner.setAttribute("data-label", block.getAttribute("data-label") || "");
          lbInner.innerHTML = "";
        } else { return; }
        lb.classList.add("open");
      });
    });
    lb.addEventListener("click", function () { lb.classList.remove("open"); });
  }

  /* ---------- Quote form validation ---------- */
  var form = document.querySelector("#quoteForm");
  if (form) {
    var success = form.querySelector(".form-success");
    var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    function setInvalid(field, on) { if (field) field.classList.toggle("invalid", on); }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = true;

      // required fields (Name, Phone)
      form.querySelectorAll("[data-required]").forEach(function (input) {
        var field = input.closest(".field");
        var val = (input.value || "").trim();
        var bad = !val;
        if (input.type === "tel" && val) bad = !/^[\d][\d\s-]{6,}$/.test(val);
        setInvalid(field, bad);
        if (bad) ok = false;
      });

      // optional email — only validate format if something was typed
      var email = form.querySelector("#email");
      if (email) {
        var ev = email.value.trim();
        var ebad = ev.length > 0 && !emailRe.test(ev);
        setInvalid(email.closest(".field"), ebad);
        if (ebad) ok = false;
      }

      if (!ok) return;
      if (success) {
        success.classList.add("show");
        success.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      form.reset();
    });

    form.querySelectorAll("input, select, textarea").forEach(function (input) {
      input.addEventListener("input", function () {
        var field = input.closest(".field");
        if (field && field.classList.contains("invalid") && input.value.trim())
          field.classList.remove("invalid");
      });
    });
  }

  /* ---------- Theme toggle (light / dark) ---------- */
  var themeBtn = document.querySelector("#themeToggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var root = document.documentElement;
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("bt-theme", next); } catch (e) {}
    });
  }

  /* ---------- Footer year ---------- */
  var yr = document.querySelector("#year");
  if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- Active nav link by path ---------- */
  var path = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav-links a").forEach(function (a) {
    var href = a.getAttribute("href");
    if (href === path || (path === "" && href === "index.html")) a.classList.add("active");
  });
})();
