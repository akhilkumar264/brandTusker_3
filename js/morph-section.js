/* Brand Tusker — reusable scroll-driven particle-morph SECTION (Three.js r161, core only)
   js/morph-section.js

   A self-contained, embeddable version of the "From Spark to Sign" technique
   used on experience.html: ~14,000 additive glowing particles morph between a
   VARIABLE number of themed forms (2–6) as the visitor scrolls a bounded
   section. Every particle carries one vertex-position + colour attribute per
   form; a vertex shader blends neighbouring targets from a single progress
   uniform with per-particle staggered easing, a mid-morph swirl/burst arc,
   curl-style drift and twinkle. The fragment shader draws a hot core + soft
   halo so additive points read as bloom without post-processing.

   USAGE — the module finds every `.morph-scene` on the page and boots an
   independent instance per element:

     <section class="morph-scene" data-forms="spark,text:VINYL,ribbon,logo"
              data-accent="#33c6ff" aria-label="...">
       <div class="morph-stage" aria-hidden="true">
         <div class="morph-pin">
           <canvas class="morph-canvas"></canvas>
           <div class="morph-vignette"></div>
         </div>
       </div>
       <article class="morph-chapter left"><div class="inner">…</div></article>
       …one .morph-chapter per form; each is 100vh of scroll…
     </section>

   CONFIG — `data-forms` is a comma list of form tokens (2–6 of them):
     spark        swirling ember nebula with a white-hot core
     text:WORD    WORD as a glowing outline over a faint blueprint grid
                  (tinted by data-accent, default electric cyan)
     ribbon       flowing rainbow ink ribbon (CMYK come to life)
     ledframe     glowing 3D LED signboard frame (edges, braces, LED matrix)
     logo         the Brand Tusker crest sampled from assets/logo.png
                  (filled "TUSKER" text until the image loads)
   `data-accent`  optional #rrggbb tint for text outlines / backdrop.

   The i-th `.morph-chapter` pairs with the i-th form; its `left|right|center`
   class also decides which side the particle form drifts to. Progress comes
   from the SECTION's own bounding rect (not page scroll), is initialised from
   the current scroll position, and the canvas renders only while the section
   is on screen and the tab is visible. DPR is capped at 2 (1.5 on coarse
   pointers).

   Fallbacks: no WebGL → dark section, all chapter text revealed; reduced
   motion → one static composed frame of the final form + all text revealed. */

import * as THREE from "./vendor/three.module.js";

