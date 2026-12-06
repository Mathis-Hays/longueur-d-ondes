// Affichage et enchaînement des écrans.

const $ = id => document.getElementById(id);

const RESULT_TITLES = {
    4: 'Pile sur la fréquence',
    3: 'Signal clair',
    2: 'Signal faible',
    0: 'Hors fréquence'
};

const HOLD_MS = 700;
const SAVE_KEY = 'ldo-game';
const THEME_KEY = 'ldo-theme';
const SETUP_KEY = 'ldo-setup';     // derniers réglages de l'accueil : mascottes et objectif
const DEFAULT_MASCOTS = ['sinus', 'carree'];

let game = null;
let goal = 10;
let setupMascots = DEFAULT_MASCOTS.slice();
let resumed = false;

// --- Sauvegarde : un téléphone qui se verrouille ne doit pas effacer la partie ---
function save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(game)); } catch (e) { /* stockage indisponible */ }
}
function load() {
    try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { return null; }
}
function clearSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* stockage indisponible */ }
}
// Parties sauvées avant l'arrivée des mascottes : on complète sans rien perdre.
function migrate(saved) {
    saved.mascots = Mascots.fixMascots(saved.mascots || DEFAULT_MASCOTS, 2);
    if (!Number.isInteger(saved.roundNo)) saved.roundNo = 1;
    return saved;
}
function saveSetup() {
    try { localStorage.setItem(SETUP_KEY, JSON.stringify({ mascots: setupMascots, goal })); } catch (e) { /* stockage indisponible */ }
}
function loadSetup() {
    try {
        const s = JSON.parse(localStorage.getItem(SETUP_KEY));
        if (s) {
            setupMascots = Mascots.fixMascots(s.mascots, 2);
            if ([5, 10, 15].includes(s.goal)) goal = s.goal;
        }
    } catch (e) { /* stockage indisponible */ }
}

// --- Thème : Jour, Nuit, ou Auto (suit le téléphone). Posé dans le <head> avant le premier rendu. ---
const darkQuery = matchMedia('(prefers-color-scheme: dark)');
function themeChoice() {
    let c = 'auto';
    try { c = localStorage.getItem(THEME_KEY) || 'auto'; } catch (e) { /* stockage indisponible */ }
    if (c === 'light') c = 'day';
    if (c === 'dark') c = 'night';
    return ['day', 'night', 'auto'].includes(c) ? c : 'auto';
}
function applyTheme() {
    const choice = themeChoice();
    const night = choice === 'night' || (choice === 'auto' && darkQuery.matches);
    document.documentElement.dataset.theme = night ? 'night' : 'day';
    $('meta-theme-color').setAttribute('content', night ? '#18110C' : '#F2E8D6');
    document.querySelectorAll('[data-theme-choice]').forEach(b => b.setAttribute('aria-pressed', b.dataset.themeChoice === choice));
}
function setTheme(choice) {
    try { localStorage.setItem(THEME_KEY, choice); } catch (e) { /* stockage indisponible */ }
    applyTheme();
}
// Ancien format (« light » / « dark ») : réécrit une fois dans le nouveau.
try { const old = localStorage.getItem(THEME_KEY); if (old === 'light' || old === 'dark') localStorage.setItem(THEME_KEY, themeChoice()); } catch (e) { /* ignore */ }
darkQuery.addEventListener('change', () => { if (themeChoice() === 'auto') applyTheme(); });
document.querySelectorAll('[data-theme-choice]').forEach(b => b.addEventListener('click', () => setTheme(b.dataset.themeChoice)));

