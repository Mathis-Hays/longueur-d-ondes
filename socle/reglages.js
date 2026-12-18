/* COPIE : ne pas modifier ici. Source : ludotheque/socle/, puis « npm run socle ». */
/* RÉGLAGES COMMUNS : thème, sons et vibrations, choisis une fois pour tous les jeux.
     <script src="socle/reglages.js"></script>   dans le <head>, avant le script qui pose le thème du jeu
     data-sans="son vibrations"                  ce que le jeu n'utilise pas (la ligne le signale)
     data-iphone                                 le jeu vibre aussi sur iPhone (le navigateur n'y propose rien : astuce propre au jeu)
   Sous la Ludothèque, tous les jeux partagent le même stockage, donc les mêmes choix.
   Sur le site d'un jeu seul, les choix restent propres à ce site.

   Ouvrir la feuille : n'importe quel <button data-reglages>. Vide, il reçoit la roue dentée.
   Écran dessiné en JavaScript : REGLAGES.gear donne le dessin de la roue.

   REGLAGES.theme      'auto' | 'day' | 'night'   (Auto par défaut)
   REGLAGES.night      true s'il faut afficher la nuit
   REGLAGES.sound      true si les sons sont actifs
   REGLAGES.vibrate    true si les vibrations sont actives
   REGLAGES.onChange(fn)   rappelle fn à chaque changement (ici, dans un autre onglet, ou par le téléphone en Auto)
   REGLAGES.open() */
