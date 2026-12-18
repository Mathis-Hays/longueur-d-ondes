/* COPIE : ne pas modifier ici. Source : ludotheque/socle/, puis « npm run socle ». */
/* MARQUE HAYS GAME : la même partout.
     <script src="socle/marque.js" data-jeu="Killer" data-tampon=".home-inner"></script>   (dans le <head>, après hub.js)
   Le logo : un H gonflé rouge avec un visage dont l'expression change (HAYS.logo, HAYS.EXPR).
   1. Le lancement : quand le jeu est ouvert seul (pas depuis Hays Game), une fois par session,
      le H tombe, change de tête et « HAYS GAME présente <jeu> » s'affiche moins d'une seconde. Rien si animations réduites.
   2. Le tampon « un jeu HAYS GAME » en bas de l'accueil, avec une expression au hasard : ajouté à la fin du premier
      élément qui répond à data-tampon, y compris s'il est dessiné plus tard. data-tampon-avant="1" : juste avant cet élément.
   3. Tout élément [data-hays-vivant] contenant HAYS.logo() change d'expression de temps en temps, et quand on le touche.
   Le nom Hays Game n'apparaît nulle part ailleurs dans les jeux. */
(function () {
  var script = document.currentScript || {};
  var data = script.dataset || {};
  var jeu = data.jeu || document.title;
  var INK = '#1A1712', RED = '#E0412F', PINK = '#FFB3A8';
  var BODY = 'M30 14c8 0 12 4 12 12v14h16V26c0-8 4-12 12-12s12 4 12 12v48c0 8-4 12-12 12s-12-4-12-12V60H42v14c0 8-4 12-12 12s-12-4-12-12V26c0-8 4-12 12-12z';
  var st = 'stroke="' + INK + '" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"';
  var eye = function (x, y) { return '<circle cx="' + x + '" cy="' + (y || 32) + '" r="5" fill="' + INK + '"/>'; };
  var white = function (x, px) { return '<ellipse cx="' + x + '" cy="32" rx="7" ry="8" fill="#fff" stroke="' + INK + '" stroke-width="3"/><circle cx="' + (x + px) + '" cy="33" r="3.5" fill="' + INK + '"/>'; };
  /* Les têtes : yeux en haut des jambes, bouche sur la barre */
  var FACES = {
    joyeux: eye(30) + eye(70) + '<path d="M42 47q8 9 16 0" ' + st + '/>',
    clin: '<path d="M25 33q5-5 10 0" ' + st + '/>' + eye(70) + '<path d="M42 46q8 8 16 0z" fill="' + INK + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/><path d="M47 50q3 5 6 0" fill="' + PINK + '"/>',
    malin: white(30, 3) + white(70, 3) + '<path d="M43 50q9 4 15-3" ' + st + '/>',
    bluff: '<path d="M23 25l13 4M77 25l-13 4" ' + st + '/>' + eye(30, 34) + eye(70, 34) + '<path d="M42 49q10 2 16-4" ' + st + '/>',
    etonne: white(30, 0) + white(70, 0) + '<ellipse cx="50" cy="50" rx="5" ry="6" fill="' + INK + '"/>',
    anges: '<path d="M24 34q6-7 12 0M64 34q6-7 12 0" ' + st + '/><ellipse cx="30" cy="43" rx="5" ry="3" fill="' + PINK + '"/><ellipse cx="70" cy="43" rx="5" ry="3" fill="' + PINK + '"/><path d="M43 47q7 7 14 0" ' + st + '/>',
    rire: '<path d="M24 30l6 4-6 4M76 30l-6 4 6 4" ' + st + '/><path d="M40 43h20q0 14-10 14t-10-14z" fill="' + INK + '"/><path d="M44 52q6 5 12 0" fill="' + PINK + '"/>',
  };
  var EXPR = Object.keys(FACES);
  function pick(not) { var e; do { e = EXPR[Math.floor(Math.random() * EXPR.length)]; } while (e === not && EXPR.length > 1); return e; }
  /** Le logo en SVG. expr : une des têtes (défaut joyeux). shadow : false sans ombre portée (petites tailles). */
  function logo(expr, shadow) {
    expr = FACES[expr] ? expr : 'joyeux';
    return '<svg class="hg-logo" viewBox="0 0 100 100" aria-hidden="true" data-expr="' + expr + '">'
      + (shadow === false ? '' : '<path d="' + BODY + '" fill="' + INK + '" transform="translate(5 5)"/>')
      + '<path class="hg-body" d="' + BODY + '" fill="' + RED + '" stroke="' + INK + '" stroke-width="' + (shadow === false ? 6 : 4) + '"/>'
      + '<path d="M24 22q2-4 6-4" stroke="' + PINK + '" stroke-width="4" fill="none" stroke-linecap="round"/>'
      + '<g class="hg-face">' + FACES[expr] + '</g></svg>';
  }
  /** Change la tête d'un logo déjà affiché. */
  function face(svg, expr) {
    var g = svg && svg.querySelector('.hg-face');
    if (!g) return;
    expr = expr || pick(svg.dataset.expr);
    g.innerHTML = FACES[expr];
    svg.dataset.expr = expr;
    svg.classList.remove('hg-boing'); void svg.getBoundingClientRect(); svg.classList.add('hg-boing');
  }

  var reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var css = document.createElement('style');
  css.textContent = ''
    + '.hg-logo{display:block;overflow:visible}.hg-logo .hg-face,.hg-logo .hg-body{transform-box:view-box;transform-origin:50% 90%}'
    + '.hg-boing .hg-face{animation:hg-face .32s cubic-bezier(.2,1.6,.4,1)}@keyframes hg-face{from{transform:scale(.6,1.25)}}'
    + '[data-hays-vivant]{cursor:pointer;-webkit-tap-highlight-color:transparent}'
    + '.hg-tampon{display:flex;justify-content:center;padding:18px 0 6px;pointer-events:none}'
    + '.hg-tampon span{display:inline-flex;align-items:center;gap:6px;padding:4px 11px 4px 5px;border:2px solid #1A1712;border-radius:999px;background:#FFFDF4;color:#1A1712;'
    + 'font:400 11px/1 "Space Mono",ui-monospace,Menlo,monospace;letter-spacing:.06em;text-transform:uppercase;transform:rotate(-2deg);box-shadow:2px 2px 0 #1A1712;white-space:nowrap}'
    + '.hg-tampon b{font:400 12px/1 "Archivo Black","Arial Black",sans-serif;letter-spacing:.02em}'
    + '.hg-tampon svg{width:22px;height:22px;flex:none}'
    + '.hg-launch{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:#FFF3C4;cursor:pointer;animation:hg-out .28s ease-in .72s forwards}'
    + '.hg-launch>div{display:grid;justify-items:center;gap:12px}'
    + '.hg-launch .hg-logo{width:min(30vw,120px);height:auto;animation:hg-drop .5s cubic-bezier(.3,0,.6,1) both}'
    + '.hg-launch b{font:400 clamp(26px,9vw,40px)/1 "Archivo Black","Arial Black",sans-serif;color:#1A1712;text-shadow:3px 3px 0 #E0412F;animation:hg-pop .26s cubic-bezier(.2,1.6,.4,1) .3s both}'
    + '.hg-launch small{font:700 12px "Space Mono",ui-monospace,monospace;letter-spacing:.1em;text-transform:uppercase;color:#6B6252;animation:hg-fade .2s ease-out .4s both}'
    + '@keyframes hg-drop{0%{transform:translateY(-60vh) rotate(-30deg)}75%{transform:translateY(0) rotate(-6deg) scale(1.12,.86)}88%{transform:translateY(-8%) rotate(-6deg)}100%{transform:rotate(-6deg)}}'
    + '@keyframes hg-pop{from{opacity:0;transform:scale(1.8)}}@keyframes hg-fade{from{opacity:0}}'
    + '@keyframes hg-out{to{opacity:0;visibility:hidden}}';
  document.head.appendChild(css);

  /* 1. Le lancement : seulement hors de Hays Game (hub.js pose html[data-hub]) */
  var underHub = document.documentElement.dataset.hub === '1';
  var first = false;
  try { first = !sessionStorage.getItem('hg-marque'); sessionStorage.setItem('hg-marque', '1'); } catch (e) {}
  if (data.jeu && !underHub && !reduced && first) {
    var el = document.createElement('div');
    el.className = 'hg-launch';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div>' + logo('etonne') + '<b>HAYS GAME</b><small>présente ' + jeu.replace(/[<&]/g, '') + '</small></div>';
    var svg = el.querySelector('svg');
    setTimeout(function () { face(svg, 'clin'); }, 420);
    setTimeout(function () { face(svg, 'joyeux'); }, 640);
    var gone = function () { if (el.parentNode) el.parentNode.removeChild(el); };
    el.addEventListener('pointerdown', gone);
    el.addEventListener('animationend', function (e) { if (e.animationName === 'hg-out') gone(); });
    setTimeout(gone, 1500);
    document.documentElement.appendChild(el);
  }

  /* 3. Les logos vivants : une autre tête toutes les 2,5 à 5 s, et à chaque toucher */
  function vivant(host) {
    if (host.dataset.haysPret) return;
    host.dataset.haysPret = '1';
    if (!host.querySelector('.hg-logo')) host.innerHTML = logo('joyeux');
    var svg = host.querySelector('.hg-logo');
    host.addEventListener('click', function () { face(svg); });
    if (reduced) return;
    (function next() { setTimeout(function () { if (!document.hidden) face(svg); next(); }, 2500 + Math.random() * 2500); })();
  }

  /* 2. Le tampon en bas de l'accueil */
  function tampon() {
    var t = document.createElement('div');
    t.className = 'hg-tampon';
    t.innerHTML = '<span>' + logo(pick(), false) + 'un jeu <b>HAYS GAME</b></span>';
    return t;
  }
  window.HAYS = { logo: logo, face: face, tampon: tampon, EXPR: EXPR };
  var sel = data.tampon, avant = data.tamponAvant;
  function place() {
    document.querySelectorAll('[data-hays-vivant]').forEach(vivant);
    if (!sel) return;
    var host = document.querySelector(sel);
    if (!host || host.querySelector(':scope > .hg-tampon') || (avant && host.parentNode && host.parentNode.querySelector(':scope > .hg-tampon'))) return;
    if (avant) host.parentNode.insertBefore(tampon(), host);
    else host.appendChild(tampon());
  }
  function start() {
    place();
    new MutationObserver(place).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
