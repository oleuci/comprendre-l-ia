# Comprendre l'IA : parcours de formation

*Understanding AI: a free, bilingual (French and English) course on artificial intelligence, with interactive demos, quizzes, three levels and an optional AI assistant. A static site that runs on any web server, including an intranet. Content under CC BY 4.0, code under Apache 2.0: reuse it freely, crediting the original project and its author.*

Parcours de formation à l'intelligence artificielle : histoire, principes de l'apprentissage, réseaux de neurones, grands modèles de langage, agents, éthique et réglementation, IA cloud, locale et frugale, déploiement dans les organisations, esprit critique face aux réponses de l'IA, avec un focus santé. Chaque module dure de 15 minutes à une heure selon le niveau (environ 3 h 45 en tout pour l'Essentiel, 6 h pour l'Approfondi), comporte des démonstrations interactives et se termine par un quiz.

**Deux niveaux** : *Essentiel* (idées clés, sans formules) et *Approfondi* (mécanismes, formules, familles de modèles moins connues, références). Un questionnaire d'orientation sur la page d'accueil conseille un niveau ; on en change à tout moment par le bandeau sous l'en-tête, et le niveau Approfondi reste ouvert à tous après l'Essentiel. Les quiz ne comptent que les questions du niveau en cours, et la progression est enregistrée par niveau (`m3` pour l'Essentiel, `m3a` pour l'Approfondi). Le détail est dans la section « Les niveaux Essentiel et Approfondi » ci-dessous. Un troisième niveau, **Basique**, est un parcours court à part : voir « Le parcours découverte ». Le questionnaire y renvoie d'emblée (phrase d'aiguillage en tête) et le conseille quand trois signes se cumulent : attente « l'essentiel », formule décourageante, aucune bonne réponse aux trois questions de connaissance.

En ligne : https://ai-course.homelci.fr

## Licence et attribution

Projet personnel d'Olivier Leuci, libre de réutilisation, y compris commerciale, à une condition : **citer le projet d'origine et son auteur**.

- Contenu pédagogique (textes, exercices, quiz, fiches animateur, images) : [CC BY 4.0](LICENSE-CONTENT).
- Code (JavaScript, CSS, Python, shell) : [Apache 2.0](LICENSE).
- Polices Martian Mono et Inter Tight : [SIL Open Font License 1.1](assets/fonts/OFL.txt).

Mention à reprendre (voir [NOTICE](NOTICE)) : « D'après Comprendre l'IA, d'Olivier Leuci (https://github.com/oleuci/comprendre-l-ia) », en indiquant si des modifications ont été faites. `tools/build.py` l'ajoute d'office au pied de chaque page.

## Installer sur un intranet

Le site est statique : il suffit de servir un dossier. L'assistant IA est optionnel.

```bash
# Version sans assistant : aucun appel à un serveur, rien d'autre à installer
python3 -I tools/build.py dist --no-assistant --base-url https://intranet.exemple.fr/ia/ --noindex

# Version avec assistant : il faut aussi le service assistant/server.py (voir plus bas)
python3 -I tools/build.py dist --base-url https://intranet.exemple.fr/ia/ --noindex
```

- Le dossier `dist` se dépose tel quel sur nginx, Apache ou IIS, à la racine ou dans un sous-dossier. Python 3 suffit pour le construire, sans dépendance.
- `--base-url` sert aux liens de partage et de langue ; sans elle, ces balises sont retirées. `--noindex` ferme le site aux moteurs de recherche. `--compress` ajoute des fichiers `.gz` (et `.br` si `brotli` est installé), utiles avec nginx `gzip_static`.
- Sans assistant, le bouton « Une question ? » disparaît, et les textes qui le mentionnent (accueil, page À propos) sont adaptés.
- Avec assistant, la page À propos décrit un chemin générique : la question part vers le modèle choisi par l'organisation, qui doit pouvoir dire lequel et où il est hébergé.
- Exemples prêts à adapter : [docs/nginx-intranet.conf.example](docs/nginx-intranet.conf.example), [docs/comprendre-l-ia-assistant.service.example](docs/comprendre-l-ia-assistant.service.example). Avec une politique de sécurité de contenu stricte (`default-src 'self'`), tout fonctionne : aucun script inline.

**Réserver l'accès aux agents (Active Directory)**

Le site ne gère ni comptes ni mots de passe : l'authentification se fait en amont, par le serveur web ou le proxy de l'intranet, sans modifier le site.

