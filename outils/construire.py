#!/usr/bin/env python3
"""Fabrique le site depuis `source/`. Bibliothèque standard seule.

    python3 outils/construire.py            écrit les pages à la racine
    python3 outils/construire.py --verifier échoue si une page n'est pas à jour

`source/site.json` porte les faits : identité, prix, état de chaque magasin.
`source/pages/*.modele` porte les pages : quelques lignes d'en-tête, `---`, puis
du HTML où {{ expression }} appelle une des fonctions de ce fichier.
"""
import hashlib
import html
import json
import math
import re
import struct
import sys
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
SOURCE = RACINE / "source"
SITE = json.loads((SOURCE / "site.json").read_text("utf-8"))
JEUX = SITE["jeux"]
FINE, INSECABLE = "\u202f", "\u00a0"

MOIS = ("janvier février mars avril mai juin juillet août septembre octobre "
        "novembre décembre").split()


# ------------------------------------------------------------ typographie --

def typo(t):
    """Les espaces et les apostrophes que le français demande."""
    t = re.sub(r"(?<=\w)'(?=\w)", "’", t)
    t = re.sub(r"(?<=\w)'(?=\s|$)", "’", t)
    t = re.sub(r" +([?!;])", FINE + r"\1", t)
    t = re.sub(r" +([:»%€])", INSECABLE + r"\1", t)
    t = re.sub(r"« +", "«" + INSECABLE, t)
    t = re.sub(r"(?<=\d) (?=\d{3}(?!\d))", FINE, t)
    t = re.sub(r"(?<=\d) (?=(?:h|min|s|ans|jours|mois|points?|joueurs?|cartes?|"
               r"questions?|thèmes?|parties|centimes|manches|secondes)\b)", INSECABLE, t)
    t = re.sub(r"(?<=\bh) (?=\d)", INSECABLE, t)
    return t


def typo_html(page):
    """Applique `typo` au texte, jamais aux balises ni au code."""
    out, muet, corps = [], 0, False
    for bout in re.split(r"(<!--.*?-->|<[^>]+>)", page, flags=re.S):
        if bout.startswith("<"):
            m = re.match(r"<(/?)(script|style|code|pre|textarea)\b", bout, re.I)
            if m:
                muet += -1 if m.group(1) else 1
            out.append(bout)
        else:
            if not muet:
                bout = typo(bout)
                if corps:  # « e-mail » et « L. 221-28 » ne se coupent pas en fin de ligne
                    bout = re.sub(r"(?:\w’)?\be-mail\b|\b[LRD]\. \d+(?:-\d+)+", r'<span class="ins">\g<0></span>', bout)
            out.append(bout)
        corps = corps or bout.startswith("<body")
    return "".join(out)


def date_fr(iso):
    a, m, j = iso.split("-")
    return f"{'1er' if j == '01' else int(j)}{INSECABLE}{MOIS[int(m) - 1]} {a}"


# ----------------------------------------------------------------- images --

def taille(chemin):
    """Largeur et hauteur d'un PNG ou d'un WebP, lues dans son en-tête."""
    o = chemin.read_bytes()[:64]
    if o[:8] == b"\x89PNG\r\n\x1a\n":
        return struct.unpack(">II", o[16:24])
    if o[12:16] == b"VP8X":
        return (1 + int.from_bytes(o[24:27], "little"),
                1 + int.from_bytes(o[27:30], "little"))
    if o[12:16] == b"VP8L":
        b = int.from_bytes(o[21:25], "little")
        return (b & 0x3FFF) + 1, ((b >> 14) & 0x3FFF) + 1
    return tuple(v & 0x3FFF for v in struct.unpack("<HH", o[26:30]))


