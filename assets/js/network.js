/* Module 04 : deux démos :
   1) réseau multicouche entraîné par rétropropagation (descente de gradient avec élan)
   2) descente de gradient sur un paysage d'erreur à deux dimensions
   100 % local, aucune dépendance. */
(function () {
  "use strict";
  var LG = window.IACourse ? IACourse.L : function (f) { return f; };
  var PC = LG(" %", "%");
  function dc(s) { return LG(s.replace(".", ","), s); }

  var INK = "#17233b", SOFT = "#4a5670";
  var DK = window.IACourse && IACourse.dark();
  var CORAL = DK ? [255, 138, 76] : [217, 102, 63], TEAL = DK ? [63, 193, 181] : [15, 124, 120];
  var $ = function (id) { return document.getElementById(id); };
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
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
  function mix(t) { // t ∈ [0,1] : vert (0) → orange (1)
    return [0, 1, 2].map(function (c) { return Math.round(TEAL[c] + (CORAL[c] - TEAL[c]) * t); });
  }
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

  /* =====================================================================
     1. RÉSEAU MULTICOUCHE
     ===================================================================== */
  (function netDemo() {
    var canvas = $("netplot"); if (!canvas) return;
    var MIN = -1.25, MAX = 1.25, W = 560, H = 560;

    var DATA = {
      xor: function () {
        var r = rng(5), d = [];
        [[0.55, -0.55, 1], [-0.55, 0.55, 1], [0.55, 0.55, 0], [-0.55, -0.55, 0]].forEach(function (c) {
          for (var i = 0; i < 45; i++) d.push({ x: c[0] + 0.18 * gauss(r), y: c[1] + 0.18 * gauss(r), t: c[2] });
        });
        return d;
      },
      circle: function () {
        var r = rng(9), d = [];
        while (d.length < 200) {
          var x = r() * 2.2 - 1.1, y = r() * 2.2 - 1.1, rad = Math.sqrt(x * x + y * y);
          if (rad > 1.1 || Math.abs(rad - 0.62) < 0.07) continue;
          d.push({ x: x, y: y, t: rad > 0.62 ? 1 : 0 });
        }
        return d;
      },
      spiral: function () {
        var r = rng(13), d = [];
        for (var c = 0; c < 2; c++) for (var i = 0; i < 100; i++) {
          var t = i / 100, ang = t * 3.2 * Math.PI + c * Math.PI, rad = 0.08 + t * 0.95;
          d.push({ x: rad * Math.cos(ang) + 0.035 * gauss(r), y: rad * Math.sin(ang) + 0.035 * gauss(r), t: c });
        }
        return d;
      }
    };

    var S = { ds: "xor", layers: 1, width: 4, lr: 0.1, pts: [], net: null, training: false, epoch: 0, hist: [], frame: 0 };

    /* ---- le réseau ---- */
    function makeNet() {
      var sizes = [2];
      for (var i = 0; i < S.layers; i++) sizes.push(S.width);
      sizes.push(1);
      var r = rng(Math.floor(Math.random() * 1e9)), Ws = [], Bs = [], VW = [], VB = [];
      for (var l = 0; l < sizes.length - 1; l++) {
        var m = [], vm = [], sc = 1.2 / Math.sqrt(sizes[l]);
        for (var j = 0; j < sizes[l + 1]; j++) {
          var row = [], vrow = [];
          for (var k = 0; k < sizes[l]; k++) { row.push(gauss(r) * sc); vrow.push(0); }
          m.push(row); vm.push(vrow);
        }
        Ws.push(m); VW.push(vm);
        Bs.push(new Array(sizes[l + 1]).fill(0).map(function () { return gauss(r) * 0.1; }));
        VB.push(new Array(sizes[l + 1]).fill(0));
      }
      S.net = { sizes: sizes, W: Ws, B: Bs, VW: VW, VB: VB };
    }
    function forward(x, y) {
      var N = S.net, a = [[x, y]];
      for (var l = 0; l < N.W.length; l++) {
        var prev = a[l], out = [], last = l === N.W.length - 1;
        for (var j = 0; j < N.W[l].length; j++) {
          var z = N.B[l][j], w = N.W[l][j];
          for (var k = 0; k < prev.length; k++) z += w[k] * prev[k];
          out.push(last ? 1 / (1 + Math.exp(-z)) : Math.tanh(z));
        }
        a.push(out);
      }
      return a;
    }
    function epoch() {
      var N = S.net, L = N.W.length, n = S.pts.length, loss = 0, ok = 0, l, j, k;
      var gW = N.W.map(function (m) { return m.map(function (r) { return r.map(function () { return 0; }); }); });
      var gB = N.B.map(function (b) { return b.map(function () { return 0; }); });
      S.pts.forEach(function (p) {
        var a = forward(p.x, p.y), o = a[L][0];
        var q = clamp(o, 1e-7, 1 - 1e-7);
        loss -= p.t ? Math.log(q) : Math.log(1 - q);
        if ((o >= 0.5 ? 1 : 0) === p.t) ok++;
        var delta = [o - p.t]; // sigmoïde + entropie croisée
        for (l = L - 1; l >= 0; l--) {
          for (j = 0; j < delta.length; j++) {
            gB[l][j] += delta[j];
            for (k = 0; k < a[l].length; k++) gW[l][j][k] += delta[j] * a[l][k];
          }
          if (l > 0) {
            var nd = [];
            for (k = 0; k < a[l].length; k++) {
              var s = 0;
              for (j = 0; j < delta.length; j++) s += N.W[l][j][k] * delta[j];
              nd.push(s * (1 - a[l][k] * a[l][k])); // dérivée de tanh
            }
            delta = nd;
          }
        }
      });
      for (l = 0; l < L; l++) for (j = 0; j < N.W[l].length; j++) {
        for (k = 0; k < N.W[l][j].length; k++) {
          N.VW[l][j][k] = 0.9 * N.VW[l][j][k] - S.lr * gW[l][j][k] / n;
          N.W[l][j][k] += N.VW[l][j][k];
        }
        N.VB[l][j] = 0.9 * N.VB[l][j] - S.lr * gB[l][j] / n;
        N.B[l][j] += N.VB[l][j];
      }
      S.epoch++;
      return { loss: loss / n, acc: ok / n };
    }
    function evaluate() {
      var L = S.net.W.length, ok = 0, loss = 0;
      S.pts.forEach(function (p) {
        var o = forward(p.x, p.y)[L][0], q = clamp(o, 1e-7, 1 - 1e-7);
        loss -= p.t ? Math.log(q) : Math.log(1 - q);
        if ((o >= 0.5 ? 1 : 0) === p.t) ok++;
      });
      return { loss: loss / S.pts.length, acc: ok / S.pts.length };
    }

    /* ---- graphique principal ---- */
    var view = hidpi(canvas, W, H, drawPlot), ctx = view.ctx;
    var off = document.createElement("canvas"); off.width = off.height = 70;
    var octx = off.getContext("2d");
    function toPx(x, y) { return [(x - MIN) / (MAX - MIN) * W, H - (y - MIN) / (MAX - MIN) * H]; }

    function drawPlot() {
      if (!S.net) return;
      var n = off.width, img = octx.createImageData(n, n), L = S.net.W.length;
      for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) {
        var x = MIN + (i + 0.5) / n * (MAX - MIN), y = MAX - (j + 0.5) / n * (MAX - MIN);
        var o = forward(x, y)[L][0], c = mix(o), k = (j * n + i) * 4;
        img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2];
        img.data[k + 3] = Math.round(255 * (0.10 + 0.20 * Math.abs(o - 0.5) * 2));
      }
      octx.putImageData(img, 0, 0);
      ctx.clearRect(0, 0, W, H); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);
      ctx.imageSmoothingEnabled = true; ctx.drawImage(off, 0, 0, W, H);
      ctx.strokeStyle = "rgba(23,35,59,.12)"; ctx.lineWidth = 1;
      var o0 = toPx(0, 0);
      ctx.beginPath(); ctx.moveTo(0, o0[1]); ctx.lineTo(W, o0[1]); ctx.moveTo(o0[0], 0); ctx.lineTo(o0[0], H); ctx.stroke();
      ctx.fillStyle = "rgba(23,35,59,.55)"; ctx.font = "600 13px system-ui, sans-serif";
      ctx.textAlign = "right"; ctx.fillText(LG("Indicateur A →", "Indicator A →"), W - 10, H - 10);
      ctx.save(); ctx.translate(18, 10); ctx.rotate(-Math.PI / 2); ctx.fillText(LG("Indicateur B →", "Indicator B →"), 0, 0); ctx.restore();
      S.pts.forEach(function (p) {
        var q = toPx(p.x, p.y), o = forward(p.x, p.y)[L][0];
        if ((o >= 0.5 ? 1 : 0) !== p.t) {
          ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.arc(q[0], q[1], 9, 0, 2 * Math.PI); ctx.stroke();
        }
        ctx.fillStyle = "rgb(" + (p.t ? CORAL : TEAL) + ")"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(q[0], q[1], 5, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
      });
    }

    /* ---- courbe d'erreur ---- */
    var lossCv = $("netloss"), LW = 400, LH = 110, lview = hidpi(lossCv, LW, LH, drawLoss), lctx = lview.ctx;
    function drawLoss() {
      lctx.clearRect(0, 0, LW, LH); lctx.fillStyle = "#fff"; lctx.fillRect(0, 0, LW, LH);
      lctx.fillStyle = SOFT; lctx.font = "600 11px system-ui, sans-serif"; lctx.textAlign = "left";
      lctx.fillText(LG("Erreur pendant l'apprentissage", "Error during training"), 8, 14);
      if (S.hist.length < 2) return;
      var mx = Math.max.apply(null, S.hist), n = S.hist.length, step = Math.max(1, Math.floor(n / 380));
      lctx.strokeStyle = "#d9663f"; lctx.lineWidth = 2; lctx.beginPath();
      for (var i = 0; i < n; i += step) {
        var x = 8 + (LW - 16) * i / (n - 1), y = LH - 8 - (LH - 28) * S.hist[i] / mx;
        if (i) lctx.lineTo(x, y); else lctx.moveTo(x, y);
      }
      lctx.stroke();
    }

    /* ---- schéma du réseau, avec ce que « voit » chaque neurone ---- */
    var dia = $("netdiagram"), DW = 640, DH = 320, dview = hidpi(dia, DW, DH, drawDiagram), dctx = dview.ctx;
    var mini = document.createElement("canvas"), mctx = mini.getContext("2d"), G = 22;
    mini.width = mini.height = G;
    function drawDiagram() {
      if (!S.net) return;
      var N = S.net, sizes = N.sizes, cols = sizes.length, pos = [], acts = [], l, j, k;
      // activations de chaque neurone sur une grille G×G
      for (l = 0; l < cols; l++) { acts.push([]); for (j = 0; j < sizes[l]; j++) acts[l].push(new Float32Array(G * G)); }
      for (var gy = 0; gy < G; gy++) for (var gx = 0; gx < G; gx++) {
        var x = MIN + (gx + 0.5) / G * (MAX - MIN), y = MAX - (gy + 0.5) / G * (MAX - MIN), a = forward(x, y);
        for (l = 0; l < cols; l++) for (j = 0; j < sizes[l]; j++) acts[l][j][gy * G + gx] = a[l][j];
      }
      dctx.clearRect(0, 0, DW, DH);
      for (l = 0; l < cols; l++) {
        var cx = cols === 1 ? DW / 2 : 80 + l * (DW - 160) / (cols - 1), n = sizes[l];
        var box = l === cols - 1 ? 64 : (n > 6 ? 30 : 44), gap = Math.min(70, 250 / Math.max(1, n - 1));
        pos.push([]);
        for (j = 0; j < n; j++) pos[l].push({ x: cx, y: 168 + (j - (n - 1) / 2) * (n > 1 ? gap : 0), s: box });
      }
      // liaisons
      for (l = 0; l < cols - 1; l++) for (j = 0; j < sizes[l + 1]; j++) for (k = 0; k < sizes[l]; k++) {
        var w = N.W[l][j][k], a1 = pos[l][k], b1 = pos[l + 1][j];
        dctx.strokeStyle = w >= 0 ? "rgba(217,102,63,.75)" : "rgba(91,127,166,.75)";
        dctx.lineWidth = clamp(Math.abs(w) * 1.3, 0.4, 7);
        dctx.beginPath(); dctx.moveTo(a1.x + a1.s / 2, a1.y); dctx.lineTo(b1.x - b1.s / 2, b1.y); dctx.stroke();
      }
      // neurones
      for (l = 0; l < cols; l++) for (j = 0; j < sizes[l]; j++) {
        var p = pos[l][j], img = mctx.createImageData(G, G), arr = acts[l][j], last = l === cols - 1;
        for (var i = 0; i < G * G; i++) {
          var t = last ? arr[i] : (arr[i] + 1) / 2, c = mix(clamp(t, 0, 1));
          img.data[i * 4] = c[0]; img.data[i * 4 + 1] = c[1]; img.data[i * 4 + 2] = c[2]; img.data[i * 4 + 3] = 235;
        }
        mctx.putImageData(img, 0, 0);
        dctx.imageSmoothingEnabled = true;
        dctx.drawImage(mini, p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
        dctx.strokeStyle = INK; dctx.lineWidth = last ? 3 : 2;
        dctx.strokeRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
      }
      // légendes
      dctx.fillStyle = INK; dctx.font = "600 15px system-ui, sans-serif"; dctx.textAlign = "center";
      for (l = 0; l < cols; l++) {
        var lab = l === 0 ? LG("Entrées", "Inputs") : l === cols - 1 ? LG("Sortie", "Output") : (S.layers === 1 ? LG("Couche cachée", "Hidden layer") : LG("Couche cachée ", "Hidden layer ") + l);
        dctx.fillText(lab, pos[l][0].x, 18);
      }
      dctx.font = "600 15px system-ui, sans-serif"; dctx.textAlign = "right"; dctx.fillStyle = SOFT;
      dctx.fillText("A", pos[0][0].x - 30, pos[0][0].y + 5);
      dctx.fillText("B", pos[0][1].x - 30, pos[0][1].y + 5);
      dctx.textAlign = "center";
      var out = pos[cols - 1][0];
      dctx.fillText(LG("décision", "decision"), out.x, out.y + out.s / 2 + 20);
    }

    /* ---- pilotage ---- */
    function setHint(s) { $("nethint").textContent = s; }
    var ESS = document.documentElement.getAttribute("data-level") !== "a";
    var RETRY = ESS ? LG("relancez avec « Nouveau départ »", "try again with “Fresh start”") : LG("relancez avec de nouveaux poids", "try again with new weights");
    function refreshStats() {
      var m = evaluate();
      $("netacc").textContent = Math.round(m.acc * 100) + PC;
      $("netepoch").textContent = S.epoch;
      return m;
    }
    function redrawAll() { drawPlot(); drawLoss(); drawDiagram(); refreshStats(); }
    function rebuild() {
      stop(); makeNet(); S.epoch = 0; S.hist = [];
      var intro = {
        xor: LG("Le jeu du module 03 : les patients à surveiller ont un seul des deux indicateurs élevé.", "The dataset from module 03: the patients to monitor have only one of the two indicators high."),
        circle: LG("Pas d'alerte quand les deux indicateurs sont proches de la normale (au centre) ; à surveiller dès que l'un s'en écarte.", "No alert when both indicators are close to normal (in the centre); monitor as soon as one of them strays."),
        spiral: LG("Un cas volontairement difficile : deux groupes enroulés l'un dans l'autre.", "A deliberately difficult case: two groups wound around each other.")
      }[S.ds];
      setHint(intro + (S.layers === 0 ? (ESS ? LG(" Sans étage intermédiaire, le réseau se réduit à un seul neurone.", " Without an intermediate tier, the network boils down to a single neuron.")
        : LG(" Sans couche cachée, le réseau se réduit à un seul neurone.", " Without a hidden layer, the network boils down to a single neuron.")) : LG(" Lancez l'entraînement.", " Start the training.")));
      redrawAll();
    }
    function finish(m) {
      stop();
      var pct = Math.round(m.acc * 100);
      if (S.layers === 0) setHint(LG("Plafond à " + pct + " % : " + (ESS ? "sans étage intermédiaire, le réseau ne trace qu'une droite. Ajoutez un étage." : "sans couche cachée, le réseau ne trace qu'une droite. Ajoutez une couche cachée."),
        "Stuck at " + pct + "%: " + (ESS ? "without an intermediate tier, the network only draws a straight line. Add a tier." : "without a hidden layer, the network only draws a straight line. Add a hidden layer.")));
      else if (m.acc >= 0.98) setHint(LG("Réussi : " + pct + " % en " + S.epoch + (ESS ? " passages sur les données. Regardez le schéma : chaque neurone intermédiaire a appris sa propre « question », et le dernier combine les réponses." : " époques. Regardez le schéma : chaque neurone caché a appris sa propre « question », et la sortie les combine."),
        "Success: " + pct + "% in " + S.epoch + (ESS ? " passes over the data. Look at the diagram: each intermediate neuron has learned its own “question”, and the last one combines the answers." : " epochs. Look at the diagram: each hidden neuron has learned its own “question”, and the output combines them.")));
      else if (S.ds === "spiral") setHint(LG("Bloqué à " + pct + " %. La spirale demande plus de capacité : essayez 2 " + (ESS ? "étages" : "couches") + " de 6 à 8 neurones, ou " + RETRY + ".",
        "Stuck at " + pct + "%. The spiral needs more capacity: try 2 " + (ESS ? "tiers" : "layers") + " of 6 to 8 neurons, or " + RETRY + "."));
      else setHint(LG("Bloqué à " + pct + " % : le réseau est peut-être trop petit, ou " + (ESS ? "coincé dans une solution médiocre (voir la démo de la bille plus bas)" : "coincé dans un minimum local") + ". Ajoutez des neurones ou " + RETRY + ".",
        "Stuck at " + pct + "%: the network may be too small, or " + (ESS ? "stuck in a mediocre solution (see the ball demo below)" : "stuck in a local minimum") + ". Add neurons or " + RETRY + "."));
    }
    function loop() {
      if (!S.training) return;
      var m;
      for (var i = 0; i < 8; i++) { m = epoch(); S.hist.push(m.loss); }
      S.frame++;
      drawPlot(); drawLoss();
      if (S.frame % 3 === 0) drawDiagram();
      $("netacc").textContent = Math.round(m.acc * 100) + PC;
      $("netepoch").textContent = S.epoch;
      if ((m.acc === 1 && m.loss < 0.06) || S.epoch >= (S.layers === 0 ? 1200 : 5000)) { drawDiagram(); finish(evaluate()); return; }
      requestAnimationFrame(loop);
    }
    function start() {
      S.training = true; $("nettrain").textContent = "⏸ Pause";
      setHint(ESS ? LG("Apprentissage en cours : à chaque passage sur les données, le réseau mesure ses erreurs et corrige un peu chacun de ses réglages.", "Training in progress: at each pass over the data, the network measures its errors and slightly corrects each of its settings.")
        : LG("Apprentissage en cours : à chaque époque, l'erreur est rétropropagée et chaque poids est corrigé un peu.", "Training in progress: at each epoch, the error is backpropagated and each weight is corrected a little."));
      requestAnimationFrame(loop);
    }
    function stop() { S.training = false; $("nettrain").textContent = LG("▶ Entraîner", "▶ Train"); }

    function seg(id, attr, onpick) {
      document.querySelectorAll("#" + id + " button").forEach(function (b) {
        b.addEventListener("click", function () {
          document.querySelectorAll("#" + id + " button").forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
          onpick(b.getAttribute(attr));
        });
      });
    }
    seg("netds", "data-ds", function (v) { S.ds = v; S.pts = DATA[v](); rebuild(); });
    seg("netlayers", "data-l", function (v) {
      S.layers = parseInt(v, 10);
      $("netwidth").disabled = S.layers === 0;
      rebuild();
    });
    $("netwidth").addEventListener("input", function () { S.width = parseInt(this.value, 10); $("netwidthv").textContent = S.width; rebuild(); });
    $("netlr").addEventListener("input", function () { S.lr = parseFloat(this.value); $("netlrv").textContent = dc(S.lr.toFixed(3)); });
    $("nettrain").addEventListener("click", function () {
      if (S.training) { stop(); finish(evaluate()); } else start();
    });
    $("netreset").addEventListener("click", rebuild);

    S.width = parseInt($("netwidth").value, 10); $("netwidthv").textContent = S.width;
    S.lr = parseFloat($("netlr").value); $("netlrv").textContent = dc(S.lr.toFixed(3));
    S.pts = DATA.xor();
    rebuild();
    view.resize(); lview.resize(); dview.resize();
  })();

  /* =====================================================================
     2. DESCENTE DE GRADIENT
     ===================================================================== */
  (function gdDemo() {
    var canvas = $("gdplot"); if (!canvas) return;
    var W = 560, H = 560, MIN = -2, MAX = 2;
    function G(dx, dy, s) { return Math.exp(-(dx * dx + dy * dy) / (s * s)); }
    var LANDS = {
      bowl: { f: function (x, y) { return 0.5 * (x * x + y * y); }, start: [1.6, 1.5],
        intro: LG("Une cuvette régulière : le cas idéal. Essayez un pas de 0,02 (très lent), de 0,1, puis de 1,1 : à 1,1, la bille dépasse le fond à chaque pas et zigzague avant de se poser, car la cuvette est douce. Pour voir un pas trop grand faire vraiment déraper la descente, passez à la vallée étroite.", "A regular bowl: the ideal case. Try a step of 0.02 (very slow), 0.1, then 1.1: at 1.1, the ball overshoots the bottom at each step and zigzags before settling, because the bowl is gentle. To see a step that is too large really derail the descent, switch to the narrow valley.") },
      valley: { f: function (x, y) { return 0.05 * x * x + 1.5 * y * y; }, start: [-1.8, 1.2],
        intro: LG("Une vallée très étroite et presque plate dans sa longueur. Essayez un pas de 0,1, puis de 0,6, puis de 0,7.", "A very narrow valley, almost flat along its length. Try a step of 0.1, then 0.6, then 0.7.") },
      multi: { f: function (x, y) {
          return 0.1 * (x * x + y * y) - 1.0 * G(x - 0.95, y - 0.85, 0.75) - 1.5 * G(x + 1.0, y + 0.95, 0.8) - 0.75 * G(x - 1.15, y + 1.1, 0.6);
        }, start: [1.7, 1.7],
        intro: LG("Trois creux de profondeurs différentes : le plus profond est en bas à gauche. Lancez la descente, puis cliquez ailleurs pour essayer d'autres points de départ.", "Three hollows of different depths: the deepest is at the bottom left. Start the descent, then click elsewhere to try other starting points.") }
    };
    var S = { land: "bowl", lr: 0.1, path: [], running: false, timer: null, steps: 0, fmin: 0, fmax: 1, done: false };
    var view = hidpi(canvas, W, H, draw), ctx = view.ctx;
    var off = document.createElement("canvas"); off.width = off.height = 280;
    var octx = off.getContext("2d");
    function toPx(x, y) { return [(x - MIN) / (MAX - MIN) * W, H - (y - MIN) / (MAX - MIN) * H]; }
    function f(x, y) { return LANDS[S.land].f(x, y); }
    function grad(x, y) {
      var h = 1e-4;
      return [(f(x + h, y) - f(x - h, y)) / (2 * h), (f(x, y + h) - f(x, y - h)) / (2 * h)];
    }

    function renderLand() {
      var n = off.width, img = octx.createImageData(n, n), vals = new Float32Array(n * n), i, j;
      S.fmin = Infinity; S.fmax = -Infinity;
      for (j = 0; j < n; j++) for (i = 0; i < n; i++) {
        var v = f(MIN + (i + 0.5) / n * (MAX - MIN), MAX - (j + 0.5) / n * (MAX - MIN));
        vals[j * n + i] = v; S.fmin = Math.min(S.fmin, v); S.fmax = Math.max(S.fmax, v);
      }
      var LO = DK ? [22, 19, 42] : [243, 239, 230], HI = DK ? [63, 193, 181] : [11, 79, 76], LEVELS = 16;
      for (i = 0; i < n * n; i++) {
        var t = Math.sqrt((vals[i] - S.fmin) / (S.fmax - S.fmin)); // racine : plus de détail près du fond
        var band = Math.floor(t * LEVELS) / LEVELS, u = 1 - band;
        for (var c = 0; c < 3; c++) img.data[i * 4 + c] = Math.round(LO[c] + (HI[c] - LO[c]) * u);
        img.data[i * 4 + 3] = 255;
      }
      octx.putImageData(img, 0, 0);
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      ctx.imageSmoothingEnabled = false; ctx.drawImage(off, 0, 0, W, H);
      ctx.fillStyle = "rgba(23,35,59,.6)"; ctx.font = "600 13px system-ui, sans-serif"; ctx.textAlign = "right";
      ctx.fillText(LG("Poids n° 1 →", "Weight no. 1 →"), W - 10, H - 10);
      ctx.save(); ctx.translate(18, 10); ctx.rotate(-Math.PI / 2); ctx.fillText(LG("Poids n° 2 →", "Weight no. 2 →"), 0, 0); ctx.restore();
      if (!S.path.length) return;
      ctx.strokeStyle = "#d9663f"; ctx.lineWidth = 2.5; ctx.beginPath();
      S.path.forEach(function (p, i) { var q = toPx(p[0], p[1]); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
      ctx.stroke();
      ctx.fillStyle = "#d9663f";
      S.path.forEach(function (p) { var q = toPx(p[0], p[1]); ctx.beginPath(); ctx.arc(q[0], q[1], 3, 0, 2 * Math.PI); ctx.fill(); });
      var b = S.path[S.path.length - 1], qb = toPx(b[0], b[1]);
      ctx.fillStyle = "#fff"; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(qb[0], qb[1], 10, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
    }
    function stats() {
      var b = S.path[S.path.length - 1];
      $("gdsteps").textContent = S.steps;
      $("gdloss").textContent = Math.abs(b[0]) > 50 || Math.abs(b[1]) > 50 ? "∞" : dc(Math.max(0, f(b[0], b[1]) - S.fmin).toFixed(3));
    }
    function hint(s) { $("gdhint").textContent = s; }
    function place(x, y) {
      stop(); S.path = [[x, y]]; S.steps = 0; S.done = false;
      $("gdstep").disabled = false; stats(); draw();
    }
    function step() {
      if (S.done) return false;
      var b = S.path[S.path.length - 1], g = grad(b[0], b[1]);
      var nx = b[0] - S.lr * g[0], ny = b[1] - S.lr * g[1];
      S.path.push([nx, ny]); S.steps++;
      var gn = Math.hypot(g[0], g[1]), res = null;
      if (Math.abs(nx) > 2.4 || Math.abs(ny) > 2.4) res = "out";
      else if (gn < 2e-3 || Math.hypot(nx - b[0], ny - b[1]) < 1e-4) res = "conv";
      else if (S.steps >= 250) res = "slow";
      stats(); draw();
      if (res) { conclude(res); return false; }
      return true;
    }
    function conclude(res) {
      stop(); S.done = true; $("gdstep").disabled = true;
      var b = S.path[S.path.length - 1], gap = f(b[0], b[1]) - S.fmin;
      if (res === "out") hint(LG("Éjectée ! Le pas est trop grand : chaque correction dépasse le creux et la bille s'en éloigne de plus en plus. En pratique, l'apprentissage « diverge ».",
        "Thrown out! The step is too large: each correction overshoots the hollow and the ball moves further and further away. In practice, training “diverges”."));
      else if (res === "slow" && bouncing()) hint(LG("La bille rebondit d'un versant à l'autre sans jamais se poser : le pas est trop grand pour ce creux. Réduisez-le.",
        "The ball bounces from one slope to the other without ever settling: the step is too large for this hollow. Reduce it."));
      else if (res === "slow") hint(LG("Toujours en route après 250 pas : le pas est trop petit, ou la pente trop faible. L'apprentissage serait très long.",
        "Still on its way after 250 steps: the step is too small, or the slope too gentle. Training would take a very long time."));
      else if (S.land === "multi" && gap > 0.05) hint(LG("Arrêtée en " + S.steps + " pas, dans un minimum local : un creux, mais pas le plus profond. Cliquez ailleurs pour essayer un autre départ.",
        "Stopped after " + S.steps + " steps, in a local minimum: a hollow, but not the deepest. Click elsewhere to try another start."));
      else hint(LG("Arrivée au fond en " + S.steps + " pas.", "Reached the bottom in " + S.steps + " steps."));
    }
    function bouncing() { // déplacements importants sur les 20 derniers pas = oscillation
      var p = S.path, n = p.length, tot = 0;
      for (var i = Math.max(1, n - 20); i < n; i++) tot += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
      return tot / 20 > 0.02;
    }
    function stop() {
      if (S.timer) { clearInterval(S.timer); S.timer = null; }
      $("gdrun").textContent = LG("▶ Descendre", "▶ Descend");
    }
    function setLand(name) {
      S.land = name; renderLand();
      var s = LANDS[name].start; place(s[0], s[1]); hint(LANDS[name].intro);
    }

    document.querySelectorAll("#gdland button").forEach(function (b) {
      b.addEventListener("click", function () {
        document.querySelectorAll("#gdland button").forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
        setLand(b.getAttribute("data-land"));
      });
    });
    $("gdlr").addEventListener("input", function () { S.lr = parseFloat(this.value); $("gdlrv").textContent = dc(S.lr.toFixed(2)); });
    $("gdrun").addEventListener("click", function () {
      if (S.timer) { stop(); return; }
      if (S.done) { var p0 = S.path[0]; place(p0[0], p0[1]); }
      this.textContent = "⏸ Pause";
      S.timer = setInterval(function () { if (!step()) stop(); }, 110);
    });
    $("gdstep").addEventListener("click", function () { stop(); step(); });
    $("gdreset").addEventListener("click", function () { var p0 = S.path[0]; place(p0[0], p0[1]); hint(LANDS[S.land].intro); });
    canvas.addEventListener("pointerdown", function (ev) {
      var r = canvas.getBoundingClientRect();
      var x = MIN + (ev.clientX - r.left) / r.width * (MAX - MIN), y = MAX - (ev.clientY - r.top) / r.height * (MAX - MIN);
      place(clamp(x, -1.95, 1.95), clamp(y, -1.95, 1.95));
      hint(LG("Bille placée. Lancez la descente.", "Ball placed. Start the descent."));
    });

    S.lr = parseFloat($("gdlr").value); $("gdlrv").textContent = dc(S.lr.toFixed(2));
    setLand("bowl");
    view.resize();
  })();
})();
