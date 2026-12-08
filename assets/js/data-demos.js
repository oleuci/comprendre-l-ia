/* Module 02 : deux démos :
   1) surapprentissage : régression polynomiale : score à un examen selon les heures de révision (fictif)
   2) apprentissage non supervisé : k-moyennes pas à pas
   100 % local, aucune dépendance. */
(function () {
  "use strict";

  var INK = "#17233b", TEAL = "#0f7c78", CORAL = "#d9663f", GOLD = "#b8891c", SOFT = "#4a5670";
  var $ = function (id) { return document.getElementById(id); };
  var L = window.IACourse ? IACourse.L : function (f) { return f; };
  function dec(s) { return L(s.replace(".", ","), s); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function gauss(r) {
    var u = Math.max(r(), 1e-9), v = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /* Canevas net sur écran haute densité, coordonnées logiques W×H */
  function hidpi(canvas, W, H, draw) {
    var ctx = canvas.getContext("2d");
    function resize() {
      var dpr = window.devicePixelRatio || 1, w = canvas.clientWidth;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(w * H / W * dpr);
      ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
      draw();
    }
    if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas); else window.addEventListener("resize", resize);
    return { ctx: ctx, resize: resize };
  }
  var NS = "http://www.w3.org/2000/svg";
  function sv(parent, tag, attrs, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    parent.appendChild(e); return e;
  }

  /* =====================================================================
     1. SURAPPRENTISSAGE
     ===================================================================== */
  (function fitDemo() {
    var canvas = $("fitplot"); if (!canvas) return;
    var W = 560, H = 420, PAD = { l: 46, r: 14, t: 14, b: 40 };
    var XMIN = 0, XMAX = 10, YMIN = -15, YMAX = 100, MAXDEG = 14;
    var F = { deg: 1, n: 14, seed: 11, train: [], test: [], showTest: false, showTrue: false, coefs: null, all: [] };

    function truth(d) { return 6 + 72 / (1 + Math.exp(-1.25 * (d - 4.6))); }
    function sample() {
      var r = rng(F.seed);
      F.train = []; F.test = [];
      for (var i = 0; i < F.n; i++) { var d = 0.3 + r() * 9.4; F.train.push({ x: d, y: truth(d) + 7 * gauss(r) }); }
      var rt = rng(F.seed * 7919 + 1);
      for (var j = 0; j < 60; j++) { var e = 0.3 + rt() * 9.4; F.test.push({ x: e, y: truth(e) + 7 * gauss(rt) }); }
    }
    /* Base de Legendre sur t ∈ [-1, 1] : bien mieux conditionnée que 1, x, x², ... */
    function basis(x, deg) {
      var t = (x - 5) / 5, p = [1, t];
      for (var k = 1; k < deg; k++) p.push(((2 * k + 1) * t * p[k] - k * p[k - 1]) / (k + 1));
      return p.slice(0, deg + 1);
    }
    function fit(pts, deg) {
      var m = deg + 1, A = [], b = [], i, j, k;
      for (i = 0; i < m; i++) { A.push(new Array(m).fill(0)); b.push(0); }
      pts.forEach(function (p) {
        var f = basis(p.x, deg);
        for (i = 0; i < m; i++) { b[i] += f[i] * p.y; for (j = 0; j < m; j++) A[i][j] += f[i] * f[j]; }
      });
      for (i = 0; i < m; i++) A[i][i] += 1e-7;
      for (k = 0; k < m; k++) { // Gauss avec pivot partiel
        var piv = k;
        for (i = k + 1; i < m; i++) if (Math.abs(A[i][k]) > Math.abs(A[piv][k])) piv = i;
        var tA = A[k]; A[k] = A[piv]; A[piv] = tA; var tb = b[k]; b[k] = b[piv]; b[piv] = tb;
        for (i = k + 1; i < m; i++) {
          var f2 = A[i][k] / A[k][k];
          for (j = k; j < m; j++) A[i][j] -= f2 * A[k][j];
          b[i] -= f2 * b[k];
        }
      }
      var c = new Array(m).fill(0);
      for (i = m - 1; i >= 0; i--) {
        var s = b[i];
        for (j = i + 1; j < m; j++) s -= A[i][j] * c[j];
        c[i] = s / A[i][i];
      }
      return c;
    }
    function predict(c, x) {
      var f = basis(x, c.length - 1), s = 0;
      for (var i = 0; i < c.length; i++) s += c[i] * f[i];
      return s;
    }
    function rmse(c, pts) {
      var s = 0;
      pts.forEach(function (p) { var e = predict(c, p.x) - p.y; s += e * e; });
      return Math.sqrt(s / pts.length);
    }
    function recompute() {
      F.all = [];
      for (var d = 1; d <= MAXDEG; d++) {
        var c = fit(F.train, d);
        F.all.push({ d: d, c: c, tr: rmse(c, F.train), te: rmse(c, F.test) });
      }
      F.coefs = F.all[F.deg - 1].c;
    }

    var px = function (x) { return PAD.l + (x - XMIN) / (XMAX - XMIN) * (W - PAD.l - PAD.r); };
    var py = function (y) { return H - PAD.b - (y - YMIN) / (YMAX - YMIN) * (H - PAD.t - PAD.b); };
    var view = hidpi(canvas, W, H, draw), ctx = view.ctx;

    function draw() {
      if (!F.coefs) return;
      ctx.clearRect(0, 0, W, H); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);
      // axes et graduations
      ctx.strokeStyle = "rgba(23,35,59,.10)"; ctx.lineWidth = 1;
      ctx.fillStyle = SOFT; ctx.font = "12px system-ui, sans-serif";
      for (var gx = 0; gx <= 10; gx += 2) {
        ctx.beginPath(); ctx.moveTo(px(gx), PAD.t); ctx.lineTo(px(gx), H - PAD.b); ctx.stroke();
        ctx.textAlign = "center"; ctx.fillText(gx, px(gx), H - PAD.b + 16);
      }
      for (var gy = 0; gy <= 100; gy += 20) {
        ctx.beginPath(); ctx.moveTo(PAD.l, py(gy)); ctx.lineTo(W - PAD.r, py(gy)); ctx.stroke();
        ctx.textAlign = "right"; ctx.fillText(gy, PAD.l - 6, py(gy) + 4);
      }
      ctx.font = "600 12px system-ui, sans-serif"; ctx.fillStyle = INK;
      ctx.textAlign = "center"; ctx.fillText(L("Heures de révision →", "Hours of revision →"), (PAD.l + W - PAD.r) / 2, H - 6);
      ctx.save(); ctx.translate(13, (PAD.t + H - PAD.b) / 2); ctx.rotate(-Math.PI / 2);
      ctx.fillText(L("Score obtenu (%) →", "Score achieved (%) →"), 0, 0); ctx.restore();

      ctx.save();
      ctx.beginPath(); ctx.rect(PAD.l, PAD.t, W - PAD.l - PAD.r, H - PAD.t - PAD.b); ctx.clip();
      if (F.showTrue) curve(truth, GOLD, 2.5, [7, 5]);
      curve(function (x) { return predict(F.coefs, x); }, TEAL, 3.5, []);
      if (F.showTest) F.test.forEach(function (p) {
        ctx.strokeStyle = CORAL; ctx.lineWidth = 2; ctx.fillStyle = "#fff";
        ctx.beginPath(); ctx.arc(px(p.x), py(p.y), 4.5, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
      });
      F.train.forEach(function (p) {
        ctx.fillStyle = INK; ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(px(p.x), py(p.y), 5.5, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
      });
      ctx.restore();
    }
    function curve(fn, color, width, dash) {
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash); ctx.beginPath();
      for (var i = 0; i <= 400; i++) {
        var x = XMIN + (XMAX - XMIN) * i / 400, y = clamp(fn(x), YMIN - 200, YMAX + 200);
        if (i) ctx.lineTo(px(x), py(y)); else ctx.moveTo(px(x), py(y));
      }
      ctx.stroke(); ctx.setLineDash([]);
    }

    /* Graphique des erreurs (SVG) */
    var chart = $("errchart"), CAP = 30, cx0 = 50, cw = 760, ch0 = 18, ch1 = 190;
    function bar(v) { return ch1 - Math.min(v, CAP) / CAP * (ch1 - ch0); }
    function drawChart() {
      while (chart.firstChild) chart.removeChild(chart.firstChild);
      var gw = cw / MAXDEG;
      for (var g = 0; g <= CAP; g += 10) {
        sv(chart, "line", { x1: cx0, x2: cx0 + cw, y1: bar(g), y2: bar(g), stroke: "rgba(23,35,59,.10)" });
        sv(chart, "text", { x: cx0 - 8, y: bar(g) + 4, "text-anchor": "end", "font-size": 12, fill: SOFT, "font-family": "system-ui, sans-serif" }, g);
      }
      var best = F.all.reduce(function (a, b) { return b.te < a.te ? b : a; });
      F.all.forEach(function (r, i) {
        var x = cx0 + i * gw, g = sv(chart, "g", { style: "cursor:pointer" });
        sv(g, "rect", { x: x + 2, y: ch0 - 8, width: gw - 4, height: ch1 - ch0 + 34, rx: 6,
          fill: r.d === F.deg ? "rgba(15,124,120,.12)" : "transparent" });
        [[r.tr, INK, 0], [r.te, CORAL, 1]].forEach(function (b) {
          var y = bar(b[0]);
          sv(g, "rect", { x: x + gw / 2 - 15 + b[2] * 15, y: y, width: 13, height: ch1 - y, rx: 2, fill: b[1] });
          if (b[0] > CAP) sv(g, "text", { x: x + gw / 2 - 8.5 + b[2] * 15, y: ch0 - 1, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: b[1] }, "↑");
        });
        sv(g, "text", { x: x + gw / 2, y: ch1 + 18, "text-anchor": "middle", "font-size": 13, "font-weight": r.d === F.deg ? 700 : 500,
          fill: r.d === best.d ? TEAL : INK, "font-family": "system-ui, sans-serif" }, r.d);
        g.addEventListener("click", function () { setDeg(r.d); });
      });
      sv(chart, "text", { x: cx0 + cw / 2, y: 226, "text-anchor": "middle", "font-size": 12, fill: SOFT, "font-family": "system-ui, sans-serif" },
        L("Complexité du modèle (le chiffre en vert : la meilleure sur le test)", "Model complexity (the number in green: the best on the test)"));
    }

    function fmtErr(v) { return v > 99 ? "> 99" : dec(v.toFixed(1)); }
    function update() {
      var r = F.all[F.deg - 1];
      var names = L({ 1: "droite", 2: "parabole" }, { 1: "straight line", 2: "parabola" });
      $("degv").textContent = F.deg + (names[F.deg] ? " (" + names[F.deg] + ")" : "");
      $("ntrainv").textContent = F.n;
      $("etrain").textContent = fmtErr(r.tr);
      $("etest").textContent = fmtErr(r.te);
      var best = F.all.reduce(function (a, b) { return b.te < a.te ? b : a; });
      var h;
      if (F.deg < best.d && r.te > best.te * 1.25) h = L("Sous-apprentissage : le modèle est trop simple pour suivre la courbe. Il se trompe beaucoup, à l'entraînement comme au test : il ne peut pas suivre la courbure de la tendance.",
        "Underfitting: the model is too simple to follow the curve. It is badly wrong, on training as on the test: it cannot follow the bend in the trend.");
      else if (F.deg > best.d && r.te > best.te * 1.25) h = L("Surapprentissage : l'erreur d'entraînement baisse mais l'erreur de test augmente. Le modèle apprend le bruit des données. Affichez le test pour le voir.",
        "Overfitting: the training error goes down but the test error goes up. The model is learning the noise in the data. Show the test to see it.");
      else h = L("Bon compromis : le modèle suit la tendance sans coller au bruit. L'erreur restante vient surtout de la variabilité d'une personne à l'autre (environ 7 points).",
        "Good trade-off: the model follows the trend without clinging to the noise. The remaining error comes mostly from variation from one person to another (about 7 points).");
      $("fithint").textContent = h;
      draw(); drawChart();
    }
    function setDeg(d) { F.deg = d; $("deg").value = d; F.coefs = F.all[d - 1].c; update(); }

    $("deg").addEventListener("input", function () { setDeg(parseInt(this.value, 10)); });
    $("ntrain").addEventListener("input", function () { F.n = parseInt(this.value, 10); sample(); recompute(); update(); });
    $("resample").addEventListener("click", function () { F.seed = Math.floor(Math.random() * 1e9); sample(); recompute(); update(); });
    function toggle(btn, key) {
      btn.addEventListener("click", function () {
        F[key] = !F[key]; btn.setAttribute("aria-pressed", String(F[key]));
        btn.classList.toggle("ghost", !F[key]); draw();
      });
    }
    toggle($("showtest"), "showTest"); toggle($("showtrue"), "showTrue");

    sample(); recompute(); update(); view.resize();
  })();

  /* =====================================================================
     2. K-MOYENNES
     ===================================================================== */
  (function kmeansDemo() {
    var canvas = $("kmplot"); if (!canvas) return;
    var W = 560, H = 560, PAD = { l: 46, r: 14, t: 14, b: 40 };
    var COLORS = [TEAL, CORAL, GOLD, "#5b7fa6", "#7a5ba6", "#5f8f3a"];
    var PROFILES = [
      { age: 30, cons: 3.0, sa: 7, sc: 1.6 },
      { age: 55, cons: 8.0, sa: 8, sc: 2.0 },
      { age: 80, cons: 14, sa: 6, sc: 2.4 }
    ];
    var K = { k: 3, pts: [], cents: [], phase: "assign", iter: 0, done: false, truth: false, timer: null };

    (function makeData() {
      var r = rng(42);
      PROFILES.forEach(function (p, i) {
        for (var n = 0; n < 45; n++) {
          var a = clamp(p.age + p.sa * gauss(r), 18, 95), c = clamp(p.cons + p.sc * gauss(r), 0, 20);
          K.pts.push({ x: (a - 18) / 77, y: c / 20, t: i, c: -1 });
        }
      });
    })();

    var px = function (x) { return PAD.l + x * (W - PAD.l - PAD.r); };
    var py = function (y) { return H - PAD.b - y * (H - PAD.t - PAD.b); };
    var view = hidpi(canvas, W, H, draw), ctx = view.ctx;

    function d2(a, b) { return (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y); }
    function inertia() {
      if (K.pts[0].c < 0) return null;
      return K.pts.reduce(function (s, p) { return s + d2(p, K.cents[p.c]); }, 0);
    }
    function reset() {
      stop();
      var idx = [];
      while (idx.length < K.k) { var i = Math.floor(Math.random() * K.pts.length); if (idx.indexOf(i) < 0) idx.push(i); }
      K.cents = idx.map(function (i) { return { x: K.pts[i].x, y: K.pts[i].y }; });
      K.pts.forEach(function (p) { p.c = -1; });
      K.phase = "assign"; K.iter = 0; K.done = false;
      hint(L("Les " + K.k + " centres (losanges) ont été placés au hasard sur des clients. Cliquez sur « Étape suivante ».",
        "The " + K.k + " centres (diamonds) have been placed at random on customers. Click “Next step”."));
      render();
    }
    function step() {
      if (K.done) return;
      if (K.phase === "assign") {
        var changed = false;
        K.pts.forEach(function (p) {
          var best = 0, bd = Infinity;
          K.cents.forEach(function (c, j) { var d = d2(p, c); if (d < bd) { bd = d; best = j; } });
          if (p.c !== best) { changed = true; p.c = best; }
        });
        K.phase = "update";
        if (!changed && K.iter > 0) {
          K.done = true; stop();
          var lvA = document.documentElement.getAttribute("data-level") === "a";
          hint(L("Stabilisé en " + K.iter + (lvA ? " itérations" : " tours") + " : plus aucun client ne change de groupe. L'algorithme a trouvé " + K.k + " groupes, mais il ne sait pas ce qu'ils représentent." + (K.k !== 3 ? " Il en a fait " + K.k + " parce que vous les lui avez demandés : révélez les vrais profils pour comparer." : ""),
            "Stable after " + K.iter + (lvA ? " iterations" : " rounds") + ": no customer changes group any more. The algorithm has found " + K.k + " groups, but it does not know what they represent." + (K.k !== 3 ? " It made " + K.k + " because you asked for them: reveal the real profiles to compare." : "")));
        } else hint(L("Étape 1 : chaque client rejoint le centre le plus proche (il prend sa couleur).", "Step 1: each customer joins the nearest centre (and takes its colour)."));
      } else {
        K.cents = K.cents.map(function (c, j) {
          var mine = K.pts.filter(function (p) { return p.c === j; });
          if (!mine.length) return c;
          return { x: mine.reduce(function (s, p) { return s + p.x; }, 0) / mine.length,
                   y: mine.reduce(function (s, p) { return s + p.y; }, 0) / mine.length };
        });
        K.iter++; K.phase = "assign";
        hint(L("Étape 2 : chaque centre se déplace au milieu de ses clients.", "Step 2: each centre moves to the middle of its customers."));
      }
      render();
    }
    function stop() { if (K.timer) { clearInterval(K.timer); K.timer = null; } $("kmrun").textContent = L("▶ Jusqu'au bout", "▶ Run to the end"); }
    function hint(s) { $("kmhint").textContent = s; }

    function shape(x, y, t, r) {
      ctx.beginPath();
      if (!K.truth || t === 0) ctx.arc(x, y, r, 0, 2 * Math.PI);
      else if (t === 1) ctx.rect(x - r, y - r, 2 * r, 2 * r);
      else { ctx.moveTo(x, y - r * 1.25); ctx.lineTo(x + r * 1.15, y + r * .85); ctx.lineTo(x - r * 1.15, y + r * .85); ctx.closePath(); }
    }
    function draw() {
      ctx.clearRect(0, 0, W, H); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(23,35,59,.10)"; ctx.lineWidth = 1; ctx.fillStyle = SOFT; ctx.font = "12px system-ui, sans-serif";
      [20, 40, 60, 80].forEach(function (a) {
        var x = px((a - 18) / 77);
        ctx.beginPath(); ctx.moveTo(x, PAD.t); ctx.lineTo(x, H - PAD.b); ctx.stroke();
        ctx.textAlign = "center"; ctx.fillText(a + L(" ans", ""), x, H - PAD.b + 16);
      });
      [0, 5, 10, 15, 20].forEach(function (c) {
        var y = py(c / 20);
        ctx.beginPath(); ctx.moveTo(PAD.l, y); ctx.lineTo(W - PAD.r, y); ctx.stroke();
        ctx.textAlign = "right"; ctx.fillText(c, PAD.l - 6, y + 4);
      });
      ctx.font = "600 12px system-ui, sans-serif"; ctx.fillStyle = INK; ctx.textAlign = "center";
      ctx.fillText(L("Âge →", "Age →"), (PAD.l + W - PAD.r) / 2, H - 6);
      ctx.save(); ctx.translate(13, (PAD.t + H - PAD.b) / 2); ctx.rotate(-Math.PI / 2);
      ctx.fillText(L("Visites en agence par an →", "Branch visits per year →"), 0, 0); ctx.restore();

      K.pts.forEach(function (p) {
        ctx.fillStyle = p.c < 0 ? "#a9b0bd" : COLORS[p.c];
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5;
        shape(px(p.x), py(p.y), p.t, 5.5); ctx.fill(); ctx.stroke();
      });
      K.cents.forEach(function (c, j) {
        var x = px(c.x), y = py(c.y), r = 13;
        ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath();
        ctx.fillStyle = COLORS[j]; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.fill(); ctx.stroke();
      });
    }
    function render() {
      $("kv").textContent = K.k; $("kmiter").textContent = K.iter;
      var I = inertia(); $("kminertia").textContent = I == null ? "-" : dec((I * 100).toFixed(1));
      $("kmstep").disabled = K.done;
      draw();
    }

    $("k").addEventListener("input", function () { K.k = parseInt(this.value, 10); reset(); });
    $("kmstep").addEventListener("click", function () { stop(); step(); });
    $("kmreset").addEventListener("click", reset);
    $("kmrun").addEventListener("click", function () {
      if (K.timer) { stop(); return; }
      if (K.done) reset();
      this.textContent = "⏸ Pause";
      K.timer = setInterval(step, 450);
    });
    $("kmtruth").addEventListener("click", function () {
      K.truth = !K.truth; this.setAttribute("aria-pressed", String(K.truth)); this.classList.toggle("ghost", !K.truth);
      if (K.truth) hint(L("Les formes (rond, carré, triangle) montrent les 3 profils réels qui ont servi à fabriquer ces données. L'algorithme ne les a jamais vus. Les groupes trouvés correspondent-ils ?",
        "The shapes (circle, square, triangle) show the 3 real profiles used to generate this data. The algorithm never saw them. Do the groups it found match?"));
      draw();
    });

    reset(); view.resize();
  })();
})();
