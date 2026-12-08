/* Page d'accueil : choix du niveau et questionnaire d'orientation.
   Les réponses ne sont pas enregistrées ; seul le niveau choisi l'est (localStorage). */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  var C = window.IACourse;
  if (!C || !$("orientation")) return;
  var L = C.L;

  // Cartes de niveau : niveau en cours mis en évidence, boutons de choix
  document.querySelectorAll(".levelcard").forEach(function (card) {
    var lv = card.getAttribute("data-lv"), btn = card.querySelector("[data-setlv]");
    if (!btn) return;                 // carte Basique : simple lien vers le parcours découverte
    if (C.levelChosen() && C.level() === lv) {
      card.classList.add("current");
      btn.textContent = L("Niveau en cours", "Current level");
      btn.classList.add("ghost");
    }
    btn.addEventListener("click", function () { C.setLevel(lv, "#parcours"); });
  });

  // Questionnaire ouvert d'office tant qu'aucun niveau n'a été choisi
  if (!C.levelChosen()) $("orientq").open = true;

  // Niveau Essentiel terminé : invitation au niveau Approfondi
  (function next() {
    var p = C.progress(), all = true, allA = true;
    for (var i = 1; i <= 10; i++) {
      if (!(p["m" + i] && p["m" + i].done)) all = false;
      if (!(p["m" + i + "a"] && p["m" + i + "a"].done)) allA = false;
    }
    var box = $("lvlnext");
    if (allA) {
      box.textContent = L("Vous avez terminé le parcours au niveau Approfondi. Bravo, et bon usage de l'IA !",
        "You have completed the course at the In depth level. Well done, and use AI wisely!");
      box.hidden = false;
    } else if (all && C.level() === "e") {
      var strong = document.createElement("strong");
      strong.textContent = L("Niveau Essentiel terminé : bravo !", "Essentials level completed: well done!");
      box.appendChild(strong);
      box.appendChild(document.createTextNode(L("Envie d'aller plus loin ? Le niveau Approfondi reprend les mêmes modules, avec les mécanismes en détail. ",
        "Want to go further? The In depth level covers the same modules, with the mechanisms in detail. ")));
      var b = document.createElement("button");
      b.type = "button"; b.className = "btn"; b.textContent = L("Passer au niveau Approfondi", "Switch to the In depth level");
      b.style.marginTop = ".6rem"; b.style.display = "block";
      b.addEventListener("click", function () { C.setLevel("a", "modules/01-histoire.html"); });
      box.appendChild(b);
      box.hidden = false;
    }
  })();

  /* Questionnaire : besoin, envie, aisance avec les formules, trois questions de connaissance.
     Les questions de connaissance corrigent l'auto-évaluation, souvent trompeuse dans les deux sens. */
  var QS = L([
    { q: "Dans votre travail, l'IA vous concerne surtout pour :", o: [
      ["L'utiliser au quotidien (rédiger, résumer, rechercher)", 0],
      ["Encadrer une équipe ou décider de projets", 1],
      ["Concevoir, évaluer ou administrer des outils", 2]] },
    { q: "Ce que vous attendez de ce parcours :", o: [
      ["L'essentiel, pour être à l'aise et prudent", 0],
      ["Comprendre les grandes idées, sans trop de technique", 1],
      ["Comprendre comment ça marche vraiment, formules comprises", 2]] },
    { q: "Une formule comme « z = w × x + b » :", o: [
      ["Me décourage plutôt", 0],
      ["Ne me gêne pas si elle est expliquée", 1],
      ["M'est familière", 2]] },
    { q: "Un modèle réussit 99 % de ses prédictions sur ses données d'entraînement, mais seulement 70 % sur de nouveaux cas. Que s'est-il probablement passé ?", o: [
      ["Les nouveaux cas ont été mal saisis", 0],
      ["Il a appris ses exemples « par cœur » au lieu de généraliser", 1],
      ["Je ne sais pas", 0]] },
    { q: "Un grand modèle de langage, comme ceux des assistants conversationnels, au fond :", o: [
      ["Cherche la réponse dans une base de données vérifiée", 0],
      ["Je ne sais pas", 0],
      ["Prédit, morceau de texte après morceau de texte, la suite la plus plausible", 1]] },
    { q: "La « descente de gradient » sert à :", o: [
      ["Ajuster pas à pas les paramètres d'un modèle pour réduire son erreur", 1],
      ["Compresser des images médicales", 0],
      ["Je ne sais pas", 0]] }
  ], [
    { q: "At work, AI matters to you mainly in order to:", o: [
      ["Use it day to day (writing, summarising, searching)", 0],
      ["Lead a team or decide on projects", 1],
      ["Design, evaluate or run tools", 2]] },
    { q: "What you expect from this course:", o: [
      ["The essentials, to feel at ease and stay careful", 0],
      ["The big ideas, without too much technical detail", 1],
      ["How it really works, formulas included", 2]] },
    { q: "A formula such as \u201cz = w \u00d7 x + b\u201d:", o: [
      ["Rather puts me off", 0],
      ["Is fine if it is explained", 1],
      ["Is familiar to me", 2]] },
    { q: "A model gets 99% of its predictions right on its training data, but only 70% on new cases. What most likely happened?", o: [
      ["The new cases were entered incorrectly", 0],
      ["It learned its examples \u201cby heart\u201d instead of generalising", 1],
      ["I don't know", 0]] },
    { q: "A large language model, like those behind chat assistants, basically:", o: [
      ["Looks up the answer in a verified database", 0],
      ["I don't know", 0],
      ["Predicts, chunk of text after chunk of text, the most plausible continuation", 1]] },
    { q: "\u201cGradient descent\u201d is used to:", o: [
      ["Adjust a model's parameters step by step to reduce its error", 1],
      ["Compress medical images", 0],
      ["I don't know", 0]] }
  ]);
  var ans = QS.map(function () { return null; });
  var host = $("orientlist");
  QS.forEach(function (it, k) {
    var q = document.createElement("div");
    q.className = "q";
    var p = document.createElement("p");
    p.textContent = (k + 1) + ". " + it.q;
    q.appendChild(p);
    var opts = document.createElement("div");
    opts.className = "opts";
    var btns = it.o.map(function (o, i) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "opt"; b.textContent = o[0];
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", function () {
        ans[k] = i;
        btns.forEach(function (x, j) {
          x.classList.toggle("chosen", j === i);
          x.setAttribute("aria-pressed", String(j === i));
        });
        result();
      });
      opts.appendChild(b);
      return b;
    });
    q.appendChild(opts);
    host.appendChild(q);
  });

  function result() {
    var box = $("orientres");
    if (ans.some(function (a) { return a === null; })) return;
    var v = function (k) { return QS[k].o[ans[k]][1]; };
    var role = v(0), envie = v(1), maths = v(2), conn = v(3) + v(4) + v(5);
    var points = role + 1.5 * envie + maths + conn;
    // Attente « l'essentiel », formule décourageante et aucune bonne réponse : le parcours découverte
    var basic = envie === 0 && maths === 0 && conn === 0;
    var rec = basic ? "b" : envie === 0 ? "e" : (points >= 6 ? "a" : "e");
    box.textContent = "";
    var h = document.createElement("p");
    var b = document.createElement("b");
    b.textContent = L("Niveau conseillé : ", "Recommended level: ") + (basic ? L("Basique", "Basic") : C.levelName(rec)) + ". ";
    h.appendChild(b);
    var why;
    if (basic) {
      why = L("Le parcours découverte vous fera comprendre les grandes idées en six petites étapes, chacune avec un jeu guidé pas à pas. Aucune connaissance n'est nécessaire. Le niveau Essentiel restera ouvert ensuite.",
        "The discovery path will help you understand the main ideas in six short steps, each with a game guided step by step. No prior knowledge is needed. The Essentials level stays open afterwards.");
    } else if (rec === "a") {
      why = L("Vous avez déjà des repères et l'envie d'entrer dans les mécanismes : le niveau Approfondi vous donnera les détails techniques, les formules et les références.",
        "You already have some bearings and want to get into the mechanisms: the In depth level will give you the technical details, the formulas and the references.");
    } else if (envie === 2) {
      why = L("Vous voulez aller dans le détail : commencez par l'Essentiel pour poser les bases, le niveau Approfondi vous sera ensuite naturel.",
        "You want the details: start with Essentials to lay the groundwork, and the In depth level will then come naturally.");
    } else {
      why = L("Le niveau Essentiel vous donnera les idées clés et les bons réflexes, sans formules. Le niveau Approfondi restera ouvert si l'envie vient.",
        "The Essentials level will give you the key ideas and the right reflexes, without formulas. The In depth level stays open if you feel like it later.");
    }
    h.appendChild(document.createTextNode(why));
    box.appendChild(h);
    if (conn < 3 && !basic) {
      var c = document.createElement("p");
      c.textContent = L("Bonnes réponses aux questions de connaissance : " + conn + " sur 3. Les réponses se trouvent dans les modules 02, 04 et 06.",
        "Correct answers to the knowledge questions: " + conn + " out of 3. The answers are in modules 02, 04 and 06.");
      box.appendChild(c);
    }
    if (role === 1 && !basic) {
      var m = document.createElement("p");
      m.textContent = L("Comme vous encadrez ou décidez, les modules 08 (éthique et réglementation), 09 (cloud, local, edge) et 10 (déployer l'IA dans l'organisation) vous concernent en priorité.",
        "As you lead or make decisions, modules 08 (ethics and regulation), 09 (cloud, local, edge) and 10 (deploying AI in the organisation) are your priority.");
      box.appendChild(m);
    }
    var row = document.createElement("div");
    row.className = "btn-row";
    if (basic) {
      var go = document.createElement("a");
      go.className = "btn"; go.href = "decouverte/";
      go.textContent = L("Commencer le parcours découverte", "Start the discovery path");
      row.appendChild(go);
    }
    (basic ? ["e"] : [rec, rec === "a" ? "e" : "a"]).forEach(function (l) {
      var bt = document.createElement("button");
      bt.type = "button";
      bt.className = "btn" + (l === rec ? "" : " ghost");
      bt.textContent = l === rec
        ? L("Commencer au niveau " + C.levelName(l), "Start at the " + C.levelName(l) + " level")
        : L("Choisir plutôt le niveau " + C.levelName(l), "Choose the " + C.levelName(l) + " level instead");
      bt.addEventListener("click", function () { C.setLevel(l, "#parcours"); });
      row.appendChild(bt);
    });
    box.appendChild(row);
    box.hidden = false;
  }
})();