def image(nom, alt="", classe="", tailles="", presse=False, ext="webp", **attrs):
    """`image('renard/accueil')` prend les largeurs présentes : -400, -760…"""
    base = RACINE / "assets/img"
    seul = base / f"{nom}.{ext}"
    if seul.exists():
        variantes = [seul]
    else:
        variantes = sorted(base.glob(f"{nom}-[0-9]*.{ext}"),
                           key=lambda p: int(p.stem.rsplit("-", 1)[1]))
    if not variantes:
        raise SystemExit(f"image introuvable : {nom}")
    grande = variantes[-1]
    l, h = taille(grande)
    adr = lambda p: "/" + p.relative_to(RACINE).as_posix()
    a = [f'src="{adr(variantes[0])}"']
    if len(variantes) > 1:
        a.append('srcset="' + ", ".join(f"{adr(p)} {taille(p)[0]}w" for p in variantes) + '"')
        a.append(f'sizes="{tailles or "(max-width: 700px) 45vw, 340px"}"')
    a += [f'alt="{html.escape(alt)}"', f'width="{l}"', f'height="{h}"']
    if classe:
        a.append(f'class="{classe}"')
    a.append('fetchpriority="high"' if presse else 'loading="lazy" decoding="async"')
    for k, v in attrs.items():
        a.append(f'{k.replace("_", "-")}="{html.escape(str(v))}"')
    return f"<img {' '.join(a)}>"


def ecran(nom, legende, classe="", presse=False):
    """Une vraie photo d'écran, dans un téléphone."""
    return (f'<div class="tel {classe}"><div class="tel__ecran">'
            f'{image("ecrans/" + nom, alt=legende, presse=presse)}</div></div>')


ICONES = {
    "fleche": '<path d="M5 12h14M13 6l6 6-6 6"/>',
    "bas": '<path d="M12 5v14M6 13l6 6 6-6"/>',
    "coche": '<path d="M5 12.5l4.6 4.6L19 7.4"/>',
    "croix": '<path d="M6 6l12 12M18 6L6 18"/>',
    "partage": '<circle cx="6" cy="12" r="2.6"/><circle cx="17.5" cy="5.6" r="2.6"/><circle cx="17.5" cy="18.4" r="2.6"/><path d="M8.3 10.8l6.9-3.9M8.3 13.2l6.9 3.9"/>',
    "recommencer": '<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5"/><path d="M4 4.2v4.3h4.3"/>',
    "courrier": '<rect x="3" y="5.5" width="18" height="13" rx="2.4"/><path d="M3.8 7.4l8.2 5.8 8.2-5.8"/>',
    "pause": '<path d="M9 6v12M15 6v12"/>',
    "lecture": '<path d="M8 5.6v12.8L18.5 12z"/>',
    "oeil": '<path d="M2.6 12S6 5.8 12 5.8 21.4 12 21.4 12 18 18.2 12 18.2 2.6 12 2.6 12z"/><circle cx="12" cy="12" r="2.7"/>',
    "personne": '<circle cx="12" cy="7.6" r="3.8"/><path d="M4.6 20.2c.7-4.2 3.6-6.4 7.4-6.4s6.7 2.2 7.4 6.4"/>',
    "lieu": '<path d="M12 21.2s-6.8-6.4-6.8-11.4a6.8 6.8 0 0 1 13.6 0c0 5-6.8 11.4-6.8 11.4z"/><circle cx="12" cy="9.8" r="2.4"/>',
    "chose": '<path d="M12 2.9l7.9 4.5v9.2L12 21.1l-7.9-4.5V7.4z"/><path d="M4.3 7.5L12 12l7.7-4.5M12 12v9"/>',
}


def icone(nom, classe=""):
    return (f'<svg class="ico {classe}" viewBox="0 0 24 24" aria-hidden="true" '
            f'focusable="false">{ICONES[nom]}</svg>')


def pion(classe="", style=""):
    s = f' style="{style}"' if style else ""
    return (f'<svg class="pion {classe}"{s} viewBox="0 0 44 60" aria-hidden="true" focusable="false">'
            '<path d="M22 3a11.5 11.5 0 0 1 7.6 20.2c2.4 8.6 5.4 15 9.6 21.9 2.9 4.8.6 11.4-5.6 11.4H10.4'
            'c-6.2 0-8.5-6.6-5.6-11.4 4.2-6.9 7.2-13.3 9.6-21.9A11.5 11.5 0 0 1 22 3z"/></svg>')


PIONS = ("#e24c5b", "#2e9be0", "#2fbf5f", "#a85be0", "#ffd23f", "#17bfa6", "#ff8fb8", "#fff0cf")


