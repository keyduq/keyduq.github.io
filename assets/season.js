// Temáticas por fecha (según la fecha local del visitante):
//   8 al 25 de diciembre → Navidad: nieve, gorro en el avatar y footer "Felices fiestas".
//   1 de enero           → Año nuevo: fuegos artificiales y footer "Feliz año".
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
  var params = new URLSearchParams(location.search);
  var forced = parse(params.get("date") || params.get("fecha"));
  var now = forced || new Date();
  var m = now.getMonth(), day = now.getDate();
  var season = m === 11 && day >= 8 && day <= 25 ? "xmas" : m === 0 && day === 1 ? "newyear" : null;
  if (!season) return;

  d.classList.add("season-" + season);
  var yr = document.getElementById("yr");
  if (yr) yr.textContent = now.getFullYear();

  var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return; // sin animaciones: se quedan el gorro y el footer

  var canvas = document.createElement("canvas");
  canvas.className = "season-fx";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  var ctx = canvas.getContext("2d"), W = 0, H = 0, dpr = 1;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize(); addEventListener("resize", resize);
  function light() { return d.dataset.theme === "light"; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  var step = season === "xmas" ? snow() : fireworks();
  var last = performance.now();
  (function loop(t) {
    var dt = Math.min((t - last) / 16.67, 3); last = t;
    if (!document.hidden) step(dt);
    requestAnimationFrame(loop);
  })(last);

  function snow() {
    var flakes = [], n = Math.round(Math.min(90, W * H / 9000));
    for (var i = 0; i < n; i++) flakes.push(newFlake(true));
    function newFlake(anywhere) {
      return { x: rnd(0, W), y: anywhere ? rnd(0, H) : -6, r: rnd(1, 3.4), vy: rnd(.35, 1.1), sway: rnd(0, 6.28), a: rnd(.5, .95) };
    }
    return function (dt) {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = light() ? "#9fbcd9" : "#ffffff";
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.vy * dt; f.sway += .02 * dt; f.x += Math.sin(f.sway) * .35 * dt;
        if (f.y > H + 6) flakes[i] = f = newFlake(false);
        ctx.globalAlpha = f.a; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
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
