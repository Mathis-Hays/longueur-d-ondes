// Sons et vibrations (portés de Time's Up) : sons synthétisés en Web Audio, aucun fichier audio.
// Préférences de l'appareil (hors partie), activées par défaut, réglables dans la feuille « Réglages ».

const Feedback = (() => {
    const PREFS_KEY = 'ldo-prefs';
    let prefs = null;

    function load() {
        if (prefs) return prefs;
        prefs = { sound: true, vibrate: true };
        try { Object.assign(prefs, JSON.parse(localStorage.getItem(PREFS_KEY) || '{}')); } catch (e) { /* stockage indisponible */ }
        return prefs;
    }
    const getPref = name => load()[name] !== false;
    function togglePref(name) {
        const p = load();
        p[name] = !getPref(name);
        try { localStorage.setItem(PREFS_KEY, JSON.stringify(p)); } catch (e) { /* stockage indisponible */ }
        return p[name];
    }

    // --- Audio ---
    let ctx = null;
    let primed = false;
    function getCtx() {
        if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            try { ctx = new AC(); } catch (e) { return null; }
        }
        return ctx;
    }
    // Les navigateurs bloquent l'audio avant un geste : on le débloque au premier toucher.
    function unlockAudio() {
        const c = getCtx();
        if (!c) return;
        if (c.state !== 'running') c.resume().catch(() => {});
        if (!primed) {
            const src = c.createBufferSource();
            src.buffer = c.createBuffer(1, 1, 22050);
            src.connect(c.destination);
            src.start(0);
            primed = true;
        }
    }
    function init() {
        // iOS 16.4+ : sans session « playback », le bouton silencieux coupe les sons Web Audio
        try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* ignore */ }
        ['touchend', 'click', 'keydown'].forEach(type => document.addEventListener(type, unlockAudio, { capture: true, passive: true }));
    }

    function tone({ freq, start = 0, dur = 0.15, type = 'sine', gain = 0.15, slideTo = null }) {
        if (!getPref('sound')) return;
        const c = getCtx();
        if (!c || c.state !== 'running') return;
        const t0 = c.currentTime + start;
        const osc = c.createOscillator();
        const amp = c.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t0);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
        amp.gain.setValueAtTime(0.0001, t0);
        amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
        amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(amp);
        amp.connect(c.destination);
        osc.start(t0);
        osc.stop(t0 + dur + 0.03);
    }
    function hiss({ start = 0, dur = 0.3, gain = 0.08, from = 900, to = 3800 }) {
        if (!getPref('sound')) return;
        const c = getCtx();
        if (!c || c.state !== 'running') return;
        const t0 = c.currentTime + start;
        const len = Math.ceil(c.sampleRate * (dur + 0.05));
        const buf = c.createBuffer(1, len, c.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
        const src = c.createBufferSource();
        src.buffer = buf;
        const f = c.createBiquadFilter();
        f.type = 'bandpass';
        f.Q.value = 0.8;
        f.frequency.setValueAtTime(from, t0);
        f.frequency.exponentialRampToValueAtTime(to, t0 + dur);
        const amp = c.createGain();
        amp.gain.setValueAtTime(0.0001, t0);
        amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.02);
        amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        src.connect(f); f.connect(amp); amp.connect(c.destination);
        src.start(t0);
        src.stop(t0 + dur + 0.05);
    }

    // Points marqués : deux notes qui montent.
    function ding() {
        tone({ freq: 784, dur: 0.2, gain: 0.17 });
        tone({ freq: 1175, start: 0.07, dur: 0.42, gain: 0.13 });
        tone({ freq: 2350, start: 0.07, dur: 0.06, gain: 0.02 });
    }
    // Zéro point, ou relâché trop tôt : deux notes graves, brèves.
    function nope() {
        tone({ freq: 220, dur: 0.09, type: 'triangle', gain: 0.12 });
        tone({ freq: 196, start: 0.1, dur: 0.12, type: 'triangle', gain: 0.1 });
    }
    // Un cran de molette : petit clic de bois, très bref.
    let lastTick = 0;
    function tick() {
        const now = performance.now();
        if (now - lastTick < 35) return;
        lastTick = now;
        tone({ freq: 1400, dur: 0.025, gain: 0.03, slideTo: 1100 });
    }
    // Rideau : souffle qui monte puis petit « toc ».
    function curtain() {
        hiss({ dur: 0.32 });
        tone({ freq: 196, start: 0.3, dur: 0.18, gain: 0.12, slideTo: 150 });
    }
    // Cible révélée : bip clair.
    function reveal() { tone({ freq: 660, dur: 0.16, type: 'triangle', gain: 0.12 }); }

    // --- Vibrations : API Vibration ; sur iPhone, retour haptique via un interrupteur caché (iOS 18+) ---
    const hasVibrationApi = () => typeof navigator.vibrate === 'function';
    const isIOS = () => /iP(hone|od|ad)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    function iosHapticTap() {
        const label = document.createElement('label');
        label.setAttribute('aria-hidden', 'true');
        label.style.display = 'none';
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.setAttribute('switch', '');
        label.appendChild(input);
        document.head.appendChild(label);
        label.click();
        label.remove();
    }
    function vibrate(pattern) {
        if (!getPref('vibrate')) return;
        if (hasVibrationApi()) { try { navigator.vibrate(pattern); } catch (e) { /* ignore */ } return; }
        if (isIOS()) iosHapticTap();
    }
    const canVibrate = () => hasVibrationApi() || isIOS();

    return { init, getPref, togglePref, ding, nope, tick, curtain, reveal, vibrate, canVibrate };
})();
