/* Module 05 : démos complémentaires :
   1. Réseaux auto-organisés : carte de Kohonen (SOM) et gaz neuronal croissant (GNG)
      sur un panier de fruits fictif (diamètre, poids, couleur), sans étiquette.
   2. Reservoir computing : un réservoir récurrent aléatoire figé, seule la sortie est apprise,
      prédit une courbe de pression artérielle fictive.
   Données entièrement fictives, tout est calculé dans le navigateur. */
(function () {
  "use strict";
  var LG = window.IACourse ? IACourse.L : function (f) { return f; };
  var PC = LG(" %", "%");
  function dc(s) { return LG(s.replace(".", ","), s); }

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
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(w * H / W * dpr);
      ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
      draw();
    }
    if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas); else window.addEventListener("resize", resize);
    return { ctx: ctx, resize: resize };
  }
  function $(id) { return document.getElementById(id); }
  var INK = "#17233b";

  /* =====================================================================
     1. SOM et GNG
     ===================================================================== */
  (function selfOrgDemo() {
    var plot = $("sominplot");
    if (!plot) return;

    // Couleur du fruit : 0 rouge → 0,33 orange → 0,6 jaune → 0,8 vert → 1 brun
    var STOPS = [[0, [192, 41, 43]], [0.33, [230, 126, 34]], [0.6, [236, 196, 15]], [0.8, [124, 179, 66]], [1, [125, 96, 60]]];
    function palette(c, a) {
      c = Math.max(0, Math.min(1, c));
      for (var i = 1; i < STOPS.length; i++) {
        if (c <= STOPS[i][0]) {
          var t = (c - STOPS[i - 1][0]) / (STOPS[i][0] - STOPS[i - 1][0]), A = STOPS[i - 1][1], B = STOPS[i][1];
          return "rgba(" + [0, 1, 2].map(function (k) { return Math.round(A[k] + t * (B[k] - A[k])); }).join(",") + "," + (a == null ? 1 : a) + ")";
        }
      }
      return "rgb(125,96,60)";
    }

    // Panier fictif : nom, abréviation, diamètre (cm) moy/σ, poids (g) moy/σ, couleur moy/σ
    var FRUITS = [
      [LG("Cerises", "Cherries"), LG("Cer", "Che"), 2.2, .3, 9, 2, .03, .02],
      [LG("Abricots", "Apricots"), LG("Abr", "Apr"), 4.5, .4, 45, 7, .33, .03],
      ["Kiwis", "Kiw", 5.5, .4, 80, 10, .95, .02],
      [LG("Pommes", "Apples"), LG("Pom", "App"), 7.5, .5, 170, 20, .78, .03],
      ["Oranges", "Ora", 7.8, .5, 190, 20, .36, .03],
      [LG("Pamplemousses", "Grapefruits"), LG("Pam", "Gra"), 11, .7, 380, 40, .6, .03]
    ];
    var DMAX = 12, PMAX = 450;
    var DATA = [];
    (function () {
      var r = rng(5);
      FRUITS.forEach(function (f, k) {
        for (var i = 0; i < 40; i++) {
          var d = Math.max(1, f[2] + f[3] * gauss(r)), p = Math.max(3, f[4] + f[5] * gauss(r));
          var c = Math.min(1, Math.max(0, f[6] + f[7] * gauss(r)));
          DATA.push({ k: k, d: d, p: p, c: c, x: [d / DMAX, p / PMAX, c] });
        }
      });
    })();
    function d2(a, b) { var s = 0; for (var i = 0; i < 3; i++) { var t = a[i] - b[i]; s += t * t; } return s; }

    var S = { algo: "som", running: false, revealed: false, seen: 0, R: rng(11) };

    /* --- SOM : grille 8 × 8 --- */
    var G = 8, SOM_T = 4000;
    function somInit() {
      S.som = [];
      var r = rng(21);
      for (var i = 0; i < G; i++) for (var j = 0; j < G; j++) {
        S.som.push({ i: i, j: j, w: [0.5 + 0.02 * gauss(r), 0.4 + 0.02 * gauss(r), 0.5 + 0.02 * gauss(r)] });
      }
    }
    function somStep(x) {
      var t = Math.min(S.seen / SOM_T, 1);
      var sigma = 3.5 * Math.pow(0.6 / 3.5, t), lr = 0.5 * Math.pow(0.02 / 0.5, t);
      var best = 0, bd = 1e9;
      S.som.forEach(function (n, q) { var d = d2(n.w, x); if (d < bd) { bd = d; best = q; } });
      var b = S.som[best];
      S.som.forEach(function (n) {
        var g2 = (n.i - b.i) * (n.i - b.i) + (n.j - b.j) * (n.j - b.j);
        var h = Math.exp(-g2 / (2 * sigma * sigma));
        if (h < 1e-3) return;
        for (var k = 0; k < 3; k++) n.w[k] += lr * h * (x[k] - n.w[k]);
      });
    }
    function somBMU(x) {
      var best = 0, bd = 1e9;
      S.som.forEach(function (n, q) { var d = d2(n.w, x); if (d < bd) { bd = d; best = q; } });
      return { q: best, d: bd };
    }

    /* --- GNG (Fritzke, 1995) --- */
    var GNG_T = 8000, LAMBDA = 100, AMAX = 50, MAXN = 40;
    function gngInit() {
      S.nodes = [{ w: DATA[0].x.slice(), e: 0 }, { w: DATA[100].x.slice(), e: 0 }];
      S.edges = [];
    }
    function gngStep(x, t) {
      var nodes = S.nodes, s1 = -1, s2 = -1, b1 = 1e9, b2 = 1e9;
      nodes.forEach(function (n, i) {
        var d = d2(n.w, x);
        if (d < b1) { b2 = b1; s2 = s1; b1 = d; s1 = i; } else if (d < b2) { b2 = d; s2 = i; }
      });
      S.edges.forEach(function (e) { if (e.a === s1 || e.b === s1) e.age++; });
      nodes[s1].e += b1;
      for (var k = 0; k < 3; k++) nodes[s1].w[k] += 0.05 * (x[k] - nodes[s1].w[k]);
      S.edges.forEach(function (e) {
        if (e.a === s1 || e.b === s1) {
          var o = e.a === s1 ? e.b : e.a;
          for (var k = 0; k < 3; k++) nodes[o].w[k] += 0.006 * (x[k] - nodes[o].w[k]);
        }
      });
      var found = null;
      S.edges.forEach(function (e) { if ((e.a === s1 && e.b === s2) || (e.a === s2 && e.b === s1)) found = e; });
      if (found) found.age = 0; else S.edges.push({ a: s1, b: s2, age: 0 });
      S.edges = S.edges.filter(function (e) { return e.age <= AMAX; });
      // neurones devenus isolés : supprimés
      var deg = nodes.map(function () { return 0; });
      S.edges.forEach(function (e) { deg[e.a]++; deg[e.b]++; });
      for (var j = nodes.length - 1; j >= 0; j--) {
        if (deg[j] === 0 && nodes.length > 2) {
          nodes.splice(j, 1);
          S.edges.forEach(function (e) { if (e.a > j) e.a--; if (e.b > j) e.b--; });
        }
      }
      // tous les LAMBDA exemples : un neurone de plus, là où l'erreur cumulée est la plus forte
      if (t % LAMBDA === 0 && nodes.length < MAXN) {
        var q = 0;
        nodes.forEach(function (n, i) { if (n.e > nodes[q].e) q = i; });
        var f = -1, fe = -1;
        S.edges.forEach(function (e) {
          if (e.a === q || e.b === q) { var o = e.a === q ? e.b : e.a; if (nodes[o].e > fe) { fe = nodes[o].e; f = o; } }
        });
        if (f >= 0) {
          nodes.push({ w: nodes[q].w.map(function (v, i) { return (v + nodes[f].w[i]) / 2; }), e: 0 });
          var nr = nodes.length - 1;
          S.edges = S.edges.filter(function (e) { return !((e.a === q && e.b === f) || (e.a === f && e.b === q)); });
          S.edges.push({ a: q, b: nr, age: 0 }, { a: f, b: nr, age: 0 });
          nodes[q].e *= 0.5; nodes[f].e *= 0.5; nodes[nr].e = nodes[q].e;
        }
      }
      nodes.forEach(function (n) { n.e *= 0.995; });
    }
    function gngGroups() {
      var par = S.nodes.map(function (_, i) { return i; });
      function fd(i) { while (par[i] !== i) i = par[i] = par[par[i]]; return i; }
      S.edges.forEach(function (e) { par[fd(e.a)] = fd(e.b); });
      var map = {}, groups = [];
      S.nodes.forEach(function (n, i) {
        var r = fd(i);
        if (!(r in map)) { map[r] = groups.length; groups.push({ nodes: [], fruits: [] }); }
        groups[map[r]].nodes.push(i);
      });
      // chaque fruit est rattaché au groupe de son neurone le plus proche
      var nodeGroup = S.nodes.map(function (_, i) { return map[fd(i)]; });
      DATA.forEach(function (p) {
        var best = 0, bd = 1e9;
        S.nodes.forEach(function (n, i) { var d = d2(n.w, p.x); if (d < bd) { bd = d; best = i; } });
        groups[nodeGroup[best]].fruits.push(p);
      });
      return groups.filter(function (g) { return g.fruits.length > 0; });
    }

    /* --- Boucle d'apprentissage --- */
    function total() { return S.algo === "som" ? SOM_T : GNG_T; }
    function learn(n) {
      for (var i = 0; i < n; i++) {
        var x = DATA[Math.floor(S.R() * DATA.length)].x;
        S.seen++;
        if (S.algo === "som") somStep(x); else gngStep(x, S.seen);
      }
    }
    function reset() {
      S.running = false; S.seen = 0; S.R = rng(11); S.revealed = false;
      somInit(); gngInit();
      render();
    }
    var raf = null;
    function loop() {
      if (!S.running) { raf = null; return; }
      learn(S.algo === "som" ? 15 : 30);
      if (S.seen >= total()) S.running = false;
      render();
      raf = requestAnimationFrame(loop);
    }

    /* --- Dessin --- */
    var W = 440, H = 440, M = { l: 46, r: 12, t: 14, b: 40 };
    function px(d) { return M.l + (W - M.l - M.r) * d / 13; }
    function py(p) { return H - M.b - (H - M.t - M.b) * p / 480; }
    function wx(w) { return px(w[0] * DMAX); }
    function wy(w) { return py(w[1] * PMAX); }

    var vin = hidpi(plot, W, H, drawIn);
    function drawIn() {
      var ctx = vin.ctx;
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = "#e3ded3"; ctx.lineWidth = 1; ctx.fillStyle = "#5b6472";
      ctx.font = "11px system-ui, sans-serif"; ctx.textAlign = "center";
      for (var d = 0; d <= 12; d += 2) {
        ctx.beginPath(); ctx.moveTo(px(d), M.t); ctx.lineTo(px(d), H - M.b); ctx.stroke();
        ctx.fillText(d, px(d), H - M.b + 14);
      }
      ctx.textAlign = "right";
      for (var p = 0; p <= 400; p += 100) {
        ctx.beginPath(); ctx.moveTo(M.l, py(p)); ctx.lineTo(W - M.r, py(p)); ctx.stroke();
        ctx.fillText(p, M.l - 6, py(p) + 4);
      }
      ctx.textAlign = "center"; ctx.font = "600 12px system-ui, sans-serif"; ctx.fillStyle = INK;
      ctx.fillText(LG("diamètre (cm)", "diameter (cm)"), (M.l + W - M.r) / 2, H - 8);
      ctx.save(); ctx.translate(13, (M.t + H - M.b) / 2); ctx.rotate(-Math.PI / 2); ctx.fillText(LG("poids (g)", "weight (g)"), 0, 0); ctx.restore();

      DATA.forEach(function (q) {
        ctx.fillStyle = palette(q.c, 0.75);
        ctx.beginPath(); ctx.arc(px(q.d), py(q.p), 3.6, 0, 2 * Math.PI); ctx.fill();
      });

      if (S.algo === "som") {
        ctx.strokeStyle = "rgba(23,35,59,.55)"; ctx.lineWidth = 1.2;
        S.som.forEach(function (n) {
          S.som.forEach(function (m) {
            if ((m.i === n.i + 1 && m.j === n.j) || (m.j === n.j + 1 && m.i === n.i)) {
              ctx.beginPath(); ctx.moveTo(wx(n.w), wy(n.w)); ctx.lineTo(wx(m.w), wy(m.w)); ctx.stroke();
            }
          });
        });
        S.som.forEach(function (n) {
          ctx.fillStyle = palette(n.w[2]); ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.arc(wx(n.w), wy(n.w), 3.4, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
        });
      } else {
        ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
        S.edges.forEach(function (e) {
          var a = S.nodes[e.a].w, b = S.nodes[e.b].w;
          ctx.beginPath(); ctx.moveTo(wx(a), wy(a)); ctx.lineTo(wx(b), wy(b)); ctx.stroke();
        });
        S.nodes.forEach(function (n) {
          ctx.fillStyle = palette(n.w[2]); ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(wx(n.w), wy(n.w), 5, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
        });
      }

      if (S.revealed) {
        ctx.font = "700 12px system-ui, sans-serif";
        FRUITS.forEach(function (f, k) {
          var pts = DATA.filter(function (q) { return q.k === k; });
          var cx = pts.reduce(function (a, q) { return a + q.d; }, 0) / pts.length;
          var cy = pts.reduce(function (a, q) { return a + q.p; }, 0) / pts.length;
          var x = px(cx), y = py(cy) - (k === 3 ? 30 : k === 4 ? -30 : 18);
          var w = ctx.measureText(f[0]).width + 10;
          ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.fillRect(x - w / 2, y - 12, w, 17);
          ctx.fillStyle = INK; ctx.textAlign = "center"; ctx.fillText(f[0], x, y + 1);
        });
      }
    }

    var map = $("sommap"), MW = 240;
    var vmap = hidpi(map, MW, MW, drawMap);
    function drawMap() {
      var ctx = vmap.ctx;
      ctx.clearRect(0, 0, MW, MW);
      if (S.algo !== "som") return;
      var cs = MW / G, hits = S.som.map(function () { return []; });
      DATA.forEach(function (q) { hits[somBMU(q.x).q].push(q.k); });
      S.som.forEach(function (n, idx) {
        ctx.fillStyle = palette(n.w[2], hits[idx].length ? 1 : 0.3);
        ctx.fillRect(n.j * cs, n.i * cs, cs, cs);
      });
      // frontières : plus deux neurones voisins sont éloignés, plus le trait est épais
      ctx.strokeStyle = INK; ctx.lineCap = "round";
      S.som.forEach(function (n) {
        S.som.forEach(function (m) {
          var right = m.i === n.i && m.j === n.j + 1, down = m.j === n.j && m.i === n.i + 1;
          if (!right && !down) return;
          var dist = Math.sqrt(d2(n.w, m.w)), lw = Math.min(6, dist * 22);
          if (lw < 0.6) return;
          ctx.lineWidth = lw;
          ctx.beginPath();
          if (right) { ctx.moveTo((n.j + 1) * cs, n.i * cs + 2); ctx.lineTo((n.j + 1) * cs, (n.i + 1) * cs - 2); }
          else { ctx.moveTo(n.j * cs + 2, (n.i + 1) * cs); ctx.lineTo((n.j + 1) * cs - 2, (n.i + 1) * cs); }
          ctx.stroke();
        });
      });
      if (S.revealed) {
        ctx.font = "700 10px system-ui, sans-serif"; ctx.textAlign = "center";
        S.som.forEach(function (n, idx) {
          if (!hits[idx].length) return;
          var cnt = {}; hits[idx].forEach(function (k) { cnt[k] = (cnt[k] || 0) + 1; });
          var k = +Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; })[0];
          ctx.fillStyle = "rgba(255,255,255,.85)";
          ctx.fillRect(n.j * cs + 3, n.i * cs + cs / 2 - 7, cs - 6, 13);
          ctx.fillStyle = INK; ctx.fillText(FRUITS[k][1], n.j * cs + cs / 2, n.i * cs + cs / 2 + 3);
        });
      }
    }

    function describe(g) {
      var n = g.fruits.length;
      var d = g.fruits.reduce(function (a, q) { return a + q.d; }, 0) / n;
      var p = g.fruits.reduce(function (a, q) { return a + q.p; }, 0) / n;
      var c = g.fruits.reduce(function (a, q) { return a + q.c; }, 0) / n;
      var col = c < 0.17 ? LG("rouge", "red") : c < 0.47 ? "orange" : c < 0.7 ? LG("jaune", "yellow") : c < 0.88 ? LG("vert", "green") : LG("brun", "brown");
      return { n: n, d: d, p: p, c: c, txt: LG("environ ", "about ") + dc(d.toFixed(1)) + " cm, " + Math.round(p) + " g, " + col };
    }
    function renderGroups() {
      var host = $("gnglist");
      host.textContent = "";
      if (S.algo !== "gng") return;
      var groups = gngGroups().map(function (g) { var x = describe(g); x.g = g; return x; }).sort(function (a, b) { return a.d - b.d; });
      groups.forEach(function (x, i) {
        var row = document.createElement("div");
        row.className = "grp";
        var dot = document.createElement("i");
        dot.style.background = palette(x.c);
        var t = document.createElement("span");
        var label = LG("Groupe ", "Group ") + (i + 1) + LG(" : ", ": ") + x.n + " fruits, " + x.txt;
        if (S.revealed) {
          var cnt = {}; x.g.fruits.forEach(function (q) { cnt[q.k] = (cnt[q.k] || 0) + 1; });
          var ks = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; });
          label += LG(" : ", ": ") + ks.map(function (k) { return FRUITS[k][0].toLowerCase() + (ks.length > 1 ? " (" + cnt[k] + ")" : ""); }).join(", ");
        }
        t.textContent = label;
        row.appendChild(dot); row.appendChild(t);
        host.appendChild(row);
      });
      return groups.length;
    }

    function render() {
      drawIn(); drawMap();
      var ng = renderGroups();
      $("somseen").textContent = S.seen;
      $("somneurons").textContent = S.algo === "som" ? G * G : S.nodes.length;
      $("somthird").textContent = S.algo === "som"
        ? (function () { var e = 0; DATA.forEach(function (q) { e += Math.sqrt(somBMU(q.x).d); }); return dc((e / DATA.length).toFixed(3)); })()
        : ng;
      $("somthirdlbl").textContent = S.algo === "som" ? LG("écart moyen fruit ↔ neurone le plus proche", "average gap fruit ↔ nearest neuron") : LG("groupes séparés trouvés", "separate groups found");
      $("sommapwrap").hidden = S.algo !== "som";
      $("gnglist").hidden = S.algo !== "gng";
      $("somplay").textContent = S.running ? "❚❚ Pause" : (S.seen >= total() ? LG("▶ Continuer", "▶ Continue") : LG("▶ Apprendre", "▶ Learn"));
      $("somreveal").textContent = S.revealed ? LG("Masquer les fruits", "Hide the fruits") : LG("Révéler les vrais fruits", "Reveal the real fruits");
      var h;
      if (S.algo === "som") {
        if (S.seen === 0) h = LG("Les 64 neurones de la carte partent tous du même point. Lancez l'apprentissage : à chaque fruit présenté, le neurone le plus proche et ses voisins sur la carte se rapprochent de lui.",
          "The 64 neurons of the map all start from the same point. Start learning: for each fruit shown, the nearest neuron and its neighbours on the map move closer to it.");
        else if (S.seen < SOM_T) h = LG("La carte se déplie : au début, chaque fruit entraîne une large zone de la carte, puis le voisinage se resserre pour affiner les détails.",
          "The map unfolds: at first, each fruit pulls a large area of the map along, then the neighbourhood narrows to refine the details.");
        else h = LG("La carte s'est dépliée sur les données. Sur la carte 8 × 8, chaque case est un neurone : les zones de même couleur regroupent des fruits semblables et les traits épais marquent les frontières. Les cases pâles ne représentent aucun fruit : elles tombent entre deux groupes.",
          "The map has unfolded over the data. On the 8 × 8 map, each square is a neuron: areas of the same colour group similar fruits and the thick lines mark the boundaries. Pale squares represent no fruit: they fall between two groups.");
      } else {
        if (S.seen === 0) h = LG("Le gaz démarre avec 2 neurones. Tous les 100 fruits, il en ajoute un là où l'erreur est la plus grande, et il supprime les liens qui ne servent plus.",
          "The gas starts with 2 neurons. Every 100 fruits, it adds one where the error is largest, and it removes links that are no longer used.");
        else if (S.seen < GNG_T) h = LG("Le réseau grandit et se déchire là où il n'y a pas de données : chaque morceau resté connecté forme un groupe.",
          "The network grows and tears apart where there is no data: each piece that stays connected forms a group.");
        else h = LG("Le réseau a trouvé " + ng + " groupes sans qu'on lui donne ce nombre, contrairement aux k-moyennes du module 02 où il faut choisir k à l'avance.",
          "The network found " + ng + " groups without being given that number, unlike the k-means in module 02 where k has to be chosen in advance.");
      }
      if (S.revealed && S.seen > 0) h += LG(" Les vrais fruits sont maintenant affichés : le réseau ne les a jamais vus, comparez-les aux groupes qu'il a formés.",
        " The real fruits are now shown: the network never saw them, so compare them with the groups it formed.");
      $("somhint").textContent = h;
    }

    $("somplay").addEventListener("click", function () {
      S.running = !S.running;
      if (S.running && raf == null) raf = requestAnimationFrame(loop);
      render();
    });
    $("somstep").addEventListener("click", function () { learn(500); render(); });
    $("somreset").addEventListener("click", reset);
    $("somreveal").addEventListener("click", function () { S.revealed = !S.revealed; render(); });
    document.querySelectorAll("#somalgo button").forEach(function (b) {
      b.addEventListener("click", function () {
        document.querySelectorAll("#somalgo button").forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
        S.algo = b.getAttribute("data-a");
        reset();
      });
    });
    reset();
  })();

  /* =====================================================================
     2. RESERVOIR COMPUTING
     ===================================================================== */
  (function reservoirDemo() {
    var canvas = $("rcplot");
    if (!canvas) return;
    var T = 3000, TR0 = 200, TR1 = 2000, DT = 20; // 1 pas = 20 ms

    // Courbe de pression artérielle fictive : montée systolique, onde dicrote, rythme lentement variable
    var U = (function () {
      var r = rng(7), s = new Array(T).fill(0), t = 20;
      while (t < T + 50) {
        var rr = 40 + 4 * Math.sin(t / 150) + 0.3 * gauss(r);
        [[0, 1, 3], [6, 0.55, 4], [14, 0.35, 3]].forEach(function (w) {
          for (var k = -30; k <= 30; k++) {
            var i = Math.round(t + w[0] + k);
            if (i >= 0 && i < T) s[i] += w[1] * Math.exp(-k * k / (2 * w[2] * w[2]));
          }
        });
        t += rr;
      }
      for (var i = 0; i < T; i++) s[i] += 0.01 * gauss(r);
      return s;
    })();

    var S = { n: 100, h: 10, seed: 3 };

    function buildReservoir() {
      var N = S.n, r = rng(S.seed * 1000 + N), rows = [], win = [], links = 0;
      for (var i = 0; i < N; i++) {
        win.push(r() * 2 - 1);
        var row = [];
        for (var j = 0; j < N; j++) if (r() < 0.1) { row.push([j, gauss(r)]); links++; }
        rows.push(row);
      }
      // mise à l'échelle : rayon spectral 1,1 (estimé par la méthode de la puissance)
      var v = new Array(N).fill(1), lam = 1;
      for (var it = 0; it < 60; it++) {
        var nv = rows.map(function (row) { var s = 0; row.forEach(function (c) { s += c[1] * v[c[0]]; }); return s; });
        var nn = Math.sqrt(nv.reduce(function (a, b) { return a + b * b; }, 0)) || 1;
        var vn = Math.sqrt(v.reduce(function (a, b) { return a + b * b; }, 0)) || 1;
        lam = nn / vn; v = nv.map(function (x) { return x / nn; });
      }
      var sc = 1.1 / (lam || 1);
      rows.forEach(function (row) { row.forEach(function (c) { c[1] *= sc; }); });
      // on fait tourner le réservoir sur tout le signal (taux de fuite 0,5)
      var x = new Float64Array(N), X = [];
      for (var t = 0; t < T; t++) {
        var nx = new Float64Array(N + 1);
        for (var i2 = 0; i2 < N; i2++) {
          var s = win[i2] * U[t];
          var row2 = rows[i2];
          for (var k = 0; k < row2.length; k++) s += row2[k][1] * x[row2[k][0]];
          nx[i2] = 0.5 * x[i2] + 0.5 * Math.tanh(s);
        }
        nx[N] = 1;
        x = nx.subarray(0, N);
        X.push(nx);
      }
      S.X = X; S.links = links;
    }

    function solve(A, b) {
      var n = b.length;
      for (var i = 0; i < n; i++) {
        var p = i;
        for (var j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j;
        var tA = A[i]; A[i] = A[p]; A[p] = tA; var tb = b[i]; b[i] = b[p]; b[p] = tb;
        for (var j2 = i + 1; j2 < n; j2++) {
          var f = A[j2][i] / A[i][i];
          if (!f) continue;
          for (var k = i; k < n; k++) A[j2][k] -= f * A[i][k];
          b[j2] -= f * b[i];
        }
      }
      var x = new Array(n);
      for (var i2 = n - 1; i2 >= 0; i2--) {
        var s = b[i2];
        for (var k2 = i2 + 1; k2 < n; k2++) s -= A[i2][k2] * x[k2];
        x[i2] = s / A[i2][i2];
      }
      return x;
    }

    // Seule étape d'apprentissage : régression linéaire (ridge) des états du réservoir vers le signal futur
    function trainReadout() {
      var M = S.n + 1, h = S.h, A = [], b = new Array(M).fill(0), X = S.X;
      for (var i = 0; i < M; i++) A.push(new Float64Array(M));
      for (var t = TR0; t < TR1; t++) {
        var f = X[t], y = U[t + h];
        for (var i2 = 0; i2 < M; i2++) {
          var fi = f[i2];
          if (!fi) continue;
          b[i2] += fi * y;
          var Ai = A[i2];
          for (var j = 0; j < M; j++) Ai[j] += fi * f[j];
        }
      }
      for (var d = 0; d < M; d++) A[d][d] += 1e-7 * (TR1 - TR0);
      var w = solve(A, b);
      S.pred = new Array(T).fill(null);
      var se = 0, sv = 0, m = 0, n = 0;
      for (var t2 = TR1; t2 < T - h; t2++) { m += U[t2 + h]; n++; }
      m /= n;
      for (var t3 = TR1; t3 < T - h; t3++) {
        var p = 0, ft = X[t3];
        for (var k = 0; k < M; k++) p += w[k] * ft[k];
        S.pred[t3 + h] = p;
        se += (p - U[t3 + h]) * (p - U[t3 + h]); sv += (U[t3 + h] - m) * (U[t3 + h] - m);
      }
      S.r2 = Math.max(0, 1 - se / sv);
      // Repère naïf : prédire que la valeur future sera égale à la valeur actuelle
      var sp = 0;
      for (var t4 = TR1; t4 < T - h; t4++) sp += (U[t4] - U[t4 + h]) * (U[t4] - U[t4 + h]);
      S.base = Math.max(0, 1 - sp / sv);
    }

    var W = 560, H = 330, X0 = 10, X1 = 550, VIEW0 = 2300, VIEW1 = 2700;
    function tx(t) { return X0 + (X1 - X0) * (t - VIEW0) / (VIEW1 - VIEW0); }
    var view = hidpi(canvas, W, H, draw);
    function draw() {
      var ctx = view.ctx;
      ctx.clearRect(0, 0, W, H);
      if (!S.X) return;
      ctx.font = "600 12px system-ui, sans-serif"; ctx.textAlign = "left"; ctx.fillStyle = INK;
      ctx.fillText(LG("Quelques neurones du réservoir (aléatoires, jamais entraînés)", "A few reservoir neurons (random, never trained)"), X0, 14);
      var cols = ["#0f7c78", "#5b7fa6", "#b8891c", "#8a5a9e", "#d9663f"];
      for (var k = 0; k < 5; k++) {
        var idx = Math.floor((k + 0.5) * S.n / 5), y0 = 30 + k * 18;
        ctx.strokeStyle = cols[k]; ctx.globalAlpha = 0.85; ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (var t = VIEW0; t <= VIEW1; t++) {
          var y = y0 - 14 * S.X[t][idx];
          if (t === VIEW0) ctx.moveTo(tx(t), y); else ctx.lineTo(tx(t), y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      var B0 = 140, B1 = 318;
      ctx.fillStyle = INK; ctx.fillText(LG("Signal réel et prédiction, " + S.h * DT + " ms à l'avance (période de test)", "Real signal and prediction, " + S.h * DT + " ms ahead (test period)"), X0, B0 - 8);
      ctx.fillStyle = "#f6f3ec"; ctx.fillRect(X0, B0, X1 - X0, B1 - B0);
      function sy(v) { return B1 - 12 - (B1 - B0 - 24) * (v + 0.15) / 1.35; }
      ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath();
      for (var t2 = VIEW0; t2 <= VIEW1; t2++) { if (t2 === VIEW0) ctx.moveTo(tx(t2), sy(U[t2])); else ctx.lineTo(tx(t2), sy(U[t2])); }
      ctx.stroke();
      ctx.strokeStyle = "#d9663f"; ctx.lineWidth = 2; ctx.setLineDash([5, 3]);
      ctx.beginPath();
      var first = true;
      for (var t3 = VIEW0; t3 <= VIEW1; t3++) {
        var p = S.pred[t3]; if (p == null) continue;
        if (first) { ctx.moveTo(tx(t3), sy(p)); first = false; } else ctx.lineTo(tx(t3), sy(p));
      }
      ctx.stroke(); ctx.setLineDash([]);
      ctx.font = "11px system-ui, sans-serif"; ctx.fillStyle = "#5b6472"; ctx.textAlign = "right";
      ctx.fillText(LG("8 secondes affichées", "8 seconds shown"), X1, H - 2);
    }

    var pending = null;
    function update(rebuild) {
      $("rcnv").textContent = S.n;
      $("rchv").textContent = S.h * DT + " ms";
      if (pending) clearTimeout(pending);
      $("rcr2").textContent = "-";
      pending = setTimeout(function () {
        pending = null;
        if (rebuild || !S.X) buildReservoir();
        trainReadout();
        $("rcr2").textContent = Math.round(S.r2 * 100) + PC;
        $("rcfixed").textContent = (S.links + S.n).toLocaleString(LG("fr-FR", "en-GB"));
        $("rctrained").textContent = (S.n + 1).toLocaleString(LG("fr-FR", "en-GB"));
        var h;
        if (S.r2 > 0.9) h = LG("Très bonne prédiction : le réservoir garde en mémoire assez de l'histoire récente du signal pour anticiper le battement suivant.",
          "Very good prediction: the reservoir keeps enough of the signal's recent history in memory to anticipate the next beat.");
        else if (S.r2 > 0.75) h = LG("Prédiction correcte, mais imparfaite : augmentez la taille du réservoir ou rapprochez l'horizon.",
          "Decent but imperfect prediction: increase the size of the reservoir or bring the horizon closer.");
        else h = LG("Prédiction difficile : trop peu de neurones, ou un horizon trop lointain pour la mémoire du réservoir.",
          "Difficult prediction: too few neurons, or a horizon too far away for the reservoir's memory.");
        h += LG(" Repère : recopier simplement la valeur actuelle donnerait " + Math.round(S.base * 100) + PC + ".",
          " Baseline: simply copying the current value would give " + Math.round(S.base * 100) + PC + ".");
        $("rchint").textContent = h;
        draw();
      }, 30);
    }
    $("rcn").addEventListener("input", function () { S.n = +this.value; update(true); });
    $("rch").addEventListener("input", function () { S.h = +this.value; update(false); });
    $("rcnew").addEventListener("click", function () { S.seed++; update(true); });
    S.n = +$("rcn").value; S.h = +$("rch").value;
    update(true);
  })();
})();