(function () {
  "use strict";

  var scenes = document.querySelectorAll(".morph-scene");
  if (!scenes.length) return;

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var coarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  var LOGO_FONT = "'Arial Black', 'Poppins', Arial, sans-serif";
  var N = 14000; // per instance — modest: these pages already run other WebGL

  function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { return t * t * (3 - 2 * t); }

  /* Draw on a 2D canvas, read pixels, scatter particles over lit pixels. */
  function sampleShape(w, h, worldW, zJit, draw, colorFn, pos, col, start, end, accept) {
    var cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    var ctx = cv.getContext("2d", { willReadFrequently: true });
    draw(ctx, w, h);
    var data = ctx.getImageData(0, 0, w, h).data;
    var pts = [];
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var o = (y * w + x) * 4;
        if (data[o + 3] > 90 && (!accept || accept(data[o], data[o + 1], data[o + 2]))) pts.push(x, y);
      }
    }
    var count = pts.length / 2, sc = worldW / w, c = new THREE.Color();
    for (var i = start; i < end; i++) {
      var px, py, r = 255, g = 255, b = 255;
      if (count > 0) {
        var k = (Math.random() * count) | 0;
        px = pts[k * 2]; py = pts[k * 2 + 1];
        var di = (py * w + px) * 4;
        r = data[di]; g = data[di + 1]; b = data[di + 2];
      } else { px = Math.random() * w; py = Math.random() * h; }
      pos[i * 3] = (px - w / 2 + (Math.random() - 0.5) * 1.4) * sc;
      pos[i * 3 + 1] = (h / 2 - py + (Math.random() - 0.5) * 1.4) * sc;
      pos[i * 3 + 2] = (Math.random() - 0.5) * zJit;
      colorFn(px / w, py / h, c, r, g, b);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
  }

  /* Fit-and-stroke (or fill) a word centred on a canvas. */
  function drawWord(ctx, w, h, word, outline) {
    var f = 220;
    ctx.font = "900 " + f + "px " + LOGO_FONT;
    var tw = Math.max(1, ctx.measureText(word).width);
    f = Math.floor(f * (w * 0.93) / tw);
    ctx.font = "900 " + f + "px " + LOGO_FONT;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    if (outline) {
      ctx.lineWidth = Math.max(4, f * 0.03); ctx.strokeStyle = "#fff";
      ctx.strokeText(word, w / 2, h / 2 + f * 0.05);
    } else {
      ctx.fillStyle = "#fff";
      ctx.fillText(word, w / 2, h / 2 + f * 0.05);
    }
  }

  /* ============ Form builders — each fills pos/col arrays of length N*3 ============ */

  /* spark: ember nebula, white-gold core + spiral disc + stray cyan sparks */
  function buildSpark(pos, col) {
    for (var i = 0; i < N; i++) {
      var x, y, z, cr, cg, cb;
      if (i < N * 0.2) {
        var rr = Math.abs(gauss()) * 0.9;
        var th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
        x = Math.sin(ph) * Math.cos(th) * rr; y = Math.sin(ph) * Math.sin(th) * rr; z = Math.cos(ph) * rr;
        cr = 1.6; cg = 1.25; cb = 0.8;
      } else {
        var t = Math.random();
        var rad = 0.7 + Math.pow(t, 0.62) * 5.2;
        var arm = (i % 3) * (Math.PI * 2 / 3);
        var a = arm + rad * 0.6 + gauss() * 0.35;
        x = Math.cos(a) * rad;
        z = Math.sin(a) * rad * 0.55;
        y = gauss() * 1.3 * Math.exp(-rad * 0.16);
        var hot = Math.max(0, 1 - rad / 6);
        if (Math.random() < 0.06) { cr = 0.35; cg = 0.75; cb = 1.5; }
        else { cr = 0.55 + hot * 1.05; cg = 0.16 + hot * 0.55; cb = 0.05 + hot * 0.16; }
      }
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      col[i * 3] = cr; col[i * 3 + 1] = cg; col[i * 3 + 2] = cb;
    }
  }

  /* text: glowing outlined word over a faint blueprint grid, tinted by accent */
  function buildText(word, accent, pos, col) {
    var nGrid = (N * 0.12) | 0;
    for (var i = 0; i < nGrid; i++) {
      var gx, gy;
      if (Math.random() < 0.5) { gy = (((Math.random() * 7) | 0) - 3) * 0.92; gx = (Math.random() - 0.5) * 10.6; }
      else { gx = (((Math.random() * 13) | 0) - 6) * 0.92; gy = (Math.random() - 0.5) * 5.4; }
      pos[i * 3] = gx; pos[i * 3 + 1] = gy; pos[i * 3 + 2] = -0.9;
      var dim = 0.08 + Math.random() * 0.1;
      col[i * 3] = dim * (0.3 + accent.r); col[i * 3 + 1] = dim * (0.3 + accent.g); col[i * 3 + 2] = dim * (0.3 + accent.b);
    }
    var wide = word.length >= 7;
    sampleShape(1400, wide ? 300 : 360, wide ? 8.0 : 8.4, 0.42, function (x, w, h) {
      drawWord(x, w, h, word, true);
    }, function (u, v, c) {
      if (Math.random() < 0.12) c.setRGB(1.3, 1.4, 1.5);                        // white sparks
      else {
        var m = 1.15 + Math.random() * 0.75;
        c.setRGB(accent.r * m, accent.g * m, accent.b * m);
      }
    }, pos, col, nGrid, N);
  }

  /* ribbon: flowing rainbow ink sheet */
  function buildRibbon(pos, col) {
    var c = new THREE.Color();
    for (var i = 0; i < N; i++) {
      var u = Math.random(), v = Math.random();
      var x = (u - 0.5) * 10.4;
      var y = Math.sin(u * Math.PI * 2.2 + v * 1.9) * 1.55 + (v - 0.5) * 2.6 + gauss() * 0.06;
      var z = Math.cos(u * Math.PI * 3.1) * 0.95 + (v - 0.5) * 0.8;
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      c.setHSL((u * 0.9 + 0.015) % 1, 0.95, 0.58 + v * 0.1);
      var boost = 1.4 + Math.random() * 0.5;
      col[i * 3] = c.r * boost; col[i * 3 + 1] = c.g * boost; col[i * 3 + 2] = c.b * boost;
    }
  }

  /* ledframe: glowing 3D LED signboard — gold edges, LED matrix, amber braces */
  function buildLedFrame(pos, col) {
    var BW = 6.8, BH = 3.2, BD = 0.85, ry = -0.5;
    var cs = Math.cos(ry), sn = Math.sin(ry);
    var hx = BW / 2, hy = BH / 2, hz = BD / 2;
    var E = [];
    [-hy, hy].forEach(function (yy) {
      [-hz, hz].forEach(function (zz) { E.push([-hx, yy, zz, hx, yy, zz]); });
    });
    [-hx, hx].forEach(function (xx) {
      [-hz, hz].forEach(function (zz) { E.push([xx, -hy, zz, xx, hy, zz]); });
      [-hy, hy].forEach(function (yy) { E.push([xx, yy, -hz, xx, yy, hz]); });
    });
    var B = [[-hx, -hy, -hz, hx, hy, -hz], [-hx, hy, -hz, hx, -hy, -hz]];
    for (var s = -2; s <= 2; s++) B.push([s * BW / 6, -hy, -hz, s * BW / 6, hy, -hz]);
    var cols = 18, rows = 8;
    for (var i = 0; i < N; i++) {
      var x, y, z, cr, cg, cb, r = Math.random();
      if (r < 0.42) {
        var e = E[(Math.random() * E.length) | 0], t = Math.random();
        x = e[0] + (e[3] - e[0]) * t; y = e[1] + (e[4] - e[1]) * t; z = e[2] + (e[5] - e[2]) * t;
        x += gauss() * 0.025; y += gauss() * 0.025; z += gauss() * 0.025;
        cr = 1.5; cg = 0.95; cb = 0.22;
      } else if (r < 0.78) {
        var ci = (Math.random() * cols) | 0, riw = (Math.random() * rows) | 0;
        x = -hx + (ci + 0.5) * BW / cols + gauss() * 0.035;
        y = -hy + (riw + 0.5) * BH / rows + gauss() * 0.035;
        z = hz + 0.02;
        if (Math.random() < 0.16) { cr = 1.7; cg = 0.5; cb = 0.1; }
        else { cr = 1.35; cg = 1.1; cb = 0.72; }
      } else {
        var b = B[(Math.random() * B.length) | 0], tb = Math.random();
        x = b[0] + (b[3] - b[0]) * tb; y = b[1] + (b[4] - b[1]) * tb; z = b[2] + (b[5] - b[2]) * tb;
        x += gauss() * 0.03; y += gauss() * 0.03;
        cr = 0.85; cg = 0.4; cb = 0.09;
      }
      pos[i * 3] = x * cs + z * sn; pos[i * 3 + 1] = y; pos[i * 3 + 2] = -x * sn + z * cs;
      col[i * 3] = cr; col[i * 3 + 1] = cg; col[i * 3 + 2] = cb;
    }
  }

  /* logo fallback: filled TUSKER wordmark in orange→gold (until logo.png lands) */
  function buildBrandText(pos, col) {
    sampleShape(1100, 320, 7.2, 0.42, function (x, w, h) {
      drawWord(x, w, h, "TUSKER", false);
    }, function (u, v, c) {
      var m = 0.9 + Math.random() * 0.5;
      c.setRGB((1.15 + v * 0.4) * m, (0.45 + (1 - v) * 0.5) * m, 0.1 * m);
    }, pos, col, 0, N);
  }

  /* logo: crest pixels — orange diamond kept hot, elephant lines in soft gold */
  function buildLogo(img, pos, col) {
    var crop = 0.66; // emblem only, no wordmark
    var lw = 440, lh = Math.max(1, Math.round(lw * (img.height * crop) / img.width));
    sampleShape(lw, lh, 5.3, 0.4, function (x) {
      x.drawImage(img, 0, 0, img.width, img.height * crop, 0, 0, lw, lh);
    }, function (u, v, c, r, g, b) {
      var m = 0.85 + Math.random() * 0.55;
      if (r > 140 && r > g * 1.35) c.setRGB(1.55 * m, 0.5 * m, 0.1 * m);
      else if (Math.random() < 0.08) c.setRGB(1.6, 1.5, 1.2);
      else c.setRGB(0.95 * m, 0.8 * m, 0.55 * m);
    }, pos, col, 0, N, function (r, g, b) {
      return (r + g + b < 640) || (r > 140 && r > g * 1.35); // skip white diamond fill
    });
    for (var yi = 1; yi < N * 3; yi += 3) pos[yi] += 1.0; // float the crest above the centred copy
  }

  /* Per-form-type camera pose + backdrop tints (accent-aware for text forms). */
  function poseFor(type, accent) {
    switch (type) {
      case "spark": return { cam: [0, 3.4, 12.6], a1: [0.95, 0.3, 0.05], a2: [0.2, 0.25, 0.8] };
      case "text": return { cam: [0.2, 0, 11.6], a1: [accent.r * 0.7, accent.g * 0.7, accent.b * 0.7], a2: [0.9, 0.45, 0.1] };
      case "ribbon": return { cam: [0, 1.2, 11.8], a1: [0.55, 0.1, 0.75], a2: [0.1, 0.7, 0.8] };
      case "ledframe": return { cam: [0, 0.4, 11.2], a1: [0.95, 0.55, 0.08], a2: [0.7, 0.2, 0.05] };
      default: return { cam: [0, 0.1, 10.9], a1: [0.95, 0.35, 0.05], a2: [0.85, 0.6, 0.1] }; // logo
    }
  }

  /* Vertex shader for K morph targets: position + aP1..aP{K-1}, aC0..aC{K-1}. */
  function makeVertexShader(K) {
    var s = [];
    for (var i = 1; i < K; i++) s.push("attribute vec3 aP" + i + ";");
    for (i = 0; i < K; i++) s.push("attribute vec3 aC" + i + ";");
    s.push(
      "attribute vec4 aSeed;",
      "uniform float uProg; uniform float uTime; uniform float uPx;",
      "varying vec3 vColor;",
      "void main(){",
      "  float seg = clamp(uProg, 0.0, " + (K - 1) + ".0 - 0.0001);",
      "  float fi = floor(seg);",
      "  float f = seg - fi;",
      "  f = clamp((f - aSeed.x * 0.2) / 0.8, 0.0, 1.0);",   // per-particle stagger
      "  float e = smoothstep(0.06, 0.94, f);",
      "  vec3 A; vec3 B; vec3 cA; vec3 cB;"
    );
    for (i = 0; i < K - 1; i++) {
      var head = i === 0 ? "  if (fi < 0.5)" : (i === K - 2 ? "  else" : "  else if (fi < " + i + ".5)");
      var pa = i === 0 ? "position" : "aP" + i;
      s.push(head + " { A = " + pa + "; B = aP" + (i + 1) + "; cA = aC" + i + "; cB = aC" + (i + 1) + "; }");
    }
    s.push(
      "  float burst = sin(e * 3.14159265);",                // mid-morph flare
      "  vec3 p = mix(A, B, e);",
      "  float ang = burst * (aSeed.z - 0.5) * 2.2;",        // swirl arc while travelling
      "  float ca = cos(ang); float sa = sin(ang);",
      "  p.xz = mat2(ca, -sa, sa, ca) * p.xz;",
      "  p += (aSeed.xyz - 0.5) * burst * 2.4;",
      "  float dr = 0.05 + burst * 0.1;",                    // living curl-ish drift
      "  p += dr * vec3(",
      "    sin(uTime * 0.62 + p.y * 1.8 + aSeed.w * 6.28),",
      "    sin(uTime * 0.5  + p.z * 1.6 + aSeed.x * 6.28),",
      "    cos(uTime * 0.42 + p.x * 1.4 + aSeed.y * 6.28));",
      "  vColor = mix(cA, cB, e) * (1.0 + burst * 1.1);",
      "  vec4 mv = modelViewMatrix * vec4(p, 1.0);",
      "  float tw = 0.78 + 0.22 * sin(uTime * (1.4 + aSeed.z * 3.0) + aSeed.w * 40.0);",
      "  gl_PointSize = uPx * (0.55 + aSeed.y) * tw * (1.0 + burst * 0.8) / max(0.1, -mv.z);",
      "  gl_Position = projectionMatrix * mv;",
      "}"
    );
    return s.join("\n");
  }

  var FRAG = [
    "varying vec3 vColor;",
    "void main(){",
    "  float d = length(gl_PointCoord - 0.5) * 2.0;",
    "  if (d > 1.0) discard;",
    "  float halo = pow(1.0 - d, 2.4);",                     // soft bloom-like falloff
    "  float core = smoothstep(0.42, 0.0, d);",              // hot centre
    "  vec3 col = vColor * halo * 0.85 + (vColor * 0.5 + vec3(0.5)) * core * core;",
    "  gl_FragColor = vec4(col, 1.0);",                      // additive: colour carries energy
    "}"
  ].join("\n");

  /* ============================ One instance ============================ */
  function initScene(root) {
    var canvas = root.querySelector(".morph-canvas");
    var pin = root.querySelector(".morph-pin") || root;
    var chapters = Array.prototype.slice.call(root.querySelectorAll(".morph-chapter"));
    function showAllChapters() { chapters.forEach(function (c) { c.classList.add("active"); }); }
    if (!canvas) { showAllChapters(); return; }

    /* ---- config ---- */
    var accent = new THREE.Color(0.22, 0.72, 1.55);          // electric blueprint cyan
    if (root.dataset.accent) {
      try { accent.set(root.dataset.accent).multiplyScalar(1.4); } catch (e) { }
    }
    var tokens = (root.dataset.forms || "spark,logo").split(",")
      .map(function (t) { return t.trim(); }).filter(Boolean).slice(0, 6);
    if (tokens.length < 2) tokens = ["spark", "logo"];
    var forms = tokens.map(function (t) {
      var m = t.split(":");
      return { type: m[0] === "text" ? "text" : m[0], word: m[1] || "" };
    });
    var K = forms.length;

    /* ---- chapter text activation (works even without WebGL) ---- */
    if (reduce) showAllChapters();
    else chapters.forEach(function (c) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { c.classList.toggle("active", e.isIntersecting && e.intersectionRatio > 0.5); });
      }, { threshold: [0, 0.5, 1] }).observe(c);
    });

    /* ---- renderer (fail → dark CSS section + revealed text) ---- */
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
      if (!renderer.getContext()) throw new Error("no-webgl");
    } catch (e) { showAllChapters(); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2));
    renderer.setClearColor(0x05060d, 1);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(45, 1, 0.1, 120);
    camera.position.set(0, 0.5, 12.5);

    /* ---- build all form targets ---- */
    var POS = [], COL = [], logoIdx = -1;
    forms.forEach(function (f, i) {
      var p = new Float32Array(N * 3), c = new Float32Array(N * 3);
      if (f.type === "text") buildText(f.word || "TUSKER", accent, p, c);
      else if (f.type === "ribbon") buildRibbon(p, c);
      else if (f.type === "ledframe") buildLedFrame(p, c);
      else if (f.type === "logo") { buildBrandText(p, c); logoIdx = i; }
      else buildSpark(p, c);
      POS.push(p); COL.push(c);
    });

    var seeds = new Float32Array(N * 4);
    for (var si = 0; si < N * 4; si++) seeds[si] = Math.random();

    var geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(POS[0], 3));
    for (var ai = 1; ai < K; ai++) geo.setAttribute("aP" + ai, new THREE.BufferAttribute(POS[ai], 3));
    for (ai = 0; ai < K; ai++) geo.setAttribute("aC" + ai, new THREE.BufferAttribute(COL[ai], 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 4));

    var uni = { uProg: { value: 0 }, uTime: { value: 0 }, uPx: { value: 24 } };
    var material = new THREE.ShaderMaterial({
      uniforms: uni,
      transparent: true, depthWrite: false, depthTest: false,
      blending: THREE.AdditiveBlending,
      vertexShader: makeVertexShader(K),
      fragmentShader: FRAG
    });

    var group = new THREE.Group();
    var points = new THREE.Points(geo, material);
    points.frustumCulled = false;
    group.add(points);
    scene.add(group);

    /* swap the crest in when logo.png decodes */
    if (logoIdx >= 0) {
      var img = new Image();
      img.onload = function () {
        try {
          buildLogo(img, POS[logoIdx], COL[logoIdx]);
          geo.attributes[logoIdx === 0 ? "position" : "aP" + logoIdx].needsUpdate = true;
          geo.attributes["aC" + logoIdx].needsUpdate = true;
          if (reduce) renderStatic();
        } catch (e) { /* keep the wordmark fallback */ }
      };
      img.src = "assets/logo.png";
    }

    /* ---- chapter-tinted nebula backdrop ---- */
    var backUni = {
      uCol1: { value: new THREE.Color(0.9, 0.3, 0.05) },
      uCol2: { value: new THREE.Color(0.2, 0.25, 0.8) }
    };
    var backdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(70, 34),
      new THREE.ShaderMaterial({
        uniforms: backUni, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: [
          "varying vec2 vUv; uniform vec3 uCol1; uniform vec3 uCol2;",
          "void main(){",
          "  vec2 p = vUv - 0.5;",
          "  float g1 = exp(-dot(p * vec2(1.5, 1.0), p * vec2(1.5, 1.0)) * 9.0);",
          "  float g2 = exp(-length(p - vec2(0.26, 0.18)) * 5.5);",
          "  gl_FragColor = vec4(uCol1 * g1 * 0.22 + uCol2 * g2 * 0.16, 1.0);",
          "}"
        ].join("\n")
      })
    );
    backdrop.position.z = -13;
    scene.add(backdrop);

    /* ---- distant stardust ---- */
    var dust;
    (function () {
      var DN = 340, dp = new Float32Array(DN * 3);
      for (var i = 0; i < DN; i++) {
        dp[i * 3] = (Math.random() - 0.5) * 46;
        dp[i * 3 + 1] = (Math.random() - 0.5) * 26;
        dp[i * 3 + 2] = -3 - Math.random() * 9;
      }
      var dg = new THREE.BufferGeometry();
      dg.setAttribute("position", new THREE.BufferAttribute(dp, 3));
      var dc = document.createElement("canvas"); dc.width = dc.height = 32;
      var dx = dc.getContext("2d");
      var dgr = dx.createRadialGradient(16, 16, 0, 16, 16, 16);
      dgr.addColorStop(0, "#fff"); dgr.addColorStop(1, "rgba(255,255,255,0)");
      dx.fillStyle = dgr; dx.fillRect(0, 0, 32, 32);
      dust = new THREE.Points(dg, new THREE.PointsMaterial({
        size: 0.09, map: new THREE.CanvasTexture(dc), color: 0x7f92d0,
        transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending
      }));
      dust.frustumCulled = false;
      scene.add(dust);
    })();

    /* ---- per-form camera/tint + side offset from the paired chapter ---- */
    var META = forms.map(function (f) { return poseFor(f.type, accent); });
    var OFF = forms.map(function (f, i) {
      var ch = chapters[i];
      if (!ch || ch.classList.contains("center")) return 0;
      var o = ch.classList.contains("right") ? -1.9 : 1.8;   // form opposite the copy
      if (f.type === "text" && f.word.length >= 7) o *= 1.35; // wide words need more clearance
      return o;
    });
    var v1 = new THREE.Vector3(), v2 = new THREE.Vector3();

    var offScale = 1, fitScale = 1;
    function resize() {
      var w = pin.clientWidth || root.clientWidth || window.innerWidth;
      var h = pin.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      uni.uPx.value = h * renderer.getPixelRatio() * 0.032;
      offScale = Math.max(0, Math.min(1, (w / h - 0.85) / 0.45));
      var halfW = Math.tan(camera.fov * Math.PI / 360) * 11 * (w / h);
      fitScale = Math.min(1, halfW / 6.1);
      group.scale.setScalar(fitScale);
    }
    resize();
    window.addEventListener("resize", function () { resize(); if (reduce) renderStatic(); });

    /* progress across THIS section only (0..1 → 0..K-1 segments) */
    function progress() {
      var total = root.offsetHeight - window.innerHeight;
      if (total <= 0) return 0;
      var top = root.getBoundingClientRect().top;
      return Math.max(0, Math.min(1, -top / total));
    }

    function pose(prog, t) {
      var seg = Math.max(0, Math.min(K - 1.001, prog));
      var i0 = Math.floor(seg), i1 = Math.min(K - 1, i0 + 1);
      var f = smooth(Math.max(0, Math.min(1, (seg - i0 - 0.1) / 0.8)));
      camera.position.set(
        lerp(META[i0].cam[0], META[i1].cam[0], f) + Math.sin(t * 0.3) * 0.22,
        lerp(META[i0].cam[1], META[i1].cam[1], f) + Math.cos(t * 0.24) * 0.14,
        lerp(META[i0].cam[2], META[i1].cam[2], f)
      );
      var off = lerp(OFF[i0], OFF[i1], f) * offScale * fitScale;
      group.position.x = off;
      camera.lookAt(off * 0.45, 0, 0);
      v1.fromArray(META[i0].a1).lerp(v2.fromArray(META[i1].a1), f);
      backUni.uCol1.value.setRGB(v1.x, v1.y, v1.z);
      v1.fromArray(META[i0].a2).lerp(v2.fromArray(META[i1].a2), f);
      backUni.uCol2.value.setRGB(v1.x, v1.y, v1.z);
      backdrop.position.x = off * 0.5;
    }

    /* ---- reduced motion: one composed frame of the final form ---- */
    function renderStatic() {
      resize();
      uni.uProg.value = K - 1;
      uni.uTime.value = 2.4;
      pose(K - 1, 0);
      renderer.render(scene, camera);
    }
    if (reduce) { renderStatic(); return; }

    /* ---- render only while the section is on screen + tab visible ---- */
    var visible = false, running = false;
    var clock = new THREE.Clock();
    var prog = progress() * (K - 1), tAcc = 0;  // start at current scroll — no replay on reload

    function loop() {
      if (!visible || document.hidden) { running = false; return; }
      requestAnimationFrame(loop);
      var dt = Math.min(clock.getDelta(), 0.05);
      tAcc += dt;
      prog += (progress() * (K - 1) - prog) * Math.min(1, dt * 5); // buttery smoothing
      uni.uProg.value = prog;
      uni.uTime.value = tAcc;
      dust.rotation.z = tAcc * 0.008;
      pose(prog, tAcc);
      renderer.render(scene, camera);
    }
    function wake() {
      if (visible && !document.hidden && !running) {
        running = true;
        clock.getDelta();
        requestAnimationFrame(loop);
      }
    }
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      wake();
    }, { rootMargin: "120px" }).observe(root);
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("beforeunload", function () { renderer.dispose(); });
  }

  scenes.forEach(function (el) {
    try { initScene(el); } catch (e) {
      el.querySelectorAll(".morph-chapter").forEach(function (c) { c.classList.add("active"); });
    }
  });
})();
