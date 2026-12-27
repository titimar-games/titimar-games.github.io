#!/usr/bin/env python3
"""Reprend dans les deux jeux les cartes et les questions que le site fait jouer.

    python3 outils/extraire.py /chemin/Kikoukoi /chemin/Capacap

Seul ce qui est nommé ici sort des jeux : des cartes sans personne vivante ni
marque, et rien d'autre. Écrit source/donnees/jeu-kikoukoi.json et jeu-capacap.json.
"""
import glob
import json
import re
import sys
from pathlib import Path

SORTIE = Path(__file__).resolve().parent.parent / "source/donnees"
KIKOUKOI, CAPACAP = map(Path, sys.argv[1:3])
sans_emoji = lambda t: re.sub(r"\s*[\U0001F000-\U0001FAFF\u2600-\u27BF\uFE0F]+", "", t).strip()

# ------------------------------------------------------------- Kikoukoi --

# La carte du jour suit cet ordre, depuis le 27 décembre 2026.
CARTES = """kou-facile-0063 koi-facile-0088 koi-moyen-0102 kou-facile-0003 ki-moyen-0057
koi-facile-0102 kou-facile-0035 koi-difficile-0141 kou-moyen-0050 koi-facile-0010
ki-facile-0005 kou-difficile-0050 koi-facile-0076 kou-facile-0014 koi-moyen-0071
kou-moyen-0067 koi-facile-0044 ki-facile-0081 kou-difficile-0033 koi-difficile-0102
koi-moyen-0011 kou-facile-0053 koi-facile-0132 ki-facile-0017 kou-facile-0069
koi-difficile-0094 koi-moyen-0021 kou-moyen-0044 koi-facile-0140 ki-moyen-0081
koi-difficile-0006 kou-difficile-0053 koi-facile-0138 ki-moyen-0017 koi-moyen-0140
koi-difficile-0134""".split()

# Ce qu'un joueur tape et que l'arbitre accepterait.
AUTRES = {
    "kou-facile-0063": ["pole nord geographique"], "koi-moyen-0102": ["jet lag", "jetlag"],
    "kou-facile-0003": ["mont everest", "chomolungma"], "ki-moyen-0057": ["apicultrice"],
    "koi-facile-0102": ["aurores boreales", "aurore polaire"], "kou-facile-0035": ["new york city", "nyc"],
    "kou-moyen-0050": ["grand canyon du colorado"], "ki-facile-0005": ["colomb"],
    "kou-facile-0014": ["boite de nuit", "boite", "club", "dancing"], "koi-moyen-0071": ["roadtrip", "road trip"],
    "ki-facile-0081": ["veto", "veterinaire"], "koi-moyen-0011": ["loup gris"],
    "kou-facile-0053": ["foret amazonienne", "foret d amazonie", "amazone"], "ki-facile-0017": ["polo"],
    "kou-moyen-0044": ["grande barriere", "barriere de corail", "recif corallien"],
    "koi-difficile-0006": ["saint jacques de compostelle", "chemin de saint jacques", "compostelle",
                           "chemins de compostelle", "chemin de saint jacques de compostelle"],
    "kou-difficile-0053": ["parc de yellowstone"], "ki-moyen-0017": ["amundsen"],
    "koi-difficile-0102": ["routes de la soie"], "koi-moyen-0021": ["safari photo"],
}

