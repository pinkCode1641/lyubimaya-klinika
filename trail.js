/* Клиника «Любимая» — за курсором летят бабочки и ромашки.
   Только для мыши/трекпада, с уважением к prefers-reduced-motion. */

(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(pointer: fine)").matches;
  if (reduce || !fine) return;

  var canvas = document.getElementById("trail");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");
  if (!ctx) return;

  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  var width = 0;
  var height = 0;
  var particles = [];
  var raf = 0;
  var prevTime = 0;
  var lastSpawn = 0;
  var lastX = null;
  var lastY = null;

  var BUTTERFLY_COLORS = ["#e76a4e", "#ef9b7e", "#f3be45", "#6f9bd1", "#e9a6b8", "#f7d774"];
  var PETAL_COLORS = ["#fbe3d9", "#f6d7e2", "#f7e6b8", "#f3c9c0", "#f2b8c6"];

  function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function random(min, max) {
    return min + Math.random() * (max - min);
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * DPR);
    canvas.height = Math.round(height * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  function drawButterfly(p, alpha) {
    var r = p.r;
    var flap = 0.5 + 0.5 * Math.abs(Math.sin(p.flap));

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;

    // верхние крылья
    ctx.beginPath();
    ctx.ellipse(-r * 0.48, -r * 0.18, r * 0.66 * flap, r * 0.46, -0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(r * 0.48, -r * 0.18, r * 0.66 * flap, r * 0.46, 0.55, 0, Math.PI * 2);
    ctx.fill();

    // нижние крылья — чуть прозрачнее
    ctx.globalAlpha = alpha * 0.82;
    ctx.beginPath();
    ctx.ellipse(-r * 0.34, r * 0.34, r * 0.44 * flap, r * 0.3, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(r * 0.34, r * 0.34, r * 0.44 * flap, r * 0.3, 0.3, 0, Math.PI * 2);
    ctx.fill();

    // тело и усики
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#2f2f26";
    ctx.beginPath();
    ctx.ellipse(0, r * 0.02, r * 0.09, r * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#2f2f26";
    ctx.lineWidth = Math.max(0.6, r * 0.05);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.34);
    ctx.quadraticCurveTo(-r * 0.14, -r * 0.62, -r * 0.26, -r * 0.66);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.34);
    ctx.quadraticCurveTo(r * 0.14, -r * 0.62, r * 0.26, -r * 0.66);
    ctx.stroke();

    ctx.restore();
  }

  function drawFlower(p, alpha) {
    var r = p.r;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;

    for (var i = 0; i < 8; i++) {
      var angle = (i * Math.PI) / 4;
      ctx.save();
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.55, r * 0.22, r * 0.46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = "#f3be45";
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function spawn(x, y, dx, dy) {
    var flower = Math.random() < 0.42;
    var particle = {
      type: flower ? "flower" : "butterfly",
      x: x - dx * 0.3 + random(-9, 9),
      y: y - dy * 0.3 + random(-9, 9),
      vx: -dx * 0.018 + random(-0.4, 0.4),
      vy: -0.14 - Math.random() * 0.26 + (flower ? 0.08 : 0),
      r: (flower ? 8 : 9) + Math.random() * 4.5,
      rot: random(0, Math.PI * 2),
      vr: random(-0.05, 0.05),
      flap: random(0, 10),
      life: 0,
      max: random(1.6, 2.4),
      seed: random(0, 10),
      color: flower ? pick(PETAL_COLORS) : pick(BUTTERFLY_COLORS),
    };

    particles.push(particle);
    if (particles.length > 28) particles.shift();
    wake();
  }

  function frame(now) {
    var dt = prevTime ? Math.min(32, now - prevTime) : 16;
    prevTime = now;
    var k = dt / 16.67;

    ctx.clearRect(0, 0, width, height);

    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life += dt / 1000;
      if (p.life >= p.max) {
        particles.splice(i, 1);
        continue;
      }

      p.x += (p.vx + Math.sin(p.life * 3.2 + p.seed) * 0.28) * k;
      p.y += p.vy * k;
      p.vx *= Math.pow(0.986, k);
      p.vy *= Math.pow(0.988, k);
      p.rot += p.vr * k;
      p.flap += 0.24 * k;

      var alpha = 0.92 * Math.min(1, p.life / 0.14) * Math.min(1, (p.max - p.life) / 0.7);

      if (p.type === "flower") {
        drawFlower(p, alpha);
      } else {
        drawButterfly(p, alpha);
      }
    }

    if (particles.length) {
      raf = window.requestAnimationFrame(frame);
    } else {
      raf = 0;
      prevTime = 0;
      ctx.clearRect(0, 0, width, height);
    }
  }

  function wake() {
    if (!raf) {
      prevTime = 0;
      raf = window.requestAnimationFrame(frame);
    }
  }

  function onMove(event) {
    var now = performance.now();
    var dx = lastX === null ? 0 : event.clientX - lastX;
    var dy = lastY === null ? 0 : event.clientY - lastY;
    var distance = Math.sqrt(dx * dx + dy * dy);

    lastX = event.clientX;
    lastY = event.clientY;

    if (distance < 5 || now - lastSpawn < 45) return;
    lastSpawn = now;

    spawn(event.clientX, event.clientY, dx, dy);
    if (distance > 48 && Math.random() < 0.35) {
      spawn(event.clientX, event.clientY, dx, dy);
    }
  }

  window.addEventListener("resize", function () {
    resize();
    particles.length = 0;
  });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      particles.length = 0;
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = 0;
      }
      ctx.clearRect(0, 0, width, height);
    }
  });

  resize();
  window.addEventListener("pointermove", onMove, { passive: true });
})();
