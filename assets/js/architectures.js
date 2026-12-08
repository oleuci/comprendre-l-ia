/* Module 05 : trois démos :
   1) convolution (CNN) sur une image que l'on peut dessiner
   2) échange de messages (GNN) dans un réseau de soins fictif
   3) attention (Transformer) entre les mots d'une phrase : poids illustratifs
   100 % local, aucune dépendance. */
(function () {
  "use strict";
  var LG = window.IACourse ? IACourse.L : function (f) { return f; };
  var PC = LG(" %", "%");
  function dc(s) { return LG(s.replace(".", ","), s); }

  var INK = "#17233b", SOFT = "#4a5670";
  var $ = function (id) { return document.getElementById(id); };
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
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
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* =====================================================================
     1. CONVOLUTION
     ===================================================================== */
  (function cnnDemo() {
    var cin = $("cnnin"); if (!cin) return;
    var N = 48, S = 320, img = new Float32Array(N * N), out = new Float32Array(N * N), hover = null, kname = "vert";
    var KERNELS = {
      vert:  { k: [-1, 0, 1, -2, 0, 2, -1, 0, 1], signed: true,
               hint: LG("Orange : l'image passe du sombre au clair de gauche à droite ; bleu : l'inverse. Les bords verticaux ressortent, les bords horizontaux disparaissent.",
                 "Orange: the image goes from dark to light from left to right; blue: the reverse. Vertical edges stand out, horizontal edges disappear.") },
      horiz: { k: [-1, -2, -1, 0, 0, 0, 1, 2, 1], signed: true,
               hint: LG("Le même principe, tourné d'un quart de tour : seuls les bords horizontaux ressortent.", "The same principle, turned a quarter turn: only horizontal edges stand out.") },
      edges: { k: [-1, -1, -1, -1, 8, -1, -1, -1, -1], signed: true,
               hint: LG("Ce filtre compare chaque pixel à ses 8 voisins : il est nul dans les zones uniformes et fort sur tous les contours, quelle que soit leur direction.",
                 "This filter compares each pixel with its 8 neighbours: it is zero in uniform areas and strong on every outline, whatever its direction.") },
      blur:  { k: [1, 1, 1, 1, 1, 1, 1, 1, 1].map(function (v) { return v / 9; }), signed: false, label: "1/9",
               hint: LG("Chaque pixel devient la moyenne de son voisinage : les détails s'estompent. C'est aussi ce que fait une opération de regroupement (pooling).",
                 "Each pixel becomes the average of its neighbourhood: details fade. This is also what a pooling operation does.") },
      sharp: { k: [0, -1, 0, -1, 5, -1, 0, -1, 0], signed: false,
               hint: LG("Le pixel central est renforcé et ses voisins retranchés : les contrastes sont accentués.", "The central pixel is reinforced and its neighbours subtracted: contrasts are sharpened.") }
    };
    var vin = hidpi(cin, S, S, drawIn), ictx = vin.ctx;
    var cout = $("cnnout"), vout = hidpi(cout, S, S, drawOut), octx = vout.ctx;
    var offIn = document.createElement("canvas"), offOut = document.createElement("canvas");
    offIn.width = offIn.height = offOut.width = offOut.height = N;

    /* --- images de départ --- */
    function clear() { img.fill(0); }
    function disk(cx, cy, r, v) {
      for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
        var d = Math.hypot(x - cx, y - cy);
        if (d < r) img[y * N + x] = Math.max(img[y * N + x], v * clamp(r - d, 0, 1));
      }
    }
    function rectFill(x0, y0, x1, y1, v) { for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) img[y * N + x] = v; }
    function shapes() {
      clear();
      disk(14, 14, 8.5, 1);
      rectFill(28, 6, 41, 7, 1); rectFill(28, 20, 41, 21, 1); rectFill(28, 6, 29, 21, 1); rectFill(40, 6, 41, 21, 1);
      for (var i = 0; i < 16; i++) { img[(28 + i) * N + 6 + i] = 1; img[(28 + i) * N + 7 + i] = 1; }
      rectFill(30, 34, 42, 35, 1); rectFill(35, 28, 36, 41, 1);
    }
    function scan() { // image médicale stylisée, purement synthétique
      clear();
      var y, x;
      for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
        var e = Math.pow((x - 23.5) / 21, 2) + Math.pow((y - 26) / 23, 2);
        img[y * N + x] = e < 1 ? 0.42 : 0.04;
        var l = Math.pow((x - 14) / 7.5, 2) + Math.pow((y - 24) / 15, 2);
        var r = Math.pow((x - 33) / 7.5, 2) + Math.pow((y - 24) / 15, 2);
        if (l < 1 || r < 1) img[y * N + x] = 0.12;
      }
      rectFill(22, 6, 25, 44, 0.85);                      // colonne
      for (var k = 0; k < 6; k++) {                         // côtes
        for (x = 6; x < 42; x++) {
          if (x > 21 && x < 26) continue;
          y = Math.round(12 + k * 5.2 + Math.pow((x - 23.5) / 18, 2) * 4);
          if (y < N) img[y * N + x] = Math.max(img[y * N + x], 0.62);
        }
      }
      disk(35, 30, 2.6, 0.9);                               // petite opacité
      var s = 7;
      for (var i = 0; i < N * N; i++) { s = (s * 16807) % 2147483647; img[i] = clamp(img[i] + (s / 2147483647 - 0.5) * 0.06, 0, 1); }
    }

    /* --- convolution (bords répliqués) --- */
    function px(x, y) { return img[clamp(y, 0, N - 1) * N + clamp(x, 0, N - 1)]; }
    function convolve() {
      var k = KERNELS[kname].k;
      for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
        var s = 0;
        for (var j = -1; j <= 1; j++) for (var i = -1; i <= 1; i++) s += px(x + i, y + j) * k[(j + 1) * 3 + (i + 1)];
        out[y * N + x] = s;
      }
    }

    /* --- rendu --- */
    function drawIn() {
      var c = offIn.getContext("2d"), d = c.createImageData(N, N);
      for (var i = 0; i < N * N; i++) { var v = Math.round(img[i] * 255); d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; }
      c.putImageData(d, 0, 0);
      ictx.imageSmoothingEnabled = false; ictx.drawImage(offIn, 0, 0, S, S);
      if (hover) box(ictx, hover.x - 1, hover.y - 1, 3);
    }
    function drawOut() {
      var c = offOut.getContext("2d"), d = c.createImageData(N, N), K = KERNELS[kname], mx = 1e-9, i;
      if (K.signed) for (i = 0; i < N * N; i++) mx = Math.max(mx, Math.abs(out[i]));
      for (i = 0; i < N * N; i++) {
        var r, g, b;
        if (K.signed) {
          var dk = window.IACourse && IACourse.dark(), z = dk ? [16, 14, 26] : [255, 255, 255];
          var t = clamp(out[i] / mx, -1, 1), a = Math.abs(t);
          var col = t >= 0 ? (dk ? [255, 138, 76] : [217, 102, 63]) : (dk ? [143, 164, 255] : [91, 127, 166]);
          r = z[0] + (col[0] - z[0]) * a; g = z[1] + (col[1] - z[1]) * a; b = z[2] + (col[2] - z[2]) * a;
        } else { r = g = b = clamp(out[i], 0, 1) * 255; }
        d.data[i * 4] = r; d.data[i * 4 + 1] = g; d.data[i * 4 + 2] = b; d.data[i * 4 + 3] = 255;
      }
      c.putImageData(d, 0, 0);
      octx.imageSmoothingEnabled = false; octx.drawImage(offOut, 0, 0, S, S);
      if (hover) box(octx, hover.x, hover.y, 1);
    }
    function box(ctx, x, y, n) {
      var c = S / N;
      ctx.strokeStyle = "#b8891c"; ctx.lineWidth = 3;
      ctx.strokeRect(x * c, y * c, n * c, n * c);
    }
    function fmtK(v) { return Math.abs(v - 1 / 9) < 1e-9 ? "1/9" : (v > 0 && kname !== "blur" ? "+" : "") + v; }
    function drawKernel() {
      var k = KERNELS[kname].k, el = $("kernelview");
      el.innerHTML = "";
      k.forEach(function (v) {
        var d = document.createElement("div"), a = Math.min(1, Math.abs(v) / 8 + 0.15);
        d.textContent = fmtK(v);
        d.style.background = v > 0 ? "rgba(217,102,63," + a * 0.5 + ")" : v < 0 ? "rgba(91,127,166," + a * 0.5 + ")" : "";
        el.appendChild(d);
      });
    }
    function drawCalc() {
      var el = $("cnncalc");
      if (!hover) { el.innerHTML = LG("Survolez l'une des deux images pour voir le calcul à cet endroit.", "Hover over one of the two images to see the calculation at that spot."); return; }
      var k = KERNELS[kname].k, cells = "", sum = 0;
      for (var j = -1; j <= 1; j++) for (var i = -1; i <= 1; i++) {
        var p = px(hover.x + i, hover.y + j), w = k[(j + 1) * 3 + (i + 1)];
        sum += p * w;
        cells += "<span>" + dc(p.toFixed(2)) + "×" + esc(fmtK(w)) + "</span>";
      }
      el.innerHTML = LG("Position (" + hover.x + ", " + hover.y + ") : chaque pixel du carré jaune est multiplié par le poids correspondant du filtre.",
          "Position (" + hover.x + ", " + hover.y + "): each pixel in the yellow square is multiplied by the corresponding filter weight.") + "<div class=\"mini\">" +
        cells + "</div>" + LG("Somme des 9 produits = <b>", "Sum of the 9 products = <b>") + dc(sum.toFixed(2)) + LG("</b>, la valeur du pixel de sortie.", "</b>, the value of the output pixel.");
    }
    function redraw() { convolve(); drawIn(); drawOut(); drawCalc(); }

    /* --- interactions --- */
    var painting = false;
    function cell(canvas, ev) {
      var r = canvas.getBoundingClientRect();
      return { x: clamp(Math.floor((ev.clientX - r.left) / r.width * N), 0, N - 1), y: clamp(Math.floor((ev.clientY - r.top) / r.height * N), 0, N - 1) };
    }
    function paint(c) {
      for (var j = -2; j <= 2; j++) for (var i = -2; i <= 2; i++) {
        var x = c.x + i, y = c.y + j, d = Math.hypot(i, j);
        if (x < 0 || y < 0 || x >= N || y >= N || d > 1.9) continue;
        img[y * N + x] = Math.max(img[y * N + x], d < 1.2 ? 1 : 0.6);
      }
    }
    cin.addEventListener("pointerdown", function (ev) { painting = true; cin.setPointerCapture(ev.pointerId); var c = cell(cin, ev); paint(c); hover = c; redraw(); });
    cin.addEventListener("pointermove", function (ev) { var c = cell(cin, ev); if (painting) paint(c); hover = c; if (painting) redraw(); else { drawIn(); drawOut(); drawCalc(); } });
    cin.addEventListener("pointerup", function () { painting = false; });
    cout.addEventListener("pointermove", function (ev) { hover = cell(cout, ev); drawIn(); drawOut(); drawCalc(); });
    [cin, cout].forEach(function (c) { c.addEventListener("pointerleave", function () { if (!painting) { hover = null; drawIn(); drawOut(); drawCalc(); } }); });
    $("cnnshapes").addEventListener("click", function () { shapes(); redraw(); });
    $("cnnscan").addEventListener("click", function () { scan(); redraw(); });
    $("cnnclear").addEventListener("click", function () { clear(); redraw(); });
    document.querySelectorAll("#cnnkernel button").forEach(function (b) {
      b.addEventListener("click", function () {
        kname = b.getAttribute("data-k");
        document.querySelectorAll("#cnnkernel button").forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
        drawKernel(); $("cnnhint").textContent = KERNELS[kname].hint; redraw();
      });
    });

    shapes(); drawKernel(); $("cnnhint").textContent = KERNELS[kname].hint;
    redraw(); vin.resize(); vout.resize();
  })();

  /* =====================================================================
     2. GNN : échange de messages
     ===================================================================== */
  (function gnnDemo() {
    var svg = $("gnnsvg"); if (!svg) return;
    var NS = "http://www.w3.org/2000/svg";
    var NODES = [
      { n: LG("CHU", "University hosp."), x: 280, y: 215, r: 30 },
      { n: LG("CH Nord", "North hosp."), x: 165, y: 105, r: 23 },
      { n: LG("CH Est", "East hosp."), x: 435, y: 115, r: 23 },
      { n: LG("CH Sud", "South hosp."), x: 290, y: 355, r: 23 },
      { n: LG("Clinique", "Clinic"), x: 420, y: 255, r: 19 },
      { n: LG("EHPAD Les Tilleuls", "Lime Trees care home"), x: 70, y: 210, r: 17 },
      { n: LG("EHPAD Le Moulin", "Mill care home"), x: 505, y: 195, r: 17 },
      { n: LG("EHPAD La Source", "Spring care home"), x: 135, y: 360, r: 17 },
      { n: LG("Centre de santé", "Health centre"), x: 70, y: 55, r: 16 },
      { n: LG("SSR", "Rehab"), x: 470, y: 370, r: 17 },
      { n: LG("Maison de santé", "GP practice"), x: 300, y: 50, r: 16 }
    ];
    var EDGES = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 5], [1, 8], [1, 10], [2, 6], [2, 4], [3, 7], [3, 9], [4, 9], [5, 8], [10, 2], [5, 7]];
    var nb = NODES.map(function () { return []; });
    EDGES.forEach(function (e) { nb[e[0]].push(e[1]); nb[e[1]].push(e[0]); });
    var S = { src: 5, h: [], layers: 0 }, els = { edges: [], nodes: [] };

    function sv(parent, tag, attrs, text) {
      var e = document.createElementNS(NS, tag);
      for (var k in attrs) e.setAttribute(k, attrs[k]);
      if (text != null) e.textContent = text;
      parent.appendChild(e); return e;
    }
    function build() {
      EDGES.forEach(function (e) {
        els.edges.push(sv(svg, "line", { x1: NODES[e[0]].x, y1: NODES[e[0]].y, x2: NODES[e[1]].x, y2: NODES[e[1]].y, "stroke-linecap": "round" }));
      });
      NODES.forEach(function (n, i) {
        var g = sv(svg, "g", { class: "node", tabindex: 0, role: "button", "aria-label": LG("Placer le signal : ", "Place the signal: ") + n.n });
        var c = sv(g, "circle", { cx: n.x, cy: n.y, r: n.r, "stroke-width": 2.5 });
        var v = sv(g, "text", { x: n.x, y: n.y + 4, "text-anchor": "middle", "font-size": 11, "font-weight": 700, "font-family": "ui-monospace, Menlo, monospace" }, "");
        var below = n.y + n.r + 15;
        sv(g, "text", { x: n.x, y: below, "text-anchor": "middle", "font-size": 12, "font-weight": 600, fill: INK, "font-family": "system-ui, sans-serif",
          stroke: "#fff", "stroke-width": 4, "stroke-linejoin": "round", "paint-order": "stroke" }, n.n);
        els.nodes.push({ c: c, v: v });
        function pick() { reset(i); }
        g.addEventListener("click", pick);
        g.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); pick(); } });
      });
    }
    function render() {
      var mx = Math.max.apply(null, S.h);
      EDGES.forEach(function (e, k) {
        var on = S.h[e[0]] > 0 && S.h[e[1]] > 0;
        els.edges[k].setAttribute("stroke", on ? "#d9663f" : "#cfd3da");
        els.edges[k].setAttribute("stroke-width", on ? 4 : 2.5);
      });
      NODES.forEach(function (n, i) {
        var v = S.h[i], t = v > 0 ? 0.18 + 0.82 * Math.sqrt(v / mx) : 0;
        var B0 = window.IACourse && IACourse.dark() ? [16, 14, 26] : [255, 255, 255], B1 = window.IACourse && IACourse.dark() ? [255, 138, 76] : [217, 102, 63];
        var col = [0, 1, 2].map(function (q) { return Math.round(B0[q] + (B1[q] - B0[q]) * t); });
        els.nodes[i].c.setAttribute("fill", "rgb(" + col + ")");
        els.nodes[i].c.setAttribute("stroke", i === S.src ? "#b8891c" : v > 0 ? "#a2421f" : "#9aa3b5");
        els.nodes[i].c.setAttribute("stroke-width", i === S.src ? 5 : 2.5);
        els.nodes[i].v.textContent = v > 0 ? dc((v * 100).toFixed(v < 0.1 ? 1 : 0)) : "";
        els.nodes[i].v.setAttribute("fill", t > 0.55 ? "#fff" : INK);
      });
      var reach = S.h.filter(function (v) { return v > 0; }).length;
      $("gnnlayers").textContent = S.layers; $("gnnreach").textContent = reach;
      $("gnnstep").disabled = reach === NODES.length && S.layers > 0 && S.full;
    }
    function reset(src) {
      if (src != null) S.src = src;
      S.h = NODES.map(function (_, i) { return i === S.src ? 1 : 0; }); S.layers = 0; S.full = false;
      $("gnnhint").textContent = LG("Signal placé sur « " + NODES[S.src].n + " ». Seul cet établissement « sait » quelque chose. Ajoutez une couche.",
        "Signal placed on “" + NODES[S.src].n + "”. Only this facility “knows” something. Add a layer.");
      render();
    }
    function step() {
      var before = S.h.filter(function (v) { return v > 0; }).length;
      S.h = S.h.map(function (v, i) {
        var m = nb[i].reduce(function (s, j) { return s + S.h[j]; }, 0) / nb[i].length;
        return 0.5 * v + 0.5 * m;
      });
      S.layers++;
      var reach = S.h.filter(function (v) { return v > 0; }).length, src = NODES[S.src].n;
      if (reach === NODES.length && before === NODES.length) {
        S.full = true;
        $("gnnhint").textContent = LG("Tout le territoire était déjà atteint : les couches supplémentaires ne font plus qu'homogénéiser les valeurs. Trop de couches finit d'ailleurs par rendre tous les nœuds semblables, un écueil connu des GNN.",
          "The whole area had already been reached: extra layers now only even out the values. Too many layers end up making all the nodes alike, a known pitfall of GNNs.");
      } else if (reach === NODES.length) {
        $("gnnhint").textContent = LG("Après " + S.layers + " couches, l'information partie de « " + src + " » a atteint tout le territoire : aucun établissement n'est à plus de " + S.layers + " liaisons.",
          "After " + S.layers + " layers, the information starting from “" + src + "” has reached the whole area: no facility is more than " + S.layers + " links away.");
      } else {
        $("gnnhint").textContent = LG("Après " + S.layers + " couche" + (S.layers > 1 ? "s" : "") + ", le signal a atteint les établissements situés à " + S.layers + " liaison" + (S.layers > 1 ? "s" : "") + " ou moins de « " + src + " ». Les valeurs (en %) s'atténuent avec la distance.",
          "After " + S.layers + " layer" + (S.layers > 1 ? "s" : "") + ", the signal has reached the facilities " + S.layers + " link" + (S.layers > 1 ? "s" : "") + " or fewer away from “" + src + "”. The values (in %) fade with distance.");
      }
      render();
    }
    build();
    $("gnnstep").addEventListener("click", step);
    $("gnnreset").addEventListener("click", function () { reset(); });
    reset(5);
  })();

  /* =====================================================================
     3. ATTENTION : poids illustratifs choisis à la main
     ===================================================================== */
  (function attDemo() {
    var box = $("atttokens"); if (!box) return;
    var SENT = LG([
      { t: ["Le", "patient", "a", "refusé", "le", "traitement", "car", "il", "craignait", "les", "effets", "secondaires"],
        start: 7,
        f: { 7: { 1: .62, 3: .1, 8: .08, 7: .06 }, 8: { 7: .35, 10: .25, 11: .15, 6: .1 }, 3: { 1: .35, 5: .35, 2: .1 },
             6: { 3: .3, 8: .3 }, 11: { 10: .6, 5: .15 }, 10: { 11: .4, 5: .2, 8: .15 }, 5: { 3: .4, 4: .15, 10: .15 } },
        h: { 7: "« il » porte l'essentiel de son attention sur « patient » : le modèle a relié le pronom à la personne dont on parle, même si plusieurs mots les séparent.",
             8: "« craignait » regarde qui craint (« il ») et ce qui est craint (« effets secondaires »).",
             3: "« refusé » se relie à qui refuse (« patient ») et à ce qui est refusé (« traitement »)." } },
      { t: ["La", "radio", "du", "patient", "montre", "une", "opacité", ";", "elle", "semble", "bénigne"],
        start: 8,
        f: { 8: { 6: .55, 1: .18, 10: .1, 9: .05 }, 10: { 6: .45, 8: .25, 9: .1 }, 4: { 1: .35, 6: .35 }, 6: { 4: .3, 1: .15, 10: .2 } },
        h: { 8: "Grammaticalement, « elle » pourrait désigner la radio ou l'opacité. Le sens (« semble bénigne ») oriente l'attention vers « opacité ». C'est le contexte, et non la seule grammaire, qui tranche.",
             10: "« bénigne » qualifie l'opacité, pas la radio : l'attention fait le lien.",
             4: "« montre » relie ce qui montre (« radio ») et ce qui est montré (« opacité »)." } },
      { t: ["L'", "infirmière", "a", "transmis", "le", "dossier", "au", "médecin", "car", "il", "le", "demandait"],
        start: 9,
        f: { 9: { 7: .6, 1: .08, 11: .12 }, 10: { 5: .6, 11: .12, 4: .05 }, 11: { 9: .3, 10: .25, 7: .15, 5: .1 }, 3: { 1: .3, 5: .3, 7: .2 } },
        h: { 9: "« il » renvoie au médecin (masculin, et c'est lui qui demande), pas à l'infirmière.",
             10: "Ce second « le » n'est pas un article : c'est un pronom qui renvoie au « dossier ». L'attention le relie au bon mot.",
             11: "« demandait » rassemble qui demande (« il », donc le médecin) et ce qui est demandé (« le », donc le dossier).",
             3: "« transmis » relie qui transmet, quoi, et à qui : trois relations captées par un seul mot." } }
    ], [
      { t: ["The", "patient", "refused", "the", "treatment", "because", "she", "feared", "the", "side", "effects"],
        start: 6,
        f: { 6: { 1: .62, 2: .1, 7: .08, 6: .06 }, 7: { 6: .35, 9: .25, 10: .15, 5: .1 }, 2: { 1: .35, 4: .35, 0: .05 },
             5: { 2: .3, 7: .3 }, 10: { 9: .6, 4: .15 }, 9: { 10: .4, 4: .2, 7: .15 }, 4: { 2: .4, 3: .15, 9: .15 } },
        h: { 6: "“she” puts most of its attention on “patient”: the model has linked the pronoun to the person being talked about, even though several words separate them.",
             7: "“feared” looks at who fears (“she”) and what is feared (“side effects”).",
             2: "“refused” links to who refuses (“patient”) and what is refused (“treatment”)." } },
      { t: ["The", "patient's", "X-ray", "shows", "a", "shadow", ";", "it", "looks", "benign"],
        start: 7,
        f: { 7: { 5: .55, 2: .18, 9: .1, 8: .05 }, 9: { 5: .45, 7: .25, 8: .1 }, 3: { 2: .35, 5: .35 }, 5: { 3: .3, 2: .15, 9: .2 } },
        h: { 7: "Grammatically, “it” could refer to the X-ray or to the shadow. The meaning (“looks benign”) steers attention towards “shadow”. It is the context, not grammar alone, that decides.",
             9: "“benign” describes the shadow, not the X-ray: attention makes the link.",
             3: "“shows” links what shows (“X-ray”) and what is shown (“shadow”)." } },
      { t: ["The", "pharmacist", "gave", "the", "nurses", "the", "results", "because", "they", "asked", "for", "them"],
        start: 8,
        f: { 8: { 4: .6, 1: .08, 9: .12 }, 11: { 6: .6, 9: .12, 5: .05 }, 9: { 8: .3, 11: .25, 4: .15, 6: .1 }, 2: { 1: .3, 6: .3, 4: .2 } },
        h: { 8: "“they” refers to the nurses (plural, and they are the ones asking), not to the pharmacist.",
             11: "“them” refers to the “results”, not to the nurses: attention links it to the right word.",
             9: "“asked” brings together who asks (“they”, so the nurses) and what is asked for (“them”, so the results).",
             2: "“gave” links who gives, what, and to whom: three relations captured by a single word." } }
    ]);
    var S = { s: 0, sel: 0 };

    function weights(sent, i) {
      var n = sent.t.length, w = new Array(n).fill(0), spec = sent.f[i], j;
      if (spec) {
        var used = 0;
        for (j in spec) { w[j] = spec[j]; used += spec[j]; }
        var rest = Math.max(0, 1 - used), free = n - Object.keys(spec).length;
        for (j = 0; j < n; j++) if (!(j in spec)) w[j] = rest / free;
      } else {
        w[i] = 0.35;
        if (i > 0) w[i - 1] = 0.2;
        if (i < n - 1) w[i + 1] = 0.2;
        var left = 1 - w.reduce(function (a, b) { return a + b; }, 0), others = w.filter(function (v) { return v === 0; }).length;
        for (j = 0; j < n; j++) if (w[j] === 0) w[j] = left / others;
      }
      var tot = w.reduce(function (a, b) { return a + b; }, 0);
      return w.map(function (v) { return v / tot; });
    }
    function render() {
      var sent = SENT[S.s], w = weights(sent, S.sel), mx = Math.max.apply(null, w.filter(function (_, j) { return j !== S.sel; }));
      box.innerHTML = "";
      sent.t.forEach(function (tok, j) {
        var b = document.createElement("button");
        b.type = "button"; b.className = "tok"; b.setAttribute("aria-pressed", String(j === S.sel));
        var a = j === S.sel ? 0 : w[j] / mx;
        b.style.background = "rgba(217,102,63," + (0.08 + 0.72 * a).toFixed(3) + ")";
        b.style.borderColor = a > 0.5 ? "#d9663f" : "";
        b.appendChild(document.createTextNode(tok));
        var s = document.createElement("small");
        s.textContent = j === S.sel ? "" : Math.round(w[j] * 100) + PC;
        b.appendChild(s);
        b.setAttribute("aria-label", tok + (j === S.sel ? LG(" (mot sélectionné)", " (selected word)") : LG(" : " + Math.round(w[j] * 100) + " % de l'attention", ": " + Math.round(w[j] * 100) + "% of the attention")));
        b.addEventListener("click", function () { S.sel = j; render(); });
        box.appendChild(b);
      });
      $("atthint").textContent = sent.h[S.sel] ||
        LG("« " + sent.t[S.sel] + " » répartit surtout son attention sur ses voisins immédiats : tous les mots n'ont pas besoin de regarder loin pour être compris.",
          "“" + sent.t[S.sel] + "” spreads its attention mainly over its immediate neighbours: not every word needs to look far to be understood.");
    }
    document.querySelectorAll("#attsent button").forEach(function (b) {
      b.addEventListener("click", function () {
        document.querySelectorAll("#attsent button").forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
        S.s = parseInt(b.getAttribute("data-s"), 10); S.sel = SENT[S.s].start; render();
      });
    });
    S.sel = SENT[0].start; render();
  })();
})();
