#!/usr/bin/env python3
"""Construit une copie du site prête à servir, par exemple sur un intranet.

Les sources ne sont jamais modifiées : tout se fait dans le dossier de sortie.

  python3 -I tools/build.py <dossier de sortie> [options]

Options :
  --base-url URL    adresse publique du site (ex. https://intranet.exemple.fr/ia/), utilisée pour
                    les liens de partage et de langue ; sans elle, ces balises sont retirées
  --no-assistant    version sans assistant IA : ni bouton, ni appel à un serveur, et les textes
                    qui le mentionnent sont adaptés
  --noindex         demande aux moteurs de recherche de ne pas indexer le site (robots.txt)
  --compress        ajoute les fichiers précompressés .gz (et .br si la commande brotli existe)
  --reference       site de référence (ai-course.homelci.fr) : pied de page et textes d'origine

Hors site de référence, le pied de page cite le projet d'origine et son auteur, comme le demande
la licence (fichier NOTICE), et les fichiers de licence sont joints au site.
"""
import argparse
import gzip
import hashlib
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REF_URL = "https://ai-course.homelci.fr/"
PROJECT = "https://github.com/oleuci/comprendre-l-ia"
SITE_FILES = ["index.html", "a-propos.html", "robots.txt", "modules", "decouverte", "assets", "en"]
LICENSE_FILES = ["LICENSE", "LICENSE-CONTENT", "NOTICE"]


def sub(text, old, new, path, count=1):
    """Remplacement exact, vérifié : si le texte d'origine a changé, la construction s'arrête."""
    n = text.count(old)
    if n != count:
        sys.exit("build : texte attendu %d fois, trouvé %d fois dans %s :\n  %s" % (count, n, path, old[:120]))
    return text.replace(old, new)


def footer(html, en):
    m = re.search(r'(designed and hosted by|conçu et hébergé par) <a href="https://cv\.homelci\.fr"[^>]*>olivier\.leuci</a>', html)
    if not m:
        return html
    credit = ('based on <a href="%s" target="_blank" rel="noopener">Understanding AI</a>, by Olivier Leuci' if en
              else "d'après <a href=\"%s\" target=\"_blank\" rel=\"noopener\">Comprendre l'IA</a>, d'Olivier Leuci") % PROJECT
    html = html.replace(m.group(0), credit)
    return html.replace("homelci/comprendre-l-ia<br>", "comprendre-l-ia<br>").replace("homelci/understanding-ai<br>", "understanding-ai<br>")


def no_assistant(html, rel, en):
    html = re.sub(r'\n<script src="[^"]*assistant\.js"></script>', "", html)
    if rel in ("index.html", "en/index.html"):
        html = sub(html, (" Only the assistant, if you open it, sends your question to our server, after a confidentiality check: "
                          '<a href="a-propos.html#assistant">see how</a>.') if en else
                   (" Seul l'assistant, si vous l'ouvrez, envoie votre question à notre serveur, après un contrôle de confidentialité : "
                    '<a href="a-propos.html#assistant">voir comment</a>.'), "", rel)
    if rel in ("a-propos.html", "en/a-propos.html"):
        html = sub(html, ('; only the assistant, if you use it, sends your question to our server (<a href="#assistant">section 5</a>).') if en else
                   (' ; seul l\'assistant, si vous l\'utilisez, envoie votre question à notre serveur (<a href="#assistant">section 5</a>).'), ".", rel)
        start, end = html.find('    <h2 id="assistant">'), html.find('    <h2 id="historique">')
        if start < 0 or end < start:
            sys.exit("build : section assistant introuvable dans " + rel)
        html = html[:start] + html[end:]
        html = sub(html, '<h2 id="historique">6. ', '<h2 id="historique">5. ', rel)
    return html


