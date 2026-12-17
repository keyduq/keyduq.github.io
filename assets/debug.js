// Diagnóstico de Umami: solo se carga con ?debug=1. Muestra en pantalla si el
// script cargó, si algo lo desactiva y si el envío a gateway.umami.is llega.
(function () {
  var box = document.createElement("pre");
  box.style.cssText = "position:fixed;left:8px;right:8px;bottom:8px;z-index:99;margin:0;padding:12px;border-radius:14px;" +
    "background:rgba(0,0,0,.88);color:#b6f7c1;font:12px/1.45 ui-monospace,Menlo,monospace;white-space:pre-wrap;max-height:60vh;overflow:auto";
  document.body.appendChild(box);
  var lines = [];
  function log(ok, msg) { lines.push((ok === null ? "·  " : ok ? "✅ " : "❌ ") + msg); box.textContent = lines.join("\n"); }

  log(null, "UA: " + navigator.userAgent);
  log(null, "hostname: " + location.hostname);
  var tag = document.querySelector('script[src*="umami"]');
  log(!!tag, "etiqueta <script> de Umami en la página");
  var disabled = null;
  try { disabled = localStorage.getItem("umami.disabled"); } catch (e) {}
  log(!disabled, "localStorage umami.disabled = " + disabled);
  var dnt = navigator.doNotTrack || window.doNotTrack || navigator.msDoNotTrack;
  log(null, "Do Not Track = " + dnt + " (la página no lo respeta, solo informativo)");

  setTimeout(function () {
    log(typeof window.umami === "object", "script de cloud.umami.is cargado (window.umami = " + typeof window.umami + ")");
    var t0 = Date.now();
    fetch("https://gateway.umami.is/api/send", {
      method: "POST", headers: { "Content-Type": "application/json" }, credentials: "omit",
      body: JSON.stringify({ type: "event", payload: {
        website: tag && tag.dataset.websiteId, hostname: location.hostname, url: location.href,
        title: document.title, language: navigator.language, screen: screen.width + "x" + screen.height,
        referrer: "", name: "debug" } })
    }).then(function (r) {
      log(r.ok, "envío a gateway.umami.is → HTTP " + r.status + " en " + (Date.now() - t0) + " ms");
      return r.text();
    }).then(function (t) {
      log(null, "respuesta: " + t.slice(0, 60) + (t.length > 60 ? "…" : ""));
      log(null, "Si todo está ✅, en Umami → Events debe aparecer un evento \"debug\".");
    }).catch(function (e) {
      log(false, "envío a gateway.umami.is BLOQUEADO: " + e + " (" + (Date.now() - t0) + " ms)");
    });
  }, 2500);
})();