(function () {
  var KEYS = { theme: 'hays-theme', sound: 'hays-sound', vibrate: 'hays-vibrate' };
  var tag = document.currentScript.dataset, sans = (tag.sans || '').split(' ');
  var dark = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : { matches: false };
  var canVibrate = typeof navigator.vibrate === 'function';
  var iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var listeners = [], state = {}, host = null;

  function load() {
    var read = function (k) { try { return localStorage.getItem(KEYS[k]); } catch (e) { return state[k] === undefined ? null : raw(k); } };
    var theme = read('theme');
    state = { theme: theme === 'day' || theme === 'night' ? theme : 'auto', sound: read('sound') !== 'off', vibrate: read('vibrate') !== 'off' };
  }
  function raw(k) { return k === 'theme' ? state.theme : state[k] ? 'on' : 'off'; }
  function isNight() { return state.theme === 'night' || (state.theme === 'auto' && dark.matches); }
  function emit() { listeners.forEach(function (fn) { fn(); }); paint(); }
  function reload() {
    var before = JSON.stringify(state);
    load();
    if (JSON.stringify(state) !== before) emit();
  }
  function set(k, v) {
    state[k] = v;
    try { localStorage.setItem(KEYS[k], raw(k)); } catch (e) { /* stockage indisponible : le choix vaut pour cette visite */ }
    emit();
  }

  var svg = function (d) { return '<svg class="icon" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
  var GEAR = svg('<path d="M10.3 4.8 L10.5 1.9 L13.5 1.9 L13.7 4.8 L15.9 5.7 L18.1 3.8 L20.2 5.9 L18.3 8.1 L19.2 10.3 L22.1 10.5 L22.1 13.5 L19.2 13.7 L18.3 15.9 L20.2 18.1 L18.1 20.2 L15.9 18.3 L13.7 19.2 L13.5 22.1 L10.5 22.1 L10.3 19.2 L8.1 18.3 L5.9 20.2 L3.8 18.1 L5.7 15.9 L4.8 13.7 L1.9 13.5 L1.9 10.5 L4.8 10.3 L5.7 8.1 L3.8 5.9 L5.9 3.8 L8.1 5.7Z"/><circle cx="12" cy="12" r="3"/>');
  var ICONS = {
    auto: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17a8.5 8.5 0 0 0 0-17z" fill="currentColor"/>'),
    day: svg('<circle cx="12" cy="12" r="4.6"/><path d="M12 2.2v2.4M12 19.4v2.4M2.2 12h2.4M19.4 12h2.4M5 5l1.7 1.7M17.3 17.3L19 19M5 19l1.7-1.7M17.3 6.7L19 5"/>'),
    night: svg('<path d="M14.6 3a9 9 0 1 0 6.4 13.9A7.4 7.4 0 0 1 14.6 3z"/>'),
    sound: svg('<path d="M3.5 9.5H7l5-4v13l-5-4H3.5z"/><path d="M15.6 9a4.2 4.2 0 0 1 0 6M18.6 6.2a8.2 8.2 0 0 1 0 11.6"/>'),
    vibrate: svg('<rect x="8" y="3.5" width="8" height="17" rx="2"/><path d="M4.4 9v6M19.6 9v6"/>'),
    close: svg('<path d="M6 6l12 12M18 6L6 18"/>')
  };

  /* La feuille vit dans un shadow DOM : même aspect dans chaque jeu, quel que soit son CSS */
  var CSS = ':host{all:initial}*{box-sizing:border-box;margin:0}' +
    'dialog{--fond:#FFF3C4;--carte:#FFFCF0;--encre:#1A1712;--gris:#5C5440;--rouge:#D42A17;--vert:#0C7F57;--ombre:#1A1712;color-scheme:light;' +
      'width:100%;max-width:520px;max-height:92vh;margin:auto auto 0;padding:18px 18px calc(22px + env(safe-area-inset-bottom,0px));overflow:auto;' +
      'border:2.5px solid var(--ombre);border-bottom:0;border-radius:28px 28px 0 0;background:var(--fond);color:var(--encre);' +
      'font:600 16px/1.3 Archivo,system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-tap-highlight-color:transparent;animation:monte .28s cubic-bezier(.2,.9,.3,1)}' +
    'dialog.nuit{--fond:#15130E;--carte:#221E16;--encre:#FFF4D2;--gris:#B8AE92;--rouge:#FF6A55;--vert:#3FD68C;--ombre:#FFF4D2;color-scheme:dark}' +
    'dialog::backdrop{background:rgba(20,16,8,.55)}' +
    '@keyframes monte{from{transform:translateY(60px);opacity:0}}' +
    '@media(min-width:560px){dialog{margin:auto;border-bottom:2.5px solid var(--ombre);border-radius:28px}}' +
    '@media(prefers-reduced-motion:reduce){dialog{animation:none}*{transition:none!important}}' +
    'header{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px}' +
    'h2{font:400 26px/1.1 "Archivo Black","Arial Black",system-ui,sans-serif}' +
    'button{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation;-webkit-user-select:none;user-select:none}' +
    'button:focus-visible{outline:3px solid var(--rouge);outline-offset:2px}' +
    '.x{display:grid;place-items:center;width:44px;height:44px;padding:0;border:2.5px solid var(--ombre);border-radius:50%;background:var(--carte)}' +
    '.themes{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px}' +
    '.themes button{display:grid;justify-items:center;gap:4px;padding:12px 4px 10px;border:2.5px solid var(--ombre);border-radius:14px;background:var(--carte);font-weight:700}' +
    '.themes button[aria-pressed=true]{background:var(--encre);color:var(--fond)}' +
    '.liste{border:2.5px solid var(--ombre);border-radius:20px;background:var(--carte);overflow:hidden}' +
    '.ligne{display:flex;align-items:center;gap:12px;width:100%;min-height:60px;padding:8px 14px;border:0;background:none;text-align:left}' +
    '.ligne:focus-visible{outline-offset:-4px}' +
    '.ligne+.ligne{border-top:2px solid color-mix(in srgb,var(--encre) 18%,transparent)}' +
    '.ligne span{flex:1}.ligne small{display:block;font-weight:500;font-size:13px;color:var(--gris)}.ligne[disabled]{cursor:default}.ligne[disabled] i{opacity:.35}' +
    'i{position:relative;flex:none;width:52px;height:30px;border:2.5px solid var(--ombre);border-radius:999px;background:var(--fond);transition:background .15s}' +
    'i::after{content:"";position:absolute;top:2px;left:2px;width:21px;height:21px;border-radius:50%;background:var(--encre);transition:transform .15s}' +
    '[aria-checked=true] i{background:var(--vert)}[aria-checked=true] i::after{transform:translateX(22px);background:var(--carte)}' +
    'svg{display:block;flex:none}p{margin-top:12px;font-weight:500;font-size:14px;color:var(--gris);text-align:center}';

  function row(k, label, note, off) {
    return '<button type="button" class="ligne" role="switch" data-k="' + k + '"' + (off ? ' disabled' : '') + '>' + ICONS[k] + '<span>' + label + (note ? '<small>' + note + '</small>' : '') + '</span><i></i></button>';
  }
  function vibrateNote() {
    if (!canVibrate && !iphone) return 'indisponibles sur cet appareil';
    if (sans.indexOf('vibrations') >= 0) return 'ce jeu n’en a pas';
    return iphone && !canVibrate && tag.iphone === undefined ? 'pas sur iPhone dans ce jeu' : '';
  }
  function paint() {
    if (!host) return;
    var root = host.shadowRoot;
    root.querySelector('dialog').classList.toggle('nuit', isNight());
    root.querySelectorAll('[data-theme]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.theme === state.theme)); });
    root.querySelectorAll('[data-k]').forEach(function (b) { b.setAttribute('aria-checked', String(state[b.dataset.k] && !b.disabled)); });
  }
  function ding() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext, ctx = new AC(), o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
      o.type = 'triangle'; o.frequency.setValueAtTime(660, t); o.frequency.setValueAtTime(990, t + 0.09);
      g.gain.setValueAtTime(0.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.3);
      o.onended = function () { ctx.close(); };
    } catch (e) { /* audio indisponible */ }
  }
  function open() {
    if (host) return;
    var opener = document.activeElement;
    host = document.createElement('div');
    host.id = 'reglages';
    host.attachShadow({ mode: 'open' }).innerHTML = '<style>' + CSS + '</style><dialog aria-labelledby="t"><header><h2 id="t">Réglages</h2>' +
      '<button type="button" class="x" aria-label="Fermer">' + ICONS.close + '</button></header>' +
      '<div class="themes" role="group" aria-label="Thème">' + [['auto', 'Auto'], ['day', 'Jour'], ['night', 'Nuit']].map(function (t) {
        return '<button type="button" data-theme="' + t[0] + '">' + ICONS[t[0]] + t[1] + '</button>';
      }).join('') + '</div><div class="liste">' +
      row('sound', 'Sons', sans.indexOf('son') >= 0 ? 'ce jeu n’en a pas' : '') +
      row('vibrate', 'Vibrations', vibrateNote(), !canVibrate && !iphone) +
      '</div>' + (document.documentElement.dataset.hub ? '<p>Valables pour tous les jeux.</p>' : '') + '</dialog>';
    var dlg = host.shadowRoot.querySelector('dialog');
    host.addEventListener('click', function (e) {
      e.stopPropagation();   // un jeu ne doit pas y voir un clic à côté de ses propres feuilles
      var b = e.composedPath()[0];
      if (b === dlg) {   // fond de la feuille
        var r = dlg.getBoundingClientRect();
        if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) dlg.close();
        return;
      }
      b = b.closest('button');
      if (!b || b.disabled) return;
      if (b.className === 'x') dlg.close();
      else if (b.dataset.theme) set('theme', b.dataset.theme);
      else {
        set(b.dataset.k, !state[b.dataset.k]);
        if (b.dataset.k === 'sound' && state.sound) ding();
        if (b.dataset.k === 'vibrate' && state.vibrate && canVibrate) navigator.vibrate(30);
      }
    });
    host.addEventListener('keydown', function (e) { e.stopPropagation(); });   // Échap et flèches : pas pour le jeu
    dlg.addEventListener('close', function () { host.remove(); host = null; if (opener && opener.focus) opener.focus({ preventScroll: true }); });
    document.documentElement.appendChild(host);
    paint();
    dlg.showModal();
  }

  load();
  window.REGLAGES = {
    get theme() { return state.theme; }, get night() { return isNight(); },
    get sound() { return state.sound; }, get vibrate() { return state.vibrate; },
    onChange: function (fn) { listeners.push(fn); }, open: open, gear: GEAR
  };

  if (dark.addEventListener) dark.addEventListener('change', function () { if (state.theme === 'auto') emit(); });
  addEventListener('storage', reload);
  addEventListener('pageshow', function (e) { if (e.persisted) reload(); });   // retour arrière sur une page gardée en mémoire
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-reglages]');
    if (b) open();
  });
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-reglages]').forEach(function (b) { if (!b.firstElementChild && !b.textContent.trim()) b.innerHTML = GEAR; });
  });
})();