// --- Feuilles (règles, réglages, installation) ---
let openedSheet = null;
let sheetOpener = null;
function openSheet(name) {
    closeSheet(false);
    const sheet = $(`sheet-${name}`);
    sheetOpener = document.activeElement;
    sheet.hidden = false;
    openedSheet = sheet;
    document.body.classList.add('sheet-open');
    const close = sheet.querySelector('[data-close]');
    if (close) close.focus({ preventScroll: true });
}
function closeSheet(restoreFocus = true) {
    if (!openedSheet) return;
    openedSheet.hidden = true;
    openedSheet = null;
    document.body.classList.remove('sheet-open');
    if (restoreFocus && sheetOpener && sheetOpener.focus) sheetOpener.focus({ preventScroll: true });
}
document.querySelectorAll('[data-sheet]').forEach(b => b.addEventListener('click', () => openSheet(b.dataset.sheet)));
document.querySelectorAll('.sheet').forEach(s => s.addEventListener('click', e => {
    if (e.target === s || e.target.closest('[data-close]')) closeSheet();
}));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && openedSheet) closeSheet(); });

// --- Réglages : sons et vibrations ---
function renderPrefs() {
    document.querySelectorAll('[data-pref]').forEach(b => b.setAttribute('aria-checked', Feedback.getPref(b.dataset.pref)));
    $('pref-vibrate').hidden = !Feedback.canVibrate();
}
document.querySelectorAll('[data-pref]').forEach(b => b.addEventListener('click', () => {
    Feedback.togglePref(b.dataset.pref);
    renderPrefs();
    if (b.dataset.pref === 'vibrate') Feedback.vibrate(25);
    if (b.dataset.pref === 'sound') Feedback.ding();
}));

// --- Rendu ---
const escapeHTML = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const teamColor = i => Mascots.mascotInfo(game.mascots[i]).deep;
const face = (id, expr = 'base', cls = '') => `<span class="mascot ${cls}" aria-hidden="true">${Mascots.mascotSVG(id, expr)}</span>`;
const pick = list => list[Math.floor(Math.random() * list.length)];

function scaleHTML(pair) {
    return `<span><small>← ${FREQ_MIN}</small>${escapeHTML(pair[0])}</span>` +
           `<span><small>${FREQ_MAX} →</small>${escapeHTML(pair[1])}</span>`;
}

// Chaque zone couvre les valeurs entières à ±maxDiff de la cible, d'où le +1.
// On dessine la plus large d'abord pour que la plus précise reste au-dessus.
// Chaque zone a son motif (pois, rayures, plein) : la couleur n'est jamais le seul indice.
function zonesHTML(target) {
    return [...ZONES].reverse().map(({ maxDiff, points, cls }) => {
        const width = 2 * maxDiff + 1;
        const label = maxDiff === ZONES[0].maxDiff ? points : '';
        return `<div class="zone ${cls}" style="left: ${target - width / 2}%; width: ${width}%">${label}</div>`;
    }).join('');
}

const needleHTML = position => `<div class="needle" style="left: ${position}%"></div>`;

function renderTopbar(name) {
    const i = game.turn;
    const chip = $('team-chip');
    chip.style.setProperty('--team', teamColor(i));
    chip.innerHTML = `${face(game.mascots[i])}<span class="chip-name">${escapeHTML(game.teams[i].name)}</span>`;
    $('score-mini').innerHTML = game.teams.map((t, k) => `<i style="--team:${teamColor(k)}"></i><span aria-label="${escapeHTML(t.name)} : ${t.score}">${t.score}</span>`).join('<small aria-hidden="true">·</small>')
        + `<small>/${game.goal}</small>`;
    $('topbar').classList.toggle('only-quit', name === 'pass');
}

// Course des scores : une barre par équipe à sa couleur, mascotte au bout, « +3 » en or si elle vient de marquer.
function raceHTML(gainTeam = -1, gain = 0) {
    return game.teams.map((t, i) => {
        const pct = Math.max(6, Math.min(100, t.score / game.goal * 100));
        return `<div class="race-row${i === game.turn ? ' current' : ''}" style="--team:${teamColor(i)}">
            <div class="race-main"><span class="race-name">${escapeHTML(t.name)}</span>
                <div class="race-track"><span class="race-bar" style="width: calc(${pct}% - 20px)"></span>${face(game.mascots[i], 'base', 'race-m')}${i === gainTeam && gain ? `<em>+${gain}</em>` : ''}</div></div>
            <strong>${t.score}</strong></div>`;
    }).join('');
}

