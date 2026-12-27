# TitiMar Games — le site

Le site du studio, servi par GitHub Pages : <https://titimar-games.github.io>.

HTML, CSS et JavaScript écrits sans bibliothèque, fabriqués par un script
Python sans dépendance. Aucun appel à un autre site, aucun cookie.

| Page | Adresse |
|---|---|
| L'accueil | `/` |
| Kikoukoi, et son installation | `/kikoukoi/` · `/kikoukoi/installer/` |
| Capacap, et son installation | `/capacap/` · `/capacap/installer/` |
| L'aide | `/aide.html` |
| Confidentialité de chaque jeu | `/kikoukoi/confidentialite.html` · `/capacap/confidentialite.html` |
| Conditions d'utilisation et de vente | `/conditions.html` |
| Mentions légales | `/mentions-legales.html` |

```bash
python3 outils/construire.py    # fabrique les pages depuis source/
python3 outils/verifier.py      # contrôle tout, avant de pousser
python3 -m http.server 8765     # puis http://127.0.0.1:8765
```

Les faits (prix, identité, état des magasins) sont dans `source/site.json`. Les
règles du site sont dans `CLAUDE.md`.

Les polices sont sous licence SIL OFL, jointe dans `assets/polices/`. Les
textes, les images et les mascottes appartiennent à TitiMar Games.
