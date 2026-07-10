/* Brand Tusker — hero 3D scene (Three.js)
   Floating glossy objects with cursor-driven camera depth + scroll response.
   Performance-gated: pauses off-screen / tab hidden, caps DPR, skips on reduced-motion & touch. */

import * as THREE from "./vendor/three.module.js";

(function () {
  var canvas = document.getElementById("hero3d");
  if (!canvas) return;

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var coarse = window.matchMedia && window.matchMedia("(hover: none)").matches;
  if (reduce) return; // honour reduced motion — CSS gradient stays

  var host = canvas.parentElement;
  var W = host.clientWidth, H = host.clientHeight;
  var isSmall = W < 760 || coarse;

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: !isSmall, powerPreference: "high-performance" });
  } catch (e) { return; } // no WebGL → keep CSS fallback
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmall ? 1.5 : 2));
  renderer.setSize(W, H, false);

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 100);
  camera.position.set(0, 0, 9);

  // Lighting — warm key + cool fill for a premium glossy look
  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  var key = new THREE.DirectionalLight(0xfff1e0, 2.2); key.position.set(5, 6, 8); scene.add(key);
  var warm = new THREE.PointLight(0xff7a2f, 1.6, 40); warm.position.set(-6, -2, 6); scene.add(warm);
  var cool = new THREE.PointLight(0x14c2b3, 1.1, 40); cool.position.set(7, -4, 2); scene.add(cool);

  // Palette
  var colors = [0x3b5bdb, 0xffb020, 0x0f9d94, 0x262019, 0x5c7cff, 0xfff4e6];

  var group = new THREE.Group();
  scene.add(group);

  // --- Neon SIGN BOARD textures, drawn live to canvas (on-brand: signage & printing) ---
  function roundRect(x, px, py, w, h, r) {
    x.beginPath();
    x.moveTo(px + r, py);
    x.arcTo(px + w, py, px + w, py + h, r);
    x.arcTo(px + w, py + h, px, py + h, r);
    x.arcTo(px, py + h, px, py, r);
    x.arcTo(px, py, px + w, py, r);
    x.closePath();
  }
  function makeSign(word, accent) {
    var c = document.createElement("canvas"); c.width = 512; c.height = 256;
    var x = c.getContext("2d");
    var pad = 26, w = c.width - pad * 2, h = c.height - pad * 2, r = 32;
    // dark panel
    x.fillStyle = "#0c0a12"; roundRect(x, pad, pad, w, h, r); x.fill();
    // glowing neon border
    x.lineWidth = 6; x.strokeStyle = accent; x.shadowColor = accent; x.shadowBlur = 34;
    roundRect(x, pad, pad, w, h, r); x.stroke();
    // neon text
    x.font = "800 96px Poppins, Arial, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
    x.shadowBlur = 30; x.fillStyle = "#fff5ec"; x.fillText(word, c.width / 2, c.height / 2 + 4);
    x.shadowBlur = 48; x.lineWidth = 2; x.strokeStyle = accent; x.strokeText(word, c.width / 2, c.height / 2 + 4);
    var tex = new THREE.CanvasTexture(c);
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return tex;
  }

  var signWords = [
    { t: "OPEN", c: "#4d7cff" }, { t: "TUSKER", c: "#ffb020" }, { t: "SIGNS", c: "#12c2b3" },
    { t: "SALE", c: "#4d7cff" }, { t: "PRINT", c: "#5c7cff" }, { t: "NEON", c: "#12c2b3" },
    { t: "BRAND", c: "#ffb020" }, { t: "24×7", c: "#4d7cff" }
  ];
  var edgeMat = new THREE.MeshStandardMaterial({ color: 0x14111c, metalness: 0.4, roughness: 0.5 });

  var low = canvas.dataset.density === "low";
  var objs = [];
  var boardCount = low ? (isSmall ? 3 : 4) : (isSmall ? 5 : 8);
  var boardGeo = new THREE.BoxGeometry(2, 1, 0.09);
  for (var i = 0; i < boardCount; i++) {
    var wdef = signWords[i % signWords.length];
    var face = new THREE.MeshBasicMaterial({ map: makeSign(wdef.t, wdef.c), transparent: true });
    var m = new THREE.Mesh(boardGeo, [edgeMat, edgeMat, edgeMat, edgeMat, face, face]);
    var side = i % 2 === 0 ? 1 : -1;
    m.position.set(
      (2.4 + Math.random() * 3.4) * side,
      (Math.random() - 0.5) * 5.5,
      (Math.random() - 0.5) * 5 - 1
    );
    m.scale.setScalar(0.5 + Math.random() * 0.6);
    m.rotation.set((Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.15);
    m.userData = {
      baseY: m.position.y, amp: 0.2 + Math.random() * 0.4,
      speed: 0.25 + Math.random() * 0.5, phase: Math.random() * Math.PI * 2,
      swivel: 0.25 + Math.random() * 0.25, board: true
    };
    group.add(m); objs.push(m);
  }

  // Pointer + scroll state
  var mx = 0, my = 0, tmx = 0, tmy = 0, scrollT = 0;
  window.addEventListener("mousemove", function (e) {
    tmx = (e.clientX / window.innerWidth) * 2 - 1;
    tmy = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  function onResize() {
    W = host.clientWidth; H = host.clientHeight;
    camera.aspect = W / H; camera.updateProjectionMatrix();
    renderer.setSize(W, H, false);
  }
  var rt;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(onResize, 150); });

  var clock = new THREE.Clock();
  var running = false, rafId = null;

  function frame() {
    if (!running) return;
    var t = clock.getElapsedTime();

    // Ease pointer for smooth "camera" feel
    mx += (tmx - mx) * 0.05;
    my += (tmy - my) * 0.05;

    // Scroll fraction within hero
    scrollT = Math.max(0, Math.min(1, (window.pageYOffset || 0) / (host.offsetHeight || 1)));

    // Camera parallax + gentle push on scroll (camera-like transition)
    camera.position.x += (mx * 1.6 - camera.position.x) * 0.06;
    camera.position.y += (-my * 1.1 - camera.position.y) * 0.06;
    camera.position.z = 9 + scrollT * 2.5;
    camera.lookAt(0, -scrollT * 0.6, 0);

    // Group drift
    group.rotation.y = mx * 0.25 + t * 0.02;
    group.rotation.x = my * 0.12;
    group.position.y = scrollT * 1.2;

    for (var i = 0; i < objs.length; i++) {
      var o = objs[i], u = o.userData;
      o.position.y = u.baseY + Math.sin(t * u.speed + u.phase) * u.amp;
      if (u.board) {
        // gentle swivel keeps the sign readable, like a hanging board
        o.rotation.y = Math.sin(t * u.swivel + u.phase) * 0.6;
        o.rotation.x = Math.sin(t * u.speed * 0.5 + u.phase) * 0.06;
      } else {
        o.rotation.x += u.rx * 0.01;
        o.rotation.y += u.ry * 0.01;
      }
    }

    renderer.render(scene, camera);
    rafId = requestAnimationFrame(frame);
  }

  function start() { if (running) return; running = true; rafId = requestAnimationFrame(frame); }
  function stop() { running = false; if (rafId) cancelAnimationFrame(rafId); rafId = null; }

  // Only render while hero is on screen
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) { e.isIntersecting ? start() : stop(); });
    }, { threshold: 0.02 });
    io.observe(host);
  } else { start(); }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop(); else if (isInView()) start();
  });
  function isInView() { var r = host.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight; }

  onResize();
})();
