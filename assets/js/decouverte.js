/* Parcours découverte (niveau basique) : guide pas à pas et simulateurs très simples.
   Le guide est une bulle placée en haut de chaque simulateur : il dit quoi faire, met en évidence
   l'endroit où cliquer, attend l'action, puis explique ce qui vient de se passer.
   Bilingue : chaque texte est donné par L(français, anglais), selon la langue de la page.
   Progression enregistrée dans le navigateur uniquement (localStorage, clé iacourse.decouverte.v1). */
(function () {
  "use strict";
  var KEY = "iacourse.decouverte.v1";
  var C = window.IACourse || { lang: "fr", L: function (f) { return f; } };
  var L = C.L, FR = C.lang !== "en";

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  // Typographie française : espaces insécables dans les guillemets et devant : ? ! (rien à faire en anglais)
  function nb(t) { return FR ? String(t).replace(/« /g, "« ").replace(/ »/g, " »").replace(/ ([:?!])/g, " $1") : String(t); }
  function pct(n) { return n + (FR ? " %" : "%"); }
  function q(t) { return L("« " + t + " »", "“" + t + "”"); }
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function markDone(step) {
    var p = load();
    p["e" + step] = new Date().toISOString().slice(0, 10);
    try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* navigation privée */ }
  }
  function scoreText(good, n) {
    return L(good + " bonne" + (good > 1 ? "s" : "") + " réponse" + (good > 1 ? "s" : "") + " sur " + n + ".",
             good + " correct answer" + (good > 1 ? "s" : "") + " out of " + n + ".");
  }
  var START_ = L("Commencer", "Start"), NEXT_ = L("Continuer", "Continue"), AGAIN_ = L("Recommencer", "Start again");
  var RIGHT_ = L("Bien vu. ", "Well spotted. "), WRONG_ = L("Pas tout à fait. ", "Not quite. ");

  /* --- Le guide ---
     g.say(texte, { next: "libellé du bouton", target: élément à mettre en évidence })
     renvoie une promesse : résolue au clic sur le bouton s'il y en a un, tout de suite sinon. */
  function Guide(root, title) {
    var box = el("div", "guide");
    var who = el("div", "guide-who", "?");
    who.setAttribute("aria-hidden", "true");
    var body = el("div", "guide-body");
    var head = el("div", "guide-head", title || L("Votre guide", "Your guide"));
    var text = el("p", "guide-text");
    text.setAttribute("aria-live", "polite");
    var row = el("div", "guide-row");
    body.appendChild(head); body.appendChild(text); body.appendChild(row);
    box.appendChild(who); box.appendChild(body);
    var h = root.querySelector("h2");
    root.insertBefore(box, h ? h.nextSibling : root.firstChild);
    var focused = null;
    this.box = box;
    this.say = function (msg, opt) {
      opt = opt || {};
      text.textContent = "";
      [].concat(msg).forEach(function (m, i) {
        if (i) text.appendChild(el("br"));
        text.appendChild(document.createTextNode(nb(m)));
      });
      row.textContent = "";
      if (focused) focused.classList.remove("guide-focus");
      focused = opt.target || null;
      if (focused) {
        focused.classList.add("guide-focus");
        var r = focused.getBoundingClientRect();
        if (r.top < 60 || r.bottom > innerHeight) focused.scrollIntoView({ block: "center", behavior: "smooth" });
      }
      if (!opt.next) return Promise.resolve();
      return new Promise(function (ok) {
        var b = el("button", "btn guide-next", opt.next + " ▶");
        b.type = "button";
        b.addEventListener("click", function () { ok(); });
        row.appendChild(b);
        if (opt.focus !== false) b.focus({ preventScroll: true });
      });
    };
    this.clear = function () { if (focused) focused.classList.remove("guide-focus"); focused = null; };
  }

  /* --- Petit outil commun : attendre qu'une condition devienne vraie après une action --- */
  function Waits() {
    var list = [];
    this.notify = function () { list.slice().forEach(function (w) { w(); }); };
    this.until = function (test) {
      return new Promise(function (ok) {
        if (test()) return ok();
        var w = function () { if (test()) { list.splice(list.indexOf(w), 1); ok(); } };
        list.push(w);
      });
    };
  }

  /* --- Étape 1 : « IA ou pas ? » --- */
  var CARDS = [
    { icon: "🔢", name: L("La calculatrice du téléphone", "The calculator on your phone"), ai: false,
      why: L("Pas d'IA : elle applique des règles de calcul écrites par des personnes. 2 + 2 fera toujours 4, elle n'a rien eu à apprendre.",
             "No AI: it applies calculation rules written by people. 2 + 2 will always make 4; it had nothing to learn.") },
    { icon: "🗺️", name: L("Le GPS qui annonce un bouchon et propose un autre chemin", "The GPS that warns of a traffic jam and suggests another route"), ai: true,
      why: L("IA : pour prévoir les bouchons, il a appris à partir des trajets de millions de conducteurs.",
             "AI: to predict traffic jams, it learned from the journeys of millions of drivers.") },
    { icon: "🌍", name: L("La traduction automatique d'un texte en anglais", "The automatic translation of a text into French"), ai: true,
      why: L("IA : elle a appris à traduire en lisant des millions de textes déjà traduits par des personnes.",
             "AI: it learned to translate by reading millions of texts already translated by people.") },
    { icon: "⏰", name: L("Le réveil qui sonne tous les jours à 7 h", "The alarm clock that rings every day at 7 am"), ai: false,
      why: L("Pas d'IA : il obéit simplement à l'heure que vous avez réglée.", "No AI: it simply follows the time you set.") },
    { icon: "📱", name: L("Le téléphone qui se déverrouille en reconnaissant votre visage", "The phone that unlocks when it recognises your face"), ai: true,
      why: L("IA : elle a appris à reconnaître les visages à partir d'un très grand nombre de photos.",
             "AI: it learned to recognise faces from a very large number of photos.") },
    { icon: "📨", name: L("La boîte mail qui range les messages indésirables à part", "The mailbox that puts junk mail to one side"), ai: true,
      why: L("IA : elle a appris à repérer ces messages à partir de millions de courriels signalés par des utilisateurs.",
             "AI: it learned to spot these messages from millions of emails reported by users.") },
    { icon: "🌡️", name: L("Le chauffage programmé à 19 degrés de 7 h à 22 h", "The heating set to 19 degrees from 7 am to 10 pm"), ai: false,
      why: L("Pas d'IA : il suit le programme que quelqu'un a réglé, sans rien apprendre.", "No AI: it follows the schedule someone set, without learning anything.") },
    { icon: "🎬", name: L("Les vidéos ou les séries qu'on vous suggère de regarder", "The videos or series suggested for you to watch"), ai: true,
      why: L("IA : elle a appris vos goûts à partir de ce que vous regardez, et de ce que regardent des millions d'autres personnes.",
             "AI: it learned your tastes from what you watch, and from what millions of other people watch.") }
  ];

  function simIaOuPas(root) {
    var g = new Guide(root);
    var grid = el("div", "bcards");
    root.appendChild(grid);
    var score = el("p", "bscore");
    score.setAttribute("aria-live", "polite");
    root.appendChild(score);
    var state = [], waiters = [];
    var WITH = L("Avec IA", "With AI"), WITHOUT = L("Sans IA", "Without AI");

    CARDS.forEach(function (c, i) {
      var card = el("div", "bcard");
      var ico = el("div", "bcard-ico", c.icon);
      ico.setAttribute("aria-hidden", "true");
      card.appendChild(ico);
      card.appendChild(el("p", "bcard-name", c.name));
      var btns = el("div", "bcard-btns");
      var yes = el("button", "bchoice", WITH);
      var no = el("button", "bchoice", WITHOUT);
      yes.type = no.type = "button";
      btns.appendChild(yes); btns.appendChild(no);
      card.appendChild(btns);
      var res = el("p", "bcard-res");
      res.setAttribute("aria-live", "polite");
      card.appendChild(res);
      function answer(saidAi) {
        if (state[i] != null) return;
        var ok = saidAi === c.ai;
        state[i] = ok;
        yes.disabled = no.disabled = true;
        (saidAi ? yes : no).classList.add("picked");
        card.classList.add(ok ? "is-right" : "is-wrong");
        res.textContent = "";
        res.appendChild(el("b", null, ok ? RIGHT_ : WRONG_));
        res.appendChild(document.createTextNode(nb(c.why)));
        waiters.slice().forEach(function (w) { w(); });
      }
      yes.addEventListener("click", function () { answer(true); });
      no.addEventListener("click", function () { answer(false); });
      card._btns = [yes, no];
      grid.appendChild(card);
    });
    var cards = grid.children;
    function lock(except) {
      for (var i = 0; i < cards.length; i++) {
        var off = except != null && i !== except;
        cards[i].classList.toggle("is-locked", off);
        cards[i]._btns.forEach(function (b) { if (state[i] == null) b.disabled = off; });
      }
    }
    function waitFor(test) {
      return new Promise(function (ok) {
        if (test()) return ok();
        var w = function () { if (test()) { waiters.splice(waiters.indexOf(w), 1); ok(); } };
        waiters.push(w);
      });
    }
    function answered() { return state.filter(function (s) { return s != null; }).length; }

    function run() {
      state = []; score.textContent = "";
      for (var i = 0; i < cards.length; i++) {
        cards[i].className = "bcard";
        cards[i].querySelector(".bcard-res").textContent = "";
        cards[i]._btns.forEach(function (b) { b.disabled = false; b.classList.remove("picked"); });
      }
      lock(-1);
      g.say([L("Voici huit objets ou services de tous les jours.", "Here are eight everyday objects or services."),
             L("Pour chacun, nous allons nous poser une seule question : y a-t-il de l'intelligence artificielle dedans ?",
               "For each one, we will ask ourselves a single question: is there any artificial intelligence in it?")],
            { next: START_ })
        .then(function () {
          lock(0);
          g.say([L("Commençons par la première carte : la calculatrice du téléphone.", "Let's start with the first card: the calculator on your phone."),
                 L("À votre avis ? Cliquez sur " + q(WITH) + " ou sur " + q(WITHOUT) + ".", "What do you think? Click " + q(WITH) + " or " + q(WITHOUT) + ".")],
                { target: cards[0] });
          return waitFor(function () { return state[0] != null; });
        })
        .then(function () {
          return g.say([L("Sous la carte, une explication est apparue : lisez-la.", "An explanation has appeared under the card: read it."),
                        L("La calculatrice suit des règles fixes. C'est la grande différence avec une IA, qui apprend à partir d'exemples.",
                          "The calculator follows fixed rules. That is the big difference with an AI, which learns from examples.")],
                       { next: NEXT_, target: cards[0] });
        })
        .then(function () {
          lock(null);
          g.say([L("À vous de jouer pour les sept autres cartes, dans l'ordre que vous voulez.", "Now it's your turn for the other seven cards, in any order you like."),
                 L("Prenez le temps de lire l'explication après chaque réponse.", "Take the time to read the explanation after each answer.")], { target: grid });
          return waitFor(function () { return answered() === CARDS.length; });
        })
        .then(function () {
          var good = state.filter(Boolean).length;
          score.textContent = nb(L("Résultat : ", "Result: ") + scoreText(good, CARDS.length));
          markDone(1);
          return g.say([
            good >= 6 ? L("Très bien ! Vous savez déjà repérer l'IA autour de vous.", "Very good! You can already spot AI around you.")
                      : L("Ce n'est pas toujours facile à deviner, et c'est normal : l'IA ne se voit pas de l'extérieur.",
                          "It is not always easy to guess, and that's normal: you cannot see AI from the outside."),
            L("Le point commun des objets « avec IA » : ils ont appris à partir d'un très grand nombre d'exemples. Les autres suivent des règles fixes, écrites par des personnes.",
              "What the objects “with AI” have in common: they learned from a very large number of examples. The others follow fixed rules, written by people.")],
            { next: AGAIN_, focus: false });
        })
        .then(run);
    }
    run();
  }

  /* --- Étape 2 : apprendre à reconnaître les pommes ---
     La machine compare chaque nouveau fruit à ceux qu'elle a déjà vus, et reprend la réponse du plus
     ressemblant. Les ressemblances sont fixées à la main (ordre du plus au moins ressemblant), avec la raison. */
  var FRUITS = {
    pr: { icon: "🍎", name: L("une pomme rouge", "a red apple"), the: L("la pomme rouge", "the red apple") },
    pb: { icon: "🍌", name: L("une banane", "a banana"), the: L("la banane", "the banana") },
    po: { icon: "🍐", name: L("une poire", "a pear"), the: L("la poire", "the pear") },
    pv: { icon: "🍏", name: L("une pomme verte", "a green apple"), the: L("la pomme verte", "the green apple") },
    to: { icon: "🍅", name: L("une tomate", "a tomato"), the: L("la tomate", "the tomato") }
  };
  var FRUIT_ = L("c'est aussi un fruit", "it is a fruit too"), ROUND_ = L("ronde aussi", "round too");
  // Pour chaque fruit à tester : les fruits connus, du plus au moins ressemblant, et pourquoi
  var NEAR = {
    pr: [["pr", L("même couleur rouge, même forme ronde", "same red colour, same round shape")], ["to", L("rouge et ronde aussi", "red and round too")],
         ["pv", ROUND_], ["po", L("a aussi une queue", "has a stalk too")], ["pb", FRUIT_]],
    pv: [["pv", L("même couleur verte, même forme ronde", "same green colour, same round shape")], ["po", L("même couleur verte", "same green colour")],
         ["pr", L("même forme ronde", "same round shape")], ["to", ROUND_], ["pb", FRUIT_]],
    to: [["to", L("même couleur rouge, même forme, même petite étoile verte", "same red colour, same shape, same little green star")],
         ["pr", L("rouge et ronde elle aussi", "red and round as well")], ["pv", ROUND_], ["po", FRUIT_], ["pb", FRUIT_]]
  };
  var TESTS = [{ id: "pr", name: L("une autre pomme rouge", "another red apple"), apple: true },
               { id: "pv", name: L("une pomme verte", "a green apple"), apple: true },
               { id: "to", name: L("une tomate", "a tomato"), apple: false }];
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  function simFruits(root) {
    var g = new Guide(root), W = new Waits();
    var seen = [];          // exemples montrés : { id, apple }
    var ASK = L("Est-ce une pomme ?", "Is it an apple?"), SHOW = L("Lui montrer", "Show it");
    function zone(title, sub) {
      var z = el("div", "bzone");
      z.appendChild(el("h3", null, title));
      if (sub) z.appendChild(el("p", "bzone-sub", sub));
      root.appendChild(z);
      return z;
    }
    function tag(apple) { return el("span", "btag " + (apple ? "is-apple" : "is-not"), apple ? L("pomme", "apple") : L("pas une pomme", "not an apple")); }

    var zEx = zone(L("1. Les exemples à lui montrer", "1. The examples to show it"), L("Chaque exemple est donné avec la bonne réponse.", "Each example comes with the right answer."));
    var exGrid = el("div", "bcards bcards-sm"); zEx.appendChild(exGrid);
    var zMem = zone(L("2. La mémoire de la machine", "2. The machine's memory"), L("Tout ce qu'elle a vu. Elle ne sait rien d'autre.", "Everything it has seen. It knows nothing else."));
    var mem = el("div", "bmem"); mem.setAttribute("data-empty", L("(vide pour l'instant)", "(empty for now)")); zMem.appendChild(mem);
    var zTest = zone(L("3. Des fruits qu'elle n'a jamais vus", "3. Fruit it has never seen"), L("Demandez-lui si c'est une pomme.", "Ask it whether it is an apple."));
    var testGrid = el("div", "bcards bcards-sm"); zTest.appendChild(testGrid);
    var score = el("p", "bscore"); score.setAttribute("aria-live", "polite"); root.appendChild(score);

    function exampleCard(id, apple) {
      var f = FRUITS[id], c = el("div", "bcard");
      var ico = el("div", "bcard-ico", f.icon); ico.setAttribute("aria-hidden", "true");
      c.appendChild(ico);
      var n = el("p", "bcard-name", cap(f.name) + " ");
      n.appendChild(tag(apple));
      c.appendChild(n);
      var b = el("button", "bchoice", SHOW); b.type = "button";
      c.appendChild(b);
      b.addEventListener("click", function () {
        b.disabled = true; b.textContent = L("Montré ✓", "Shown ✓"); c.classList.add("is-right");
        seen.push({ id: id, apple: apple });
        var m = el("span", "bmem-item");
        var mi = el("span", "bmem-ico", f.icon); mi.setAttribute("aria-hidden", "true");
        m.appendChild(mi); m.appendChild(el("span", "sr", f.name + L(" : ", ": "))); m.appendChild(tag(apple));
        mem.appendChild(m);
        mem.classList.add("has-items");
        W.notify();
      });
      c._btn = b;
      exGrid.appendChild(c);
      return c;
    }

    var results = [];
    function testCards() {
      testGrid.textContent = ""; results = [];
      return TESTS.map(function (t, i) {
        var f = FRUITS[t.id], c = el("div", "bcard");
        var ico = el("div", "bcard-ico", f.icon); ico.setAttribute("aria-hidden", "true");
        c.appendChild(ico);
        c.appendChild(el("p", "bcard-name", cap(t.name)));
        var b = el("button", "bchoice", ASK); b.type = "button";
        var res = el("p", "bcard-res"); res.setAttribute("aria-live", "polite");
        c.appendChild(b); c.appendChild(res);
        b.addEventListener("click", function () {
          // le fruit connu le plus ressemblant
          var best = null;
          NEAR[t.id].some(function (pair) {
            var hit = seen.filter(function (s) { return s.id === pair[0]; })[0];
            if (hit) { best = { s: hit, why: pair[1] }; return true; }
            return false;
          });
          var said = best.s.apple, ok = said === t.apple;
          results[i] = ok;
          b.disabled = true;
          c.classList.add(ok ? "is-right" : "is-wrong");
          res.textContent = "";
          res.appendChild(el("b", null, nb(L("La machine répond : ", "The machine answers: ") +
            (said ? L("c'est une pomme.", "it is an apple.") : L("ce n'est pas une pomme.", "it is not an apple.")))));
          res.appendChild(el("br"));
          res.appendChild(document.createTextNode(nb(L("Ce fruit ressemble le plus à " + FRUITS[best.s.id].the + " qu'elle a vue (" + best.why + ").",
                                                         "This fruit looks most like " + FRUITS[best.s.id].the + " it has seen (" + best.why + ")."))));
          res.appendChild(el("br"));
          res.appendChild(el("b", ok ? "ok" : "ko", ok ? L("Elle a raison.", "It is right.") : L("Elle se trompe.", "It is wrong.")));
          W.notify();
        });
        c._btn = b;
        testGrid.appendChild(c);
        return c;
      });
    }
    function lockAll(cards, on) { cards.forEach(function (c) { if (!c._btn.textContent.match(/✓/)) c._btn.disabled = on; c.classList.toggle("is-locked", on); }); }
    function done(arr, n) { return function () { return arr.filter(function (r) { return r != null; }).length === n; }; }

    function run() {
      seen = []; exGrid.textContent = ""; mem.textContent = ""; mem.classList.remove("has-items"); score.textContent = "";
      var ex = [exampleCard("pr", true), exampleCard("pb", false), exampleCard("po", false)];
      var tc = testCards();
      lockAll(ex, true); lockAll(tc, true);
      g.say([L("Cette machine ne sait encore rien. Elle doit apprendre à reconnaître les pommes.", "This machine knows nothing yet. It has to learn to recognise apples."),
             L("Pour cela, il faut lui montrer des exemples, avec la bonne réponse : « ceci est une pomme », « ceci n'en est pas une ».",
               "To do that, you have to show it examples, with the right answer: “this is an apple”, “this is not one”.")],
            { next: START_ })
        .then(function () {
          lockAll(ex, false);
          g.say([L("Montrez-lui les trois exemples, un par un : cliquez sur " + q(SHOW) + " sous chaque fruit.", "Show it the three examples, one by one: click " + q(SHOW) + " under each fruit."),
                 L("Regardez sa mémoire se remplir juste en dessous.", "Watch its memory fill up just below.")], { target: exGrid });
          return W.until(function () { return seen.length === 3; });
        })
        .then(function () {
          return g.say([L("Voilà sa mémoire : une pomme rouge, une banane et une poire. C'est tout ce qu'elle connaît.",
                          "Here is its memory: a red apple, a banana and a pear. That is all it knows."),
                        L("Quand on lui montrera un nouveau fruit, elle le comparera à ceux-là, et donnera la réponse du plus ressemblant.",
                          "When it is shown a new fruit, it will compare it with these, and give the answer of the most similar one.")],
                       { next: NEXT_, target: mem });
        })
        .then(function () {
          lockAll(tc, false);
          g.say([L("Testons-la avec trois fruits qu'elle n'a jamais vus.", "Let's test it with three fruits it has never seen."),
                 L("Cliquez sur " + q(ASK) + " sous chacun, puis lisez sa réponse.", "Click " + q(ASK) + " under each one, then read its answer.")], { target: testGrid });
          return W.until(done(results, 3));
        })
        .then(function () {
          return g.say([L("Elle se trompe deux fois !", "It gets it wrong twice!"),
                        L("La pomme verte ressemble plus à la poire, verte elle aussi : elle n'a jamais vu de pomme verte. Et la tomate, rouge et ronde, lui rappelle la pomme rouge.",
                          "The green apple looks more like the pear, which is green too: it has never seen a green apple. And the tomato, red and round, reminds it of the red apple."),
                        L("Elle n'est pas « bête » : elle ne sait que ce qu'on lui a montré.", "It is not “stupid”: it only knows what it has been shown.")],
                       { next: L("La corriger", "Correct it"), target: testGrid });
        })
        .then(function () {
          var more = [exampleCard("pv", true), exampleCard("to", false)];
          g.say([L("Pour la corriger, il faut lui donner de meilleurs exemples.", "To correct it, you have to give it better examples."),
                 L("Montrez-lui ces deux nouveaux exemples : une pomme verte, et une tomate.", "Show it these two new examples: a green apple, and a tomato.")], { target: exGrid });
          return W.until(function () { return seen.length === 5; }).then(function () { return more; });
        })
        .then(function () {
          var tc2 = testCards();
          lockAll(tc2, false);
          g.say([L("Sa mémoire contient maintenant cinq exemples, plus variés.", "Its memory now holds five examples, more varied ones."),
                 L("Refaites le test : cliquez de nouveau sur " + q(ASK) + " sous chaque fruit.", "Run the test again: click " + q(ASK) + " under each fruit once more.")], { target: testGrid });
          return W.until(done(results, 3));
        })
        .then(function () {
          var good = results.filter(Boolean).length;
          score.textContent = nb(L("Après correction : ", "After correction: ") + scoreText(good, 3));
          markDone(2);
          return g.say([L("Cette fois, elle a tout juste.", "This time, it gets everything right."),
                        L("Retenez : une IA ne connaît que ses exemples. S'ils sont trop peu nombreux ou pas assez variés, elle se trompe. Plus ils sont variés, mieux elle reconnaît.",
                          "Remember: an AI only knows its examples. If there are too few of them, or they are not varied enough, it gets things wrong. The more varied they are, the better it recognises.")],
                       { next: AGAIN_, focus: false });
        })
        .then(run);
    }
    run();
  }

  /* --- Étape 3 : comment ChatGPT écrit ---
     Une phrase se construit mot après mot ; chaque mot proposé a ses chances (en %).
     Puis une question dont la machine ne peut pas connaître la réponse : elle écrit quand même. */
  var START = L("Ce matin, au petit-déjeuner, je bois un", "This morning, at breakfast, I'm having a");
  var W1 = FR ? [["café", 58], ["thé", 22], ["grand verre", 11], ["chocolat", 9]]
              : [["coffee", 58], ["cup of tea", 22], ["big glass", 11], ["hot chocolate", 9]];
  var BIG = FR ? "grand verre" : "big glass";
  var W2 = {};
  W2[BIG] = FR ? [["d'eau", 52], ["de jus d'orange", 33], ["de lait", 15]] : [["of water", 52], ["of orange juice", 33], ["of milk", 15]];
  W2["*"] = FR ? [["bien chaud", 46], ["avec du lait", 31], ["sans sucre", 15], ["en lisant le journal", 8]]
               : [["nice and hot", 46], ["with milk", 31], ["without sugar", 15], ["while reading the paper", 8]];
  var QUESTION = L("Comment s'appelle le boulanger de mon village ?", "What is the name of the baker in my village?");
  var ASTART = L("Le boulanger de votre village s'appelle Monsieur", "The baker in your village is called Mr");
  var NAMES = FR ? [["Martin", 8], ["Bernard", 7], ["Dubois", 7], ["Durand", 6], ["Petit", 5]]
                 : [["Smith", 8], ["Jones", 7], ["Taylor", 7], ["Brown", 6], ["Wilson", 5]];
  var AEND = L(". Il est très apprécié pour son pain de campagne.", ". He is very popular for his farmhouse loaf.");
  function draw(list) {
    var r = Math.random() * list.reduce(function (s, w) { return s + w[1]; }, 0);
    for (var i = 0; i < list.length; i++) { r -= list[i][1]; if (r <= 0) return list[i][0]; }
    return list[0][0];
  }

  function simChat(root) {
    var g = new Guide(root), W = new Waits();
    var MACHINE = L("La machine écrit une phrase", "The machine writes a sentence");
    function zone(title) { var z = el("div", "bzone"); z.appendChild(el("h3", null, title)); root.appendChild(z); return z; }
    var z1 = zone(L("1. Écrire une phrase, mot après mot", "1. Writing a sentence, word by word"));
    var phrase = el("p", "bphrase"); phrase.setAttribute("aria-live", "polite"); z1.appendChild(phrase);
    var chips = el("div", "bchips"); z1.appendChild(chips);
    var z2 = zone(L("2. La machine écrit seule", "2. The machine writes on its own"));
    var mbtn = el("button", "bchoice bwide", MACHINE); mbtn.type = "button"; z2.appendChild(mbtn);
    var mlist = el("ol", "bmlist"); mlist.setAttribute("aria-live", "polite"); z2.appendChild(mlist);
    var z3 = zone(L("3. Une question dont elle ne connaît pas la réponse", "3. A question it does not know the answer to"));
    var chat = el("div", "bchat"); z3.appendChild(chat);
    var chips2 = el("div", "bchips"); z3.appendChild(chips2);
    var picked = [], machine = 0, invented = null;

    function setChips(box, list, onPick) {
      box.textContent = "";
      list.forEach(function (w) {
        var b = el("button", "bchip"); b.type = "button";
        var bar = el("span", "bchip-bar"); bar.style.width = Math.max(4, w[1]) + "%";
        b.appendChild(bar);
        b.appendChild(el("span", "bchip-w", w[0]));
        b.appendChild(el("span", "bchip-p", pct(w[1])));
        b.setAttribute("aria-label", w[0] + ", " + pct(w[1]) + L(" de chances", " chance"));
        b.addEventListener("click", function () { box.textContent = ""; onPick(w[0]); W.notify(); });
        box.appendChild(b);
      });
    }
    function showPhrase(words, end) {
      phrase.textContent = START + " ";
      words.forEach(function (w, i) { if (i) phrase.appendChild(document.createTextNode(" ")); phrase.appendChild(el("mark", null, w)); });
      if (end) phrase.appendChild(document.createTextNode("."));
      else { if (words.length) phrase.appendChild(document.createTextNode(" ")); phrase.appendChild(el("span", "bcaret", "_")); }
    }
    mbtn.addEventListener("click", function () {
      var a = draw(W1), b = draw(W2[a] || W2["*"]);
      mlist.appendChild(el("li", null, START + " " + a + " " + b + "."));
      machine++; W.notify();
    });

    function run() {
      picked = []; machine = 0; invented = null; mlist.textContent = ""; chat.textContent = ""; chips.textContent = ""; chips2.textContent = "";
      mbtn.disabled = true; showPhrase([]);
      z2.classList.add("is-locked"); z3.classList.add("is-locked");
      g.say([L("ChatGPT et les autres assistants écrivent leurs réponses un mot après l'autre.", "ChatGPT and the other assistants write their answers one word after another."),
             L("À chaque fois, ils se demandent : quel mot vient le plus probablement après ? Essayons à sa place.",
               "Each time, they ask themselves: which word most probably comes next? Let's try it ourselves.")], { next: START_ })
        .then(function () {
          setChips(chips, W1, function (w) { picked.push(w); showPhrase(picked); });
          g.say([L("Voici le début d'une phrase. Choisissez le mot suivant.", "Here is the beginning of a sentence. Choose the next word."),
                 L("La barre et le pourcentage montrent les chances de chaque mot, selon la machine.", "The bar and the percentage show each word's chances, according to the machine.")],
                { target: chips });
          return W.until(function () { return picked.length === 1; });
        })
        .then(function () {
          setChips(chips, W2[picked[0]] || W2["*"], function (w) { picked.push(w); showPhrase(picked, true); });
          g.say([L("Encore un : choisissez la suite de la phrase.", "One more: choose how the sentence goes on.")], { target: chips });
          return W.until(function () { return picked.length === 2; });
        })
        .then(function () {
          return g.say([L("Vous venez d'écrire comme ChatGPT.", "You have just written like ChatGPT."),
                        L("Ces chances, il les a apprises en lisant des milliards de phrases : après « je bois un », on trouve très souvent « café ».",
                          "It learned these chances by reading billions of sentences: after “I'm having a”, you very often find “coffee”.")],
                       { next: NEXT_, target: phrase });
        })
        .then(function () {
          z2.classList.remove("is-locked"); mbtn.disabled = false;
          g.say([L("Laissons maintenant la machine écrire seule, avec le même début de phrase.", "Now let the machine write on its own, with the same beginning."),
                 L("Cliquez trois fois sur " + q(MACHINE) + ".", "Click " + q(MACHINE) + " three times.")], { target: mbtn });
          return W.until(function () { return machine >= 3; });
        })
        .then(function () {
          return g.say([L("Les phrases ne sont pas toujours les mêmes : elle choisit souvent le mot le plus probable, mais pas toujours.",
                          "The sentences are not always the same: it often chooses the most probable word, but not always."),
                        L("C'est pour cela que ChatGPT ne répond jamais deux fois exactement pareil.", "That is why ChatGPT never answers exactly the same way twice.")],
                       { next: NEXT_, target: mlist });
        })
        .then(function () {
          mbtn.disabled = true; z3.classList.remove("is-locked");
          var qq = el("p", "bmsg bmsg-me", nb(QUESTION)); chat.appendChild(qq);
          var a = el("p", "bmsg bmsg-bot"); a.appendChild(document.createTextNode(ASTART + " ")); a.appendChild(el("span", "bcaret", "_"));
          chat.appendChild(a);
          setChips(chips2, NAMES, function (w) {
            invented = w;
            a.textContent = ASTART + " "; a.appendChild(el("mark", null, w)); a.appendChild(document.createTextNode(AEND));
          });
          g.say([L("Posons-lui maintenant une question dont elle ne peut pas connaître la réponse : elle ne sait rien de votre village.",
                   "Now let's ask it a question it cannot know the answer to: it knows nothing about your village."),
                 L("Elle a commencé à répondre. Regardez les chances du mot suivant : aucun nom ne dépasse 8 %. Elle ne sait pas, mais elle doit écrire un mot. Choisissez-en un pour elle.",
                   "It has started to answer. Look at the chances of the next word: no name goes above 8%. It does not know, but it has to write a word. Choose one for it.")],
                { target: chips2 });
          return W.until(function () { return invented !== null; });
        })
        .then(function () {
          markDone(3);
          return g.say([L("Lisez sa réponse : elle a l'air sûre d'elle, avec même un détail sur le pain.", "Read its answer: it sounds sure of itself, with even a detail about the bread."),
                        L("Pourtant, tout est inventé. Cela s'appelle une hallucination.", "Yet it is all made up. This is called a hallucination."),
                        L("Retenez : ChatGPT écrit ce qui est probable, pas forcément ce qui est vrai. Vérifiez toujours ce qui compte.",
                          "Remember: ChatGPT writes what is probable, not necessarily what is true. Always check what matters.")],
                       { next: AGAIN_, focus: false, target: chat });
        })
        .then(run);
    }
    run();
  }

  /* --- Étape 4 : bien lui demander ---
     Une demande trop courte donne une réponse vague, avec des trous. On ajoute des « briques »
     (de quoi il s'agit, quand et où, le détail utile, le ton), puis on demande une retouche. */
  var NB = " ";
  var VAGUE_Q = L("Écris une invitation.", "Write an invitation.");
  var VAGUE_A = FR
    ? ["Cher ami,\nJ'ai le plaisir de vous inviter à ", "[événement]", ", le ", "[date]", " à ", "[heure]", ", à ", "[lieu]",
       ".\nMerci de me confirmer votre présence.\nCordialement,\n", "[votre nom]"]
    : ["Dear friend,\nI am delighted to invite you to ", "[event]", " on ", "[date]", " at ", "[time]", ", at ", "[place]",
       ".\nPlease let me know if you can come.\nKind regards,\n", "[your name]"];
  var REQ0 = L("Écris une invitation", "Write an invitation");
  var BRICKS = [
    { ico: "🎉", k: L("De quoi il s'agit", "What it is about"), sep: " ", t: L("pour la fête des voisins de notre immeuble", "for the neighbours' party in our building") },
    { ico: "📅", k: L("Quand et où", "When and where"), sep: ", ", t: L("le samedi 12 juin à 18" + NB + "h, dans la cour", "on Saturday 12 June at 6 pm, in the courtyard") },
    { ico: "🥗", k: L("Le détail utile", "The useful detail"), sep: ". ", t: L("Chacun apporte un plat ou une boisson à partager", "Everyone brings a dish or a drink to share") },
    { ico: "😊", k: L("Le ton", "The tone"), sep: ". ", t: L("Ton chaleureux et simple, 5 lignes au plus", "Warm and simple tone, 5 lines at most") }
  ];
  var GOOD = FR
    ? ["Bonjour à tous ! 🎉",
       "C'est la fête des voisins : retrouvons-nous samedi 12 juin à 18" + NB + "h, dans la cour de l'immeuble.",
       "Chacun apporte un plat ou une boisson à partager.",
       "Petits et grands, venez comme vous êtes : ce sera l'occasion de faire connaissance !",
       "À samedi, vos voisins"]
    : ["Hello everyone! 🎉",
       "It's the neighbours' party: let's meet on Saturday 12 June at 6 pm, in the courtyard of our building.",
       "Everyone brings a dish or a drink to share.",
       "Young and old, come as you are: it's a chance to get to know each other!",
       "See you on Saturday, your neighbours"];
  var TWEAKS = FR ? [
    { q: "Plus court, s'il te plaît.",
      a: ["Fête des voisins ! 🎉", "Samedi 12 juin, 18" + NB + "h, dans la cour.", "Apportez un plat ou une boisson à partager.", "On vous attend !"] },
    { q: "Ajoute qu'il y aura de la musique.",
      a: GOOD.slice(0, 2).concat(["Chacun apporte un plat ou une boisson à partager, et il y aura de la musique pour danser."], GOOD.slice(3)) },
    { q: "Rends-la plus amusante.",
      a: ["Oyez, oyez, chers voisins ! 🎉", "Samedi 12 juin à 18" + NB + "h, la cour de l'immeuble se transforme en salle des fêtes.",
          "Apportez votre meilleur plat ou une boisson à partager.", "Promis : ce soir-là, on ne parlera ni de parking ni de poubelles !", "À samedi, vos voisins"] }
  ] : [
    { q: "Shorter, please.",
      a: ["Neighbours' party! 🎉", "Saturday 12 June, 6 pm, in the courtyard.", "Bring a dish or a drink to share.", "We look forward to seeing you!"] },
    { q: "Add that there will be music.",
      a: GOOD.slice(0, 2).concat(["Everyone brings a dish or a drink to share, and there will be music for dancing."], GOOD.slice(3)) },
    { q: "Make it funnier.",
      a: ["Hear ye, hear ye, dear neighbours! 🎉", "On Saturday 12 June at 6 pm, the courtyard of our building becomes a ballroom.",
          "Bring your best dish or a drink to share.", "Promise: that evening, nobody will mention parking or the bins!", "See you on Saturday, your neighbours"] }
  ];

  function simBriques(root) {
    var g = new Guide(root), W = new Waits();
    var SEND = L("Envoyer la demande", "Send the request");
    function zone(title) { var z = el("div", "bzone"); z.appendChild(el("h3", null, title)); root.appendChild(z); return z; }
    function btn(cls, label) { var b = el("button", cls, label); b.type = "button"; return b; }
    function msg(chat, who, text) { var m = el("p", "bmsg bmsg-" + who, text == null ? null : nb(text)); chat.appendChild(m); return m; }
    // La machine « écrit » un court instant, puis affiche sa réponse
    function reply(chat, fill) {
      var m = msg(chat, "bot"); m.appendChild(el("span", "bcaret", "_")); m.setAttribute("aria-busy", "true");
      return new Promise(function (ok) {
        setTimeout(function () { m.textContent = ""; fill(m); m.removeAttribute("aria-busy"); ok(m); }, 900);
      });
    }

    var z1 = zone(L("1. Une demande trop courte", "1. A request that is too short"));
    var chat1 = el("div", "bchat"); chat1.setAttribute("aria-live", "polite"); z1.appendChild(chat1);
    var send1 = btn("bchoice bwide", nb(L("Envoyer ", "Send ") + q(VAGUE_Q))); z1.appendChild(send1);

    var z2 = zone(L("2. Ajouter des briques", "2. Adding bricks"));
    var grid = el("div", "bcards bbricks"); z2.appendChild(grid);
    z2.appendChild(el("p", "bzone-sub", nb(L("Votre demande :", "Your request:"))));
    var req = el("p", "bphrase"); req.setAttribute("aria-live", "polite"); z2.appendChild(req);
    var send2 = btn("bchoice bwide", SEND); z2.appendChild(send2);
    var chat2 = el("div", "bchat"); chat2.setAttribute("aria-live", "polite"); z2.appendChild(chat2);

    var z3 = zone(L("3. Demander une retouche", "3. Asking for a change"));
    var tw = el("div", "bchips"); z3.appendChild(tw);
    var chat3 = el("div", "bchat"); chat3.setAttribute("aria-live", "polite"); z3.appendChild(chat3);

    var sent1 = false, sent2 = false, added = [], tweak = null, bbtns = [];
    BRICKS.forEach(function (b, i) {
      var c = btn("bbrick", null);
      var ico = el("span", "bcard-ico", b.ico); ico.setAttribute("aria-hidden", "true");
      c.appendChild(ico); c.appendChild(el("span", "bbrick-k", b.k)); c.appendChild(el("span", "bbrick-t", nb(q(b.t))));
      c.addEventListener("click", function () {
        if (added[i]) return;
        added[i] = true; c.classList.add("is-on"); c.setAttribute("aria-pressed", "true");
        showReq(); W.notify();
      });
      bbtns.push(c); grid.appendChild(c);
    });
    function count() { return added.filter(Boolean).length; }
    function showReq() {
      req.textContent = REQ0;
      BRICKS.forEach(function (b, i) {
        if (!added[i]) return;
        req.appendChild(document.createTextNode(b.sep));
        req.appendChild(el("mark", null, b.t));
      });
      req.appendChild(document.createTextNode("."));
      send2.disabled = count() < BRICKS.length;
    }
    send1.addEventListener("click", function () {
      if (sent1) return; sent1 = true; send1.disabled = true;
      msg(chat1, "me", VAGUE_Q);
      reply(chat1, function (m) {
        VAGUE_A.forEach(function (t, i) { m.appendChild(i % 2 ? el("span", "bhole", t) : document.createTextNode(t)); });
      }).then(function () { W.notify(); });
    });
    send2.addEventListener("click", function () {
      if (sent2 || count() < BRICKS.length) return; sent2 = true; send2.disabled = true;
      msg(chat2, "me", req.textContent);
      reply(chat2, function (m) { m.textContent = nb(GOOD.join("\n")); }).then(function () { W.notify(); });
    });

    function run() {
      sent1 = sent2 = false; added = []; tweak = null;
      chat1.textContent = chat2.textContent = chat3.textContent = tw.textContent = "";
      bbtns.forEach(function (c) { c.classList.remove("is-on"); c.setAttribute("aria-pressed", "false"); c.disabled = true; });
      showReq(); send1.disabled = false; send2.disabled = true;
      z2.classList.add("is-locked"); z3.classList.add("is-locked");
      g.say([L("Vous organisez la fête des voisins et vous demandez à ChatGPT d'écrire l'invitation.", "You are organising a neighbours' party and you ask ChatGPT to write the invitation."),
             L("Commençons comme beaucoup de gens : avec une demande très courte.", "Let's start the way many people do: with a very short request.")], { next: START_ })
        .then(function () {
          g.say([L("Cliquez sur le bouton pour envoyer la demande " + q(VAGUE_Q) + ".", "Click the button to send the request " + q(VAGUE_Q))], { target: send1 });
          return W.until(function () { return chat1.querySelector(".bhole"); });
        })
        .then(function () {
          return g.say([L("Regardez les cases entre crochets : elle ne sait ni de quelle fête il s'agit, ni quand, ni où.",
                          "Look at the boxes in square brackets: it does not know what party it is, nor when, nor where."),
                        L("Elle ne peut pas deviner ce que vous avez en tête. Elle a donc écrit une invitation passe-partout, avec des trous.",
                          "It cannot guess what you have in mind. So it wrote a one-size-fits-all invitation, with gaps.")],
                       { next: NEXT_, target: chat1 });
        })
        .then(function () {
          z2.classList.remove("is-locked"); bbtns.forEach(function (c) { c.disabled = false; });
          g.say([L("Complétons la demande, brique par brique.", "Let's complete the request, brick by brick."),
                 L("Cliquez sur les quatre briques, dans l'ordre que vous voulez. Regardez la demande s'allonger.",
                   "Click the four bricks, in any order you like. Watch the request grow.")], { target: grid });
          return W.until(function () { return count() === BRICKS.length; });
        })
        .then(function () {
          g.say([L("Votre demande est complète. Cliquez sur " + q(SEND) + ".", "Your request is complete. Click " + q(SEND) + ".")], { target: send2 });
          return W.until(function () { return chat2.querySelector(".bmsg-bot") && !chat2.querySelector(".bcaret"); });
        })
        .then(function () {
          return g.say([L("Beaucoup mieux : elle n'a plus rien eu à deviner, et l'invitation est prête à servir.",
                          "Much better: it had nothing left to guess, and the invitation is ready to use."),
                        L("Plus vous lui donnez de détails, plus la réponse vous ressemble.", "The more details you give it, the more the answer sounds like you.")],
                       { next: NEXT_, target: chat2 });
        })
        .then(function () {
          z3.classList.remove("is-locked");
          TWEAKS.forEach(function (t, i) {
            var b = btn("bchip", null); b.appendChild(el("span", "bchip-w", nb(t.q)));
            b.addEventListener("click", function () {
              if (tweak !== null) return; tweak = i; tw.textContent = "";
              msg(chat3, "me", t.q);
              reply(chat3, function (m) { m.textContent = nb(t.a.join("\n")); }).then(function () { W.notify(); });
            });
            tw.appendChild(b);
          });
          g.say([L("Pas tout à fait comme vous voulez ? Inutile de tout recommencer.", "Not quite what you want? No need to start all over again."),
                 L("Demandez-lui une retouche, comme à une personne. Choisissez-en une.", "Ask it for a change, as you would ask a person. Choose one.")], { target: tw });
          return W.until(function () { return tweak !== null && !chat3.querySelector(".bcaret"); });
        })
        .then(function () {
          markDone(4);
          return g.say([L("Elle a retouché l'invitation en gardant la date, l'heure et le lieu : elle se souvient de la conversation.",
                          "It changed the invitation while keeping the date, the time and the place: it remembers the conversation."),
                        L("Retenez la recette : dire de quoi il s'agit, donner les détails utiles, préciser le ton. Puis demander des retouches si besoin.",
                          "Remember the recipe: say what it is about, give the useful details, say what tone you want. Then ask for changes if needed."),
                        L("Et relisez toujours avant d'envoyer : c'est vous qui signez.", "And always read it again before sending: you are the one signing it.")],
                       { next: AGAIN_, focus: false, target: chat3 });
        })
        .then(run);
    }
    run();
  }

  /* --- Étape 5 : les précautions ---
     1. Puis-je le lui confier ? Ce qu'on écrit ou envoie à un assistant part chez l'entreprise qui le fabrique.
     2. Vrai, ou fabriqué par l'IA ? Images, voix et textes réalistes : on vérifie d'où vient ce qui compte. */
  var CONFIE = [
    { icon: "🍲", name: L("Une recette avec ce qui reste dans mon frigo", "A recipe using what is left in my fridge"), ok: 0,
      why: L("Aucun risque : il n'y a rien de personnel dans cette demande.", "No risk: there is nothing personal in this request.") },
    { icon: "💊", name: L("La photo de mon ordonnance, avec mon nom et celui de mon médecin", "A photo of my prescription, with my name and my doctor's name"), ok: 1,
      why: L("Gardez pour vous ce qui permet de vous reconnaître, surtout sur votre santé. Pour comprendre un mot, recopiez seulement ce mot, puis parlez-en à votre pharmacien.",
             "Keep to yourself anything that identifies you, especially about your health. To understand a word, copy only that word, then talk to your pharmacist about it.") },
    { icon: "🩺", name: L("Le compte rendu médical de mon voisin, pour pouvoir le lui expliquer", "My neighbour's medical report, so that I can explain it to him"), ok: 1,
      why: L("Ce sont les informations de quelqu'un d'autre : ce n'est pas à vous de les confier, même avec les meilleures intentions.",
             "This is someone else's information: it is not yours to share, even with the best of intentions.") },
    { icon: "✉️", name: L("Un courrier difficile à comprendre, après avoir caché mon nom et mon adresse", "A letter that is hard to understand, after hiding my name and address"), ok: 0,
      why: L("Oui : sans votre nom ni votre adresse, il peut vous l'expliquer. Pour une décision importante, faites confirmer par l'organisme qui vous a écrit.",
             "Yes: without your name or address, it can explain it to you. For an important decision, have it confirmed by the organisation that wrote to you.") },
    { icon: "📸", name: L("Une photo de mes petits-enfants, pour la transformer en dessin animé", "A photo of my grandchildren, to turn it into a cartoon"), ok: 1,
      why: L("Prudence : un visage permet de reconnaître une personne, et la photo peut être conservée par l'entreprise. Les enfants, eux, n'ont pas pu donner leur avis.",
             "Be careful: a face identifies a person, and the company may keep the photo. The children, for their part, could not give their opinion.") },
    { icon: "🧺", name: L("Des idées de sortie pour dimanche avec mes petits-enfants", "Ideas for an outing on Sunday with my grandchildren"), ok: 0,
      why: L("Aucun risque, et il a souvent de bonnes idées. Vérifiez seulement les horaires avant de partir.", "No risk, and it often has good ideas. Just check the opening times before you set off.") }
  ];
  var FAUX = [
    { icon: "📺", name: L("Une vidéo : un présentateur du journal télévisé recommande un placement qui rapporte 30 % par mois",
                          "A video: a TV news presenter recommends an investment that pays 30% a month"), ok: 1,
      why: L("Ce genre de vidéo est fabriqué avec l'IA : le visage et la voix sont imités. Une personnalité connue et une promesse trop belle doivent vous alerter.",
             "This kind of video is made with AI: the face and the voice are imitated. A well-known figure and a promise that is too good to be true should put you on alert.") },
    { icon: "🎙️", name: L("Un message vocal avec la voix de votre petit-fils : il a eu un accident et a besoin d'argent",
                           "A voice message in your grandson's voice: he has had an accident and needs money"), ok: 1,
      why: L("L'IA peut imiter une voix à partir de quelques secondes d'enregistrement. Rappelez-le à son numéro habituel avant de faire quoi que ce soit.",
             "AI can imitate a voice from a few seconds of recording. Call him back on his usual number before doing anything.") },
    { icon: "🌅", name: L("Une photo de coucher de soleil, envoyée par une amie de retour de vacances", "A photo of a sunset, sent by a friend back from holiday"), ok: 0,
      why: L("Rien à vérifier : elle ne vous demande rien. Même retouchée, cette photo ne change rien pour vous.",
             "Nothing to check: she is not asking you for anything. Even if it was retouched, this photo changes nothing for you.") },
    { icon: "🌊", name: L("La photo spectaculaire d'une inondation dans votre ville, partagée des milliers de fois", "A spectacular photo of a flood in your town, shared thousands of times"), ok: 1,
      why: L("L'IA fabrique des photos d'événements qui n'ont jamais eu lieu. Avant de la partager, regardez si la mairie ou un journal sérieux en parle.",
             "AI makes photos of events that never happened. Before sharing it, see whether the local council or a reliable newspaper mentions it.") },
    { icon: "⭐", name: L("Un produit en ligne avec 500 avis de clients, tous parfaits et écrits de la même façon", "A product online with 500 customer reviews, all perfect and written the same way"), ok: 1,
      why: L("L'IA écrit en quelques secondes des centaines de faux avis. Des avis tous parfaits, qui se ressemblent, doivent vous mettre en alerte.",
             "AI writes hundreds of fake reviews in a few seconds. Reviews that are all perfect and all alike should put you on alert.") },
    { icon: "🎂", name: L("Une recette de gâteau proposée par ChatGPT pour un anniversaire", "A cake recipe suggested by ChatGPT for a birthday"), ok: 0,
      why: L("Peu de risque : au pire, le gâteau sera raté. Vérifiez seulement les ingrédients en cas d'allergie.", "Little risk: at worst, the cake will not turn out well. Just check the ingredients in case of allergies.") }
  ];

  // Un jeu de cartes à deux réponses (ok = indice de la bonne réponse), avec explication sous chaque carte
  function CardSet(parent, list, labels, W) {
    var grid = el("div", "bcards bcards-sm"); parent.appendChild(grid);
    var state = [], cards = [];
    list.forEach(function (c, i) {
      var card = el("div", "bcard");
      var ico = el("div", "bcard-ico", c.icon); ico.setAttribute("aria-hidden", "true"); card.appendChild(ico);
      card.appendChild(el("p", "bcard-name", nb(c.name)));
      var row = el("div", "bcard-btns"), res = el("p", "bcard-res");
      res.setAttribute("aria-live", "polite");
      var bs = labels.map(function (l, j) {
        var b = el("button", "bchoice", l); b.type = "button";
        b.addEventListener("click", function () {
          if (state[i] != null) return;
          var good = j === c.ok; state[i] = good;
          bs.forEach(function (x) { x.disabled = true; }); b.classList.add("picked");
          card.classList.add(good ? "is-right" : "is-wrong");
          res.textContent = ""; res.appendChild(el("b", null, good ? RIGHT_ : WRONG_));
          res.appendChild(document.createTextNode(nb(c.why)));
          W.notify();
        });
        row.appendChild(b); return b;
      });
      card.appendChild(row); card.appendChild(res);
      card._btns = bs; cards.push(card); grid.appendChild(card);
    });
    this.grid = grid;
    this.reset = function (enabled) {
      state = [];
      cards.forEach(function (c) {
        c.className = "bcard"; c.querySelector(".bcard-res").textContent = "";
        c._btns.forEach(function (b) { b.disabled = !enabled; b.classList.remove("picked"); });
      });
    };
    this.enable = function () { cards.forEach(function (c) { c._btns.forEach(function (b) { b.disabled = false; }); }); };
    this.answered = function () { return state.filter(function (v) { return v != null; }).length; };
    this.good = function () { return state.filter(Boolean).length; };
    this.size = list.length;
  }

  function simPrecautions(root) {
    var g = new Guide(root), W = new Waits();
    var CAN = L("Je peux", "I can"), KEEP = L("Je garde pour moi", "I keep it to myself"), BELIEVE = L("J'y crois", "I believe it"), CHECK = L("Je vérifie", "I check");
    function zone(title) { var z = el("div", "bzone"); z.appendChild(el("h3", null, nb(title))); root.appendChild(z); return z; }
    var z1 = zone(L("1. Puis-je le lui confier ?", "1. Can I share this with it?"));
    var set1 = new CardSet(z1, CONFIE, [CAN, KEEP], W);
    var z2 = zone(L("2. Vrai, ou fabriqué par l'IA ?", "2. Real, or made by AI?"));
    var set2 = new CardSet(z2, FAUX, [BELIEVE, CHECK], W);

    function run() {
      set1.reset(false); set2.reset(false);
      z2.classList.add("is-locked");
      g.say([L("Un assistant comme ChatGPT rend de vrais services. Deux précautions suffisent pour l'utiliser sereinement.",
               "An assistant like ChatGPT is genuinely useful. Two precautions are enough to use it with peace of mind."),
             L("La première : ce que vous lui écrivez, ou les photos que vous lui envoyez, partent sur les ordinateurs de l'entreprise qui le fabrique. Cela peut y être conservé, et parfois relu.",
               "The first: what you write to it, or the photos you send it, go to the computers of the company that makes it. They may be kept there, and sometimes read.")],
            { next: START_ })
        .then(function () {
          set1.enable();
          g.say([L("Pour chacune de ces six demandes, répondez : " + q(CAN) + " le lui confier, ou " + q(KEEP) + " ?",
                   "For each of these six requests, answer: " + q(CAN) + " share it, or " + q(KEEP) + "?"),
                 L("Lisez l'explication après chaque réponse.", "Read the explanation after each answer.")], { target: set1.grid });
          return W.until(function () { return set1.answered() === set1.size; });
        })
        .then(function () {
          return g.say([(set1.good() >= 5 ? L("Très bien : ", "Very good: ") : "") + scoreText(set1.good(), set1.size) +
                        L(" La règle : ce qui permet de reconnaître une personne, vous ou quelqu'un d'autre, ne se confie pas.",
                          " The rule: anything that identifies a person, you or someone else, is not shared."),
                        L("Nom, adresse, date de naissance, santé, visage : on les enlève avant d'écrire, ou on s'abstient.",
                          "Name, address, date of birth, health, face: remove them before writing, or don't send it at all.")],
                       { next: NEXT_ });
        })
        .then(function () {
          z2.classList.remove("is-locked"); set2.enable();
          g.say([L("La deuxième précaution : l'IA ne fait pas qu'écrire. Elle fabrique aussi des photos, des vidéos et des voix, si réalistes qu'on les croit vraies.",
                   "The second precaution: AI does not only write. It also makes photos, videos and voices so realistic that people believe they are real."),
                 L("Pour chacun de ces six contenus, répondez : " + q(BELIEVE) + " ou " + q(CHECK) + " ?",
                   "For each of these six pieces of content, answer: " + q(BELIEVE) + " or " + q(CHECK) + "?")], { target: set2.grid });
          return W.until(function () { return set2.answered() === set2.size; });
        })
        .then(function () {
          markDone(5);
          return g.say([(set2.good() >= 5 ? L("Bravo : ", "Well done: ") : "") + scoreText(set2.good(), set2.size),
                        L("Retenez : on ne peut plus se fier seulement à ses yeux et à ses oreilles. Quand un contenu demande de l'argent, fait peur ou paraît incroyable, vérifiez d'où il vient avant d'y croire ou de le partager.",
                          "Remember: you can no longer rely only on your eyes and ears. When something asks for money, frightens you or seems unbelievable, check where it comes from before believing or sharing it.")],
                       { next: AGAIN_, focus: false });
        })
        .then(run);
    }
    run();
  }

  /* --- Étape 6 : l'IA et vous, quiz final ---
     Cinq questions, une par étape précédente. Une seule réponse par question, puis l'explication. */
  var QUIZ = [
    { q: L("Lequel de ces objets utilise de l'IA ?", "Which of these objects uses AI?"),
      a: [L("Le réveil réglé sur 7 h", "The alarm clock set for 7 am"), L("Le GPS qui évite les bouchons", "The GPS that avoids traffic jams"), L("La calculatrice du téléphone", "The calculator on your phone")], ok: 1,
      why: L("Le GPS a appris à prévoir les bouchons à partir des trajets de millions de conducteurs. Le réveil et la calculatrice suivent des règles fixes.",
             "The GPS learned to predict traffic jams from the journeys of millions of drivers. The alarm clock and the calculator follow fixed rules.") },
    { q: L("Comment une IA apprend-elle ?", "How does an AI learn?"),
      a: [L("Avec un très grand nombre d'exemples", "From a very large number of examples"), L("Quelqu'un lui écrit toutes les règles", "Someone writes all the rules for it"),
          L("Elle comprend toute seule, comme une personne", "It understands on its own, like a person")], ok: 0,
      why: L("Elle apprend avec des exemples. Si les exemples sont mal choisis, elle se trompe, comme avec les pommes rouges.",
             "It learns from examples. If the examples are badly chosen, it gets things wrong, as with the red apples.") },
    { q: L("ChatGPT vous donne avec assurance le nom d'un médicament. Que faites-vous ?", "ChatGPT confidently gives you the name of a medicine. What do you do?"),
      a: [L("Je le crois : il a l'air sûr de lui", "I believe it: it sounds sure of itself"), L("Je lui demande s'il est certain", "I ask it whether it is certain"),
          L("Je vérifie auprès de mon médecin ou de mon pharmacien", "I check with my doctor or my pharmacist")], ok: 2,
      why: L("Il écrit ce qui est probable, pas forcément ce qui est vrai. Si on lui demande s'il est certain, il peut répondre oui avec la même assurance.",
             "It writes what is probable, not necessarily what is true. If you ask it whether it is certain, it may say yes with the same confidence.") },
    { q: L("Pour obtenir une bonne invitation, que faut-il lui donner ?", "To get a good invitation, what do you need to give it?"),
      a: [L("Rien : il devine ce que je veux", "Nothing: it guesses what I want"), L("Les détails : de quoi il s'agit, quand, où, quel ton", "The details: what it is about, when, where, what tone"),
          L("Un mot de passe spécial", "A special password")], ok: 1,
      why: L("Il ne connaît que ce que vous lui écrivez. Plus vous donnez de détails, plus la réponse vous ressemble.",
             "It only knows what you write to it. The more details you give, the more the answer sounds like you.") },
    { q: L("Une vidéo montre une personnalité connue qui recommande un placement miracle. Que faites-vous ?", "A video shows a well-known figure recommending a miracle investment. What do you do?"),
      a: [L("J'y crois : je la reconnais bien", "I believe it: I recognise them clearly"), L("Je la partage pour prévenir mes proches", "I share it to tell my family"),
          L("Je vérifie d'où elle vient : elle a pu être fabriquée par l'IA", "I check where it comes from: it may have been made by AI")], ok: 2,
      why: L("L'IA imite les visages et les voix. Une personnalité connue et une promesse trop belle : c'est sans doute un hypertrucage.",
             "AI imitates faces and voices. A well-known figure and a promise that is too good to be true: it is probably a deepfake.") }
  ];

  function simQuiz(root) {
    var g = new Guide(root), W = new Waits();
    var box = el("div", "bzone bquiz"); root.appendChild(box);
    var prog = el("p", "bzone-sub"); box.appendChild(prog);
    var qt = el("h3", null); box.appendChild(qt);
    var opts = el("div", "bchips"); box.appendChild(opts);
    var res = el("p", "bcard-res"); res.setAttribute("aria-live", "polite"); box.appendChild(res);
    var score = el("p", "bscore"); score.setAttribute("aria-live", "polite"); root.appendChild(score);
    var good = 0, answered = false;

    function ask(i) {
      var it = QUIZ[i]; answered = false;
      prog.textContent = L("Question " + (i + 1) + " sur " + QUIZ.length, "Question " + (i + 1) + " of " + QUIZ.length);
      qt.textContent = nb(it.q); res.textContent = ""; opts.textContent = "";
      var bs = it.a.map(function (t, j) {
        var b = el("button", "bchip"); b.type = "button"; b.appendChild(el("span", "bchip-w", nb(t)));
        b.addEventListener("click", function () {
          if (answered) return; answered = true;
          var ok = j === it.ok; if (ok) good++;
          bs.forEach(function (x, k) { x.disabled = true; if (k === it.ok) x.classList.add("is-right"); });
          if (!ok) b.classList.add("is-wrong");
          res.textContent = ""; res.appendChild(el("b", null, ok ? L("Bonne réponse. ", "Correct. ") : WRONG_));
          res.appendChild(document.createTextNode(nb(it.why)));
          W.notify();
        });
        opts.appendChild(b); return b;
      });
      return W.until(function () { return answered; });
    }
    function chain(i) {
      if (i >= QUIZ.length) return Promise.resolve();
      return ask(i).then(function () {
        var last = i === QUIZ.length - 1;
        g.say([last ? L("Lisez l'explication : c'était la dernière question.", "Read the explanation: that was the last question.")
                    : L("Lisez l'explication, puis passez à la question suivante.", "Read the explanation, then go on to the next question.")], { target: box });
        // Le bouton suit l'explication, sous la question : pas besoin de remonter sur un petit écran
        var nx = el("button", "btn guide-next bquiz-next", (last ? L("Voir mon résultat", "See my result") : L("Question suivante", "Next question")) + " ▶"); nx.type = "button";
        box.appendChild(nx); nx.focus({ preventScroll: true });
        return new Promise(function (ok) { nx.addEventListener("click", function () { box.removeChild(nx); ok(); }); });
      }).then(function () { return chain(i + 1); });
    }

    function run() {
      good = 0; score.textContent = ""; box.classList.add("is-locked");
      prog.textContent = ""; qt.textContent = L("Le quiz final", "The final quiz"); opts.textContent = ""; res.textContent = "";
      g.say([L("Voici cinq questions, une pour chaque étape du parcours.", "Here are five questions, one for each step of the path."),
             L("Pas de piège, pas de note : c'est seulement pour voir ce que vous avez retenu.", "No tricks, no marks: it is only to see what you have remembered.")], { next: START_ })
        .then(function () {
          box.classList.remove("is-locked");
          g.say([L("Pour chaque question, choisissez une réponse. L'explication s'affiche ensuite.", "For each question, choose an answer. The explanation then appears.")], { target: box });
          return chain(0);
        })
        .then(function () {
          score.textContent = nb(L("Résultat : " + good + " sur " + QUIZ.length + ".", "Result: " + good + " out of " + QUIZ.length + "."));
          markDone(6);
          return g.say([
            good >= 4 ? L("Bravo, vous avez bien retenu l'essentiel.", "Well done, you have remembered the main points.")
                      : L("Ce n'est pas grave : vous pouvez refaire une étape quand vous voulez, depuis le sommaire.", "Never mind: you can do any step again whenever you like, from the contents page."),
            L("Vous avez terminé le parcours découverte. Retenez la dernière idée : l'IA propose, c'est vous qui décidez.",
              "You have completed the discovery path. Remember the last idea: AI suggests, you decide.")],
            { next: AGAIN_, focus: false, target: score });
        })
        .then(run);
    }
    run();
  }

  /* --- Sommaire : étapes terminées --- */
  function summary() {
    var p = load();
    document.querySelectorAll("[data-step]").forEach(function (li) {
      var n = li.getAttribute("data-step"), st = li.querySelector(".bstep-st");
      if (p["e" + n] && st) { li.classList.add("is-done"); st.textContent = L("✓ terminée", "✓ done"); }
    });
    var fin = document.getElementById("bfini");
    if (fin && [1, 2, 3, 4, 5, 6].every(function (n) { return p["e" + n]; })) fin.hidden = false;
  }

  var SIMS = { "ia-ou-pas": simIaOuPas, "pommes": simFruits, "mot-suivant": simChat, "briques": simBriques, "precautions": simPrecautions, "quiz": simQuiz };
  document.querySelectorAll("[data-sim]").forEach(function (root) {
    var f = SIMS[root.getAttribute("data-sim")];
    if (f) f(root);
  });
  summary();
  var pr = document.getElementById("print");
  if (pr) pr.addEventListener("click", function () { window.print(); });
})();
