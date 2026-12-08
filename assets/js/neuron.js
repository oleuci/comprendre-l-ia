/* Démo « le neurone artificiel » : un neurone à 2 entrées, réglable à la main
   puis entraîné (règle du perceptron ou descente de gradient).
   100 % local, aucune dépendance. */
(function () {
  "use strict";
  var LG = window.IACourse ? IACourse.L : function (f) { return f; };
  var PC = LG(" %", "%");
  function dc(s) { return LG(s.replace(".", ","), s); }

  var DK = window.IACourse && IACourse.dark();
  var CORAL = DK ? [255, 138, 76] : [217, 102, 63], TEAL = DK ? [63, 193, 181] : [15, 124, 120];
  var INK = "#17233b", ACCENT = "#0f7c78";
  var MIN = -1.2, MAX = 1.2;

  /* ---------- Données fictives, générées de façon reproductible ---------- */
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function cluster(r, cx, cy, sd, n, label, out) {
    for (var i = 0; i < n; i++) {
      var u = Math.max(r(), 1e-9), v = r();
      var m = Math.sqrt(-2 * Math.log(u));
      var x = cx + sd * m * Math.cos(2 * Math.PI * v);
      var y = cy + sd * m * Math.sin(2 * Math.PI * v);
      out.push({ x: clamp(x, -1.12, 1.12), y: clamp(y, -1.12, 1.12), y_: label });
    }
  }
  var DATASETS = {
    simple: function () {
      var r = rng(7), d = [];
      cluster(r, 0.45, 0.42, 0.2, 30, 1, d);
      cluster(r, -0.4, -0.35, 0.2, 30, 0, d);
      return { pts: d, w: [-1.5, 2.5, 0.8] };
    },
    overlap: function () {
      var r = rng(21), d = [];
      cluster(r, 0.25, 0.2, 0.3, 35, 1, d);
      cluster(r, -0.22, -0.22, 0.3, 35, 0, d);
      return { pts: d, w: [2, -1, 0] };
    },
    xor: function () {
      var r = rng(3), d = [];
      cluster(r, 0.55, -0.55, 0.15, 13, 1, d);
      cluster(r, -0.55, 0.55, 0.15, 13, 1, d);
      cluster(r, 0.55, 0.55, 0.15, 13, 0, d);
      cluster(r, -0.55, -0.55, 0.15, 13, 0, d);
      return { pts: d, w: [1.5, 1.5, -0.5] };
    }
  };

  /* ---------- État ---------- */
  var S = { ds: "simple", pts: [], w1: 0, w2: 0, b: 0, act: "sigmoid", lr: 0.3,
            training: false, epoch: 0, sel: 0, frame: 0, lastMsg: "" };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function sig(z) { return 1 / (1 + Math.exp(-z)); }
  function z(p) { return S.w1 * p.x + S.w2 * p.y + S.b; }
  function out(zz) { return S.act === "step" ? (zz >= 0 ? 1 : 0) : sig(zz); }
  function pred(p) { return z(p) >= 0 ? 1 : 0; }

  function metrics() {
    var ok = 0, loss = 0, n = S.pts.length;
    S.pts.forEach(function (p) {
      if (pred(p) === p.y_) ok++;
      var q = clamp(sig(z(p)), 1e-7, 1 - 1e-7);
      loss -= p.y_ ? Math.log(q) : Math.log(1 - q);
    });
    return { acc: ok / n, loss: loss / n, errors: n - ok };
  }

  /* ---------- DOM ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $("plot"), ctx = canvas.getContext("2d");
  var off = document.createElement("canvas"); off.width = off.height = 96;
  var octx = off.getContext("2d");
  var sl = { w1: $("w1"), w2: $("w2"), b: $("b"), lr: $("lr") };

  function syncSliders() {
    sl.w1.value = S.w1; sl.w2.value = S.w2; sl.b.value = S.b;
    $("w1v").textContent = fmt(S.w1); $("w2v").textContent = fmt(S.w2); $("bv").textContent = fmt(S.b);
    $("lrv").textContent = dc(S.lr.toFixed(2));
  }
  function fr(v) { return dc(v.toFixed(2)).replace("-", "−"); }
  function fmt(v) { return (v >= 0 ? "+" : "−") + dc(Math.abs(v).toFixed(2)); }

  /* ---------- Rendu du graphique ---------- */
  var W = 560, H = 560;
  function toPx(x, y) { return [(x - MIN) / (MAX - MIN) * W, H - (y - MIN) / (MAX - MIN) * H]; }
  function toData(px, py) { return [MIN + px / W * (MAX - MIN), MIN + (H - py) / H * (MAX - MIN)]; }

  function resize() {
    var dpr = window.devicePixelRatio || 1;
    var size = canvas.clientWidth;
    canvas.width = Math.round(size * dpr); canvas.height = Math.round(size * dpr);
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    draw();
  }

  function drawBackground() {
    var n = off.width, img = octx.createImageData(n, n);
    for (var j = 0; j < n; j++) {
      for (var i = 0; i < n; i++) {
        var x = MIN + (i + 0.5) / n * (MAX - MIN), y = MAX - (j + 0.5) / n * (MAX - MIN);
        var o = out(S.w1 * x + S.w2 * y + S.b);
        var k = (j * n + i) * 4;
        for (var c = 0; c < 3; c++) img.data[k + c] = Math.round(TEAL[c] + (CORAL[c] - TEAL[c]) * o);
        img.data[k + 3] = Math.round(255 * (0.10 + 0.16 * Math.abs(o - 0.5) * 2));
      }
    }
    octx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(off, 0, 0, W, H);
  }

  function drawAxes() {
    ctx.strokeStyle = "rgba(23,35,59,.12)"; ctx.lineWidth = 1;
    var o = toPx(0, 0);
    ctx.beginPath(); ctx.moveTo(0, o[1]); ctx.lineTo(W, o[1]); ctx.moveTo(o[0], 0); ctx.lineTo(o[0], H); ctx.stroke();
    ctx.fillStyle = "rgba(23,35,59,.55)"; ctx.font = "600 13px system-ui, sans-serif";
    ctx.textAlign = "right"; ctx.fillText(LG("Indicateur A →", "Indicator A →"), W - 10, H - 10);
    ctx.save(); ctx.translate(18, 10); ctx.rotate(-Math.PI / 2); ctx.textAlign = "right";
    ctx.fillText(LG("Indicateur B →", "Indicator B →"), 0, 0); ctx.restore();
  }

  function drawBoundary() {
    var n2 = S.w1 * S.w1 + S.w2 * S.w2;
    if (n2 < 1e-6) return;
    var p0 = [-S.b * S.w1 / n2, -S.b * S.w2 / n2];
    var d = [-S.w2, S.w1];
    var a = toPx(p0[0] - d[0] * 20, p0[1] - d[1] * 20), b = toPx(p0[0] + d[0] * 20, p0[1] + d[1] * 20);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();

    // flèche vers le côté « à surveiller »
    if (Math.abs(p0[0]) < 1.05 && Math.abs(p0[1]) < 1.05) {
      var nrm = Math.sqrt(n2), len = 0.22;
      var t = [p0[0] + S.w1 / nrm * len, p0[1] + S.w2 / nrm * len];
      var s = toPx(p0[0], p0[1]), e = toPx(t[0], t[1]);
      ctx.strokeStyle = "#a2421f"; ctx.fillStyle = "#a2421f"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.lineTo(e[0], e[1]); ctx.stroke();
      var ang = Math.atan2(e[1] - s[1], e[0] - s[0]);
      ctx.beginPath(); ctx.moveTo(e[0], e[1]);
      ctx.lineTo(e[0] - 11 * Math.cos(ang - 0.45), e[1] - 11 * Math.sin(ang - 0.45));
      ctx.lineTo(e[0] - 11 * Math.cos(ang + 0.45), e[1] - 11 * Math.sin(ang + 0.45));
      ctx.closePath(); ctx.fill();
    }
  }

  function drawPoints() {
    S.pts.forEach(function (p, i) {
      var q = toPx(p.x, p.y);
      if (pred(p) !== p.y_) {
        ctx.strokeStyle = INK; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(q[0], q[1], 11, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = p.y_ ? "rgb(" + CORAL + ")" : "rgb(" + TEAL + ")";
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(q[0], q[1], 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (i === S.sel) {
        ctx.strokeStyle = "#b8891c"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(q[0], q[1], 15, 0, Math.PI * 2); ctx.stroke();
      }
    });
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);
    drawBackground(); drawAxes(); drawBoundary(); drawPoints();
    updateStats(); updateNeuron();
  }

  function updateStats() {
    var m = metrics();
    $("acc").textContent = Math.round(m.acc * 100) + PC;
    if (S.act === "step") {
      $("loss").textContent = m.errors;
      $("losslabel").textContent = LG("patient(s) mal classé(s)", "misclassified patient(s)");
    } else {
      $("loss").textContent = dc(m.loss.toFixed(3));
      $("losslabel").textContent = LG("erreur moyenne (entropie croisée, à minimiser)", "average error (cross-entropy, to be minimised)");
    }
  }

  /* ---------- Schéma SVG du neurone ---------- */
  var NS = "http://www.w3.org/2000/svg", svg = $("neuron"), N = {};
  function el(tag, attrs, parent, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    (parent || svg).appendChild(e);
    return e;
  }
  function buildNeuron() {
    var T = { "font-family": "system-ui, sans-serif", "text-anchor": "middle" };
    function txt(x, y, size, weight, fill, s) {
      return el("text", Object.assign({ x: x, y: y, "font-size": size, "font-weight": weight, fill: fill }, T), svg, s);
    }
    N.e1 = el("line", { x1: 122, y1: 80, x2: 343, y2: 128, "stroke-linecap": "round" });
    N.e2 = el("line", { x1: 122, y1: 180, x2: 343, y2: 140, "stroke-linecap": "round" });
    N.eb = el("line", { x1: 380, y1: 62, x2: 380, y2: 92, stroke: "#9aa3b5", "stroke-width": 2 });
    el("line", { x1: 418, y1: 130, x2: 525, y2: 130, stroke: INK, "stroke-width": 2 });
    el("line", { x1: 635, y1: 130, x2: 690, y2: 130, stroke: INK, "stroke-width": 2 });
    N.l1 = txt(232, 88, 13, 600, INK, "");
    N.l2 = txt(232, 182, 13, 600, INK, "");

    el("circle", { cx: 90, cy: 80, r: 32, fill: "#fff", stroke: INK, "stroke-width": 2 });
    el("circle", { cx: 90, cy: 180, r: 32, fill: "#fff", stroke: INK, "stroke-width": 2 });
    txt(90, 40, 12, 600, "#4a5670", LG("Indicateur A", "Indicator A"));
    txt(90, 140, 12, 600, "#4a5670", LG("Indicateur B", "Indicator B"));
    N.x1 = txt(90, 86, 16, 700, INK, "");
    N.x2 = txt(90, 186, 16, 700, INK, "");

    el("circle", { cx: 380, cy: 40, r: 22, fill: "#f2efe7", stroke: "#9aa3b5", "stroke-width": 1.5 });
    N.bv = txt(380, 45, 12, 700, INK, "");
    txt(415, 30, 11, 600, "#4a5670", LG("biais", "bias"));

    el("circle", { cx: 380, cy: 130, r: 38, fill: INK });
    txt(380, 128, 24, 700, "#fff", "Σ");
    N.z = txt(380, 148, 12, 600, "#fff", "");

    el("rect", { x: 525, y: 95, width: 110, height: 70, rx: 10, fill: "#fff", stroke: INK, "stroke-width": 2 });
    N.curve = el("path", { fill: "none", stroke: ACCENT, "stroke-width": 2.5 });
    N.dot = el("circle", { r: 4.5, fill: "#b8891c" });
    N.actl = txt(580, 182, 12, 600, "#4a5670", "");

    N.o = txt(745, 128, 26, 700, INK, "");
    N.dec = txt(745, 152, 13, 700, INK, "");
    N.truth = txt(745, 172, 11, 500, "#4a5670", "");
    N.formula = el("text", { x: 20, y: 240, "font-size": 13, "font-family": "ui-monospace, Menlo, monospace", fill: INK });
  }
  function updateNeuron() {
    var p = S.pts[S.sel]; if (!p) return;
    var zz = z(p), o = out(zz);
    [[N.e1, S.w1, N.l1, "w₁"], [N.e2, S.w2, N.l2, "w₂"]].forEach(function (e) {
      e[0].setAttribute("stroke", e[1] >= 0 ? "#d9663f" : "#5b7fa6");
      e[0].setAttribute("stroke-width", (1 + Math.abs(e[1]) * 1.4).toFixed(1));
      e[2].textContent = "× " + e[3] + " = " + fmt(e[1]);
    });
    N.x1.textContent = dc(p.x.toFixed(2)); N.x2.textContent = dc(p.y.toFixed(2));
    N.bv.textContent = fmt(S.b);
    N.z.textContent = "z = " + dc(zz.toFixed(2));

    // mini-courbe d'activation
    var X0 = 537, X1 = 623, Y0 = 150, Y1 = 108, d = "";
    for (var i = 0; i <= 40; i++) {
      var zi = -6 + 12 * i / 40, oi = S.act === "step" ? (zi >= 0 ? 1 : 0) : sig(zi);
      d += (i ? "L" : "M") + (X0 + (X1 - X0) * i / 40).toFixed(1) + " " + (Y0 + (Y1 - Y0) * oi).toFixed(1);
    }
    N.curve.setAttribute("d", d);
    var zc = clamp(zz, -6, 6);
    N.dot.setAttribute("cx", X0 + (X1 - X0) * (zc + 6) / 12);
    N.dot.setAttribute("cy", Y0 + (Y1 - Y0) * o);
    N.actl.textContent = S.act === "step" ? LG("seuil : 1 si z ≥ 0", "step: 1 if z ≥ 0") : LG("sigmoïde σ(z)", "sigmoid σ(z)");

    N.o.textContent = S.act === "step" ? String(o) : dc(o.toFixed(2));
    var alert = zz >= 0;
    N.dec.textContent = alert ? LG("À surveiller", "Monitor") : LG("Pas d'alerte", "No alert");
    N.dec.setAttribute("fill", alert ? "#a2421f" : "#0b5a57");
    var right = (alert ? 1 : 0) === p.y_;
    N.truth.textContent = right ? "✓ correct" : LG("✗ erreur (réalité : " + (p.y_ ? "à surveiller" : "pas d'alerte") + ")", "✗ wrong (actually: " + (p.y_ ? "monitor" : "no alert") + ")");

    N.formula.textContent = "z = w₁·A + w₂·B + b = (" + fr(S.w1) + " × " + fr(p.x) + ") + (" +
      fr(S.w2) + " × " + fr(p.y) + ") + (" + fr(S.b) + ") = " + fr(zz);
  }

  /* ---------- Apprentissage ---------- */
  function stepGradient() {
    var g1 = 0, g2 = 0, gb = 0, n = S.pts.length;
    S.pts.forEach(function (p) {
      var e = sig(z(p)) - p.y_;
      g1 += e * p.x; g2 += e * p.y; gb += e;
    });
    var k = S.lr * 4;
    S.w1 = clamp(S.w1 - k * (g1 / n + 0.002 * S.w1), -6, 6);
    S.w2 = clamp(S.w2 - k * (g2 / n + 0.002 * S.w2), -6, 6);
    S.b = clamp(S.b - k * (gb / n), -6, 6);
  }
  function stepPerceptron() {
    var errs = 0, order = S.pts.map(function (_, i) { return i; });
    for (var i = order.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = order[i]; order[i] = order[j]; order[j] = t; }
    order.forEach(function (i) {
      var p = S.pts[i], diff = p.y_ - pred(p);
      if (diff !== 0) {
        errs++;
        S.w1 = clamp(S.w1 + S.lr * diff * p.x, -6, 6);
        S.w2 = clamp(S.w2 + S.lr * diff * p.y, -6, 6);
        S.b = clamp(S.b + S.lr * diff, -6, 6);
      }
    });
    return errs;
  }

  function loop() {
    if (!S.training) return;
    S.frame++;
    var done = false;
    if (S.act === "step") {
      if (S.frame % 5 === 0) {
        S.epoch++;
        if (stepPerceptron() === 0 || S.epoch >= 120) done = true;
      }
    } else {
      for (var i = 0; i < 2; i++) { stepGradient(); S.epoch++; }
      if (S.epoch >= 800 || metrics().loss < 0.04) done = true;
    }
    syncSliders(); draw();
    if (done) { stopTraining(); finalHint(); return; }
    setHint((S.act === "step" ? LG("Règle du perceptron : à chaque erreur, les poids sont poussés vers le bon côté. Passage ", "Perceptron rule: at each mistake, the weights are pushed towards the right side. Pass ")
      : LG("Descente de gradient : chaque pas réduit un peu l'erreur. Itération ", "Gradient descent: each step reduces the error a little. Iteration ")) + S.epoch);
    requestAnimationFrame(loop);
  }
  function startTraining() {
    S.training = true; S.epoch = 0; S.frame = 0;
    $("train").textContent = LG("⏸ Mettre en pause", "⏸ Pause");
    requestAnimationFrame(loop);
  }
  function stopTraining() {
    S.training = false;
    $("train").textContent = LG("▶ Laisser le neurone apprendre", "▶ Let the neuron learn");
  }

  function setHint(s) { $("hint").textContent = s; }
  function finalHint() {
    var m = metrics(), pct = Math.round(m.acc * 100);
    if (S.ds === "xor") {
      setHint(LG("Bloqué à " + pct + " % : aucune droite ne sépare ces quatre groupes, et l'apprentissage tourne en rond. Même à la main, vous ne dépasserez pas 75 % (trois groupes sur quatre du bon côté). C'est la limite démontrée en 1969. La solution, plusieurs couches de neurones, est au module 04.",
        "Stuck at " + pct + "%: no straight line separates these four groups, and training goes round in circles. Even by hand, you will not get above 75% (three groups out of four on the right side). This is the limitation proven in 1969. The solution, several layers of neurons, is in module 04."));
    } else if (S.ds === "overlap") {
      setHint(LG("Le neurone plafonne à " + pct + " % : certains patients des deux groupes se ressemblent trop. C'est l'erreur irréductible, pas un défaut du réglage.",
        "The neuron levels off at " + pct + "%: some patients in the two groups are too alike. This is irreducible error, not a tuning problem."));
    } else if (m.acc === 1) {
      setHint(LG("Le neurone a trouvé tout seul une droite qui sépare parfaitement les deux groupes, en " + S.epoch + " itérations.",
        "The neuron found on its own a straight line that perfectly separates the two groups, in " + S.epoch + " iterations."));
    } else {
      var lvA = document.documentElement.getAttribute("data-level") === "a";
      setHint(LG("Arrêt à " + pct + " %. Relancez l'apprentissage" + (lvA ? " ou changez le pas d'apprentissage." : "."),
        "Stopped at " + pct + "%. Run the training again" + (lvA ? " or change the learning rate." : ".")));
    }
  }

  /* ---------- Interactions ---------- */
  function loadDataset(name) {
    stopTraining();
    var d = DATASETS[name]();
    S.ds = name; S.pts = d.pts; S.w1 = d.w[0]; S.w2 = d.w[1]; S.b = d.w[2]; S.sel = 0;
    document.querySelectorAll("#dataset button").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-ds") === name));
    });
    var hints = {
      simple: LG("Déplacez les curseurs : la droite pivote et glisse. Objectif : tous les points orange du côté de la flèche, et tous les verts de l'autre côté.",
        "Move the sliders: the line rotates and slides. Goal: all the orange points on the side of the arrow, and all the green ones on the other side."),
      overlap: LG("Ici, les deux groupes se chevauchent. Essayez d'atteindre 100 %.", "Here, the two groups overlap. Try to reach 100%."),
      xor: LG("Les patients à surveiller ont UN SEUL des deux indicateurs élevé. Essayez de trouver une droite qui les sépare.",
        "The patients to monitor have only ONE of the two indicators high. Try to find a straight line that separates them.")
    };
    setHint(hints[name]);
    syncSliders(); draw();
  }

  ["w1", "w2", "b"].forEach(function (k) {
    sl[k].addEventListener("input", function () {
      stopTraining(); S[k] = parseFloat(sl[k].value); syncSliders(); draw();
    });
  });
  sl.lr.addEventListener("input", function () { S.lr = parseFloat(sl.lr.value); syncSliders(); });

  document.querySelectorAll("#dataset button").forEach(function (b) {
    b.addEventListener("click", function () { loadDataset(b.getAttribute("data-ds")); });
  });
  document.querySelectorAll("#activation button").forEach(function (b) {
    b.addEventListener("click", function () {
      S.act = b.getAttribute("data-act");
      document.querySelectorAll("#activation button").forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
      if (S.training) { stopTraining(); }
      draw();
    });
  });
  $("train").addEventListener("click", function () { if (S.training) { stopTraining(); finalHint(); } else startTraining(); });
  $("shuffle").addEventListener("click", function () {
    stopTraining();
    S.w1 = Math.random() * 6 - 3; S.w2 = Math.random() * 6 - 3; S.b = Math.random() * 2 - 1;
    syncSliders(); draw();
    setHint(LG("Nouveaux poids tirés au hasard : c'est le point de départ de tout entraînement. Lancez l'apprentissage.",
      "New weights drawn at random: this is the starting point of any training. Start the learning."));
  });
  canvas.addEventListener("pointerdown", function (ev) {
    var r = canvas.getBoundingClientRect();
    var d = toData((ev.clientX - r.left) / r.width * W, (ev.clientY - r.top) / r.height * H);
    var best = 0, bd = Infinity;
    S.pts.forEach(function (p, i) {
      var dd = (p.x - d[0]) * (p.x - d[0]) + (p.y - d[1]) * (p.y - d[1]);
      if (dd < bd) { bd = dd; best = i; }
    });
    S.sel = best; draw();
  });

  buildNeuron();
  S.lr = parseFloat(sl.lr.value);
  loadDataset("simple");
  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas); else window.addEventListener("resize", resize);
  resize();
})();
