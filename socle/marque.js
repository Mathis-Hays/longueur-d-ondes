/* COPIE : ne pas modifier ici. Source : ludotheque/socle/, puis « npm run socle ». */
/* MARQUE HAYS GAME : la même partout, deux éléments seulement.
     <script src="socle/marque.js" data-jeu="Killer" data-tampon=".home-inner"></script>   (dans le <head>, après hub.js)
   1. Le dé au lancement : quand le jeu est ouvert seul (pas depuis Hays Game), une fois par session,
      le dé tombe et « HAYS GAME présente <jeu> » s'affiche moins d'une seconde. Rien si animations réduites.
   2. Le tampon « un jeu HAYS GAME » en bas de l'accueil : ajouté à la fin du premier élément qui répond à
      data-tampon, y compris s'il est dessiné plus tard en JavaScript. data-tampon-avant="sélecteur" : placé juste
      avant cet élément (dans le même parent) au lieu de la fin.
   Le nom Hays Game n'apparaît nulle part ailleurs dans les jeux. */
(function () {
  var script = document.currentScript;
  var jeu = script.dataset.jeu || document.title;
  var DIE = '<rect x="18" y="18" width="100" height="100" rx="24" fill="#1A1712"/><rect x="10" y="10" width="100" height="100" rx="24" fill="#FFB800" stroke="#1A1712" stroke-width="6"/><path d="M26 24q8-6 20-6" fill="none" stroke="#FFF3C4" stroke-width="5" stroke-linecap="round" opacity=".8"/>'
    + '<rect class="hg-l" x="27" y="25" width="20" height="70" rx="10" fill="#1A1712"/><rect class="hg-r" x="73" y="25" width="20" height="70" rx="10" fill="#1A1712"/><rect class="hg-b" x="37" y="50" width="46" height="20" rx="4" fill="#1A1712"/><circle class="hg-p" cx="60" cy="60" r="7" fill="#E0412F"/>';

  var css = document.createElement('style');
  css.textContent = ''
    + '.hg-tampon{display:flex;justify-content:center;padding:18px 0 6px;pointer-events:none}'
    + '.hg-tampon span{display:inline-flex;align-items:center;gap:6px;padding:4px 11px 4px 5px;border:2px solid #1A1712;border-radius:999px;background:#FFFDF4;color:#1A1712;'
    + 'font:400 11px/1 "Space Mono",ui-monospace,Menlo,monospace;letter-spacing:.06em;text-transform:uppercase;transform:rotate(-2deg);box-shadow:2px 2px 0 #1A1712;white-space:nowrap}'
    + '.hg-tampon b{font:400 12px/1 "Archivo Black","Arial Black",sans-serif;letter-spacing:.02em}'
    + '.hg-tampon svg{width:20px;height:20px;flex:none}'
    + '.hg-launch{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:#FFF3C4;cursor:pointer;animation:hg-out .28s ease-in .62s forwards}'
    + '.hg-launch div{display:grid;justify-items:center;gap:12px}'
    + '.hg-launch svg{width:min(28vw,112px);height:auto;overflow:visible;animation:hg-drop .5s cubic-bezier(.3,0,.6,1) both}'
    + '.hg-launch .hg-l,.hg-launch .hg-r{transform-box:fill-box;transform-origin:50% 0;animation:hg-y .18s ease-out .4s both}'
    + '.hg-launch .hg-b{transform-box:fill-box;transform-origin:0 50%;animation:hg-x .14s ease-out .5s both}'
    + '.hg-launch .hg-p{transform-box:fill-box;transform-origin:center;animation:hg-pop .2s cubic-bezier(.2,1.6,.4,1) .56s both}'
    + '.hg-launch b{font:400 clamp(26px,9vw,40px)/1 "Archivo Black","Arial Black",sans-serif;color:#1A1712;text-shadow:3px 3px 0 #E0412F;animation:hg-pop .26s cubic-bezier(.2,1.6,.4,1) .3s both}'
    + '.hg-launch small{font:700 12px "Space Mono",ui-monospace,monospace;letter-spacing:.1em;text-transform:uppercase;color:#6B6252;animation:hg-fade .2s ease-out .4s both}'
    + '@keyframes hg-drop{0%{transform:translateY(-60vh) rotate(-220deg)}75%{transform:translateY(0) rotate(-8deg)}88%{transform:translateY(-8%) rotate(-8deg)}100%{transform:rotate(-8deg)}}'
    + '@keyframes hg-y{from{transform:scaleY(0)}}@keyframes hg-x{from{transform:scaleX(0)}}'
    + '@keyframes hg-pop{from{opacity:0;transform:scale(1.8)}}@keyframes hg-fade{from{opacity:0}}'
    + '@keyframes hg-out{to{opacity:0;visibility:hidden}}';
  document.head.appendChild(css);

  /* 1. Le dé au lancement : seulement hors de Hays Game (hub.js pose html[data-hub]) */
  var underHub = document.documentElement.dataset.hub === '1';
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var first = false;
  try { first = !sessionStorage.getItem('hg-marque'); sessionStorage.setItem('hg-marque', '1'); } catch (e) {}
  if (!underHub && !reduced && first) {
    var el = document.createElement('div');
    el.className = 'hg-launch';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div><svg viewBox="0 0 124 124">' + DIE + '</svg><b>HAYS GAME</b><small>présente ' + jeu.replace(/[<&]/g, '') + '</small></div>';
    var gone = function () { if (el.parentNode) el.parentNode.removeChild(el); };
    el.addEventListener('pointerdown', gone);
    el.addEventListener('animationend', function (e) { if (e.animationName === 'hg-out') gone(); });
    setTimeout(gone, 1400);
    document.documentElement.appendChild(el);
  }

  /* 2. Le tampon en bas de l'accueil */
  function tampon() {
    var t = document.createElement('div');
    t.className = 'hg-tampon';
    t.innerHTML = '<span><svg viewBox="0 0 124 124" aria-hidden="true">' + DIE + '</svg>un jeu <b>HAYS GAME</b></span>';
    return t;
  }
  window.HAYS = { tampon: tampon };
  var sel = script.dataset.tampon, avant = script.dataset.tamponAvant;
  if (!sel) return;
  function place() {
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
