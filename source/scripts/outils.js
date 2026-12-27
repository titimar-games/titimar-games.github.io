// Ce que les démonstrations partagent. Rien n'est envoyé, rien n'est enregistré.

export const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const souris = matchMedia('(hover: hover) and (pointer: fine)').matches;

/** Les espaces et les apostrophes que le français demande. */
export const fr = (t) => String(t).replace(/(?<=\S)'/g, '’').replace(/ ([?!;])/g, '\u202f$1').replace(/ ([:»%€])/g, '\u00a0$1').replace(/« /g, '«\u00a0');

/** Fabrique un élément. Les textes passent par `fr`, jamais par innerHTML. */
export function h(balise, props = {}, ...enfants) {
  const e = document.createElement(balise);
  for (const [k, v] of Object.entries(props)) {
    if (v === false || v == null) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'style') e.style.cssText = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...enfants.flat().filter((x) => x != null && x !== false).map((x) => (typeof x === 'string' ? fr(x) : x)));
  return e;
}

const ARTICLE = /^(?:l|le|la|les|un|une|des|du|de|d|the) (?=\S)/;

export function simplifier(texte) {
  let t = texte.toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  for (let avant = ''; avant !== t;) { avant = t; t = t.replace(ARTICLE, ''); }
  return t;
}

/** Fautes de frappe entre deux mots : ajout, oubli, remplacement, inversion. */
function fautes(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

const BANALS = new Set(['grand', 'grande', 'mont', 'parc', 'ville', 'saint', 'boite', 'suite']);
const tolerance = (n) => (n <= 4 ? 0 : n <= 7 ? 1 : 2);

/** 'oui', 'proche', 'non' ou 'vide', avec l'indulgence d'un arbitre de bonne humeur. */
export function juger(saisie, acceptees) {
  const s = simplifier(saisie);
  if (!s) return 'vide';
  let proche = false;
  for (const brute of acceptees) {
    const r = simplifier(brute);
    if (!r) continue;
    if (s === r) return 'oui';
    const chiffres = /^\d+$/.test(r);
    if ((chiffres || r.length > 2) && ` ${s} `.includes(` ${r} `)) return 'oui';
    if (chiffres) continue;
    const n = fautes(s, r);
    if (n <= tolerance(r.length)) return 'oui';
    if (r.length > 4 && n <= tolerance(r.length) + 1) proche = true;
    const mots = s.split(' ');
    if (r.split(' ').some((m) => m.length > 3 && !BANALS.has(m) && mots.some((x) => fautes(x, m) <= tolerance(m.length)))) proche = true;
  }
  return proche ? 'proche' : 'non';
}

/** Change la pose d'une mascotte une fois l'image prête, sans clignoter. */
export function poser(img, pose) {
  if (img.dataset.pose === pose) return;
  img.dataset.pose = pose;
  const neuf = (t) => t.replace(/(\/(?:renard|castor)\/)[a-z-]+?(-\d+\.webp)/g, `$1${pose}$2`);
  const i = new Image();
  i.sizes = img.sizes; i.srcset = neuf(img.srcset); i.src = neuf(img.src);
  i.decode().catch(() => {}).then(() => {
    if (img.dataset.pose !== pose) return;
    img.srcset = i.srcset; img.src = i.src;
    img.classList.remove('saute'); void img.offsetWidth; img.classList.add('saute');
  });
}

export function rejouer(e, classe) {
  e.classList.remove(classe); void e.offsetWidth; e.classList.add(classe);
}

export function confettis(depuis, couleurs, combien = 36) {
  if (calme) return;
  const r = depuis.getBoundingClientRect();
  const boite = h('div', { class: 'confettis', 'aria-hidden': 'true' });
  document.body.append(boite);
  for (let k = 0; k < combien; k++) {
    const t = 7 + Math.random() * 8;
    const c = h('i', { style: `left:${r.left + r.width * (.2 + .6 * Math.random())}px;top:${r.top + r.height * .4}px;width:${t}px;height:${t * (k % 3 ? .55 : 1)}px;background:${couleurs[k % couleurs.length]};border-radius:${k % 3 ? 2 : 50}${k % 3 ? 'px' : '%'}` });
    boite.append(c);
    const x = (Math.random() - .5) * Math.min(620, innerWidth * .95), y = -130 - Math.random() * 230, w = (Math.random() - .5) * 1100;
    c.animate([
      { transform: 'none', easing: 'cubic-bezier(.1,.7,.4,1)' },
      { transform: `translate(${x}px,${y}px) rotate(${w * .5}deg)`, offset: .36, easing: 'cubic-bezier(.5,0,.9,.6)' },
      { transform: `translate(${x * 1.25}px,${y + 560}px) rotate(${w}deg)`, opacity: 0 },
    ], { duration: 1700 + Math.random() * 900, fill: 'forwards' });
  }
  setTimeout(() => boite.remove(), 2800);
}

/** Partage du téléphone, ou copie sur un ordinateur. Rien ne passe par nous. */
export async function partager(texte, ancre, bouton) {
  const adresse = `${location.origin}/${ancre}`;
  if (navigator.share && !souris) {
    try { await navigator.share({ text: texte, url: adresse }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const tout = `${texte}\n${adresse}`;
  try { await navigator.clipboard.writeText(tout); } catch {
    const z = h('textarea', { style: 'position:fixed;opacity:0' });
    z.value = tout; document.body.append(z); z.select(); document.execCommand('copy'); z.remove();
  }
  const e = bouton.querySelector('span') ?? bouton, avant = e.textContent;
  e.textContent = fr('Copié, à coller où vous voulez');
  bouton.disabled = true;
  setTimeout(() => { e.textContent = avant; bouton.disabled = false; }, 2400);
}

export const points = (n) => `${n} point${Math.abs(n) > 1 ? 's' : ''}`;
export const hasard = (t) => t[Math.floor(Math.random() * t.length)];
export function melanger(t) {
  const m = [...t];
  for (let i = m.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [m[i], m[j]] = [m[j], m[i]]; }
  return m;
}
/** Le curseur va au résultat, sans faire sauter la page. */
export function regarder(e) {
  e.focus({ preventScroll: true });
  e.scrollIntoView({ block: 'nearest', behavior: calme ? 'auto' : 'smooth' });
}