def pions_table(n):
    """Les pions autour de la table : couleur, gauche %, haut %, profondeur."""
    for k, c in enumerate(PIONS):
        a = math.pi / 2 + 2 * math.pi * k / n
        x, y = 50 + 43 * math.cos(a), 50 + 37 * math.sin(a)
        yield c, (round(x, 2) if k < n else 50), (round(y, 2) if k < n else 50), (round(10 + y) if k < n else 0)


MOT = re.search(r"<path.*?/>", (SOURCE / "mot.svg").read_text("utf-8"), re.S).group(0)


def mot(classe="mot"):
    return (f'<svg class="{classe}" viewBox="0 0 666 230" role="img" '
            f'aria-label="TitiMar Games">{MOT}</svg>')


# --------------------------------------------------------------- magasins --

def adresse_play(jeu):
    return f"https://play.google.com/store/apps/details?id={JEUX[jeu]['paquet']}"


def sorti(jeu):
    return JEUX[jeu]["play"] == "disponible"


def magasin(jeu, classe=""):
    """Le chemin vers le magasin, selon l'état du jeu dans site.json."""
    j, nom = JEUX[jeu], JEUX[jeu]["nom"]
    b = ""
    if j["play"] == "disponible":
        l, h = taille(RACINE / "assets/img/magasins/google-play-fr.png")
        b += (f'<a class="badge" href="{adresse_play(jeu)}">'
              f'<img src="/assets/img/magasins/google-play-fr.png" width="{l}" height="{h}" '
              f'alt="Télécharger {nom} sur Google Play"></a>')
    elif j["play"] == "preinscription":
        b += (f'<a class="bouton bouton--encre" href="{adresse_play(jeu)}">'
              f'Se préinscrire sur Google Play</a>')
    else:
        b += '<span class="bientot"><i aria-hidden="true"></i>Bientôt sur Google Play</span>'
    if j["appstore"] == "disponible":
        l, h = taille(RACINE / "assets/img/magasins/app-store-fr.png")
        b += (f'<a class="badge badge--apple" href="{j["appstore_adresse"]}">'
              f'<img src="/assets/img/magasins/app-store-fr.png" width="{l}" height="{h}" '
              f'alt="Télécharger {nom} dans l’App Store"></a>')
    return f'<div class="magasins {classe}">{b}</div>'


def gestes_accueil():
    """Le premier geste de l'accueil : installer un jeu sorti ; d'ici là, jouer une carte."""
    jouer = f'Jouer une carte maintenant {icone("bas")}'
    sortis = [j for j in JEUX if sorti(j)]
    if not sortis:
        return f'<p class="accueil__act"><a class="bouton" href="#kikoukoi">{jouer}</a></p>'
    b = "".join(f'<a class="bouton" href="{adresse_play(j)}">Installer {JEUX[j]["nom"]}</a>' for j in sortis)
    return f'<p class="accueil__act accueil__act--sorti">{b}<a class="lien" href="#kikoukoi">{jouer}</a></p>'


def viser(jeu):
    """Sur un ordinateur, un code mène le téléphone droit à la fiche du jeu."""
    if not sorti(jeu):
        return ""
    return (f'<p class="viser"><img src="/assets/img/codes/{jeu}.svg" alt="Code à viser pour installer {JEUX[jeu]["nom"]}" '
            f'width="132" height="132"><span>Sur un ordinateur ? Visez ce code avec l\'appareil photo du téléphone, et le jeu s\'installe.</span></p>')


def prevenir(jeu=None):
    """« Prévenez-moi » : un courriel tout prêt, tant que le jeu n'est pas sorti."""
    vises = [jeu] if jeu else [j for j in JEUX if JEUX[j]["play"] != "disponible"]
    if not vises or all(sorti(j) for j in vises):
        return ""
    noms = " et ".join(JEUX[j]["nom"] for j in vises)
    from urllib.parse import quote
    sujet = quote(f"Prévenez-moi pour {noms}")
    corps = quote(f"Bonjour,\n\nJe veux bien un message le jour où {noms} arrive"
                  f"{'nt' if len(vises) > 1 else ''} sur Google Play.\n\nÀ bientôt autour de la table !")
    return (f'<a class="prevenir" href="mailto:{SITE["courriel"]}?subject={sujet}&amp;body={corps}">'
            f'Prévenez-moi le jour J</a>')


