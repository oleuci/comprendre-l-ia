/* Module 03 : du score à la décision.
   1. Démo du seuil : sensibilité, spécificité, valeur prédictive, courbe ROC
   2. Démo de calibration (niveau Approfondi)
   Données entièrement fictives, générées de façon reproductible. */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gauss(r) {
    var u = Math.max(r(), 1e-9), v = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  function hidpi(canvas, W, H, draw) {
    var ctx = canvas.getContext("2d");
    function resize() {
      var dpr = window.devicePixelRatio || 1, w = canvas.clientWidth;
      if (!w) return;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(w * H / W * dpr);
      ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
      draw();
    }
    if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas); else window.addEventListener("resize", resize);
    return { ctx: ctx };
  }
  var LG = window.IACourse ? IACourse.L : function (f) { return f; };
  function pct(x) { return Math.round(x * 100) + LG(" %", "%"); }
  function dec(x, n) { var s = x.toFixed(n); return LG(s.replace(".", ","), s); }
  var LEVEL_A = document.documentElement.getAttribute("data-level") === "a";

  /* =====================================================================
     1. SEUIL
     ===================================================================== */
  (function thresholdDemo() {
    var canvas = $("thrplot");
    if (!canvas) return;
    var W = 560, H = 260, X0 = 30, X1 = 545, Y0 = 18, Y1 = 225;
    var N = 2000, POP = 1000;
    function pool(seed, mu, sd) {
      var r = rng(seed), a = [];
      for (var i = 0; i < N; i++) a.push(Math.max(0, Math.min(100, mu + sd * gauss(r))));
      return a;
    }
    var TESTS = {
      good: { M: pool(31, 65, 11), NM: pool(47, 38, 12) },
      mid: { M: pool(59, 56, 13), NM: pool(73, 44, 13) }
    };
    var S = { q: "good", t: 50, prev: 0.10 };

    // Courbe ROC et AUC, calculées sur les réservoirs complets (indépendantes de la prévalence)
    function roc(test) {
      var pts = [];
      for (var t = 101; t >= -1; t--) {
        var tp = 0, fp = 0;
        test.M.forEach(function (s) { if (s >= t) tp++; });
        test.NM.forEach(function (s) { if (s >= t) fp++; });
        pts.push([fp / N, tp / N]);
      }
      var auc = 0;
      for (var i = 1; i < pts.length; i++) auc += (pts[i][0] - pts[i - 1][0]) * (pts[i][1] + pts[i - 1][1]) / 2;
      return { pts: pts, auc: auc };
    }
    TESTS.good.roc = roc(TESTS.good); TESTS.mid.roc = roc(TESTS.mid);

    // Sensibilité et spécificité mesurées sur tous les patients simulés ; le tableau
    // en déduit les effectifs attendus pour 1 000 patients à la prévalence choisie.
    function compute() {
      var test = TESTS[S.q], nM = Math.round(POP * S.prev), nNM = POP - nM, a = 0, b = 0;
      test.M.forEach(function (s) { if (s >= S.t) a++; });
      test.NM.forEach(function (s) { if (s < S.t) b++; });
      var sens = a / N, spec = b / N, tp = Math.round(sens * nM), tn = Math.round(spec * nNM);
      return { tp: tp, fn: nM - tp, tn: tn, fp: nNM - tn, nM: nM, nNM: nNM, sens: sens, spec: spec };
    }
    function xp(s) { return X0 + (X1 - X0) * s / 100; }

    var view = hidpi(canvas, W, H, draw);
    function hist(arr) {
      var b = []; for (var k = 0; k < 50; k++) b.push(0);
      arr.forEach(function (s) { b[Math.min(49, Math.floor(s / 2))]++; });
      var mx = Math.max.apply(null, b);
      return b.map(function (v) { return v / mx; });
    }
    function draw() {
      var ctx = view.ctx, test = TESTS[S.q];
      ctx.clearRect(0, 0, W, H);
      [[hist(test.NM), "15,124,120"], [hist(test.M), "217,102,63"]].forEach(function (h) {
        ctx.fillStyle = "rgba(" + h[1] + ",.45)";
        ctx.strokeStyle = "rgba(" + h[1] + ",.9)";
        ctx.beginPath(); ctx.moveTo(xp(0), Y1);
        h[0].forEach(function (v, k) {
          var y = Y1 - v * (Y1 - Y0 - 10);
          ctx.lineTo(xp(k * 2), y); ctx.lineTo(xp(k * 2 + 2), y);
        });
        ctx.lineTo(xp(100), Y1); ctx.closePath(); ctx.fill(); ctx.stroke();
      });
      // zone d'alerte
      var tx = xp(S.t);
      ctx.fillStyle = "rgba(23,35,59,.06)"; ctx.fillRect(tx, Y0, X1 - tx, Y1 - Y0);
      ctx.strokeStyle = "#17233b"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(tx, Y0 - 4); ctx.lineTo(tx, Y1); ctx.stroke(); ctx.lineWidth = 1;
      ctx.font = "700 12px system-ui, sans-serif"; ctx.fillStyle = "#17233b"; ctx.textAlign = "left";
      ctx.fillText(LG("alerte →", "alert →"), Math.min(tx + 6, X1 - 60), Y0 + 10);
      ctx.textAlign = "right"; ctx.fillText(LG("← pas d'alerte", "← no alert"), Math.max(tx - 6, X0 + 90), Y0 + 10);
      // axe
      ctx.strokeStyle = "#c9c2b3";
      ctx.beginPath(); ctx.moveTo(X0, Y1); ctx.lineTo(X1, Y1); ctx.stroke();
      ctx.fillStyle = "#5b6472"; ctx.font = "11px system-ui, sans-serif"; ctx.textAlign = "center";
      for (var s = 0; s <= 100; s += 20) ctx.fillText(s, xp(s), Y1 + 15);
      ctx.textAlign = "right"; ctx.fillText(LG("score du test →", "test score →"), X1, Y1 + 30);
    }

    var rocView = $("thrroc") ? hidpi($("thrroc"), 300, 300, drawRoc) : null;
    function drawRoc() {
      if (!rocView) return;
      var ctx = rocView.ctx, P = 34, L = 300 - P - 10, test = TESTS[S.q];
      function px(fpr, tpr) { return [P + fpr * L, 10 + (1 - tpr) * L]; }
      ctx.clearRect(0, 0, 300, 300);
      ctx.strokeStyle = "#e3ded3"; ctx.strokeRect(P, 10, L, L);
      ctx.setLineDash([4, 4]); ctx.strokeStyle = "#c9c2b3";
      ctx.beginPath(); ctx.moveTo(P, 10 + L); ctx.lineTo(P + L, 10); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = "#0f7c78"; ctx.lineWidth = 2.5; ctx.beginPath();
      test.roc.pts.forEach(function (p, i) { var q = px(p[0], p[1]); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
      ctx.stroke(); ctx.lineWidth = 1;
      var tp = 0, fp = 0;
      test.M.forEach(function (s) { if (s >= S.t) tp++; });
      test.NM.forEach(function (s) { if (s >= S.t) fp++; });
      var c = px(fp / N, tp / N);
      ctx.fillStyle = "#d9663f"; ctx.beginPath(); ctx.arc(c[0], c[1], 6, 0, 2 * Math.PI); ctx.fill();
      ctx.fillStyle = "#5b6472"; ctx.font = "11px system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.fillText(LG("fausses alertes (1 − spécificité) →", "false alerts (1 − specificity) →"), P + L / 2, 296);
      ctx.save(); ctx.translate(12, 10 + L / 2); ctx.rotate(-Math.PI / 2);
      ctx.fillText(LG("sensibilité →", "sensitivity →"), 0, 0); ctx.restore();
      ctx.fillStyle = "#8a8f99"; ctx.textAlign = "left"; ctx.fillText(LG("hasard", "chance"), P + L * 0.62, 10 + L * 0.45);
    }

    function render() {
      S.t = +$("thr").value;
      S.prev = LEVEL_A ? +$("thrprev").value / 100 : 0.10;
      var c = compute(), sens = c.sens, spec = c.spec, vpp = (c.tp + c.fp) ? c.tp / (c.tp + c.fp) : 0;
      $("thrv").textContent = S.t;
      $("thrprevv").textContent = pct(S.prev);
      $("thrtp").textContent = c.tp; $("thrfn").textContent = c.fn;
      $("thrfp").textContent = c.fp; $("thrtn").textContent = c.tn;
      $("thrsens").textContent = pct(sens); $("thrspec").textContent = pct(spec);
      $("thrvpp").textContent = pct(vpp);
      $("thrauc").textContent = dec(TESTS[S.q].roc.auc, 2);
      var h = LG("Sur 1 000 patients, dont " + c.nM + " malades : ", "Out of 1,000 patients, " + c.nM + " of them ill: ");
      if (sens >= 0.95) h += LG("presque tous les malades sont détectés, mais " + c.fp + " non-malades reçoivent une fausse alerte. Adapté à un premier tri, si une confirmation suit.",
        "almost all the ill patients are detected, but " + c.fp + " healthy people get a false alert. Suited to a first triage, if confirmation follows.");
      else if (spec >= 0.97) h += LG("très peu de fausses alertes, mais " + c.fn + " malades passent à travers. Adapté pour confirmer, dangereux pour dépister.",
        "very few false alerts, but " + c.fn + " ill patients slip through. Suited to confirmation, dangerous for screening.");
      else h += LG(c.fn + (c.fn > 1 ? " malades manqués et " : " malade manqué et ") + c.fp + (c.fp > 1 ? " fausses alertes" : " fausse alerte") + " : un compromis, à discuter selon l'usage.",
        c.fn + (c.fn === 1 ? " ill patient missed and " : " ill patients missed and ") + c.fp + (c.fp === 1 ? " false alert" : " false alerts") + ": a trade-off, to be discussed depending on the use.");
      if (LEVEL_A && S.prev <= 0.05 && c.tp + c.fp > 0) h += LG(" Avec une maladie aussi rare, seulement " + pct(vpp) + " des alertes concernent réellement un malade.",
        " With such a rare disease, only " + pct(vpp) + " of the alerts actually concern an ill patient.");
      $("thrhint").textContent = h;
      draw(); drawRoc();
    }
    $("thr").addEventListener("input", render);
    $("thrprev").addEventListener("input", render);
    document.querySelectorAll("#thrq button").forEach(function (b) {
      b.addEventListener("click", function () {
        S.q = b.getAttribute("data-q");
        document.querySelectorAll("#thrq button").forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
        render();
      });
    });
    render();
  })();

  /* =====================================================================
     2. CALIBRATION (niveau Approfondi)
     ===================================================================== */
  (function calibrationDemo() {
    var canvas = $("calplot");
    if (!canvas) return;
    var W = 420, H = 420, P = 54, L = W - P - 14;
    function sig(z) { return 1 / (1 + Math.exp(-z)); }
    function logit(p) { return Math.log(p / (1 - p)); }
    var r = rng(97), pts = [];
    for (var i = 0; i < 2000; i++) {
      var p = sig(1.4 * gauss(r) - 0.9);
      pts.push({ p: p, y: r() < p ? 1 : 0 });
    }
    // Trois modèles : même ordre des patients, donc même AUC
    var MODELS = {
      ok: function (p) { return p; },
      over: function (p) { return sig(2.2 * logit(p)); },
      under: function (p) { return sig(0.45 * logit(p)); }
    };
    // AUC par la statistique de Mann-Whitney (rangs du vrai risque, commun aux trois modèles)
    var auc = (function () {
      var s = pts.slice().sort(function (a, b) { return a.p - b.p; }), rank = 0, sumR = 0, nP = 0;
      s.forEach(function (d) { rank++; if (d.y) { sumR += rank; nP++; } });
      var nN = s.length - nP;
      return (sumR - nP * (nP + 1) / 2) / (nP * nN);
    })();
    var model = "ok";
    var view = hidpi(canvas, W, H, draw);
    function bins() {
      var f = MODELS[model], B = [];
      for (var k = 0; k < 10; k++) B.push({ q: 0, y: 0, n: 0 });
      pts.forEach(function (d) {
        var q = f(d.p), k = Math.min(9, Math.floor(q * 10));
        B[k].q += q; B[k].y += d.y; B[k].n++;
      });
      return B.filter(function (b) { return b.n >= 15; }).map(function (b) { return { q: b.q / b.n, y: b.y / b.n, n: b.n }; });
    }
    function px(x, y) { return [P + x * L, 10 + (1 - y) * L]; }
    function draw() {
      var ctx = view.ctx, B = bins();
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = "#e3ded3"; ctx.strokeRect(P, 10, L, L);
      ctx.fillStyle = "#5b6472"; ctx.font = "11px system-ui, sans-serif"; ctx.textAlign = "center";
      for (var g = 0; g <= 10; g += 2) {
        var a = px(g / 10, 0); ctx.fillText(g * 10 + " %", a[0], 10 + L + 15);
        var b = px(0, g / 10); ctx.textAlign = "right"; ctx.fillText(g * 10 + LG(" %", "%"), P - 4, b[1] + 4); ctx.textAlign = "center";
      }
      ctx.fillText(LG("risque annoncé par le modèle →", "risk stated by the model →"), P + L / 2, H - 2);
      ctx.save(); ctx.translate(10, 10 + L / 2); ctx.rotate(-Math.PI / 2);
      ctx.fillText(LG("proportion de malades observée →", "observed proportion of ill patients →"), 0, 0); ctx.restore();
      ctx.setLineDash([4, 4]); ctx.strokeStyle = "#17233b";
      var d0 = px(0, 0), d1 = px(1, 1);
      ctx.beginPath(); ctx.moveTo(d0[0], d0[1]); ctx.lineTo(d1[0], d1[1]); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = "#17233b"; ctx.textAlign = "left";
      ctx.fillText(LG("calibration parfaite", "perfect calibration"), px(0.52, 0.47)[0], px(0.52, 0.47)[1]);
      ctx.strokeStyle = "#d9663f"; ctx.lineWidth = 2; ctx.beginPath();
      B.forEach(function (b, i) { var c = px(b.q, b.y); if (i) ctx.lineTo(c[0], c[1]); else ctx.moveTo(c[0], c[1]); });
      ctx.stroke(); ctx.lineWidth = 1;
      B.forEach(function (b) {
        var c = px(b.q, b.y);
        ctx.fillStyle = "rgba(217,102,63,.85)";
        ctx.beginPath(); ctx.arc(c[0], c[1], 3 + Math.sqrt(b.n) / 3, 0, 2 * Math.PI); ctx.fill();
      });
    }
    var HINTS = {
      ok: LG("Les points suivent la diagonale : quand le modèle annonce 30 %, environ 30 % des patients concernés sont malades. Ses pourcentages peuvent être pris au pied de la lettre.",
        "The points follow the diagonal: when the model states 30%, about 30% of the patients concerned are ill. Its percentages can be taken at face value."),
      over: LG("Le modèle exagère : quand il annonce 90 %, la proportion réelle est nettement plus basse, et ses 5 % cachent plus de malades que prévu. Il range pourtant les patients aussi bien que les autres.",
        "The model overstates: when it states 90%, the real proportion is clearly lower, and its 5% hides more ill patients than expected. Yet it ranks patients as well as the others."),
      under: LG("Le modèle reste frileux : ses risques annoncés restent proches de la moyenne alors que les écarts réels sont bien plus grands. Un patient à haut risque paraît moins inquiétant qu'il ne l'est.",
        "The model plays it safe: its stated risks stay close to the average while the real differences are much larger. A high-risk patient looks less worrying than they are.")
    };
    function render() {
      var B = bins(), err = 0, n = 0;
      B.forEach(function (b) { err += Math.abs(b.q - b.y) * b.n; n += b.n; });
      $("calauc").textContent = dec(auc, 2);
      $("calerr").textContent = dec(100 * err / n, 1) + " points";
      $("calhint").textContent = HINTS[model];
      draw();
    }
    document.querySelectorAll("#calmodel button").forEach(function (b) {
      b.addEventListener("click", function () {
        model = b.getAttribute("data-m");
        document.querySelectorAll("#calmodel button").forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
        render();
      });
    });
    render();
  })();
})();
