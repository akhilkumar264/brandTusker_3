/* Brand Tusker — ambient 3D page-hero scenes (Three.js)
   One lightweight scene per sub-page hero, picked via data-scene on the canvas:
     vinyl   — print rolls, curling vinyl sheets & ink drops
     signs   — glowing neon frames on dark panels
     gallery — floating photo frames textured with real project shots
     quote   — calm wireframe geometry & glossy spheres
   Theme-aware (light/dark), performance-gated: pauses off-screen / tab hidden,
   caps DPR, honours prefers-reduced-motion, keeps CSS fallback on WebGL failure. */

import * as THREE from "./vendor/three.module.js";

(function () {
  var canvas = document.querySelector("canvas.hero3d-bg");
  if (!canvas) return;

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) return; // CSS gradient hero stays

  var coarse = window.matchMedia && window.matchMedia("(hover: none)").matches;
  var host = canvas.parentElement;
  var W = host.clientWidth, H = host.clientHeight;
  var isSmall = W < 760 || coarse;

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: !isSmall, powerPreference: "high-performance" });
  } catch (e) { return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmall ? 1.5 : 2));
  renderer.setSize(W, H, false);

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(45, W / H, 0.1, 100);
  camera.position.set(0, 0, 10);

  // Lighting — warm key + brand-coloured accent points
  var ambient = new THREE.AmbientLight(0xffffff, 0.8);
  var key = new THREE.DirectionalLight(0xfff1e0, 2.4); key.position.set(4, 6, 8);
  var warm = new THREE.PointLight(0xf0521f, 30, 30, 2); warm.position.set(-6, -2, 4);
  var cool = new THREE.PointLight(0x0f9d94, 22, 30, 2); cool.position.set(6, 2, 3);
  scene.add(ambient, key, warm, cool);

  // Brand palette
  var BRAND = 0xf0521f, GOLD = 0xffb020, TEAL = 0x0f9d94, BLUE = 0x4d7cff, INK = 0x14111c;

  var group = new THREE.Group();
  scene.add(group);
  var floaters = [];

  function glossy(color) {
    return new THREE.MeshStandardMaterial({ color: color, metalness: 0.35, roughness: 0.28 });
  }

  // Register an object to bob / sway gently each frame
  function addFloater(obj, extra) {
    obj.userData = Object.assign({
      baseY: obj.position.y,
      amp: 0.18 + Math.random() * 0.28,
      speed: 0.25 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      sway: 0.15 + Math.random() * 0.25
    }, extra || {});
    group.add(obj);
    floaters.push(obj);
  }

  // Visible extents at the object plane (z≈0) so placement adapts to the
  // hero's real aspect — sub-page heroes are short and very wide.
  var halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
  var halfW = halfH * (W / H);

  // Spread objects across the hero, biased to the sides so copy stays readable
  function place(obj, i, n) {
    var side = i % 2 === 0 ? 1 : -1;
    obj.position.set(
      (0.48 + Math.random() * 0.38) * halfW * side,
      (Math.random() - 0.5) * halfH * 1.2,
      -3.5 + Math.random() * 2.6
    );
    obj.rotation.set((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.3);
  }

  /* ---------- Scene variants ---------- */

  function buildVinyl() {
    // Print rolls — cylinders spinning on their axis
    var rollGeo = new THREE.CylinderGeometry(0.4, 0.4, 2.1, 36, 1);
    [BRAND, TEAL, GOLD].forEach(function (c, i) {
      var roll = new THREE.Mesh(rollGeo, glossy(c));
      roll.rotation.z = Math.PI / 2;
      place(roll, i, 3);
      addFloater(roll, { spin: 0.35 + Math.random() * 0.4 });
    });

    // Curling vinyl sheets — planes bent into a soft wave
    var sheetColors = [GOLD, BLUE, TEAL, BRAND];
    for (var s = 0; s < (isSmall ? 2 : 4); s++) {
      var geo = new THREE.PlaneGeometry(1.9, 1.15, 26, 1);
      var pos = geo.attributes.position;
      for (var v = 0; v < pos.count; v++) {
        pos.setZ(v, Math.sin((pos.getX(v) / 1.9 + 0.5) * Math.PI) * 0.28);
      }
      geo.computeVertexNormals();
      var sheet = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
        color: sheetColors[s % sheetColors.length], metalness: 0.05, roughness: 0.35,
        side: THREE.DoubleSide, transparent: true, opacity: 0.92
      }));
      place(sheet, s + 1, 4);
      addFloater(sheet);
    }

    // Ink drops
    var dropGeo = new THREE.SphereGeometry(0.16, 20, 16);
    [BLUE, BRAND, GOLD, TEAL].forEach(function (c, i) {
      var drop = new THREE.Mesh(dropGeo, glossy(c));
      place(drop, i, 4);
      addFloater(drop);
    });
  }

  function roundedRect(w, h, r) {
    var s = new THREE.Shape();
    s.moveTo(-w / 2 + r, -h / 2);
    s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
    s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
    s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    return s;
  }

  function buildSigns() {
    // Neon tube frames mounted on dark acrylic panels
    var neonColors = [BLUE, GOLD, TEAL, BRAND];
    var panelMat = new THREE.MeshStandardMaterial({ color: INK, metalness: 0.4, roughness: 0.45 });
    var count = isSmall ? 3 : 5;
    for (var i = 0; i < count; i++) {
      var w = 1.7 + Math.random() * 0.5, h = 1 + Math.random() * 0.3, t = 0.085;
      var outer = roundedRect(w, h, 0.22);
      outer.holes.push(new THREE.Path(roundedRect(w - t * 2, h - t * 2, 0.16).getPoints(24)));
      var tube = new THREE.Mesh(
        new THREE.ExtrudeGeometry(outer, { depth: 0.07, bevelEnabled: false, curveSegments: 24 }),
        new THREE.MeshBasicMaterial({ color: neonColors[i % neonColors.length] }) // unlit = glows
      );
      var panel = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, h + 0.22, 0.06), panelMat);
      panel.position.z = -0.06;
      var sign = new THREE.Group();
      sign.add(panel, tube);
      place(sign, i, count);
      addFloater(sign, { swivel: 0.2 + Math.random() * 0.25 });
    }
  }

  function buildGallery() {
    // Floating framed prints of real project photos
    var loader = new THREE.TextureLoader();
    var shots = ["assets/led-boards.jpg", "assets/signage.jpeg", "assets/branding-kit.jpg", "assets/standees.jpg", "assets/floor-vinyl.jpeg"];
    var frameMat = new THREE.MeshStandardMaterial({ color: 0xf5efe6, metalness: 0.1, roughness: 0.5 });
    var count = isSmall ? 3 : 5;
    for (var i = 0; i < count; i++) {
      var tex = loader.load(shots[i % shots.length]);
      tex.colorSpace = THREE.SRGBColorSpace;
      var photo = new THREE.Mesh(
        new THREE.PlaneGeometry(1.5, 1.1),
        new THREE.MeshBasicMaterial({ map: tex })
      );
      photo.position.z = 0.045;
      var frame = new THREE.Mesh(new THREE.BoxGeometry(1.68, 1.28, 0.08), frameMat);
      var art = new THREE.Group();
      art.add(frame, photo);
      place(art, i, count);
      addFloater(art, { swivel: 0.18 + Math.random() * 0.2 });
    }
  }

  function buildQuote() {
    // Calm, abstract: wireframe icosahedra + glossy accents
    [BLUE, TEAL, GOLD].forEach(function (c, i) {
      var ico = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.75 + Math.random() * 0.35, 0),
        new THREE.MeshBasicMaterial({ color: c, wireframe: true, transparent: true, opacity: 0.4 })
      );
      place(ico, i, 3);
      addFloater(ico, { tumble: true });
    });
    var sphereGeo = new THREE.SphereGeometry(0.22, 24, 18);
    [BRAND, GOLD, TEAL].forEach(function (c, i) {
      var ball = new THREE.Mesh(sphereGeo, glossy(c));
      place(ball, i + 1, 3);
      addFloater(ball);
    });
    var torus = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.2, 20, 40), glossy(BRAND));
    place(torus, 0, 1);
    addFloater(torus, { tumble: true });
  }

  var variant = canvas.dataset.scene || "quote";
  ({ vinyl: buildVinyl, signs: buildSigns, gallery: buildGallery, quote: buildQuote }[variant] || buildQuote)();

  /* ---------- Particle dust (all variants) ---------- */
  var pCount = isSmall ? 50 : 110;
  var pGeo = new THREE.BufferGeometry();
  var pPos = new Float32Array(pCount * 3);
  for (var p = 0; p < pCount; p++) {
    pPos[p * 3] = (Math.random() - 0.5) * halfW * 2.2;
    pPos[p * 3 + 1] = (Math.random() - 0.5) * halfH * 2.2;
    pPos[p * 3 + 2] = -4 + Math.random() * 5;
  }
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  var pMat = new THREE.PointsMaterial({ color: GOLD, size: 0.055, transparent: true, opacity: 0.85, depthWrite: false });
  var dust = new THREE.Points(pGeo, pMat);
  scene.add(dust);

  /* ---------- Theme awareness ---------- */
  function applyTheme() {
    var light = document.documentElement.getAttribute("data-theme") === "light";
    ambient.intensity = light ? 1.2 : 0.8;
    key.intensity = light ? 2.8 : 2.4;
    pMat.color.set(light ? BRAND : GOLD);
    pMat.opacity = light ? 0.5 : 0.85;
  }
  applyTheme();
  if ("MutationObserver" in window) {
    new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  }

  /* ---------- Pointer, scroll & resize ---------- */
  var mx = 0, my = 0, tmx = 0, tmy = 0, hostTop = 0;
  window.addEventListener("mousemove", function (e) {
    tmx = (e.clientX / window.innerWidth) * 2 - 1;
    tmy = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  function onResize() {
    W = host.clientWidth; H = host.clientHeight;
    camera.aspect = W / H; camera.updateProjectionMatrix();
    renderer.setSize(W, H, false);
    hostTop = host.getBoundingClientRect().top + (window.pageYOffset || 0);
  }
  var rt;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(onResize, 150); });

  /* ---------- Render loop (gated) ---------- */
  var clock = new THREE.Clock();
  var running = false, rafId = null;

  function frame() {
    if (!running) return;
    var t = clock.getElapsedTime();

    mx += (tmx - mx) * 0.05;
    my += (tmy - my) * 0.05;

    camera.position.x += (mx * 1.1 - camera.position.x) * 0.06;
    camera.position.y += (-my * 0.7 - camera.position.y) * 0.06;
    camera.lookAt(0, 0, 0);

    // Gentle upward parallax as the hero scrolls away
    var scrolled = Math.max(0, (window.pageYOffset || 0) - hostTop);
    group.position.y = scrolled * 0.0016;
    group.rotation.y = mx * 0.12 + t * 0.015;

    dust.rotation.y = t * 0.02;

    for (var i = 0; i < floaters.length; i++) {
      var o = floaters[i], u = o.userData;
      o.position.y = u.baseY + Math.sin(t * u.speed + u.phase) * u.amp;
      if (u.spin) {
        o.rotation.x += u.spin * 0.012; // rolls spin on their axis
      } else if (u.tumble) {
        o.rotation.x += 0.003; o.rotation.y += 0.004;
      } else if (u.swivel) {
        o.rotation.y = Math.sin(t * u.swivel + u.phase) * 0.5;
        o.rotation.x = Math.sin(t * u.speed * 0.5 + u.phase) * 0.06;
      } else {
        o.rotation.z = Math.sin(t * u.sway + u.phase) * 0.18;
      }
    }

    renderer.render(scene, camera);
    rafId = requestAnimationFrame(frame);
  }

  function start() { if (running) return; running = true; rafId = requestAnimationFrame(frame); }
  function stop() { running = false; if (rafId) cancelAnimationFrame(rafId); rafId = null; }
  function isInView() { var r = host.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight; }

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { e.isIntersecting ? start() : stop(); });
    }, { threshold: 0.02 });
    io.observe(host);
  } else { start(); }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop(); else if (isInView()) start();
  });

  onResize();
})();
