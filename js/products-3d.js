/* Brand Tusker — Products & Services 3D grid (Three.js r161)
   Each product thumbnail becomes a real WebGL card slab, pixel-synced to the
   HTML grid so titles, prices, "Get a Quote" links and SEO stay untouched.
   The slabs tilt toward the pointer with true perspective + lighting, lift on
   hover, and cast a soft shadow. Clicks pass through the (pointer-events:none)
   canvas to the underlying <a class="card"> link.

   Graceful fallback: on touch, reduced-motion, or no-WebGL we bail out and the
   flat CSS cards remain exactly as they were. */

import * as THREE from "./vendor/three.module.js";

(function () {
  var section = document.getElementById("products");
  if (!section) return;
  if (section.querySelector("[data-bt-3d]")) return; // the sign-install effect owns this grid

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var coarse = window.matchMedia && window.matchMedia("(hover: none), (pointer: coarse)").matches;
  if (reduce || coarse) return; // keep the flat, tap-friendly CSS cards

  var items = [];
  section.querySelectorAll("a.card").forEach(function (card) {
    var thumb = card.querySelector(".thumb");
    var img = thumb && thumb.querySelector("img");
    var src = img && (img.getAttribute("src") || img.currentSrc);
    if (thumb && src) items.push({ card: card, thumb: thumb, src: src });
  });
  if (!items.length) return;

  /* ---------- Renderer ---------- */
  var canvas = document.createElement("canvas");
  canvas.className = "products-3d-canvas";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  } catch (e) { canvas.remove(); return; } // no WebGL → flat cards stay
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  var W = window.innerWidth, H = window.innerHeight;
  var FOV = 26;
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(FOV, W / H, 1, 8000);

  /* ---------- Lighting: soft base + a moving highlight on tilt ---------- */
  scene.add(new THREE.AmbientLight(0xffffff, 0.9));
  var key = new THREE.DirectionalLight(0xffffff, 0.85); key.position.set(-500, 700, 1200); scene.add(key);
  var warm = new THREE.PointLight(0xffcaa0, 0.35, 6000); warm.position.set(700, -300, 900); scene.add(warm);

  /* ---------- Rounded-corner alpha masks (grayscale: green channel = opacity) ---------- */
  function roundedAlpha(w, h, r, blur) {
    var c = document.createElement("canvas"); c.width = w; c.height = h;
    var ctx = c.getContext("2d");
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, w, h);       // outside → transparent
    if (blur) ctx.filter = "blur(" + blur + "px)";
    ctx.fillStyle = "#fff";
    var m = blur || 0;
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(m, m, w - 2 * m, h - 2 * m, r); ctx.fill(); }
    else { ctx.fillRect(m, m, w - 2 * m, h - 2 * m); }
    var t = new THREE.CanvasTexture(c);
    t.needsUpdate = true;
    return t;
  }
  var maskTex = roundedAlpha(512, 384, 40, 0);
  var shadowTex = roundedAlpha(512, 384, 40, 26);

  /* ---------- Build a slab + soft shadow per product ---------- */
  var geo = new THREE.PlaneGeometry(1, 1);
  var loader = new THREE.TextureLoader();
  items.forEach(function (it) {
    var tex = loader.load(it.src);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    it.mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      map: tex, alphaMap: maskTex, transparent: true, roughness: 0.4, metalness: 0.2
    }));
    it.shadow = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      color: 0x0a0a12, alphaMap: shadowTex, transparent: true, opacity: 0, depthWrite: false
    }));
    scene.add(it.shadow);
    scene.add(it.mesh);
    it.rx = 0; it.ry = 0; it.z = 0;
  });

  section.classList.add("bt-3d-cards"); // CSS hides the flat imgs + disables the CSS tilt

  /* ---------- Sizing (1 world unit == 1 CSS pixel at z = 0) ---------- */
  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.position.z = (H / 2) / Math.tan((FOV * Math.PI / 180) / 2);
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);

  /* ---------- Pointer + hover raycasting ---------- */
  var pointer = { x: 0.5, y: 0.5 };
  var ndc = new THREE.Vector2();
  var ray = new THREE.Raycaster();
  var hovered = null, pointerMoved = false;
  window.addEventListener("pointermove", function (e) {
    pointer.x = e.clientX / W; pointer.y = e.clientY / H;
    ndc.x = pointer.x * 2 - 1;
    ndc.y = -(pointer.y * 2 - 1);
    pointerMoved = true;
  }, { passive: true });

  /* ---------- Render only while the section is on screen ---------- */
  var visible = false, running = false;
  new IntersectionObserver(function (entries) {
    visible = entries[0].isIntersecting;
    if (visible && !running) { running = true; requestAnimationFrame(loop); }
  }, { rootMargin: "120px" }).observe(section);

  var EASE = 0.12;
  function loop() {
    if (!visible) { running = false; return; }

    if (pointerMoved) {
      pointerMoved = false;
      ray.setFromCamera(ndc, camera);
      var meshes = items.map(function (i) { return i.mesh; });
      var hit = ray.intersectObjects(meshes, false)[0];
      hovered = hit ? hit.object : null;
    }

    var halfW = W / 2, halfH = H / 2;
    var gx = (pointer.x - 0.5) * 2, gy = (pointer.y - 0.5) * 2; // global parallax, -1..1

    items.forEach(function (it) {
      var r = it.thumb.getBoundingClientRect();
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      it.mesh.position.x = cx - halfW;
      it.mesh.position.y = -(cy - halfH);
      it.mesh.scale.set(r.width, r.height, 1);

      var isHover = (hovered === it.mesh);
      var trx, tryv, tz;
      if (isHover) {
        var lx = (pointer.x * W - r.left) / r.width - 0.5;   // -0.5..0.5 within the card
        var ly = (pointer.y * H - r.top) / r.height - 0.5;
        tryv = lx * 0.5;   // ~±14°
        trx = -ly * 0.42;
        tz = 150;          // lift toward the camera
      } else {
        tryv = gx * 0.12;  // gentle group parallax
        trx = -gy * 0.10;
        tz = 0;
      }
      it.ry += (tryv - it.ry) * EASE;
      it.rx += (trx - it.rx) * EASE;
      it.z += (tz - it.z) * EASE;
      it.mesh.rotation.set(it.rx, it.ry, 0);
      it.mesh.position.z = it.z;

      // Soft contact shadow trailing behind + below the lifted slab
      it.shadow.position.set(it.mesh.position.x, it.mesh.position.y - 16 - it.z * 0.14, it.z - 40);
      it.shadow.scale.set(r.width * 1.06, r.height * 1.06, 1);
      it.shadow.rotation.set(it.rx, it.ry, 0);
      it.shadow.material.opacity = 0.14 + (it.z / 150) * 0.22;
    });

    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }

  window.addEventListener("beforeunload", function () {
    renderer.dispose();
  });
})();
