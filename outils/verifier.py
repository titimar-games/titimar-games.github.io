#!/usr/bin/env python3
"""Relit tout le site comme un visiteur pointilleux, et dit ce qui cloche.

    python3 outils/verifier.py

Il contrôle les liens et leurs ancres, les images, les titres, les balises des
moteurs de recherche, la règle « rien n'est chargé ailleurs », les adresses
promises, les mentions que la loi impose, et la typographie. Il finit par ce
qui reste à compléter avant la première vente : un jeu ne peut pas passer à
« disponible » tant que cette liste n'est pas vide.
"""
import html
import json
import re
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
SITE = json.loads((RACINE / "source/site.json").read_text("utf-8"))
ADRESSE = SITE["adresse"]
VIDES = {"img", "br", "meta", "link", "input", "hr", "source", "use", "path", "circle", "rect", "line", "wbr", "col"}
fautes, notes = [], []


def faute(page, texte):
    fautes.append(f"{page} : {texte}")


class Page(HTMLParser):
    def __init__(self, texte):
        super().__init__(convert_charrefs=True)
        self.ids, self.liens, self.ressources, self.images = [], [], [], []
        self.titres, self.boutons, self.meta, self.ld = [], [], {}, []
        self.titre, self.texte, self.a_completer, self.lang, self.canon = "", [], [], "", ""
        self.pile, self.muet, self.style = [], 0, []
        self.feed(texte)

    def handle_starttag(self, nom, attrs):
        a = dict(attrs)
        if "id" in a:
            self.ids.append(a["id"])
        if nom == "html":
            self.lang = a.get("lang", "")
        if nom == "a":
            self.liens.append(a.get("href"))
        if nom == "link":
            (self.ressources if a.get("rel") != "canonical" else []).append(a.get("href"))
            if a.get("rel") == "canonical":
                self.canon = a["href"]
        if nom in ("script", "img", "source", "iframe", "video", "audio", "embed", "object"):
            self.ressources += [a[k] for k in ("src", "poster", "data") if a.get(k)]
            self.ressources += [x.split()[0] for x in (a.get("srcset") or "").split(",") if x.strip()]
        if nom == "img":
            self.images.append(a)
            if self.pile:  # une image donne son nom au lien qui la contient
                self.pile[-1][2] += " " + a.get("alt", "")
        if nom == "meta":
            self.meta[a.get("name") or a.get("property") or a.get("http-equiv") or "charset"] = a.get("content", "")
        if "style" in a:
            self.style.append(a["style"])
        if nom not in VIDES:
            self.pile.append([nom, a, ""])
        if nom in ("script", "style", "template"):
            self.muet += 1

    def handle_startendtag(self, nom, attrs):
        self.handle_starttag(nom, attrs)
        if nom not in VIDES and self.pile and self.pile[-1][0] == nom:
            self.pile.pop()

    def handle_endtag(self, nom):
        if nom in VIDES or not any(x[0] == nom for x in self.pile):
            return
        while self.pile:
            n, a, t = self.pile.pop()
            if self.pile:
                self.pile[-1][2] += t
            if n == "script" and a.get("type") == "application/ld+json":
                self.ld.append(t)
            if n in ("script", "style", "template"):
                self.muet -= 1
            if re.fullmatch(r"h[1-6]", n):
                self.titres.append((int(n[1]), " ".join(t.split())))
            if n in ("button", "a"):
                self.boutons.append((n, a, t))
            if n == "title":
                self.titre = t
            if "a-completer" in (a.get("class") or ""):
                self.a_completer.append(" ".join(t.split()))
            if n == nom:
                break

    def handle_data(self, t):
        if self.pile:
            self.pile[-1][2] += t
        if not self.muet:
            self.texte.append(t)


def plat(t):
    """Le texte nu, pour comparer sans se soucier des espaces ni des apostrophes."""
    return re.sub(r"\s+", " ", t.replace("\u00a0", " ").replace("\u202f", " ").replace("’", "'")).strip()


