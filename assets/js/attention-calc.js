/* Module 05 (niveau Approfondi) : le calcul de l'attention, pas à pas.
   Vecteurs de dimension 4 choisis à la main. Dimensions indicatives :
   personne, action, liaison, déterminant. */
(function () {
  "use strict";
  var LG = window.IACourse ? IACourse.L : function (f) { return f; };
  var PC = LG(" %", "%");
  function dc(s) { return LG(s.replace(".", ","), s); }
  // Mots affichés en anglais (les clés internes restent celles du français)
  var LAB = LG({}, { "Le": "The", "tousse": "coughs", "car": "because", "il": "she" });
  function lab(w) { return LAB[w] || w; }
  function $(id) { return document.getElementById(id); }
  var body = $("acbody");
  if (!body) return;
  var WORDS = ["Le", "patient", "tousse", "car", "il"];
  var K = {
    "Le": [0, 0, 0, 2], "patient": [2, 0.2, 0, 0.5], "tousse": [0.3, 2, 0, 0],
    "car": [0, 0.3, 2, 0], "il": [1.2, 0, 0.3, 0.2]
  };
  var Q = {
    "Le": [0.2, 0, 0, 0.5], "patient": [0.3, 1.2, 0, 1], "tousse": [1.5, 0.5, 0, 0],
    "car": [0, 1.5, 0.5, 0], "il": [2, 0.4, 0, 0]
  };
  var HINTS = LG({
    "il": "La requête de « il » cherche une personne : elle rencontre surtout la clé de « patient ». La nouvelle représentation de « il » sera majoritairement faite de celle de « patient » : le pronom est résolu.",
    "tousse": "Le verbe cherche son sujet : « patient » et « il » obtiennent les plus forts poids.",
    "patient": "Le nom regarde ce qui le détermine et ce qu'il fait : son attention se partage entre « Le » et « tousse ».",
    "car": "La conjonction relie deux actions : elle regarde surtout le verbe « tousse ».",
    "Le": "Une requête peu marquée produit des scores proches : l'attention se disperse sur toute la phrase."
  }, {
    "il": "The query of “she” is looking for a person: it mostly meets the key of “patient”. The new representation of “she” will mostly be made of that of “patient”: the pronoun is resolved.",
    "tousse": "The verb looks for its subject: “patient” and “she” get the highest weights.",
    "patient": "The noun looks at what determines it and what it does: its attention is shared between “The” and “coughs”.",
    "car": "The conjunction links two actions: it looks mostly at the verb “coughs”.",
    "Le": "A weakly marked query produces similar scores: attention is spread over the whole sentence."
  });
  var cur = "il";
  function f(v, n) { return (v < 0 ? "−" : "") + dc(Math.abs(v).toFixed(n)); }
  function vec(a) { return "(" + a.map(function (x) { return f(x, 1).replace(/[.,]0$/, ""); }).join(LG(" ; ", ", ")) + ")"; }
  function dot(a, b) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }

  var seg = $("acword");
  WORDS.forEach(function (w) {
    var b = document.createElement("button");
    b.type = "button"; b.textContent = LG("« " + w + " »", "“" + lab(w) + "”");
    b.setAttribute("aria-pressed", String(w === cur));
    b.addEventListener("click", function () {
      cur = w;
      seg.querySelectorAll("button").forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
      render();
    });
    seg.appendChild(b);
  });
  $("acscale").addEventListener("change", render);

  function render() {
    var scale = $("acscale").checked ? 2 : 1, q = Q[cur];
    var sc = WORDS.map(function (w) { return dot(q, K[w]); });
    var sd = sc.map(function (s) { return s / scale; });
    var mx = Math.max.apply(null, sd);
    var ex = sd.map(function (s) { return Math.exp(s - mx); });
    var sum = ex.reduce(function (a, b) { return a + b; }, 0);
    var at = ex.map(function (e) { return e / sum; });
    body.textContent = "";
    var cap = document.createElement("tr");
    var td0 = document.createElement("td");
    td0.colSpan = 5;
    td0.textContent = LG("Requête de « " + cur + " » : Q = ", "Query of “" + lab(cur) + "”: Q = ") + vec(q);
    td0.style.fontWeight = "600";
    cap.appendChild(td0);
    body.appendChild(cap);
    WORDS.forEach(function (w, j) {
      var tr = document.createElement("tr");
      if (w === cur) tr.className = "self";
      [lab(w), vec(K[w]), f(sc[j], 2), f(sd[j], 2)].forEach(function (t) {
        var td = document.createElement("td"); td.textContent = t; tr.appendChild(td);
      });
      var td = document.createElement("td"), bar = document.createElement("span");
      bar.className = "acbar"; bar.style.width = Math.round(at[j] * 120) + "px";
      td.appendChild(bar);
      td.appendChild(document.createTextNode(Math.round(at[j] * 100) + PC));
      tr.appendChild(td);
      body.appendChild(tr);
    });
    var h = HINTS[cur];
    h += scale === 1
      ? LG(" Sans la division par √d, les écarts entre scores sont deux fois plus grands : le softmax devient plus tranché. Avec des vecteurs de dimension 1 000 ou plus, les scores seraient énormes et l'attention se figerait sur un seul mot, ce qui gêne l'apprentissage.",
          " Without dividing by √d, the gaps between scores are twice as large: the softmax becomes sharper. With vectors of dimension 1,000 or more, the scores would be huge and attention would freeze on a single word, which hampers learning.")
      : LG(" La nouvelle représentation de « " + cur + " » est la somme des vecteurs valeurs V des cinq mots, pondérée par ces pourcentages.",
          " The new representation of “" + lab(cur) + "” is the sum of the value vectors V of the five words, weighted by these percentages.");
    $("achint").textContent = h;
  }
  render();
})();
