/* COPIE : ne pas modifier ici. Source : ludotheque/socle/, puis « npm run socle ». */
/* LIAISON AVEC LA LUDOTHÈQUE : à charger dans le <head>, après <link rel="manifest">.
     <script src="socle/hub.js" data-hub="/killer/"></script>
   Ne fait rien sur le site du jeu seul. Sous la Ludothèque (adresse qui commence par data-hub) :
   - pose html[data-hub], pour ajuster la mise en page ;
   - prend le manifeste de la Ludothèque, sinon le navigateur prend le jeu pour une autre app ;
   - masque l'installation du jeu : c'est la Ludothèque qu'on installe ;
   - remplace chaque <span data-hub-link="classes du bouton" hidden></span> par le bouton de retour.
   Écran dessiné en JavaScript : window.HUB && HUB.link('classes du bouton'). window.HUB n'existe que sous la Ludothèque. */
(function () {
  var script = document.currentScript;
  if (location.pathname.indexOf(script.dataset.hub) !== 0) return;
  document.documentElement.dataset.hub = '1';

  var manifest = document.querySelector('link[rel="manifest"]');
  if (manifest) manifest.href = '/manifest.webmanifest';

  // Posé avant les scripts du jeu : ils ne reçoivent pas la proposition d'installation
  addEventListener('beforeinstallprompt', function (e) { e.stopImmediatePropagation(); });

  function link(cls) {
    var a = document.createElement('a');
    a.className = 'hub-link ' + (cls || '');
    a.href = '/';
    a.title = 'Tous les jeux';
    a.setAttribute('aria-label', 'Retour à la Ludothèque');
    a.innerHTML = '<svg class="icon" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/></svg>';
    return a;
  }
  window.HUB = { link: link };

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-hub-link]').forEach(function (el) { el.replaceWith(link(el.dataset.hubLink)); });
  });
})();