pages = {}
for f in sorted(RACINE.rglob("*.html")):
    rel = f.relative_to(RACINE).as_posix()
    if not rel.startswith(("source/", "outils/", ".")):
        pages[rel] = Page(f.read_text("utf-8"))
adresse_de = lambda rel: "/" + re.sub(r"(^|/)index\.html$", r"\1", rel)
par_adresse = {adresse_de(r): r for r in pages}


def cible(rel, lien):
    """(fichier, ancre) d'un lien interne, vu depuis la page `rel`."""
    chemin, _, ancre = lien.partition("#")
    chemin = chemin.split("?")[0]
    if chemin.startswith(ADRESSE):
        chemin = chemin[len(ADRESSE):] or "/"
    if not chemin:
        return rel, ancre
    if not chemin.startswith("/"):
        faute(rel, f"chemin relatif : {lien}")
    return par_adresse.get(chemin, chemin.lstrip("/")), ancre


# 1. Les pages sont-elles celles que fabrique le générateur ?
r = subprocess.run([sys.executable, str(RACINE / "outils/construire.py"), "--verifier"], capture_output=True, text=True)
if r.returncode:
    faute("site", "pas à jour, lancer outils/construire.py\n" + r.stdout + r.stderr)

plan = re.findall(r"<loc>(.*?)</loc>", (RACINE / "sitemap.xml").read_text("utf-8"))
titres_vus, descriptions_vues, externes = {}, {}, set()
for rel, p in pages.items():
    # 2. Les liens et les ressources.
    for lien in p.liens:
        if not lien:
            faute(rel, "un lien sans adresse")
        elif lien.startswith("mailto:"):
            if not lien.startswith("mailto:" + SITE["courriel"]):
                faute(rel, f"adresse inattendue : {lien}")
        elif lien.startswith("tel:"):
            pass
        elif re.match(r"https?://", lien) and not lien.startswith(ADRESSE):
            externes.add(lien)
            if lien.startswith("http://"):
                faute(rel, f"lien non chiffré : {lien}")
        else:
            f, ancre = cible(rel, lien)
            if not (RACINE / f).is_file():
                faute(rel, f"lien mort : {lien}")
            elif ancre and f in pages and ancre not in pages[f].ids:
                faute(rel, f"ancre absente : {lien}")
    for res in p.ressources:
        if re.match(r"(https?:)?//", res):
            faute(rel, f"chargé ailleurs : {res}")
        elif not res.startswith("data:") and not (RACINE / res.split("?")[0].lstrip("/")).is_file():
            faute(rel, f"fichier absent : {res}")
    if len(p.ids) != len(set(p.ids)):
        faute(rel, f"identifiant en double : {sorted({i for i in p.ids if p.ids.count(i) > 1})}")
    # 3. Les images et les commandes ont un nom.
    for i in p.images:
        if "alt" not in i:
            faute(rel, f"image sans texte de remplacement : {i.get('src')}")
        if not (i.get("width") and i.get("height")):
            faute(rel, f"image sans dimensions : {i.get('src')}")
    for nom, a, t in p.boutons:
        if not t.strip() and not a.get("aria-label") and "aria-hidden" not in a:
            faute(rel, f"{nom} sans nom : {a}")
    # 4. Les titres et les balises des moteurs de recherche.
    niveaux = [n for n, _ in p.titres]
    if niveaux.count(1) != 1:
        faute(rel, f"{niveaux.count(1)} titres de premier niveau")
    for (x, _), (y, t) in zip(p.titres, p.titres[1:]):
        if y > x + 1:
            faute(rel, f"titre qui saute un niveau : {t}")
    if p.lang != "fr":
        faute(rel, "langue absente")
    d, cache = p.meta.get("description", ""), "noindex" in p.meta.get("robots", "")
    if not 8 <= len(p.titre) <= 68:
        faute(rel, f"titre de {len(p.titre)} signes : {p.titre}")
    if not cache and not 70 <= len(d) <= 175:
        faute(rel, f"description de {len(d)} signes")
    for vus, valeur, quoi in ((titres_vus, p.titre, "titre"), (descriptions_vues, d, "description")):
        if valeur in vus:
            faute(rel, f"même {quoi} que {vus[valeur]}")
        vus[valeur] = rel
    url = ADRESSE + adresse_de(rel)
    if cache == (url in plan):
        faute(rel, "le plan du site et la balise robots se contredisent")
    if not cache and p.canon != url:
        faute(rel, f"adresse canonique : {p.canon}")
    og = p.meta.get("og:image", "")
    if not (RACINE / og.replace(ADRESSE + "/", "")).is_file():
        faute(rel, f"image de partage absente : {og}")
    if ("google-site-verification" in p.meta) != (rel == "index.html"):
        faute(rel, "la balise de Search Console est sur l'accueil, et nulle part ailleurs")
    if "default-src 'none'" not in p.meta.get("Content-Security-Policy", ""):
        faute(rel, "politique de sécurité absente")
    for bloc in p.ld:
        json.loads(bloc)
    # 5. La typographie, et ce qui n'aurait jamais dû s'afficher.
    t = "".join(p.texte)
    for motif, quoi in ((r"[^\W\d]'[^\W\d]", "apostrophe droite"), (r" [?!;:»%€](?=\s|$)", "espace sécable avant un signe"),
                        (r"« ", "espace sécable après un guillemet"), (r"\{\{|\}\}|\bundefined\b|\bNone\b|\bNaN\b", "code affiché"),
                        (r"\.\.\.", "trois points au lieu de points de suspension"), (r"\*\*", "étoiles affichées"),
                        (r"\b(\w{3,})\s+\1\b", "mot répété")):
        for m in re.finditer(motif, t):
            bout = " ".join(t[max(0, m.start() - 25):m.end() + 25].split())
            if quoi == "mot répété" and m.group(1).lower() in ("nous", "vous"):
                continue
            faute(rel, f"{quoi} : « {bout} »")
    # 6. Le prix affiché est celui de site.json.
    prix = {j["prix"] for j in SITE["jeux"].values()}
    prix |= {f"{float(x.replace(',', '.')) / n:.2f}".replace(".", ",") for x in prix for n in range(2, 9)}  # partagé entre joueurs
    for x in set(re.findall(r"\d+,\d\d(?=\s?€)", t)) - prix:
        faute(rel, f"prix inconnu de site.json : {x} €")

