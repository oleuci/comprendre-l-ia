/* Module 10 : déployer l'IA dans l'organisation.
   1. Exercice « vous siégez au comité IA » (trois projets fictifs)
   2. Grille d'évaluation d'un projet d'IA
   Tout est calculé dans le navigateur. */
(function () {
  "use strict";
  var LG = window.IACourse ? IACourse.L : function (f) { return f; };
  function $(id) { return document.getElementById(id); }

  /* =====================================================================
     1. COMITÉ IA
     ===================================================================== */
  (function comiteDemo() {
    var host = $("comitelist");
    if (!host) return;
    var OPTS = LG(["Accepter", "Ajuster (accepter sous conditions)", "Refuser"], ["Accept", "Adjust (accept with conditions)", "Refuse"]);
    var ITEMS = LG([
      { title: "Projet A : un assistant de rédaction pour les services administratifs",
        d: [
          ["Usage", "rédaction et reformulation de courriers, de notes et de comptes rendus de réunion dans les services administratifs et techniques."],
          ["Outil", "modèle hébergé dans l'Union européenne par un prestataire européen ; le contrat exclut toute réutilisation des données."],
          ["Données", "aucune donnée personnelle sensible ; la charte rappelle l'interdiction d'y saisir des données de patients ou de clients."],
          ["Déploiement", "pilote de trois mois avec 40 volontaires, formation d'une heure, mesure du temps réellement gagné."],
          ["Sécurité", "connexion avec le compte de l'organisation, journalisation activée."]
        ],
        a: 0,
        e: "Usage à faible risque, contrat protecteur, pilote mesuré, formation prévue : le dossier est solide. Point de vigilance pour le bilan du pilote : les courriers des ressources humaines contiennent des données personnelles des agents, à traiter avec la même prudence." },
      { title: "Projet B : la transcription automatique des consultations",
        d: [
          ["Usage", "un éditeur propose d'enregistrer les consultations externes et d'en rédiger automatiquement le compte rendu ; gain annoncé de 20 minutes par jour et par médecin."],
          ["Hébergement", "certifié HDS, en France."],
          ["Contrat", "l'éditeur peut conserver les enregistrements deux ans « pour améliorer le service »."],
          ["Patients", "aucune information des patients n'est prévue."],
          ["Circuit", "le compte rendu est versé directement au dossier patient, sans relecture."]
        ],
        a: 1,
        e: "Le bénéfice est réel et l'hébergement conforme, mais trois points bloquent en l'état : supprimer la réutilisation des enregistrements, informer les patients et leur permettre de refuser, imposer la relecture par le médecin avant tout versement au dossier. S'y ajoutent l'analyse d'impact avec le DPO, la consultation des instances et un pilote qui mesure le gain net." },
      { title: "Projet C : le tri automatique des candidatures",
        d: [
          ["Usage", "un service recrutement veut trier les quelque 300 candidatures reçues chaque année pour des postes de techniciens."],
          ["Outil", "un service en ligne gratuit, sans contrat, auquel on envoie les CV."],
          ["Fonctionnement", "l'outil attribue une note sur 100 ; les candidatures sous 60 sont écartées sans être lues."],
          ["Critères", "inconnus : l'éditeur ne les publie pas."]
        ],
        a: 2,
        e: "Le recrutement est un domaine à haut risque de l'AI Act ; écarter des candidats sans intervention humaine est une décision entièrement automatisée, encadrée par l'article 22 du RGPD ; les CV partent sans contrat ; les critères opaques peuvent pénaliser, par exemple, les interruptions de carrière. Le besoin est légitime : on peut chercher un outil conforme qui aide au tri, avec une lecture humaine de chaque candidature." }
    ], [
      { title: "Project A: a writing assistant for administrative departments",
        d: [
          ["Use", "drafting and rephrasing letters, memos and meeting minutes in administrative and technical departments."],
          ["Tool", "a model hosted in the European Union by a European provider; the contract rules out any reuse of the data."],
          ["Data", "no sensitive personal data; the policy restates the ban on entering patient or customer data."],
          ["Roll-out", "a three-month pilot with 40 volunteers, one hour of training, measurement of the time actually saved."],
          ["Security", "sign-in with the organisation's account, logging switched on."]
        ],
        a: 0,
        e: "A low-risk use, a protective contract, a measured pilot, training planned: the case is solid. One point to watch when reviewing the pilot: letters from human resources contain staff members' personal data, to be handled with the same care." },
      { title: "Project B: automatic transcription of consultations",
        d: [
          ["Use", "a vendor offers to record outpatient consultations and draft the report automatically; a claimed saving of 20 minutes a day per doctor."],
          ["Hosting", "certified for health data (HDS), in France."],
          ["Contract", "the vendor may keep the recordings for two years \u201cto improve the service\u201d."],
          ["Patients", "no information for patients is planned."],
          ["Workflow", "the report goes straight into the patient record, without review."]
        ],
        a: 1,
        e: "The benefit is real and the hosting compliant, but three points block it as it stands: remove the reuse of recordings, inform patients and let them refuse, require the doctor to review before anything goes into the record. Add to that the impact assessment with the DPO, consulting staff representative bodies and a pilot that measures the net gain." },
      { title: "Project C: automatic sorting of job applications",
        d: [
          ["Use", "a recruitment team wants to sort the 300 or so applications received each year for technician posts."],
          ["Tool", "a free online service, with no contract, to which the CVs are sent."],
          ["How it works", "the tool gives a score out of 100; applications below 60 are rejected without being read."],
          ["Criteria", "unknown: the vendor does not publish them."]
        ],
        a: 2,
        e: "Recruitment is a high-risk area under the AI Act; rejecting applicants without human involvement is a solely automated decision, governed by Article 22 of the GDPR; the CVs are sent off with no contract; opaque criteria can penalise, for example, career breaks. The need is legitimate: you can look for a compliant tool that helps with sorting, with a human reading every application." }
    ]);
    var answered = 0, good = 0, score = $("comitescore");
    ITEMS.forEach(function (it) {
      var q = document.createElement("div");
      q.className = "q usage comite";
      var h = document.createElement("p");
      h.textContent = it.title;
      q.appendChild(h);
      var ul = document.createElement("ul");
      ul.className = "dossier";
      it.d.forEach(function (row) {
        var li = document.createElement("li"), b = document.createElement("b");
        b.textContent = row[0] + LG(" : ", ": ");
        li.appendChild(b); li.appendChild(document.createTextNode(row[1]));
        ul.appendChild(li);
      });
      q.appendChild(ul);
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
      ex.className = "explain"; ex.hidden = true;
      q.appendChild(ex);
      btns.forEach(function (b, i) {
        b.addEventListener("click", function () {
          btns.forEach(function (o) { o.disabled = true; });
          btns[it.a].classList.add("right");
          if (i === it.a) good++; else b.classList.add("wrong");
          answered++;
          ex.textContent = (i === it.a ? LG("C'est aussi l'avis du comité. ", "The committee agrees. ") : LG("Le comité a choisi : ", "The committee chose: ") + OPTS[it.a].toLowerCase() + ". ") + it.e;
          ex.hidden = false;
          score.textContent = answered < ITEMS.length
            ? answered + " / " + ITEMS.length + LG(" projets examinés", " projects reviewed")
            : good + " / " + ITEMS.length + LG(" décisions identiques à celles du comité. ", " decisions identical to the committee's. ") + (good === ITEMS.length
              ? LG("Vous avez le réflexe de chercher les conditions qui rendent un projet acceptable, et de refuser quand elles ne peuvent pas être réunies.", "You instinctively look for the conditions that make a project acceptable, and refuse when they cannot be met.")
              : LG("Relisez les avis : un bon comité ne dit ni oui à tout ni non à tout, il cherche les conditions.", "Reread the opinions: a good committee neither says yes to everything nor no to everything, it looks for the conditions."));
        });
      });
      host.appendChild(q);
    });
  })();

  /* =====================================================================
     2. GRILLE D'ÉVALUATION D'UN PROJET D'IA
     ===================================================================== */
  (function gridDemo() {
    var host = $("gridlist");
    if (!host) return;
    var ITEMS = LG([
      "Le besoin et le bénéfice attendu pour les personnes concernées ou les équipes sont clairement définis.",
      "On sait dans quelle catégorie de risque de l'AI Act l'outil se situe, et s'il relève d'une réglementation sectorielle (dispositif médical, par exemple).",
      "Ses performances ont été évaluées sur des cas comparables aux nôtres.",
      "Sa performance par sous-groupe est connue (âge, sexe, territoire, type d'appareil).",
      "Le délégué à la protection des données est associé ; une analyse d'impact (AIPD) est faite si nécessaire.",
      "Les données restent dans un hébergement de confiance (Union européenne, certifié HDS pour les données de santé) et les flux sortants sont maîtrisés.",
      "Seules les données utiles sont traitées (minimisation).",
      "Le contrôle humain est organisé : qui valide, et qui peut passer outre la suggestion de l'outil.",
      "Les utilisateurs sont formés, y compris aux limites de l'outil.",
      "Les personnes concernées (clients, usagers, patients, salariés) sont informées de l'usage de l'IA.",
      "Un suivi dans la durée est prévu : dérive des performances, signalement des incidents.",
      "Le coût, l'empreinte environnementale, la taille de modèle adaptée (module 09) et la réversibilité (pouvoir changer de fournisseur) sont évalués."
    ], [
      "The need and the expected benefit for the people concerned or the teams are clearly defined.",
      "We know which AI Act risk category the tool falls into, and whether it comes under sector-specific regulation (a medical device, for example).",
      "Its performance has been evaluated on cases comparable to ours.",
      "Its performance by subgroup is known (age, sex, area, type of device).",
      "The data protection officer is involved; a data protection impact assessment (DPIA) is carried out if necessary.",
      "The data stays in trusted hosting (European Union, certified health data hosting for health data) and outgoing flows are controlled.",
      "Only the necessary data is processed (data minimisation).",
      "Human oversight is organised: who approves, and who can override the tool's suggestion.",
      "Users are trained, including on the tool's limits.",
      "The people concerned (customers, service users, patients, employees) are informed that AI is being used.",
      "Ongoing monitoring is planned: performance drift, incident reporting.",
      "The cost, the environmental footprint, the right model size (module 09) and reversibility (being able to change provider) have been assessed."
    ]);
    var boxes = ITEMS.map(function (txt, i) {
      var lab = document.createElement("label");
      lab.className = "check";
      var cb = document.createElement("input");
      cb.type = "checkbox"; cb.id = "grid" + i;
      var span = document.createElement("span");
      span.textContent = txt;
      lab.appendChild(cb); lab.appendChild(span);
      host.appendChild(lab);
      cb.addEventListener("change", update);
      return cb;
    });
    function update() {
      var n = boxes.filter(function (b) { return b.checked; }).length;
      $("gridscore").textContent = n + " / " + ITEMS.length;
      var v;
      if (n === ITEMS.length) v = LG("Toutes les questions sont couvertes : le projet est prêt à être présenté à vos référents (DPO, sécurité, direction, instances).", "All the questions are covered: the project is ready to be presented to your advisers (DPO, security, management, staff bodies).");
      else if (n >= 9 && !boxes[0].checked + !boxes[1].checked + !boxes[4].checked + !boxes[5].checked + !boxes[7].checked === 0) v = LG("Presque : les points non cochés sont à traiter avant le déploiement.", "Almost: the unticked points need dealing with before roll-out.");
      else if (n >= 9) v = LG("Presque complet, mais pas déployable en l'état.", "Nearly complete, but not deployable as it stands.");
      else if (n >= 5) v = LG("Des angles morts importants : à compléter avant d'aller plus loin.", "Significant blind spots: fill them in before going further.");
      else v = LG("Projet encore à cadrer : commencez par le besoin, la nature réglementaire de l'outil et l'association du DPO.", "The project still needs framing: start with the need, the tool's regulatory status and involving the DPO.");
      // Points bloquants : sans eux, aucun déploiement, quel que soit le score
      var KEY = [[0, LG("le besoin", "the need")], [1, LG("le statut réglementaire", "the regulatory status")], [4, LG("le DPO", "the DPO")],
                 [5, LG("l'hébergement", "the hosting")], [7, LG("le contrôle humain", "human oversight")]];
      var miss = KEY.filter(function (k) { return !boxes[k[0]].checked; }).map(function (k) { return k[1]; });
      if (miss.length && n >= 5) v += LG(" Point" + (miss.length > 1 ? "s" : "") + " bloquant" + (miss.length > 1 ? "s" : "") + " à régler en priorité : " + miss.join(", ") + ".",
        " Blocking point" + (miss.length > 1 ? "s" : "") + " to settle first: " + miss.join(", ") + ".");
      $("gridverdict").textContent = v;
    }
    update();
  })();
})();
