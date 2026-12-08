/* Module 06 : trois démos :
   1) découpage en tokens (simplifié, inspiré des tokenizers à sous-mots)
   2) mini-modèle de langage à trigrammes entraîné sur un corpus fictif, avec température
   3) RAG : recherche dans 6 procédures internes fictives et assemblage du prompt
   100 % local, aucune dépendance, aucun appel réseau. */
(function () {
  "use strict";
  var LG = window.IACourse ? IACourse.L : function (f) { return f; };
  var PC = LG(" %", "%");
  function dc(s) { return LG(s.replace(".", ","), s); }
  function Q(s) { return LG("« " + s + " »", "\u201c" + s + "\u201d"); }
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* =====================================================================
     1. TOKENS
     ===================================================================== */
  (function tokDemo() {
    var input = $("tokinput"); if (!input) return;
    var COMMON = LG(("le la les un une des de du et ou à au aux en dans par pour sur sous avec sans est sont a ont été être avoir il elle ils elles on nous vous je ce cette ces son sa ses leur qui que dont où ne pas plus très bien mais car si depuis avant après entre chez comme tout tous " +
      "patient patients médecin médecins infirmière traitement soin soins santé hôpital service ans an jour jours mois fois deux trois quatre cinq six dix présente fait peut doit prise mal douleur fièvre toux sang cœur dose nuit matin soir semaine normal normale " +
      "the of and to in is a for with on at was were has have his her he she it this that patient treatment since years old admitted chest pain breath shortness meeting moved thursday because server outage please confirm client before after").split(" "), ("the of and to in is a an for with on at by from as was were be been are has have had his her he she it they we you i this that these those which who what not no or but if so all any some more most very well please thank thanks confirm meeting thursday monday friday client service team before after noon morning evening day days week month year time because server outage moved new old small large first last next " +
      "patient patients doctor nurse treatment care health hospital pain fever cough blood heart dose night normal history chest since years admitted breath shortness " +
      "le la les de et un une est").split(" "));
    var COMMONSET = {};
    COMMON.forEach(function (w) { COMMONSET[w] = 1; });
    var PIECES = LG(("hyper hypo anti cardio gastro neuro pneumo hémato néphro dermato radio chimio écho thérap path logie logue ique iques ite ose ase ine ines ale ales elle elles ement ment tion tions sion eur euse ée ées és er ir ant ent able isme iste ence ance ité oire aire " +
      "gram graph scop tomie ectomie algie émie urie trans inter pré post sous con com pro dé ré in im dis " +
      "tension artér artéri vein card hépat rén pulmon cérébr médic ament ordonn consult hospital urgen diagnos sympt infect bactér vir chron insuff cholé cyst stérol thorac abdomin " +
      "an on en ou ai ei au eau oi ui ch ph th qu gn ll tt ss rr mm nn pp " +
      "ad mit ted ness ing").split(" "), ("hyper hypo anti cardio gastro neuro pneumo haemat nephr dermat radio chemo echo therap path ology ologist ic ics itis osis ase ine al ally ment tion tions sion er ers ing ed ness able ism ist ence ance ity ory ary ous ive ly " +
      "gram graph scop tomy ectomy algia aemia uria trans inter pre post sub con com pro de re in im dis un " +
      "tension arter vein card hepat ren pulmon cerebr medic prescri consult hospital urgen diagnos sympt infect bacter vir chron insuff chole cyst sterol thorac abdomin " +
      "th ch sh ph wh qu ee oo ea ou ai ll tt ss rr mm nn pp").split(" ")).sort(function (a, b) { return b.length - a.length; });
    var EX = LG([
      "Merci de confirmer la réunion de jeudi à 14 h avec le service client avant midi.",
      "Antécédents : cholécystectomie, hypercholestérolémie, insuffisance rénale chronique ; échocardiographie transthoracique normale.",
      "The meeting was moved to Thursday because of the server outage."
    ], [
      "Please confirm the meeting with the client service team on Thursday at 2 pm before noon.",
      "History: cholecystectomy, hypercholesterolaemia, chronic renal insufficiency; normal transthoracic echocardiography.",
      "La réunion est déplacée à jeudi à cause de la panne du serveur."
    ]);

    function splitWord(w) {
      var low = w.toLowerCase();
      if (COMMONSET[low] || w.length <= 3) return [w];
      var out = [], i = 0;
      while (i < w.length) {
        var piece = null;
        for (var k = 0; k < PIECES.length; k++) {
          var p = PIECES[k];
          if (p.length >= 2 && low.substr(i, p.length) === p) { piece = p; break; }
        }
        var len = piece ? piece.length : Math.min(3, w.length - i);
        out.push(w.substr(i, len)); i += len;
      }
      return out;
    }
    function tokenize(text) {
      var toks = [], words = 0, re = /([A-Za-zÀ-ÖØ-öø-ÿœŒ]+|[0-9]+|\s+|.)/g, m, pendingSpace = "";
      while ((m = re.exec(text))) {
        var s = m[0];
        if (/^\s+$/.test(s)) { pendingSpace = " "; continue; }
        if (/^[0-9]+$/.test(s)) {
          words++;
          for (var i = 0; i < s.length; i += 3) { toks.push((i === 0 ? pendingSpace : "") + s.substr(i, 3)); }
        } else if (/^[A-Za-zÀ-ÖØ-öø-ÿœŒ]+$/.test(s)) {
          words++;
          splitWord(s).forEach(function (p, j) { toks.push((j === 0 ? pendingSpace : "") + p); });
        } else {
          toks.push(pendingSpace + s);
        }
        pendingSpace = "";
      }
      return { toks: toks, words: words };
    }
    function render() {
      var r = tokenize(input.value), box = $("tokout");
      box.innerHTML = "";
      r.toks.forEach(function (t) {
        var s = document.createElement("span");
        s.textContent = t.replace(/^ /, "·");
        s.title = t.charAt(0) === " " ? LG("Token précédé d'une espace (·)", "Token preceded by a space (·)") : "Token";
        box.appendChild(s);
      });
      $("tokn").textContent = r.toks.length;
      $("tokw").textContent = r.words;
      var ratio = r.words ? r.toks.length / r.words : 0;
      $("tokr").textContent = r.words ? dc(ratio.toFixed(2)) : "-";
      $("tokhint").textContent = !r.words ? "" : ratio >= 2.5
        ? LG("Beaucoup de morceaux par mot : ce vocabulaire rare ou technique coûte plus de tokens, donc plus de calcul et une facture plus élevée.", "Many pieces per word: this rare or technical vocabulary costs more tokens, so more computation and a higher bill.")
        : ratio <= 1.3
          ? LG("Presque un token par mot : des mots courants, que le découpage connaît en entier. L'anglais, très présent dans les données d'entraînement, est souvent la langue la plus compacte.", "Almost one token per word: common words that the tokenizer knows whole. English, heavily represented in training data, is often the most compact language.")
          : LG("Les mots courants restent entiers, les autres sont coupés en morceaux. Essayez le jargon médical pour comparer.", "Common words stay whole, the others are cut into pieces. Try the medical jargon to compare.");
    }
    input.addEventListener("input", render);
    document.querySelectorAll("[data-ex]").forEach(function (b) {
      b.addEventListener("click", function () { input.value = EX[parseInt(b.getAttribute("data-ex"), 10)]; render(); });
    });
    render();
  })();

  /* =====================================================================
     2. MINI-MODÈLE À TRIGRAMMES
     ===================================================================== */
  (function lmDemo() {
    var box = $("lmtext"); if (!box) return;
    var CORPUS = LG([
      "le patient présente une fièvre depuis deux jours .",
      "le patient présente une toux sèche depuis une semaine .",
      "le patient se plaint d'une douleur thoracique depuis ce matin .",
      "le patient est transféré au service de cardiologie .",
      "le patient est sorti ce matin avec une ordonnance .",
      "le patient a reçu une dose de paracétamol ce matin .",
      "le patient a refusé le traitement proposé .",
      "le patient est hospitalisé pour une pneumonie .",
      "le patient doit revoir son médecin traitant dans une semaine .",
      "le patient est surveillé toutes les quatre heures .",
      "le patient présente une douleur abdominale depuis hier .",
      "le patient est transféré au service de pneumologie .",
      "le patient dort bien depuis hier .",
      "le médecin prescrit un antibiotique pendant sept jours .",
      "le médecin examine le patient avant la sortie .",
      "le médecin demande une radio du thorax .",
      "le médecin demande un bilan sanguin complet .",
      "le médecin prescrit une dose de paracétamol si la fièvre persiste .",
      "le médecin informe la famille de l'évolution .",
      "le médecin de garde est appelé pour une douleur thoracique .",
      "le médecin traitant a été prévenu ce matin .",
      "le médecin prescrit un bilan sanguin de contrôle .",
      "le médecin prévient la famille ce matin .",
      "l'infirmière administre le traitement du soir .",
      "l'infirmière surveille la tension toutes les quatre heures .",
      "l'infirmière prévient le médecin de garde .",
      "l'infirmière note une fièvre à trente-neuf degrés .",
      "l'infirmière prépare la sortie du patient .",
      "l'infirmière vérifie l'identité du patient avant chaque soin .",
      "l'infirmière a réalisé le pansement ce matin .",
      "l'infirmière administre une dose d'antibiotique .",
      "la radio du thorax est normale .",
      "la radio du thorax montre une pneumonie .",
      "le bilan sanguin est normal .",
      "le bilan sanguin montre une infection .",
      "la fièvre persiste depuis deux jours .",
      "la douleur a diminué depuis ce matin .",
      "la toux persiste malgré le traitement .",
      "le traitement est bien toléré .",
      "le traitement est arrêté en raison d'effets secondaires .",
      "la famille est informée de la sortie .",
      "le service de cardiologie accepte le transfert .",
      "la tension est stable depuis hier .",
      "la sortie est prévue demain matin .",
      "le pansement est refait tous les deux jours ."
    ], [
      "the patient has had a fever for two days .",
      "the patient has had a dry cough for a week .",
      "the patient complains of chest pain since this morning .",
      "the patient is transferred to the cardiology ward .",
      "the patient went home this morning with a prescription .",
      "the patient was given a dose of paracetamol this morning .",
      "the patient refused the proposed treatment .",
      "the patient is admitted with pneumonia .",
      "the patient must see the family doctor within a week .",
      "the patient is monitored every four hours .",
      "the patient has had abdominal pain since yesterday .",
      "the patient is transferred to the respiratory ward .",
      "the patient has slept well since yesterday .",
      "the doctor prescribes an antibiotic for seven days .",
      "the doctor examines the patient before discharge .",
      "the doctor requests a chest x-ray .",
      "the doctor requests a full blood count .",
      "the doctor prescribes a dose of paracetamol if the fever persists .",
      "the doctor informs the family of the progress .",
      "the doctor on call is called for chest pain .",
      "the doctor on call was informed this morning .",
      "the doctor prescribes a follow-up blood test .",
      "the doctor calls the family this morning .",
      "the nurse gives the evening treatment .",
      "the nurse checks the blood pressure every four hours .",
      "the nurse calls the doctor on call .",
      "the nurse records a fever of thirty-nine degrees .",
      "the nurse prepares the patient for discharge .",
      "the nurse checks the identity of the patient before each procedure .",
      "the nurse changed the dressing this morning .",
      "the nurse gives a dose of antibiotic .",
      "the chest x-ray is normal .",
      "the chest x-ray shows pneumonia .",
      "the blood test is normal .",
      "the blood test shows an infection .",
      "the fever has persisted for two days .",
      "the pain has eased since this morning .",
      "the cough persists despite the treatment .",
      "the treatment is well tolerated .",
      "the treatment is stopped because of side effects .",
      "the family is informed of the discharge .",
      "the cardiology ward accepts the transfer .",
      "the blood pressure has been stable since yesterday .",
      "the discharge is planned for tomorrow morning .",
      "the dressing is changed every two days ."
    ]);
    var TRI = {}, BI = {}, SENT = {};
    CORPUS.forEach(function (s) {
      SENT[s] = 1;
      var w = ["<s>", "<s>"].concat(s.split(" "));
      for (var i = 2; i < w.length; i++) {
        var k3 = w[i - 2] + "|" + w[i - 1], k2 = w[i - 1];
        (TRI[k3] = TRI[k3] || {})[w[i]] = (TRI[k3][w[i]] || 0) + 1;
        (BI[k2] = BI[k2] || {})[w[i]] = (BI[k2][w[i]] || 0) + 1;
      }
    });
    $("lmcorpus").textContent = CORPUS.length;

    var S = { start: LG("le patient", "the patient"), words: [], probs: [], temp: 1, topk: 0, topp: 1, done: false, lastChosen: null };

    function counts() {
      var w = ["<s>", "<s>"].concat(S.words), n = w.length;
      return TRI[w[n - 2] + "|" + w[n - 1]] || BI[w[n - 1]] || { ".": 1 };
    }
    function distribution() {
      var c = counts(), keys = Object.keys(c), inv = 1 / S.temp;
      var raw = keys.map(function (k) { return Math.pow(c[k], inv); });
      var tot = raw.reduce(function (a, b) { return a + b; }, 0);
      var d = keys.map(function (k, i) { return { w: k, p: raw[i] / tot }; }).sort(function (a, b) { return b.p - a.p; });
      // Filtrage après la température : top-k (les k plus probables), puis top-p (le plus petit
      // groupe de tête dont la probabilité cumulée atteint p). Les mots écartés tombent à 0.
      var acc = 0, kept = 0;
      d.forEach(function (x, i) {
        x.byK = S.topk > 0 && i >= S.topk;
        x.byP = !x.byK && S.topp < 1 && i > 0 && acc >= S.topp - 1e-9;
        x.cut = x.byK || x.byP;
        if (!x.cut) { acc += x.p; kept += x.p; }
      });
      d.forEach(function (x) { x.p = x.cut ? 0 : x.p / kept; });
      return d;
    }
    function sample(d) {
      var r = Math.random(), acc = 0;
      for (var i = 0; i < d.length; i++) { acc += d[i].p; if (r <= acc) return d[i]; }
      return d[d.length - 1];
    }
    function renderText() {
      var startLen = S.start.split(" ").length, html = "";
      S.words.forEach(function (w, i) {
        var txt = esc(i === 0 ? w.charAt(0).toUpperCase() + w.slice(1) : w);
        var sep = (w === "." || i === 0) ? "" : " ";
        if (i < startLen) html += sep + txt;
        else html += sep + "<span class=\"new" + (S.probs[i] < 0.1 ? " rare" : "") + "\" title=\"" + LG("probabilité au moment du tirage : ", "probability when drawn: ") + Math.round(S.probs[i] * 100) + PC + "\">" + txt + "</span>";
      });
      box.innerHTML = html + (S.done ? "" : " <span style=\"color:var(--mute)\">...</span>");
    }
    function renderBars() {
      var el = $("lmbars");
      el.innerHTML = "";
      if (S.done) { el.innerHTML = "<p class=\"hint\" style=\"min-height:0\">" + LG("Phrase terminée.", "Sentence complete.") + "</p>"; return; }
      var d = distribution(), top = d.slice(0, 7), rest = d.slice(7).reduce(function (a, b) { return a + b.p; }, 0);
      top.forEach(function (x) {
        var row = document.createElement("div");
        row.className = "row" + (x.cut ? " cut" : "");
        row.innerHTML = "<span class=\"w\"></span><span class=\"track\"><span class=\"fill\"></span></span><span class=\"p\"></span>";
        row.querySelector(".w").textContent = x.w === "." ? LG("« . » (fin)", "\u201c.\u201d (end)") : x.w;
        row.querySelector(".fill").style.width = (x.p * 100).toFixed(1) + "%";
        row.querySelector(".p").textContent = x.cut ? LG("écarté", "excluded") : dc((x.p * 100).toFixed(x.p < 0.1 ? 1 : 0)) + PC;
        el.appendChild(row);
      });
      var nCut = d.filter(function (x) { return x.cut; }).length,
          nK = d.filter(function (x) { return x.byK; }).length, nP = nCut - nK;
      if (d.length > 7) {
        var r = document.createElement("div"); r.className = "row" + (rest > 0.0005 ? "" : " cut");
        r.innerHTML = "<span class=\"w\" style=\"font-weight:400\">" + (d.length - 7) + LG(" autres", " others") + "</span><span class=\"track\"><span class=\"fill\" style=\"background:#9aa3b5\"></span></span><span class=\"p\"></span>";
        r.querySelector(".fill").style.width = (rest * 100).toFixed(1) + "%";
        r.querySelector(".p").textContent = rest > 0.0005 ? dc((rest * 100).toFixed(rest < 0.1 ? 1 : 0)) + PC : LG("écartés", "excluded");
        el.appendChild(r);
      }
      var note = document.createElement("p");
      note.className = "hint"; note.style.minHeight = "0"; note.style.margin = ".3rem 0 0";
      var fav = d[0], pc = function (v) { return dc((v * 100).toFixed(v < 0.1 ? 1 : 0)) + PC; };
      var why = function (n, fr, en) { return n ? LG(n + " écarté" + (n > 1 ? "s" : "") + " par " + fr, n + " excluded by " + en) : ""; };
      var cuts = [why(nK, "top-k", "top-k"), why(nP, "top-p", "top-p")].filter(Boolean).join(LG(", ", ", "));
      var effect = S.temp < 0.95
        ? LG(" La température basse renforce le favori.", " The low temperature boosts the favourite.")
        : S.temp > 1.05 ? LG(" La température haute rapproche les chances des mots.", " The high temperature evens out the words' chances.") : "";
      note.textContent = LG(d.length + " mots candidats" + (cuts ? " (" + cuts + ")" : "") + ". Le favori " + Q(fav.w === "." ? "." : fav.w) + " a " + pc(fav.p) + " de chances d'être tiré.",
        d.length + " candidate words" + (cuts ? " (" + cuts + ")" : "") + ". The favourite " + Q(fav.w === "." ? "." : fav.w) + " has a " + pc(fav.p) + " chance of being drawn.") + effect;
      el.appendChild(note);
    }
    function render() { renderText(); renderBars(); }
    function next() {
      if (S.done) return false;
      var d = distribution(), pick = sample(d);
      S.words.push(pick.w); S.probs.push(pick.p);
      if (pick.w === "." || S.words.length > 30) {
        S.done = true;
        var known = SENT[S.words.join(" ")];
        $("lmnovel").innerHTML = known
          ? (S.temp < 0.95
            ? LG("<b>Phrase recopiée telle quelle du corpus.</b> Avec une température basse, le modèle suit les chemins les plus fréquents.", "<b>Sentence copied word for word from the corpus.</b> At a low temperature, the model follows the most frequent paths.")
            : LG("<b>Phrase recopiée telle quelle du corpus.</b> Le tirage a suivi un chemin déjà vu : avec seulement " + CORPUS.length + " phrases d'entraînement, cela arrive souvent. Relancez, ou montez la température, pour obtenir une phrase nouvelle.", "<b>Sentence copied word for word from the corpus.</b> The draw followed a path it had already seen: with only " + CORPUS.length + " training sentences, this happens often. Try again, or raise the temperature, to get a new sentence."))
          : LG("<b>Phrase nouvelle : elle n'existe nulle part dans le corpus.</b> Le modèle l'a assemblée avec des morceaux vus ailleurs. Comme il ne regarde que les deux derniers mots, elle peut sonner juste ou boiter ; un vrai LLM, qui voit tout le contexte, produit des phrases bien construites. Mais bien construite ne veut pas dire vraie : c'est le mécanisme d'une hallucination.", "<b>New sentence: it appears nowhere in the corpus.</b> The model assembled it from pieces seen elsewhere. Since it only looks at the last two words, it may sound right or limp; a real LLM, which sees the whole context, produces well-formed sentences. But well-formed does not mean true: this is how a hallucination happens.");
        $("lmhint").textContent = "";
      } else {
        $("lmhint").textContent = pick.p < 0.1
          ? LG(Q(pick.w) + " n'avait que " + dc((pick.p * 100).toFixed(1)) + " % de chances : le tirage au sort a choisi un mot peu probable (souligné en vagues).", Q(pick.w) + " had only a " + (pick.p * 100).toFixed(1) + "% chance: the random draw picked an unlikely word (wavy underline).")
          : LG("Tiré au sort : « " + pick.w + " » (" + Math.round(pick.p * 100) + " %). Le modèle regarde maintenant les deux derniers mots pour prédire le suivant.", "Drawn: " + Q(pick.w) + " (" + Math.round(pick.p * 100) + "%). The model now looks at the last two words to predict the next one.");
      }
      render();
      return !S.done;
    }
    function reset() {
      S.words = S.start.split(" "); S.probs = S.words.map(function () { return 1; }); S.done = false;
      $("lmnovel").textContent = ""; $("lmhint").textContent = LG("Les barres montrent ce que le modèle juge probable après « " + S.start + " ». Cliquez sur « Mot suivant ».", "The bars show what the model considers likely after " + Q(S.start) + ". Click \u201cNext word\u201d.");
      render();
    }

    $("lmnext").addEventListener("click", next);
    $("lmall").addEventListener("click", function () { var n = 0; while (next() && n < 40) n++; });
    $("lmreset").addEventListener("click", reset);
    $("lmtemp").addEventListener("input", function () {
      S.temp = parseFloat(this.value);
      $("lmtempv").textContent = dc(S.temp.toFixed(2)) + (S.temp < 0.3 ? (document.documentElement.getAttribute("data-level") === "a" ? LG(" (quasi déterministe)", " (nearly deterministic)") : LG(" (presque toujours le même mot)", " (almost always the same word)")) : S.temp > 1.6 ? LG(" (très aléatoire)", " (very random)") : "");
      renderBars();
    });
    $("lmtopk").addEventListener("input", function () {
      var v = parseInt(this.value, 10);
      S.topk = v > 10 ? 0 : v;
      $("lmtopkv").textContent = S.topk ? S.topk + (S.topk === 1 ? LG(" (toujours le plus probable)", " (always the most likely)") : "") : LG("désactivé", "off");
      renderBars();
    });
    $("lmtopp").addEventListener("input", function () {
      S.topp = parseFloat(this.value);
      $("lmtoppv").textContent = S.topp >= 1 ? LG("désactivé", "off") : dc(S.topp.toFixed(2));
      renderBars();
    });
    document.querySelectorAll("#lmstart button").forEach(function (b) {
      b.addEventListener("click", function () {
        document.querySelectorAll("#lmstart button").forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
        S.start = b.getAttribute("data-st"); reset();
      });
    });
    S.temp = parseFloat($("lmtemp").value); $("lmtempv").textContent = dc("1.00");
    $("lmtopk").dispatchEvent(new Event("input")); $("lmtopp").dispatchEvent(new Event("input"));
    reset();
  })();

  /* =====================================================================
     3. RAG
     ===================================================================== */
  (function ragDemo() {
    var q = $("ragq"); if (!q) return;
    var DOCS = LG([
      { t: "Télétravail", x: "Le télétravail est possible jusqu'à deux jours par semaine, après accord du responsable. La demande se fait dans le portail RH au moins une semaine à l'avance. Le salarié travaille depuis une connexion sécurisée et utilise le VPN de l'organisation." },
      { t: "Accident sur le lieu de travail", x: "En cas d'accident : mettre la personne en sécurité, ne pas la déplacer si elle est blessée, appeler les secours (15 ou 112) si nécessaire, puis prévenir le responsable. L'accident est déclaré au service RH dans les 24 heures." },
      { t: "Notes de frais", x: "Les notes de frais sont déclarées dans le logiciel de gestion dans les 30 jours, avec les justificatifs numérisés. Le repas est remboursé dans la limite de 20 euros. Les trajets en train sont réservés en seconde classe." },
      { t: "Usage de l'IA générative", x: "Il est interdit de saisir des données personnelles, des documents clients ou des informations confidentielles dans des outils d'IA générative grand public (ChatGPT ou équivalent), y compris pour résumer ou reformuler un document. Seuls les outils validés par la direction du numérique peuvent être utilisés. Retirer les noms ne suffit pas à anonymiser un document." },
      { t: "Courriels suspects", x: "Un courriel suspect (expéditeur inconnu, lien inattendu, demande urgente de mot de passe ou de virement) ne doit être ni ouvert ni transféré. Le signaler avec le bouton « Signaler » de la messagerie ou au support informatique. Ne jamais communiquer son mot de passe." },
      { t: "Mots de passe", x: "Un mot de passe compte au moins 12 caractères et ne sert qu'à un seul service. Le gestionnaire de mots de passe de l'organisation est recommandé. La double authentification est obligatoire pour la messagerie et l'accès à distance." }
    ], [
      { t: "Remote working", x: "Remote working is allowed up to two days per week, with your manager's approval. Requests are made on the HR portal at least one week in advance. Staff work over a secure connection and use the organisation's VPN." },
      { t: "Workplace accident", x: "If someone is injured at the office or on site: make the person safe, do not move them if they are hurt, call the emergency services (112 or the local number) if needed, then inform your manager. The accident is reported to HR within 24 hours." },
      { t: "Expense claims", x: "Expense claims are submitted in the finance software within 30 days, with scanned receipts. Meals are reimbursed up to 20 euros. Train journeys are booked in standard class." },
      { t: "Use of generative AI", x: "Do not enter personal data, client documents or confidential information into consumer generative AI tools (ChatGPT or similar), including to summarise or rephrase a document. Only tools approved by the digital department may be used. Removing names is not enough to anonymise a document." },
      { t: "Suspicious emails", x: "A suspicious email (unknown sender, unexpected link, urgent request for a password or a bank transfer) must not be opened or forwarded. Report it with the Report button in your mailbox or to IT support. Never share your password." },
      { t: "Passwords", x: "A password has at least 12 characters and is used for one service only. The organisation's password manager is recommended. Two-factor authentication is mandatory for email and remote access." }
    ]);
    var STOP = {};
    LG("le la les un une des de du d l et ou a au aux en dans par pour sur avec sans est sont ce cette ces son sa ses leur qui que quoi quel quelle quels quelles dont ou ne pas plus si je tu il elle on nous vous ils elles me te se y doit doivent faut faire fait peut puis combien comment pourquoi quand temps etre avoir mon ma mes un", "the a an of to in on at by for with from and or is are was be been do does did can could should would will may must i you he she it we they me my your our their this that these those what which who whom how many much why when where there here if not no any some it s into about please").split(" ").forEach(function (w) { STOP[w] = 1; });

    function norm(s) { return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
    function terms(s) {
      return norm(s).split(/[^a-z0-9]+/).filter(function (w) { return w.length > 1 && !STOP[w]; }).map(function (w) { return w.slice(0, 5); });
    }
    DOCS.forEach(function (d) { d.terms = {}; terms(d.t + " " + d.x).forEach(function (w) { d.terms[w] = 1; }); });
    var DF = {};
    DOCS.forEach(function (d) { Object.keys(d.terms).forEach(function (w) { DF[w] = (DF[w] || 0) + 1; }); });

    function highlight(text, stems) {
      return esc(text).replace(/[A-Za-zÀ-ÖØ-öø-ÿ0-9]+/g, function (w) {
        var st = norm(w).slice(0, 5);
        return stems[st] && !STOP[norm(w)] && w.length > 1 ? "<mark>" + w + "</mark>" : w;
      });
    }
    function run() {
      var qs = {}, list = terms(q.value);
      list.forEach(function (w) { qs[w] = 1; });
      var scored = DOCS.map(function (d) {
        var s = 0;
        Object.keys(qs).forEach(function (w) { if (d.terms[w]) s += Math.log(1 + DOCS.length / DF[w]); });
        return { d: d, s: s };
      }).sort(function (a, b) { return b.s - a.s; });
      var best = scored[0].s, kept = scored.filter(function (r) { return r.s > 0.9 && r.s >= best * 0.5; }).slice(0, 2);
      var res = $("ragresults");
      res.innerHTML = "";
      scored.slice(0, 4).forEach(function (r) {
        var on = kept.indexOf(r) >= 0, div = document.createElement("div");
        div.className = "doc " + (on ? "on" : "off");
        div.innerHTML = "<b>" + esc(r.d.t) + "</b><div class=\"score\">" + LG("score de pertinence : ", "relevance score: ") + dc(r.s.toFixed(2)) + (on ? LG(" : retenu", ": kept") : LG(" : écarté", ": excluded")) + "</div>" +
          (on ? "<div style=\"margin-top:.3rem\">" + highlight(r.d.x, qs) + "</div>" : "");
        res.appendChild(div);
      });
      var ctx = kept.length
        ? kept.map(function (r, i) { return "[Source " + (i + 1) + LG(" : ", ": ") + r.d.t + "]\n" + r.d.x; }).join("\n\n")
        : LG("(aucun extrait pertinent trouvé)", "(no relevant excerpt found)");
      $("ragprompt").textContent =
        LG("Tu es l'assistant documentaire d'une organisation (fictive).\n" +
        "Réponds uniquement à partir des extraits ci-dessous et cite la source.\n" +
        "Si la réponse n'y figure pas, réponds que tu ne sais pas.\n\n" +
        "EXTRAITS\n", "You are the document assistant of a (fictitious) organisation.\n" +
        "Answer only from the excerpts below and cite the source.\n" +
        "If the answer is not there, say that you do not know.\n\n" +
        "EXCERPTS\n") + ctx + "\n\nQUESTION\n" + q.value;
      $("raghint").textContent = kept.length
        ? LG("Le modèle va reformuler ces extraits et citer « " + kept[0].d.t + " ». Il n'a pas à « se souvenir » de la procédure : elle est sous ses yeux.", "The model will rephrase these excerpts and cite " + Q(kept[0].d.t) + ". It does not need to \u201cremember\u201d the procedure: it is right in front of it.")
        : LG("Aucun document ne correspond : la consigne demande au modèle de répondre qu'il ne sait pas, au lieu d'inventer. C'est l'un des intérêts majeurs du RAG, mais un modèle peut encore passer outre : on le vérifie en testant ce genre de question.", "No document matches: the instruction tells the model to say it does not know, rather than make something up. This is one of the main benefits of RAG, but a model can still ignore it: you check this by testing questions like this one.");
    }
    $("raggo").addEventListener("click", run);
    q.addEventListener("keydown", function (e) { if (e.key === "Enter") run(); });
    document.querySelectorAll("[data-q]").forEach(function (b) {
      b.addEventListener("click", function () { q.value = b.getAttribute("data-q"); run(); });
    });
    run();
  })();
})();
