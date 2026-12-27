// L'adresse des affiches et des codes à viser : sur Android, droit au Play Store.
const jeu = document.querySelector('[data-installer]');
if (jeu.dataset.installer && /Android/i.test(navigator.userAgent)) location.replace(jeu.dataset.installer);
