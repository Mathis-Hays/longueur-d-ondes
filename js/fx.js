// Moments et fenêtres : confirmation, mise sous tension (lancement), balayage du cadran entre deux équipes,
// pluie d'ondes de la victoire, guide d'installation. Aucun ne touche à la logique du jeu.

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const canAnimate = () => typeof Element.prototype.animate === 'function' && !reducedMotion();
const settle = anim => anim.finished.catch(() => {});
const icon = name => `<svg class="icon" aria-hidden="true" focusable="false"><use href="#i-${name}"></use></svg>`;

// ═══ Fenêtre de confirmation (remplace window.confirm, qui ne s'ouvre pas partout) ═══
let askPending = null;
function askConfirm({ title, text = '', ok, cancel = 'Annuler', art = '' }) {
    if (askPending) askPending(false);
    const overlay = document.getElementById('ask-overlay');
    const okBtn = document.getElementById('ask-ok');
    document.getElementById('ask-art').innerHTML = art;
    document.getElementById('ask-art').hidden = !art;
    document.getElementById('ask-title').textContent = title;
    document.getElementById('ask-text').textContent = text;
    document.getElementById('ask-text').hidden = !text;
    okBtn.textContent = ok;
    document.getElementById('ask-cancel').textContent = cancel;
    const opener = document.activeElement;
    overlay.hidden = false;
    okBtn.focus({ preventScroll: true });

    return new Promise(resolve => {
        const close = answer => {
            if (askPending !== close) return;
            askPending = null;
            overlay.hidden = true;
            overlay.removeEventListener('click', onClick);
            document.removeEventListener('keydown', onKey, true);
            if (opener && opener.focus && !answer) opener.focus({ preventScroll: true });
            resolve(answer);
        };
        const onClick = e => {
            if (e.target === overlay || e.target.closest('#ask-cancel')) close(false);
            else if (e.target.closest('#ask-ok')) close(true);
        };
        const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); close(false); } };
        overlay.addEventListener('click', onClick);
        document.addEventListener('keydown', onKey, true);
        askPending = close;
    });
}

// ═══ Animation de lancement : « mise sous tension » ═══
// Écran éteint, la lampe du cadran chauffe en ambre, l'aiguille se cale, l'accueil apparaît (≈ 1,1 s).
// Complète à la 1re ouverture du jour, courte ensuite (250 ms : l'aiguille du logo se cale), aucune en mouvement réduit.
// Un toucher, Échap, Entrée ou Espace la passe. La décision « complète ou courte » est prise dans le <head>.
const INTRO_GLOW_MS = 400;
const INTRO_SWEEP_MS = 400;
const INTRO_OUT_MS = 300;
const INTRO_SHORT_MS = 250;
const SPRING = 'cubic-bezier(.34,1.56,.64,1)';
const RISE = 'cubic-bezier(.2,.9,.3,1)';

function playIntro() {
    const root = document.documentElement;
    const kind = root.dataset.intro;               // 'full' | 'short' | absent (posé par le <head>)
    delete root.dataset.intro;
    const needle = document.querySelector('#screen-setup.active .dial-needle');
    const done = () => root.classList.remove('intro-pending');
    if (!kind || !needle || !canAnimate()) { done(); return Promise.resolve(); }

    const blocks = [...document.querySelectorAll('#screen-setup .setup-block')];
    if (kind === 'short') {
        done();
        const anims = [
            needle.animate([{ transform: 'translateX(-60px)' }, { transform: 'none' }], { duration: INTRO_SHORT_MS, easing: SPRING }),
            ...blocks.map((el, i) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, delay: i * 15, easing: 'ease-out', fill: 'backwards' }))
        ];
        return Promise.all(anims.map(settle));
    }

    const layer = document.createElement('div');
    layer.className = 'intro-power';
    layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML = '<div class="ip-glow"></div><div class="ip-dial"><i class="ip-needle"></i></div>';
    document.body.appendChild(layer);
    const glow = layer.querySelector('.ip-glow');
    const dial = layer.querySelector('.ip-dial');
    const ipNeedle = layer.querySelector('.ip-needle');
    done();   // l'accueil est prêt dessous, caché par l'écran éteint

    const live = [];
    const run = (el, frames, options) => { const a = el.animate(frames, { fill: 'both', ...options }); live.push(a); return a; };
    const cascade = blocks.map((el, i) => { const a = el.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 280, delay: 40 + i * 30, easing: RISE, fill: 'both' }); a.pause(); return a; });

    // 1. La lampe chauffe  2. L'aiguille se cale (dépasse puis revient)
    run(glow, [{ opacity: 0 }, { opacity: 0.35, offset: 0.4 }, { opacity: 1 }], { duration: INTRO_GLOW_MS, easing: 'ease-in' });
    run(dial, [{ borderColor: '#3A2614' }, { borderColor: '#FFB547' }], { duration: INTRO_GLOW_MS, easing: 'ease-in' });
    const sweep = run(ipNeedle, [{ left: '4%' }, { left: '72%', offset: 0.75 }, { left: '66%' }], { duration: INTRO_SWEEP_MS, delay: INTRO_GLOW_MS, easing: 'cubic-bezier(.3,.9,.4,1)' });

    const skip = e => {
        if (e && e.type === 'pointerdown') e.preventDefault();
        live.forEach(a => { try { a.finish(); } catch (err) { /* ignore */ } });
    };
    layer.addEventListener('pointerdown', skip);
    const onKey = e => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') skip(); };
    document.addEventListener('keydown', onKey);

    // 3. L'écran s'allume : la couche s'efface, l'accueil monte
    return settle(sweep).then(() => {
        document.removeEventListener('keydown', onKey);
        cascade.forEach(a => a.play());
        const out = layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: INTRO_OUT_MS, easing: 'ease-out', fill: 'forwards' });
        layer.style.pointerEvents = 'none';
        return Promise.all([settle(out), ...cascade.map(settle)]);
    }).then(() => {
        layer.remove();
        cascade.forEach(a => a.cancel());
    });
}