def assistant_elsewhere(html, rel, en):
    """Avec assistant, hors site de référence : le chemin d'une question dépend de l'organisation qui
    l'exploite, la description du site de référence ne s'applique pas."""
    if rel in ("index.html", "en/index.html"):
        html = sub(html, "sends your question to our server, after a confidentiality check" if en else
                   "envoie votre question à notre serveur, après un contrôle de confidentialité",
                   "sends your question to the server that hosts this site" if en else
                   "envoie votre question au serveur qui héberge ce site", rel)
    if rel in ("a-propos.html", "en/a-propos.html"):
        start = html.find('    <h2 id="assistant">')
        end = html.find('    <h2 id="historique">')
        h2end = html.find("\n", start)
        body = ("    <p>The &ldquo;A question?&rdquo; button, at the bottom right of every page, opens an assistant that answers questions about AI "
                "from the content of the course. It is the only part of the site that sends anything to a server, and only when you use it.</p>\n"
                "    <ol>\n"
                "      <li><b>In your browser</b>: if the question contains an identifier (email address, phone number, social security number, "
                "IBAN, card number, date of birth), it is refused and nothing is sent.</li>\n"
                "      <li><b>On the server</b> that hosts this site, the same check is made again, then the question is passed on with the course "
                "excerpts to the AI model chosen by the organisation that runs this site. Ask it which model is used and where.</li>\n"
                "    </ol>\n"
                "    <p>Do not write anything personal. Answers are generated by an AI and may contain errors: check them in the module cited.</p>\n\n"
                ) if en else (
                "    <p>Le bouton « Une question ? », en bas à droite de chaque page, ouvre un assistant qui répond aux questions sur l'IA "
                "à partir du contenu du parcours. C'est le seul élément du site qui envoie quelque chose à un serveur, et seulement si vous l'utilisez.</p>\n"
                "    <ol>\n"
                "      <li><b>Dans votre navigateur</b> : si la question contient un identifiant (adresse e-mail, téléphone, numéro de sécurité "
                "sociale, IBAN, numéro de carte, date de naissance), elle est refusée et rien n'est envoyé.</li>\n"
                "      <li><b>Sur le serveur</b> qui héberge ce site, le même contrôle est refait, puis la question part, avec les extraits du "
                "parcours, vers le modèle d'IA choisi par l'organisation qui exploite ce site. Elle peut vous dire lequel, et où il est hébergé.</li>\n"
                "    </ol>\n"
                "    <p>N'écrivez rien de personnel. Les réponses sont générées par une IA et peuvent contenir des erreurs : vérifiez-les dans le module cité.</p>\n\n")
        if start < 0 or end < start:
            sys.exit("build : section assistant introuvable dans " + rel)
        html = html[:h2end + 1] + body + html[end:]
    return html


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("out")
    ap.add_argument("--base-url")
    ap.add_argument("--no-assistant", action="store_true")
    ap.add_argument("--noindex", action="store_true")
    ap.add_argument("--compress", action="store_true")
    ap.add_argument("--reference", action="store_true")
    a = ap.parse_args()
    base = a.base_url
    if base and not base.endswith("/"):
        base += "/"

    out = Path(a.out)
    if out.exists():
        if not out.is_dir() or (any(out.iterdir()) and not (out / "index.html").exists()):
            sys.exit("build : %s existe et ne ressemble pas à une construction précédente, rien n'est écrasé" % out)
        shutil.rmtree(out)
    out.mkdir(parents=True)
    for name in SITE_FILES:
        src = ROOT / name
        (shutil.copytree if src.is_dir() else shutil.copy2)(src, out / name)
    for p in out.rglob(".DS_Store"):
        p.unlink()
    if not a.reference:
        for name in LICENSE_FILES:
            shutil.copy2(ROOT / name, out / name)
    if a.no_assistant:
        for name in ("assistant.js", "assistant-pow.js"):
            (out / "assets" / "js" / name).unlink()

    # Version des assets : empreinte de leur contenu, ajoutée à chaque lien (?v=) pour un cache long
    h = hashlib.sha1()
    for p in sorted((out / "assets").rglob("*")):
        if p.suffix in (".css", ".js", ".svg"):
            h.update(p.read_bytes())
    ver = h.hexdigest()[:10]

    for p in sorted(out.rglob("*.html")):
        rel = p.relative_to(out).as_posix()
        en = rel.startswith("en/")
        html = p.read_text(encoding="utf-8")
        if base:
            html = html.replace(REF_URL, base)
        else:
            html = re.sub(r'\n<meta property="og:(url|image)[^>]*>|\n<link rel="alternate" hreflang[^>]*>', "", html)
        if not a.reference:
            html = footer(html, en)
            html = no_assistant(html, rel, en) if a.no_assistant else assistant_elsewhere(html, rel, en)
        html = re.sub(r'((?:href|src)="[^"?]*\.(?:css|js|svg))"', r'\1?v=%s"' % ver, html)
        p.write_text(html, encoding="utf-8")

    if a.noindex:
        (out / "robots.txt").write_text("User-agent: *\nDisallow: /\n", encoding="utf-8")
    elif base:
        robots = (out / "robots.txt").read_text(encoding="utf-8")
        (out / "robots.txt").write_text(robots.replace(REF_URL, base), encoding="utf-8")

    if a.compress:
        brotli = shutil.which("brotli")
        for p in sorted(out.rglob("*")):
            if p.suffix in (".html", ".css", ".js", ".svg", ".txt"):
                data = p.read_bytes()
                with open(str(p) + ".gz", "wb") as f:
                    f.write(gzip.compress(data, 9, mtime=0))
                if brotli:
                    subprocess.run([brotli, "-q", "11", "-k", "-f", str(p)], check=True)
    print(ver)


if __name__ == "__main__":
    main()
