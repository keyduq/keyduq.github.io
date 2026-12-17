// Temáticas por fecha (según la fecha local del visitante):
//   Carnaval     → sábado a martes de carnaval (los 4 días antes del Miércoles de Ceniza):
//                  confeti, gorro de fiesta y footer "Feliz carnaval".
//   Semana Santa → Jueves Santo a Domingo de Resurrección: pétalos y footer "Felices Pascuas".
//   8 al 25 dic  → Navidad: nieve, gorro de Santa y footer "Felices fiestas".
//   1 de enero   → Año nuevo: fuegos artificiales y footer "Feliz año".
// Carnaval y Semana Santa cambian cada año: se calculan a partir del Domingo de Pascua.
// Para probar otra fecha: ?date=01/01/2027 (día/mes/año) o ?date=2027-01-01
(function () {
  var d = document.documentElement;

  function make(y, mo, dd) {                       // null si la fecha no existe (p. ej. 31/02)
    var t = new Date(y, mo - 1, dd, 12);
    return t.getFullYear() === y && t.getMonth() === mo - 1 && t.getDate() === dd ? t : null;
  }
  function parse(v) {
    if (!v) return null;
    var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(v);                 // DD/MM/YYYY
    if (m) return make(+m[3], +m[2], +m[1]);
    m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(v);                       // YYYY-MM-DD
    if (m) return make(+m[1], +m[2], +m[3]);
    return null;
  }
  // Domingo de Pascua (calendario gregoriano, algoritmo de Meeus/Jones/Butcher)
  function easter(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, dd = Math.floor(b / 4), e = b % 4,
        f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
        h = (19 * a + b - dd - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
        l = (32 + 2 * e + 2 * i - h - k) % 7, mm = Math.floor((a + 11 * h + 22 * l) / 451),
        month = Math.floor((h + l - 7 * mm + 114) / 31), day = ((h + l - 7 * mm + 114) % 31) + 1;
    return Date.UTC(y, month - 1, day);
  }

  var params = new URLSearchParams(location.search);
  var now = parse(params.get("date") || params.get("fecha")) || new Date();
  var y = now.getFullYear(), m = now.getMonth(), day = now.getDate();
  var fromEaster = Math.round((Date.UTC(y, m, day) - easter(y)) / 864e5);   // días respecto al Domingo de Pascua

  var season =
    m === 11 && day >= 8 && day <= 25 ? "xmas" :
    m === 0 && day === 1 ? "newyear" :
    fromEaster >= -50 && fromEaster <= -47 ? "carnival" :    // sábado a martes de carnaval
    fromEaster >= -3 && fromEaster <= 0 ? "easter" :          // Jueves Santo a Domingo de Resurrección
    null;
  if (!season) return;

  d.classList.add("season-" + season);
  var yr = document.getElementById("yr");
  if (yr) yr.textContent = y;

  var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return; // sin animaciones: se quedan el gorro y el footer

  var canvas = document.createElement("canvas");
  canvas.className = "season-fx";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  var ctx = canvas.getContext("2d"), W = 0, H = 0;
  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize(); addEventListener("resize", resize);
  function light() { return d.dataset.theme === "light"; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  var step = {
    xmas: function () {
      return fall(90, function (p) { p.r = rnd(1, 3.4); p.vy = rnd(.35, 1.1); p.a = rnd(.5, .95); },
        function (p) { ctx.fillStyle = light() ? "#9fbcd9" : "#fff"; ctx.globalAlpha = p.a;
                       ctx.beginPath(); ctx.arc(0, 0, p.r, 0, 6.283); ctx.fill(); });
    },
    carnival: function () {
      var colors = ["#f15bb5", "#fee440", "#00bbf9", "#00f5d4", "#9b5de5", "#ff7a00"];
      return fall(80, function (p) { p.w = rnd(5, 9); p.h = rnd(3, 5); p.vy = rnd(1, 2.2); p.spin = rnd(-.12, .12); p.c = pick(colors); },
        function (p) { ctx.fillStyle = p.c; ctx.scale(1, Math.cos(p.rot * 2)); ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); });
    },
    easter: function () {
      var colors = ["#f8bbd0", "#e1bee7", "#fff3c4", "#c8e6c9", "#ffffff"];
      return fall(34, function (p) { p.r = rnd(4, 7); p.vy = rnd(.4, .9); p.spin = rnd(-.03, .03); p.c = pick(colors); },
        function (p) { ctx.fillStyle = p.c; ctx.globalAlpha = .85;
                       ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * .55, 0, 0, 6.283); ctx.fill(); });
    },
    newyear: fireworks
  }[season]();

  var last = performance.now();
  (function loop(t) {
    var dt = Math.min((t - last) / 16.67, 3); last = t;
    if (!document.hidden) step(dt);
    requestAnimationFrame(loop);
  })(last);

  // Partículas que caen (nieve, confeti, pétalos)
  function fall(max, init, draw) {
    var parts = [], n = Math.round(Math.min(max, W * H / 9000));
    function spawn(anywhere) {
      var p = { x: rnd(0, W), y: anywhere ? rnd(0, H) : -10, sway: rnd(0, 6.28), rot: rnd(0, 6.28), spin: 0 };
      init(p); return p;
    }
    for (var i = 0; i < n; i++) parts.push(spawn(true));
    return function (dt) {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.y += p.vy * dt; p.sway += .02 * dt; p.x += Math.sin(p.sway) * .4 * dt; p.rot += p.spin * dt;
        if (p.y > H + 10) parts[i] = p = spawn(false);
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); draw(p); ctx.restore();
      }
    };
  }

  function fireworks() {
    var rockets = [], sparks = [], wait = 10;
    function launch() {
      rockets.push({ x: rnd(W * .15, W * .85), y: H + 4, vy: -rnd(8, 11), top: rnd(H * .12, H * .45), hue: rnd(0, 360) });
    }
    function explode(r) {
      var n = Math.round(rnd(45, 70)), base = rnd(2.2, 4.2);
      for (var i = 0; i < n; i++) {
        var ang = Math.PI * 2 * i / n, sp = base * rnd(.6, 1.1);
        sparks.push({ x: r.x, y: r.y, px: r.x, py: r.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
                      life: 1, decay: rnd(.011, .02), hue: r.hue + rnd(-20, 20) });
      }
    }
    return function (dt) {
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = light() ? "source-over" : "lighter";
      if ((wait -= dt) <= 0) { launch(); wait = rnd(35, 75); }
      ctx.lineWidth = 2; ctx.lineCap = "round";
      for (var i = rockets.length - 1; i >= 0; i--) {
        var r = rockets[i], oy = r.y;
        r.y += r.vy * dt; r.vy *= Math.pow(.985, dt);
        ctx.strokeStyle = "hsla(" + r.hue + ",100%,75%,.9)";
        ctx.beginPath(); ctx.moveTo(r.x, oy + 8); ctx.lineTo(r.x, r.y); ctx.stroke();
        if (r.y <= r.top || r.vy > -1.5) { explode(r); rockets.splice(i, 1); }
      }
      for (var j = sparks.length - 1; j >= 0; j--) {
        var s = sparks[j];
        s.px = s.x; s.py = s.y;
        s.vx *= Math.pow(.97, dt); s.vy = s.vy * Math.pow(.97, dt) + .05 * dt;
        s.x += s.vx * dt; s.y += s.vy * dt; s.life -= s.decay * dt;
        if (s.life <= 0) { sparks.splice(j, 1); continue; }
        ctx.strokeStyle = "hsla(" + s.hue + ",100%," + (light() ? 50 : 65) + "%," + s.life + ")";
        ctx.beginPath(); ctx.moveTo(s.px, s.py); ctx.lineTo(s.x, s.y); ctx.stroke();
      }
      ctx.globalCompositeOperation = "source-over";
    };
  }
})();
