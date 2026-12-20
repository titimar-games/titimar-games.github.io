# CLAUDE.md — le site de TitiMar Games

Le site du studio : l'accueil, une page par jeu, et les pages légales que la
loi et le Play Store exigent. GitHub Pages le sert depuis `main`, à la racine :
**ce qui arrive sur `main` est en ligne une minute plus tard.** On travaille
donc sur une branche, et `main` n'avance que sur un site relu.

## Les règles

- **Rien n'est chargé ailleurs que sur le site.** Polices taillées et servies
  avec lui, aucun script tiers, aucune mesure d'audience. C'est ce qui permet
  d'écrire « aucun cookie » en pied de page, et de se passer de bandeau de
  consentement. Une police de Google Fonts enverrait l'adresse de chaque
  visiteur à Google.
- **Les adresses sont promises, elles ne changent plus.** Le jeu Kikoukoi
  affiche `kikoukoi/confidentialite.html` et `mentions-legales.html` dans ses
  Réglages (lot 20), et la fiche du Play Store les cite. `app-ads.txt` viendra
  à la racine, avec la ligne qu'AdMob donne.
- **Ce qui reste à remplir porte la classe `a-completer`**, surligné et
  souligné de tirets. Rien ne s'invente : le propriétaire le fournit.
- **L'identité de l'éditeur vient du registre** (annuaire des entreprises,
  SIREN dans les mentions légales). C'est une entreprise individuelle : ni
  capital ni dénomination sociale, et la loi veut son nom suivi de « EI ».
  Aucun numéro de TVA intracommunautaire — VIES le dit invalide —, d'où
  « TVA non applicable, article 293 B du CGI ».
- **Chaque jeu garde son univers.** Kikoukoi en lampe de nuit (Fraunces),
  Capacap sur parchemin (Bricolage), l'accueil aux couleurs du logo
  (Figtree). Les démonstrations rejouent la vraie règle avec de vraies
  cartes : une règle qui change dans un jeu se reporte ici.
- **Une page légale qui change de fond change sa date** « Dernière mise à
  jour », et `sitemap.xml` la sienne.
- **`404.html` prend des chemins absolus** : GitHub Pages le sert à n'importe
  quelle profondeur.
- **La balise `google-site-verification` de l'accueil ne part jamais.** Elle
  prouve à Google Search Console que le site est au studio, et la Play Console
  s'appuie sur cette preuve pour le site du compte développeur. Google la
  relit de temps en temps : retirée, la propriété se perd. Ce n'est pas un
  secret, elle est faite pour être publique.

Les jeux vivent dans `titimar-games/Kikoukoi` et `titimar-games/Capacap`. La
marche à suivre jusqu'au Play Store est dans `PUBLIER.md` du premier.
