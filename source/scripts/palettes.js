// La section prend les vraies couleurs de l'ambiance choisie, et le vrai écran du jeu.
export function monter(section) {
  const jeu = section.dataset.palettes, img = section.querySelector('.palettes__tel img');
  section.querySelector('.nuancier').addEventListener('change', (e) => {
    const etiquette = e.target.closest('label');
    for (const v of ['fond', 'surface', 'carte', 'accent', 'texte', 'sourdine', 'bord', 'ombre', 'sur-accent']) section.style.setProperty(`--${v}`, etiquette.style.getPropertyValue(`--${v}`));
    section.style.setProperty('--etiquette', etiquette.style.getPropertyValue('--texte'));
    section.style.setProperty('--anneau', etiquette.style.getPropertyValue('--accent'));
    const n = new Image(); n.src = `/assets/img/ecrans/${jeu}/palette-${e.target.value}.webp`;
    n.decode().catch(() => {}).then(() => { if (e.target.checked) { img.removeAttribute('srcset'); img.src = n.src; } });
  });
}