# Trois premiers indices par thème, pour l'explorateur de la page Kikoukoi.
THEMES_K = [
    ("Géographie, Voyages & Monde", "#2e9be0", True, "kou-facile-0069 koi-moyen-0021 kou-facile-0003"),
    ("Nature, Animaux & Environnement", "#7fbf3c", True, "koi-difficile-0141 koi-facile-0076 koi-facile-0140"),
    ("Cinéma, Séries & Animation", "#e24c5b", True, "koi-facile-0082 koi-facile-0242 koi-moyen-0099"),
    ("Musique, Spectacle & Médias", "#a85be0", True, "koi-facile-0234 koi-facile-0218 kou-facile-0014"),
    ("Histoire & Civilisations", "#b07a3c", False, "koi-facile-0007 kou-moyen-0028 koi-facile-0307"),
    ("Sciences, Médecine & Espace", "#17bfa6", False, "kou-facile-0031 kou-facile-0054 kou-moyen-0125"),
    ("Technologie, Inventions & Transports", "#3cc8e0", False, "kou-facile-0144 kou-moyen-0047 kou-facile-0008"),
    ("Jeux vidéo & Geek", "#5b6ce0", False, "koi-facile-0249 kou-facile-0021 koi-facile-0248"),
    ("Sport, Compétition & Exploits", "#34c759", False, "koi-moyen-0191 koi-facile-0190 koi-facile-0238"),
    ("Littérature, BD, Mythes & Imaginaire", "#d9713c", False, "kou-facile-0052 ki-facile-0151 koi-facile-0121"),
    ("Arts, Architecture, Mode & Patrimoine", "#e0a93c", False, "koi-facile-0001 kou-facile-0001 kou-facile-0097"),
    ("Cuisine, Société & Culture populaire", "#c64f7a", False, "koi-facile-0020 kou-facile-0010 koi-facile-0083"),
]

toutes = {}
for f in sorted(glob.glob(str(KIKOUKOI / "content/raw/[0-9]*.json"))):
    d = json.load(open(f, encoding="utf-8"))
    for k in ("ki", "kou", "koi"):
        for c in d.get(k, []):
            toutes[c["id"]] = c

cartes = []
for i in CARTES:
    c = toutes[i]
    cartes.append({"f": i.split("-")[0], "n": c["niveau"], "t": c["theme"], "r": c["reponse"],
                   "a": sorted(set(c["alts"] + AUTRES.get(i, []))),
                   "i": [sans_emoji(x["indice"]) for x in c["indicesRapides"]], "s": sans_emoji(c["info"])})
assert all([x["d"] for x in toutes[i]["indicesRapides"]] == [10, 7, 4, 2, 1] for i in CARTES)

themes = []
for nom, coul, libre, ids in THEMES_K:
    e = []
    for i in ids.split():
        c = toutes[i]
        assert c["theme"] == nom, (i, c["theme"])
        e.append({"f": i.split("-")[0], "i": sans_emoji(c["indicesRapides"][0]["indice"]), "r": c["reponse"]})
    themes.append({"nom": nom, "c": coul, "libre": libre, "e": e})

(SORTIE / "jeu-kikoukoi.json").write_text(
    json.dumps({"depuis": "2026-12-27", "cartes": cartes, "themes": themes}, ensure_ascii=False, indent=1), "utf-8")

# -------------------------------------------------------------- Capacap --