FAMILLES = {"ki": ("KI ?", "personne"), "kou": ("KOU ?", "lieu"), "koi": ("KOI ?", "chose")}


def vitrine(k, t):
    """Trois vraies cartes d'un thème : le premier indice, puis la réponse au verso."""
    cartes = "".join(
        f'<details class="carton" style="--f:var(--{c["f"]})"><summary><span class="famille">{icone(FAMILLES[c["f"]][1])}{FAMILLES[c["f"]][0]}</span>'
        f'<q>{c["i"]}</q><span class="carton__geste">Retourner la carte</span></summary><p class="carton__verso">{c["r"]}</p></details>'
        for c in t["e"])
    libre = '<span class="vitrine__libre">dans l\'essai gratuit</span>' if t["libre"] else ""
    return (f'<article class="vitrine__rayon r{k}" style="--t:{t["c"]}"><h3>{html.escape(t["nom"], quote=False)} {libre}</h3>'
            f'<div class="cartons">{cartes}</div></article>')


def rayon_capacap(k, t):
    """Les sous-thèmes d'un thème de Capacap, tels qu'ils tombent dans le jeu."""
    noms = donnees("sous-themes")[t["id"]]
    lots = " ".join(f"<li>{html.escape(n, quote=False)}</li>" for n in noms)
    libre = '<span class="vitrine__libre">dans l\'essai gratuit</span>' if t["libre"] else ""
    return (f'<article class="etal__rayon r{k}" style="--t:{t["c"]}"><h3>{html.escape(t["nom"], quote=False)} {libre}</h3>'
            f'<ul>{lots}</ul></article>')


def palettes(jeu, choisie):
    """Les seize ambiances d'un jeu, avec leurs vraies couleurs."""
    b = ""
    for p in donnees(f"palettes-{jeu}"):
        s = ";".join(f"--{k}:{p[k]}" for k in ("fond", "surface", "carte", "accent", "texte", "sourdine", "bord", "ombre"))
        b += (f'<label style="{s};--sur-accent:{p["sur"]}"><input type="radio" name="palette" value="{p["id"]}"'
              f'{" checked" if p["id"] == choisie else ""}><span></span>{p["nom"]}</label>')
    return f'<fieldset class="nuancier"><legend class="vh">Choisir une ambiance</legend>{b}</fieldset>'


def barre(jeu):
    """Sur téléphone, le bouton du magasin reste sous le pouce, dès que le jeu est sorti."""
    if not sorti(jeu):
        return ""
    return (f'<div class="barre"><img src="/assets/img/{jeu}/icone.webp" alt="" width="44" height="44">'
            f'<p><strong>{JEUX[jeu]["nom"]}</strong><span>Gratuit à l\'essai</span></p>'
            f'<a class="bouton" href="{adresse_play(jeu)}">Installer</a></div>')


# --------------------------------------------------------------- éditeur --

E = SITE["editeur"]


def telephone():
    return (E["telephone"] and f'<a href="tel:{re.sub(r"[^+0-9]", "", E["telephone"])}">{E["telephone"]}</a>'
            or '<span class="a-completer">numéro professionnel en cours d’attribution</span>')


def courriel(texte=None):
    return f'<a href="mailto:{SITE["courriel"]}">{texte or SITE["courriel"]}</a>'


def bloc_mediateur():
    """Le médiateur, une fois l'adhésion signée ; la vérité d'ici là."""
    d = SITE["mediateur"]
    if not d["nom"]:
        return ("""<p><span class="a-completer">Le nom, l'adresse et le site du médiateur dont nous relevons """
                "seront indiqués ici avant la première vente.</span></p>")
    return ('<dl class="fiche">'
            f'<div><dt>Médiateur</dt><dd>{d["nom"]}</dd></div>'
            f'<div><dt>Adresse</dt><dd>{d["adresse"]}</dd></div>'
            f'<div><dt>Site, pour le saisir en ligne</dt><dd><a href="{d["site"]}">{re.sub(r"^https?://|/$", "", d["site"])}</a></dd></div></dl>')


