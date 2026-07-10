/* Brand Tusker — scroll-driven 3D experience (Three.js r161)
   "FROM SPARK TO SIGN" — a GPU particle-morph journey.

   ~26,000 additive-blended glowing particles morph between six story forms
   as you scroll:
     0 Idea      → a swirling ember nebula with a white-hot core
     1 Design    → the word "TUSKER" as a glowing blueprint outline on a grid
     2 Print     → a flowing rainbow ink ribbon (CMYK come to life)
     3 Fabricate → a 3D LED signboard frame — edges, braces and an LED matrix
     4 Install   → a storefront silhouette, sign band lit with "TUSKER"
     5 Brand     → the actual Brand Tusker elephant logo, sampled from logo.png

   Technique: every particle carries SIX target positions + six colours as
   vertex attributes. A vertex shader blends between neighbouring targets
   from a single scroll uniform, adds a per-particle staggered ease, a swirl
   "burst" arc mid-morph, curl-style drift, and twinkle. The fragment shader
   draws a hot core + soft halo so the additive points read as bloom without
   any post-processing. Shape targets are sampled by drawing text / shapes /
   the logo on 2D canvases and reading pixels.

   Fallbacks: no WebGL → dark CSS stage, all chapters revealed; reduced
   motion → one composed static frame (final brand mark) + all chapters
   revealed. Renders only while the section is visible and the tab is shown;
   DPR capped at 2. */

import * as THREE from "./vendor/three.module.js";

