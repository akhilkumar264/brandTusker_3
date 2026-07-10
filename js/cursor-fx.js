/* Brand Tusker — cursor motion
   1) A smooth trailing custom cursor (ring + dot) that reacts to interactive elements.
   2) A cursor-reactive particle constellation in the hero (replaces the 3D scene).
   Performance-gated: disabled on touch / reduced-motion, pauses off-screen. */
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasHover = window.matchMedia && window.matchMedia("(hover: hover)").matches;

  /* ============ 1. Custom cursor (ring + dot) ============ */
  if (hasHover && !reduce) {
    var ring = document.createElement("div"); ring.className = "cur-ring";
    var dot = document.createElement("div"); dot.className = "cur-dot";
    document.body.appendChild(ring); document.body.appendChild(dot);
    document.documentElement.classList.add("has-custom-cursor");

    var mx = window.innerWidth / 2, my = window.innerHeight / 2, rx = mx, ry = my, shown = false;
    window.addEventListener("mousemove", function (e) {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = "translate(" + mx + "px," + my + "px)";
      if (!shown) { shown = true; ring.style.opacity = 1; dot.style.opacity = 1; }
    }, { passive: true });

    (function follow() {
      rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
      ring.style.transform = "translate(" + rx + "px," + ry + "px)";
      requestAnimationFrame(follow);
    })();

    var hoverSel = "a,button,.card,.tile,.filter,summary,.theme-toggle,label.radio,.wa-float";
    document.addEventListener("mouseover", function (e) { if (e.target.closest && e.target.closest(hoverSel)) ring.classList.add("active"); });
    document.addEventListener("mouseout", function (e) { if (e.target.closest && e.target.closest(hoverSel)) ring.classList.remove("active"); });
    window.addEventListener("mousedown", function () { ring.classList.add("down"); });
    window.addEventListener("mouseup", function () { ring.classList.remove("down"); });
    document.addEventListener("mouseleave", function () { ring.style.opacity = 0; dot.style.opacity = 0; });
    document.addEventListener("mouseenter", function () { if (shown) { ring.style.opacity = 1; dot.style.opacity = 1; } });
  }

  /* ============ 2. Hero particle constellation ============ */
  var canvas = document.getElementById("heroFx");
  if (canvas && !reduce) {
    var host = canvas.parentElement;
    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0, parts = [], px = -9999, py = -9999, running = false, rafId = null;
    var colors = ["240,82,31", "255,176,32", "15,157,148", "255,138,61"];
    var RADIUS = 150, RAD2 = RADIUS * RADIUS, LINK = 118, LINK2 = LINK * LINK;

    function build() {
      W = host.clientWidth; H = host.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      canvas.style.width = W + "px"; canvas.style.height = H + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var target = Math.max(28, Math.min(90, Math.round(W * H / 15000)));
      parts = [];
      for (var i = 0; i < target; i++) {
        parts.push({
          x: Math.random() * W, y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35,
          r: 1 + Math.random() * 2.2, c: colors[i % colors.length]
        });
      }
    }

    window.addEventListener("mousemove", function (e) {
      var r = host.getBoundingClientRect();
      px = e.clientX - r.left; py = e.clientY - r.top;
    }, { passive: true });
    host.addEventListener("mouseleave", function () { px = -9999; py = -9999; });

    function step() {
      if (!running) return;
      ctx.clearRect(0, 0, W, H);
      var n = parts.length, i, j;
      for (i = 0; i < n; i++) {
        var p = parts[i];
        var dx = p.x - px, dy = p.y - py, d2 = dx * dx + dy * dy;
        if (d2 < RAD2) {                       // push away from cursor
          var d = Math.sqrt(d2) || 1, f = (RADIUS - d) / RADIUS;
          p.vx += (dx / d) * f * 0.08; p.vy += (dy / d) * f * 0.08;
        }
        p.x += p.vx; p.y += p.vy; p.vx *= 0.985; p.vy *= 0.985;
        // keep a little life in the drift
        if (Math.abs(p.vx) < 0.05) p.vx += (Math.random() - 0.5) * 0.04;
        if (Math.abs(p.vy) < 0.05) p.vy += (Math.random() - 0.5) * 0.04;
        if (p.x < -20) p.x = W + 20; else if (p.x > W + 20) p.x = -20;
        if (p.y < -20) p.y = H + 20; else if (p.y > H + 20) p.y = -20;

        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283);
        ctx.fillStyle = "rgba(" + p.c + ",.9)"; ctx.fill();

        if (d2 < RAD2) {                        // line to cursor
          var a = (1 - Math.sqrt(d2) / RADIUS) * 0.55;
          ctx.strokeStyle = "rgba(240,82,31," + a + ")"; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(px, py); ctx.stroke();
        }
        for (j = i + 1; j < n; j++) {           // links between nearby nodes
          var q = parts[j], ex = p.x - q.x, ey = p.y - q.y, e2 = ex * ex + ey * ey;
          if (e2 < LINK2) {
            var al = (1 - Math.sqrt(e2) / LINK) * 0.26;
            ctx.strokeStyle = "rgba(150,140,130," + al + ")"; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
          }
        }
      }
      rafId = requestAnimationFrame(step);
    }
    function start() { if (running) return; running = true; rafId = requestAnimationFrame(step); }
    function stop() { running = false; if (rafId) cancelAnimationFrame(rafId); rafId = null; }

    var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(build, 150); });
    build();
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        en.forEach(function (e) { e.isIntersecting ? start() : stop(); });
      }, { threshold: 0.02 }).observe(host);
    } else { start(); }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop(); else { var r = host.getBoundingClientRect(); if (r.bottom > 0 && r.top < window.innerHeight) start(); }
    });
  }
})();
