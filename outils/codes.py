#!/usr/bin/env python3
"""Dessine les codes à viser avec un téléphone (assets/img/codes/*.svg).

    pip install segno && python3 outils/codes.py

Chaque code mène à /<jeu>/installer/, une adresse qui ne changera jamais :
elle envoie au Play Store le jour où le jeu y est, et présente le jeu avant.
Un code imprimé sur une affiche reste donc bon pour toujours.
"""
import json
from pathlib import Path

import segno

RACINE = Path(__file__).resolve().parent.parent
SITE = json.loads((RACINE / "source/site.json").read_text("utf-8"))
sortie = RACINE / "assets/img/codes"
sortie.mkdir(exist_ok=True)
for jeu in SITE["jeux"]:
    code = segno.make(f"{SITE['adresse']}/{jeu}/installer/", error="m")
    code.save(str(sortie / f"{jeu}.svg"), border=1, dark="#0b0f1a", light="#ffffff", xmldecl=False, svgns=True, omitsize=True)
    print(jeu, code.designator, f"{(sortie / f'{jeu}.svg').stat().st_size} octets")
