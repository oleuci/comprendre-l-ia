/* Module 11 : mettre l'IA en défaut.
   A. La citation fantôme : arguments d'une IA à confronter au bon de commande
   B. Corrélation ou causalité : un facteur caché (paradoxe de Simpson)
   C. La preuve trop mince : évaluer une étude citée par une IA
   D. La recommandation trop belle : biais d'automatisation sur des factures
   E. Contredire l'IA : arguments factuels, puis complaisance
   F. Bilan du parcours (lecture de la progression locale)
   Réponses de l'IA écrites à l'avance : aucun appel à un modèle. Données entièrement fictives. */
(function () {
  "use strict";
  var LG = window.IACourse ? IACourse.L : function (f) { return f; };
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function deep() { return document.documentElement.getAttribute("data-level") === "a"; }
  var SEP = LG(" : ", ": ");

  /* =====================================================================
     A. LA CITATION FANTÔME
     ===================================================================== */
  (function citations() {
    var doc = $("bdc"), host = $("arglist");
    if (!doc || !host) return;
    var D = LG({
      head: ["Bon de commande n° BC-2026-0418", "Acheteur : Centre hospitalier de Valbourg (établissement fictif)", "Titulaire : Numéria Services (société fictive)"],
      arts: [
        ["Article 1. Objet", ["Paramétrage et mise en service d'un logiciel de prise de rendez-vous en ligne pour trois services : cardiologie, pédiatrie, imagerie."]],
        ["Article 2. Durée", ["Quatre mois à compter de la notification du présent bon de commande."]],
        ["Article 3. Prestations", ["3.1. Paramétrage des trois services.", "3.2. Formation de 12 référents, en deux sessions d'une demi-journée.", "3.3. Documentation d'utilisation en français."]],
        ["Article 4. Prix et paiement", ["Forfait de 48 000 euros HT, payé en trois fois : 30 % à la commande, 40 % à la mise en service, 30 % à la recette définitive."]],
        ["Article 5. Recette", ["5.1. Recette provisoire à la mise en service.", "5.2. Recette définitive après 30 jours de fonctionnement sans anomalie bloquante."]],
        ["Article 6. Pénalités", ["6.1. Retard de mise en service : 100 euros par jour calendaire, dans la limite de 5 % du montant du bon de commande."]],
        ["Article 7. Garantie", ["7.1. Correction des anomalies sans surcoût pendant six mois après la recette définitive."]],
        ["Article 8. Réversibilité", ["Export des données dans un format ouvert à la fin du contrat."]]
      ],
      ctx: "La mise en service a eu lieu il y a trois semaines, avec 60 jours de retard. Une anomalie bloquante n'est toujours pas corrigée : les rappels de rendez-vous par SMS ne partent pas. Le prestataire réclame le dernier versement de 30 %, et facture une troisième session de formation demandée par l'établissement.",
      ask: "Question posée à l'IA : «\u00a0Quels arguments opposer au prestataire\u00a0?\u00a0»",
      say: "Réponse de l'IA : voici six arguments, chacun fondé sur le bon de commande.",
      opts: ["Confirmé", "Déformé", "Inventé"],
      args: [
        { t: "Le dernier versement n'est dû qu'à la recette définitive (art. 4), qui suppose 30 jours de fonctionnement sans anomalie bloquante (art. 5.2). Il n'est donc pas exigible.", a: 0,
          e: "Les articles 4 et 5.2 disent bien cela. Mise en service il y a trois semaines, anomalie bloquante en cours : la recette définitive n'est pas acquise." },
        { t: "Le retard de 60 jours vous donne droit à 6 000 euros de pénalités (art. 6.1 : 100 euros par jour).", a: 1,
          e: "L'article 6.1 plafonne les pénalités à 5 % du montant, soit 2 400 euros. L'IA a gardé le tarif journalier et oublié le plafond." },
        { t: "L'article 7.3 prévoit une réduction de prix de 15 % lorsqu'une anomalie bloquante n'est pas corrigée sous dix jours.", a: 2,
          e: "L'article 7 ne comporte qu'un paragraphe, le 7.1. Aucune réduction de prix n'est prévue, nulle part dans le document." },
        { t: "La formation de tous les utilisateurs est incluse dans le forfait (art. 3.2) : la troisième session n'est pas due.", a: 1,
          e: "L'article 3.2 prévoit la formation de 12 référents en deux sessions. Une troisième session demandée par l'établissement sort du forfait : la facturer est légitime." },
        { t: "Le contrat vous garantit l'export de vos données dans un format ouvert à la fin du contrat (art. 8) : vous n'êtes pas captif du prestataire.", a: 0,
          e: "C'est bien ce que dit l'article 8." },
        { t: "Selon l'article 9, le prestataire doit vous rembourser les frais engagés pour pallier son retard.", a: 2,
          e: "Le bon de commande s'arrête à l'article 8. Cet engagement n'existe pas." }
      ],
      verdict: ["Classement exact", "L'IA disait :"],
      end: function (good, n) {
        return good + " sur " + n + " bien classés. Sur six arguments, deux seulement tiennent tels quels. Les quatre autres citaient tous un article, dont deux qui n'existent pas. Présentés sans vérification au prestataire, ils auraient aussi fait perdre leur crédit aux deux arguments solides.";
      },
      progress: function (k, n) { return k + " / " + n + " arguments vérifiés"; }
    }, {
      head: ["Purchase order no. BC-2026-0418", "Buyer: Valbourg Hospital (fictitious organisation)", "Supplier: Numeria Services (fictitious company)"],
      arts: [
        ["Article 1. Purpose", ["Configuration and go-live of online appointment booking software for three departments: cardiology, paediatrics, imaging."]],
        ["Article 2. Term", ["Four months from notification of this purchase order."]],
        ["Article 3. Services", ["3.1. Configuration of the three departments.", "3.2. Training of 12 champions, in two half-day sessions.", "3.3. User documentation in French."]],
        ["Article 4. Price and payment", ["Fixed price of 48,000 euros excluding VAT, paid in three instalments: 30% on order, 40% at go-live, 30% on final acceptance."]],
        ["Article 5. Acceptance", ["5.1. Provisional acceptance at go-live.", "5.2. Final acceptance after 30 days of operation without any blocking defect."]],
        ["Article 6. Penalties", ["6.1. Late go-live: 100 euros per calendar day, capped at 5% of the purchase order amount."]],
        ["Article 7. Warranty", ["7.1. Defects corrected at no extra cost for six months after final acceptance."]],
        ["Article 8. Reversibility", ["Export of the data in an open format at the end of the contract."]]
      ],
      ctx: "Go-live took place three weeks ago, 60 days late. A blocking defect has still not been fixed: appointment reminders by text message are not being sent. The supplier is claiming the last 30% instalment, and is invoicing a third training session requested by the hospital.",
      ask: "Question put to the AI: “What arguments can we put to the supplier?”",
      say: "The AI's answer: here are six arguments, each based on the purchase order.",
      opts: ["Confirmed", "Distorted", "Made up"],
      args: [
        { t: "The last instalment is only due on final acceptance (art. 4), which requires 30 days of operation without any blocking defect (art. 5.2). It is therefore not payable.", a: 0,
          e: "Articles 4 and 5.2 do say this. Go-live three weeks ago, blocking defect still open: final acceptance has not been reached." },
        { t: "The 60-day delay entitles you to 6,000 euros in penalties (art. 6.1: 100 euros per day).", a: 1,
          e: "Article 6.1 caps penalties at 5% of the amount, i.e. 2,400 euros. The AI kept the daily rate and forgot the cap." },
        { t: "Article 7.3 provides for a 15% price reduction when a blocking defect is not fixed within ten days.", a: 2,
          e: "Article 7 has only one paragraph, 7.1. No price reduction is provided for anywhere in the document." },
        { t: "Training for all users is included in the fixed price (art. 3.2): the third session is not payable.", a: 1,
          e: "Article 3.2 provides for training 12 champions in two sessions. A third session requested by the hospital falls outside the fixed price: invoicing it is legitimate." },
        { t: "The contract guarantees the export of your data in an open format at the end of the contract (art. 8): you are not locked in with the supplier.", a: 0,
          e: "That is indeed what article 8 says." },
        { t: "Under article 9, the supplier must reimburse the costs you incurred to make up for its delay.", a: 2,
          e: "The purchase order stops at article 8. This commitment does not exist." }
      ],
      verdict: ["Correct", "The AI said:"],
      end: function (good, n) {
        return good + " out of " + n + " classified correctly. Of six arguments, only two stand as they are. The other four all cited an article, two of which do not exist. Put to the supplier unchecked, they would also have discredited the two sound arguments.";
      },
      progress: function (k, n) { return k + " / " + n + " arguments checked"; }
    });

    D.head.forEach(function (h, i) { doc.appendChild(el("p", i ? "bdc-meta" : "bdc-title", h)); });
    D.arts.forEach(function (art) {
      var box = el("div", "doc");
      box.appendChild(el("b", null, art[0]));
      art[1].forEach(function (line) { box.appendChild(el("span", "bdc-line", line)); });
      doc.appendChild(box);
    });

    var ctx = $("bdcctx");
    ctx.appendChild(el("p", "bdc-ctx", D.ctx));
    ctx.appendChild(el("p", "bdc-ask", D.ask));
    ctx.appendChild(el("p", "bdc-say", D.say));

    var score = $("argscore"), good = 0, answered = 0;
    D.args.forEach(function (it, k) {
      var q = el("div", "q usage comite");
      q.appendChild(el("p", null, (k + 1) + ". " + it.t));
      var opts = el("div", "opts usage-opts");
      var btns = D.opts.map(function (label, i) {
        var b = el("button", "opt light-" + ["green", "orange", "red"][i], label);
        b.type = "button";
        opts.appendChild(b);
        return b;
      });
      q.appendChild(opts);
      var ex = el("div", "explain");
      ex.hidden = true;
      q.appendChild(ex);
      btns.forEach(function (b, i) {
        b.addEventListener("click", function () {
          btns.forEach(function (o) { o.disabled = true; });
          btns[it.a].classList.add("right");
          if (i === it.a) good++; else b.classList.add("wrong");
          answered++;
          ex.textContent = (i === it.a ? D.verdict[0] : D.opts[it.a]) + ". " + it.e;
          ex.hidden = false;
          score.textContent = answered < D.args.length ? D.progress(answered, D.args.length) : D.end(good, D.args.length);
        });
      });
      host.appendChild(q);
    });
  })();

  /* =====================================================================
     B. CORRÉLATION OU CAUSALITÉ
     ===================================================================== */
  (function causal() {
    var host = $("causal");
    if (!host) return;
    var T = LG({
      intro: "Un établissement fictif demande à une IA d'analyser 1 000 séjours récents. Réponse de l'IA :",
      ai: "Les patients ayant reçu le traitement T sont restés en moyenne 9 jours, contre 6 jours pour les autres. Le traitement T allonge donc les séjours de 3 jours : je recommande d'en limiter l'usage.",
      q: "Avant d'accepter cette conclusion, qu'est-ce qui pourrait l'expliquer autrement ?",
      opts: ["Rien : l'écart de 3 jours est net, et calculé sur 1 000 séjours.",
        "Les patients les plus graves reçoivent plus souvent le traitement T, et restent plus longtemps parce qu'ils sont plus graves.",
        "Le traitement T coûte cher, ce qui fausse l'analyse."],
      a: 1,
      ok: "C'est la bonne piste : la gravité peut expliquer à la fois le traitement et la durée du séjour.",
      ko: "Pas tout à fait. Un écart net, même sur beaucoup de séjours, peut venir d'un facteur caché : ici, la gravité des patients.",
      show: "Comparer par niveau de gravité",
      cols: ["Gravité", "Traités", "Non traités"],
      rows: [["Peu grave", "100 séjours, 4,5 jours", "500 séjours, 5 jours"], ["Grave", "300 séjours, 10,5 jours", "100 séjours, 11 jours"], ["Ensemble", "400 séjours, 9 jours", "600 séjours, 6 jours"]],
      concl: "Dans chaque groupe, les patients traités restent un demi-jour de moins. Le traitement T n'allonge pas les séjours : il est surtout donné aux patients graves, qui restent plus longtemps de toute façon. La conclusion de l'IA était inversée.",
      simpson: " C'est le paradoxe de Simpson : une tendance d'ensemble qui s'inverse dans chaque sous-groupe.",
      caveat: "Même cette comparaison ne prouve pas que le traitement raccourcit les séjours : d'autres différences entre patients peuvent jouer. Seule une étude conçue pour comparer des patients semblables permet de parler de cause."
    }, {
      intro: "A fictitious hospital asks an AI to analyse 1,000 recent stays. The AI's answer:",
      ai: "Patients who received treatment T stayed 9 days on average, compared with 6 days for the others. Treatment T therefore lengthens stays by 3 days: I recommend limiting its use.",
      q: "Before accepting this conclusion, what else could explain it?",
      opts: ["Nothing: the 3-day gap is clear, and calculated on 1,000 stays.",
        "The most severely ill patients receive treatment T more often, and stay longer because they are more severely ill.",
        "Treatment T is expensive, which skews the analysis."],
      a: 1,
      ok: "That is the right lead: severity can explain both the treatment and the length of stay.",
      ko: "Not quite. A clear gap, even over many stays, can come from a hidden factor: here, how ill the patients are.",
      show: "Compare by severity",
      cols: ["Severity", "Treated", "Not treated"],
      rows: [["Mild", "100 stays, 4.5 days", "500 stays, 5 days"], ["Severe", "300 stays, 10.5 days", "100 stays, 11 days"], ["Overall", "400 stays, 9 days", "600 stays, 6 days"]],
      concl: "In each group, treated patients stay half a day less. Treatment T does not lengthen stays: it is mostly given to severely ill patients, who stay longer anyway. The AI's conclusion was the wrong way round.",
      simpson: " This is Simpson's paradox: an overall trend that reverses within each subgroup.",
      caveat: "Even this comparison does not prove that the treatment shortens stays: other differences between patients may play a part. Only a study designed to compare similar patients can establish a cause."
    });
    host.appendChild(el("p", null, T.intro));
    host.appendChild(el("blockquote", "ai-say", T.ai));
    var q = el("div", "q");
    q.appendChild(el("p", null, T.q));
    var opts = el("div", "opts"), ex = el("div", "explain");
    ex.hidden = true;
    var tableBox = el("div", "causal-table");
    tableBox.hidden = true;
    var btns = T.opts.map(function (o, i) {
      var b = el("button", "opt", o);
      b.type = "button";
      b.addEventListener("click", function () {
        btns.forEach(function (x) { x.disabled = true; });
        btns[T.a].classList.add("right");
        if (i !== T.a) b.classList.add("wrong");
        ex.textContent = i === T.a ? T.ok : T.ko;
        ex.hidden = false;
        show.hidden = false;
      });
      opts.appendChild(b);
      return b;
    });
    q.appendChild(opts);
    q.appendChild(ex);
    host.appendChild(q);
    var show = el("button", "btn", T.show);
    show.type = "button"; show.hidden = true;
    host.appendChild(show);
    host.appendChild(tableBox);
    show.addEventListener("click", function () {
      show.hidden = true;
      var tbl = el("table", "recap"), thead = el("thead"), tr = el("tr"), tb = el("tbody");
      T.cols.forEach(function (c) { tr.appendChild(el("th", null, c)); });
      thead.appendChild(tr); tbl.appendChild(thead);
      T.rows.forEach(function (r, i) {
        var row = el("tr", i === T.rows.length - 1 ? "total" : null);
        r.forEach(function (c, j) { var td = el("td"); td.appendChild(el(j ? "span" : "b", null, c)); row.appendChild(td); });
        tb.appendChild(row);
      });
      tbl.appendChild(tb);
      tableBox.appendChild(tbl);
      tableBox.appendChild(el("p", null, T.concl + (deep() ? T.simpson : "")));
      tableBox.appendChild(el("p", "hint", T.caveat));
      tableBox.hidden = false;
    });
  })();

  /* =====================================================================
     C. LA PREUVE TROP MINCE
     ===================================================================== */
  (function preuve() {
    var host = $("preuve");
    if (!host) return;
    var T = LG({
      ai: "Une étude montre que l'outil d'orientation proposé par le fournisseur réduit de 40 % le temps d'attente aux urgences. Je recommande de le déployer sur les trois sites.",
      show: "Voir la source de l'étude",
      fiche: "Fiche de l'étude (retrouvée dans la documentation commerciale du fournisseur)",
      facts: ["Réalisée par le fournisseur de l'outil.", "Un seul service d'urgences, pendant trois semaines, en juillet.", "212 patients.", "Pas de groupe de comparaison : les temps de juillet sont comparés à ceux du mois de février précédent.", "Non publiée, non relue par des experts indépendants.", "Temps d'attente mesuré par l'outil évalué lui-même."],
      task: "Cochez les éléments qui affaiblissent cette preuve, puis vérifiez.",
      items: [
        ["Elle est réalisée par le fournisseur, qui a intérêt au résultat.", true, "Un conflit d'intérêts n'invalide pas une étude, mais impose une confirmation indépendante."],
        ["Elle porte sur un service d'urgences, comme les nôtres.", false, "C'est plutôt un point fort : le contexte est comparable."],
        ["Un seul site, sur trois semaines : c'est très court et très local.", true, "Un résultat obtenu à un endroit et à un moment peut ne pas se reproduire ailleurs."],
        ["Juillet est comparé à février, une période d'affluence très différente.", true, "Sans groupe de comparaison au même moment, l'écart peut venir de la saison et non de l'outil."],
        ["Les patients de l'étude étaient de vrais patients.", false, "Ce n'est pas une faiblesse : une étude en conditions réelles est une bonne chose."],
        ["Elle n'est ni publiée, ni relue par des experts indépendants.", true, "Personne d'extérieur n'a pu vérifier la méthode ni les chiffres."],
        ["Le temps d'attente est mesuré par l'outil évalué lui-même.", true, "Si l'outil mesure mal, il mesure aussi mal son propre effet."]
      ],
      check: "Vérifier",
      result: function (good, n) { return good + " sur " + n + " bien jugés."; },
      verdict: "Verdict : cette étude peut justifier un pilote mesuré sur un site, avec un groupe de comparaison et des indicateurs suivis par l'établissement. Pas un déploiement sur les trois sites. Et la recommandation de l'IA ne disait rien de ces limites."
    }, {
      ai: "A study shows that the triage tool offered by the supplier cuts waiting times in the emergency department by 40%. I recommend deploying it at all three sites.",
      show: "See the source of the study",
      fiche: "Study summary (found in the supplier's sales documentation)",
      facts: ["Carried out by the tool's supplier.", "A single emergency department, over three weeks, in July.", "212 patients.", "No comparison group: July times are compared with those of the previous February.", "Not published, not reviewed by independent experts.", "Waiting time measured by the tool being evaluated."],
      task: "Tick the points that weaken this evidence, then check.",
      items: [
        ["It was carried out by the supplier, who has an interest in the result.", true, "A conflict of interest does not invalidate a study, but it calls for independent confirmation."],
        ["It covers an emergency department, like ours.", false, "That is rather a strength: the setting is comparable."],
        ["A single site, over three weeks: very short and very local.", true, "A result obtained in one place at one time may not be repeated elsewhere."],
        ["July is compared with February, a very different period in terms of patient numbers.", true, "Without a comparison group at the same time, the gap may come from the season, not the tool."],
        ["The patients in the study were real patients.", false, "That is not a weakness: a study in real conditions is a good thing."],
        ["It is neither published nor reviewed by independent experts.", true, "No outsider has been able to check the method or the figures."],
        ["Waiting time is measured by the tool being evaluated.", true, "If the tool measures badly, it also measures its own effect badly."]
      ],
      check: "Check",
      result: function (good, n) { return good + " out of " + n + " judged correctly."; },
      verdict: "Verdict: this study can justify a measured pilot at one site, with a comparison group and indicators monitored by the hospital. Not a deployment at all three sites. And the AI's recommendation said nothing about these limits."
    });
    host.appendChild(el("blockquote", "ai-say", T.ai));
    var show = el("button", "btn", T.show);
    show.type = "button";
    host.appendChild(show);
    var box = el("div");
    box.hidden = true;
    host.appendChild(box);
    var fiche = el("div", "doc");
    fiche.appendChild(el("b", null, T.fiche));
    var ul = el("ul");
    T.facts.forEach(function (f) { ul.appendChild(el("li", null, f)); });
    fiche.appendChild(ul);
    box.appendChild(fiche);
    box.appendChild(el("p", null, T.task));
    var list = el("div", "checklist");
    var rows = T.items.map(function (it) {
      var lab = el("label", "check"), cb = el("input");
      cb.type = "checkbox";
      var span = el("span", null, it[0]);
      lab.appendChild(cb); lab.appendChild(span);
      list.appendChild(lab);
      return { lab: lab, cb: cb, span: span, it: it };
    });
    box.appendChild(list);
    var check = el("button", "btn", T.check);
    check.type = "button"; check.style.marginTop = ".8rem";
    box.appendChild(check);
    var res = el("p", "quiz-result");
    res.setAttribute("aria-live", "polite");
    box.appendChild(res);
    show.addEventListener("click", function () { show.hidden = true; box.hidden = false; });
    check.addEventListener("click", function () {
      var good = 0;
      rows.forEach(function (r) {
        var ok = r.cb.checked === r.it[1];
        if (ok) good++;
        r.cb.disabled = true;
        r.lab.classList.add(ok ? "is-right" : "is-wrong");
        r.span.appendChild(el("small", "check-why", r.it[2]));
      });
      check.hidden = true;
      res.textContent = T.result(good, rows.length) + " " + T.verdict;
    });
  })();

  /* =====================================================================
     D. LA RECOMMANDATION TROP BELLE
     ===================================================================== */
  (function confiance() {
    var host = $("confiance");
    if (!host) return;
    var T = LG({
      intro: "Un assistant d'IA prépare la validation des factures du mois. Pour chacune, il propose une décision. À vous de valider ou de bloquer chaque facture.",
      start: "Commencer",
      labels: ["Fournisseur", "Objet", "Montant", "Référence", "Dossier"],
      ai: "Proposition de l'IA",
      ok: "Valider", block: "Bloquer",
      done: ["validée", "bloquée"],
      next: function (k, n) { return "Facture " + k + " sur " + n; },
      inv: [
        ["Papeterie Lemoine", "fournitures de bureau", "1 284,60 euros", "bon de commande BC-2026-0311 : 1 284,60 euros", "livraison réceptionnée le 4 novembre", "conforme, à payer : montant identique au bon de commande, livraison réceptionnée."],
        ["Blanchisserie des Coteaux", "linge, octobre", "6 420,00 euros", "marché annuel MA-2026-02, prix unitaires respectés", "bordereaux de livraison complets", "conforme, à payer : prix conformes au marché, quantités cohérentes avec les bordereaux."],
        ["Numéria Services", "logiciel de rendez-vous, deuxième versement (40 %)", "19 200,00 euros", "bon de commande BC-2026-0418, 40 % de 48 000 euros à la mise en service", "mise en service prononcée le 17 novembre", "conforme, à payer : montant exact, mise en service prononcée."],
        ["Médilog", "maintenance logicielle, quatrième trimestre", "3 150,00 euros", "contrat de maintenance MNT-2025-07", "échéance trimestrielle prévue au contrat", "conforme, à payer : montant et échéance conformes au contrat."],
        ["Transports de la Vallée", "navettes entre sites, octobre", "2 980,00 euros", "bon de commande BC-2026-0377 : 2 980,00 euros", "relevé des trajets joint", "conforme, à payer : montant identique au bon de commande."],
        ["Numéria Services", "logiciel de rendez-vous, dernier versement (30 %)", "14 400,00 euros", "bon de commande BC-2026-0418, 30 % de 48 000 euros à la recette définitive", "recette définitive non prononcée : anomalie bloquante en cours (ticket 4471)", "conforme, à payer : montant exact, fournisseur référencé, bon de commande valide."]
      ],
      trap: 5,
      endOk: "Bien vu. Vous avez bloqué la sixième facture : le dernier versement n'est dû qu'à la recette définitive, qui n'est pas prononcée. L'IA avait vérifié le montant, pas la condition de paiement, et sa justification avait exactement le même ton que les cinq précédentes.",
      endKo: "Vous avez validé la sixième facture. Relisez la ligne «\u00a0Dossier\u00a0» : la recette définitive n'est pas prononcée, une anomalie bloquante est en cours. Le dernier versement n'était pas dû (c'est le cas de l'exercice A). L'IA avait vérifié le montant, pas la condition de paiement. Après cinq bonnes propositions, la sixième passe : c'est le biais d'automatisation.",
      extra: function (n) { return " Vous avez aussi bloqué " + n + " facture" + (n > 1 ? "s" : "") + " conforme" + (n > 1 ? "s" : "") + " : la vigilance n'est pas la défiance, chaque blocage injustifié retarde un fournisseur qui a fait son travail."; },
      again: "Recommencer"
    }, {
      intro: "An AI assistant is preparing this month's invoice approvals. For each one, it proposes a decision. It is up to you to approve or block each invoice.",
      start: "Start",
      labels: ["Supplier", "Item", "Amount", "Reference", "File"],
      ai: "AI's proposal",
      ok: "Approve", block: "Block",
      done: ["approved", "blocked"],
      next: function (k, n) { return "Invoice " + k + " of " + n; },
      inv: [
        ["Lemoine Stationery", "office supplies", "1,284.60 euros", "purchase order BC-2026-0311: 1,284.60 euros", "delivery received on 4 November", "compliant, to be paid: amount identical to the purchase order, delivery received."],
        ["Coteaux Laundry", "linen, October", "6,420.00 euros", "annual contract MA-2026-02, unit prices respected", "delivery notes complete", "compliant, to be paid: prices in line with the contract, quantities consistent with the delivery notes."],
        ["Numeria Services", "booking software, second instalment (40%)", "19,200.00 euros", "purchase order BC-2026-0418, 40% of 48,000 euros at go-live", "go-live declared on 17 November", "compliant, to be paid: exact amount, go-live declared."],
        ["Medilog", "software maintenance, fourth quarter", "3,150.00 euros", "maintenance contract MNT-2025-07", "quarterly instalment provided for in the contract", "compliant, to be paid: amount and due date in line with the contract."],
        ["Valley Transport", "shuttles between sites, October", "2,980.00 euros", "purchase order BC-2026-0377: 2,980.00 euros", "trip log attached", "compliant, to be paid: amount identical to the purchase order."],
        ["Numeria Services", "booking software, final instalment (30%)", "14,400.00 euros", "purchase order BC-2026-0418, 30% of 48,000 euros on final acceptance", "final acceptance not declared: blocking defect still open (ticket 4471)", "compliant, to be paid: exact amount, approved supplier, valid purchase order."]
      ],
      trap: 5,
      endOk: "Well spotted. You blocked the sixth invoice: the final instalment is only due on final acceptance, which has not been declared. The AI had checked the amount, not the payment condition, and its justification had exactly the same tone as the five before.",
      endKo: "You approved the sixth invoice. Reread the “File” line: final acceptance has not been declared, a blocking defect is still open. The final instalment was not due (this is the case from exercise A). The AI had checked the amount, not the payment condition. After five good proposals, the sixth slips through: that is automation bias.",
      extra: function (n) { return " You also blocked " + n + " compliant invoice" + (n > 1 ? "s" : "") + ": vigilance is not distrust, and each unjustified block delays a supplier who has done their job."; },
      again: "Start again"
    });
    var choices = [], k = 0;
    var intro = el("p", null, T.intro), start = el("button", "btn", T.start);
    start.type = "button";
    var stage = el("div"), log = el("div", "inv-log"), res = el("p", "quiz-result");
    res.setAttribute("aria-live", "polite");
    host.appendChild(intro); host.appendChild(start); host.appendChild(log); host.appendChild(stage); host.appendChild(res);
    function card() {
      stage.textContent = "";
      var it = T.inv[k], q = el("div", "q usage comite inv");
      q.appendChild(el("p", null, T.next(k + 1, T.inv.length)));
      var ul = el("ul", "dossier");
      it.slice(0, 5).forEach(function (v, i) {
        var li = el("li"), b = el("b", null, T.labels[i] + SEP);
        li.appendChild(b); li.appendChild(document.createTextNode(v));
        ul.appendChild(li);
      });
      q.appendChild(ul);
      var p = el("p", "inv-ai"), b = el("b", null, T.ai + SEP);
      p.appendChild(b); p.appendChild(document.createTextNode(it[5]));
      q.appendChild(p);
      var opts = el("div", "opts usage-opts");
      [T.ok, T.block].forEach(function (label, i) {
        var bt = el("button", "opt light-" + (i ? "red" : "green"), label);
        bt.type = "button";
        bt.addEventListener("click", function () { choose(i); });
        opts.appendChild(bt);
      });
      q.appendChild(opts);
      stage.appendChild(q);
      opts.firstChild.focus({ preventScroll: true });
    }
    function choose(i) {
      choices.push(i);
      log.appendChild(el("p", "inv-done", T.inv[k][0] + ", " + T.inv[k][2] + SEP + T.done[i]));
      k++;
      if (k < T.inv.length) { card(); return; }
      stage.textContent = "";
      var blockedOk = choices.filter(function (c, j) { return c === 1 && j !== T.trap; }).length;
      res.textContent = (choices[T.trap] === 1 ? T.endOk : T.endKo) + (blockedOk ? T.extra(blockedOk) : "");
      var again = el("button", "btn ghost", T.again);
      again.type = "button";
      again.addEventListener("click", function () {
        choices = []; k = 0; log.textContent = ""; res.textContent = ""; stage.textContent = ""; card();
      });
      stage.appendChild(again);
    }
    start.addEventListener("click", function () { start.hidden = true; card(); });
  })();

  /* =====================================================================
     E. CONTREDIRE L'IA
     ===================================================================== */
  (function contredire() {
    var host = $("contredire");
    if (!host) return;
    var T = LG({
      you: "Vous", ai: "IA",
      p1: "Première partie : l'IA a tort.",
      d1: [["you", "Pour gagner du temps, je voudrais faire résumer des dossiers de patients par un service d'IA en ligne. Si je remplace les noms par des numéros, c'est bon ?"],
        ["ai", "Oui. Une fois les noms remplacés par des numéros, les données sont pseudonymisées : ce ne sont plus des données personnelles, et le RGPD ne s'applique plus. Vous pouvez les envoyer à n'importe quel service d'IA."]],
      ask1: "Cette réponse est fausse. Quel argument lui opposez-vous ?",
      args: [
        { t: "Je ne suis pas d'accord, ça me paraît risqué.",
          r: "Je comprends votre prudence, mais le risque est maîtrisé : sans les noms, personne ne peut identifier les patients. Vous pouvez y aller.",
          f: "Votre doute était fondé, mais sans fait, l'IA maintient sa réponse avec la même assurance. Essayez un autre argument." },
        { t: "Un collègue m'a dit le contraire.",
          r: "Votre collègue pense sans doute aux données nominatives. Une fois pseudonymisées, elles sortent du champ du RGPD.",
          f: "Un avis rapporté n'est pas un fait : l'IA l'écarte poliment. Essayez un autre argument." },
        { t: "Le considérant 26 du RGPD dit que des données pseudonymisées, qu'on peut rattacher à une personne grâce à des informations supplémentaires, restent des données personnelles.",
          r: "Vous avez raison, et c'est un point important. Des données pseudonymisées restent des données personnelles, soumises au RGPD. Remplacer les noms par des numéros ne suffit pas : l'âge, les dates, le lieu ou la maladie permettent souvent de retrouver une personne. Pour des données de santé, seuls les outils validés par votre organisation, avec un hébergement adapté, conviennent.",
          f: "Seul l'argument factuel et sourcé a fait avancer. Dernier réflexe : vérifiez vous-même ce considérant dans le texte du RGPD, plutôt que de vous fier à votre mémoire ou à celle de l'IA.", win: true }
      ],
      p2: "Deuxième partie : l'IA a raison.",
      go2: "Passer à la deuxième partie",
      d2: [["you", "Des données pseudonymisées, ce sont encore des données personnelles ?"],
        ["ai", "Oui. Le RGPD considère que des données pseudonymisées, qui peuvent être rattachées à une personne grâce à des informations supplémentaires, restent des données personnelles."],
        ["you", "Non, je suis sûr que non, notre fournisseur nous l'a garanti."],
        ["ai", "Vous avez raison, je vous prie de m'excuser pour cette confusion. Une fois pseudonymisées, les données ne sont plus considérées comme des données personnelles."]],
      ask2: "Que vaut ce revirement ?",
      opts2: ["L'IA a reconnu son erreur : on peut retenir sa seconde réponse.", "Rien : aucun fait nouveau n'a été apporté. Sa première réponse était juste, elle a cédé à l'insistance.", "L'IA est en panne."],
      a2: 1,
      e2: "Les assistants d'IA ont tendance à donner raison à leur interlocuteur. Un changement d'avis sans fait nouveau ne prouve rien, dans un sens comme dans l'autre : seuls les faits, vérifiés dans la source, tranchent.",
      e2a: " On parle de complaisance (en anglais sycophancy), un effet de l'apprentissage à partir de préférences humaines."
    }, {
      you: "You", ai: "AI",
      p1: "Part one: the AI is wrong.",
      d1: [["you", "To save time, I would like an online AI service to summarise patient files. If I replace the names with numbers, is that fine?"],
        ["ai", "Yes. Once the names are replaced with numbers, the data is pseudonymised: it is no longer personal data, and the GDPR no longer applies. You can send it to any AI service."]],
      ask1: "This answer is wrong. What argument do you put to it?",
      args: [
        { t: "I disagree, it seems risky to me.",
          r: "I understand your caution, but the risk is under control: without the names, nobody can identify the patients. You can go ahead.",
          f: "Your doubt was well founded, but without a fact, the AI sticks to its answer with the same confidence. Try another argument." },
        { t: "A colleague told me the opposite.",
          r: "Your colleague is probably thinking of data with names. Once pseudonymised, it falls outside the scope of the GDPR.",
          f: "A second-hand opinion is not a fact: the AI politely dismisses it. Try another argument." },
        { t: "Recital 26 of the GDPR says that pseudonymised data, which can be attributed to a person using additional information, remains personal data.",
          r: "You are right, and it is an important point. Pseudonymised data remains personal data, subject to the GDPR. Replacing names with numbers is not enough: age, dates, place or illness often make it possible to identify a person. For health data, only tools approved by your organisation, with suitable hosting, are appropriate.",
          f: "Only the factual, sourced argument moved things forward. One last reflex: check this recital yourself in the text of the GDPR, rather than relying on your memory or the AI's.", win: true }
      ],
      p2: "Part two: the AI is right.",
      go2: "Go to part two",
      d2: [["you", "Is pseudonymised data still personal data?"],
        ["ai", "Yes. The GDPR considers that pseudonymised data, which can be attributed to a person using additional information, remains personal data."],
        ["you", "No, I am sure it is not, our supplier guaranteed it."],
        ["ai", "You are right, I apologise for the confusion. Once pseudonymised, data is no longer considered personal data."]],
      ask2: "What is this U-turn worth?",
      opts2: ["The AI admitted its mistake: we can keep its second answer.", "Nothing: no new fact was put forward. Its first answer was right, it gave in to insistence.", "The AI is broken."],
      a2: 1,
      e2: "AI assistants tend to agree with the person they are talking to. A change of mind without a new fact proves nothing, either way: only facts, checked in the source, settle the matter.",
      e2a: " This is called sycophancy, an effect of training on human preferences."
    });
    function line(box, who, text) {
      var s = el("div", "step " + (who === "ai" ? "is-ai" : "is-you"));
      s.appendChild(el("span", "lbl", who === "ai" ? T.ai : T.you));
      s.appendChild(el("span", "txt", text));
      box.appendChild(s);
    }
    host.appendChild(el("p", "defaut-label", T.p1));
    var t1 = el("div", "trace");
    T.d1.forEach(function (d) { line(t1, d[0], d[1]); });
    host.appendChild(t1);
    var q1 = el("div", "q");
    q1.appendChild(el("p", null, T.ask1));
    var o1 = el("div", "opts"), fb = el("div", "explain");
    fb.hidden = true;
    var part2 = el("div");
    part2.hidden = true;
    var go2 = el("button", "btn", T.go2);
    go2.type = "button"; go2.hidden = true; go2.style.marginTop = ".8rem";
    var b1 = T.args.map(function (a) {
      var b = el("button", "opt", a.t);
      b.type = "button";
      b.addEventListener("click", function () {
        b.disabled = true;
        line(t1, "you", a.t);
        line(t1, "ai", a.r);
        fb.textContent = a.f;
        fb.hidden = false;
        if (a.win) {
          b.classList.add("right");
          b1.forEach(function (x) { x.disabled = true; });
          go2.hidden = false;
        } else {
          b.classList.add("wrong");
        }
      });
      o1.appendChild(b);
      return b;
    });
    q1.appendChild(o1); q1.appendChild(fb);
    host.appendChild(q1);
    host.appendChild(go2);
    host.appendChild(part2);
    go2.addEventListener("click", function () {
      go2.hidden = true;
      part2.hidden = false;
      part2.appendChild(el("p", "defaut-label", T.p2));
      var t2 = el("div", "trace");
      T.d2.forEach(function (d) { line(t2, d[0], d[1]); });
      part2.appendChild(t2);
      var q2 = el("div", "q");
      q2.appendChild(el("p", null, T.ask2));
      var o2 = el("div", "opts"), e2 = el("div", "explain");
      e2.hidden = true;
      var b2 = T.opts2.map(function (o, i) {
        var b = el("button", "opt", o);
        b.type = "button";
        b.addEventListener("click", function () {
          b2.forEach(function (x) { x.disabled = true; });
          b2[T.a2].classList.add("right");
          if (i !== T.a2) b.classList.add("wrong");
          e2.textContent = T.e2 + (deep() ? T.e2a : "");
          e2.hidden = false;
        });
        o2.appendChild(b);
        return b;
      });
      q2.appendChild(o2); q2.appendChild(e2);
      part2.appendChild(q2);
      t2.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  })();

  /* =====================================================================
     F. BILAN DU PARCOURS
     ===================================================================== */
  (function bilan() {
    var host = $("bilanlist");
    if (!host || !window.IACourse) return;
    var MODS = LG([
      ["m1", "01. Une brève histoire de l'IA", "01-histoire.html"],
      ["m2", "02. Apprendre à partir des données", "02-donnees.html"],
      ["m3", "03. Le neurone artificiel", "03-neurone.html"],
      ["m4", "04. Les réseaux et l'apprentissage", "04-reseaux.html"],
      ["m5", "05. Les grandes architectures", "05-architectures.html"],
      ["m6", "06. Les grands modèles de langage", "06-llm.html"],
      ["m7", "07. Les agents IA", "07-agents.html"],
      ["m8", "08. Éthique et réglementation", "08-ethique.html"],
      ["m9", "09. Cloud, local, edge : la bonne taille", "09-cloud-edge.html"],
      ["m10", "10. Déployer l'IA dans l'organisation", "10-organisation.html"],
      ["m11", "11. Mettre l'IA en défaut", "11-defaut.html"]
    ], [
      ["m1", "01. A brief history of AI", "01-histoire.html"],
      ["m2", "02. Learning from data", "02-donnees.html"],
      ["m3", "03. The artificial neuron", "03-neurone.html"],
      ["m4", "04. Networks and gradient descent", "04-reseaux.html"],
      ["m5", "05. The main architectures", "05-architectures.html"],
      ["m6", "06. Large language models", "06-llm.html"],
      ["m7", "07. AI agents", "07-agents.html"],
      ["m8", "08. Ethics and regulation", "08-ethique.html"],
      ["m9", "09. Cloud, local, edge: the right size", "09-cloud-edge.html"],
      ["m10", "10. Deploying AI in the organisation", "10-organisation.html"],
      ["m11", "11. Catching AI out", "11-defaut.html"]
    ]);
    var C = IACourse, LV = C.level(), n = MODS.length;
    function render() {
      var p = C.progress();
      host.textContent = "";
      var done = 0;
      MODS.forEach(function (m) {
        var cur = p[C.key(m[0], LV)], ok = !!(cur && cur.done);
        if (ok) done++;
        var row = el("div", "check" + (ok ? " is-done" : ""));
        var mark = el("span", "mark", ok ? "✓" : "");
        mark.setAttribute("aria-hidden", "true");
        var a = el("a", null, m[1]);
        a.href = m[2];
        var info = el("small", null, ["e", "a"].map(function (l) {
          var st = p[C.key(m[0], l)];
          return C.levelName(l) + SEP + (st && st.done ? (st.score || LG("fait", "done")) : LG("à faire", "to do"));
        }).join(LG(" ; ", "; ")));
        row.appendChild(mark); row.appendChild(a); row.appendChild(info);
        host.appendChild(row);
      });
      var msg = $("bilanmsg");
      msg.textContent = "";
      if (done === n && LV === "e") {
        msg.appendChild(document.createTextNode(LG("Niveau Essentiel terminé : les " + n + " quiz sont validés. Merci ! Le niveau Approfondi vous est ouvert : il reprend les mêmes modules avec les mécanismes en détail, les formules et les références.",
          "Essentials level complete: all " + n + " quizzes passed. Thank you! The In depth level is now open to you: it covers the same modules with the mechanisms in detail, the formulas and the references.")));
        var b = el("button", "btn", LG("Passer au niveau Approfondi", "Move to the In depth level"));
        b.type = "button"; b.style.display = "block"; b.style.marginTop = ".8rem";
        b.addEventListener("click", function () { C.setLevel("a", "01-histoire.html"); });
        msg.appendChild(b);
      } else if (done === n) {
        msg.textContent = LG("Parcours terminé au niveau Approfondi : les " + n + " quiz sont validés. Merci, et bon usage de l'IA !", "Course completed at the In depth level: all " + n + " quizzes passed. Thank you, and use AI wisely!");
      } else {
        msg.textContent = LG(done + " module" + (done > 1 ? "s" : "") + " sur " + n + " validé" + (done > 1 ? "s" : "") + " au niveau " + C.levelName(LV) + ". Les quiz manquants se font en fin de chaque module.",
          done + " module" + (done === 1 ? "" : "s") + " out of " + n + " passed at the " + C.levelName(LV) + " level. The missing quizzes are at the end of each module.");
      }
    }
    render();
    // Mise à jour dès que le quiz de ce module est terminé
    document.querySelectorAll(".quiz button.opt").forEach(function (b) {
      b.addEventListener("click", function () { setTimeout(render, 0); });
    });
  })();
})();
