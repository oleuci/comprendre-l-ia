#!/usr/bin/env python3
"""Construit l'index de l'assistant : le texte du parcours découpé par section (h2).

Pour chaque page (FR et EN), chaque section donne une entrée avec son titre et son texte
aux deux niveaux : Essentiel (sans les blocs .lvl-a) et Approfondi (sans les blocs .lvl-e).
Les démos, les quiz, la navigation et les illustrations de terminal sont ignorés.
Usage : python3 -I assistant/build_index.py <racine du site> <fichier de sortie>
"""
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

VOID = {"br", "img", "input", "meta", "link", "hr", "source", "wbr", "area", "col", "embed", "track"}
SKIP_TAGS = {"script", "style", "nav", "header", "footer", "button", "svg", "noscript", "template"}
SKIP_CLASSES = {"quiz", "cli", "pager", "eyebrow", "crumb", "opts", "explain", "badge", "stats", "controls"}
BLOCK = {"p", "li", "h1", "h2", "h3", "h4", "div", "section", "tr", "td", "th", "figcaption", "blockquote", "dt", "dd", "summary"}


class Sections(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []          # (tag, skip, level) ; level : None, "e" ou "a"
        self.sections = []       # {"title": {"e": [], "a": []}, "text": {"e": [], "a": []}}
        self.in_h2 = False
        self.new_section("")

    def new_section(self, _):
        self.sections.append({"title": {"e": [], "a": []}, "text": {"e": [], "a": []}})

    def state(self):
        skip = any(s for _, s, _ in self.stack)
        lvl = None
        for _, _, l in self.stack:
            if l:
                lvl = l
        return skip, lvl

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        cls = set((a.get("class") or "").split())
        if tag == "h2" and not self.state()[0]:
            self.new_section("")
            self.in_h2 = True
        if tag in VOID:
            if tag == "br":
                self.emit("\n")
            return
        skip = tag in SKIP_TAGS or bool(cls & SKIP_CLASSES) or a.get("aria-hidden") == "true"
        # les encarts « pour aller plus loin » (details.deeper) sont masqués en Essentiel : niveau Approfondi
        lvl = "e" if "lvl-e" in cls else "a" if ("lvl-a" in cls or "deeper" in cls) else None
        self.stack.append((tag, skip, lvl))
        if tag in BLOCK:
            self.emit("\n")

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        # dépile jusqu'à la balise correspondante (HTML tolérant)
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                break
        if tag in BLOCK:
            self.emit("\n")
        if tag == "h2":
            self.in_h2 = False

    def emit(self, text):
        skip, lvl = self.state()
        if skip:
            return
        sec = self.sections[-1]
        bucket = sec["title"] if self.in_h2 else sec["text"]
        for l in ("e", "a"):
            if lvl in (None, l):
                bucket[l].append(text)

    def handle_data(self, data):
        self.emit(data)


def clean(parts):
    t = "".join(parts)
    t = re.sub(r"[ \t\r\f\v]+", " ", t)
    t = re.sub(r"\s*\n\s*", "\n", t)
    return t.strip()


def page_title(html):
    m = re.search(r"<h1[^>]*>(.*?)</h1>", html, re.S)
    t = re.sub(r"<[^>]+>", "", m.group(1)) if m else ""
    return t.replace("_", "").strip()


def build(root):
    root = Path(root)
    pages = []
    for lang, base in (("fr", root), ("en", root / "en")):
        for p in sorted((base / "modules").glob("*.html")):
            pages.append((lang, p, "/" + str(p.relative_to(root))))
        pages.append((lang, base / "a-propos.html", "/" + str((base / "a-propos.html").relative_to(root))))
    # Parcours découverte (niveau basique, FR et EN) : étapes 01 à 06, rangées sous les modules d1 à d6
    for lang, base in (("fr", root), ("en", root / "en")):
        for p in sorted((base / "decouverte").glob("0[1-6]-*.html")):
            pages.append((lang, p, "/" + str(p.relative_to(root))))
    out = []
    for lang, path, url in pages:
        html = path.read_text(encoding="utf-8")
        if "<main" not in html:          # pages de redirection
            continue
        m = re.match(r"(\d\d)-", path.name)
        basic = path.parent.name == "decouverte"
        module = ("d%d" % int(m.group(1))) if basic else m.group(1) if m else "about"
        ptitle = page_title(html)
        body = html[html.find("<main"):html.rfind("</main>")]
        parser = Sections()
        parser.feed(body)
        for sec in parser.sections:
            for l in (("e",) if basic else ("e", "a")):
                title = clean(sec["title"][l]) or ptitle
                for text in split(clean(sec["text"][l])):
                    out.append({"lang": lang, "lvl": "b" if basic else l, "module": module, "page": ptitle,
                                "url": url, "title": title, "text": text})
    return out


def split(text, size=1400):
    """Passages d'environ size caractères, coupés entre paragraphes (ou phrases si besoin)."""
    if len(text) < 40:
        return []
    paras, out, cur = text.split("\n"), [], ""
    for p in paras:
        while len(p) > size:                      # paragraphe trop long : coupe à une fin de phrase
            cut = p.rfind(". ", 0, size)
            cut = cut + 1 if cut > size // 2 else size
            paras_head, p = p[:cut].strip(), p[cut:].strip()
            if cur:
                out.append(cur); cur = ""
            out.append(paras_head)
        if cur and len(cur) + len(p) + 1 > size:
            out.append(cur); cur = p
        else:
            cur = (cur + "\n" + p) if cur else p
    if cur:
        out.append(cur)
    return [o for o in out if len(o) >= 40]


if __name__ == "__main__":
    data = build(sys.argv[1])
    Path(sys.argv[2]).write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    print("Index de l'assistant : %d passages, %d Ko" % (len(data), Path(sys.argv[2]).stat().st_size // 1024))
