/* Assistant du parcours : un panneau pour poser une question sur l'IA, ouvert seulement à la demande.
   Chemin d'une question :
   1. ici, dans le navigateur : refus immédiat si elle contient un identifiant net (e-mail, téléphone,
      numéro de sécurité sociale, IBAN, carte, date de naissance) ; rien n'est alors envoyé ;
   2. sur notre serveur : un petit modèle local la classe ; données personnelles ou de santé : refus ;
   3. seules les questions générales partent vers un modèle hébergé en Europe.
   Rien n'est conservé, ni ici (pas de stockage de la conversation) ni sur le serveur. */
(function () {
  "use strict";
  var C = window.IACourse;
  if (!C || !window.fetch) return;
  var L = C.L, OKKEY = "iacourse.assist.ok.v1", TKKEY = "iacourse.assist.ticket", MAXQ = 600;
  // Le calcul anti-robots tourne dans un Web Worker, à côté de ce script (même version ?v=)
  var SELF = document.currentScript && document.currentScript.src;
  var POWJS = SELF ? SELF.replace(/assistant\.js/, "assistant-pow.js") : "/assets/js/assistant-pow.js";

  // Même liste que sur le serveur (assistant/server.py)
  var PII = [
    ["email", /[\w.+-]+@[\w-]+\.[\w.-]{2,}/, L("une adresse e-mail", "an email address")],
    ["phone", /(?:^|[^\d])(?:(?:\+33\s?|0)[1-9](?:[ .-]?\d{2}){4}|\+\d{1,3}(?:[ .-]?\d){8,12})(?!\d)/, L("un numéro de téléphone", "a phone number")],
    ["nir", /\b[12]\s?\d{2}\s?(?:0[1-9]|1[0-2])\s?(?:2[AB]|\d{2})\s?\d{3}\s?\d{3}(?:\s?\d{2})?\b/, L("un numéro de sécurité sociale", "a social security number")],
    ["iban", /\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}\b/, L("un IBAN", "an IBAN")],
    ["card", /\b(?:\d[ -]?){15,16}\b/, L("un numéro de carte bancaire", "a bank card number")],
    ["birth", /\b(n[ée]e?\s+le|date de naissance|born on|date of birth|DOB)\b\D{0,12}\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}/i, L("une date de naissance", "a date of birth")]
  ];
  function piiFound(t) {
    for (var i = 0; i < PII.length; i++) if (PII[i][1].test(t)) return PII[i];
    return null;
  }
  function kindLabel(k) {
    for (var i = 0; i < PII.length; i++) if (PII[i][0] === k) return PII[i][2];
    return L("une donnée personnelle", "personal data");
  }

  // Contexte de la page : module en cours, titre, niveau
  var path = location.pathname, m = path.match(/\/modules\/(\d\d)-/), dm = path.match(/\/decouverte\/0([1-6])-/);
  var MODULE = m ? m[1] : dm ? "d" + dm[1] : /a-propos/.test(path) ? "about" : "";
  function pageTitle() {
    var h = document.querySelector("h1");
    return h ? h.textContent.replace(/_/g, "").trim().slice(0, 120) : document.title;
  }
  var SITE = C.site || "/", API = SITE + "api/";   // l'API suit le site, même servi dans un sous-dossier
  var ABOUT = SITE + (C.lang === "en" ? "en/" : "") + "a-propos.html#assistant";

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // --- Bouton d'ouverture ---
  var fab = el("button", "assist-fab");
  fab.type = "button";
  fab.setAttribute("aria-haspopup", "dialog");
  fab.setAttribute("aria-expanded", "false");
  fab.appendChild(el("span", "assist-prompt", ">_"));
  fab.appendChild(el("span", "assist-label", L("Une question ?", "A question?")));
  fab.title = L("Poser une question à l'assistant du parcours", "Ask the course assistant a question");

  // --- Panneau ---
  var panel = el("section", "assist-panel");
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", L("Assistant du parcours", "Course assistant"));
  panel.hidden = true;
  var head = el("div", "assist-head");
  head.appendChild(el("b", null, L("Assistant du parcours", "Course assistant")));
  var close = el("button", "assist-close", "×");
  close.type = "button";
  close.setAttribute("aria-label", L("Fermer l'assistant", "Close the assistant"));
  head.appendChild(close);
  panel.appendChild(head);

  // Avertissement de première utilisation
  var notice = el("div", "assist-notice");
  notice.appendChild(el("p", null, L(
    "Les démos du parcours tournent dans votre navigateur. L'assistant, lui, envoie votre question à notre serveur :",
    "The course demos run in your browser. The assistant, however, sends your question to our server:")));
  var ol = el("ol");
  [L("votre navigateur vérifie d'abord qu'elle ne contient pas d'identifiant (e-mail, téléphone, numéro de sécurité sociale, IBAN) ; sinon, rien n'est envoyé ;",
     "your browser first checks that it contains no identifier (email, phone number, social security number, IBAN); if it does, nothing is sent;"),
   L("sur notre serveur, un petit modèle d'IA local la classe : si elle contient des données personnelles ou de santé, elle est refusée et ne va pas plus loin ;",
     "on our server, a small local AI model classifies it: if it contains personal or health data, it is refused and goes no further;"),
   L("seules les questions générales sont transmises à un modèle d'IA exécuté dans l'Union européenne par OVHcloud (DeepSeek V4.1 Flash, modèle à poids ouverts), avec les extraits du parcours utiles pour répondre.",
     "only general questions are passed on to an AI model run in the European Union by OVHcloud (DeepSeek V4.1 Flash, an open-weight model), with the course excerpts needed to answer.")
  ].forEach(function (t) { ol.appendChild(el("li", null, t)); });
  notice.appendChild(ol);
  var p2 = el("p", null, L(
    "Nous ne conservons ni vos questions, ni les réponses. Le filtre est un filet, pas une garantie : n'écrivez rien de personnel. Les réponses sont générées par une IA et peuvent contenir des erreurs : vérifiez-les dans " + (C.basic ? "l'étape citée" : "le module cité") + ". ",
    "We keep neither your questions nor the answers. The filter is a safety net, not a guarantee: do not write anything personal. Answers are generated by an AI and may contain errors: check them in the " + (C.basic ? "step cited" : "module cited") + ". "));
  var more = el("a", null, L("En savoir plus", "Learn more"));
  more.href = ABOUT;
  p2.appendChild(more);
  notice.appendChild(p2);
  var okBtn = el("button", "btn", L("J'ai compris", "I understand"));
  okBtn.type = "button";
  notice.appendChild(okBtn);
  panel.appendChild(notice);

  var log = el("div", "assist-log");
  log.setAttribute("aria-live", "polite");
  panel.appendChild(log);

  var form = el("form", "assist-form");
  var ta = el("textarea");
  ta.rows = 3; ta.maxLength = MAXQ;
  ta.setAttribute("aria-label", L("Votre question sur l'IA ou sur le parcours", "Your question about AI or the course"));
  ta.placeholder = C.basic ? L("Par exemple : est-ce que ChatGPT peut se tromper ?", "For example: can ChatGPT be wrong?") : L("Par exemple : quelle différence entre RAG et fine-tuning ?", "For example: what is the difference between RAG and fine-tuning?");
  var row = el("div", "assist-row");
  var count = el("span", "assist-count", "0 / " + MAXQ);
  var send = el("button", "btn", L("Envoyer", "Send"));
  send.type = "submit";
  row.appendChild(count); row.appendChild(send);
  form.appendChild(ta); form.appendChild(row);
  panel.appendChild(form);

  document.body.appendChild(fab);
  document.body.appendChild(panel);

  var history = [], busy = false;

  // --- Ticket anti-robots : petite preuve de travail (environ une seconde), sans captcha ni service tiers.
  // Le ticket obtenu vaut une heure ; il est gardé pour cet onglet seulement (sessionStorage).
  function post(url, obj) {
    return fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "omit",
      cache: "no-store", body: JSON.stringify(obj) })
      .then(function (r) { return r.status === 429 ? { status: "rate" } : r.ok ? r.json() : { status: "unavailable" }; })
      .catch(function () { return { status: "unavailable" }; });
  }
  function storedTicket() {
    try {
      var t = JSON.parse(sessionStorage.getItem(TKKEY) || "null");
      return t && t.exp > Date.now() + 30000 ? t.ticket : null;
    } catch (e) { return null; }
  }
  var pending = null;
  function getTicket(fresh) {
    if (!fresh) { var t = storedTicket(); if (t) return Promise.resolve(t); }
    if (pending) return pending;
    pending = post(API + "ticket", {}).then(function (ch) {
      if (ch.status !== "challenge") return Promise.reject(ch.status);
      return new Promise(function (ok, ko) {
        var w;
        try { w = new Worker(POWJS); } catch (e) { return ko("unavailable"); }
        var timer = setTimeout(function () { w.terminate(); ko("unavailable"); }, 60000);
        w.onmessage = function (ev) { clearTimeout(timer); w.terminate(); ev.data.nonce ? ok(ev.data.nonce) : ko("unavailable"); };
        w.onerror = function () { clearTimeout(timer); w.terminate(); ko("unavailable"); };
        w.postMessage({ salt: ch.salt, bits: ch.bits });
      }).then(function (nonce) { return post(API + "ticket", { salt: ch.salt, nonce: nonce }); });
    }).then(function (res) {
      if (res.status !== "ticket") return Promise.reject(res.status);
      try { sessionStorage.setItem(TKKEY, JSON.stringify({ ticket: res.ticket, exp: Date.now() + res.ttl * 1000 })); } catch (e) { /* onglet sans stockage : ticket refait à chaque page */ }
      return res.ticket;
    });
    pending.then(function () { pending = null; }, function () { pending = null; });
    return pending;
  }
  function dropTicket() { try { sessionStorage.removeItem(TKKEY); } catch (e) { /* rien à effacer */ } }
  function ask(payload, retried) {
    return getTicket(retried).then(function (t) {
      payload.ticket = t;
      return post(API + "ask", payload);
    }, function (st) { return { status: typeof st === "string" ? st : "unavailable" }; }).then(function (res) {
      if (res.status === "ticket" && !retried) { dropTicket(); return ask(payload, true); }
      return res.status === "ticket" ? { status: "unavailable" } : res;
    });
  }
  function accepted() { try { return localStorage.getItem(OKKEY) === "1"; } catch (e) { return false; } }
  function refresh() {
    var ok = accepted();
    notice.hidden = ok; form.hidden = !ok; log.hidden = !ok;
  }
  function open() {
    panel.hidden = false; fab.setAttribute("aria-expanded", "true"); refresh();
    if (accepted()) getTicket(false).catch(function () { /* refait au moment d'envoyer */ });
    (accepted() ? ta : okBtn).focus();
  }
  function shut() { panel.hidden = true; fab.setAttribute("aria-expanded", "false"); fab.focus(); }
  fab.addEventListener("click", function () { panel.hidden ? open() : shut(); });
  close.addEventListener("click", shut);
  panel.addEventListener("keydown", function (e) { if (e.key === "Escape") shut(); });
  okBtn.addEventListener("click", function () {
    try { localStorage.setItem(OKKEY, "1"); } catch (e) { /* stockage indisponible : on garde l'accord pour cette page */ }
    notice.hidden = true; form.hidden = false; log.hidden = false; ta.focus();
    getTicket(false).catch(function () { /* refait au moment d'envoyer */ });
    if (!log.firstChild) say("note", C.basic ? L("Posez votre question sur l'IA, avec vos mots. L'assistant connaît les six étapes du parcours découverte et répond simplement.", "Ask your question about AI, in your own words. The assistant knows the six steps of the discovery path and answers simply.") : L("Posez votre question sur l'IA ou sur ce que vous êtes en train de lire. L'assistant connaît le contenu des onze modules.",
      "Ask your question about AI or about what you are reading. The assistant knows the content of the eleven modules."));
  });
  ta.addEventListener("input", function () { count.textContent = ta.value.length + " / " + MAXQ; });
  ta.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit ? form.requestSubmit() : submit(e); }
  });

  // Affichage : texte seulement (aucun HTML venant du serveur), gras **...** et listes simples
  function rich(parent, text) {
    text.split(/\n+/).forEach(function (line) {
      if (!line.trim()) return;
      var p = el("p");
      line.split(/(\*\*[^*]+\*\*)/).forEach(function (part) {
        if (/^\*\*[^*]+\*\*$/.test(part)) p.appendChild(el("b", null, part.slice(2, -2)));
        else p.appendChild(document.createTextNode(part.replace(/\*\*/g, "")));
      });
      parent.appendChild(p);
    });
  }
  function say(kind, text) {
    var b = el("div", "assist-msg assist-" + kind);
    if (kind === "bot") rich(b, text); else b.appendChild(el("p", null, text));
    log.appendChild(b);
    log.scrollTop = log.scrollHeight;
    return b;
  }

  var MSG = {
    sensitive: L("Le filtre local a jugé votre question sensible (données personnelles, de santé ou confidentielles, ou tentative de détourner l'assistant). Elle n'a pas été transmise au modèle d'IA. Reformulez-la de façon générale, sans détail personnel.",
      "The local filter judged your question sensitive (personal, health or confidential data, or an attempt to divert the assistant). It was not passed on to the AI model. Rephrase it in general terms, without personal details."),
    unsafe: L("Le filtre de sécurité a refusé cette question.", "The safety filter refused this question."),
    rate: L("Vous avez posé beaucoup de questions en peu de temps : patientez une minute.", "You have asked many questions in a short time: please wait a minute."),
    busy: L("L'assistant est très sollicité : réessayez dans un instant.", "The assistant is very busy: try again in a moment."),
    unavailable: L("L'assistant est momentanément indisponible. Le parcours, lui, reste entièrement utilisable.", "The assistant is temporarily unavailable. The course itself remains fully usable."),
    invalid: L("Question trop courte ou trop longue (" + MAXQ + " caractères au plus).", "Question too short or too long (" + MAXQ + " characters at most).")
  };

  function submit(e) {
    if (e) e.preventDefault();
    if (busy) return;
    var q = ta.value.trim();
    if (q.length < 3) return;
    say("me", q);
    var hit = piiFound(q);
    if (hit) {
      say("warn", L("Votre question semble contenir " + hit[2] + ". Elle n'a pas quitté votre navigateur : reformulez-la sans cette information.",
        "Your question seems to contain " + hit[2] + ". It has not left your browser: rephrase it without this information."));
      return;
    }
    ta.value = ""; count.textContent = "0 / " + MAXQ;
    busy = true; send.disabled = true;
    var wait = say("wait", L("Recherche dans le parcours, contrôle de confidentialité, puis réponse : comptez une dizaine de secondes.",
      "Searching the course, confidentiality check, then the answer: allow about ten seconds."));
    ask({ q: q, lang: C.lang, level: C.basic ? "b" : C.level(), module: MODULE, page: pageTitle(), history: history }, false).then(function (res) {
      log.removeChild(wait);
      busy = false; send.disabled = false;
      if (res.status === "ok") {
        var b = say("bot", res.answer);
        b.appendChild(el("p", "assist-meta", L("Contrôle local : aucune donnée sensible détectée. Réponse générée par une IA, à vérifier dans le parcours.",
          "Local check: no sensitive data detected. AI-generated answer, to be checked in the course.")));
        if (res.sources && res.sources.length) {
          var s = el("p", "assist-src", L("Sources : ", "Sources: "));
          res.sources.forEach(function (src, i) {
            var a = el("a", null, (src.module === "about" ? "" : (/^d\d$/.test(src.module) ? L("étape ", "step ") + src.module.slice(1) : src.module) + L(" : ", ": ")) + src.title);
            a.href = src.url;
            if (i) s.appendChild(document.createTextNode(L(" ; ", "; ")));
            s.appendChild(a);
          });
          b.appendChild(s);
        }
        history = [{ q: q, a: res.answer }];
      } else if (res.status === "pii") {
        say("warn", L("Votre question semble contenir " + kindLabel(res.kind) + ". Notre serveur l'a refusée avant tout envoi : reformulez-la sans cette information.",
          "Your question seems to contain " + kindLabel(res.kind) + ". Our server refused it before sending anything on: rephrase it without this information."));
      } else {
        say("warn", MSG[res.status] || MSG.unavailable);
      }
      ta.focus();
    });
  }
  form.addEventListener("submit", submit);
})();