QUESTIONS = {
    "cinema": "0143 0147 0149 0235 0236 0445 0446 0449",
    "geographie": "0039 0067 0108 0092 0288 0294 0300 0324 0333 0339 0411",
    "insolite": "0070 0089 0092 0099 0140 0352 0358 0380 0383 0415 0418 0476",
    "musique": "0007 0011 0014 0051 0056 0057 0060 0093 0097 0101 0224 0329",
    "sport": "0354 0356 0220 0223 0272 0276 0063 0089 0121 0156 0157 0181",
}
AUTRES_C = {
    "Vers l'arrière": ["arriere", "en arriere", "derriere"], "Botter en touche": ["renvoyer en touche", "mettre en touche"],
    "Une langue aztèque": ["nahuatl", "azteque", "aztèques"], "L'inuit": ["inuktitut", "inuits"],
    "Mourir": ["deceder", "mort", "etre mort"], "12": ["douze"], "18": ["dix-huit", "dix huit"],
    "25": ["vingt-cinq", "vingt cinq"], "La suite de Fibonacci": ["fibonacci"], "5": ["cinq"],
    "Madame Butterfly": ["butterfly"], "La boue": ["gadoue"], "Blanches": ["blanc", "blanche", "en blanc"],
    "L'allemand": ["allemagne"], "Un fromage": ["fromage", "meule de fromage"], "La mousson": ["moussons"],
    "Des cartons": ["carton", "intertitre", "du texte", "des textes", "des panneaux"], "Un bunker": ["bunkers"],
    "Harold Lloyd": ["lloyd"], "Le clap": ["claquette", "clapet"], "Le perchiste": ["perchman"],
    "La capture de mouvement": ["motion capture", "mocap"], "Le stop-motion": ["stop motion", "image par image"],
    "Le storyboard": ["story board", "scenarimage"], "Le steeple": ["steeple chase", "3000 steeple"],
    "Le Japon": ["japon"], "La boxe": ["boxe anglaise"], "Le crissement": ["crisser"], "Le basque": ["euskara"],
}
THEMES_C = [
    ("cinema", "Cinéma & Séries", "#e24c5b", True), ("geographie", "Géographie", "#2e9be0", True),
    ("insolite", "Insolite & Culture G", "#e0c93c", True), ("musique", "Musique", "#a85be0", True),
    ("sport", "Sport", "#34c759", True), ("animaux", "Animaux", "#7fbf3c", False),
    ("art", "Art & Monuments", "#e0a93c", False), ("people", "Célébrités & People", "#e05ba8", False),
    ("cuisine", "Cuisine & Gastronomie", "#c64f7a", False), ("histoire", "Histoire", "#b07a3c", False),
    ("jeuxvideo", "Jeux vidéo & Geek", "#5b6ce0", False), ("litterature", "Littérature & BD", "#d9713c", False),
    ("mythologie", "Mythologie & Croyances", "#8c7ae0", False), ("sciences", "Sciences & Nature", "#17bfa6", False),
    ("techno", "Technologie & Web", "#3cc8e0", False),
]
# Le mur ne nomme ni marque, ni licence, ni personne, ni alcool.
JAMAIS = re.compile(
    r"Disney|Pixar|Ghibli|Star Wars|Harry Potter|Seigneur|Marvel|Bond|Funès|Simpson|Friends|Thrones|Mario|Nintendo|"
    r"Zelda|Pokémon|Sonic|PlayStation|Xbox|Pac-Man|Tetris|Minecraft|Fortnite|GTA|Sims|Final Fantasy|Astérix|Tintin|"
    r"Google|Wikipédia|YouTube|Facebook|Instagram|TikTok|Apple|Microsoft|Windows|Bluetooth|Wi-Fi|NBA|Formule 1|"
    r"Eurovision|Oscars|César|Ligue des|vins|bière|Cocktails|alcools|Picasso|Van Gogh|esclavage|islam|judaïsme|"
    r"christianisme|bouddhisme|hindouisme|Testament|religi|funéraires|fortunes|Ferm", re.I)

questions, murs = [], {}
for t, nom, coul, libre in THEMES_C:
    d = json.load(open(CAPACAP / f"content/raw/{t}.json", encoding="utf-8"))
    vus = []
    for q in d["questions"]:
        if q["sub"] not in vus and not JAMAIS.search(q["sub"]):
            vus.append(q["sub"])
    murs[t] = vus
    if t in QUESTIONS:
        par = {q["id"][-4:]: q for q in d["questions"]}
        for i in QUESTIONS[t].split():
            q = par[i]
            assert q["a"] in q["choices"] and len(q["choices"]) == 4
            questions.append({"t": t, "s": q["sub"], "d": q["d"], "q": q["q"], "r": q["a"],
                              "a": sorted(set((q.get("alt") or []) + AUTRES_C.get(q["a"], []))),
                              "c": q["choices"], "i": q["info"]})

(SORTIE / "jeu-capacap.json").write_text(
    json.dumps({"themes": [{"id": t, "nom": n, "c": c, "libre": l} for t, n, c, l in THEMES_C],
                "questions": questions}, ensure_ascii=False, indent=1), "utf-8")
(SORTIE / "sous-themes.json").write_text(json.dumps(murs, ensure_ascii=False, indent=1), "utf-8")
print(len(cartes), "cartes,", sum(len(t["e"]) for t in themes), "premiers indices,",
      len(questions), "questions,", sum(map(len, murs.values())), "sous-thèmes au mur")