for f in [RACINE / "assets/site.css", *(RACINE / "assets/js").glob("*.js")]:
    for u in re.findall(r"url\(([^)]+)\)", f.read_text("utf-8")) if f.suffix == ".css" else []:
        u = u.strip("\"'")
        if re.match(r"(https?:)?//", u):
            faute(f.name, f"chargé ailleurs : {u}")
        elif not u.startswith(("data:", "#")) and not (RACINE / u.lstrip("/")).is_file():
            faute(f.name, f"fichier absent : {u}")
    if f.suffix == ".js":
        for u in re.findall(r"""(?:fetch|import|src\s*=)\s*\(?\s*["'`](https?:)?//[^"'`]+""", f.read_text("utf-8")):
            faute(f.name, "charge un fichier d'un autre site")
        for x in ("localStorage", "sessionStorage", "document.cookie", "indexedDB", "sendBeacon"):
            if x in f.read_text("utf-8"):
                faute(f.name, f"{x} : le site promet de ne rien enregistrer")

# 7. Les adresses promises : dans les jeux, dans les fiches des magasins.
for a in ("index.html", "mentions-legales.html", "conditions.html", "aide.html", "404.html", "kikoukoi/index.html",
          "capacap/index.html", "kikoukoi/confidentialite.html", "capacap/confidentialite.html",
          "kikoukoi/installer/index.html", "capacap/installer/index.html"):
    if a not in pages:
        faute(a, "adresse promise, et absente")

