/*
 * Ciel étoilé de la page d'accueil (template overrides/home.html).
 * - étoiles qui scintillent, sur trois plans qui défilent à des vitesses
 *   différentes quand on fait défiler la page (effet de profondeur) ;
 * - une étoile filante de temps en temps ;
 * - la ligne de « console » qui tape les thèmes l'un après l'autre.
 * Respecte « réduire les animations » : ciel fixe, texte fixe.
 */
(function () {
  "use strict";

  var canvas = document.getElementById("cosmos-ciel");
  if (!canvas) return;

  var ctx = canvas.getContext("2d");
  var calme = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var L = 0, H = 0, etoiles = [], filantes = [], prochaineFilante = 0;

  var TEINTES = ["255,255,255", "255,255,255", "255,255,255", "255,214,170", "251,146,60", "190,205,255"];

  function creer() {
    L = window.innerWidth; H = window.innerHeight;
    canvas.width = L * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.round(L * H / 2600);
    etoiles = [];
    for (var i = 0; i < n; i++) {
      var plan = Math.random();                       // 0 = loin, 1 = proche
      etoiles.push({
        x: Math.random() * L,
        y: Math.random() * H,
        r: .3 + plan * plan * 1.5,
        a: .35 + Math.random() * .65,
        v: .4 + Math.random() * 2.2,                  // vitesse de scintillement
        p: Math.random() * Math.PI * 2,
        prof: .03 + plan * .22,                       // défilement relatif
        c: TEINTES[(Math.random() * TEINTES.length) | 0]
      });
    }
  }

  function lancerFilante(t) {
    var x = Math.random() * L * .8 + L * .2, y = Math.random() * H * .4;
    filantes.push({ x: x, y: y, vx: -(6 + Math.random() * 5), vy: 2.5 + Math.random() * 2.5, vie: 1 });
    prochaineFilante = t + 3500 + Math.random() * 6000;
  }

  function dessiner(t) {
    ctx.clearRect(0, 0, L, H);
    var defil = window.scrollY || 0;
    for (var i = 0; i < etoiles.length; i++) {
      var e = etoiles[i];
      var y = ((e.y - defil * e.prof) % H + H) % H;
      var alpha = calme ? e.a : e.a * (.55 + .45 * Math.sin(t / 1000 * e.v + e.p));
      ctx.beginPath();
      ctx.fillStyle = "rgba(" + e.c + "," + alpha.toFixed(3) + ")";
      ctx.arc(e.x, y, e.r, 0, Math.PI * 2);
      ctx.fill();
      if (e.r > 1.4) {                                // halo des plus brillantes
        ctx.fillStyle = "rgba(" + e.c + "," + (alpha * .12).toFixed(3) + ")";
        ctx.beginPath(); ctx.arc(e.x, y, e.r * 3.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (calme) return;

    if (t > prochaineFilante) lancerFilante(t);
    for (var j = filantes.length - 1; j >= 0; j--) {
      var f = filantes[j];
      var g = ctx.createLinearGradient(f.x, f.y, f.x - f.vx * 14, f.y - f.vy * 14);
      g.addColorStop(0, "rgba(255,230,200," + f.vie + ")");
      g.addColorStop(1, "rgba(249,115,22,0)");
      ctx.strokeStyle = g; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x - f.vx * 14, f.y - f.vy * 14); ctx.stroke();
      f.x += f.vx; f.y += f.vy; f.vie -= .012;
      if (f.vie <= 0) filantes.splice(j, 1);
    }
  }

  function boucle(t) { dessiner(t); requestAnimationFrame(boucle); }

  creer();
  if (calme) {
    dessiner(0);
    window.addEventListener("scroll", function () { dessiner(0); }, { passive: true });
  } else {
    prochaineFilante = 1500;
    requestAnimationFrame(boucle);
  }
  var attente;
  window.addEventListener("resize", function () {
    clearTimeout(attente);
    attente = setTimeout(function () { creer(); if (calme) dessiner(0); }, 150);
  });

  /* ----- Console qui tape les thèmes ----- */
  var cible = document.getElementById("cosmos-cible");
  if (!cible || calme) return;
  var mots = ["--theme temps-reel", "--cible npu", "--orbite gpu", "--sonde network-on-chip",
              "--theme ordonnancement", "--lang c", "--shell linux", "--algo dichotomie", "--sim npsim", "--modele cnn"];
  var m = 0, k = mots[0].length, efface = true;
  function taper() {
    if (efface) {
      k--;
      if (k <= 0) { efface = false; m = (m + 1) % mots.length; }
    } else {
      k++;
      if (k >= mots[m].length) { efface = true; cible.textContent = mots[m]; return setTimeout(taper, 2200); }
    }
    cible.textContent = mots[m].slice(0, Math.max(k, 0));
    setTimeout(taper, efface ? 35 : 75);
  }
  setTimeout(taper, 2500);
})();
