# CLAUDE.md — le site de TitiMar Games

Le site du studio : l'accueil, une page par jeu, l'aide, et les pages légales
que la loi et les magasins exigent. GitHub Pages le sert depuis `main`, à la
racine : **ce qui arrive sur `main` est en ligne une minute plus tard.** On
travaille donc sur une branche, et `main` n'avance que sur un site relu.

## Comment il est fait

**Les pages se fabriquent, elles ne s'écrivent pas à la main.** Tout vit dans
`source/` ; `outils/construire.py` écrit le reste. Une retouche faite dans un
`.html`, dans `assets/site.css` ou dans `assets/js/` disparaît à la fabrication
suivante, et `verifier.py` la dénonce.

| Où | Ce qu'on y trouve |
|---|---|
| `source/site.json` | **tous les faits** : identité, prix, état de chaque magasin, médiateur, date |
| `source/pages/*.modele` | une page par fichier : quelques lignes d'en-tête, `---`, puis du HTML |
| `source/fragments/` | ce qui sert à plusieurs pages : démonstrations, offre, confidentialité |
| `source/style/*.css` | les feuilles, assemblées en `assets/site.css` |
| `source/scripts/*.js` | les démonstrations, sans aucune bibliothèque |
| `source/donnees/` | les vraies cartes et questions des démonstrations, tirées des jeux |

```bash
python3 outils/construire.py             # fabrique les pages
python3 outils/verifier.py               # liens, images, textes, mentions obligatoires
python3 outils/verifier.py --externes    # et les adresses des autres sites
python3 -m http.server 8765              # puis http://127.0.0.1:8765
node outils/partage.js                   # les images de partage ; demande Playwright
```

**`verifier.py` passe sans une faute avant de pousser.** Il contrôle aussi le
droit : l'encadré officiel des garanties mot pour mot, les phrases que la loi
impose sur chaque page, les adresses promises, la balise de Google.

## Le jour où un jeu sort

1. Dans `source/site.json`, passer le `play` du jeu de `bientot` à
   `disponible` ;
2. `python3 outils/construire.py`, puis `python3 outils/verifier.py` ;
3. pousser sur `main`.

Tous les boutons du site s'allument d'un coup : le badge « Disponible sur
Google Play » remplace « Bientôt », le premier bouton de l'accueil devient
« Installer Kikoukoi », la barre « Installer » apparaît sur téléphone, et
`/<jeu>/installer/` envoie droit au Play Store.

**La vérification refuse un jeu en vente tant qu'il reste quelque chose à
remplir.** Aujourd'hui : le téléphone professionnel et le médiateur de la
consommation, tous deux dans `site.json`. Ce n'est pas un caprice : la loi les
exige avant la première vente.

Pour l'App Store, plus tard : `appstore` et `appstore_adresse`, et le badge
d'Apple à poser dans `assets/img/magasins/`.

## Les règles

- **Rien n'est chargé ailleurs que sur le site.** Polices taillées et servies
  avec lui, aucun script tiers, aucune mesure d'audience, rien d'enregistré
  dans le navigateur. C'est ce qui permet d'écrire « aucun cookie » en pied de
  page, et de se passer de bandeau de consentement.
- **Les adresses sont promises, elles ne changent plus.**
  `kikoukoi/confidentialite.html`, `capacap/confidentialite.html`,
  `mentions-legales.html` et `conditions.html` sont citées par les jeux et les
  fiches des magasins ; `aide.html` est l'adresse d'assistance ;
  `kikoukoi/installer/` et `capacap/installer/` sont dans les codes à scanner,
  donc sur du papier. `app-ads.txt` viendra à la racine, avec la ligne
  qu'AdMob donne.
- **La balise `google-site-verification` de l'accueil ne part jamais.** Elle
  prouve à Google que le site est au studio, et la Play Console s'appuie
  dessus. Ce n'est pas un secret, elle est faite pour être publique.
- **Rien ne s'invente.** Ni avis de joueur, ni nombre de téléchargements, ni
  note, ni classification d'âge avant qu'elle soit accordée. Ce qui reste à
  remplir porte la classe `a-completer`.
- **Les chiffres viennent des jeux.** 2 000 cartes et 80 à l'essai pour
  Kikoukoi, 7 200 questions et 300 à l'essai pour Capacap. Un contenu qui
  change dans un jeu se reporte ici.
- **L'identité de l'éditeur vient du registre** (annuaire des entreprises,
  SIREN dans les mentions légales). C'est une entreprise individuelle : ni
  capital ni dénomination sociale, et la loi veut son nom suivi de « EI ».
- **La TVA** : franchise en base, d'où « TVA non applicable, article 293 B du
  CGI ». Le numéro intracommunautaire est à demander aux impôts ; le jour où il
  arrive, il va dans `tva_intracommunautaire`. Google et Apple, eux, collectent
  et reversent la TVA des achats faits par les joueurs.
- **Une page légale qui change de fond change sa date**, dans l'en-tête de son
  modèle ; le plan du site suit tout seul.
- **À partir de 13 ans.** On n'écrit jamais « jeux pour enfants » : les deux
  magasins en tireraient d'autres obligations. Aucune allusion à l'alcool.
- **Les badges des magasins sont ceux des magasins**, jamais redessinés ni
  déformés, et seulement quand le jeu y est.
- **`404.html` prend des chemins absolus** : GitHub Pages le sert à n'importe
  quelle profondeur.

## Le dessin et le ton

**Une soirée, du coup de sonnette au dernier manteau.** L'accueil avance avec
l'heure, de 20 h 30 à 00 h 12 ; les fonds sont des affiches en aplats, à
cercles concentriques ; les joueurs sont des pions. Chaque jeu garde son
univers : Kikoukoi dans la nuit de la lampe (Fraunces), Capacap sur le
parchemin de la salle des ventes (Bricolage Grotesque), le studio entre les
deux (Rubik). Le texte courant est partout en Figtree.

On vouvoie, on va au fait, et l'on s'autorise un sourire par paragraphe, pas
deux. Les pages légales disent d'abord l'essentiel en clair, puis le droit.

**Les démonstrations rejouent la vraie règle avec de vraies cartes.** Une règle
qui change dans un jeu se reporte ici.

**Les mascottes viennent des originaux du propriétaire**, détourées une à une et
contrôlées sur fond clair et sur fond sombre. On ne les redétoure pas, on ne
les redessine pas. `renard/<pose>-400.webp` et `-760.webp` ; `castor/` de même.

Tout se lit sans script, tout se joue au clavier, et rien ne bouge chez qui a
demandé moins d'animations.

Les jeux vivent dans `titimar-games/Kikoukoi` et `titimar-games/Capacap`. La
marche à suivre jusqu'au Play Store est dans `PUBLIER.md` du premier.
