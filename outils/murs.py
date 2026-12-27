"""Le carreau du mur de cartes : 20 × 5 = 100 cartes.

Le mur le répète exactement 4 × 5 fois (2 × 10 sur un téléphone) : 2 000 cartes,
ni plus ni moins. Les couleurs sont celles de KI, KOU et KOI, au hasard : elles
ne comptent rien, elles font joli.
"""
import pathlib
import random

RACINE = pathlib.Path(__file__).resolve().parent.parent
TONS = ["#e9a93c", "#c98a26", "#3c9be0", "#2b7cbb", "#2fbf8f", "#23946f"]


def carreau(couleurs, colonnes, lignes, graine, l=10, h=12, marge=1.1, rayon=1.4):
    des = random.Random(graine)
    traits = {c: [] for c in couleurs}
    avant = None
    for y in range(lignes):
        for x in range(colonnes):
            c = des.choice([c for c in couleurs if c != avant] or couleurs)
            avant = c
            traits[c].append(f"M{x * l + l / 2:g} {y * h + marge + rayon:g}v{h - 2 * (marge + rayon):g}")
    corps = "".join(f'<path stroke="{c}" d="{"".join(d)}"/>' for c, d in traits.items() if d)
    larg = l - 2 * marge
    # un trait épais à bouts carrés : la carte la plus courte à écrire
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {colonnes * l} {lignes * h}" preserveAspectRatio="none">'
            f'<g stroke-width="{larg:g}" fill="none">{corps}</g></svg>')


if __name__ == "__main__":
    dossier = RACINE / "assets/img/murs"
    dossier.mkdir(parents=True, exist_ok=True)
    (dossier / "kikoukoi.svg").write_text(carreau(TONS, 20, 5, 7), encoding="utf-8")
    (dossier / "kikoukoi-essai.svg").write_text(carreau(["#fff2d6"], 20, 1, 1), encoding="utf-8")
    print("murs écrits")