def tva():
    n = E["tva_intracommunautaire"]
    return ("TVA non applicable, article 293 B du code général des impôts (article L. 233-3 du code des impositions "
            "sur les biens et services à compter du 1<sup>er</sup> janvier 2027)" + (f"<br>Numéro intracommunautaire : {n}" if n else ""))


def ecrire(texte, sujet, corps="", classe="bouton"):
    """Un lien qui ouvre un courriel déjà rempli."""
    from urllib.parse import quote
    return (f'<a class="{classe}" href="mailto:{SITE["courriel"]}?subject={quote(sujet)}'
            f'{"&amp;body=" + quote(corps) if corps else ""}">{texte}</a>')


def halo(classe, n=4):
    return f'<div class="{classe}" aria-hidden="true">{"<i></i>" * n}</div>'


def sommaire(page):
    """Remplace <!--sommaire--> par la liste des titres h2 de la page."""
    if "<!--sommaire-->" not in page:
        return page
    titres = re.findall(r'<h2 id="([^"]+)">(.*?)</h2>', page, flags=re.S)
    liste = '<ol class="tx__liste">' + "".join(f'<li><a href="#{i}">{x}</a></li>' for i, x in titres) + "</ol>"
    return page.replace("<!--sommaire-->",
                        f'<nav class="tx__som" aria-label="Sommaire"><strong>Sommaire</strong>{liste}{pion()}</nav>'
                        f'<details class="tx__poche"><summary>Sommaire</summary>{liste}</details>')


# ---------------------------------------------------------------- données --

def donnees(nom):
    return json.loads((SOURCE / f"donnees/{nom}.json").read_text("utf-8"))


def typo_donnees(v):
    if isinstance(v, str):
        return typo(v)
    if isinstance(v, list):
        return [typo_donnees(x) for x in v]
    if isinstance(v, dict):
        return {k: typo_donnees(x) for k, x in v.items()}
    return v


# ------------------------------------------------------------------ pages --

def gabarit(m, corps, version):
    url = SITE["adresse"] + m["adresse"]
    image_og = SITE["adresse"] + "/assets/img/partage/" + m.get("partage", "studio") + ".jpg"
    polices = "".join(
        f'<link rel="preload" href="/assets/polices/{p}.woff2" as="font" type="font/woff2" crossorigin>\n'
        for p in m.get("polices", "rubik-var figtree-var").split())
    preuve = ('<meta name="google-site-verification" '
              'content="DCLJSAWmTP0Ytr3cUMsy4neJArJOMVditF7iS7ZA_A8">\n') if m["adresse"] == "/" else ""
    robots = '<meta name="robots" content="noindex">\n' if m.get("noindex") else ""
    canon = "" if m.get("noindex") else f'<link rel="canonical" href="{url}">\n'
    scripts = "".join(f'<script type="module" src="/assets/js/{s}.js?v={version}"></script>\n'
                      for s in m.get("scripts", "commun").split())
    titre, desc = html.escape(typo(m["titre"])), html.escape(typo(m["description"]))
    ici = m["adresse"]
    nav = "".join(
        f'<a href="{a}"{" aria-current=page" if ici == a else ""}>{t}</a>'
        for a, t in (("/kikoukoi/", "Kikoukoi"), ("/capacap/", "Capacap"),
                     ("/#prix", "Le prix"), ("/aide.html", "Aide")))
    nav = nav.replace('<a href="/#prix"', '<a class="nav__large" href="/#prix"')
    entete = f"""<a class="passer" href="#contenu">Aller au contenu</a>
<header class="entete">
  <a class="entete__marque" href="/" aria-label="TitiMar Games, l'accueil">{mot()}</a>
  <nav class="nav" aria-label="Le site">{nav}</nav>
</header>"""
    marques = ("Google Play et le logo Google Play sont des marques de Google LLC."
               if any(JEUX[j]["play"] == "disponible" for j in JEUX)
               else "Android et Google Play sont des marques de Google LLC.")
    pied = f"""<footer class="pied">
  <div class="pied__in">
    <a class="pied__marque" href="/" aria-label="TitiMar Games, l'accueil">{mot()}</a>
    <nav aria-label="Pied de page">
      <div><strong>Les jeux</strong><a href="/kikoukoi/">Kikoukoi</a><a href="/capacap/">Capacap</a><a href="/#prix">Le prix</a></div>
      <div><strong>Un coup de main</strong><a href="/aide.html">Aide et contact</a><a href="/aide.html#restaurer">Retrouver un achat</a><a href="mailto:{SITE['courriel']}">Nous écrire</a></div>
      <div><strong>Les règles écrites en petit</strong><a href="/mentions-legales.html">Mentions légales</a><a href="/conditions.html">Conditions de vente</a><a href="/kikoukoi/confidentialite.html">Confidentialité de Kikoukoi</a><a href="/capacap/confidentialite.html">Confidentialité de Capacap</a></div>
    </nav>
    <p class="pied__legal">© 2026 TitiMar Games, {E['nom']} {E['statut']}, SIREN {E['siren']}. {marques} Ce site ne dépose aucun cookie : il n'y a donc rien à accepter.</p>
  </div>
</footer>"""
    return f"""<!doctype html>
<html lang="fr" class="{m.get('univers', 'u-studio')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{titre}</title>
<meta name="description" content="{desc}">
{canon}{preuve}{robots}<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'">
<meta name="theme-color" content="{m.get('couleur', '#ef5b27')}">
<link rel="icon" href="/assets/img/favicon-32.png" sizes="32x32" type="image/png">
<link rel="icon" href="/assets/img/favicon-192.png" sizes="192x192" type="image/png">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
{polices}<link rel="stylesheet" href="/assets/site.css?v={version}">
<meta property="og:type" content="website">
<meta property="og:locale" content="fr_FR">
<meta property="og:site_name" content="TitiMar Games">
<meta property="og:title" content="{titre}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{image_og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
{m.get('_ld', '')}</head>
<body class="page-{m.get('nom', 'texte')}">
{entete}
<main id="contenu">
{corps}
</main>
{pied}
{scripts}</body>
</html>
"""


