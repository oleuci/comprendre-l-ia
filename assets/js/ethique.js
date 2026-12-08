/* Module 08 : éthique et réglementation.
   1. Exercice : cinq dilemmes éthiques
   2. Démo biais : un seuil unique appris sur des groupes déséquilibrés
   3. Exercice « dans quel cadre puis-je le faire ? »
   (La grille projet et le bilan du parcours sont dans organisation.js, module 10.)
   Données entièrement fictives, tout est calculé dans le navigateur. */
(function () {
  "use strict";
  var LG = window.IACourse ? IACourse.L : function (f) { return f; };
  var PC = LG(" %", "%");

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
  function pct(x) { return Math.round(x * 100) + PC; }

  /* =====================================================================
     0. DILEMMES ÉTHIQUES (pas de note : on compare son choix aux repères)
     ===================================================================== */
  (function dilemmaDemo() {
    var host = $("dilemmalist");
    if (!host) return;
    var ITEMS = LG([
      { q: "Une banque teste un modèle d'octroi de crédit. Il gagne 4 points de précision s'il utilise le code postal des demandeurs.",
        o: ["L'utiliser : un modèle plus précis réduit les impayés", "Ne l'utiliser qu'après avoir vérifié qu'il ne pénalise pas certains groupes, en documentant ce choix, et sinon y renoncer", "L'utiliser sans le dire, puisque c'est légal"],
        best: [1],
        t: "Bienfaisance (un modèle plus précis) et justice (le code postal reflète souvent la situation sociale, voire l'origine).",
        r: "L'octroi de crédit est un usage à haut risque de l'AI Act. Une variable qui sert d'indicateur indirect d'une origine ou d'une situation sociale peut créer une discrimination, même involontaire. On mesure la performance et les refus par groupe, on documente le choix, et l'on renonce à la variable si elle pénalise un groupe. Le demandeur doit pouvoir obtenir une explication et un examen humain." },
      { q: "Une patiente refuse que l'outil d'IA d'aide à la lecture des mammographies soit utilisé pour son examen. Le radiologue estime que l'outil améliore la détection.",
        o: ["Utiliser l'outil quand même, c'est dans son intérêt", "Lui réexpliquer le rôle de l'outil, puis respecter sa décision", "Respecter son refus sans discussion"],
        best: [1, 2],
        t: "Autonomie (le choix de la patiente) et bienfaisance (une détection peut-être meilleure).",
        r: "La patiente doit être informée de l'usage de l'IA. Expliquer que l'outil assiste et que le radiologue décide est utile ; passer outre sans son accord abîme la confiance. Une lecture sans l'outil reste une prise en charge conforme." },
      { q: "Un outil de transcription automatique des entretiens d'un service social ferait gagner 20 minutes par jour à chaque travailleur social. Les conversations sont enregistrées.",
        o: ["Le déployer partout, les usagers s'y habitueront", "L'activer avec l'accord de la personne à chaque entretien, avec relecture du compte rendu", "Y renoncer : enregistrer un entretien n'est jamais acceptable"],
        best: [1],
        t: "Bienfaisance (du temps rendu à l'accompagnement) et autonomie, confidentialité (une conversation intime enregistrée).",
        r: "Le gain de temps est un vrai bénéfice. Conditions : information et possibilité de refuser ou de couper l'enregistrement, hébergement de confiance, aucune réutilisation des enregistrements par l'éditeur, relecture par le professionnel qui reste responsable du compte rendu, analyse d'impact avec le DPO." },
      { q: "Un outil de priorisation aux urgences réduit en moyenne le délai de prise en charge, mais il sous-estime plus souvent la gravité chez les patients de plus de 85 ans.",
        o: ["Le déployer tel quel : le bénéfice moyen l'emporte", "Le déployer avec une règle de sécurité pour les plus de 85 ans et un suivi par groupe d'âge", "Attendre que l'éditeur corrige l'outil"],
        best: [1, 2],
        t: "Bienfaisance (un gain moyen) et non-malfaisance, justice (un risque accru pour un groupe vulnérable).",
        r: "Un gain moyen ne justifie pas de faire courir un risque supplémentaire à un groupe vulnérable. Une règle de sécurité validée cliniquement, ou l'attente d'une correction, sont défendables ; le déploiement tel quel ne l'est pas. Le défaut doit être signalé à l'éditeur." },
      { q: "Le chatbot d'une collectivité pourrait répondre la nuit et le week-end aux questions des habitants sur leurs démarches et leurs aides.",
        o: ["Le laisser répondre à toutes les questions, y compris sur le montant des droits de chacun", "Le limiter à l'information générale et à l'orientation, avec renvoi vers un agent pour les situations individuelles ou urgentes", "Ne rien proposer en dehors des heures d'ouverture"],
        best: [1],
        t: "Bienfaisance (un accès à toute heure) et non-malfaisance, justice (une erreur sur des droits, des personnes éloignées du numérique).",
        r: "Un périmètre clair et un passage rapide vers un humain rendent l'outil utile sans le laisser décider des droits de chacun. Les habitants doivent savoir qu'ils échangent avec une IA (obligation de transparence de l'AI Act), et l'accueil humain doit rester possible pour ceux qui ne peuvent ou ne veulent pas passer par l'écran." }
    ], [
      { q: "A bank is testing a credit scoring model. It gains 4 points of accuracy if it uses applicants' postcodes.",
        o: ["Use it: a more accurate model reduces defaults", "Only use it after checking that it does not penalise certain groups, documenting the choice, and otherwise drop it", "Use it without saying so, since it is legal"],
        best: [1],
        t: "Beneficence (a more accurate model) and justice (a postcode often reflects social circumstances, or even ethnic origin).",
        r: "Credit scoring is a high-risk use under the AI Act. A variable that acts as an indirect proxy for origin or social circumstances can create discrimination, even unintended. Measure performance and refusals by group, document the choice, and drop the variable if it penalises a group. Applicants must be able to obtain an explanation and a human review." },
      { q: "A patient refuses to have the AI tool that assists in reading mammograms used for her examination. The radiologist believes the tool improves detection.",
        o: ["Use the tool anyway, it is in her interest", "Explain the tool's role to her again, then respect her decision", "Respect her refusal without discussion"],
        best: [1, 2],
        t: "Autonomy (the patient's choice) and beneficence (possibly better detection).",
        r: "The patient must be informed that AI is used. Explaining that the tool assists and that the radiologist decides is helpful; overriding her without consent damages trust. A reading without the tool is still proper care." },
      { q: "An automatic transcription tool for interviews in a social services team would save each social worker 20 minutes a day. The conversations are recorded.",
        o: ["Roll it out everywhere, service users will get used to it", "Switch it on with the person's consent at each interview, with the report reviewed", "Drop it: recording an interview is never acceptable"],
        best: [1],
        t: "Beneficence (time given back to supporting people) and autonomy, confidentiality (an intimate conversation recorded).",
        r: "The time saved is a real benefit. Conditions: information and the option to refuse or stop the recording, trusted hosting, no reuse of the recordings by the vendor, review by the professional who remains responsible for the report, an impact assessment with the DPO." },
      { q: "A triage tool in the emergency department reduces waiting times on average, but more often underestimates severity in patients over 85.",
        o: ["Deploy it as it is: the average benefit wins", "Deploy it with a safety rule for the over-85s and monitoring by age group", "Wait for the vendor to fix the tool"],
        best: [1, 2],
        t: "Beneficence (an average gain) and non-maleficence, justice (a higher risk for a vulnerable group).",
        r: "An average gain does not justify exposing a vulnerable group to extra risk. A clinically validated safety rule, or waiting for a fix, are both defensible; deploying it as it is is not. The flaw must be reported to the vendor." },
      { q: "A local council's chatbot could answer residents' questions about procedures and benefits at night and at weekends.",
        o: ["Let it answer every question, including how much each person is entitled to", "Limit it to general information and signposting, handing over to a staff member for individual or urgent situations", "Offer nothing outside opening hours"],
        best: [1],
        t: "Beneficence (access at any time) and non-maleficence, justice (a mistake about entitlements, people with limited digital access).",
        r: "A clear scope and a quick route to a human make the tool useful without letting it decide anyone's entitlements. Residents must know they are dealing with an AI (the AI Act's transparency obligation), and face-to-face help must remain available for those who cannot or do not want to use a screen." }
    ]);
    var answered = 0, score = $("dilemmascore");
    ITEMS.forEach(function (it, k) {
      var q = document.createElement("div");
      q.className = "q dilemma";
      var p = document.createElement("p");
      p.textContent = (k + 1) + ". " + it.q;
      q.appendChild(p);
      var opts = document.createElement("div");
      opts.className = "opts";
      var btns = it.o.map(function (label) {
        var b = document.createElement("button");
        b.type = "button"; b.className = "opt"; b.textContent = label;
        opts.appendChild(b);
        return b;
      });
      q.appendChild(opts);
      var ex = document.createElement("div");
      ex.className = "explain"; ex.hidden = true;
      q.appendChild(ex);
      btns.forEach(function (b, i) {
        b.addEventListener("click", function () {
          btns.forEach(function (o, j) {
            o.disabled = true;
            if (it.best.indexOf(j) >= 0) o.classList.add("right");
          });
          b.classList.add("chosen");
          ex.textContent = "";
          var t = document.createElement("p"), tb = document.createElement("b");
          tb.textContent = LG("Principes en tension : ", "Principles in tension: "); t.appendChild(tb); t.appendChild(document.createTextNode(it.t.charAt(0).toLowerCase() + it.t.slice(1)));
          var r = document.createElement("p"), rb = document.createElement("b");
          rb.textContent = LG("Repères : ", "Guidance: "); r.appendChild(rb); r.appendChild(document.createTextNode(it.r));
          var c = document.createElement("p");
          c.textContent = it.best.indexOf(i) >= 0
            ? LG("Votre choix fait partie des options généralement retenues (en vert).", "Your choice is one of the options generally preferred (in green).")
            : LG("Les options généralement retenues sont en vert. Votre choix se défend parfois, mais il laisse un des principes de côté.", "The options generally preferred are in green. Your choice can sometimes be defended, but it leaves one of the principles aside.");
          ex.appendChild(t); ex.appendChild(r); ex.appendChild(c);
          ex.hidden = false;
          answered++;
          score.textContent = answered < ITEMS.length
            ? answered + " / " + ITEMS.length + LG(" dilemmes traités", " dilemmas done")
            : LG("Les cinq dilemmes sont traités. Dans presque tous les cas, la meilleure option n'est ni de tout accepter ni de tout refuser : c'est celle qui réduit la tension entre les principes, avec des conditions explicites.", "All five dilemmas are done. In almost every case, the best option is neither to accept everything nor to refuse everything: it is the one that reduces the tension between the principles, with explicit conditions.");
        });
      });
      host.appendChild(q);
    });
  })();

  /* =====================================================================
     1. BIAIS : performance globale vs par sous-groupe
     ===================================================================== */
  (function biasDemo() {
    var canvas = $("biasplot");
    if (!canvas) return;
    var W = 560, H = 300, X0 = 40, X1 = 540;
    var CUT_A = 60, CUT_B = 45;

    // Réservoirs de patients fictifs. Groupe A : marqueur ~ N(50,14), malade au-delà de 60.
    // Groupe B : marqueur ~ N(40,10), malade dès 45. Un peu de bruit sur l'étiquette.
    function pool(seed, mu, sd, cut, n) {
      var r = rng(seed), a = [];
      for (var i = 0; i < n; i++) {
        var m = Math.max(1, Math.min(99, mu + sd * gauss(r)));
        a.push({ m: m, y: (m + 3 * gauss(r)) > cut ? 1 : 0, j: r() });
      }
      return a;
    }
    var A = pool(11, 50, 14, CUT_A, 3000), B = pool(23, 40, 10, CUT_B, 3000);
    var NTRAIN = 600, NTEST = 2000;

    // Régression logistique 1D (méthode de Newton) : le seuil est là où la probabilité vaut 0,5.
    function learnThreshold(train) {
      var w = 0, b = 0;
      for (var it = 0; it < 50; it++) {
        var g0 = 0, g1 = 0, h00 = 0, h01 = 0, h11 = 0;
        for (var i = 0; i < train.length; i++) {
          var x = (train[i].m - 50) / 20, p = 1 / (1 + Math.exp(-(w * x + b)));
          var e = p - train[i].y, s = p * (1 - p);
          g0 += e * x; g1 += e; h00 += s * x * x; h01 += s * x; h11 += s;
        }
        var det = h00 * h11 - h01 * h01;
        if (Math.abs(det) < 1e-12) break;
        var dw = (h11 * g0 - h01 * g1) / det, db = (h00 * g1 - h01 * g0) / det;
        w -= dw; b -= db;
        if (Math.abs(dw) + Math.abs(db) < 1e-9) break;
      }
      return 50 - 20 * b / w;
    }
    function stats(set, t) {
      var ok = 0, P = 0, tp = 0;
      set.forEach(function (d) {
        var pr = d.m >= t ? 1 : 0;
        if (pr === d.y) ok++;
        if (d.y) { P++; if (pr) tp++; }
      });
      return { ok: ok, n: set.length, sens: P ? tp / P : 0 };
    }

    var state = {};
    function compute() {
      var p = +$("biasprop").value / 100;
      var nB = Math.round(NTRAIN * p), tB = Math.round(NTEST * p);
      state.trA = A.slice(0, NTRAIN - nB);
      state.trB = B.slice(0, nB);
      state.t = learnThreshold(state.trA.concat(state.trB));
      // Jeu de test séparé, même composition que l'entraînement
      var sa = stats(A.slice(1000, 1000 + NTEST - tB), state.t), sb = stats(B.slice(1000, 1000 + tB), state.t);
      state.all = (sa.ok + sb.ok) / NTEST; state.sA = sa.sens; state.sB = sb.sens;
      state.p = p;
    }
    function xp(m) { return X0 + (X1 - X0) * m / 100; }

    var view = hidpi(canvas, W, H, draw);
    function draw() {
      var ctx = view.ctx;
      ctx.clearRect(0, 0, W, H);
      ctx.font = "600 13px system-ui, sans-serif";
      var rows = [
        { name: LG("Groupe A", "Group A"), y0: 24, y1: 124, data: state.trA, cut: CUT_A },
        { name: LG("Groupe B", "Group B"), y0: 154, y1: 254, data: state.trB, cut: CUT_B }
      ];
      rows.forEach(function (row) {
        ctx.fillStyle = "#f6f3ec";
        ctx.fillRect(X0, row.y0, X1 - X0, row.y1 - row.y0);
        // seuil réel du groupe (pointillés)
        ctx.strokeStyle = "rgba(23,35,59,.45)"; ctx.setLineDash([4, 4]); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(xp(row.cut), row.y0); ctx.lineTo(xp(row.cut), row.y1); ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = "11px system-ui, sans-serif"; ctx.fillStyle = "rgba(23,35,59,.7)"; ctx.textAlign = "left";
        ctx.fillText(LG("seuil réel ", "true threshold ") + row.cut, xp(row.cut) + 4, row.y1 + 13);
        row.data.forEach(function (d) {
          var x = xp(d.m), y = row.y0 + 24 + d.j * (row.y1 - row.y0 - 30);
          ctx.fillStyle = d.y ? "rgba(217,102,63,.8)" : "rgba(15,124,120,.55)";
          ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 2 * Math.PI); ctx.fill();
        });
        // titre du groupe, dans la bande
        var title = row.name + LG(" : ", ": ") + row.data.length + LG(" patients à l'entraînement", " patients in training");
        ctx.font = "600 12px system-ui, sans-serif"; ctx.textAlign = "left";
        ctx.fillStyle = "rgba(255,255,255,.85)";
        ctx.fillRect(X0 + 4, row.y0 + 4, ctx.measureText(title).width + 8, 16);
        ctx.fillStyle = "#17233b";
        ctx.fillText(title, X0 + 8, row.y0 + 16);
      });
      // axe
      ctx.strokeStyle = "#c9c2b3"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(X0, 282); ctx.lineTo(X1, 282); ctx.stroke();
      ctx.fillStyle = "#5b6472"; ctx.font = "11px system-ui, sans-serif"; ctx.textAlign = "center";
      for (var m = 0; m <= 100; m += 20) ctx.fillText(m, xp(m), 296);
      ctx.textAlign = "right"; ctx.fillText(LG("marqueur →", "marker →"), X1, 274);
      // seuil appris
      var tx = xp(state.t);
      ctx.fillStyle = "rgba(23,35,59,.06)"; ctx.fillRect(tx, 24, X1 - tx, 230);
      ctx.strokeStyle = "#17233b"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(tx, 18); ctx.lineTo(tx, 258); ctx.stroke();
      ctx.fillStyle = "#17233b"; ctx.font = "700 12px system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.fillText(LG("seuil appris " + state.t.toFixed(1).replace(".", ","), "learnt threshold " + state.t.toFixed(1)), tx, 13);
    }

    function render() {
      compute();
      $("biaspropv").textContent = Math.round(state.p * 100) + PC;
      $("biasall").textContent = pct(state.all);
      $("biassensA").textContent = pct(state.sA);
      $("biassensB").textContent = pct(state.sB);
      var h;
      if (state.p <= 0.15) {
        h = LG("Très bon score global, mais le modèle a surtout appris le groupe A. Les malades du groupe B, dont le marqueur reste sous le seuil appris, passent presque tous à travers.", "A very good overall score, but the model has mostly learnt group A. Sick people in group B, whose marker stays below the learnt threshold, almost all slip through.");
      } else if (state.p < 0.4) {
        h = LG("Le seuil descend à mesure que le groupe B pèse dans les données : le groupe B est un peu mieux détecté, mais reste très en dessous du groupe A. Le score global baisse : le test compte plus de personnes du groupe B, et leurs erreurs, jusque-là noyées dans la masse, deviennent visibles.", "The threshold falls as group B carries more weight in the data: group B is detected a little better, but remains far below group A. The overall score falls: the test set has more people from group B, and their errors, previously lost in the crowd, become visible.");
      } else {
        h = LG("Même avec des données équilibrées ou presque, un seuil unique ne peut pas convenir aux deux groupes : il faudrait en tenir compte explicitement (variable de groupe, seuils validés par population) et le vérifier cliniquement.", "Even with balanced or nearly balanced data, a single threshold cannot suit both groups: this would have to be taken into account explicitly (a group variable, thresholds validated per population) and checked clinically.");
      }
      $("biashint").textContent = h;
      draw();
    }
    $("biasprop").addEventListener("input", render);
    render();
  })();

  /* =====================================================================
     2. EXERCICE : dans quel cadre puis-je le faire ?
     ===================================================================== */
  (function usageDemo() {
    var host = $("usagelist");
    if (!host) return;
    var OPTS = LG(["Oui", "Oui, mais seulement dans un cadre validé et avec précautions", "Non"], ["Yes", "Yes, but only within an approved framework and with precautions", "No"]);
    var ITEMS = LG([
      { q: "Reformuler un courriel interne d'organisation de réunion, sans aucune donnée personnelle, avec un assistant d'IA.", a: 0,
        e: "Pas de donnée sensible : c'est un usage simple et utile. Restez dans les outils autorisés par votre organisation et relisez avant d'envoyer." },
      { q: "Coller un compte rendu d'hospitalisation, après avoir retiré le nom du patient, dans un chatbot grand public pour le résumer.", a: 2,
        e: "Retirer le nom ne rend pas anonyme, et le service est hors de tout cadre (hébergement de données de santé, secret professionnel, contrat). Les données peuvent être conservées ou réutilisées." },
      { q: "Résumer une procédure interne non confidentielle avec l'assistant d'IA validé par votre organisation.", a: 0,
        e: "Document non nominatif, outil validé : usage adapté. Vérifiez quand même que le résumé n'a rien oublié d'important." },
      { q: "Coller le fichier de vos clients dans un chatbot grand public pour en tirer des statistiques.", a: 2,
        e: "Ce sont des données personnelles, souvent confidentielles pour l'organisation : elles sortent sans contrat ni garantie. Utilisez un outil validé, ou travaillez sur des données agrégées." },
      { q: "Préparer une synthèse de dossier patient avec un outil d'IA hébergé dans un cadre conforme (HDS), relue par le médecin.", a: 1,
        e: "Possible si l'outil est validé par l'établissement (DPO, sécurité), que seules les données utiles sont traitées, que le médecin relit et reste responsable, et que les patients sont informés." },
      { q: "Produire un premier jet de support de formation à partir de documents publics.", a: 0,
        e: "Usage à faible risque. Vérifiez les faits et les références, et citez vos sources." },
      { q: "Demander à une IA une posologie, un montant d'indemnité ou une date limite légale, et l'appliquer telle quelle.", a: 2,
        e: "Un chiffre précis est typiquement ce qu'un modèle peut halluciner. Vérifiez dans une source de référence ; la décision reste celle du professionnel." },
      { q: "Un éditeur propose de tester son outil de présélection automatique des candidatures sur vos prochains recrutements.", a: 1,
        e: "C'est un projet, pas un usage individuel, et un usage à haut risque de l'AI Act : analyse d'impact avec le DPO, information des candidats et des représentants du personnel, examen humain de chaque candidature, mesure des biais. La grille du module 10 vous aide à le cadrer." }
    ], [
      { q: "Rephrasing an internal email organising a meeting, with no personal data at all, using an AI assistant.", a: 0,
        e: "No sensitive data: this is a simple, useful use. Stick to the tools your organisation allows and reread before sending." },
      { q: "Pasting a hospital discharge summary, after removing the patient's name, into a consumer chatbot to summarise it.", a: 2,
        e: "Removing the name does not make it anonymous, and the service is outside any framework (health data hosting, professional confidentiality, contract). The data may be kept or reused." },
      { q: "Summarising a non-confidential internal procedure with the AI assistant approved by your organisation.", a: 0,
        e: "A document with no personal data, an approved tool: a suitable use. Still check that the summary has not left out anything important." },
      { q: "Pasting your customer file into a consumer chatbot to get statistics from it.", a: 2,
        e: "This is personal data, often confidential for the organisation: it leaves with no contract or guarantee. Use an approved tool, or work on aggregated data." },
      { q: "Preparing a summary of a patient record with an AI tool hosted in a compliant environment (certified health data hosting), reviewed by the doctor.", a: 1,
        e: "Possible if the tool is approved by the hospital (DPO, security), only the necessary data is processed, the doctor reviews and remains responsible, and patients are informed." },
      { q: "Producing a first draft of training material from public documents.", a: 0,
        e: "A low-risk use. Check the facts and references, and cite your sources." },
      { q: "Asking an AI for a dosage, a compensation amount or a legal deadline, and applying it as it is.", a: 2,
        e: "A precise figure is typically what a model can hallucinate. Check it in a reference source; the decision remains the professional's." },
      { q: "A vendor offers to test its automatic job applicant screening tool on your next recruitment rounds.", a: 1,
        e: "This is a project, not an individual use, and a high-risk use under the AI Act: an impact assessment with the DPO, informing applicants and staff representatives, human review of every application, measuring bias. The checklist in module 10 helps you frame it." }
    ]);
    var answered = 0, good = 0;
    var score = $("usagescore");
    ITEMS.forEach(function (it, k) {
      var q = document.createElement("div");
      q.className = "q usage";
      var p = document.createElement("p");
      p.textContent = (k + 1) + ". " + it.q;
      q.appendChild(p);
      var opts = document.createElement("div");
      opts.className = "opts usage-opts";
      var btns = OPTS.map(function (label, i) {
        var b = document.createElement("button");
        b.type = "button"; b.className = "opt light-" + ["green", "orange", "red"][i];
        b.textContent = label;
        opts.appendChild(b);
        return b;
      });
      q.appendChild(opts);
      var ex = document.createElement("div");
      ex.className = "explain"; ex.hidden = true; ex.textContent = it.e;
      q.appendChild(ex);
      btns.forEach(function (b, i) {
        b.addEventListener("click", function () {
          btns.forEach(function (o) { o.disabled = true; });
          btns[it.a].classList.add("right");
          if (i === it.a) good++; else b.classList.add("wrong");
          answered++;
          ex.hidden = false;
          if (answered === ITEMS.length) {
            score.textContent = good + " / " + ITEMS.length + LG(" : ", ": ") + (good >= 7
              ? LG("très bons réflexes.", "very good instincts.")
              : good >= 5 ? LG("de bons réflexes ; relisez les explications des situations manquées.", "good instincts; reread the explanations for the situations you missed.")
                : LG("relisez les explications : ce sont les situations les plus fréquentes au quotidien.", "reread the explanations: these are the most common everyday situations."));
          } else {
            score.textContent = answered + " / " + ITEMS.length + LG(" situations traitées", " situations done");
          }
        });
      });
      host.appendChild(q);
    });
  })();
})();
