/*
 * Ciel étoilé de la page d'accueil (template overrides/home.html).
 * Volontairement sobre : les étoiles sont dessinées une seule fois, sans
 * scintillement ni mouvement ; le ciel n'est redessiné que si la fenêtre
 * change de taille.
 */
(function () {
  "use strict";

  var canvas = document.getElementById("cosmos-ciel");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");

  var TEINTES = ["255,255,255", "255,255,255", "255,255,255", "255,214,170", "251,146,60", "190,205,255"];

  // Générateur pseudo-aléatoire à graine fixe : le même ciel à chaque visite
  var graine;
  function hasard() {
    graine = (graine * 16807) % 2147483647;
    return (graine - 1) / 2147483646;
  }

  function dessiner() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var L = window.innerWidth, H = window.innerHeight;
    canvas.width = L * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, L, H);
    graine = 20251130;
    var n = Math.round(L * H / 3200);
    for (var i = 0; i < n; i++) {
      var x = hasard() * L, y = hasard() * H, plan = hasard();
      var r = .3 + plan * plan * 1.3, a = .3 + hasard() * .55;
      var c = TEINTES[(hasard() * TEINTES.length) | 0];
      ctx.fillStyle = "rgba(" + c + "," + a.toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      if (r > 1.3) {                                   // léger halo des plus brillantes
        ctx.fillStyle = "rgba(" + c + "," + (a * .1).toFixed(3) + ")";
        ctx.beginPath(); ctx.arc(x, y, r * 3, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  dessiner();
  var attente;
  window.addEventListener("resize", function () {
    clearTimeout(attente);
    attente = setTimeout(dessiner, 150);
  });
})();