- IIS : authentification Windows (Kerberos) sur le dossier du site.
- Apache : `mod_auth_gssapi` (Kerberos) ou `mod_authnz_ldap`.
- nginx : `auth_request` vers un proxy d'authentification (oauth2-proxy, Authelia) relié à l'annuaire ou à ADFS / Entra ID.

La progression des apprenants reste dans leur navigateur : rien n'est remonté à un serveur. Un suivi nominatif (qui a terminé quel module) relèverait d'une plateforme de formation (LMS) et d'un paquet SCORM ou cmi5, pas encore disponible.

## Modules

| # | Module | État |
|---|---|---|
| 01 | Une brève histoire de l'IA (frise interactive) | ✅ |
| 02 | Apprendre à partir de données (surapprentissage, k-moyennes) | ✅ |
| 03 | Le neurone artificiel (démo réglable + apprentissage ; seuil, sensibilité, spécificité ; en Approfondi : courbe ROC, valeur prédictive, calibration) | ✅ |
| 04 | Réseaux et descente de gradient (réseau multicouche, paysage d'erreur ; en Approfondi : rétropropagation pas à pas) | ✅ |
| 05 | Les grandes architectures (convolution, graphe d'établissements, attention ; en Approfondi : reservoir computing, SOM/GNG, calcul de l'attention pas à pas, familles récentes) | ✅ |
| 06 | Les grands modèles de langage (tokens, mini-modèle et réglages, RAG, prompt/RAG/fine-tuning) | ✅ |
| 07 | Les agents IA (boucle d'action, appel d'outils, MCP, niveaux d'autonomie, injection de consignes, garde-fous, démo simulée) | ✅ |
| 08 | Éthique et réglementation (principes éthiques et dilemmes multisectoriels, biais par sous-groupe, contrôle humain, RGPD, AI Act, cadre d'usage, focus santé : dispositifs médicaux, données de santé, évaluation clinique) | ✅ |
| 09 | Cloud, local, edge : la bonne taille (applications, API, local, edge ; mémoire et quantification ; petits modèles ; leviers d'efficacité qui se multiplient ; mesure de l'empreinte ; recherche ; RSE) | ✅ |
| 10 | Déployer l'IA dans l'organisation (gouvernance, contrats, cybersécurité, dimension humaine, propriété intellectuelle, cycle de vie, comité IA, grille projet, bilan) | ✅ |

## Les niveaux Essentiel et Approfondi

Chaque module a sa version **Essentiel**, écrite pour des non-informaticiens, et sa version **Approfondi**. Les deux suivent le même plan, avec les mêmes démos et les mêmes exercices ; l'Approfondi ajoute les mécanismes, les formules et les références.

**Règles d'écriture de l'Essentiel**

- Pas de formule, et pas de jargon sans explication : on remplace le terme technique par une image ou un mot courant (étages de neurones, réglages, carte du sens, randonneur dans le brouillard, examen à livre ouvert, bon de commande).
- Les références juridiques précises (numéros d'articles, annexes, organismes) restent dans l'Approfondi. L'Essentiel garde ce qui sert à décider et à agir : principes, réflexes, questions à poser, exercices.
- Les questions de quiz qui demandent du vocabulaire technique ont une variante Essentiel, avec la même bonne réponse.

**Ce qui change selon le niveau**

| # | Au niveau Essentiel | En plus au niveau Approfondi |
|---|---|---|
| 01 | Frise en mots simples (étages, réglages, carte du sens), Deep Blue sans les LSTM | Hopfield et Kohonen, reservoir computing, LSTM, perceptron et XOR |
| 02 | Classification et k-moyennes par l'exemple, démo comptée en « tours » | Validation, compromis biais-variance, termes k-means et itérations |
| 03 | Importance des critères et niveau d'exigence, seuil, sensibilité, spécificité | Poids, biais, taux d'apprentissage, prévalence et VPP, courbe ROC, calibration |
| 04 | Étages de neurones, réunion de concertation, randonneur dans le brouillard | Couches, gradient, époques et minimum local, rétropropagation pas à pas |
| 05 | Images, séquences, graphes et attention expliqués sans calcul | Calcul de convolution, calcul de l'attention, reservoir computing, SOM/GNG, pistes récentes |
| 06 | Tokens comme morceaux de texte, carte du sens, RAG comme examen à livre ouvert | Embeddings, top-k et top-p, tableau des réglages, comparatif prompt, RAG et fine-tuning |
| 07 | Appel d'outil comme bon de commande, actions de la démo écrites en clair | Demande structurée, protocole MCP, systèmes multi-agents, construction d'un agent |
| 08 | Repères éthiques résumés, RGPD, haut risque par l'exemple, focus santé (HDS, dispositifs médicaux) sans numéros de textes | Explicabilité (principe ajouté), lignes directrices UE, OCDE, UNESCO, annexes I et III, article 86, avis OMS et CCNE/CNPEN, TRIPOD+AI, calendrier d'application, textes de référence |
| 09 | Mémoire, petits modèles et leviers expliqués sans formule | Bande passante et tokens par seconde, mélange d'experts, distillation, BitNet, FrugalGPT, décodage spéculatif, AI Energy Score, AFNOR Spec 2314, modèles à espace d'états |
| 10 | Inventaire, attaques, dialogue social et suivi en mots simples | Registre RGPD, empoisonnement, obligations AI Act, journaux, ANSM, textes de référence |

**Écrire pour un seul niveau**

- Dans le HTML, `class="lvl-e"` ou `class="lvl-a"` réserve un élément à un niveau. Pour un mot ou une phrase, on place côte à côte `<span class="lvl-e">texte Essentiel</span><span class="lvl-a">texte Approfondi</span>`.
- Les encarts `details.deeper` sont masqués à l'Essentiel et ouverts d'office à l'Approfondi.
- Dans les scripts, le niveau se lit par `document.documentElement.getAttribute("data-level")` (`"a"` ou `"e"`). Les démos des modules 04, 06 et 07 et celle des k-moyennes s'en servent pour adapter leurs libellés et leurs indications.
- Cache navigateur : les pages HTML sont revalidées à chaque visite (`no-cache`), donc une mise à jour est vue tout de suite. Les CSS, JS et SVG sont appelés avec `?v=<empreinte>` (ajouté par `tools/build.py`) et gardés un an ; les polices trente jours.

## Le parcours découverte (niveau Basique)

Pour les personnes peu à l'aise avec le numérique, à qui le niveau Essentiel restait trop exigeant (retours des premiers testeurs). Parcours court à part, dans `decouverte/` (anglais dans `en/decouverte/`, mêmes noms de fichiers, même moteur bilingue) : six étapes d'environ 1 h 20 en tout, chacune avec un petit jeu accompagné pas à pas.

| Étape | Page | Jeu |
|---|---|---|
| 1. L'IA, vous l'utilisez déjà | `01-quotidien.html` | IA ou pas ? (huit objets du quotidien) |
| 2. Apprendre avec des exemples | `02-exemples.html` | Apprendre à reconnaître les pommes, piège des exemples tous rouges |
| 3. Comment ChatGPT écrit | `03-chatgpt.html` | Le mot suivant et ses chances, puis une réponse inventée (hallucination) |
| 4. Bien lui demander | `04-demander.html` | Une invitation construite brique par brique, puis une retouche |
| 5. Les précautions | `05-precautions.html` | Ce qu'on peut lui confier, puis vrai ou fabriqué par l'IA |
| 6. L'IA et vous | `06-vous.html` | Quiz final de cinq questions |

- Le guide (`assets/js/decouverte.js`) dit quoi faire, met en évidence l'endroit où cliquer et attend l'action. La progression est gardée dans le navigateur (`iacourse.decouverte.v1`). Le sommaire affiche les étapes faites et un message de fin.
- `decouverte/fiches.html` : une fiche animateur imprimable par étape (déroulé, questions au groupe, difficultés fréquentes).
- Le sujet reste l'IA : l'hygiène numérique générale (codes, mots de passe, arnaques classiques) relève d'autres formations.
- Le choix « basique » du sélecteur de niveau est un lien vers le parcours (`BASIC_LIVE` dans `common.js`). L'assistant y répond au niveau « b » : phrases très courtes, 80 mots au plus, étape citée (passages indexés sous `d1` à `d6`).

## Charte graphique « Console »

Le cours et le CV (cv.homelci.fr) partagent la même identité : une esthétique de terminal, sobre et lisible.

- **Polices** : Martian Mono pour les titres, repères, boutons et lignes de commande ; Inter Tight pour le texte courant. Les deux sont libres (licence OFL) et hébergées sur le site dans `assets/fonts/` (sous-ensemble latin, environ 70 Ko au total), sans appel à un service externe.
- **Couleurs** (sombre / clair) : orange `#FF8A4C` / `#C2501A` pour la direction et l'action en cours, violet `#C07BFF` / `#7B3FD6` pour l'IA et l'interactif, bleu `#8FA4FF` / `#3B55D9` pour la santé, vert `#5BD69A` / `#1E7A4A` pour ce qui est terminé. Fonds `#09080F` / `#FAF8FF`, texte `#F3EEFF` / `#141026`. Toutes les valeurs sont des variables CSS en tête de `site.css`.
- **Thème** : par défaut, le site suit le réglage clair ou sombre du système (`prefers-color-scheme`). Le bouton `◐` de l'en-tête permet de forcer clair ou sombre ; le choix est enregistré dans `localStorage` (`iacourse.theme.v1`) et appliqué par `level.js` avant l'affichage. Les démos dessinent avec leur palette claire d'origine ; en thème sombre, `common.js` traduit chaque couleur passée au canevas ou aux schémas SVG vers son équivalent sombre (table `HEX` et `TRIP`), et les cartes de chaleur choisissent leurs teintes selon `IACourse.dark()`. Une nouvelle couleur dans une démo doit donc être ajoutée à cette table. Changer de thème recharge les pages qui contiennent des démos, pour les redessiner.
- **Signature** : monogramme `ol_`, curseur `_` clignotant après le titre (en continu sur l'accueil, cinq fois sur les pages de module, jamais si le système demande de réduire les animations).
- **Une ligne de commande par page**, tapée sous le titre puis suivie de son résultat. Sur l'accueil, `python apprendre.py --epochs 11` affiche la progression réelle du lecteur (modules terminés, barre de 10 segments, « loss » égale à 1 moins le score moyen aux quiz). Pour les modules :

| Module | Commande |
|---|---|
| 01 | `git log --reverse --oneline ia/` |
| 02 | `head -n 3 logements.csv` |
| 03 | `python neurone.py --patient 042` |
| 04 | `python entrainer.py --epochs 50` |
| 05 | `ls architectures/` |
| 06 | `python predire.py "Le cœur pompe le"` |
| 07 | `agent --objectif "synthèse EI, semaine 48"` |
| 08 | `./mettre-en-service tri-candidatures` |
| 09 | `python taille.py --params 70e9 --bits 4` |
| 10 | `git push origin production` |

Pour ajouter une ligne : un bloc `<div class="cli">` sous le `<h1>`, avec la commande dans `<span class="cmd" style="--n:LONGUEUR">` (nombre de caractères, pour l'effet de frappe) et chaque ligne de résultat dans un `<div class="out">`.

## Principes techniques

- **Site statique, sans framework ni étape de build** : HTML, CSS et JavaScript simples.
- **Les démos s'exécutent dans le navigateur** : aucune ressource externe, aucun appel réseau, aucune donnée envoyée. La progression et les quiz sont enregistrés en `localStorage` sur l'appareil. Seul l'assistant (ci-dessous) appelle un serveur, et seulement quand le lecteur l'utilise.
- **Compatible avec une CSP stricte** (`default-src 'self'`) : aucun script inline, tous les scripts sont dans `assets/js/`.
- **Données entièrement fictives**, générées de façon reproductible dans le code des démos.

## Assistant du parcours (optionnel)

- **Interface** : `assets/js/assistant.js` (bouton « Une question ? » et panneau, sur toutes les pages). Avertissement à la première ouverture (accord en `localStorage`, clé `iacourse.assist.ok.v1`) ; la conversation n'est jamais stockée. Les appels vont vers `api/ask` et `api/ticket` sous la racine du site, même servi dans un sous-dossier.
- **Service** : `assistant/server.py`, Python 3 standard, aucune dépendance, écoute `127.0.0.1:8090` derrière le serveur web. Il appelle un point d'accès compatible OpenAI (`chat/completions`). Configuration par variables d'environnement, décrite en tête du fichier : `AIC_BROKER` (URL) et `AIC_ORIGIN` (origine exacte du site) sont obligatoires ; jeton dans `broker.token` ou `AIC_TOKEN` ; mTLS en option (`broker-client.crt` et `.key`). Le service répond toujours en HTTP 200, les refus étant des statuts JSON.
- **Index** : `assistant/build_index.py` découpe les pages FR et EN par section, aux deux niveaux, ainsi que les six étapes du parcours découverte en FR et EN (niveau « b »), en passages d'environ 1 400 caractères. Les encarts `details.deeper` sont rangés au niveau Approfondi seulement (ils sont masqués en Essentiel) : l'assistant ne s'en sert pas pour un apprenant Essentiel ou Basique.
- **Chemin d'une question** : (1) identifiants nets refusés dans le navigateur et à nouveau sur le serveur (e-mail, téléphone, NIR, IBAN, carte, date de naissance) ; (2) recherche des passages (BM25, module en cours favorisé) ; (3) appel au point d'accès, les extraits du parcours étant dans le message système et le niveau de l'apprenant dans la consigne.
- **Sur le site de référence**, le point d'accès est un broker LLM (mTLS, jeton révocable, plafonds, arrêt d'urgence) dont la gate de confidentialité fait classer chaque question par un petit modèle local et refuse les données personnelles ou de santé ; seules les questions générales partent vers DeepSeek V4.1 Flash, exécuté dans l'Union européenne par OVHcloud. Pour un intranet, passez de même par une passerelle de l'organisation plutôt que d'appeler un modèle directement : le filtre local du service ne repère que les identifiants nets.
- **Rien n'est conservé** : pas de journal de requêtes dans le service, compteurs de débit en mémoire.
- **Anti-robots** (sans captcha tiers, pour garder la CSP `'self'`) : `POST api/ticket` délivre un défi signé HMAC (sel horodaté, lié à l'empreinte de l'IP, 18 bits, réglable par `AIC_POW_BITS`) ; le navigateur le résout dans un Web Worker (`assets/js/assistant-pow.js`, environ 1 s) et l'échange contre un ticket valable 1 h pour 20 questions. `POST api/ask` exige ce ticket et un en-tête `Origin` égal à `AIC_ORIGIN`. C'est un ralentisseur, pas un mur : le plafond qui borne la dépense doit rester celui du point d'accès.
- **Plafonds du service** : 6 questions par minute et 60 par jour par visiteur, 25 par minute pour le site, 3 appels simultanés (constantes en tête de `server.py`). L'adresse du visiteur est lue dans l'en-tête `X-Client-IP` posé par le serveur web.

## Aperçu des liens partagés

- Chaque page porte une description (`<meta name="description">`) et les balises Open Graph et Twitter Card : titre, description, URL, image `assets/img/og-fr-3.png` ou `og-en-3.png` (1200 x 627, format attendu par LinkedIn ; gros caractères pour rester lisible une fois réduite dans le fil ; changer le nom du fichier à chaque nouvelle version, LinkedIn gardant les images en cache par adresse).
- L'image est dessinée sur un canvas avec les polices du site par `tools/og-card.html` : ouvrir la page via un petit serveur local à la racine du dépôt (`python3 -m http.server`, puis `/tools/og-card.html`), appeler `draw("fr")` ou `draw("en")` dans la console, puis enregistrer le canvas (la fonction l'envoie en POST vers `/save?n=og-fr` : il faut un serveur qui accepte ce POST, ou adapter la fin de la fonction).
- LinkedIn garde l'aperçu en cache : après un changement, le rafraîchir avec le Post Inspector (https://www.linkedin.com/post-inspector/).

## Version anglaise

- Les pages anglaises sont sous `en/`, avec les mêmes noms de fichiers que les pages françaises (`en/modules/01-histoire.html`). Elles sont adaptées plutôt que traduites mot à mot, avec les mêmes règles typographiques.
- Un seul jeu de scripts : les textes affichés par le JavaScript sont choisis selon la langue de la page (`<html lang>`, fonction `IACourse.L(fr, en)`).
- Le sélecteur `fr | en` de l'en-tête ouvre la même page, au même endroit, dans l'autre langue. Niveau, thème et progression sont communs aux deux langues. Le français reste la version par défaut, sans redirection automatique.
- Les 11 modules, l'accueil et la page À propos sont traduits. La liste `EN_PAGES` de `common.js` recense les pages traduites : le sélecteur n'apparaît que sur ces pages, et un lien d'une page anglaise vers une page non traduite mènerait à la version française (utile pour une future page ajoutée d'abord en français). Chaque page déclare ses deux versions (`hreflang`), le français restant la version par défaut (`x-default`).
- `check-i18n.py` vérifie que chaque page anglaise a la même structure que la page française (identifiants, sections, questions et bonnes réponses, blocs par niveau, scripts, versions de l'historique) et contrôle la typographie et la cohérence du numéro de version. `deploy.sh` le lance et s'arrête en cas d'écart.

## Version et historique

- Le numéro suit la logique d'un logiciel (semver) : **majeure** (2.0.0) pour une refonte ou une nouvelle série de modules, **mineure** (1.1.0) pour un nouveau module, une démo ou une section, **corrective** (1.0.1) pour coquilles, précisions et sources mises à jour. Les versions 0.x sont des préversions : le parcours est publié en 0.9.0 (bêta) et passera en 1.0.0 une fois les premiers retours des lecteurs intégrés.
- Source unique : `var VERSION` dans `assets/js/common.js`. Le script affiche la pastille `vX.Y.Z` dans l'en-tête (masquée sous 520 px) et le lien de version du pied de page, tous deux vers `a-propos.html#vX.Y.Z`.
- Un point orange sur la pastille signale une nouvelle version à un visiteur déjà venu (clé `iacourse.seen.v1` du stockage local) ; il disparaît à la visite de la page À propos.
- L'historique est tenu dans `a-propos.html` et `en/a-propos.html` : une entrée `<li class="release" id="vX.Y.Z" data-version="X.Y.Z">` par version, la plus récente en tête (classe `latest`), chaque changement étiqueté `ajouté`, `modifié` ou `corrigé` (`chg-add`, `chg-mod`, `chg-fix`).
- Pour publier une version : ajouter l'entrée dans les deux langues (retirer `latest` de la précédente), mettre à jour `VERSION` et la ligne `git describe` de la page À propos, déployer, puis poser l'étiquette git (`git tag -a vX.Y.Z`). `check-i18n.py` bloque le déploiement si `VERSION` et la première entrée de l'historique divergent.

## Arborescence

```
index.html              accueil et parcours
a-propos.html           à propos, principes et historique des versions
modules/                une page par module
decouverte/             parcours découverte (niveau Basique) et fiches animateur
en/                     version anglaise (mêmes noms de fichiers)
assets/css/site.css     feuille de style commune (charte, thèmes clair et sombre)
assets/fonts/           Martian Mono et Inter Tight (woff2, licence OFL)
assets/js/level.js      niveau du parcours et thème forcé, appliqués avant l'affichage
assets/js/common.js     progression, quiz, outils de l'en-tête (thème, niveau) et progression de l'accueil
assets/js/orientation.js choix du niveau et questionnaire d'orientation (accueil)
assets/js/decouverte.js guide pas à pas et jeux du parcours découverte
assets/js/timeline.js   frise du module 01
assets/js/data-demos.js démos du module 02
assets/js/neuron.js     démo du module 03
assets/js/evaluation.js démos seuil/ROC et calibration (module 03)
assets/js/network.js    démos du module 04
assets/js/backprop.js   rétropropagation pas à pas (module 04, Approfondi)
assets/js/architectures.js démos du module 05
assets/js/som-rc.js     démos SOM/GNG et reservoir computing (module 05)
assets/js/attention-calc.js calcul de l'attention pas à pas (module 05, Approfondi)
assets/js/llm.js        démos du module 06
assets/js/agents.js     démo simulée du module 07
assets/js/ethique.js    démo et exercices du module 08
assets/js/frugalite.js  démos mémoire et leviers d'efficacité du module 09
assets/js/organisation.js exercices et grille du module 10
assets/js/defaut.js     exercices du module 11 et bilan du parcours
assistant/              service de l'assistant (server.py) et construction de son index
tools/build.py          construction d'une copie prête à servir (intranet, avec ou sans assistant)
tools/og-card.html      dessin des images de partage
docs/                   exemples de configuration nginx et systemd pour un intranet
deploy.sh               déploiement du site de référence par SSH (paramètres dans deploy.env)
check-i18n.py           contrôle de parité FR/EN et de typographie (lancé par deploy.sh)
LICENSE, LICENSE-CONTENT, NOTICE  licences (code, contenu) et mention d'attribution
```

## Travailler en local

```bash
python3 -m http.server 8000
```

puis ouvrir http://localhost:8000.

## Déployer le site de référence

```bash
cp deploy.env.example deploy.env   # une fois : serveur, dossiers, nom du site
./deploy.sh
```

Le script contrôle la parité FR/EN, construit le site avec `tools/build.py` (liens `?v=<empreinte des assets>`, fichiers précompressés `.br` et `.gz` servis tels quels par nginx), l'envoie par SSH avec une bascule atomique (la version précédente reste dans `<dossier>.old`) et recharge nginx. Si `ASSISTANT_DIR` est renseigné, il reconstruit aussi l'index de l'assistant et redémarre le service. Il faut `brotli` sur le poste qui déploie (`brew install brotli`).
