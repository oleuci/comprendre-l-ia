/* Module 09 : cloud, local, edge.
   1. Démo « ce modèle tient-il sur ma machine ? » (mémoire = paramètres × octets, +20 %)
   2. Démo « divisez la facture de calcul » (leviers d'efficacité qui se multiplient)
   Ordres de grandeur pédagogiques, tout est calculé dans le navigateur. */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  var LG = window.IACourse ? IACourse.L : function (f) { return f; };
  var LOC = LG("fr-FR", "en-GB"), GO = LG(" Go", " GB");
  function fr(x, d) { return x.toLocaleString(LOC, { maximumFractionDigits: d === undefined ? 1 : d }); }
  function go(x) { return x >= 100 ? fr(Math.round(x), 0) + GO : x >= 10 ? fr(x, 0) + GO : fr(x, 1) + GO; }

  /* =====================================================================
     1. MÉMOIRE
     ===================================================================== */
  (function memDemo() {
    var sizeHost = $("memsize"), bitsHost = $("membits");
    if (!sizeHost) return;
    var SIZES = [1, 4, 8, 14, 32, 70, 120, 400, 1000];
    var BITS = [[16, "16 bits"], [8, "8 bits"], [4, "4 bits"], [1.58, LG("1,58 bit", "1.58 bits")]];
    // [nom, mémoire utilisable pour le modèle (Go), bande passante mémoire (Go/s)]
    var HW = LG([
      ["Téléphone récent", 4, 60],
      ["Ordinateur portable, 16 Go de mémoire", 10, 100],
      ["Carte graphique grand public, 16 Go", 15, 450],
      ["Carte graphique haut de gamme, 32 Go (plusieurs milliers d'euros)", 30, 1800],
      ["Ordinateur à mémoire unifiée, 64 Go", 48, 400],
      ["Serveur avec une carte de centre de données, 80 Go", 76, 3300],
      ["Serveur à 8 cartes de centre de données, 640 Go", 600, 15000]
    ], [
      ["Recent smartphone", 4, 60],
      ["Laptop, 16 GB of memory", 10, 100],
      ["Consumer graphics card, 16 GB", 15, 450],
      ["High-end graphics card, 32 GB (several thousand euros)", 30, 1800],
      ["Unified memory computer, 64 GB", 48, 400],
      ["Server with one data centre card, 80 GB", 76, 3300],
      ["Server with 8 data centre cards, 640 GB", 600, 15000]
    ]);
    var state = { size: 70, bits: 4 };

    function segButtons(host, items, key) {
      return items.map(function (it) {
        var b = document.createElement("button");
        b.type = "button"; b.textContent = it[1];
        b.addEventListener("click", function () { state[key] = it[0]; render(); });
        host.appendChild(b);
        return { b: b, v: it[0] };
      });
    }
    var sizeBtns = segButtons(sizeHost, SIZES.map(function (s) { return [s, fr(s, 0)]; }), "size");
    var bitBtns = segButtons(bitsHost, BITS, "bits");

    var rows = HW.map(function (h) {
      var row = document.createElement("div"); row.className = "hwrow";
      var name = document.createElement("span"); name.className = "hwname"; name.textContent = h[0];
      var bar = document.createElement("span"); bar.className = "hwbar"; bar.setAttribute("aria-hidden", "true");
      var fill = document.createElement("i"); bar.appendChild(fill);
      var verdict = document.createElement("span"); verdict.className = "hwverdict";
      row.appendChild(name); row.appendChild(bar); row.appendChild(verdict);
      $("memhw").appendChild(row);
      return { h: h, row: row, fill: fill, verdict: verdict };
    });

    function render() {
      sizeBtns.forEach(function (x) { x.b.setAttribute("aria-pressed", String(x.v === state.size)); });
      bitBtns.forEach(function (x) { x.b.setAttribute("aria-pressed", String(x.v === state.bits)); });
      var weights = state.size * state.bits / 8, total = weights * 1.2;
      $("memweights").textContent = go(weights);
      $("memtotal").textContent = go(total);
      var first = -1;
      rows.forEach(function (r, i) {
        var cap = r.h[1], ok = total <= cap;
        if (ok && first < 0) first = i;
        r.row.classList.toggle("ok", ok);
        r.row.classList.toggle("ko", !ok);
        r.fill.style.width = Math.min(100, total / cap * 100) + "%";
        r.verdict.textContent = "";
        r.verdict.appendChild(document.createTextNode(ok ? LG("tient", "fits") : LG("ne tient pas (", "does not fit (") + fr(total / cap, total / cap >= 10 ? 0 : 1) + LG(" fois trop grand)", " times too large)")));
        if (ok) {
          var tps = r.h[2] / weights;
          var sp = document.createElement("span"); sp.className = "lvl-a";
          sp.textContent = ", " + (tps > 200 ? LG("plus de 200", "over 200") : "≈ " + fr(tps, tps < 10 ? 1 : 0)) + LG(" tokens/s au mieux", " tokens/s at best");
          r.verdict.appendChild(sp);
        }
        r.row.setAttribute("aria-label", r.h[0] + LG(" : ", ": ") + r.verdict.textContent);
      });
      var h;
      if (first >= 0 && first <= 1) h = LG("Un modèle de cette taille tourne sur un ordinateur ordinaire" + (first === 0 ? ", et même sur un téléphone" : "") + " : c'est le terrain de l'edge et du local.",
        "A model of this size runs on an ordinary computer" + (first === 0 ? ", and even on a smartphone" : "") + ": this is edge and local territory.");
      else if (first >= 2 && first <= 4) h = LG("Ce modèle demande une carte graphique ou une machine bien dotée en mémoire, mais reste à la portée d'un poste puissant ou d'un serveur d'organisation." + (first === 4 ? " Sur un ordinateur à mémoire unifiée, il tourne, mais lentement : la mémoire est grande, sa bande passante plus modeste." : ""),
        "This model needs a graphics card or a machine with plenty of memory, but is still within reach of a powerful workstation or an organisation's server." + (first === 4 ? " On a unified memory computer it runs, but slowly: the memory is large, its bandwidth more modest." : ""));
      else if (first >= 5) h = LG("Seuls des serveurs de centre de données peuvent le faire tourner : c'est le domaine des fournisseurs de cloud et des grands hébergeurs.", "Only data centre servers can run it: this is the domain of cloud providers and large hosting companies.");
      else h = LG("Même un serveur à huit cartes ne suffit pas : il faut répartir le modèle sur plusieurs serveurs. Seuls quelques acteurs disposent de telles infrastructures.", "Even a server with eight cards is not enough: the model has to be spread over several servers. Only a few players have such infrastructure.");
      if (state.bits === 1.58) h += LG(" Les modèles à 1,58 bit doivent être entraînés ainsi dès le départ : on ne les obtient pas en compressant un modèle existant.", " 1.58-bit models must be trained that way from the start: you cannot get one by compressing an existing model.");
      $("memhint").textContent = h;
    }
    render();
  })();

  /* =====================================================================
     2. EMPILER LES LEVIERS
     ===================================================================== */
  (function stackDemo() {
    var host = $("stacklist");
    if (!host) return;
    var LEVERS = LG([
      { f: 0.3, t: "Le mode « réflexion » seulement quand la demande le justifie", n: "réflexion ciblée" },
      { f: 0.25, t: "Routage : un petit modèle traite les 80 % de demandes simples, le grand modèle les autres", n: "routage" },
      { f: 0.5, t: "Quantification en 4 bits des modèles hébergés", n: "quantification" },
      { f: 0.5, t: "RAG : seulement les passages utiles dans le contexte, pas les documents entiers", n: "RAG ciblé" },
      { f: 0.7, t: "Cache : les questions déjà posées (30 %) ne sont pas recalculées", n: "cache" },
      { f: 0.7, t: "Réponses courtes par défaut, détaillées sur demande", n: "réponses courtes" }
    ], [
      { f: 0.3, t: "\u201cThinking\u201d mode only when the request justifies it", n: "targeted thinking" },
      { f: 0.25, t: "Routing: a small model handles the 80% of simple requests, the large model the rest", n: "routing" },
      { f: 0.5, t: "4-bit quantisation of the hosted models", n: "quantisation" },
      { f: 0.5, t: "RAG: only the useful passages in the context, not whole documents", n: "targeted RAG" },
      { f: 0.7, t: "Cache: questions already asked (30%) are not recomputed", n: "cache" },
      { f: 0.7, t: "Short answers by default, detailed on request", n: "short answers" }
    ]);
    var boxes = LEVERS.map(function (l, i) {
      var lab = document.createElement("label");
      var cb = document.createElement("input"); cb.type = "checkbox"; cb.id = "lev" + i;
      var sp = document.createElement("span");
      var b = document.createElement("b"); b.textContent = "× " + fr(l.f, 2) + " ";
      sp.appendChild(b); sp.appendChild(document.createTextNode(l.t));
      lab.appendChild(cb); lab.appendChild(sp);
      host.appendChild(lab);
      cb.addEventListener("change", render);
      return cb;
    });
    $("stackrebound").addEventListener("change", render);

    function render() {
      var v = 100, parts = ["100"], n = 0;
      boxes.forEach(function (cb, i) {
        if (cb.checked) { v *= LEVERS[i].f; parts.push(fr(LEVERS[i].f, 2)); n++; }
      });
      var reb = $("stackrebound").checked;
      if (reb) { v *= 10; parts.push("10"); }
      var shown = v >= 10 ? fr(v, 0) : fr(v, v >= 1 ? 1 : 2);
      $("stackval").textContent = shown;
      var div = 100 / v;
      $("stackdiv").textContent = div >= 1 ? "÷ " + fr(div, div >= 10 ? 0 : 1) : "× " + fr(1 / div, 1);
      $("stackdiv").nextElementSibling.textContent = div >= 1 ? LG("facture divisée par", "bill divided by") : LG("facture multipliée par", "bill multiplied by");
      $("stackbar").style.width = Math.min(100, v) + "%";
      $("stackbar").parentNode.classList.toggle("over", v > 100);
      $("stackcalc").textContent = parts.length > 1 ? parts.join(" × ") + " = " + shown : "";
      var h;
      if (reb && n === 0) h = LG("Sans aucun levier, dix fois plus d'usage, c'est dix fois plus de calcul et une facture dix fois plus lourde. Cochez des leviers pour voir ce qu'ils compensent.", "With no lever at all, ten times more usage means ten times more computation and a bill ten times higher. Tick some levers to see what they offset.");
      else if (reb && v > 100) h = LG("L'effet rebond a plus qu'annulé les gains : la facture dépasse son niveau de départ. La sobriété se joue aussi sur les usages, pas seulement sur la technique.", "The rebound effect has more than cancelled the gains: the bill is above its starting level. Sobriety is also about usage, not only about technology.");
      else if (reb && v >= 50) h = LG("L'effet rebond a mangé l'essentiel des gains : la sobriété se joue aussi sur les usages, pas seulement sur la technique.", "The rebound effect has eaten most of the gains: sobriety is also about usage, not only about technology.");
      else if (reb) h = LG("Même avec dix fois plus d'usage, les leviers gardent la facture sous son niveau de départ. Sans eux, elle aurait été multipliée par dix.", "Even with ten times more usage, the levers keep the bill below its starting level. Without them, it would have been multiplied by ten.");
      else if (n === 0) h = LG("Point de départ : chaque demande, même triviale, mobilise le plus gros modèle, avec son mode « réflexion ».", "Starting point: every request, even a trivial one, uses the largest model, with its \u201cthinking\u201d mode.");
      else if (div < 10) h = LG("Un premier gain. Continuez : les leviers se multiplient.", "A first gain. Keep going: the levers multiply.");
      else if (div < 100) h = LG("La facture est divisée par plus de dix, sans changer de service rendu pour la plupart des demandes. Vérifiez la qualité sur de vrais cas.", "The bill is divided by more than ten, with no change in the service for most requests. Check the quality on real cases.");
      else h = LG("Plus de cent fois moins de calcul. Chaque levier reste à valider : la qualité des réponses doit être mesurée avant et après.", "More than a hundred times less computation. Each lever still needs validating: answer quality must be measured before and after.");
      $("stackhint").textContent = h;
    }
    render();
  })();
})();
