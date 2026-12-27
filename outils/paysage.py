#!/usr/bin/env python3
"""Dessine le paysage de l'accueil : celui du logo, avec des pions autour d'un téléphone."""
import random
from pathlib import Path

random.seed(7)
SAPIN = "M0-100 21-64H11L31-33H16L41 4H6V16H-6V4H-41L-16-33H-31L-11-64H-21Z"
PION = "M0-57a11.5 11.5 0 0 1 7.6 20.2c2.4 8.6 5.4 15 9.6 21.9C20.100-10.100 18-3.600 11.600-3.600H-11.600c-6.200 0-8.500-6.600-5.600-11.400 4.200-6.900 7.200-13.300 9.600-21.900A11.500 11.500 0 0 1 0-57Z"


def bois(xs, y, couleur, bas, haut):
    s = f'<g fill="{couleur}">'
    for x in xs:
        s += f'<path transform="translate({x} {y}) scale({random.uniform(bas, haut):.2f})" d="{SAPIN}"/>'
    return s + "</g>"


def crete(x):
    """La hauteur de la colline de devant, là où les pions se posent."""
    p = [(0, 392), (330, 322), (660, 330), (900, 362)]
    a, b = 0.0, 1.0
    for _ in range(40):
        t = (a + b) / 2
        bx = sum(c * q[0] for c, q in zip(((1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3), p))
        a, b = (t, b) if bx < x else (a, t)
    return sum(c * q[1] for c, q in zip(((1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3), p))


s = '<svg class="paysage" viewBox="0 0 1440 420" aria-hidden="true" focusable="false">'
s += bois((28, 86, 132, 196, 252, 1112, 1176, 1240, 1300, 1352, 1410), 246, "#b8441f", .75, 1.25)
s += '<path fill="#b8441f" d="M0 232C190 190 420 214 640 262s430 40 800-34v192H0z"/>'
s += ('<g fill="#7a2f22" transform="translate(74 6)"><path d="M838 330c38-62 92-92 146-92s110 34 148 92v64H838z"/>'
      '<path d="M955 240v-16c0-4 3-7 7-7h15v-34a17 17 0 1 1 14 0v34h15c4 0 7 3 7 7v16z"/></g>')
s += bois((4, 58, 118, 1262, 1318, 1378, 1430), 338, "#5c2523", 1.15, 1.75)
s += '<path fill="#5c2523" d="M0 312C240 252 470 282 760 326s480 30 680-28v122H0z"/>'
# le téléphone, sa lueur, et la tablée
cx = 712
cy = crete(cx)
s += (f'<g transform="translate({cx} {cy:.0f})"><circle cy="-22" r="104" fill="#7a3026"/><circle cy="-22" r="72" fill="#a8502c"/>'
      '<circle cy="-22" r="44" fill="#f0a04b"/></g>')
s += '<path fill="#0c0a1e" d="M0 392C330 322 660 330 900 362s380 32 540 6v52H0z"/><g fill="#0c0a1e">'
for dx, e, r in ((-128, 1.02, 7), (-88, 1.24, 4), (-46, 1.06, 9), (47, 1.12, -8), (90, .98, -4), (131, 1.2, -7)):
    s += f'<path transform="translate({cx + dx} {crete(cx + dx) + 5:.0f}) rotate({r}) scale({e})" d="{PION}"/>'
s += (f'</g><g transform="translate({cx} {cy - 2:.0f}) rotate(7)"><rect x="-13" y="-46" width="26" height="46" rx="6" fill="#0c0a1e"/>'
      '<rect x="-9.500" y="-42" width="19" height="38" rx="3" fill="#fff0cf"/></g></svg>\n')
sortie = Path(__file__).resolve().parent.parent / "source/fragments/paysage.modele"
sortie.write_text(s.replace(".100", ".1").replace(".600", ".6").replace(".200", ".2").replace(".500", ".5").replace(".400", ".4").replace(".900", ".9").replace(".300", ".3"), "utf-8")
print(len(s))