// ═══ Entre deux manches : balayage du cadran (≈ 1,1 s) ═══
// Le cadran s'allume, l'aiguille glisse de la station de l'équipe qui vient de jouer à celle qui prend la main,
// qui s'éclaire. Passable d'un toucher. Mouvement réduit : rien.
// Il ne recouvre jamais l'écran du Psycho : `onCovered` affiche la passation, jamais la cible.
const TUNE_IN_MS = 120;
const TUNE_SWEEP_MS = 520;
const TUNE_LIGHT_MS = 160;
const TUNE_OUT_MS = 300;

function playTuning({ names, to, mascot, round, onCovered }) {
    if (!canAnimate()) { onCovered(); return Promise.resolve(); }
    const safe = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

    const layer = document.createElement('div');
    layer.className = 'tune';
    layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML = `<small>Manche ${round}</small>`
        + `<div class="tune-dial"><span class="tune-st s0">${safe(names[0])}</span><span class="tune-st s1">${safe(names[1])}</span><i class="tune-needle"></i></div>`
        + `<span class="mascot">${Mascots.mascotSVG(mascot, 'joie')}</span>`;
    document.body.appendChild(layer);
    const needle = layer.querySelector('.tune-needle');
    const station = layer.querySelector(`.s${to}`);
    const from = to === 1 ? '24%' : '76%';
    const dest = to === 1 ? '76%' : '24%';
    const over = to === 1 ? '82%' : '18%';
    needle.style.left = from;
    Feedback.curtain();

    let covered = false;
    const cover = () => { if (!covered) { covered = true; onCovered(); } };
    let done;
    const finished = new Promise(resolve => { done = resolve; });
    let closing = false;

    const fadeIn = layer.animate([{ opacity: 0 }, { opacity: 1 }], { duration: TUNE_IN_MS, easing: 'ease-out', fill: 'both' });
    const sweep = needle.animate([{ left: from }, { left: over, offset: 0.7 }, { left: dest }], { duration: TUNE_SWEEP_MS, delay: TUNE_IN_MS, easing: 'cubic-bezier(.3,.9,.4,1)', fill: 'both' });
    settle(fadeIn).then(cover);

    const close = () => {
        if (closing) return;
        closing = true;
        [fadeIn, sweep].forEach(a => { try { a.finish(); } catch (e) { /* ignore */ } });
        station.classList.add('lit');
        cover();
        const out = layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: TUNE_OUT_MS, delay: TUNE_LIGHT_MS, easing: 'ease-in', fill: 'forwards' });
        const remove = () => { layer.remove(); done(); };
        setTimeout(remove, TUNE_LIGHT_MS + TUNE_OUT_MS + 800);   // filet de sécurité : le cadran ne reste jamais devant l'écran
        settle(out).then(remove);
    };
    settle(sweep).then(close);
    layer.addEventListener('pointerdown', e => { e.preventDefault(); close(); });
    return finished;
}