function showScreen(name) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    $(`screen-${name}`).classList.add('active');
    const inGame = name !== 'setup' && name !== 'win';
    $('topbar').hidden = !inGame;
    if (game && inGame) renderTopbar(name);
    if (game) document.querySelector('.app').style.setProperty('--team', teamColor(game.turn));
    window.scrollTo(0, 0);
}

// --- Accueil ---
function renderSetupFaces() {
    [0, 1].forEach(i => {
        const info = Mascots.mascotInfo(setupMascots[i]);
        const btn = $(`face-${i}`);
        btn.style.setProperty('--team', info.deep);
        btn.innerHTML = face(info.id);
        btn.setAttribute('aria-label', `Mascotte de l'équipe ${i + 1} : ${info.label}. Toucher pour changer.`);
    });
    $('start-faces').innerHTML = setupMascots.map(id => face(id)).join('');
    $('start-recap').textContent = `${goal} pts`;
}
// Toucher une tête passe à la mascotte suivante, sans jamais prendre celle de l'autre équipe.
[0, 1].forEach(i => $(`face-${i}`).addEventListener('click', () => {
    const ids = Mascots.MASCOTS.map(m => m.id);
    let k = ids.indexOf(setupMascots[i]);
    do { k = (k + 1) % ids.length; } while (ids[k] === setupMascots[1 - i]);
    setupMascots[i] = ids[k];
    saveSetup();
    renderSetupFaces();
    const svg = $(`face-${i}`).querySelector('.mascot');
    if (svg && svg.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        svg.animate([{ transform: 'scale(.7) rotate(-10deg)' }, { transform: 'scale(1.15) rotate(6deg)', offset: .55 }, { transform: 'none' }], { duration: 400, easing: 'cubic-bezier(.34,1.56,.64,1)' });
    }
}));

// --- Passation ---
function passLine() {
    const me = game.teams[game.turn].score;
    const them = game.teams[1 - game.turn].score;
    if (resumed) return pick(Mascots.LINES.resumed);
    if (game.roundNo === 1) return pick(Mascots.LINES.first);
    if (me < them) return pick(Mascots.LINES.behind);
    if (me > them) return pick(Mascots.LINES.ahead);
    return pick(Mascots.LINES.any);
}

function showPass() {
    const i = game.turn;
    $('pass-team').textContent = game.teams[i].name;
    $('pass-line').textContent = passLine();
    resumed = false;
    $('pass-mascot').innerHTML = Mascots.mascotSVG(game.mascots[i], 'joie', { wave: true });
    $('pass-race').innerHTML = raceHTML();
    resetHoldHint();
    showScreen('pass');
}

function showPsychic() {
    const { round } = game;
    $('p-scale').innerHTML = scaleHTML(round.pair);
    $('p-band').innerHTML = zonesHTML(round.target);
    $('p-band').setAttribute('role', 'img');
    $('p-band').setAttribute('aria-label', `Cible : ${toFrequency(round.target)} MHz`);
    $('clue').value = round.clue;
    showScreen('psychic');
}

function showGuess() {
    const { round } = game;
    const clue = $('clue-display');
    clue.textContent = round.clue ? `« ${round.clue} »` : 'Écoutez le Psycho';
    clue.classList.toggle('is-empty', !round.clue);
    $('g-scale').innerHTML = scaleHTML(round.pair);
    $('g-band').innerHTML = needleHTML(round.guess);
    setGuess(round.guess, true);
    showScreen('guess');
}

