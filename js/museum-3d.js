/* Brand Tusker — site-wide "musée" gallery-hall backdrop (Three.js r161)
   A single, shared 3D museum corridor rendered behind every page's content:
   your work hangs as framed exhibits on the walls, gallery lights travel with
   you, and the camera walks down the hall as the page scrolls. A theme-toned
   scrim sits between the hall and the content so text stays readable.

   Design goals: cheap + always-present without draining the battery, so it
   renders ON DEMAND (only while scrolling / moving / theme-changing, then idles).

   Gated behind html.bt-museum, added ONLY on a successful WebGL init — so the
   no-WebGL / error path leaves the normal opaque site completely untouched.
   Reduced-motion → one static composed frame. */

import * as THREE from "./vendor/three.module.js";

(function () {
  if (document.querySelector(".museum-canvas")) return; // already mounted
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var canvas = document.createElement("canvas");
  canvas.className = "museum-canvas";
  canvas.setAttribute("aria-hidden", "true");
  var scrim = document.createElement("div");
  scrim.className = "museum-scrim";
  scrim.setAttribute("aria-hidden", "true");

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  } catch (e) { return; } // no WebGL → normal site stays

  document.body.appendChild(canvas);
  document.body.appendChild(scrim);
  document.documentElement.classList.add("bt-museum");

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  var W = window.innerWidth, H = window.innerHeight;
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(55, W / H, 0.1, 120);

  /* ---------- Theme palettes ---------- */
  var THEMES = {
    dark:  { wall: 0x14161f, floor: 0x0c0d13, ceil: 0x0f111a, frame: 0xd7dae8, amb: 0x3b4368, ambI: 0.55, fog: 0x05060d, lightC: 0xfff0d8, lightI: 90 },
    light: { wall: 0xeae2d5, floor: 0xd6ccbb, ceil: 0xf2ece1, frame: 0x2b2620, amb: 0xffffff, ambI: 0.7, fog: 0xefe7db, lightC: 0xffe9c7, lightI: 55 }
  };
  function currentTheme() { return document.documentElement.getAttribute("data-theme") === "light" ? THEMES.light : THEMES.dark; }

  /* ---------- Corridor shell ---------- */
  var WALLX = 5, FLOORY = -2.4, CEILY = 2.9, DEPTH = 64;
  var shellMat = { wall: new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 }),
                   floor: new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0.05 }),
                   ceil: new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }) };
  var frameMat = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.3 });

  function plane(w, h, mat) { return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); }

  var zMid = -DEPTH / 2 + 8;
  var floor = plane(WALLX * 2, DEPTH, shellMat.floor); floor.rotation.x = -Math.PI / 2; floor.position.set(0, FLOORY, zMid); scene.add(floor);
  var ceil = plane(WALLX * 2, DEPTH, shellMat.ceil); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, CEILY, zMid); scene.add(ceil);
  var wallL = plane(DEPTH, CEILY - FLOORY, shellMat.wall); wallL.rotation.y = Math.PI / 2; wallL.position.set(-WALLX, (CEILY + FLOORY) / 2, zMid); scene.add(wallL);
  var wallR = plane(DEPTH, CEILY - FLOORY, shellMat.wall); wallR.rotation.y = -Math.PI / 2; wallR.position.set(WALLX, (CEILY + FLOORY) / 2, zMid); scene.add(wallR);

  /* ---------- Framed exhibits (your real work) ---------- */
  var IMAGES = ["signage.jpeg", "led-boards.jpg", "branding-kit.jpg", "banners.jpg", "standees.jpg",
    "floor-vinyl.jpeg", "flag.jpg", "metal-poster-stand.jpg", "clip-on.jpg", "tent-cards.jpg"];
  var loader = new THREE.TextureLoader();
  var FW = 3.0, FH = 2.0;
  IMAGES.forEach(function (name, i) {
    var side = i % 2 === 0 ? -1 : 1;                 // alternate walls
    var z = 2 - Math.floor(i / 2) * 9;               // step down the hall
    var g = new THREE.Group();
    g.position.set(side * (WALLX - 0.08), 0.15, z);
    g.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;

    var border = new THREE.Mesh(new THREE.BoxGeometry(FW + 0.28, FH + 0.28, 0.08), frameMat);
    g.add(border);
    var tex = loader.load("assets/" + name, function (t) {
      // cover-fit the image into the frame aspect
      var ia = t.image.width / t.image.height, fa = FW / FH;
      t.center.set(0.5, 0.5);
      if (ia > fa) { t.repeat.set(fa / ia, 1); } else { t.repeat.set(1, ia / fa); }
      wake();
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    var pic = new THREE.Mesh(new THREE.PlaneGeometry(FW, FH),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0, emissive: 0x000000, emissiveIntensity: 0 }));
    pic.position.z = 0.05;
    g.add(pic);
    scene.add(g);
  });

  /* ---------- Branded end wall: the hall closes on the Brand Tusker mark ---------- */
  var endZ = zMid - DEPTH / 2 + 0.02;
  var endWall = plane(WALLX * 2 + 0.2, CEILY - FLOORY + 0.2, shellMat.wall);
  endWall.position.set(0, (CEILY + FLOORY) / 2, endZ);
  scene.add(endWall);

  var brandGroup = new THREE.Group();
  brandGroup.position.set(0, 0.25, endZ + 0.06);
  scene.add(brandGroup);

  // backlit plaque (always white, like an illuminated sign) inside a gallery frame
  var plaqueBorder = new THREE.Mesh(new THREE.BoxGeometry(3.1, 3.75, 0.08), frameMat);
  brandGroup.add(plaqueBorder);
  var plaque = new THREE.Mesh(new THREE.PlaneGeometry(2.85, 3.5),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, emissive: 0xfffdf4, emissiveIntensity: 0.45, fog: false }));
  plaque.position.z = 0.05;
  brandGroup.add(plaque);

  loader.load("assets/logo.png", function (t) {
    t.colorSpace = THREE.SRGBColorSpace;
    var a = t.image.width / t.image.height;
    var h = 2.55, w = h * a;
    var logo = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false }));
    logo.position.set(0, 0.3, 0.08);
    brandGroup.add(logo);
    wake();
  });

  // "Inks & Threads" tagline drawn onto a canvas texture below the logo
  (function () {
    var c = document.createElement("canvas");
    c.width = 512; c.height = 96;
    var x = c.getContext("2d");
    x.fillStyle = "#2b2620";
    x.font = "600 42px Poppins, Arial, sans-serif";
    x.textAlign = "center"; x.textBaseline = "middle";
    if ("letterSpacing" in x) x.letterSpacing = "10px";
    x.fillText("INKS & THREADS", c.width / 2, c.height / 2);
    var t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    var label = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1 * c.height / c.width),
      new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false }));
    label.position.set(0, -1.25, 0.08);
    brandGroup.add(label);
  })();

  /* ---------- Lighting: ambient + two lamps that travel with the camera ---------- */
  var ambient = new THREE.AmbientLight(0xffffff, 0.6); scene.add(ambient);
  var lampA = new THREE.PointLight(0xffffff, 80, 26, 2); scene.add(lampA);
  var lampB = new THREE.PointLight(0xffffff, 80, 26, 2); scene.add(lampB);

  function applyTheme() {
    var c = currentTheme();
    shellMat.wall.color.setHex(c.wall);
    shellMat.floor.color.setHex(c.floor);
    shellMat.ceil.color.setHex(c.ceil);
    frameMat.color.setHex(c.frame);
    ambient.color.setHex(c.amb); ambient.intensity = c.ambI;
    lampA.color.setHex(c.lightC); lampB.color.setHex(c.lightC);
    lampA.intensity = lampB.intensity = c.lightI;
    scene.fog = new THREE.Fog(c.fog, 6, 46);
  }
  applyTheme();

  /* ---------- Camera walk (scroll) + look-around (pointer) ---------- */
  var Z_START = 9, Z_END = -44;
  var camZ = Z_START, tCamZ = Z_START;
  var yaw = 0, pitch = 0, tYaw = 0, tPitch = 0;
  var look = new THREE.Vector3();

  function scrollT() {
    var max = Math.max(1, (document.documentElement.scrollHeight - window.innerHeight));
    return Math.max(0, Math.min(1, window.scrollY / max));
  }
  function updateTargets() { tCamZ = Z_START + scrollT() * (Z_END - Z_START); }

  function frame() {
    camZ += (tCamZ - camZ) * 0.08;
    yaw += (tYaw - yaw) * 0.06;
    pitch += (tPitch - pitch) * 0.06;
    camera.position.set(yaw * 1.4, pitch * 1.0 + 0.05, camZ);
    look.set(Math.sin(yaw) * 6, pitch * 3, camZ - 12);
    camera.lookAt(look);
    lampA.position.set(0, CEILY - 0.4, camZ - 3);
    lampB.position.set(0, CEILY - 0.4, camZ - 12);
    renderer.render(scene, camera);
  }

  /* ---------- On-demand render loop (idles when settled) ---------- */
  var running = false;
  function settled() {
    return Math.abs(tCamZ - camZ) < 0.01 && Math.abs(tYaw - yaw) < 0.001 && Math.abs(tPitch - pitch) < 0.001;
  }
  function loop() {
    if (document.hidden) { running = false; return; }
    frame();
    if (settled()) { running = false; return; }
    requestAnimationFrame(loop);
  }
  function wake() { if (!running && !document.hidden) { running = true; requestAnimationFrame(loop); } }

  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    updateTargets(); wake();
  }
  resize();
  window.addEventListener("resize", resize);

  /* ---------- Reduced motion: one static frame, mid-hall ---------- */
  if (reduce) {
    camZ = tCamZ = -6; frame();
    new MutationObserver(function () { applyTheme(); frame(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return;
  }

  window.addEventListener("scroll", function () { updateTargets(); wake(); }, { passive: true });
  window.addEventListener("pointermove", function (e) {
    tYaw = (e.clientX / window.innerWidth - 0.5) * 0.5;
    tPitch = -(e.clientY / window.innerHeight - 0.5) * 0.24;
    wake();
  }, { passive: true });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) wake(); });
  new MutationObserver(function () { applyTheme(); wake(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  updateTargets(); wake();
})();