def lire(chemin):
    tete, corps = chemin.read_text("utf-8").split("\n---\n", 1)
    m = {}
    for ligne in tete.splitlines():
        if ligne.strip():
            k, v = ligne.split(":", 1)
            m[k.strip()] = v.strip()
    rel = chemin.relative_to(SOURCE / "pages").with_suffix(".html").as_posix()
    m["fichier"] = rel
    m["adresse"] = "/" + re.sub(r"(^|/)index\.html$", r"\1", rel)
    return m, corps


def rendre(corps, contexte):
    def un(mm):
        v = eval(mm.group(1).strip(), {"__builtins__": {"len": len, "range": range, "enumerate": enumerate, "str": str, "int": int, "zip": zip, "sorted": sorted, "sum": sum}, **contexte})
        return "" if v is None else str(v)
    for _ in range(3):
        nouveau = re.sub(r"\{\{(.+?)\}\}", un, corps, flags=re.S)
        if nouveau == corps:
            return corps
        corps = nouveau
    return corps


def fragment(nom, **ctx):
    texte = (SOURCE / f"fragments/{nom}.modele").read_text("utf-8")
    return rendre(texte, {**CONTEXTE, **ctx})


CONTEXTE = dict(gestes_accueil=gestes_accueil, viser=viser, ecrire=ecrire, halo=halo, vitrine=vitrine, rayon_capacap=rayon_capacap, palettes=palettes, barre=barre, pions_table=pions_table, image=image, ecran=ecran, icone=icone, pion=pion, mot=mot, magasin=magasin,
                sorti=sorti, prevenir=prevenir, telephone=telephone, courriel=courriel,
                bloc_mediateur=bloc_mediateur, tva=tva, donnees=donnees, fragment=fragment, date_fr=date_fr,
                adresse_play=adresse_play, SITE=SITE, JEUX=JEUX, E=E, typo=typo)


