/* Клиника «Любимая» — за курсором летят бабочки и ромашки.
   Частицы привязаны к странице: при скролле уезжают вместе с контентом.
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

  var BUTTERFLIES = [
    { color: "#e76a4e", dark: "#8f2f1d", light: "#fff3d6" },
    { color: "#f3be45", dark: "#9a650f", light: "#fff6d8" },
    { color: "#6f9bd1", dark: "#2f4a7a", light: "#eaf2ff" },
    { color: "#e9a6b8", dark: "#8f3f55", light: "#fff0f4" },
    { color: "#ef9b7e", dark: "#9a4a2e", light: "#fff1e6" },
  ];

  var FLOWERS = [
    { color: "#fffdf6", outline: "#d6c5a2" },
    { color: "#fbe3d9", outline: "#d7a894" },
    { color: "#f6d7e2", outline: "#c997ab" },
    { color: "#f7e6b8", outline: "#c8ad72" },
  ];

  function random(min, max) {
    return min + Math.random() * (max - min);
  }

  function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * DPR);
    canvas.height = Math.round(height * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  function wingPath(r, flap, dir, upper) {
    ctx.beginPath();
    ctx.moveTo(0, 0);

    if (upper) {
      ctx.bezierCurveTo(
        dir * r * 0.15, -r * 0.85 * flap,
        dir * r * 1.15 * flap, -r * 1.05,
        dir * r * 1.0 * flap, -r * 0.08
      );
      ctx.bezierCurveTo(
        dir * r * 0.9 * flap, r * 0.26,
        dir * r * 0.3, r * 0.2,
        0, 0
      );
    } else {
      ctx.bezierCurveTo(
        dir * r * 0.2, r * 0.1,
        dir * r * 0.75 * flap, r * 0.5,
        dir * r * 0.55 * flap, r * 0.76
      );
      ctx.bezierCurveTo(
        dir * r * 0.35 * flap, r * 0.9,
        dir * r * 0.05, r * 0.45,
        0, 0
      );
    }
  }

  function drawButterfly(p, alpha, sx, sy) {
    var r = p.r;
    var flap = 0.52 + 0.48 * Math.abs(Math.sin(p.flap));

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(p.rot);
    ctx.globalAlpha = alpha;

    // нижние крылья — темнее и позади
    ctx.fillStyle = p.dark;
    ctx.globalAlpha = alpha * 0.92;
    wingPath(r, flap, -1, false);
    ctx.fill();
    wingPath(r, flap, 1, false);
    ctx.fill();

    // верхние крылья
    ctx.fillStyle = p.color;
    ctx.globalAlpha = alpha;
    wingPath(r, flap, -1, true);
    ctx.fill();
    ctx.strokeStyle = p.dark;
    ctx.lineWidth = Math.max(0.5, r * 0.045);
    ctx.stroke();
    wingPath(r, flap, 1, true);
    ctx.fill();
    ctx.stroke();

    // светлые пятна на крыльях
    if (r > 6.5) {
      ctx.fillStyle = p.light;
      ctx.globalAlpha = alpha * 0.9;
      var spots = [
        [-0.62, -0.48], [-0.86, -0.18], [0.62, -0.48], [0.86, -0.18],
      ];
      for (var i = 0; i < spots.length; i++) {
        ctx.beginPath();
        ctx.arc(spots[i][0] * r * flap, spots[i][1] * r, Math.max(0.7, r * 0.075), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // тело, голова, усики
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#2f2f26";
    ctx.beginPath();
    ctx.ellipse(0, r * 0.04, r * 0.095, r * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -r * 0.46, r * 0.13, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#2f2f26";
    ctx.lineWidth = Math.max(0.5, r * 0.045);
    ctx.beginPath();
    ctx.moveTo(-r * 0.06, -r * 0.55);
    ctx.quadraticCurveTo(-r * 0.18, -r * 0.78, -r * 0.3, -r * 0.82);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(r * 0.06, -r * 0.55);
    ctx.quadraticCurveTo(r * 0.18, -r * 0.78, r * 0.3, -r * 0.82);
    ctx.stroke();

    ctx.restore();
  }

  function drawFlower(p, alpha, sx, sy) {
    var r = p.r;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(p.rot);
    ctx.globalAlpha = alpha;

    // 12 лепестков
    for (var i = 0; i < 12; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 6);
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.58, r * 0.17, r * 0.42, 0, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.strokeStyle = p.outline;
      ctx.lineWidth = Math.max(0.35, r * 0.035);
      ctx.stroke();
      ctx.restore();
    }

    // серединка
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
    ctx.fillStyle = "#f3be45";
    ctx.fill();
    ctx.strokeStyle = "#b57a12";
    ctx.lineWidth = Math.max(0.35, r * 0.035);
    ctx.stroke();

    // точки в серединке
    if (r > 5.5) {
      ctx.fillStyle = "#b57a12";
      for (var d = 0; d < 5; d++) {
        var a = (d * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.15, Math.sin(a) * r * 0.15, Math.max(0.4, r * 0.035), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function spawn(clientX, clientY, dx, dy) {
    var flower = Math.random() < 0.38;
    var palette = flower ? pick(FLOWERS) : pick(BUTTERFLIES);

    var particle = {
      type: flower ? "flower" : "butterfly",
      x: clientX + window.scrollX - dx * 0.06 + random(-4, 4),
      y: clientY + window.scrollY - dy * 0.06 + random(-4, 4),
      vx: -dx * 0.005 + random(-0.2, 0.2),
      vy: -0.05 - Math.random() * 0.12 + (flower ? 0.02 : 0),
      r: (flower ? 4.5 : 5.5) + Math.random() * 2.5,
      rot: random(0, Math.PI * 2),
      vr: random(-0.06, 0.06),
      flap: random(0, 10),
      life: 0,
      max: random(0.4, 0.65),
      seed: random(0, 10),
      color: palette.color,
      dark: palette.dark,
      light: palette.light,
      outline: palette.outline,
    };

    particles.push(particle);
    if (particles.length > 70) particles.shift();
    wake();  }

  function frame(now) {
    var dt = prevTime ? Math.min(32, now - prevTime) : 16;
    prevTime = now;
    var k = dt / 16.67;
    var scrollX = window.scrollX || 0;
    var scrollY = window.scrollY || 0;

    ctx.clearRect(0, 0, width, height);

    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life += dt / 1000;

      if (p.life >= p.max) {
        particles.splice(i, 1);
        continue;
      }

      p.x += (p.vx + Math.sin(p.life * 4 + p.seed) * 0.3) * k;
      p.y += p.vy * k;
      p.vx *= Math.pow(0.985, k);
      p.vy *= Math.pow(0.99, k);
      p.rot += p.vr * k;
      p.flap += (p.type === "butterfly" ? 0.34 : 0.05) * k;

      var alpha = 0.95 * Math.min(1, p.life / 0.06) * Math.min(1, (p.max - p.life) / 0.18);
      var sx = p.x - scrollX;
      var sy = p.y - scrollY;

      // за пределами экрана не рисуем
      if (sx < -60 || sx > width + 60 || sy < -60 || sy > height + 60) continue;

      if (p.type === "flower") {
        drawFlower(p, alpha, sx, sy);
      } else {
        drawButterfly(p, alpha, sx, sy);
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

    if (distance < 2 || now - lastSpawn < 30) return;
    lastSpawn = now;

    var count = 6;
    if (distance > 30) count++;
    if (distance > 70) count++;

    for (var n = 0; n < count; n++) {
      spawn(event.clientX, event.clientY, dx, dy);
    }
  }

  window.addEventListener("resize", function () {
    resize();
    ctx.clearRect(0, 0, width, height);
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