// VU-mètre : l'aiguille se pose sur la zone gagnée. Mêmes motifs que les zones de l'échelle
// (pointillé = 2, tirets = 3, plein = 4) et chiffres gravés : la couleur n'est jamais le seul indice.
const VU_ANGLE = { 0: -34, 2: -2, 3: 22, 4: 50 };
function vuSVG() {
    const P = (a, r) => [64 + r * Math.sin(a * Math.PI / 180), 78 - r * Math.cos(a * Math.PI / 180)].map(v => v.toFixed(1));
    const arc = (a0, a1, r, attrs) => { const [x0, y0] = P(a0, r), [x1, y1] = P(a1, r); return `<path d="M${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}" fill="none" ${attrs}/>`; };
    const label = (a, t) => { const [x, y] = P(a, 44); return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" font-family="Space Mono, monospace" font-weight="700" font-size="10" fill="currentColor">${t}</text>`; };
    return `<svg viewBox="0 0 128 84" style="color:var(--ink)">`
        + arc(-60, -22, 60, 'stroke="var(--muted)" stroke-width="3"')
        + arc(-18, 2, 60, 'stroke="var(--gold)" stroke-width="6" stroke-linecap="round" stroke-dasharray="0.1 5"')
        + arc(6, 26, 60, 'stroke="var(--gold)" stroke-width="6" stroke-dasharray="5 3"')
        + arc(30, 58, 60, 'stroke="var(--gold)" stroke-width="7"')
        + label(-48, 0) + label(-13, 2) + label(12, 3) + label(38, 4)
        + '</svg><i class="vu-needle"></i><i class="vu-pivot"></i>';
}
$('vu').innerHTML = vuSVG();

function showResult(fresh = false) {
    const { round, lastPoints: points } = game;
    const pts = $('result-points');
    pts.textContent = points > 0 ? `+${points}` : '0';
    pts.classList.toggle('is-zero', points === 0);
    $('result-title').textContent = RESULT_TITLES[points];
    const vu = $('vu');
    const angle = VU_ANGLE[points] ?? VU_ANGLE[0];
    vu.style.setProperty('--a', `${angle}deg`);

    $('r-scale').innerHTML = scaleHTML(round.pair);
    $('r-band').innerHTML = zonesHTML(round.target) + needleHTML(round.guess);
    $('stat-target').textContent = toFrequency(round.target);
    $('stat-guess').textContent = toFrequency(round.guess);
    $('stat-diff').textContent = `${toMHzGap(Math.abs(round.guess - round.target))} MHz`;
    $('result-race').innerHTML = raceHTML(game.turn, fresh ? points : 0);
    $('btn-next-label').textContent = isWon(game) ? 'Voir le vainqueur' : 'Manche suivante';
    showScreen('result');

    // L'aiguille monte, dépasse et se pose (0,9 s) ; le chiffre apparaît quand elle se pose.
    if (fresh && canAnimate()) {
        const n = vu.querySelector('.vu-needle');
        n.animate([
            { transform: 'rotate(-60deg)' },
            { transform: `rotate(${Math.min(62, angle + 12)}deg)`, offset: 0.6 },
            { transform: `rotate(${angle - 4}deg)`, offset: 0.82 },
            { transform: `rotate(${angle}deg)` }
        ], { duration: 900, easing: 'cubic-bezier(.3,.8,.4,1)' });
        pts.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 0, transform: 'scale(.6)', offset: 0.6 }, { opacity: 1, transform: 'none' }], { duration: 900, easing: 'ease-out' });
    }
}

function showWin() {
    const w = winnerIndex(game);
    const l = 1 - w;
    const app = document.querySelector('.app');
    $('win-team').textContent = game.teams[w].name;
    $('win-score').textContent = `${game.teams[w].score} à ${game.teams[l].score} · sur la même fréquence`;
    $('win-star').innerHTML = '<i class="ring"></i><i class="ring"></i><i class="ring"></i>'
        + `<span class="mascot win-m" aria-hidden="true">${Mascots.mascotSVG(game.mascots[w], 'roi')}</span>`;
    $('win-other').innerHTML = `${face(game.mascots[l], 'triste')}<span>${escapeHTML(game.teams[l].name)} · ${game.teams[l].score}</span>`;
    showScreen('win');
    app.style.setProperty('--team', teamColor(w));
    playWaveRain([teamColor(w), 'var(--gold)']);
}

