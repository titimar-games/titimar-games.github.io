// Les images qui s'affichent quand on partage un lien du site (1200 × 630).
//
//     python3 -m http.server 8765 &        # à la racine du site
//     node outils/partage.js               # il faut Playwright et Chromium
//
// Elles se composent avec les polices, les couleurs et les mascottes du site :
// à refaire quand un nom, un titre ou une mascotte change.
const { chromium } = require('playwright');
const SITE = process.argv[2] || 'http://127.0.0.1:8765';

const socle = (fond, corps, style = '') => `<!doctype html><html lang="fr"><head><meta charset="utf-8">
<link rel="stylesheet" href="${SITE}/assets/site.css"><style>
html, body { width: 1200px; height: 630px; min-height: 0; overflow: hidden; background: ${fond}; display: block; }
.o { position: absolute; border-radius: 50%; translate: -50% -50%; aspect-ratio: 1; }
.t { position: absolute; left: 74px; z-index: 3; }
img, svg.mot { position: absolute; max-width: none; z-index: 2; }
svg.mot { left: 74px; bottom: 56px; height: 62px; width: auto; }
${style}</style></head><body>${corps}</body></html>`;

const anneaux = (x, y, couleur, tailles) => tailles
  .map(([d, a]) => `<i class="o" style="left:${x}px;top:${y}px;width:${d}px;background:${couleur};opacity:${a}"></i>`).join('');

const images = {
  studio: (mot) => socle('#ef5b27', `
    ${anneaux(860, 420, '#f26a2d', [[1700, 1]])}${anneaux(860, 420, '#f67f35', [[1330, 1]])}${anneaux(860, 420, '#fb9743', [[990, 1]])}
    ${anneaux(860, 420, '#ffb25a', [[680, 1]])}${anneaux(860, 420, '#ffd08a', [[400, 1]])}
    <h1 class="t">Rangez vos<br>téléphones.<br>Sauf <b>un</b>.</h1>
    <div class="c" style="left:908px;top:150px;rotate:5deg"><div class="f" style="background:#fbf6ec">${anneaux(113, 160, '#e9b65b', [[330, .16], [230, .24], [140, .36]])}</div>
      <img src="${SITE}/assets/img/castor/marteau-760.webp" style="height:250px;left:-22px;top:4px">
      <strong style="left:50px;color:#a35c00;font-family:var(--enchere);letter-spacing:-.04em">Capacap</strong></div>
    <div class="c" style="left:690px;top:112px;rotate:-5deg"><div class="f" style="background:#1b1145">${anneaux(113, 160, '#7b5cf0', [[330, .22], [230, .3], [140, .45]])}</div>
      <img src="${SITE}/assets/img/renard/accueil-760.webp" style="height:306px;left:-9px;top:-40px">
      <strong style="color:#f4f1ff;font-family:var(--conte)">Kikoukoi</strong></div>
    <p class="t" style="top:404px;width:560px">Des jeux de soirée de 2 à 8 joueurs,<br>sans connexion et sans compte.</p>${mot}`, `
    h1 { top: 50px; font: 800 102px/.98 var(--studio); letter-spacing: -.045em; }
    h1 b { display: inline-block; background: #fff0cf; border: 8px solid var(--encre); border-radius: 26px; padding: 0 22px 8px; rotate: -4deg; line-height: .95; font-weight: 800; margin-left: 4px; }
    p { font: 600 27px/1.35 var(--texte-f); }
    .c { position: absolute; width: 238px; height: 366px; }
    .f { position: absolute; inset: 0; border: 6px solid var(--encre); border-radius: 30px; overflow: hidden; }
    .c strong { position: absolute; z-index: 3; left: 26px; bottom: 26px; font-size: 42px; line-height: 1; font-weight: 700; }`),
  kikoukoi: (mot) => socle('#0c0a1e', `
    ${anneaux(928, 330, '#7b5cf0', [[1240, .12], [920, .17], [640, .26], [400, .42]])}
    <img src="${SITE}/assets/img/renard/magie-760.webp" style="height:560px;left:678px;top:42px">
    <h1 class="t">Kikoukoi</h1><p class="t g">Devinez avant<br>tout le monde.</p>
    <p class="t p">Une personne, un lieu ou une chose.<br>De 2 à 8 joueurs, un seul téléphone.</p>${mot}`, `
    body { color: #f4f1ff; } h1 { top: 66px; font: 700 134px/1 var(--conte); letter-spacing: -.02em; }
    .g { top: 222px; font: 700 50px/1.1 var(--conte); color: #b39dff; } .p { top: 366px; font: 560 28px/1.4 var(--texte-f); color: #d6d0f2; }`),
  capacap: (mot) => socle('#fbf6ec', `
    ${anneaux(880, 350, '#e9b65b', [[1240, .13], [920, .19], [640, .28], [400, .44]])}
    <img src="${SITE}/assets/img/castor/marteau-760.webp" style="height:512px;left:614px;top:62px">
    <h1 class="t">Capacap</h1><p class="t g">Cap ou pas cap ?</p>
    <p class="t p">Un quizz à enchères et à paris.<br>De 2 à 8 joueurs, un seul téléphone.</p>${mot}`, `
    body { color: #231a10; } h1 { top: 74px; font: 700 142px/1 var(--enchere); letter-spacing: -.055em; }
    .g { top: 238px; font: 700 54px/1.1 var(--enchere); letter-spacing: -.03em; color: #a35c00; } .p { top: 334px; font: 560 28px/1.4 var(--texte-f); color: #57493a; }`),
};

(async () => {
  const nav = await chromium.launch();
  const page = await nav.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(SITE + '/');
  const mot = await page.evaluate(() => document.querySelector('.entete .mot').outerHTML);
  for (const [nom, faire] of Object.entries(images)) {
    await page.setContent(faire(mot).replaceAll(' ?', '\u202f?'), { waitUntil: 'networkidle' });
    await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); });
    await page.screenshot({ path: `assets/img/partage/${nom}.jpg`, type: 'jpeg', quality: 90 });
  }
  await nav.close();
})();
