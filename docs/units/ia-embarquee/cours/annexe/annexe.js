/*
 * Animations interactives de l'annexe « Le NPU en profondeur ».
 * Chaque <div class="npu-anim" data-anim="..."></div> de la page devient une animation.
 * JavaScript sans dépendance, dessins en SVG (s'adaptent à la largeur et au mode sombre).
 */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var C = { a: "var(--na-a)", b: "var(--na-b)", ok: "var(--na-ok)", warn: "var(--na-warn)", bad: "var(--na-bad)",
    aS: "var(--na-a-soft)", bS: "var(--na-b-soft)", okS: "var(--na-ok-soft)", warnS: "var(--na-warn-soft)",
    fg: "var(--na-fg)", muted: "var(--na-muted)", line: "var(--na-line)", bg: "var(--na-bg)" };

  // ---------- petits outils ----------
  function S(tag, attrs, parent, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) if (attrs[k] !== undefined) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function H(tag, cls, parent, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function svg(root, w, h, label) {
    return S("svg", { viewBox: "0 0 " + w + " " + h, role: "img", "aria-label": label }, root);
  }
  function rect(p, x, y, w, h, fill, stroke, r, extra) {
    var a = { x: x, y: y, width: w, height: h, rx: r === undefined ? 6 : r, fill: fill || "none", stroke: stroke || "none", "stroke-width": 1.5 };
    for (var k in extra || {}) a[k] = extra[k];
    return S("rect", a, p);
  }
  function txt(p, x, y, s, size, extra) {
    var a = { x: x, y: y, "font-size": Math.round((size || 14) * 1.3), "text-anchor": "middle", "dominant-baseline": "central" };
    for (var k in extra || {}) a[k] = extra[k];
    return S("text", a, p, s);
  }
  function move(el, x, y) { el.style.transform = "translate(" + x + "px," + y + "px)"; }
  function fmt(x, d) { return x.toFixed(d === undefined ? 2 : d).replace(".", ","); }

  // Lecteur pas à pas : Recommencer, Précédent, Lecture/Pause, Suivant
  function Player(root, n, render, delay, labelFn) {
    var bar = H("div", "na-bar", root), k = 0, timer = null;
    var bReset = H("button", "", bar, "⏮ Recommencer");
    var bPrev = H("button", "", bar, "◀ Précédent");
    var bPlay = H("button", "na-on", bar, "▶ Lecture");
    var bNext = H("button", "", bar, "Suivant ▶");
    var info = H("span", "na-step", bar);
    function show() {
      render(k);
      info.textContent = labelFn ? labelFn(k) : "Étape " + k + " / " + n;
      bPrev.disabled = k === 0; bNext.disabled = k === n;
    }
    function stop() { if (timer) clearInterval(timer); timer = null; bPlay.textContent = "▶ Lecture"; }
    function play() {
      if (k >= n) k = 0, show();
      bPlay.textContent = "⏸ Pause";
      timer = setInterval(function () { if (k >= n) return stop(); k++; show(); if (k >= n) stop(); }, p.delay);
    }
    bPlay.onclick = function () { timer ? stop() : play(); };
    bNext.onclick = function () { stop(); if (k < n) k++; show(); };
    bPrev.onclick = function () { stop(); if (k > 0) k--; show(); };
    bReset.onclick = function () { stop(); k = 0; show(); };
    var p = { bar: bar, delay: delay, stop: stop, redraw: show, setN: function (m) { n = m; if (k > n) k = n; show(); }, get k() { return k; } };
    show();
    return p;
  }
  function speed(player, bar, values, labels, def) {
    var lab = H("label", "", bar, "Vitesse");
    var sel = H("select", "", lab);
    values.forEach(function (v, i) { var o = H("option", "", sel, labels[i]); o.value = v; if (v === def) o.selected = true; });
    sel.onchange = function () { player.delay = +sel.value; if (player.k !== undefined) { /* relance si en cours */ } };
    bar.insertBefore(lab, bar.querySelector(".na-step"));
  }
  function toggle(bar, options, onChange) { // groupe de boutons exclusifs
    var btns = options.map(function (o, i) {
      var b = H("button", i === 0 ? "na-on" : "", bar, o);
      b.onclick = function () { btns.forEach(function (x) { x.classList.remove("na-on"); }); b.classList.add("na-on"); onChange(i); };
      return b;
    });
    return btns;
  }

  // =====================================================================
  // 1. CPU contre NPU : une MAC par cycle contre une grille de MAC
  // =====================================================================
  function cpuNpu(root) {
    var N = 64, NPU = 16; // 64 calculs ; le NPU en fait 16 par top
    var g = svg(root, 900, 330, "Course entre un CPU qui fait un calcul à la fois et un NPU qui en fait 16");
    var panels = [{ x: 20, name: "CPU : 1 calcul à la fois", per: 1, col: C.warn, soft: C.warnS },
                  { x: 470, name: "NPU : 16 calculs à la fois", per: NPU, col: C.a, soft: C.aS }];
    panels.forEach(function (p) {
      rect(g, p.x, 10, 410, 310, C.bg, C.line, 10);
      txt(g, p.x + 205, 34, p.name, 18, { "font-weight": 700, fill: p.col });
      // unités MAC
      var units = p.per === 1 ? 1 : 16, cols = p.per === 1 ? 1 : 4;
      p.units = [];
      for (var u = 0; u < units; u++) {
        var ux = p.x + 30 + (u % cols) * 30, uy = 70 + Math.floor(u / cols) * 30;
        if (p.per === 1) ux = p.x + 75, uy = 115;
        p.units.push(rect(g, ux, uy, 24, 24, p.soft, p.col, 4, { class: "na-fade" }));
      }
      txt(g, p.x + 80, 215, p.per === 1 ? "1 calculateur" : "16 calculateurs", 12, { fill: C.muted });
      // travail : 8 × 8 calculs
      p.cells = [];
      for (var i = 0; i < N; i++) {
        var cx = p.x + 175 + (i % 8) * 27, cy = 58 + Math.floor(i / 8) * 27;
        p.cells.push(rect(g, cx, cy, 23, 23, C.line, "none", 3, { class: "na-fade" }));
      }
      p.count = txt(g, p.x + 283, 292, "", 15, { "font-weight": 700 });
      p.cyc = txt(g, p.x + 80, 250, "", 15, { "font-weight": 700, fill: p.col });
    });
    var msg = H("div", "na-msg", root);
    var total = Math.ceil(N / NPU) + 0;
    var player = Player(root, N, function (k) {
      panels.forEach(function (p) {
        var done = Math.min(N, k * p.per), fresh = done - Math.min(N, (k - 1) * p.per);
        p.cells.forEach(function (c, i) { c.setAttribute("fill", i < done - fresh ? p.col : i < done ? C.ok : C.line); c.setAttribute("opacity", i < done - fresh ? 0.55 : 1); });
        var active = k > 0 && done < N + p.per && fresh > 0;
        p.units.forEach(function (u) { u.setAttribute("fill", active ? p.col : p.soft); });
        p.count.textContent = done + " / " + N + " calculs faits";
        var cyc = Math.min(k, Math.ceil(N / p.per));
        p.cyc.textContent = cyc + " top" + (cyc > 1 ? "s" : "") + (done >= N ? " ✓ fini" : "");
      });
      if (k === 0) msg.textContent = "Il y a 64 petits calculs à faire (chaque case grise est une multiplication). Le CPU, c'est un supermarché avec une seule caisse ; le NPU, un supermarché avec 16 caisses ouvertes. Appuyez sur Lecture.";
      else if (k < total) msg.textContent = "À chaque top d'horloge, le CPU fait 1 calcul. Le NPU en fait 16 en même temps (les cases vertes viennent d'être faites).";
      else if (k < N) msg.textContent = "Le NPU a déjà fini, en " + total + " tops. Le CPU continue, un calcul à la fois…";
      else msg.textContent = "Résultat : 64 tops pour le CPU, " + total + " pour le NPU. Chaque calcul n'est pas plus rapide : le NPU en fait simplement beaucoup en même temps. Sur la carte, la reconnaissance d'une image passe de 336 ms à 12 ms grâce au NPU.";
    }, 160, function (k) { return "Top " + k; });
  }

  // =====================================================================
  // 2. Systolic array 3 × 3
  // =====================================================================
  function systolic(root) {
    var A = [[1, 2, 3], [4, 5, 6], [7, 8, 9]], B = [[1, 0, 2], [0, 1, 1], [1, 2, 0]], n = 3;
    var Cm = A.map(function (r, i) { return B[0].map(function (_, j) { var s = 0; for (var k = 0; k < n; k++) s += A[i][k] * B[k][j]; return s; }); });
    var GX = 270, GY = 210, P = 100, CS = 80;
    var g = svg(root, 920, 530, "Systolic array 3 par 3 qui multiplie deux matrices, cycle par cycle");
    txt(g, 140, GY - 40, "A →", 15, { "font-weight": 700, fill: C.a });
    txt(g, GX - 30, 22, "B ↓", 15, { "font-weight": 700, fill: C.b });
    var pe = [], acc = [];
    for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) {
      var x = GX + j * P, y = GY + i * P;
      pe.push(rect(g, x, y, CS, CS, C.bg, C.line, 10, { class: "na-fade", "stroke-width": 2 }));
      acc.push(txt(g, x + CS / 2, y + 56, "0", 22, { "font-weight": 700 }));
      if (i === n - 1) txt(g, x + CS / 2, y + CS + 24, "colonne " + (j + 1), 10, { fill: C.muted });
      if (j === n - 1) txt(g, x + CS + 38, y + CS - 12, "ligne " + (i + 1), 10, { fill: C.muted });
      if (j < n - 1) S("path", { d: "M" + (x + CS + 3) + " " + (y + 18) + " h14 m-5 -4 l5 4 l-5 4", stroke: C.a, fill: "none", "stroke-width": 1.5 }, g);
      if (i < n - 1) S("path", { d: "M" + (x + CS - 18) + " " + (y + CS + 3) + " v14 m-4 -5 l4 5 l4 -5", stroke: C.b, fill: "none", "stroke-width": 1.5 }, g);
    }
    // jetons
    function tok(val, col) {
      var t = S("g", { class: "na-tok" }, g);
      rect(t, -15, -12, 30, 24, col, "none", 5);
      txt(t, 0, 0, String(val), 13, { "font-weight": 700, fill: "#fff", style: "fill:#fff" });
      return t;
    }
    var ta = [], tb = [];
    for (i = 0; i < n; i++) for (var k = 0; k < n; k++) { ta.push({ i: i, k: k, el: tok(A[i][k], C.a) }); tb.push({ k: i, j: k, el: tok(B[i][k], C.b) }); }
    // panneau de droite
    var RX = 610;
    rect(g, RX, 20, 295, 120, C.bg, C.line, 10);
    var t1 = txt(g, RX + 18, 50, "", 15, { "text-anchor": "start", "font-weight": 700, fill: C.a });
    var t2 = txt(g, RX + 18, 80, "", 15, { "text-anchor": "start" });
    var t3 = txt(g, RX + 18, 110, "", 15, { "text-anchor": "start", fill: C.muted });
    txt(g, RX + 150, 205, "Résultat C = A × B", 14, { "font-weight": 700, fill: C.ok });
    var cc = [];
    for (i = 0; i < n; i++) for (j = 0; j < n; j++) {
      rect(g, RX + 60 + j * 60, 225 + i * 50, 56, 46, C.okS, "none", 4);
      cc.push(txt(g, RX + 88 + j * 60, 248 + i * 50, "", 17, { "font-weight": 700, fill: C.ok }));
    }
    txt(g, RX + 150, 400, "En violet : case qui calcule", 12, { fill: C.a });
    txt(g, RX + 150, 422, "En vert : case qui a fini", 12, { fill: C.ok });
    txt(g, RX + 150, 452, "Chaque case : total = total + a × b", 12, { fill: C.muted });
    txt(g, RX + 150, 474, "puis passe a à droite et b en bas", 12, { fill: C.muted });
    var msg = H("div", "na-msg", root);

    function pos(c, row, col, kind) { // position d'un jeton a (kind 'a') ou b
      if (kind === "a") return [GX + col * P + 22, GY + row * P + 20];
      return [GX + col * P + 58, GY + row * P + 20];
    }
    var simple = [
      "Avant de commencer : les nombres de A attendent à gauche, ceux de B en haut. Ils sont rangés en escalier exprès, pour que les bons nombres se rencontrent dans la bonne case. Chaque case sait faire une seule chose : multiplier les deux nombres qu'elle reçoit et ajouter le résultat à son total.",
      "Top 1 : seule la case en haut à gauche reçoit un nombre de chaque côté. Elle calcule.",
      "Top 2 : tous les nombres avancent d'une case (ceux de A vers la droite, ceux de B vers le bas), comme des seaux passés de main en main. 3 cases calculent en même temps.",
      "Top 3 : 6 cases calculent en même temps. La case en haut à gauche fait son 3e et dernier calcul.",
      "Top 4 : 7 cases travaillent ensemble. La case en haut à gauche a fini : son résultat (en vert) est prêt.",
      "Top 5 : plus rien n'attend à l'entrée. Les derniers nombres traversent la grille.",
      "Top 6 : il ne reste que 3 cases à finir.",
      "Top 7 : terminé ! 27 calculs en 7 tops au lieu de 27. Et chaque nombre n'a été lu qu'une seule fois en mémoire : ensuite, il a été passé de case en case. C'est ce qui rend le NPU rapide et économe."
    ];
    var msgsOld = [
      "Cycle 0 : les données attendent, déjà décalées en biais (la ligne i de A a i cycles de retard, la colonne j de B aussi). Ainsi a[i][k] et b[k][j] arrivent ensemble dans le PE (i, j).",
      "Cycle 1 : seul le PE (0,0) reçoit à la fois un a et un b. Il calcule 1 × 1 et garde le résultat dans son accumulateur.",
      "Cycle 2 : les valeurs passées par le PE (0,0) arrivent chez ses voisins de droite et du dessous. 3 PE calculent en même temps : le front d'onde avance en diagonale.",
      "Cycle 3 : 6 PE actifs. Le PE (0,0) fait sa 3e et dernière MAC : c[0][0] sera prêt.",
      "Cycle 4 : 7 PE actifs, le maximum ici. Chaque valeur lue en mémoire sert à 3 PE en traversant la grille.",
      "Cycle 5 : plus rien n'attend à l'entrée, le pipeline se vide.",
      "Cycle 6 : il ne reste que les PE du coin en bas à droite.",
      "Cycle 7 : le PE (2,2) fait la dernière MAC. 27 MAC en 7 cycles au lieu de 27, et chaque valeur de A et B n'a été lue qu'une fois (18 lectures au lieu de 54)."
    ];
    Player(root, 3 * n - 2, function (c) {
      ta.forEach(function (t) {
        var col = c - 1 - t.i - t.k, x, y;
        if (col < 0) { x = GX - 28 - (-col - 1) * 38; y = GY + t.i * P + 20; }
        else if (col < n) { var p = pos(c, t.i, col, "a"); x = p[0]; y = p[1]; }
        else { x = GX + (n - 1) * P + CS + 40; y = GY + t.i * P + 20; }
        move(t.el, x, y); t.el.style.opacity = col >= n ? 0 : 1;
      });
      tb.forEach(function (t) {
        var row = c - 1 - t.j - t.k, x, y;
        if (row < 0) { x = GX + t.j * P + 58; y = GY - 22 - (-row - 1) * 30; }
        else if (row < n) { var p = pos(c, row, t.j, "b"); x = p[0]; y = p[1]; }
        else { x = GX + t.j * P + 58; y = GY + (n - 1) * P + CS + 30; }
        move(t.el, x, y); t.el.style.opacity = row >= n ? 0 : 1;
      });
      var actifs = 0, macs = 0;
      for (var cc2 = 1; cc2 <= c; cc2++) for (var i2 = 0; i2 < n; i2++) for (var j2 = 0; j2 < n; j2++) { var kk = cc2 - 1 - i2 - j2; if (kk >= 0 && kk < n) macs++; }
      for (var i3 = 0; i3 < n; i3++) for (var j3 = 0; j3 < n; j3++) {
        var k3 = c - 1 - i3 - j3, idx = i3 * n + j3;
        var active = c > 0 && k3 >= 0 && k3 < n, done = c > 0 && k3 >= n - 1 && !active || (c > 0 && k3 >= n);
        if (active) actifs++;
        var kmax = Math.min(n - 1, c - 1 - i3 - j3), s = 0;
        for (var q = 0; q <= kmax; q++) s += A[i3][q] * B[q][j3];
        acc[idx].textContent = kmax >= 0 ? s : 0;
        var fin = c > 0 && c - 1 - i3 - j3 >= n - 1;
        pe[idx].setAttribute("fill", active ? C.aS : fin ? C.okS : C.bg);
        pe[idx].setAttribute("stroke", active ? C.a : fin ? C.ok : C.line);
        cc[idx].textContent = fin ? Cm[i3][j3] : "";
      }
      t1.textContent = "Cases qui calculent : " + actifs + " / 9";
      t2.textContent = "Calculs faits : " + macs + " / 27";
      t3.textContent = "Un CPU en serait à : " + Math.min(c, 27) + " / 27";
      var ex = "";
      for (var i4 = 0; i4 < n && !ex; i4++) for (var j4 = 0; j4 < n && !ex; j4++) {
        var k4 = c - 1 - i4 - j4;
        if (c > 0 && k4 >= 0 && k4 < n) {
          var av = A[i4][k4], bv = B[k4][j4], before = 0;
          for (var q4 = 0; q4 < k4; q4++) before += A[i4][q4] * B[q4][j4];
          ex = " Exemple, case ligne " + (i4 + 1) + ", colonne " + (j4 + 1) + " : elle reçoit " + av + " de la gauche et " + bv + " d'en haut, calcule " + av + " × " + bv + " = " + av * bv + " et l'ajoute à son total : " + before + " + " + av * bv + " = " + (before + av * bv) + ".";
        }
      }
      msg.textContent = simple[c] + ex;
    }, 2200, function (c) { return "Top " + c + " / 7"; });
  }

  // =====================================================================
  // 3. Quantification
  // =====================================================================
  function quantif(root) {
    // 24 poids « réalistes » (fixés, pour que l'exemple soit reproductible)
    var W = [-0.82, -0.61, -0.47, -0.38, -0.31, -0.24, -0.19, -0.13, -0.09, -0.05, -0.02, 0.01, 0.04, 0.07, 0.11, 0.15, 0.2, 0.26, 0.33, 0.41, 0.52, 0.66, 0.85, 1.14];
    var mn = Math.min.apply(null, W), mx = Math.max.apply(null, W), X0 = 110, X1 = 880;
    function X(v) { return X0 + (v - mn) / (mx - mn) * (X1 - X0); }
    var g = svg(root, 920, 300, "Quantification de poids float32 vers des entiers");
    txt(g, 85, 70, "nombres", 13, { "text-anchor": "end", fill: C.a, "font-weight": 700 });
    txt(g, 85, 215, "arrondis", 13, { "text-anchor": "end", fill: C.ok, "font-weight": 700 });
    S("line", { x1: X0, x2: X1, y1: 70, y2: 70, stroke: C.line, "stroke-width": 2 }, g);
    S("line", { x1: X0, x2: X1, y1: 215, y2: 215, stroke: C.line, "stroke-width": 2 }, g);
    txt(g, X0, 95, "min = " + fmt(mn), 11, { fill: C.muted });
    txt(g, X1, 95, "max = " + fmt(mx), 11, { fill: C.muted });
    txt(g, X(0), 95, "0", 11, { fill: C.muted });
    var ticks = S("g", {}, g), links = S("g", {}, g), dots = S("g", {}, g);
    var sel = 22;
    var items = W.map(function (w, i) {
      var l = S("line", { stroke: C.muted, "stroke-width": 1, opacity: 0.5, class: "na-fade" }, links);
      var top = S("circle", { cx: X(w), cy: 70, r: 7, fill: C.a, class: "na-click" }, dots);
      var bot = S("circle", { r: 7, fill: C.ok, class: "na-tok na-click", cx: 0, cy: 0 }, dots);
      top.onclick = bot.onclick = function () { sel = i; draw(); };
      return { w: w, l: l, top: top, bot: bot };
    });
    var info = txt(g, 460, 265, "", 14, {});
    var info2 = txt(g, 460, 288, "", 13, { fill: C.muted });
    var bar = H("div", "na-bar", root);
    var lab = H("label", "", bar, "Précision : ");
    var range = H("input", "", lab); range.type = "range"; range.min = 2; range.max = 8; range.value = 3;
    var bv = H("strong", "", lab, "3");
    var bq = H("button", "na-on", bar, "▶ Arrondir");
    var stat = H("span", "na-step", bar);
    var msg = H("div", "na-msg", root);
    var done = false;
    function params(bits) {
      var L = Math.pow(2, bits), S_ = (mx - mn) / (L - 1), Z = Math.round(-mn / S_) - L / 2;
      return { L: L, S: S_, Z: Z, qmin: -L / 2, qmax: L / 2 - 1 };
    }
    function q(w, p) { return Math.max(p.qmin, Math.min(p.qmax, Math.round(w / p.S) + p.Z)); }
    function draw() {
      var bits = +range.value, p = params(bits);
      bv.textContent = bits + " bits = " + p.L + " graduations";
      while (ticks.firstChild) ticks.removeChild(ticks.firstChild);
      for (var v = p.qmin; v <= p.qmax; v++) {
        var xv = X((v - p.Z) * p.S);
        S("line", { x1: xv, x2: xv, y1: 205, y2: 225, stroke: C.ok, "stroke-width": 1, opacity: bits > 5 ? 0.25 : 0.7 }, ticks);
        if (bits <= 3) txt(ticks, xv, 240, String(v), 11, { fill: C.ok });
      }
      var err = 0;
      items.forEach(function (it, i) {
        var qi = q(it.w, p), xr = (qi - p.Z) * p.S;
        err += Math.abs(xr - it.w);
        var bx = done ? X(xr) : X(it.w), by = done ? 215 : 70;
        move(it.bot, bx, by);
        it.bot.style.opacity = done ? 1 : 0;
        it.l.setAttribute("x1", X(it.w)); it.l.setAttribute("y1", 70); it.l.setAttribute("x2", X(xr)); it.l.setAttribute("y2", 215);
        it.l.setAttribute("opacity", done ? 0.5 : 0);
        var s = i === sel;
        it.top.setAttribute("r", s ? 10 : 7); it.bot.setAttribute("r", s ? 10 : 7);
        it.top.setAttribute("stroke", s ? C.warn : "none"); it.top.setAttribute("stroke-width", 3);
        if (s) {
          info.textContent = done ? "Le nombre " + fmt(it.w) + " va sur la graduation n° " + qi + ", qui vaut " + fmt(xr, 3) + " : erreur de " + fmt(Math.abs(xr - it.w), 3) : "Nombre choisi : " + fmt(it.w) + " (cliquez un autre point)";
        }
      });
      info2.textContent = "Écart entre deux graduations : " + fmt(p.S, 4) + "   ·   graduations numérotées de " + p.qmin + " à " + p.qmax;
      stat.textContent = "Mémoire : " + 24 * 4 + " octets avant, " + (24 * bits / 8) + " octets après" + (done ? " · erreur moyenne " + fmt(err / 24, 3) : "");
      msg.textContent = !done ? "Les points bleus sont des nombres à virgule du réseau (ses « poids »). Chacun prend 4 octets en mémoire. Le NPU, lui, ne sait calculer qu'avec des nombres entiers. Appuyez sur « Arrondir » : chaque nombre va se poser sur la graduation la plus proche, comme on arrondit un prix à l'euro près."
        : bits >= 8 ? "8 bits = 256 graduations : la règle est si fine que les nombres bougent à peine. C'est l'int8 utilisé par le NPU : 4 fois moins de mémoire, et presque aucune perte de précision."
        : "Avec seulement " + p.L + " graduations, l'arrondi est grossier : plusieurs nombres tombent sur la même graduation et l'erreur est grande. Poussez le curseur « Précision » vers 8 bits et regardez l'erreur fondre.";
    }
    range.oninput = draw;
    bq.onclick = function () { done = !done; bq.textContent = done ? "↺ Revenir aux nombres d'origine" : "▶ Arrondir"; draw(); };
    draw();
  }

  // =====================================================================
  // 4. Conversion pour le NPU + task mapping
  // =====================================================================
  function conversion(root) {
    var L = ["Conv", "DW Conv", "Conv", "Add", "DW Conv", "Conv", "Mean", "Dense", "Softmax"];
    var cpuOnly = { 8: true };
    var forced = {};
    var g = svg(root, 920, 360, "De modèle entraîné au NeutronGraph exécuté par le NPU");
    var BW = 82, GAP = 14, X0 = 25, Y = 120;
    var envs = S("g", {}, g);
    var boxes = L.map(function (name, i) {
      var x = X0 + i * (BW + GAP);
      var r = rect(g, x, Y, BW, 60, C.aS, C.a, 8, { class: "na-fade na-click" });
      var t = txt(g, x + BW / 2, Y + 22, name, 13, { "font-weight": 700, class: "na-click" });
      var t2 = txt(g, x + BW / 2, Y + 43, "float32", 11, { fill: C.muted, class: "na-click" });
      [r, t, t2].forEach(function (e) { e.onclick = function () { if (stage >= 2 && !cpuOnly[i]) { forced[i] = !forced[i]; draw(); } }; });
      return { r: r, t2: t2, x: x };
    });
    var title = txt(g, 460, 30, "", 19, { "font-weight": 700 });
    // taille du fichier
    txt(g, 25, 268, "Taille du modèle", 13, { "text-anchor": "start", fill: C.muted });
    var sizeBar = rect(g, 160, 256, 700, 24, C.a, "none", 4, { class: "na-fade" });
    var sizeTxt = txt(g, 170, 268, "", 13, { "text-anchor": "start", "font-weight": 700, fill: "#fff", style: "fill:#fff" });
    var foot = txt(g, 460, 320, "", 14, { fill: C.muted });
    var foot2 = txt(g, 460, 342, "", 14, { "font-weight": 700 });
    var stage = 0;
    var msg = H("div", "na-msg", root);
    var titles = ["1. Le réseau entraîné sur le PC", "2. On arrondit tous les nombres (int8)", "3. Le convertisseur fait un paquet pour le NPU", "4. Sur la carte : qui fait quoi"];
    var msgs = [
      "Sur le PC, on a entraîné un réseau de neurones : une suite de couches (les boîtes), qui transforment l'image étape par étape jusqu'à la réponse. Ses nombres sont « à virgule » (float32) : 4 octets chacun.",
      "On arrondit tous les nombres du réseau en entiers sur 1 octet (int8), comme dans l'animation précédente. Le NPU ne sait calculer qu'avec des entiers, et le fichier devient 4 fois plus petit (615 Ko pour le modèle de fleurs du TP).",
      "Le convertisseur de NXP met toutes les couches que le NPU sait faire dans un seul « paquet », appelé NeutronGraph (cadre pointillé). Ce que le NPU ne sait pas faire reste pour le CPU : ici le Softmax, à la fin. À vous : cliquez une couche pour la confier au CPU, et regardez le paquet se couper.",
      "Sur la carte, le CPU confie le paquet au NPU, le NPU fait toutes ses couches d'un coup, puis rend la main au CPU pour la fin. Si le paquet est coupé en morceaux, le CPU et le NPU doivent se repasser le travail plusieurs fois : c'est plus lent. Cliquez une couche pour essayer."
    ];
    function groups() { // suites de couches NPU consécutives
      var gs = [], cur = null;
      L.forEach(function (_, i) {
        var npu = !cpuOnly[i] && !forced[i];
        if (npu) { if (!cur) gs.push(cur = [i, i]); else cur[1] = i; } else cur = null;
      });
      return gs;
    }
    function draw() {
      title.textContent = titles[stage];
      while (envs.firstChild) envs.removeChild(envs.firstChild);
      var gs = groups();
      boxes.forEach(function (b, i) {
        var onCpu = cpuOnly[i] || forced[i];
        if (stage === 0) { b.r.setAttribute("fill", C.aS); b.r.setAttribute("stroke", C.a); b.t2.textContent = "float32"; }
        else if (stage === 1) { b.r.setAttribute("fill", C.okS); b.r.setAttribute("stroke", C.ok); b.t2.textContent = "int8"; }
        else { b.r.setAttribute("fill", onCpu ? C.warnS : C.okS); b.r.setAttribute("stroke", onCpu ? C.warn : C.ok); b.t2.textContent = onCpu ? "→ CPU" : "→ NPU"; }
      });
      if (stage >= 2) {
        gs.forEach(function (gr, n) {
          var x = boxes[gr[0]].x - 6, w = boxes[gr[1]].x + BW + 6 - x;
          rect(envs, x, Y - 34, w, 110, "none", C.a, 12, { "stroke-dasharray": "6 4", "stroke-width": 2 });
          txt(envs, x + w / 2, Y - 18, (w < 200 ? "NG" : "NeutronGraph") + (gs.length > 1 ? " " + (n + 1) : "") + (w > 300 ? " → NPU" : ""), 13, { "font-weight": 700, fill: C.a });
        });
        L.forEach(function (_, i) { if (cpuOnly[i] || forced[i]) txt(envs, boxes[i].x + BW / 2, Y - 18, "CPU", 13, { "font-weight": 700, fill: C.warn }); });
      }
      if (stage === 3) {
        // flèches d'exécution
        var seq = [], last = null;
        L.forEach(function (_, i) { var u = cpuOnly[i] || forced[i] ? "CPU" : "NPU"; if (u !== last) seq.push(u); last = u; });
        var cuts = seq.length - 1;
        foot.textContent = "Qui travaille, dans l'ordre : " + seq.join(" → ");
        foot2.textContent = gs.length + " paquet" + (gs.length > 1 ? "s" : "") + " pour le NPU · " + cuts + " passage" + (cuts > 1 ? "s" : "") + " de relais entre NPU et CPU" + (cuts > 1 ? " : plus lent" : " : idéal");
      } else if (stage === 2) {
        foot.textContent = "Cliquez une couche pour la confier au CPU.";
        foot2.textContent = gs.length + " paquet" + (gs.length > 1 ? "s : le travail du NPU est coupé en morceaux" : " pour le NPU : idéal");
      } else { foot.textContent = ""; foot2.textContent = ""; }
      var sizes = [[700, "float32 : environ 4 fois plus gros"], [175, "int8 : 615 Ko (TP)"], [125, "prêt pour le NPU : 439 Ko (TP)"], [125, "439 Ko, rangé dans la mémoire Flash de la carte"]];
      sizeBar.setAttribute("width", sizes[stage][0]);
      sizeBar.setAttribute("fill", stage === 0 ? C.a : C.ok);
      sizeTxt.textContent = sizes[stage][1];
      sizeTxt.setAttribute("x", stage === 0 ? 170 : 160 + sizes[stage][0] + 10);
      sizeTxt.style.fill = stage === 0 ? "#fff" : "";
      sizeTxt.setAttribute("style", stage === 0 ? "fill:#fff" : "");
      msg.textContent = msgs[stage];
    }
    var p = Player(root, 3, function (k) { stage = k; draw(); }, 2500, function (k) { return "Étape " + (k + 1) + " / 4"; });
    var reset = H("button", "", p.bar, "Tout redonner au NPU");
    reset.onclick = function () { forced = {}; draw(); };
  }

  // =====================================================================
  // 5. Modèle du toit
  // =====================================================================
  function roofline(root) {
    // La mémoire livre 1 donnée par top ; chaque donnée sert R fois ; le NPU a 8 calculateurs.
    var NC = 8, R = 1;
    var g = svg(root, 920, 300, "La mémoire livre les données, le NPU attend ou travaille selon la réutilisation");
    rect(g, 20, 70, 170, 150, C.bS, C.b, 12);
    txt(g, 105, 95, "Mémoire", 17, { "font-weight": 700, fill: C.b });
    txt(g, 105, 140, "livre 1 donnée", 13, {});
    txt(g, 105, 162, "par top", 13, {});
    S("line", { x1: 195, x2: 560, y1: 145, y2: 145, stroke: C.line, "stroke-width": 6, "stroke-linecap": "round" }, g);
    var toks = [0, 1, 2].map(function () {
      var t = S("g", { class: "na-tok" }, g);
      rect(t, -16, -14, 32, 28, C.b, "none", 6);
      txt(t, 0, 0, "d", 13, { "font-weight": 700, style: "fill:#fff" });
      return t;
    });
    rect(g, 570, 40, 330, 210, C.aS, C.a, 12);
    txt(g, 735, 64, "NPU : 8 calculateurs", 17, { "font-weight": 700, fill: C.a });
    var units = [];
    for (var u = 0; u < NC; u++) {
      var x = 600 + (u % 4) * 75, y = 90 + Math.floor(u / 4) * 75;
      var r = rect(g, x, y, 60, 58, C.bg, C.a, 10, { class: "na-fade" });
      var t = txt(g, x + 30, y + 29, "", 11, { "font-weight": 700 });
      units.push({ r: r, t: t });
    }
    var big = txt(g, 460, 275, "", 17, { "font-weight": 700 });
    var bar = H("div", "na-bar", root);
    var lab = H("label", "", bar, "Chaque donnée sert à ");
    var sel = H("select", "", lab);
    [1, 2, 4, 8, 16].forEach(function (v) { var o = H("option", "", sel, v + " calcul" + (v > 1 ? "s" : "")); o.value = v; });
    var b1 = H("button", "", bar, "Exemple : couche dense (1)");
    var b2 = H("button", "", bar, "Exemple : convolution (16)");
    b1.onclick = function () { sel.value = 1; draw(); };
    b2.onclick = function () { sel.value = 16; draw(); };
    var msg = H("div", "na-msg", root);
    var tick = 0;
    function draw() {
      R = +sel.value;
      var busy = Math.min(NC, R);
      units.forEach(function (u, i) {
        var on = i < busy;
        u.r.setAttribute("fill", on ? (tick % 2 ? C.a : "#6366f1") : C.bg);
        u.t.textContent = on ? "calcule" : "attend";
        u.t.setAttribute("style", on ? "fill:#fff" : "");
      });
      big.textContent = "Calculateurs occupés : " + busy + " sur 8 (" + Math.round(busy / NC * 100) + " %)";
      big.setAttribute("fill", busy < NC ? C.warn : C.ok);
      msg.textContent = busy < NC
        ? "La mémoire n'apporte qu'une donnée à chaque top. Si chaque donnée ne sert qu'à " + R + " calcul" + (R > 1 ? "s" : "") + ", " + (busy === 1 ? "un seul calculateur a" : "seuls " + busy + " calculateurs ont") + " du travail : les autres attendent. Le NPU est freiné par la mémoire, pas par sa puissance. C'est le cas d'une couche dense : chaque poids ne sert qu'une fois par image."
        : "Chaque donnée sert à assez de calculs pour occuper les 8 calculateurs : le NPU tourne à fond. C'est le cas d'une convolution : le même petit filtre sert sur toute l'image. Retenez : un NPU est rapide seulement si chaque donnée apportée par la mémoire est réutilisée souvent.";
    }
    sel.onchange = draw;
    setInterval(function () {
      tick++;
      toks.forEach(function (t, i) { var ph = (tick + i) % 3; move(t, 215 + ph * 160, 145); t.style.opacity = ph === 2 ? 0.3 : 1; });
      draw();
    }, 700);
    draw();
  }

  // =====================================================================
  // 6. Tiling + double buffering
  // =====================================================================
  function tiling(root) {
    var NT = 8, LD = 2, CP = 3; // 8 tuiles, chargement 2, calcul 3 (unités de temps)
    var nbuf = 2;
    function schedule(B) {
      var s = [];
      for (var k = 0; k < NT; k++) {
        var ls = Math.max(k ? s[k - 1].le : 0, k >= B ? s[k - B].ce : 0), le = ls + LD;
        var cs = Math.max(le, k ? s[k - 1].ce : 0), ce = cs + CP;
        s.push({ ls: ls, le: le, cs: cs, ce: ce, buf: k % B });
      }
      return s;
    }
    var g = svg(root, 920, 400, "Découpage en tuiles et double buffering avec le DMA");
    // grand tenseur : 4 × 2 tuiles
    txt(g, 110, 22, "Les données à traiter", 13, { "font-weight": 700 });
    var tiles = [];
    for (var k = 0; k < NT; k++) {
      var x = 20 + (k % 4) * 46, y = 40 + Math.floor(k / 4) * 46;
      tiles.push({ r: rect(g, x, y, 42, 42, C.line, "none", 4, { class: "na-fade" }), x: x, y: y });
      txt(g, x + 21, y + 21, String(k + 1), 13, { "font-weight": 700 });
    }
    txt(g, 110, 150, "coupées en 8 morceaux", 12, { fill: C.muted });
    // SRAM locale
    rect(g, 270, 30, 260, 120, C.bg, C.b, 10);
    txt(g, 400, 46, "Petite mémoire du NPU", 13, { "font-weight": 700, fill: C.b });
    var bufs = [0, 1].map(function (b) {
      var x = 290 + b * 120;
      var frame = rect(g, x, 62, 100, 72, C.bg, C.line, 6, { class: "na-fade" });
      var fill = rect(g, x, 62, 0, 72, C.bS, "none", 6, { class: "na-fade" });
      var lbl = txt(g, x + 50, 80, b ? "plateau 2" : "plateau 1", 12, { fill: C.muted });
      var t = txt(g, x + 50, 108, "", 15, { "font-weight": 700 });
      return { frame: frame, fill: fill, lbl: lbl, t: t, x: x };
    });
    // NPU
    var npu = rect(g, 590, 45, 150, 90, C.aS, C.a, 10, { class: "na-fade" });
    txt(g, 665, 70, "NPU", 16, { "font-weight": 700, fill: C.a });
    var npuT = txt(g, 665, 105, "", 14, {});
    S("path", { d: "M215 90 h48 m-7 -6 l7 6 l-7 6", stroke: C.b, fill: "none", "stroke-width": 2 }, g);
    txt(g, 239, 72, "DMA", 12, { "font-weight": 700, fill: C.b });
    S("path", { d: "M532 90 h52 m-7 -6 l7 6 l-7 6", stroke: C.a, fill: "none", "stroke-width": 2 }, g);
    // chronogramme
    var TX = 150, TY = 210, U = 18;
    txt(g, TX - 10, TY + 14, "DMA (livre)", 13, { "text-anchor": "end", "font-weight": 700, fill: C.b });
    txt(g, TX - 10, TY + 54, "NPU (calcule)", 13, { "text-anchor": "end", "font-weight": 700, fill: C.a });
    var tl = S("g", {}, g);
    var cursor = S("line", { y1: TY - 8, y2: TY + 76, stroke: C.warn, "stroke-width": 2 }, g);
    var axis = S("g", {}, g);
    var tot = txt(g, 460, 330, "", 15, { "font-weight": 700 });
    var cmp = txt(g, 460, 356, "", 13, { fill: C.muted });
    var sA = schedule(1), sB = schedule(2);
    cmp.textContent = "Avec 1 plateau : " + sA[NT - 1].ce + " tops · avec 2 plateaux : " + sB[NT - 1].ce + " tops";
    var msg = H("div", "na-msg", root);
    var sched = sB;
    function drawTimeline() {
      while (tl.firstChild) tl.removeChild(tl.firstChild);
      while (axis.firstChild) axis.removeChild(axis.firstChild);
      var end = sched[NT - 1].ce;
      for (var t = 0; t <= 40; t += 5) txt(axis, TX + t * U, TY + 90, String(t), 10, { fill: C.muted });
      S("line", { x1: TX, x2: TX + 40 * U, y1: TY + 78, y2: TY + 78, stroke: C.line }, axis);
      sched.forEach(function (s, k) {
        s.lr = rect(tl, TX + s.ls * U, TY, (s.le - s.ls) * U - 2, 28, s.buf ? "#22d3ee" : C.b, "none", 3, { opacity: 0.15, class: "na-fade" });
        txt(tl, TX + (s.ls + s.le) / 2 * U, TY + 14, String(k + 1), 11, { "font-weight": 700 });
        s.cr = rect(tl, TX + s.cs * U, TY + 40, (s.ce - s.cs) * U - 2, 28, s.buf ? "#818cf8" : C.a, "none", 3, { opacity: 0.15, class: "na-fade" });
        txt(tl, TX + (s.cs + s.ce) / 2 * U, TY + 54, String(k + 1), 11, { "font-weight": 700 });
      });
      return end;
    }
    var end = drawTimeline();
    var player;
    function render(t) {
      cursor.setAttribute("x1", TX + t * U); cursor.setAttribute("x2", TX + t * U);
      var comp = null;
      bufs.forEach(function (b) { b.t.textContent = ""; b.fill.setAttribute("width", 0); b.frame.setAttribute("stroke", C.line); });
      bufs[1].frame.setAttribute("opacity", nbuf === 2 ? 1 : 0.25); bufs[1].lbl.setAttribute("opacity", nbuf === 2 ? 1 : 0.25);
      sched.forEach(function (s, k) {
        var st = t >= s.ce ? "done" : t >= s.cs ? "comp" : t >= s.ls ? (t >= s.le ? "ready" : "load") : "wait";
        tiles[k].r.setAttribute("fill", st === "done" ? C.ok : st === "comp" ? C.a : st === "load" || st === "ready" ? C.b : C.line);
        s.lr.setAttribute("opacity", t > s.ls ? 1 : 0.15);
        s.cr.setAttribute("opacity", t > s.cs ? 1 : 0.15);
        var b = bufs[s.buf];
        if (st === "load") { b.fill.setAttribute("width", 100 * (t - s.ls) / LD); b.t.textContent = "n° " + (k + 1) + " arrive"; b.frame.setAttribute("stroke", C.b); }
        if (st === "ready") { b.fill.setAttribute("width", 100); b.t.textContent = "n° " + (k + 1); }
        if (st === "comp") { b.fill.setAttribute("width", 100); b.t.textContent = "n° " + (k + 1); b.frame.setAttribute("stroke", C.a); comp = k; }
      });
      npu.setAttribute("fill", comp !== null ? C.a : C.aS);
      npuT.textContent = comp !== null ? "calcule le n° " + (comp + 1) : (t >= end ? "terminé" : "attend…");
      npuT.setAttribute("style", comp !== null ? "fill:#fff" : "");
      tot.textContent = "Temps : " + t + " / " + end + " tops";
      var loadingWhileComp = sched.some(function (s) { return t >= s.ls && t < s.le; }) && comp !== null;
      msg.textContent = t === 0 ? (nbuf === 1
          ? "Le NPU a une toute petite mémoire : les données arrivent donc morceau par morceau. Le DMA est le livreur, le NPU le cuisinier. Avec un seul plateau, le livreur apporte un morceau, le cuisinier le traite, puis le livreur repart chercher le suivant : le cuisinier attend à chaque fois."
          : "Le NPU a une toute petite mémoire : les données arrivent morceau par morceau. Le DMA est le livreur, le NPU le cuisinier. Avec deux plateaux, le livreur remplit le plateau 2 pendant que le cuisinier travaille sur le plateau 1, puis on échange (c'est le « ping-pong »).")
        : t >= end ? (nbuf === 1 ? "Fini en " + end + " tops : le cuisinier (NPU) a passé " + (end - NT * CP) + " tops à attendre le livreur. Essayez « 2 plateaux »." : "Fini en " + end + " tops au lieu de " + sA[NT - 1].ce + " : les livraisons se font pendant que le NPU calcule, il n'attend presque jamais. Le prix : il faut de la place pour deux plateaux. Tout ce planning est préparé à l'avance sur le PC par le convertisseur.")
        : loadingWhileComp ? "Le livreur (DMA) apporte le morceau suivant pendant que le NPU calcule : les deux travaillent en même temps."
        : comp === null ? "Le NPU attend : le morceau suivant n'est pas encore arrivé."
        : "Le NPU calcule ; le livreur attend qu'un plateau se libère.";
    }
    var bar0 = H("div", "na-bar", root);
    toggle(bar0, ["2 plateaux (ping-pong)", "1 seul plateau"], function (i) {
      nbuf = i === 0 ? 2 : 1; sched = nbuf === 2 ? sB : sA; end = drawTimeline(); player.setN(end);
    });
    player = Player(root, end, render, 450, function (t) { return "Top " + t; });
    root.insertBefore(bar0, player.bar);
  }

  // =====================================================================
  // 7. Fusion d'opérateurs
  // =====================================================================
  function fusion(root) {
    var g = svg(root, 920, 300, "Fusion de Conv, biais et ReLU : moins d'allers-retours en mémoire");
    rect(g, 40, 70, 260, 150, C.aS, C.a, 12);
    txt(g, 170, 92, "NPU", 16, { "font-weight": 700, fill: C.a });
    var ops = ["Conv", "+ Biais", "ReLU"].map(function (o, i) {
      var r = rect(g, 60 + i * 80, 120, 70, 50, C.bg, C.a, 8, { class: "na-fade" });
      txt(g, 95 + i * 80, 145, o, 13, { "font-weight": 700 });
      return r;
    });
    var fusedBox = rect(g, 55, 113, 230, 64, "none", C.ok, 10, { "stroke-width": 3, "stroke-dasharray": "6 4", class: "na-fade" });
    rect(g, 620, 70, 260, 150, C.bg, C.b, 12);
    txt(g, 750, 92, "SRAM", 16, { "font-weight": 700, fill: C.b });
    var memT = txt(g, 750, 150, "", 14, {});
    var pkt = S("g", { class: "na-tok" }, g);
    rect(pkt, -62, -16, 124, 32, C.warn, "none", 6);
    var pktT = txt(pkt, 0, 0, "64 Ko", 13, { "font-weight": 700, style: "fill:#fff" });
    S("line", { x1: 305, x2: 615, y1: 145, y2: 145, stroke: C.line, "stroke-width": 2, "stroke-dasharray": "4 6" }, g);
    var counter = txt(g, 460, 40, "", 18, { "font-weight": 700 });
    var sub = txt(g, 460, 260, "", 14, { fill: C.muted });
    var fused = false;
    var STEPS = {
      no: [[null, "Un NPU calcule vite, mais aller chercher ou ranger des données en mémoire (SRAM) prend du temps. Ici, 3 petites opérations s'enchaînent sur un bloc de 64 Ko. Sans fusion, c'est comme cuisiner en rangeant le plat au frigo après chaque étape."],
           ["w", 0, "Conv calcule, puis range son résultat en mémoire : 64 Ko écrits."],
           ["r", 1, "+ Biais doit aller le rechercher : 64 Ko relus…"],
           ["w", 1, "…ajoute une valeur à chaque nombre, et range à nouveau : 64 Ko écrits."],
           ["r", 2, "ReLU va encore le rechercher : 64 Ko relus…"],
           ["w", 2, "…remplace les nombres négatifs par 0 et range le résultat final. Total : 320 Ko déplacés, alors que les calculs étaient très simples."]],
      yes: [[null, "Même travail, mais les trois opérations sont « fusionnées » : on les fait à la suite, sans ranger entre deux, comme un cuisinier qui garde le plat sur son plan de travail."],
            ["c", 0, "Conv, + Biais et ReLU s'enchaînent dans le NPU, sans passer par la mémoire."],
            ["w", 2, "Seul le résultat final est rangé : 64 Ko au lieu de 320 Ko. Mêmes calculs, 5 fois moins d'allers-retours en mémoire, donc plus rapide."]]
    };
    var msg = H("div", "na-msg", root);
    var player;
    function render(k) {
      var st = fused ? STEPS.yes : STEPS.no, moved = 0;
      for (var i = 1; i <= k; i++) if (st[i][0] === "w" || st[i][0] === "r") moved += 64;
      var cur = st[k];
      ops.forEach(function (o, i) { o.setAttribute("fill", cur[0] && (cur[1] === i || (fused && cur[0] === "c")) ? C.aS : C.bg); });
      fusedBox.setAttribute("opacity", fused ? 1 : 0);
      if (!cur[0]) { pkt.style.opacity = 0; move(pkt, 460, 145); }
      else if (cur[0] === "c") { pkt.style.opacity = 0; }
      else { pkt.style.opacity = 1; move(pkt, cur[0] === "w" ? 750 : 170, cur[0] === "w" ? 190 : 200); }
      pktT.textContent = cur[0] === "w" ? "écrit 64 Ko" : "lit 64 Ko";
      counter.textContent = "Trafic mémoire : " + moved + " Ko";
      counter.setAttribute("fill", moved > 64 ? C.warn : C.ok);
      memT.textContent = k ? (cur[0] === "w" ? "← 64 Ko écrits" : cur[0] === "r" ? "64 Ko relus →" : "") : "";
      sub.textContent = fused ? "Avec fusion : 1 seul rangement en mémoire" : "Sans fusion : 3 rangements + 2 relectures";
      msg.textContent = cur[cur.length - 1];
    }
    var bar0 = H("div", "na-bar", root);
    toggle(bar0, ["Sans fusion", "Avec fusion"], function (i) { fused = i === 1; player.setN((fused ? STEPS.yes : STEPS.no).length - 1); player.stop(); });
    player = Player(root, STEPS.no.length - 1, render, 1600);
    root.insertBefore(bar0, player.bar);
  }

  var REG = { "cpu-npu": cpuNpu, systolic: systolic, quantif: quantif, conversion: conversion, roofline: roofline, tiling: tiling, fusion: fusion };
  function init() {
    document.querySelectorAll(".npu-anim[data-anim]").forEach(function (el) {
      var f = REG[el.getAttribute("data-anim")];
      if (f && !el.dataset.ready) { el.dataset.ready = "1"; try { f(el); } catch (e) { console.error("annexe", e); } }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
