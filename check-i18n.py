#!/usr/bin/env python3
"""Contrôle avant déploiement de la version anglaise (pages sous en/, mêmes noms de fichiers).

Pour chaque page traduite, la structure doit être identique à la page française :
  identifiants (démos, ancres), sections h2, questions de quiz et bonnes réponses,
  blocs réservés à un niveau (lvl-e, lvl-a), encarts « pour aller plus loin », scripts chargés.
Contrôle aussi la typographie dans les deux langues : ni tiret cadratin ou demi-cadratin,
ni points de suspension, ni point médian en séparateur (admis comme multiplication dans une formule).
Les textes affichés par le JavaScript (assets/js) sont contrôlés de la même façon.
Version : la première entrée de l'historique (a-propos.html, FR et EN) doit porter le numéro
VERSION de assets/js/common.js, et les deux historiques doivent lister les mêmes versions.
Sortie non nulle en cas d'écart."""
import re, sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent
BAD = {"—": "tiret cadratin", "–": "tiret demi-cadratin", "…": "points de suspension"}

class Shape(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids, self.h2, self.answers, self.scripts = [], 0, [], []
        self.cls = {"lvl-e": 0, "lvl-a": 0, "deeper": 0, "q": 0, "opt": 0, "health": 0, "chg": 0}
        self.text, self.math, self.versions = [], 0, []
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        # Le texte des formules (p.formula) n'est pas contrôlé : « η · ∂E/∂w » y est une multiplication
        if self.math or "formula" in (a.get("class") or "").split(): self.math += 1
        if "id" in a: self.ids.append(a["id"])
        if tag == "h2": self.h2 += 1
        if tag == "script" and "src" in a: self.scripts.append(a["src"].split("/")[-1])
        for c in (a.get("class") or "").split():
            if c in self.cls: self.cls[c] += 1
        if "data-answer" in a: self.answers.append(a["data-answer"])
        if "data-version" in a: self.versions.append(a["data-version"])
    def handle_endtag(self, tag):
        if self.math: self.math -= 1
    def handle_data(self, d):
        if not self.math: self.text.append(d)

def shape(p):
    s = Shape(); s.feed(p.read_text(encoding="utf-8")); return s

def typo(p, s):
    errs = []
    txt = "".join(s.text)
    for ch, name in BAD.items():
        if ch in txt: errs.append("%s : %s" % (p.relative_to(ROOT), name))
    if re.search(r"[A-Za-zÀ-ÿ]\.\.\.", txt): errs.append("%s : « ... »" % p.relative_to(ROOT))
    # Point médian : admis comme signe de multiplication dans une formule (w₁·x₁), pas comme séparateur
    if re.search(r"\s·|·\s", txt): errs.append("%s : point médian" % p.relative_to(ROOT))
    return errs

errors = []
pages = sorted((ROOT / "en").rglob("*.html"))
for en in pages:
    rel = en.relative_to(ROOT / "en")
    fr = ROOT / rel
    if not fr.exists():
        errors.append("en/%s : pas de page française correspondante" % rel); continue
    a, b = shape(fr), shape(en)
    for name, x, y in [("identifiants", a.ids, b.ids), ("sections h2", a.h2, b.h2), ("bonnes réponses", a.answers, b.answers),
                       ("blocs par niveau et quiz", a.cls, b.cls), ("scripts", a.scripts, b.scripts), ("versions", a.versions, b.versions)]:
        if x != y: errors.append("en/%s : %s différents\n    fr : %s\n    en : %s" % (rel, name, x, y))
    errors += typo(en, b)
    errors += typo(fr, a)
# Parcours découverte (niveau basique) : en français seulement pour l'instant, typographie contrôlée aussi
for p in sorted((ROOT / "decouverte").glob("*.html")):
    errors += typo(p, shape(p))
for js in sorted((ROOT / "assets" / "js").glob("*.js")):
    lits = "\n".join(re.findall(r'"((?:[^"\\\n]|\\.)*)"', js.read_text(encoding="utf-8")))
    for ch, name in BAD.items():
        if ch in lits: errors.append("%s : %s dans un texte" % (js.relative_to(ROOT), name))
    if re.search(r"[A-Za-zÀ-ÿ]\.\.\.", lits): errors.append("%s : « ... » dans un texte" % js.relative_to(ROOT))
m = re.search(r'var VERSION = "([^"]+)"', (ROOT / "assets/js/common.js").read_text(encoding="utf-8"))
if not m: errors.append("assets/js/common.js : VERSION introuvable")
else:
    for p in (ROOT / "a-propos.html", ROOT / "en/a-propos.html"):
        v = shape(p).versions if p.exists() else []
        if not v or v[0] != m.group(1):
            errors.append("%s : dernière version %s, VERSION = %s" % (p.relative_to(ROOT), v[0] if v else "absente", m.group(1)))
print("Pages anglaises contrôlées : %d" % len(pages))
if errors:
    print("\n".join(errors)); sys.exit(1)
print("Parité FR/EN, typographie et version %s : OK" % m.group(1))
