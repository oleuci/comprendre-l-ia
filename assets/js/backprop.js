/* Module 04 (niveau Approfondi) : la rétropropagation pas à pas.
   Réseau 2-2-1, sigmoïdes, entropie croisée, un seul patient fictif (A = 1, B = 0, cible 1). */
(function () {
  "use strict";
  var LG = window.IACourse ? IACourse.L : function (f) { return f; };
  var PC = LG(" %", "%");
  function dc(s) { return LG(s.replace(".", ","), s); }
  function $(id) { return document.getElementById(id); }
  var svg = $("bpsvg");
  if (!svg) return;
  var NS = "http://www.w3.org/2000/svg";
  var X = { A: 1, B: 0 }, Y = 1, ETA = 1;
  var INIT = { wA1: 0.5, wB1: -0.4, b1: 0.1, wA2: -0.3, wB2: 0.8, b2: 0, v1: 0.6, v2: -0.5, c: 0.1 };
  var S;

  function sig(z) { return 1 / (1 + Math.exp(-z)); }
  function f(v, n) {
    n = n === undefined ? 3 : n;
    var s = dc(Math.abs(v).toFixed(n));
    return (v < 0 && Math.abs(v) >= Math.pow(10, -n) / 2 ? "−" : "") + s;
  }
  function p(v, n) { return v < 0 ? "(" + f(v, n) + ")" : f(v, n); }
  function forward(W) {
    var z1 = W.wA1 * X.A + W.wB1 * X.B + W.b1, z2 = W.wA2 * X.A + W.wB2 * X.B + W.b2;
    var h1 = sig(z1), h2 = sig(z2), zo = W.v1 * h1 + W.v2 * h2 + W.c, o = sig(zo);
    return { z1: z1, z2: z2, h1: h1, h2: h2, zo: zo, o: o, E: -Math.log(o) };
  }
  function grads(W, F) {
    var d = F.o - Y;
    var d1 = d * W.v1 * F.h1 * (1 - F.h1), d2 = d * W.v2 * F.h2 * (1 - F.h2);
    return { d: d, d1: d1, d2: d2, v1: d * F.h1, v2: d * F.h2, c: d,
      wA1: d1 * X.A, wB1: d1 * X.B, b1: d1, wA2: d2 * X.A, wB2: d2 * X.B, b2: d2 };
  }
  function update(W, G) {
    var N = {};
    Object.keys(W).forEach(function (k) { N[k] = W[k] - ETA * G[k]; });
    return N;
  }

  /* ---------- Dessin du réseau ---------- */
  var POS = { A: [70, 75], B: [70, 195], h1: [300, 75], h2: [300, 195], o: [530, 135] };
  var EDGES = [["A", "h1", "wA1", 0.3], ["B", "h1", "wB1", 0.72], ["A", "h2", "wA2", 0.72], ["B", "h2", "wB2", 0.3], ["h1", "o", "v1", 0.5], ["h2", "o", "v2", 0.5]];
  function el(tag, attrs, text) {
    var e = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text !== undefined) e.textContent = text;
    svg.appendChild(e);
    return e;
  }
  function draw() {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var W = S.W, F = forward(W), G = grads(W, F), ph = S.phase;
    EDGES.forEach(function (e) {
      var a = POS[e[0]], b = POS[e[1]], t = e[3];
      el("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: "#c9c2b3", "stroke-width": 2 });
      var mx = a[0] + (b[0] - a[0]) * t, my = a[1] + (b[1] - a[1]) * t;
      el("rect", { x: mx - 30, y: my - 11, width: 60, height: 17, rx: 4, fill: "#fff", stroke: "#e3ded3" });
      el("text", { x: mx, y: my + 2, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "#17233b" }, f(W[e[2]], 2));
      var showG = (e[2].charAt(0) === "v" && ph >= 3 && ph < 5) || (e[2].charAt(0) === "w" && ph === 4);
      if (showG) el("text", { x: mx, y: my + 20, "text-anchor": "middle", "font-size": 11, "font-weight": 600, fill: "#d9663f" }, "∂ " + f(G[e[2]]));
    });
    var nodes = [["A", "A", X.A, null], ["B", "B", X.B, null], ["h1", "h₁", F.h1, "b1"], ["h2", "h₂", F.h2, "b2"], ["o", "ŷ", F.o, "c"]];
    nodes.forEach(function (n) {
      var c = POS[n[0]], isIn = n[3] === null;
      el("circle", { cx: c[0], cy: c[1], r: 30, fill: isIn ? "#f6f3ec" : "#17233b", stroke: "#17233b", "stroke-width": 1.5 });
      el("text", { x: c[0], y: c[1] - 6, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: isIn ? "#17233b" : "#fff" }, n[1]);
      var known = isIn || ph >= 1;
      el("text", { x: c[0], y: c[1] + 12, "text-anchor": "middle", "font-size": 12, "font-weight": 600, fill: isIn ? "#0f7c78" : "#8fd3cf" }, known ? f(n[2], isIn ? 0 : 3) : "?");
      if (!isIn) {
        el("text", { x: c[0], y: c[1] + 46, "text-anchor": "middle", "font-size": 11, fill: "#4a5670" }, "biais " + f(W[n[3]], 2));
        var showG = (n[0] === "o" && ph >= 3 && ph < 5) || (n[0] !== "o" && ph === 4);
        if (showG) el("text", { x: c[0], y: c[1] + 60, "text-anchor": "middle", "font-size": 11, "font-weight": 600, fill: "#d9663f" }, "∂ " + f(G[n[3]]));
      }
    });
    if (ph >= 2 && ph < 5) el("text", { x: 590, y: 30, "text-anchor": "end", "font-size": 12, "font-weight": 700, fill: "#d9663f" }, "δ sortie = " + f(G.d));
    el("text", { x: 590, y: 255, "text-anchor": "end", "font-size": 11, fill: "#4a5670" }, "cible y = 1");
  }

  /* ---------- Les étapes ---------- */
  function step() {
    var W = S.W, F = forward(W), G = grads(W, F), t, L = [], note;
    switch (S.phase) {
      case 0:
        t = S.iter ? LG("Après " + S.iter + " mises à jour", "After " + S.iter + " updates") : LG("Départ : des poids quelconques", "Start: arbitrary weights");
        var WT = LG("Poids vers ", "Weights to "), BI = LG(", biais ", ", bias "), SP = LG(" : ", ": ");
        L.push(WT + "h₁" + SP + f(W.wA1, 2) + " (A), " + f(W.wB1, 2) + " (B)" + BI + f(W.b1, 2));
        L.push(WT + "h₂" + SP + f(W.wA2, 2) + " (A), " + f(W.wB2, 2) + " (B)" + BI + f(W.b2, 2));
        L.push(WT + "ŷ " + SP + f(W.v1, 2) + " (h₁), " + f(W.v2, 2) + " (h₂)" + BI + f(W.c, 2));
        note = S.iter ? LG("Le réseau estime maintenant à " + Math.round(F.o * 100) + " % la probabilité que ce patient soit à surveiller. Continuez pour voir une nouvelle mise à jour.",
            "The network now puts the probability that this patient should be monitored at " + Math.round(F.o * 100) + "%. Continue to see another update.")
          : LG("Le réseau n'a encore rien appris. Première étape : calculer sa réponse.", "The network has not learned anything yet. First step: compute its answer.");
        break;
      case 1:
        t = LG("1. Passe avant : calculer la réponse", "1. Forward pass: compute the answer");
        L.push("z₁ = " + f(W.wA1) + " × 1 + " + p(W.wB1) + " × 0 + " + f(W.b1) + " = " + f(F.z1));
        L.push("h₁ = σ(z₁) = " + f(F.h1));
        L.push("z₂ = " + p(W.wA2) + " × 1 + " + f(W.wB2) + " × 0 + " + f(W.b2) + " = " + f(F.z2));
        L.push("h₂ = σ(z₂) = " + f(F.h2));
        L.push("z  = " + p(W.v1) + " × " + f(F.h1) + " + " + p(W.v2) + " × " + f(F.h2) + " + " + p(W.c) + " = " + f(F.zo));
        L.push("ŷ  = σ(z) = " + f(F.o));
        note = LG("Le réseau estime à " + Math.round(F.o * 100) + " % la probabilité que ce patient soit à surveiller. Or il l'est (y = 1).",
          "The network puts the probability that this patient should be monitored at " + Math.round(F.o * 100) + "%. And they should be (y = 1).");
        break;
      case 2:
        t = LG("2. Mesurer l'erreur", "2. Measure the error");
        L.push("E = −ln(ŷ) = −ln(" + f(F.o) + ") = " + f(F.E));
        L.push(LG("δ sortie", "δ output") + " = ∂E/∂z = ŷ − y = " + f(F.o) + " − 1 = " + f(G.d));
        note = LG("Avec la sigmoïde et l'entropie croisée, la responsabilité de la sortie se résume à ŷ − y. Elle est négative : il faut faire monter la sortie.",
          "With the sigmoid and cross-entropy, the output's responsibility boils down to ŷ − y. It is negative: the output needs to go up.");
        break;
      case 3:
        t = LG("3. Passe arrière : la couche de sortie", "3. Backward pass: the output layer");
        L.push("∂E/∂v₁ = δ × h₁ = " + p(G.d) + " × " + f(F.h1) + " = " + f(G.v1));
        L.push("∂E/∂v₂ = δ × h₂ = " + p(G.d) + " × " + f(F.h2) + " = " + f(G.v2));
        L.push("∂E/∂c  = δ = " + f(G.c));
        var hi = F.h1 >= F.h2;
        note = LG("La part de responsabilité d'un poids est proportionnelle à l'activité qu'il a transmise : " + (hi ? "h₁, plus actif, porte une plus grande part que h₂." : "h₂, plus actif, porte une plus grande part que h₁."),
          "A weight's share of responsibility is proportional to the activity it passed on: " + (hi ? "h₁, more active, carries a larger share than h₂." : "h₂, more active, carries a larger share than h₁."));
        break;
      case 4:
        t = LG("4. Passe arrière : la couche cachée", "4. Backward pass: the hidden layer");
        L.push("δ₁ = δ × v₁ × h₁(1 − h₁) = " + p(G.d) + " × " + p(W.v1) + " × " + f(F.h1 * (1 - F.h1)) + " = " + f(G.d1));
        L.push("δ₂ = δ × v₂ × h₂(1 − h₂) = " + p(G.d) + " × " + p(W.v2) + " × " + f(F.h2 * (1 - F.h2)) + " = " + f(G.d2));
        L.push("∂E/∂w(A→h₁) = δ₁ × 1 = " + f(G.wA1) + "   ∂E/∂w(B→h₁) = δ₁ × 0 = 0");
        L.push("∂E/∂w(A→h₂) = δ₂ × 1 = " + f(G.wA2) + "   ∂E/∂w(B→h₂) = δ₂ × 0 = 0");
        var sgn = function (v, i) {
          return v < 0 ? LG("v" + i + " est négatif : pour faire monter la sortie, h" + i + " doit baisser. ", "v" + i + " is negative: to raise the output, h" + i + " must go down. ")
                       : LG("v" + i + " est positif : pour faire monter la sortie, h" + i + " doit monter. ", "v" + i + " is positive: to raise the output, h" + i + " must go up. ");
        };
        note = LG("C'est la règle de dérivation en chaîne : l'erreur remonte en passant par le poids qui relie chaque neurone caché à la sortie. ", "This is the chain rule: the error travels back through the weight that links each hidden neuron to the output. ")
          + sgn(W.v1, "₁") + sgn(W.v2, "₂")
          + LG("Les poids venant de B ne bougent pas : B vaut 0 pour ce patient.", "The weights coming from B do not move: B is 0 for this patient.");
        break;
      case 5:
        var N = update(W, G), F2 = forward(N);
        t = LG("5. Mise à jour : w ← w − η × ∂E/∂w", "5. Update: w ← w − η × ∂E/∂w");
        [["v₁", "v1"], ["v₂", "v2"], ["c", "c"], ["w(A→h₁)", "wA1"], ["w(A→h₂)", "wA2"], ["b₁", "b1"], ["b₂", "b2"]].forEach(function (k) {
          L.push(k[0] + LG(" : ", ": ") + f(W[k[1]]) + LG(" devient ", " becomes ") + f(N[k[1]]));
        });
        L.push(LG("Nouvelle réponse : ŷ = ", "New answer: ŷ = ") + f(F2.o) + LG(", erreur E = ", ", error E = ") + f(F2.E));
        note = LG("L'erreur passe de " + f(F.E) + " à " + f(F2.E) + ". En pratique, on répète ce calcul sur des milliers de patients, des milliers de fois, et pour des milliards de poids dans les grands modèles.",
          "The error goes from " + f(F.E) + " to " + f(F2.E) + ". In practice, this calculation is repeated over thousands of patients, thousands of times, and for billions of weights in large models.");
        S.W = N; S.iter++;
        break;
    }
    $("bptitle").textContent = t;
    var calc = $("bpcalc");
    calc.textContent = L.join("\n");
    var n = document.createElement("span");
    n.className = "note"; n.textContent = note;
    calc.appendChild(n);
    // Le schéma montre l'état avant la mise à jour à l'étape 5
    if (S.phase === 5) { var keep = S.W; S.W = W; draw(); S.W = keep; } else draw();
    $("bpiter").textContent = S.iter;
    $("bploss").textContent = f(forward(S.W).E);
  }

  $("bpnext").addEventListener("click", function () { S.phase = S.phase >= 5 ? 1 : S.phase + 1; step(); });
  $("bpfast").addEventListener("click", function () {
    for (var i = 0; i < 20; i++) { var F = forward(S.W); S.W = update(S.W, grads(S.W, F)); S.iter++; }
    S.phase = 0; step();
  });
  $("bpreset").addEventListener("click", reset);
  function reset() { S = { W: Object.assign({}, INIT), phase: 0, iter: 0 }; step(); }
  reset();
})();