(function () {
  "use strict";

  var scrolly = document.querySelector(".scrolly");
  var canvas = document.querySelector(".exp-canvas");
  if (!scrolly || !canvas) return;
  var chapters = Array.prototype.slice.call(document.querySelectorAll(".exp-chapter"));
  var progressBar = document.querySelector(".exp-progress-bar");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function showAllChapters() { chapters.forEach(function (c) { c.classList.add("active"); }); }

  /* ---------- Renderer (fail → keep the dark CSS text stage) ---------- */
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
    if (!renderer.getContext()) throw new Error("no-webgl");
  } catch (e) { showAllChapters(); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x05060d, 1);

  var W = window.innerWidth, H = window.innerHeight;
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(45, W / H, 0.1, 120);
  camera.position.set(0, 0.5, 14.5);

  /* ============================================================
     Shape targets — each fills pos/col Float32Arrays of length N*3
     ============================================================ */
  var N = 26000;

  function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; }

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

  var LOGO_FONT = "'Arial Black', 'Poppins', Arial, sans-serif";

  /* --- 0 IDEA: ember spark nebula with white-hot core --- */
  function buildIdea(pos, col) {
    for (var i = 0; i < N; i++) {
      var x, y, z, cr, cg, cb;
      if (i < N * 0.2) {                            // white-gold core
        var rr = Math.abs(gauss()) * 0.9;
        var th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
        x = Math.sin(ph) * Math.cos(th) * rr; y = Math.sin(ph) * Math.sin(th) * rr; z = Math.cos(ph) * rr;
        cr = 1.6; cg = 1.25; cb = 0.8;
      } else {                                      // spiral ember disc
        var t = Math.random();
        var rad = 0.7 + Math.pow(t, 0.62) * 5.4;
        var arm = (i % 3) * (Math.PI * 2 / 3);
        var a = arm + rad * 0.6 + gauss() * 0.35;
        x = Math.cos(a) * rad;
        z = Math.sin(a) * rad * 0.55;
        y = gauss() * 1.35 * Math.exp(-rad * 0.16);
        var hot = Math.max(0, 1 - rad / 6.2);
        if (Math.random() < 0.06) { cr = 0.35; cg = 0.75; cb = 1.5; }          // stray cyan sparks
        else { cr = 0.55 + hot * 1.05; cg = 0.16 + hot * 0.55; cb = 0.05 + hot * 0.16; }
      }
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      col[i * 3] = cr; col[i * 3 + 1] = cg; col[i * 3 + 2] = cb;
    }
  }

  /* --- 1 DESIGN: blueprint-outlined TUSKER over a faint grid --- */
  function buildDesign(pos, col) {
    var nGrid = (N * 0.14) | 0;
    for (var i = 0; i < nGrid; i++) {
      var gx, gy;
      if (Math.random() < 0.5) { gy = (((Math.random() * 7) | 0) - 3) * 0.92; gx = (Math.random() - 0.5) * 10.6; }
      else { gx = (((Math.random() * 13) | 0) - 6) * 0.92; gy = (Math.random() - 0.5) * 5.4; }
      pos[i * 3] = gx; pos[i * 3 + 1] = gy; pos[i * 3 + 2] = -0.9;
      var dim = 0.09 + Math.random() * 0.1;
      col[i * 3] = dim * 0.4; col[i * 3 + 1] = dim * 0.75; col[i * 3 + 2] = dim * 1.7;
    }
    sampleShape(1280, 340, 8.2, 0.42, function (x, w, h) {
      var f = 220;
      x.font = "900 " + f + "px " + LOGO_FONT;
      var tw = Math.max(1, x.measureText("TUSKER").width);
      f = Math.floor(f * (w * 0.94) / tw);
      x.font = "900 " + f + "px " + LOGO_FONT;
      x.textAlign = "center"; x.textBaseline = "middle";
      x.lineWidth = Math.max(4, f * 0.028); x.strokeStyle = "#fff";
      x.strokeText("TUSKER", w / 2, h / 2 + f * 0.05);
    }, function (u, v, c) {
      if (Math.random() < 0.12) c.setRGB(1.3, 1.45, 1.6);                        // white sparks
      else {
        var m = 0.85 + Math.random() * 0.6;
        c.setRGB(0.22 * m, 0.72 * m, 1.55 * m);                                  // electric blueprint cyan
      }
    }, pos, col, nGrid, N);
  }

  /* --- 2 PRINT: flowing rainbow ink ribbon --- */
  function buildPrint(pos, col) {
    var c = new THREE.Color();
    for (var i = 0; i < N; i++) {
      var u = Math.random(), v = Math.random();
      var x = (u - 0.5) * 10.6;
      var y = Math.sin(u * Math.PI * 2.2 + v * 1.9) * 1.55 + (v - 0.5) * 2.7 + gauss() * 0.06;
      var z = Math.cos(u * Math.PI * 3.1) * 0.95 + (v - 0.5) * 0.8;
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      c.setHSL((u * 0.9 + 0.015) % 1, 0.95, 0.58 + v * 0.1);
      var boost = 1.4 + Math.random() * 0.5;
      col[i * 3] = c.r * boost; col[i * 3 + 1] = c.g * boost; col[i * 3 + 2] = c.b * boost;
    }
  }

  /* --- 3 FABRICATE: 3D LED signboard frame (edges + braces + LED matrix) --- */
  function buildFab(pos, col) {
    var BW = 6.8, BH = 3.2, BD = 0.85, ry = -0.5;
    var cs = Math.cos(ry), sn = Math.sin(ry);
    var hx = BW / 2, hy = BH / 2, hz = BD / 2;
    // 12 edges of the slab as [ax,ay,az, bx,by,bz]
    var E = [];
    [-hy, hy].forEach(function (yy) {
      [-hz, hz].forEach(function (zz) { E.push([-hx, yy, zz, hx, yy, zz]); });   // 4 x-edges
    });
    [-hx, hx].forEach(function (xx) {
      [-hz, hz].forEach(function (zz) { E.push([xx, -hy, zz, xx, hy, zz]); });   // 4 y-edges
      [-hy, hy].forEach(function (yy) { E.push([xx, yy, -hz, xx, yy, hz]); });   // 4 z-edges
    });
    // rear diagonal braces + vertical studs
    var B = [[-hx, -hy, -hz, hx, hy, -hz], [-hx, hy, -hz, hx, -hy, -hz]];
    for (var s = -2; s <= 2; s++) B.push([s * BW / 6, -hy, -hz, s * BW / 6, hy, -hz]);
    var cols = 18, rows = 8;
    for (var i = 0; i < N; i++) {
      var x, y, z, cr, cg, cb, r = Math.random();
      if (r < 0.42) {                                  // glowing edges
        var e = E[(Math.random() * E.length) | 0], t = Math.random();
        x = e[0] + (e[3] - e[0]) * t; y = e[1] + (e[4] - e[1]) * t; z = e[2] + (e[5] - e[2]) * t;
        x += gauss() * 0.025; y += gauss() * 0.025; z += gauss() * 0.025;
        cr = 1.5; cg = 0.95; cb = 0.22;                                          // gold
      } else if (r < 0.78) {                           // LED matrix on the front face
        var ci = (Math.random() * cols) | 0, riw = (Math.random() * rows) | 0;
        x = -hx + (ci + 0.5) * BW / cols + gauss() * 0.035;
        y = -hy + (riw + 0.5) * BH / rows + gauss() * 0.035;
        z = hz + 0.02;
        if (Math.random() < 0.16) { cr = 1.7; cg = 0.5; cb = 0.1; }              // hot orange LEDs
        else { cr = 1.35; cg = 1.1; cb = 0.72; }                                 // warm white LEDs
      } else {                                         // rear braces / studs
        var b = B[(Math.random() * B.length) | 0], tb = Math.random();
        x = b[0] + (b[3] - b[0]) * tb; y = b[1] + (b[4] - b[1]) * tb; z = b[2] + (b[5] - b[2]) * tb;
        x += gauss() * 0.03; y += gauss() * 0.03;
        cr = 0.85; cg = 0.4; cb = 0.09;                                          // dim amber steel
      }
      pos[i * 3] = x * cs + z * sn; pos[i * 3 + 1] = y; pos[i * 3 + 2] = -x * sn + z * cs;
      col[i * 3] = cr; col[i * 3 + 1] = cg; col[i * 3 + 2] = cb;
    }
  }

  /* --- 4 INSTALL: storefront silhouette, sign band lit with TUSKER --- */
  function buildInstall(pos, col) {
    sampleShape(1000, 680, 8.6, 0.35, function (x, w, h) {
      x.fillStyle = "#fff"; x.strokeStyle = "#fff";
      x.fillRect(150, 66, 700, 122);                                             // sign band
      x.globalCompositeOperation = "destination-out";                            // knock the name out
      x.font = "900 96px " + LOGO_FONT;
      x.textAlign = "center"; x.textBaseline = "middle";
      x.fillText("TUSKER", w / 2, 130);
      x.globalCompositeOperation = "source-over";
      x.lineWidth = 7;
      for (var k = 0; k < 7; k++) {                                              // awning scallops
        x.beginPath(); x.arc(200 + k * 100, 212, 50, 0, Math.PI); x.stroke();
      }
      x.lineWidth = 6;
      x.strokeRect(150, 190, 700, 408);                                          // facade
      x.strokeRect(452, 428, 96, 170);                                           // door
      x.beginPath(); x.arc(532, 516, 5, 0, 6.3); x.fill();                       // knob
      x.lineWidth = 5;
      [212, 612].forEach(function (wx) {                                         // windows + mullions
        x.strokeRect(wx, 300, 176, 128);
        x.beginPath(); x.moveTo(wx + 88, 300); x.lineTo(wx + 88, 428);
        x.moveTo(wx, 364); x.lineTo(wx + 176, 364); x.stroke();
      });
      x.lineWidth = 6;
      x.beginPath(); x.moveTo(60, 600); x.lineTo(940, 600); x.stroke();          // ground
    }, function (u, v, c) {
      var m = 0.85 + Math.random() * 0.55;
      if (v < 0.29) c.setRGB((1.1 + u * 0.6) * m, (0.42 + u * 0.5) * m, 0.1 * m);          // orange→gold band
      else if (v < 0.66 && v > 0.42 && ((u > 0.2 && u < 0.4) || (u > 0.6 && u < 0.8)))
        c.setRGB(1.35 * m, 1.05 * m, 0.55 * m);                                            // warm-lit windows
      else if (v > 0.6 && u > 0.44 && u < 0.56) c.setRGB(1.35 * m, 1.0 * m, 0.5 * m);      // lit doorway
      else c.setRGB(0.4 * m, 0.62 * m, 1.25 * m);                                          // cool steel outline
    }, pos, col, 0, N);
  }

  /* --- 5 BRAND: filled TUSKER fallback, swapped for the real logo async --- */
  function buildBrandText(pos, col) {
    sampleShape(1100, 320, 7.4, 0.42, function (x, w, h) {
      var f = 210;
      x.font = "900 " + f + "px " + LOGO_FONT;
      var tw = Math.max(1, x.measureText("TUSKER").width);
      f = Math.floor(f * (w * 0.92) / tw);
      x.font = "900 " + f + "px " + LOGO_FONT;
      x.textAlign = "center"; x.textBaseline = "middle";
      x.fillStyle = "#fff";
      x.fillText("TUSKER", w / 2, h / 2 + f * 0.05);
    }, function (u, v, c) {
      var m = 0.9 + Math.random() * 0.5;
      c.setRGB((1.15 + v * 0.4) * m, (0.45 + (1 - v) * 0.5) * m, 0.1 * m);       // orange→gold
    }, pos, col, 0, N);
  }

  var pos0 = new Float32Array(N * 3), col0 = new Float32Array(N * 3);
  var pos1 = new Float32Array(N * 3), col1 = new Float32Array(N * 3);
  var pos2 = new Float32Array(N * 3), col2 = new Float32Array(N * 3);
  var pos3 = new Float32Array(N * 3), col3 = new Float32Array(N * 3);
  var pos4 = new Float32Array(N * 3), col4 = new Float32Array(N * 3);
  var pos5 = new Float32Array(N * 3), col5 = new Float32Array(N * 3);
  buildIdea(pos0, col0);
  buildDesign(pos1, col1);
  buildPrint(pos2, col2);
  buildFab(pos3, col3);
  buildInstall(pos4, col4);
  buildBrandText(pos5, col5);

  var seeds = new Float32Array(N * 4);
  for (var si = 0; si < N * 4; si++) seeds[si] = Math.random();

  var geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos0, 3));
  geo.setAttribute("aT1", new THREE.BufferAttribute(pos1, 3));
  geo.setAttribute("aT2", new THREE.BufferAttribute(pos2, 3));
  geo.setAttribute("aT3", new THREE.BufferAttribute(pos3, 3));
  geo.setAttribute("aT4", new THREE.BufferAttribute(pos4, 3));
  geo.setAttribute("aT5", new THREE.BufferAttribute(pos5, 3));
  geo.setAttribute("aC0", new THREE.BufferAttribute(col0, 3));
  geo.setAttribute("aC1", new THREE.BufferAttribute(col1, 3));
  geo.setAttribute("aC2", new THREE.BufferAttribute(col2, 3));
  geo.setAttribute("aC3", new THREE.BufferAttribute(col3, 3));
  geo.setAttribute("aC4", new THREE.BufferAttribute(col4, 3));
  geo.setAttribute("aC5", new THREE.BufferAttribute(col5, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 4));

  var uni = {
    uProg: { value: 0 },
    uTime: { value: 0 },
    uPx: { value: 24 },
    uOp: { value: 1 }
  };

  var material = new THREE.ShaderMaterial({
    uniforms: uni,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
    vertexShader: [
      "attribute vec3 aT1; attribute vec3 aT2; attribute vec3 aT3; attribute vec3 aT4; attribute vec3 aT5;",
      "attribute vec3 aC0; attribute vec3 aC1; attribute vec3 aC2; attribute vec3 aC3; attribute vec3 aC4; attribute vec3 aC5;",
      "attribute vec4 aSeed;",
      "uniform float uProg; uniform float uTime; uniform float uPx;",
      "varying vec3 vColor;",
      "void main(){",
      "  float seg = clamp(uProg, 0.0, 4.9999);",
      "  float fi = floor(seg);",
      "  float f = seg - fi;",
      "  f = clamp((f - aSeed.x * 0.2) / 0.8, 0.0, 1.0);",   // per-particle stagger
      "  float e = smoothstep(0.06, 0.94, f);",
      "  vec3 A; vec3 B; vec3 cA; vec3 cB;",
      "  if (fi < 0.5)      { A = position; B = aT1; cA = aC0; cB = aC1; }",
      "  else if (fi < 1.5) { A = aT1; B = aT2; cA = aC1; cB = aC2; }",
      "  else if (fi < 2.5) { A = aT2; B = aT3; cA = aC2; cB = aC3; }",
      "  else if (fi < 3.5) { A = aT3; B = aT4; cA = aC3; cB = aC4; }",
      "  else               { A = aT4; B = aT5; cA = aC4; cB = aC5; }",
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
    ].join("\n"),
    fragmentShader: [
      "varying vec3 vColor;",
      "uniform float uOp;",
      "void main(){",
      "  float d = length(gl_PointCoord - 0.5) * 2.0;",
      "  if (d > 1.0) discard;",
      "  float halo = pow(1.0 - d, 2.4);",                   // soft bloom-like falloff
      "  float core = smoothstep(0.42, 0.0, d);",            // hot centre
      "  vec3 col = vColor * halo * 0.85 + (vColor * 0.5 + vec3(0.5)) * core * core;",
      "  gl_FragColor = vec4(col * uOp, 1.0);",              // additive: alpha 1, colour carries energy
      "}"
    ].join("\n")
  });

  var group = new THREE.Group();
  var points = new THREE.Points(geo, material);
  points.frustumCulled = false;
  group.add(points);
  scene.add(group);

  /* ---------- Swap chapter 5 for the real elephant logo when it loads ---------- */
  var logo = new Image();
  logo.onload = function () {
    try {
      var crop = 0.66;                                                           // emblem only, no wordmark
      var lw = 460, lh = Math.max(1, Math.round(lw * (logo.height * crop) / logo.width));
      sampleShape(lw, lh, 5.4, 0.4, function (x) {
        x.drawImage(logo, 0, 0, logo.width, logo.height * crop, 0, 0, lw, lh);
      }, function (u, v, c, r, g, b) {
        var m = 0.85 + Math.random() * 0.55;
        if (r > 140 && r > g * 1.35) c.setRGB(1.55 * m, 0.5 * m, 0.1 * m);       // the orange diamond
        else if (Math.random() < 0.08) c.setRGB(1.6, 1.5, 1.2);                  // sparkle highlights
        else c.setRGB(0.95 * m, 0.8 * m, 0.55 * m);                              // elephant + wordmark → soft gold
      }, pos5, col5, 0, N, function (r, g, b) {
        return (r + g + b < 640) || (r > 140 && r > g * 1.35);                   // skip the white diamond fill
      });
      for (var yi = 1; yi < N * 3; yi += 3) pos5[yi] += 0.5;                     // float the crest a touch higher
      geo.attributes.aT5.needsUpdate = true;
      geo.attributes.aC5.needsUpdate = true;
      if (reduce) renderStatic();
    } catch (e) { /* keep the text fallback */ }
  };
  logo.src = "assets/logo.png";

  /* ---------- Nebula backdrop (chapter-tinted) ---------- */
  var backUni = {
    uCol1: { value: new THREE.Color(0.9, 0.3, 0.05) },
    uCol2: { value: new THREE.Color(0.2, 0.25, 0.8) }
  };
  var backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(70, 34),
    new THREE.ShaderMaterial({
      uniforms: backUni,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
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

  /* ---------- Distant stardust ---------- */
  (function () {
    var DN = 550, dp = new Float32Array(DN * 3);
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
    var dm = new THREE.PointsMaterial({
      size: 0.09, map: new THREE.CanvasTexture(dc), color: 0x7f92d0,
      transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending
    });
    var dust = new THREE.Points(dg, dm);
    dust.frustumCulled = false;
    scene.add(dust);
    scene.userData.dust = dust;
  })();

  /* ---------- Per-chapter camera, form offset and backdrop tint ---------- */
  var CAM = [
    [0.0, 4.2, 12.6],
    [0.3, 0.0, 11.2],
    [0.0, 1.3, 11.8],
    [0.0, 0.4, 11.2],
    [0.0, 0.3, 11.8],
    [0.0, 0.1, 10.8]
  ];
  var OFF = [1.6, -2.1, 1.7, -1.7, 1.9, 0];            // push form away from the text side
  var AMB1 = [[0.95, 0.3, 0.05], [0.08, 0.35, 0.95], [0.55, 0.1, 0.75], [0.95, 0.55, 0.08], [0.1, 0.55, 0.6], [0.95, 0.35, 0.05]];
  var AMB2 = [[0.2, 0.25, 0.8], [0.1, 0.7, 0.8], [0.9, 0.5, 0.1], [0.7, 0.2, 0.05], [0.9, 0.4, 0.1], [0.85, 0.6, 0.1]];
  var v1 = new THREE.Vector3(), v2 = new THREE.Vector3();

  var offScale = 1, fitScale = 1;
  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    uni.uPx.value = H * renderer.getPixelRatio() * 0.03;
    offScale = Math.max(0, Math.min(1, (W / H - 0.85) / 0.45));
    var halfW = Math.tan(camera.fov * Math.PI / 360) * 11 * (W / H);
    fitScale = Math.min(1, halfW / 6.1);
    group.scale.setScalar(fitScale);
  }
  resize();
  window.addEventListener("resize", function () { resize(); if (reduce) renderStatic(); });

  function progress() {
    var total = scrolly.offsetHeight - window.innerHeight;
    if (total <= 0) return 0;
    var top = scrolly.getBoundingClientRect().top;
    return Math.max(0, Math.min(1, -top / total));
  }

  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { return t * t * (3 - 2 * t); }

  /* Set camera / offsets / tint for a continuous chapter value 0..5 */
  function pose(prog, t) {
    var seg = Math.max(0, Math.min(4.999, prog));
    var i0 = Math.floor(seg), i1 = Math.min(5, i0 + 1);
    var f = smooth(Math.max(0, Math.min(1, (seg - i0 - 0.1) / 0.8)));
    camera.position.set(
      lerp(CAM[i0][0], CAM[i1][0], f) + Math.sin(t * 0.3) * 0.22,
      lerp(CAM[i0][1], CAM[i1][1], f) + Math.cos(t * 0.24) * 0.14,
      lerp(CAM[i0][2], CAM[i1][2], f)
    );
    var off = lerp(OFF[i0], OFF[i1], f) * offScale * fitScale;
    group.position.x = off;
    camera.lookAt(off * 0.45, 0, 0);
    v1.fromArray(AMB1[i0]).lerp(v2.fromArray(AMB1[i1]), f);
    backUni.uCol1.value.setRGB(v1.x, v1.y, v1.z);
    v1.fromArray(AMB2[i0]).lerp(v2.fromArray(AMB2[i1]), f);
    backUni.uCol2.value.setRGB(v1.x, v1.y, v1.z);
    backdrop.position.x = off * 0.5;
  }

  /* ---------- Chapter text activation + progress rail ---------- */
  chapters.forEach(function (c) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { c.classList.toggle("active", e.isIntersecting && e.intersectionRatio > 0.5); });
    }, { threshold: [0, 0.5, 1] }).observe(c);
  });

  /* ---------- Reduced motion: one composed frame of the brand mark ---------- */
  function renderStatic() {
    uni.uProg.value = 5;
    uni.uTime.value = 2.4;
    pose(5, 0);
    renderer.render(scene, camera);
  }
  if (reduce) {
    showAllChapters();
    renderStatic();
    return;
  }

  /* ---------- Render loop: only while visible ---------- */
  var visible = true, running = false;
  new IntersectionObserver(function (es) {
    visible = es[0].isIntersecting;
    if (visible && !running) { running = true; requestAnimationFrame(loop); }
  }, { rootMargin: "120px" }).observe(scrolly);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && visible && !running) { running = true; requestAnimationFrame(loop); }
  });

  var clock = new THREE.Clock();
  var prog = progress() * 5, tAcc = 0;   // start at the current scroll, no replay on reload
  function loop() {
    if (!visible || document.hidden) { running = false; return; }
    requestAnimationFrame(loop);
    var dt = Math.min(clock.getDelta(), 0.05);
    tAcc += dt;
    var p = progress();
    if (progressBar) progressBar.style.height = (p * 100).toFixed(1) + "%";
    prog += (p * 5 - prog) * Math.min(1, dt * 5);       // buttery scroll smoothing
    uni.uProg.value = prog;
    uni.uTime.value = tAcc;
    if (scene.userData.dust) scene.userData.dust.rotation.z = tAcc * 0.008;
    pose(prog, tAcc);
    renderer.render(scene, camera);
  }
  running = true;
  requestAnimationFrame(loop);

  window.addEventListener("beforeunload", function () { renderer.dispose(); });
})();