def ld(m):
    """Ce que les moteurs de recherche lisent, sans rien promettre de plus que la page."""
    org = {"@type": "Organization", "name": "TitiMar Games", "url": SITE["adresse"] + "/",
           "logo": SITE["adresse"] + "/assets/img/favicon-192.png", "email": SITE["courriel"]}
    if m["adresse"] == "/":
        blocs = [org]
    elif m.get("jeu"):
        j = JEUX[m["jeu"]]
        b = {"@type": ["VideoGame", "MobileApplication"], "name": j["nom"], "url": SITE["adresse"] + m["adresse"],
             "description": m["description"], "inLanguage": "fr", "operatingSystem": "Android 7 ou plus récent",
             "applicationCategory": "GameApplication", "genre": "Jeu de société",
             "playMode": "MultiPlayer", "numberOfPlayers": {"@type": "QuantitativeValue", "minValue": 2, "maxValue": 8},
             "image": SITE["adresse"] + f"/assets/img/partage/{m['jeu']}.jpg", "publisher": org}
        if sorti(m["jeu"]):
            b["installUrl"] = adresse_play(m["jeu"])
            b["offers"] = {"@type": "Offer", "price": "0", "priceCurrency": "EUR"}
        blocs = [b]
    else:
        return ""
    return ('<script type="application/ld+json">'
            + json.dumps({"@context": "https://schema.org", "@graph": blocs}, ensure_ascii=False)
            + "</script>\n")


def construire():
    sorties = {}
    css = "\n".join(p.read_text("utf-8").strip() for p in sorted((SOURCE / "style").glob("*.css")))
    css = re.sub(r"/\*(?!!).*?\*/", "", css, flags=re.S)
    css = "\n".join(l.rstrip() for l in css.splitlines() if l.strip()) + "\n"
    sorties["assets/site.css"] = css
    for p in sorted((SOURCE / "donnees").glob("jeu-*.json")):
        d = typo_donnees(json.loads(p.read_text("utf-8")))
        sorties[f"assets/js/donnees-{p.stem[4:]}.js"] = (
            "// Fabriqué par outils/construire.py depuis source/donnees. Ne pas modifier ici.\nexport default "
            + json.dumps(d, ensure_ascii=False, separators=(",", ":")) + ";\n")
    scripts = {p.name: p.read_text("utf-8") for p in sorted((SOURCE / "scripts").glob("*.js"))}
    version = hashlib.sha256((css + "".join(scripts.values()) + "".join(sorties.values())).encode()).hexdigest()[:8]
    for nom, code in scripts.items():
        sorties[f"assets/js/{nom}"] = re.sub(r"(from '\./[\w-]+\.js)'", rf"\1?v={version}'", code)
    plan = []
    for p in sorted((SOURCE / "pages").rglob("*.modele")):
        m, corps = lire(p)
        m["_ld"] = ld(m)
        ctx = {**CONTEXTE, "m": m}
        page = typo_html(gabarit(m, sommaire(rendre(corps, ctx)), version))
        sorties[m["fichier"]] = page
        if not m.get("noindex"):
            plan.append((SITE["adresse"] + m["adresse"], m.get("date", SITE["mise_a_jour"])))
    plan.sort(key=lambda x: (x[0].count("/"), x[0]))
    sorties["sitemap.xml"] = ('<?xml version="1.0" encoding="UTF-8"?>\n'
                              '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                              + "".join(f"  <url><loc>{u}</loc><lastmod>{d}</lastmod></url>\n" for u, d in plan)
                              + "</urlset>\n")
    sorties["robots.txt"] = ("User-agent: *\nAllow: /\nDisallow: /source/\nDisallow: /outils/\n\n"
                             f"Sitemap: {SITE['adresse']}/sitemap.xml\n")
    return sorties


if __name__ == "__main__":
    ecarts = 0
    for chemin, contenu in construire().items():
        f = RACINE / chemin
        if "--verifier" in sys.argv:
            if not f.exists() or f.read_text("utf-8") != contenu:
                print("à reconstruire :", chemin)
                ecarts += 1
        else:
            f.parent.mkdir(parents=True, exist_ok=True)
            if not f.exists() or f.read_text("utf-8") != contenu:
                f.write_text(contenu, "utf-8")
                print("écrit :", chemin, f"{len(contenu.encode()) // 1024} Ko")
    if ecarts:
        sys.exit(1)