// ═══ Victoire : petites ondes qui tombent, aux couleurs de l'équipe gagnante ═══
function playWaveRain(colors) {
    if (!canAnimate()) return;
    const layer = document.createElement('div');
    layer.className = 'wave-rain';
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
    const anims = [];
    for (let i = 0; i < 20; i++) {
        layer.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 30 14" style="left:${Math.random() * 100}%"><path d="M2 7 Q8.5 -1 15 7 Q21.5 15 28 7" fill="none" stroke="${colors[i % colors.length]}" stroke-width="4" stroke-linecap="round"/></svg>`);
        const w = layer.lastElementChild;
        const rot = (Math.random() * 2 - 1) * 360;
        const drift = (Math.random() * 2 - 1) * 70;
        anims.push(w.animate([
            { transform: 'translate(0, -10vh) rotate(0deg)' },
            { transform: `translate(${drift}px, 110vh) rotate(${rot}deg)` }
        ], { duration: 1800 + Math.random() * 1200, delay: 300 + Math.random() * 600, easing: 'cubic-bezier(.3,.1,.6,1)', fill: 'both' }));
    }
    Promise.all(anims.map(settle)).then(() => layer.remove());
    layer.addEventListener('pointerdown', () => layer.remove());
}

// ═══ Installation : invite du navigateur, sinon guide pas à pas adapté à l'appareil ═══
const INSTALL_GUIDE_KEY = 'ldo-install-guide';
let deferredPrompt = null;

const isStandalone = () => {
    if (window.HUB) return true; // sous la Ludothèque, c'est elle qu'on installe
    try { if (matchMedia('(display-mode: standalone)').matches) return true; } catch (e) { /* ignore */ }
    return navigator.standalone === true;
};
const isIOSDevice = () => /iphone|ipad|ipod/i.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function detectPlatform() {
    const ua = navigator.userAgent || '';
    const inApp = /FBAN|FBAV|FB_IAB|Instagram|Messenger|Snapchat|TikTok|LinkedInApp|Line\//i.test(ua);
    if (isIOSDevice()) {
        return { os: 'ios', browser: inApp ? 'inapp' : /CriOS/.test(ua) ? 'chrome' : /FxiOS/.test(ua) ? 'firefox' : /EdgiOS/.test(ua) ? 'edge' : 'safari' };
    }
    if (/Android/i.test(ua)) {
        return { os: 'android', browser: inApp || /; wv\)/.test(ua) ? 'inapp' : /SamsungBrowser/.test(ua) ? 'samsung' : /Firefox/.test(ua) ? 'firefox' : /EdgA/.test(ua) ? 'edge' : /Chrome/.test(ua) ? 'chrome' : 'other' };
    }
    return { os: 'desktop', browser: /Edg\//.test(ua) ? 'edge' : /Firefox/.test(ua) ? 'firefox' : /Chrome|Chromium/.test(ua) ? 'chrome' : /Safari/.test(ua) ? 'safari' : 'other' };
}

const q = label => `« <b>${label}</b> »`;
function installSteps({ os, browser }) {
    if (browser === 'inapp') {
        const target = os === 'ios' ? 'Safari' : 'Chrome';
        return { title: `Ouvre la page dans ${target}`, steps: [
            'Tu es dans le navigateur d\'une appli (Instagram, Messenger…), qui ne permet pas d\'installer.',
            `Touche le menu ${icon('dots-v')} ou ${icon('share')} de cette fenêtre, puis ${q(`Ouvrir dans ${target}`)}.`,
            `Une fois dans ${target}, ce guide t'expliquera la suite.`
        ] };
    }
    if (os === 'ios') {
        const where = browser === 'safari' ? 'en bas de l\'écran (en haut à droite sur iPad)'
            : browser === 'firefox' ? `dans le menu ${icon('menu-lines')}` : 'dans la barre d\'adresse, en haut à droite';
        return { title: 'Ajoute Longueur d\'Ondes à ton écran d\'accueil', steps: [
            `Touche le bouton Partager ${icon('share')} ${where}.`,
            `Fais défiler et choisis ${q('Sur l\'écran d\'accueil')} ${icon('add-square')}.`,
            `Touche ${q('Ajouter')} en haut à droite : l'icône apparaît avec tes autres applis.`
        ], note: browser === 'safari' ? '' : 'Si l\'option n\'apparaît pas, ouvre cette page dans Safari.' };
    }
    if (os === 'android') {
        if (browser === 'samsung') {
            return { title: 'Installe Longueur d\'Ondes sur ton téléphone', steps: [
                `Touche le menu ${icon('menu-lines')} en bas à droite.`,
                `Choisis ${q('Ajouter la page à')}, puis ${q('Écran d\'accueil')}.`,
                `Confirme avec ${q('Ajouter')}.`
            ] };
        }
        return { title: 'Installe Longueur d\'Ondes sur ton téléphone', steps: [
            `Touche le menu ${icon('dots-v')} en haut à droite${browser === 'firefox' ? ' (ou en bas)' : ''}.`,
            `Choisis ${q('Installer l\'application')} (ou ${q('Ajouter à l\'écran d\'accueil')}).`,
            `Confirme avec ${q('Installer')} : l'icône apparaît avec tes autres applis.`
        ] };
    }
    if (browser === 'chrome' || browser === 'edge') {
        return { title: 'Installe Longueur d\'Ondes sur ton ordinateur', steps: [
            `Clique sur l'icône d'installation ${icon('install-screen')} à droite de la barre d'adresse.`,
            `Ou ouvre le menu ${icon('dots-v')} du navigateur et choisis ${q('Installer Longueur d\'Ondes')}.`,
            `Confirme avec ${q('Installer')}.`
        ], note: 'Le jeu est pensé pour le téléphone : un seul appareil qui passe de main en main.' };
    }
    if (browser === 'safari') {
        return { title: 'Ajoute Longueur d\'Ondes au Dock', steps: [
            `Ouvre le menu ${q('Fichier')} en haut de l'écran.`,
            `Choisis ${q('Ajouter au Dock')}, puis ${q('Ajouter')}.`
        ], note: 'Disponible à partir de macOS Sonoma. Le jeu est pensé pour le téléphone.' };
    }
    return null;
}