// --- Réglage : glisser sur la bande, tourner la molette, ou flèches du clavier ---
function setGuess(value, silent = false) {
    const position = clampPosition(value);
    if (!silent && position !== game.round.guess) Feedback.tick();
    game.round.guess = position;
    const needle = $('g-band').querySelector('.needle');
    if (needle) needle.style.left = `${position}%`;
    $('g-band').setAttribute('aria-valuenow', position);
    $('g-band').setAttribute('aria-valuetext', `${toFrequency(position)} MHz`);
    $('readout').textContent = toFrequency(position);
    $('knob').style.setProperty('--rot', `${(position - 50) * 3}deg`);
}

function arrowStep(e, step) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { setGuess(game.round.guess + step); e.preventDefault(); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { setGuess(game.round.guess - step); e.preventDefault(); }
}

const guessBand = $('g-band');
const positionFromPointer = e => {
    const rect = guessBand.getBoundingClientRect();
    return (e.clientX - rect.left) / rect.width * 100;
};
guessBand.addEventListener('pointerdown', e => { guessBand.setPointerCapture(e.pointerId); setGuess(positionFromPointer(e)); });
guessBand.addEventListener('pointermove', e => { if (guessBand.hasPointerCapture(e.pointerId)) setGuess(positionFromPointer(e)); });
guessBand.addEventListener('keydown', e => arrowStep(e, e.shiftKey ? 5 : 1));

// La molette avance d'un cran tous les 3° de rotation autour de son centre.
const knob = $('knob');
const DEG_PER_STEP = 3;
let knobAngle = null;
const angleFromPointer = e => {
    const rect = knob.getBoundingClientRect();
    return Math.atan2(e.clientY - (rect.top + rect.height / 2), e.clientX - (rect.left + rect.width / 2)) * 180 / Math.PI;
};
knob.addEventListener('pointerdown', e => { knobAngle = angleFromPointer(e); knob.setPointerCapture(e.pointerId); });
knob.addEventListener('pointermove', e => {
    if (knobAngle === null) return;
    const angle = angleFromPointer(e);
    let delta = angle - knobAngle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    const steps = Math.trunc(delta / DEG_PER_STEP);
    if (steps) {
        setGuess(game.round.guess + steps);
        knobAngle += steps * DEG_PER_STEP;
    }
});
['pointerup', 'pointercancel'].forEach(t => knob.addEventListener(t, () => { knobAngle = null; }));
knob.addEventListener('keydown', e => arrowStep(e, 1));

// --- Maintenir pour révéler la cible (relâcher trop tôt explique qu'il faut maintenir) ---
const holdBtn = $('btn-hold');
let holdStart = null;
let holdFrame = 0;
let holdProgress = 0;

function resetHoldHint() {
    $('hold-hint').textContent = 'Toi seul regardes : maintiens pour voir la cible.';
    $('hold-hint').classList.remove('is-nudge');
}
function holdTick(now) {
    if (holdStart === null) return;
    holdProgress = Math.min(1, (now - holdStart) / HOLD_MS);
    holdBtn.style.setProperty('--progress', holdProgress);
    if (holdProgress < 1) {
        holdFrame = requestAnimationFrame(holdTick);
        return;
    }
    stopHold();
    Feedback.reveal();
    Feedback.vibrate(25);
    showPsychic();
}
function startHold(e) {
    e.preventDefault();
    holdStart = performance.now();
    holdProgress = 0;
    holdBtn.classList.add('holding');
    holdFrame = requestAnimationFrame(holdTick);
}
function stopHold(e) {
    const tooShort = holdStart !== null && holdProgress < 1 && e && (e.type === 'pointerup' || e.type === 'keyup');
    holdStart = null;
    cancelAnimationFrame(holdFrame);
    holdBtn.classList.remove('holding');
    holdBtn.style.setProperty('--progress', 0);
    if (tooShort) {
        Feedback.nope();
        const hint = $('hold-hint');
        hint.textContent = 'Maintiens jusqu\'au bout pour voir la cible.';
        hint.classList.remove('is-nudge');
        void hint.offsetWidth;
        hint.classList.add('is-nudge');
    }
}
holdBtn.addEventListener('pointerdown', startHold);
['pointerup', 'pointerleave', 'pointercancel'].forEach(t => holdBtn.addEventListener(t, stopHold));
holdBtn.addEventListener('keydown', e => {
    if ((e.key === ' ' || e.key === 'Enter') && holdStart === null && !e.repeat) startHold(e);
});
holdBtn.addEventListener('keyup', stopHold);
holdBtn.addEventListener('contextmenu', e => e.preventDefault());

