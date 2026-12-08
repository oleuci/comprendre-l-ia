/* Formation IA : progression (localStorage) + quiz.
   Aucune donnée ne quitte le navigateur.
   Bilingue : la langue est celle de la page (<html lang>). Les pages anglaises sont sous /en/,
   avec les mêmes noms de fichiers ; niveau, thème et progression sont communs aux deux langues. */
(function () {
  "use strict";
  var KEY = "iacourse.progress.v1";
  var LANG = document.documentElement.lang === "en" ? "en" : "fr";
  function L(fr, en) { return LANG === "en" ? en : fr; }
  function num(x, d) { return x.toLocaleString(L("fr-FR", "en-US"), { maximumFractionDigits: d === undefined ? 1 : d }); }

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  }
  function save(p) {
    try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* navigation privée */ }
  }
  // Migration : l'ancien module 07 (santé) est devenu le module 08 lors de l'ajout du module « Les agents IA »
  // Puis le module 09 (organisation) est devenu le module 10 lors de l'ajout du module « Cloud, local, edge »
  (function migrate() {
    var p = load(), v = p._v || 0;
    if (v >= 3) return;
    if (v < 2 && p.m7) { p.m8 = p.m7; delete p.m7; }
    ["", "a"].forEach(function (s) { if (p["m9" + s]) { p["m10" + s] = p["m9" + s]; delete p["m9" + s]; } });
    p._v = 3;
    save(p);
  })();

  /* --- Démos en thème sombre ---
     Les démos dessinent avec la palette claire d'origine. En thème sombre, chaque couleur
     passée au canevas (fillStyle, strokeStyle) ou à un attribut SVG (fill, stroke) est
     traduite vers son équivalent sombre, et les schémas SVG écrits dans les pages aussi.
     Un changement de thème recharge la page pour redessiner les démos. */
  function isDark() {
    var t = document.documentElement.getAttribute("data-theme");
    if (t) return t === "dark";
    return !!(window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches);
  }
  var HEX = {
    "#17233b": "#f3eeff", "#4a5670": "#c9c1e6", "#5b6472": "#a79fc4", "#8a8f99": "#8c84ad",
    "#9aa3b5": "#6e6790", "#a9b0bd": "#6e6790", "#c9c2b3": "#3a3558", "#cfd3da": "#3a3558",
    "#e3ded3": "#2a2640", "#f6f3ec": "#16132a", "#f2efe7": "#16132a", "#ffffff": "#100e1a",
    "#d9663f": "#ff8a4c", "#a2421f": "#ff9f6e", "#0f7c78": "#3fc1b5", "#0b5a57": "#5bd6c9",
    "#8fd3cf": "#0b6b66", "#b8891c": "#e0b34a", "#5b7fa6": "#8fa4ff", "#8a5a9e": "#c07bff",
    "#7a5ba6": "#b48cff", "#5f8f3a": "#8fd16a", "#dcefed": "#13302d", "#e9a37f": "#a65a36",
    "#f6e3a8": "#4a3c14", "#fbe6dd": "#2a1a14", "#e4ecf5": "#161b33", "#efe7d0": "#2e2816",
    "#ece6f4": "#241c3a", "#c9d3e3": "#28304d", "#7a5a10": "#e0b34a", "#5d4486": "#c9a8ff",
    "#3d5f85": "#a9bcff"
  };
  var TRIP = {
    "23,35,59": "243,238,255", "217,102,63": "255,138,76", "15,124,120": "63,193,181",
    "91,127,166": "143,164,255", "255,255,255": "16,14,26", "125,96,60": "200,170,120"
  };
  function tr(v) {
    if (typeof v !== "string") return v;
    var k = v.trim().toLowerCase();
    if (k === "white") k = "#ffffff";
    if (/^#[0-9a-f]{3}$/.test(k)) k = "#" + k[1] + k[1] + k[2] + k[2] + k[3] + k[3];
    if (HEX[k]) return HEX[k];
    var m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(,[^)]*)?\)$/.exec(k);
    if (m) {
      var t = TRIP[m[1] + "," + m[2] + "," + m[3]];
      if (t) return (m[4] ? "rgba(" : "rgb(") + t + (m[4] || "") + ")";
    }
    return v;
  }
  var DARK = isDark();
  if (DARK) {
    ["fillStyle", "strokeStyle", "shadowColor"].forEach(function (prop) {
      var d = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, prop);
      if (!d || !d.set) return;
      Object.defineProperty(CanvasRenderingContext2D.prototype, prop, {
        configurable: true, enumerable: d.enumerable, get: d.get,
        set: function (v) { d.set.call(this, tr(v)); }
      });
    });
    var setAttr = Element.prototype.setAttribute;
    Element.prototype.setAttribute = function (name, value) {
      if (this instanceof SVGElement && (name === "fill" || name === "stroke" || name === "stop-color")) value = tr(value);
      return setAttr.call(this, name, value);
    };
    document.querySelectorAll("main svg [fill], main svg [stroke], main svg[fill], main svg[stroke]").forEach(function (el) {
      ["fill", "stroke"].forEach(function (a) { var v = el.getAttribute(a); if (v) el.setAttribute(a, v); });
    });
  }
  function themeChanged() {
    if (isDark() !== DARK && document.querySelector("main canvas, main svg")) location.reload();
  }
  if (window.matchMedia) {
    var mq = matchMedia("(prefers-color-scheme: dark)");
    if (mq.addEventListener) mq.addEventListener("change", themeChanged);
  }

  /* --- Niveau du parcours : "e" (Essentiel) ou "a" (Approfondi) --- */
  var LKEY = "iacourse.level.v1";
  function level() { return document.documentElement.getAttribute("data-level") === "a" ? "a" : "e"; }
  function levelChosen() { try { return !!localStorage.getItem(LKEY); } catch (e) { return false; } }
  function setLevel(l, target) {
    try { localStorage.setItem(LKEY, l === "a" ? "a" : "e"); } catch (e) { /* navigation privée */ }
    if (target && target.charAt(0) !== "#") { location.href = target; return; }
    if (target) history.replaceState(null, "", target);
    location.reload();
  }
  // Clé de progression : m3 pour le niveau Essentiel, m3a pour le niveau Approfondi
  function key(id, l) { return id + ((l || level()) === "a" ? "a" : ""); }
  var LNAME = L({ e: "Essentiel", a: "Approfondi" }, { e: "Essentials", a: "In depth" });

  window.IACourse = {
    markDone: function (id, score) {
      var p = load();
      p[key(id)] = { done: true, score: score, at: new Date().toISOString().slice(0, 10) };
      save(p);
    },
    progress: load,
    level: level,
    levelChosen: levelChosen,
    setLevel: setLevel,
    key: key,
    levelName: function (l) { return LNAME[l || level()]; },
    dark: function () { return DARK; },
    color: tr,
    lang: LANG,
    L: L,
    num: num
  };

  var brand = document.querySelector(".brand");
  var ROOT = brand ? brand.getAttribute("href") : "./";

  /* --- Langues : chemin de la page par rapport à la racine du site, page équivalente dans l'autre langue ---
     Pages déjà traduites en anglais. Tant que la traduction n'est pas complète, le sélecteur n'apparaît
     que sur ces pages, et les liens des pages anglaises vers une page non traduite mènent à la version française. */
  var EN_PAGES = ["", "index.html", "modules/01-histoire.html", "modules/02-donnees.html", "modules/03-neurone.html", "modules/04-reseaux.html", "modules/05-architectures.html", "modules/06-llm.html", "modules/07-agents.html", "modules/08-ethique.html", "modules/09-cloud-edge.html", "modules/10-organisation.html", "modules/11-defaut.html", "a-propos.html",
                  "decouverte/", "decouverte/index.html", "decouverte/01-quotidien.html", "decouverte/02-exemples.html", "decouverte/03-chatgpt.html",
                  "decouverte/04-demander.html", "decouverte/05-precautions.html", "decouverte/06-vous.html", "decouverte/fiches.html"];
  var SITE = new URL(LANG === "en" ? ROOT + "../" : ROOT, location.href).pathname;
  window.IACourse.site = SITE;     // racine du site (le site peut être servi dans un sous-dossier)
  function relOf(path) { return path.indexOf(SITE) === 0 ? path.slice(SITE.length).replace(/^en\//, "") : null; }
  var REL = relOf(location.pathname);
  function hasEn(rel) { return EN_PAGES.indexOf(rel) >= 0; }
  /* Parcours découverte (niveau basique) : pages sous decouverte/ et en/decouverte/. Le choix « basique » du sélecteur
     apparaît sur toutes les pages (BASIC_LIVE = true) ; avec false, seulement sur ses propres pages. */
  var ONBASIC = REL !== null && REL.indexOf("decouverte/") === 0, BASIC_LIVE = true;
  window.IACourse.basic = ONBASIC;
  if (LANG === "en") {
    document.querySelectorAll("a[href]").forEach(function (a) {
      var u = new URL(a.getAttribute("href"), location.href);
      if (u.origin !== location.origin || u.pathname.indexOf(SITE + "en/") !== 0) return;
      var rel = relOf(u.pathname);
      if (rel === null || hasEn(rel)) return;
      a.setAttribute("href", SITE + rel + u.hash);
      a.setAttribute("hreflang", "fr");
      a.title = "Not translated yet: opens the French version";
    });
  }

  /* --- Version du parcours : pastille dans l'en-tête, lien en pied de page, point « nouveau » ---
     Le numéro n'est écrit qu'ici ; check-i18n.py vérifie qu'il correspond à la dernière entrée de
     l'historique (a-propos.html, en français et en anglais). Le point orange s'allume pour un visiteur
     qui a déjà vu une version précédente, jusqu'à ce qu'il ouvre la page « À propos ». Tout reste
     dans le navigateur (localStorage). */
  var VERSION = "0.13.0", VKEY = "iacourse.seen.v1";
  (function versionBadge() {
    var about = ROOT + "a-propos.html#v" + VERSION, onAbout = REL === "a-propos.html", seen = null;
    try { seen = localStorage.getItem(VKEY); } catch (e) { /* navigation privée */ }
    var fresh = seen !== null && seen !== VERSION && !onAbout;
    try { if (seen === null || onAbout) localStorage.setItem(VKEY, VERSION); } catch (e) { /* navigation privée */ }
    var box = document.querySelector("header.topbar .brandbox");
    if (box) {
      var b = document.createElement("a");
      b.className = "verbadge" + (fresh ? " new" : ""); b.href = about; b.textContent = "v" + VERSION;
      b.title = fresh ? L("Nouvelle version " + VERSION + " : voir les nouveautés", "New version " + VERSION + ": see what's new")
                      : L("Version " + VERSION + " : à propos et historique des versions", "Version " + VERSION + ": about and version history");
      b.setAttribute("aria-label", b.title);
      box.appendChild(b);
    }
    var foot = document.querySelector("footer.site .wrap");
    if (foot && foot.firstChild && foot.firstChild.nodeType === 3) {
      var f = document.createElement("a");
      f.href = about; f.textContent = "v" + VERSION; f.title = L("À propos et historique des versions", "About and version history");
      foot.insertBefore(f, foot.firstChild.nextSibling);
      foot.insertBefore(document.createTextNode(" "), f);
    }
  })();

  /* --- Outils de l'en-tête : thème (auto, clair, sombre) et niveau --- */
  var TKEY = "iacourse.theme.v1";
  var TNAME = L({ auto: "auto", light: "clair", dark: "sombre" }, { auto: "auto", light: "light", dark: "dark" });
  var TLONG = L({ auto: "automatique, suit le réglage du système", light: "clair", dark: "sombre" },
                { auto: "automatic, follows the system setting", light: "light", dark: "dark" });
  function theme() { try { var t = localStorage.getItem(TKEY); return t === "light" || t === "dark" ? t : "auto"; } catch (e) { return "auto"; } }
  (function headerTools() {
    var tools = document.querySelector("header.topbar .tools");
    if (!tools) return;
    var NS = "http://www.w3.org/2000/svg";
    var tb = document.createElement("button");
    tb.type = "button"; tb.className = "themebtn";
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 16 16"); svg.setAttribute("aria-hidden", "true");
    var c = document.createElementNS(NS, "circle");
    c.setAttribute("cx", "8"); c.setAttribute("cy", "8"); c.setAttribute("r", "6");
    c.setAttribute("fill", "none"); c.setAttribute("stroke", "currentColor"); c.setAttribute("stroke-width", "1.5");
    var half = document.createElementNS(NS, "path");
    half.setAttribute("d", "M8 2a6 6 0 0 1 0 12z"); half.setAttribute("fill", "currentColor");
    svg.appendChild(c); svg.appendChild(half);
    var lbl = document.createElement("span"); lbl.className = "lbl";
    tb.appendChild(svg); tb.appendChild(lbl);
    function paint() {
      var t = theme();
      lbl.textContent = TNAME[t];
      tb.setAttribute("aria-label", L("Thème : ", "Theme: ") + TLONG[t] + L(". Cliquer pour changer.", ". Click to change."));
      tb.title = L("Thème : ", "Theme: ") + TLONG[t];
    }
    tb.addEventListener("click", function () {
      var next = { auto: "light", light: "dark", dark: "auto" }[theme()];
      try { if (next === "auto") localStorage.removeItem(TKEY); else localStorage.setItem(TKEY, next); } catch (e) { /* navigation privée */ }
      if (next === "auto") document.documentElement.removeAttribute("data-theme");
      else document.documentElement.setAttribute("data-theme", next);
      paint();
      themeChanged();
    });
    paint();

    var seg = document.createElement("div");
    seg.className = "lvlseg"; seg.setAttribute("role", "group"); seg.setAttribute("aria-label", L("Niveau du parcours", "Course level"));
    var HOME = SITE + (LANG === "en" ? "en/" : "");
    if (BASIC_LIVE || ONBASIC) {
      var bb = document.createElement("a");
      bb.textContent = L("basique", "basic"); bb.href = HOME + "decouverte/";
      bb.title = L("Niveau Basique : le parcours découverte, en 6 étapes courtes", "Basic level: the discovery path, in 6 short steps");
      if (ONBASIC) bb.setAttribute("aria-current", "page");
      seg.appendChild(bb);
    }
    ["e", "a"].forEach(function (l) {
      var b = document.createElement("button");
      b.type = "button"; b.textContent = L(l === "e" ? "essentiel" : "approfondi", l === "e" ? "essentials" : "in-depth");
      b.title = L("Niveau ", "Level: ") + LNAME[l];
      b.setAttribute("aria-pressed", String(!ONBASIC && level() === l));
      b.addEventListener("click", function () {
        if (ONBASIC) setLevel(l, HOME + "#parcours");
        else if (level() !== l || !levelChosen()) setLevel(l);
      });
      seg.appendChild(b);
    });
    // Sélecteur de langue : la même page, au même endroit, dans l'autre langue
    if (REL !== null && hasEn(REL)) {
      var lg = document.createElement("div");
      lg.className = "lvlseg langseg"; lg.setAttribute("role", "group"); lg.setAttribute("aria-label", L("Langue", "Language"));
      [["fr", "Français"], ["en", "English"]].forEach(function (x) {
        var a = document.createElement("a");
        a.textContent = x[0]; a.lang = x[0]; a.hreflang = x[0]; a.title = x[1];
        a.href = (x[0] === "en" ? SITE + "en/" : SITE) + REL;
        if (x[0] === LANG) a.setAttribute("aria-current", "page");
        else a.addEventListener("click", function () { a.href = a.href.split("#")[0] + location.hash; });
        lg.appendChild(a);
      });
      tools.appendChild(lg);
    }
    tools.appendChild(tb); tools.appendChild(seg);
  })();

  /* --- Barre de lecture, sur les pages de module --- */
  (function readBar() {
    var top = document.querySelector("header.topbar");
    if (!top || !document.querySelector(".crumb b")) return;
    var bar = document.createElement("div"); bar.className = "readbar"; bar.setAttribute("aria-hidden", "true");
    var fill = document.createElement("i"); bar.appendChild(fill); top.appendChild(bar);
    function upd() {
      var max = document.documentElement.scrollHeight - innerHeight;
      fill.style.width = (max > 0 ? Math.min(100, Math.max(0, scrollY / max * 100)) : 0) + "%";
    }
    addEventListener("scroll", upd, { passive: true }); addEventListener("resize", upd); upd();
  })();

  /* --- Accueil : progression façon entraînement (epoch n/11), arborescence et bouton de reprise --- */
  (function homeProgress() {
    var ep = document.getElementById("epochs");
    if (!ep) return;
    var p = load(), done = 0, sum = 0, cnt = 0, next = null, ids = [];
    for (var i = 1; i <= 11; i++) ids.push("m" + i);
    ids.forEach(function (id, i) {
      var st = p[key(id)];
      var li = document.querySelector('.tree li[data-m="' + id + '"]'), stEl = li && li.querySelector(".st");
      var card = document.querySelector('.mod[data-module="' + id + '"]');
      if (st && st.done) {
        done++;
        var m = /^(\d+)\/(\d+)$/.exec(st.score || "");
        if (m && +m[2] > 0) { sum += +m[1] / +m[2]; cnt++; }
        if (li) li.classList.add("done");
        if (stEl) stEl.textContent = "✓" + (st.score ? " " + st.score : "");
        if (card) card.classList.add("is-done");
      } else if (next === null) {
        next = i;
      }
    });
    if (next !== null) {
      var li = document.querySelector('.tree li[data-m="m' + (next + 1) + '"]');
      if (li) { li.classList.add("next"); li.querySelector(".st").textContent = done ? L("◀ à suivre", "◀ next") : L("◀ départ", "◀ start"); }
      var card = document.querySelector('.mod[data-module="m' + (next + 1) + '"]');
      if (card) card.classList.add("is-next");
    }
    var nn = ("0" + ((next === null ? 10 : next) + 1)).slice(-2);
    var res = document.getElementById("resume");
    if (res) {
      if (next === null) { res.firstChild.nodeValue = L("./revoir", "./review") + " --module 01 "; res.href = "modules/01-histoire.html"; }
      else {
        var a = document.querySelector('.tree li[data-m="m' + (next + 1) + '"] a');
        res.firstChild.nodeValue = (done ? L("./reprendre", "./resume") : L("./commencer", "./start")) + " --module " + nn + " ";
        if (a) res.href = a.getAttribute("href");
      }
    }
    var tc = document.getElementById("tree-count"); if (tc) tc.textContent = done + "/11";
    document.getElementById("ep-n").textContent = done + "/11";
    var bar = document.getElementById("ep-bar"); bar.textContent = "";
    function seg(cls, n) { if (n <= 0) return; var s = document.createElement("span"); s.className = cls; s.textContent = new Array(n + 1).join(cls === "d" ? "░" : "█"); bar.appendChild(s); }
    seg("g", done); seg("o", next === null ? 0 : 1); seg("d", 11 - done - (next === null ? 0 : 1));
    var loss = cnt ? 1 - sum / cnt : 1;
    document.getElementById("ep-loss").textContent = L(loss.toFixed(2).replace(".", ","), loss.toFixed(2));
    ep.setAttribute("aria-label", L(
      "Commande : python apprendre.py --epochs 11. Votre progression : " + done + " module" + (done > 1 ? "s" : "") + " terminé" + (done > 1 ? "s" : "") + " sur 11 au niveau " + LNAME[level()] + ".",
      "Command: python learn.py --epochs 11. Your progress: " + done + " module" + (done === 1 ? "" : "s") + " completed out of 11 at the " + LNAME[level()] + " level."));
  })();

  // Au niveau Approfondi, les encarts « Pour aller plus loin » sont ouverts d'office
  if (level() === "a") document.querySelectorAll("details.deeper").forEach(function (d) { d.open = true; });

  /* --- Badges « terminé » sur la page d'accueil, par niveau --- */
  document.querySelectorAll("[data-module]").forEach(function (card) {
    var id = card.getAttribute("data-module"), p = load(), meta = card.querySelector(".meta");
    if (!meta) return;
    ["a", "e"].forEach(function (l) {
      var st = p[key(id, l)];
      if (st && st.done) {
        var t = document.createElement("span");
        t.className = "tag done";
        t.textContent = "✓ " + LNAME[l].toLowerCase() + (st.score ? " " + st.score : "");
        meta.prepend(t);
      }
    });
  });

  /* --- Quiz : <section class="quiz" data-module="m1"> avec des .q[data-answer] --- */
  document.querySelectorAll(".quiz").forEach(function (quiz) {
    // Seules les questions du niveau en cours comptent ; elles sont renumérotées
    var other = level() === "a" ? "lvl-e" : "lvl-a";
    var qs = Array.prototype.filter.call(quiz.querySelectorAll(".q"), function (q) { return !q.classList.contains(other); });
    qs.forEach(function (q, n) {
      var p = q.querySelector("p"), t = p && p.firstChild;
      if (t && t.nodeType === 3) t.nodeValue = t.nodeValue.replace(/^\s*\d+\.\s*/, (n + 1) + ". ");
    });
    var answered = 0, good = 0;
    var result = quiz.querySelector(".quiz-result");
    qs.forEach(function (q) {
      var right = parseInt(q.getAttribute("data-answer"), 10);
      var opts = q.querySelectorAll("button.opt");
      var explain = q.querySelector(".explain");
      if (explain) explain.hidden = true;
      opts.forEach(function (b, i) {
        b.addEventListener("click", function () {
          opts.forEach(function (o) { o.disabled = true; });
          opts[right].classList.add("right");
          if (i === right) good++; else b.classList.add("wrong");
          answered++;
          if (explain) explain.hidden = false;
          if (answered === qs.length) {
            var score = good + "/" + qs.length;
            if (result) {
              result.textContent = L("Score : ", "Score: ") + score + (good === qs.length
                ? L(". Parfait, module validé au niveau " + LNAME[level()] + " !", ". Perfect, module completed at the " + LNAME[level()] + " level!")
                : L(". Module validé au niveau " + LNAME[level()] + ". Les explications ci-dessus valent la relecture.",
                    ". Module completed at the " + LNAME[level()] + " level. The explanations above are worth a second read."));
            }
            IACourse.markDone(quiz.getAttribute("data-module"), score);
          }
        });
      });
    });
  });
})();