# 8. Ce que la loi et les magasins demandent.
E = SITE["editeur"]
identite = [E["nom"] + " " + E["statut"], E["enseigne"], E["rue"], E["ville"], SITE["courriel"]]
exigences = {
    "mentions-legales.html": identite + [E["siren"], E["siret"], "Registre national des entreprises", "Téléphone",
        "Direction de la publication", "GitHub, Inc.", "88 Colin P. Kelly Jr. Street", "+1 877 448 4820", "article 293 B",
        "Aucun cookie", "adresse IP des visiteurs", "Open Font License", "médiateur de la consommation"],
    "conditions.html": identite + [E["siren"], "Téléphone", "toutes taxes comprises", "une seule fois", "80 cartes", "2 000 cartes",
        "300 questions", "7 200 questions", "Android 7", "protection technique", "Google Commerce Limited", "article L. 221-28, 13°",
        "Renoncer au contrat ici", "Aucune garantie commerciale", "article L. 224-25-26", "article R. 631-3", "L. 611-1",
        "MÉDIATEUR", "App Store", "bénéficiaires de ces conditions", "Google AdMob, qui la fournit, nous verse"],
}
for jeu, j in SITE["jeux"].items():
    exigences[f"{jeu}/confidentialite.html"] = identite + [
        "Politique de confidentialité de " + j["nom"], "responsable du traitement", "Google AdMob", "Google Ireland Limited",
        "adresse IP", "identifiant publicitaire", "Votre consentement", "intérêt légitime", "clauses contractuelles types",
        "Choix publicitaires", "trois ans", "dix ans", "après votre mort", "CNIL", "moins de 13 ans", "Nous ne vendons aucune donnée",
        "scellée par une clé" if jeu == "kikoukoi" else "l'état de votre achat"]
for rel, mots in exigences.items():
    t = plat("".join(pages[rel].texte)) if rel in pages else ""
    for x in mots:
        if plat(x).lower() not in t.lower():
            faute(rel, f"mention obligatoire absente : {x}")
    if "Dernière mise à jour :" not in t:
        faute(rel, "date de mise à jour absente")

# L'encadré des garanties est un texte imposé (annexe de l'article D. 211-3 du
# code de la consommation, décret n° 2022-946) : il se recopie au mot près.
impose = plat((RACINE / "source/donnees/garanties-legales.txt").read_text("utf-8"))
trouve = plat(re.sub(r"<[^>]+>", " ", re.search(r'<div class="encadre" role="note".*?</div>',
              html.unescape((RACINE / "conditions.html").read_text("utf-8")), re.S).group(0)))
if re.sub(r"\W+", "", impose) != re.sub(r"\W+", "", trouve):
    faute("conditions.html", "l'encadré des garanties légales n'est plus le texte du décret")

# 9. Ce qu'il reste à compléter, et l'interdiction de vendre avant.
reste = sorted({x for p in pages.values() for x in p.a_completer})
if reste and any(j["play"] == "disponible" for j in SITE["jeux"].values()):
    faute("site.json", "un jeu est en vente, et ces mentions manquent : " + " | ".join(reste))

# 10. Le poids.
for f in (RACINE / "assets/img").rglob("*"):
    if f.is_file() and f.stat().st_size > 260_000:
        faute(f.relative_to(RACINE).as_posix(), f"{f.stat().st_size // 1024} Ko")

for x in fautes:
    print("✗", x)
print(f"{len(pages)} pages, {sum(len(p.liens) for p in pages.values())} liens dont {len(externes)} adresses extérieures, "
      f"{sum(len(p.images) for p in pages.values())} images : {len(fautes) or 'aucune'} faute{'s' if len(fautes) > 1 else ''}.")
if "--externes" in sys.argv:
    print("\n".join(sorted(externes)))
for x in reste:
    print("  reste à compléter :", x)
sys.exit(bool(fautes))
