// Mascottes d'équipe : des formes d'onde avec un visage (sinus, carrée, triangle, dent de scie).
// Le haut du corps dessine l'onde : la forme distingue les équipes en plus de la couleur.
// Chaque équipe a une mascotte ; sa couleur « deep » devient la couleur de l'équipe.

const Mascots = (() => {
const MASCOTS = [
  { id: 'sinus',    label: 'Sinus',        body: '#A08CFF', deep: '#5B3FC4' },
  { id: 'carree',   label: 'Carrée',       body: '#FF8F5E', deep: '#B9461A' },
  { id: 'triangle', label: 'Triangle',     body: '#6CC0F2', deep: '#1F69AD' },
  { id: 'scie',     label: 'Dent de scie', body: '#FF92C2', deep: '#B82C6A' }
];

const BY_ID = Object.fromEntries(MASCOTS.map((m) => [m.id, m]));
const mascotInfo = (id) => BY_ID[id] || MASCOTS[0];
const isMascot = (id) => Object.prototype.hasOwnProperty.call(BY_ID, id);

/** La première mascotte libre (non prise par `taken`), dans l'ordre : sinus, carrée, triangle, scie. */
function freeMascot(taken = []) {
  const free = MASCOTS.find((m) => !taken.includes(m.id));
  return (free || MASCOTS[0]).id;
}

/** Complète / corrige une liste de mascottes pour `count` équipes : ids valides et tous différents.
 *  Les anciennes mascottes animales (lapin, renard…) deviennent sinus puis carrée. */
function fixMascots(list, count) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const id = Array.isArray(list) ? list[i] : null;
    out.push(isMascot(id) && !out.includes(id) ? id : freeMascot(out));
  }
  return out;
}

/* Répliques de la mascotte sur l'écran de passation */
const LINES = {
  first: ['On ouvre l\'antenne !', 'C\'est parti !', 'Premiers sur les ondes !'],
  resumed: ['On reprend l\'émission !', 'Je suis de retour !'],
  behind: ['On remonte !', 'Rien n\'est perdu !', 'On va les capter !'],
  ahead: ['On garde la fréquence !', 'Signal au max.', 'On est chauds !'],
  any: ['À nous !', 'Concentration…', 'Prêts ?', 'Montrez-leur !', 'Pas de friture.']
};

/* ═══════════ Dessin ═══════════
   Style « sticker imprimé » : un trait encre, aplat vif, décalage rouge sous la silhouette (.m-mis),
   liseré clair en Nuit (.m-halo, dans le SVG : pas de filtre CSS). Expressions : base · joie · roi · triste. */

const K = '#2A1B12';   // = --ink-fixed (attribut SVG : pas de variable CSS possible)
const S = `stroke="${K}" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"`;
const GOLD = '#F2A531', TEAR = '#7BC4F0', CHEEK = '#D8362B';

const TOPS = {
  sinus: 'M10 44 C16 12 34 12 40 38 C43 48 57 48 60 38 C66 12 84 12 90 44',
  carree: 'M10 42 V20 H28 V40 H42 V20 H58 V40 H72 V20 H90 V42',
  triangle: 'M10 44 L30 16 L50 42 L70 16 L90 44',
  scie: 'M10 42 L36 16 L36 40 L62 16 L62 40 L90 14 L90 42'
};
const body = (id) => `${TOPS[id] || TOPS.sinus} V82 Q90 96 76 96 H24 Q10 96 10 82 Z`;

function eyes(expr) {
  const whites = `<circle cx="37" cy="60" r="10" fill="#FFFFFF" ${S}/><circle cx="63" cy="60" r="10" fill="#FFFFFF" ${S}/>`;
  if (expr === 'joie' || expr === 'roi') {
    return whites + `<path d="M31 62 Q37 54 43 62M57 62 Q63 54 69 62" fill="none" ${S}/>`;
  }
  const brows = expr === 'triste' ? `<path d="M27 46 L43 50M73 46 L57 50" fill="none" ${S}/>` : '';
  const dy = expr === 'triste' ? 3 : 0;
  return whites + brows
    + `<circle cx="38" cy="${61 + dy}" r="4.6" fill="${K}"/><circle cx="64" cy="${61 + dy}" r="4.6" fill="${K}"/>`
    + `<circle cx="39.6" cy="${59.2 + dy}" r="1.5" fill="#FFFFFF"/><circle cx="65.6" cy="${59.2 + dy}" r="1.5" fill="#FFFFFF"/>`;
}

function mouth(expr) {
  switch (expr) {
    case 'joie':
    case 'roi': return `<path d="M40 77 Q50 92 60 77Z" fill="#C8433A" ${S}/>`;
    case 'triste': return `<path d="M42 85 Q50 77 58 85" fill="none" ${S}/>`;
    default: return `<path d="M42 79 Q50 87 58 79" fill="none" ${S}/>`;
  }
}

function deco(expr) {
  if (expr === 'triste') return `<path d="M26 66q5 9 0 12q-5-3 0-12Z" fill="${TEAR}" stroke="${K}" stroke-width="2"/>`;
  if (expr === 'roi') {
    // Étincelles « à l'antenne » de part et d'autre
    const star = (x, y, r) => `<path d="M${x} ${y - r}L${x + r * .3} ${y - r * .3}L${x + r} ${y}L${x + r * .3} ${y + r * .3}L${x} ${y + r}L${x - r * .3} ${y + r * .3}L${x - r} ${y}L${x - r * .3} ${y - r * .3}Z" fill="${GOLD}" ${S}/>`;
    return star(0, 12, 9) + star(101, 4, 7);
  }
  return '';
}

const cache = new Map();

/**
 * SVG d'une mascotte.
 * @param {string} id  mascotte (sinus, carree, triangle, scie)
 * @param {string} expr  base · joie · roi · triste
 * @param {{wave?: boolean}} opts  wave : une main qui fait coucou (animée en CSS : .m-paw)
 */
function mascotSVG(id, expr = 'base', { wave = false } = {}) {
  const key = `${id}|${expr}|${wave}`;
  if (cache.has(key)) return cache.get(key);
  const info = mascotInfo(id);
  const silhouette = `<path d="${body(info.id)}" fill="${info.body}" ${S}/>`;
  const paw = wave ? `<g class="m-paw"><circle cx="94" cy="76" r="9" fill="${info.body}" ${S}/><path d="M89 72v-4M94 71v-5M99 72v-4" stroke="${K}" stroke-width="2.5" stroke-linecap="round"/></g>` : '';
  const svg = `<svg class="mascot-svg" viewBox="-8 -6 118 110" aria-hidden="true" focusable="false">`
    + `<g class="m-halo">${silhouette}<g transform="translate(4 3.5)">${silhouette}</g></g>`
    + `<g class="m-mis" transform="translate(4 3.5)">${silhouette}</g>`
    + silhouette
    + `<path d="${body(info.id)}" fill="#FFFFFF" opacity=".16" clip-path="inset(0 55% 0 0)"/>`
    + `<ellipse cx="25" cy="76" rx="5.5" ry="3.5" fill="${CHEEK}" opacity=".3"/><ellipse cx="75" cy="76" rx="5.5" ry="3.5" fill="${CHEEK}" opacity=".3"/>`
    + eyes(expr) + mouth(expr) + deco(expr) + paw
    + '</svg>';
  cache.set(key, svg);
  return svg;
}

return { MASCOTS, LINES, mascotInfo, isMascot, freeMascot, fixMascots, mascotSVG };
})();