// --- Quitter : fenêtre de confirmation ---
$('btn-quit').addEventListener('click', async () => {
    const ok = await askConfirm({
        title: 'Quitter la partie\u00a0?',
        text: 'Les scores de cette partie seront effacés.',
        ok: 'Quitter',
        cancel: 'Continuer à jouer',
        art: Mascots.mascotSVG(game.mascots[game.turn], 'triste')
    });
    if (!ok) return;
    clearSave();
    game = null;
    showScreen('setup');
});

// --- Enchaînement ---
function nextRound() {
    game.round = newRound(game.round.pair);
    game.lastPoints = null;
    game.roundNo += 1;
    save();
    showPass();
}

function setGoal(value) {
    goal = value;
    document.querySelectorAll('#goal-picker button').forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.goal) === value));
    $('start-recap').textContent = `${goal} pts`;
}
document.querySelectorAll('#goal-picker button').forEach(btn => btn.addEventListener('click', () => { setGoal(Number(btn.dataset.goal)); saveSetup(); }));

$('btn-start').addEventListener('click', () => {
    const names = [0, 1].map(i => $(`team-name-${i}`).value.trim() || `Équipe ${i + 1}`);
    game = newGame(names, goal, setupMascots.slice());
    save();
    showPass();
});

$('btn-shuffle').addEventListener('click', () => {
    const clue = $('clue').value;
    game.round = newRound(game.round.pair);
    game.round.clue = clue;
    save();
    showPsychic();
});

$('btn-hide').addEventListener('click', () => {
    game.round.clue = $('clue').value.trim();
    save();
    showGuess();
});

$('btn-lock').addEventListener('click', () => {
    const points = computeScore(game.round.guess, game.round.target);
    game.lastPoints = points;
    game.teams[game.turn].score += points;
    save();
    if (points) Feedback.ding(); else Feedback.nope();
    Feedback.vibrate(points ? 25 : [40, 60, 40]);
    showResult(true);
});

let curtainPlaying = false;
$('btn-next').addEventListener('click', () => {
    if (curtainPlaying) return;
    if (isWon(game)) {
        clearSave();
        showWin();
        return;
    }
    game.turn = 1 - game.turn;
    save();
    // Le cadran balaie de la station de l'équipe qui vient de jouer à celle qui prend la main.
    curtainPlaying = true;
    playTuning({
        names: game.teams.map(t => t.name),
        to: game.turn,
        mascot: game.mascots[game.turn],
        round: game.roundNo + 1,
        onCovered: nextRound
    }).then(() => { curtainPlaying = false; });
});

$('btn-rematch').addEventListener('click', () => {
    game = newGame(game.teams.map(t => t.name), game.goal, game.mascots);
    save();
    showPass();
});

$('btn-new').addEventListener('click', () => { game = null; showScreen('setup'); });

// --- Démarrage : reprendre une partie en cours, sans jamais rouvrir sur la cible ---
Feedback.init();
applyTheme();
renderPrefs();
loadSetup();
setGoal(goal);
renderSetupFaces();
registerServiceWorker();
const install = initInstall({ openSheet, closeSheet, canAutoOpen: () => !openedSheet && $('screen-setup').classList.contains('active') });

const saved = load();
if (saved && saved.teams && saved.round) {
    game = migrate(saved);
    setGoal(game.goal);
    game.teams.forEach((t, i) => { $(`team-name-${i}`).value = t.name; });
    setupMascots = game.mascots.slice();
    renderSetupFaces();
    if (game.lastPoints !== null) showResult();
    else { resumed = true; showPass(); }
    document.documentElement.classList.remove('intro-pending');
} else {
    showScreen('setup');
    install.maybeAutoOpen(playIntro());
}