function renderInstallGuide() {
    const guide = installSteps(detectPlatform());
    let html = '<p class="install-intro">Installé, le jeu s\'ouvre en plein écran, d\'un seul geste, et marche même sans réseau.</p>';
    if (deferredPrompt) html += '<p>Ton navigateur peut l\'installer directement :</p>';
    else if (guide) {
        html += `<h3>${guide.title}</h3><ol class="install-steps">${guide.steps.map(s => `<li>${s}</li>`).join('')}</ol>`;
        if (guide.note) html += `<p class="install-note">${guide.note}</p>`;
    } else {
        html += '<p>Ce navigateur ne permet pas d\'installer l\'app. Tu peux jouer directement ici, ou ouvrir la page dans Chrome ou Edge pour l\'installer.</p>';
    }
    document.getElementById('install-body').innerHTML = html;
    document.getElementById('install-go').hidden = !deferredPrompt;
    document.getElementById('install-later').textContent = deferredPrompt || guide ? 'Plus tard' : 'Compris';
}

const installSeen = () => { try { return localStorage.getItem(INSTALL_GUIDE_KEY) === '1'; } catch (e) { return true; } };

function initInstall({ openSheet, closeSheet, canAutoOpen }) {
    const btn = document.getElementById('btn-install');
    const setVisible = v => { btn.hidden = !v; };
    const open = () => { renderInstallGuide(); openSheet('install'); };
    btn.addEventListener('click', async () => {
        if (deferredPrompt) {
            const p = deferredPrompt;
            deferredPrompt = null;
            p.prompt();
            try { if ((await p.userChoice).outcome === 'accepted') { setVisible(false); return; } } catch (e) { /* ignore */ }
        }
        open();
    });
    document.getElementById('install-go').addEventListener('click', async () => {
        if (!deferredPrompt) return;
        const p = deferredPrompt;
        deferredPrompt = null;
        p.prompt();
        let ok = false;
        try { ok = (await p.userChoice).outcome === 'accepted'; } catch (e) { /* ignore */ }
        if (ok) { setVisible(false); closeSheet(); } else renderInstallGuide();
    });
    document.getElementById('install-later').addEventListener('click', () => closeSheet());

    if (isStandalone()) { setVisible(false); return { maybeAutoOpen: () => {} }; }
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; setVisible(true); });
    addEventListener('appinstalled', () => { deferredPrompt = null; setVisible(false); });
    setVisible(detectPlatform().os !== 'desktop');

    return {
        // Première visite : le guide s'ouvre tout seul, une seule fois, après l'animation de lancement
        maybeAutoOpen(after) {
            if (installSeen()) return;
            Promise.resolve(after).then(() => setTimeout(() => {
                if (!canAutoOpen()) return;
                try { localStorage.setItem(INSTALL_GUIDE_KEY, '1'); } catch (e) { /* ignore */ }
                open();
            }, 500));
        }
    };
}

// ═══ Hors ligne ═══
function registerServiceWorker() {
    if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
    addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}
