/** pages/easter-egg.js
 * -------------------------------------------------------------
 * Page cachée « Thesis or Terror » (easter-egg.html) : un petit jeu
 * de course où un doctorant saute par-dessus des lexèmes de la peur.
 * Aucun lien ne mène ici : la page n'est accessible que par son URL.
 *
 * Tout est dessiné au canvas (aucune image externe).
 * Le score est une Log-Likelihood ; les seuils de significativité
 * sont les valeurs critiques usuelles du khi² à 1 ddl.
 *
 * Mécaniques : saut (maintenir = plus haut), accroupissement
 * (passer sous les « DEADLINE », chute rapide en l'air, descendre
 * d'une plateforme), plateformes « shell nouns », bonus et malus,
 * et un « corpus » des morts conservé dans le navigateur.
 * -------------------------------------------------------------
 */

import { initSecretLink } from "../components/secret-link.js";

// ---------- Réglages ----------
// Dimensions logiques : deux mises en page (voir configure())
//   ordinateur / téléphone en paysage : 600 × 240 (2,5:1)
//   téléphone en portrait : 360 × 300 (1,2:1), avec une bande de 60 px en haut pour le score,
//   et un monde « resserré » horizontalement (K = 0,7) ; les mots, plus petits, gardent
//   à peu près la même marge de saut que sur ordinateur
let W = 600;                  // largeur logique du canvas
let H = 240;                  // hauteur logique
let TOP = 0;                  // décalage vertical du monde (bande du score sur mobile)
let K = 1;                    // échelle horizontale du monde (vitesses, écarts, distances)
let WORD_SIZE = 15;           // taille du texte des mots-obstacles
const GROUND = 204;           // ordonnée du sol
const GRAVITY = 2400;         // px/s²
const JUMP_V = -760;          // vitesse initiale du saut
const JUMP_CUT = -330;        // vitesse plafonnée quand on relâche tôt (saut court)
const FAST_FALL_V = 900;      // vitesse de chute minimale quand on appuie sur « bas » en l'air
const START_SPEED = 300;      // px/s
const MAX_SPEED = 680;
const ACCEL = 0.011;          // gain de vitesse par px parcouru
const PX_PER_LL = 800;        // px parcouru pour 1 point de LL
const PLATFORM_Y = GROUND - 74;
const DUCK_ZONE = 0.3;        // au toucher : la partie gauche du canvas sert à s'accroupir
const EFFECT_TIME = { coffee: 3.5, funding: 4, admin: 4 };
const DAY_CYCLE_LL = 40;
const PX_PER_SPEECH = 400;    // px parcourus pour « lire » un discours du corpus
const QUOTE_CHANCE = 0.25;    // probabilité d'une citation présidentielle à la place d'une blague      // une journée complète (jour → nuit → aube) tous les 40 points de LL
const BEST_KEY = 'lc-easter-egg-best';
const MUTE_KEY = 'lc-easter-egg-muted';
const DEATHS_KEY = 'lc-easter-egg-deaths';

const C = {
    paper: '#f3ead8',
    wall: '#e7dcc4',
    shelf: '#8a6a4a',
    floor: '#c9a57a',
    floorDark: '#a9845a',
    ink: '#1a1c1c',
    primary: '#024127',
    primarySoft: '#94d3c1',
    green: '#2e8b57',
    red: '#ba1a1a',
    redDark: '#7d1010',
    tertiary: '#4e2013',
    gold: '#e0b040',
    yellow: '#f6d04d',
    white: '#ffffff',
};

// Mots-obstacles : lexèmes de la peur (le corpus de la thèse, en somme)
const WORDS = ['FEAR', 'TERROR', 'AFRAID', 'DREAD', 'PANIC', 'SCARED', 'FRIGHT', 'HORROR', 'ALARM', 'ANXIETY'];
const LONG_WORDS = ['TERRORISM', 'FEARMONGERING'];

// Citations présidentielles (vérifiées sur les transcriptions officielles)
const QUOTES = [
    { text: '…the only thing we have to fear is fear itself.', source: 'F. D. Roosevelt, First Inaugural Address, 4 March 1933' },
    { text: 'Freedom and fear are at war.', source: 'G. W. Bush, Address to a Joint Session of Congress, 20 Sept. 2001' },
    { text: 'We do not allow fear or division to break our spirit.', source: 'B. Obama, State of the Union Address, 27 Jan. 2010' },
    { text: '…there is a new far-left fascism that demands absolute allegiance.', source: 'D. J. Trump, Remarks at Mount Rushmore, 3 July 2020' },
];

// Métaphore conceptuelle affichée à la mort, selon l'obstacle
// (Lakoff & Johnson 1980 ; Kövecses 1990, 2000)
const METAPHORS = {
    word: 'FEAR IS AN OPPONENT',
    reviewer: 'FEAR IS A HIDDEN ENEMY',
    deadline: 'TIME IS A MOVING OBJECT',
};

// Plateformes : shell nouns et leur complément (sur lequel on court)
const SHELL_NOUNS = [
    'the fact that…', 'the problem is…', 'the idea that…', 'the claim that…',
    'the threat is…', 'the truth is…', 'the danger is…', 'the reason is…',
];

// Bonus et malus : poids de tirage, message au ramassage, couleur du message
const ITEMS = {
    coffee: { weight: 34, label: 'CAFFEINE!', color: C.primary },
    ethics: { weight: 24, label: 'ETHICS APPROVED!', color: C.primary },
    funding: { weight: 22, label: 'FUNDED! (for once)', color: C.primary },
    admin: { weight: 20, label: 'RE-ENROLMENT FORM!', color: C.red },
};

// Paliers de LL : [seuil, étoiles, p, message]
const MILESTONES = [
    [3.84, '*', 'p < 0.05', 'p < 0.05: it’s significant!'],
    [6.63, '**', 'p < 0.01', 'p < 0.01: the jury starts to believe'],
    [10.83, '***', 'p < 0.001', 'p < 0.001: the lab applauds'],
    [15.13, '****', 'p < 0.0001', 'p < 0.0001: publishable!'],
    [30, '****', 'p < 0.0001', 'Chapter 3 finally written'],
    [50, '****', 'p < 0.0001', 'Cleared for the defence'],
    [100, '****', 'p < 0.0001', 'Summa cum laude (abolished in France in 2016, but still)'],
];

const QUIPS = [
    'The jury asks for minor corrections (200 pages).',
    'Reviewer 2 finds your methodology “interesting”.',
    'Your corpus was too small. It still is.',
    'Not significant. Try again.',
    'Your thesis joins the “read it this summer” pile.',
    'Concordance: 1 hit. You, on the floor.',
    'You should have read footnote 347.',
    'Your supervisor saw everything. Silence.',
];

// ---------- Sprites du doctorant (1 caractère = 1 pixel, échelle ×2, tourné vers la droite) ----------
// K toque, T gland, H cheveux, S peau, s peau ombrée, G monture, g verres, M bouche,
// W col blanc, R toge, D toge ombrée, B couverture du livre, b pages, L pantalon, F chaussures
const SPRITE_HEAD = [
    '...KKKKKKKKKK.',
    '..T.KKKKKKK...',
    '..THHHHHHHH...',
    '..THHHSSSSSS..',
    '...HHSGGggGS..',
    '...HHSSSSSSSS.',
    '...HSSSSSSMS..',
    '....sSSSSSS...',
    '.....sSSs.....',
];
const SPRITE_TORSO = [
    '...DRRRWWRR...',
    '..DDRRRRWRRBb.',
    '..DDRRRRRRSBb.',
    '.DDDRRRRRRRBB.',
];
// Bas de la toge (qui flotte) + jambes, selon l'animation
const SPRITE_LEGS = {
    runA: ['.DDDRRRRRRR...', 'DDD.LL...LL...', '...FF.....FF..'],
    runB: ['..DDDRRRRRR...', '.D...LLLL.....', '.....FFFFF....'],
    jump: ['.DDDDRRRRRR...', 'DD..LLL.LL....', '....FF...FF...'],
};
const SPRITE_BODY = SPRITE_HEAD.concat(SPRITE_TORSO);
const SPRITE_DUCK = [
    '...KKKKKKKKKK.',
    '..T.KKKKKKK...',
    '..THHHHHHHH...',
    '..THHSGGggGS..',
    '...HHSSSSSSSS.',
    '...HSSSSSSMS..',
    '..DDRRRWWRRBb.',
    '.DDDRRRRRRSBb.',
    'DDDDRRRRRRRBB.',
    'DDDRRRRRRRRR..',
    '...LLLLLLLFF..',
];
// Bouche grande ouverte (lignes 6 et 7 du sprite debout)
const SPRITE_SCARED_MOUTH = ['...HSSSSSMMS..', '....sSSSSMM...'];
const SPRITE_COLORS = {
    K: C.ink, T: C.gold, H: '#5a3a22', S: '#f1c9a5', s: '#d9a882', G: C.ink, g: '#bfe3f2',
    M: '#9a5a48', W: C.white, R: '#0b5a37', D: C.primary, B: '#7b2d26', b: '#f3ead8',
    L: '#2d2d38', F: '#111111', P: '#9b8aa8',
};
// Cernes, la nuit (remplace la ligne sous les lunettes)
const TIRED_ROW = '...HHSSPPSSSS.';
const TIRED_ROW_DUCK = '...HHSSPPSSSS.';
const PX = 2;
const PLAYER_W = 14 * PX;
const STAND_H = (SPRITE_BODY.length + 3) * PX;
const DUCK_H = SPRITE_DUCK.length * PX;
let PLAYER_X = 70;            // position du doctorant (plus à gauche sur mobile)

// ---------- Canvas ----------
const canvas = document.getElementById('egg-canvas');
const ctx = canvas.getContext('2d');
const soundButton = document.getElementById('egg-sound');
const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
let scale = 1;

const PORTRAIT_PHONE = window.matchMedia('(max-width: 699px)');
function configure() {
    const phone = PORTRAIT_PHONE.matches;
    W = phone ? 360 : 600;
    H = phone ? 300 : 240;
    TOP = phone ? 60 : 0;
    K = phone ? 0.7 : 1;
    WORD_SIZE = phone ? 11 : 15;
    PLAYER_X = phone ? 44 : 70;
    canvas.style.aspectRatio = `${W} / ${H}`;
    document.documentElement.style.setProperty('--egg-ratio', String(W / H));
}
configure();
const floorH = () => H - TOP - GROUND;

function resize() {
    const dpr = window.devicePixelRatio || 1;
    const cssWidth = canvas.clientWidth || W;
    scale = (cssWidth / W) * dpr;
    canvas.width = Math.round(W * scale);
    canvas.height = Math.round(H * scale);
}

// ---------- Stockage local (peut être indisponible) ----------
function load(key, fallback) {
    try {
        const value = localStorage.getItem(key);
        return value === null ? fallback : value;
    } catch {
        return fallback;
    }
}
function save(key, value) {
    try { localStorage.setItem(key, String(value)); } catch { /* sans importance */ }
}
function loadDeaths() {
    try {
        const data = JSON.parse(load(DEATHS_KEY, '{}'));
        return data && typeof data === 'object' ? data : {};
    } catch {
        return {};
    }
}

// ---------- Son (WebAudio, créé au premier geste) ----------
let audio = null;
let muted = load(MUTE_KEY, '1') === '1';   // son coupé par défaut

function beep(freq, duration, { type = 'square', volume = 0.04, slideTo = null, delay = 0 } = {}) {
    if (muted || !audio) return;
    const start = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(audio.destination);
    osc.start(start);
    osc.stop(start + duration);
}

const sfx = {
    jump: () => beep(420, 0.12, { slideTo: 760 }),
    land: () => beep(180, 0.05, { type: 'triangle', volume: 0.03 }),
    bonus: () => { beep(660, 0.08); beep(990, 0.12, { delay: 0.08 }); },
    malus: () => { beep(300, 0.12, { type: 'sawtooth' }); beep(200, 0.2, { type: 'sawtooth', delay: 0.12 }); },
    shield: () => beep(880, 0.25, { type: 'triangle', volume: 0.06, slideTo: 440 }),
    smash: () => beep(200, 0.1, { type: 'sawtooth', slideTo: 90 }),
    milestone: () => { beep(523, 0.1); beep(659, 0.1, { delay: 0.1 }); beep(784, 0.18, { delay: 0.2 }); },
    death: () => beep(330, 0.5, { type: 'triangle', volume: 0.08, slideTo: 60 }),
};

function updateSoundButton() {
    soundButton.textContent = muted ? 'Sound: off' : 'Sound: on';
    soundButton.setAttribute('aria-pressed', String(!muted));
}
function toggleSound() {
    muted = !muted;
    save(MUTE_KEY, muted ? '1' : '0');
    updateSoundButton();
}

// ---------- Utilitaires ----------
const rand = (min, max) => min + Math.random() * (max - min);
const pick = list => list[Math.floor(Math.random() * list.length)];
const formatLL = value => value.toFixed(2);

function pickItem() {
    const kinds = Object.keys(ITEMS);
    let r = Math.random() * kinds.reduce((sum, k) => sum + ITEMS[k].weight, 0);
    for (const k of kinds) {
        r -= ITEMS[k].weight;
        if (r <= 0) return k;
    }
    return kinds[0];
}

function overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// Pseudo-aléatoire déterministe pour que les étagères soient toujours les mêmes
function seeded(seed) {
    let s = seed;
    return () => {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
    };
}

// ---------- Décor : bibliothèque (motif répété de largeur TILE) ----------
// L'étagère à y = 8 n'est visible que sur mobile (bande du haut)
const TILE = 600;
const SHELF_ROWS = [8, 60, 112, 164];
const BOOK_COLORS = ['#7b2d26', '#2f4f4f', '#5a4a7a', '#8a6d2f', '#3b5a3b', '#6b3d2e', '#405a75', '#7a5c45'];
const books = [];
(function buildShelves() {
    const r = seeded(42);
    for (const shelfY of SHELF_ROWS) {
        let x = 0;
        while (x < TILE) {
            const w = 6 + Math.floor(r() * 7);
            const h = 24 + Math.floor(r() * 16);
            books.push({ x, y: shelfY - h, w, h, shelfY, color: BOOK_COLORS[Math.floor(r() * BOOK_COLORS.length)] });
            x += w + (r() < 0.12 ? 8 + Math.floor(r() * 14) : 1);
        }
    }
})();

// ---------- État du jeu ----------
let state = 'ready';          // ready | playing | paused | over
let player, obstacles, platforms, items, particles, floaters;
let speed, distance, untilNext, effects, shield, grace, toast, milestoneIndex, deathInfo, overSince, time;
let best = parseFloat(load(BEST_KEY, '0')) || 0;
let deaths = loadDeaths();
let newRecord = false;
let duckHeld = false;         // « bas » maintenu (clavier ou zone de gauche au toucher)
let duckPointer = null;       // identifiant du doigt qui maintient l'accroupissement
let jumpBuffer = 0;           // tolérance si l'on appuie juste avant d'atterrir
let bgOffset = 0;
let speeches = [];            // index du corpus (index_corpus.json), chargé en arrière-plan
let speechStart = 0;          // chaque partie commence à un discours tiré au hasard
let nightToastCycle = -1;     // dernier cycle où l'on a annoncé la nuit
let dawnToastCycle = -1;      // … et l'aube
let floorOffset = 0;

function reset() {
    player = { x: PLAYER_X, bottom: GROUND, vy: 0, onGround: true, support: null, ducking: false, dropTimer: 0, runTime: 0 };
    obstacles = [];
    platforms = [];
    items = [];
    particles = [];
    floaters = [];
    speed = START_SPEED * K;
    distance = 0;
    untilNext = 380 * K;
    effects = { coffee: 0, funding: 0, admin: 0 };
    shield = false;
    grace = 0;
    toast = null;
    milestoneIndex = 0;
    deathInfo = null;
    newRecord = false;
    time = 0;
    nightToastCycle = -1;
    dawnToastCycle = -1;
    speechStart = speeches.length ? Math.floor(Math.random() * speeches.length) : 0;
}

const ll = () => distance / (PX_PER_LL * K);
const speechesRead = () => Math.floor(distance / (PX_PER_SPEECH * K));
const currentSpeech = () => (speeches.length ? speeches[(speechStart + speechesRead()) % speeches.length] : null);

// Index du corpus : facultatif (le jeu fonctionne sans, par ex. en local sans serveur)
fetch('index_corpus.json')
    .then(response => (response.ok ? response.json() : []))
    .then(data => {
        if (!Array.isArray(data)) return;
        speeches = data.filter(d => d && d.title && d.president && d.date);
        speechStart = Math.floor(Math.random() * Math.max(1, speeches.length));
    })
    .catch(() => { /* sans importance */ });
const playerH = () => (player.ducking ? DUCK_H : STAND_H);
const invincible = () => effects.coffee > 0 || grace > 0;

// Jour → crépuscule → nuit → aube, selon la LL atteinte
function dayPhase() {
    return (ll() % DAY_CYCLE_LL) / DAY_CYCLE_LL;
}
function darkness() {
    if (state === 'ready') return 0;
    const t = dayPhase();
    const smooth = x => x * x * (3 - 2 * x);
    if (t < 0.3) return 0;
    if (t < 0.45) return smooth((t - 0.3) / 0.15);
    if (t < 0.85) return 1;
    return smooth(1 - (t - 0.85) / 0.15);
}

function worldScale() {
    let s = 1;
    if (effects.funding > 0) s *= 0.6;   // ralenti
    if (effects.admin > 0) s *= 1.35;    // tout s'accélère
    return s;
}

function currentSignificance(value = ll()) {
    let result = { stars: '', p: 'n.s.' };
    for (const [threshold, stars, p] of MILESTONES) {
        if (value >= threshold) result = { stars, p };
    }
    return result;
}

// ---------- Création des obstacles ----------
function wordWidth(word) {
    ctx.font = `800 ${WORD_SIZE}px Manrope, sans-serif`;
    return Math.ceil(ctx.measureText(word).width) + (K < 1 ? 10 : 14);
}

function makeWord(x, lines) {
    const w = Math.max(...lines.map(wordWidth));
    const h = lines.length * 24 + 4;
    return { kind: 'word', x, y: GROUND - h, w, h, lines, knocked: false };
}

function addItem(x, y) {
    items.push({ kind: pickItem(), x, y, w: 18, h: 18, bob: Math.random() * Math.PI * 2 });
}

function spawn() {
    const level = ll();
    const x0 = W + 10;
    const minGap = Math.max(250 * K, speed * 0.85);
    const r = Math.random();
    let width;               // largeur occupée par ce motif
    let extra = 0;           // marge supplémentaire après ce motif

    if (level > 1.5 && r < 0.15) {
        // Plateforme « shell noun », souvent avec un mot dessous et un bonus dessus
        const w = Math.round(rand(160, 230) * K);
        const p = { x: x0, y: PLATFORM_Y, w, h: 14, label: pick(SHELL_NOUNS) };
        platforms.push(p);
        if (Math.random() < 0.65) {
            const word = makeWord(0, [pick(WORDS)]);
            word.x = x0 + w / 2 - word.w / 2;
            obstacles.push(word);
        }
        if (Math.random() < 0.6) addItem(x0 + w / 2 - 9, PLATFORM_Y - 34);
        width = w;
        extra = 40 * K;
    } else if (level > 2 && r < 0.28) {
        // DEADLINE suspendue : on ne peut que passer dessous, accroupi
        obstacles.push({ kind: 'deadline', x: x0, y: GROUND - 52, w: 112, h: 32, label: 'DEADLINE' });
        width = 112;
        extra = 60 * K;
    } else if (level > 6.63 && r < 0.42) {
        const phase = Math.random() * Math.PI * 2;
        if (level > 10.83 && Math.random() < 0.4) {
            // Vol en rase-mottes : Reviewer 2 passe à hauteur de poitrine, et Reviewer 3
            // (qui est d'accord avec Reviewer 2) bloque le saut juste au-dessus : il faut s'accroupir
            obstacles.push({ kind: 'reviewer', x: x0, y: GROUND - 46, w: 92, h: 26, phase, label: 'Reviewer 2' });
            obstacles.push({ kind: 'reviewer', x: x0, y: GROUND - 100, w: 92, h: 26, phase: phase + 1.5, label: 'Reviewer 3' });
            extra = 160 * K;
        } else {
            // Vol haut : on passe dessous en courant… à condition de ne pas sauter
            obstacles.push({ kind: 'reviewer', x: x0, y: GROUND - STAND_H - 34, w: 92, h: 26, phase, label: 'Reviewer 2' });
            extra = 140 * K;
        }
        width = 92;
    } else {
        const stacked = level > 3.84 && Math.random() < 0.3;
        const useLong = level > 10.83 && Math.random() < 0.15;
        let lines = useLong ? [pick(LONG_WORDS)] : stacked ? [pick(WORDS), pick(WORDS)] : [pick(WORDS)];
        // Garde-fou : le mot doit pouvoir être franchi d'un saut complet à la vitesse actuelle
        const clearable = speed * (lines.length > 1 ? 0.42 : 0.5) - (PLAYER_W - 10);
        if (Math.max(...lines.map(wordWidth)) > clearable) {
            const fitting = WORDS.filter(w => wordWidth(w) <= clearable);
            lines = [fitting.length ? pick(fitting) : 'FEAR'];
        }
        const word = makeWord(x0, lines);
        obstacles.push(word);
        width = word.w;
    }

    const gap = rand(minGap, minGap + 320 * K) + width + extra;

    // Un bonus de temps en temps, au milieu de l'intervalle (en hauteur ou au sol)
    if (Math.random() < 0.22) {
        const high = Math.random() < 0.6;
        addItem(x0 + width + (gap - width) / 2, high ? GROUND - 100 : GROUND - 24);
    }

    untilNext = gap;
}

// ---------- Entrées ----------
function wakeAudio() {
    if (!audio) {
        try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch { audio = null; }
    }
    if (audio && audio.state === 'suspended') audio.resume();
}

// Renvoie true si l'appui a servi à démarrer / reprendre / relancer
function startOrResume() {
    wakeAudio();
    if (state === 'ready') { reset(); state = 'playing'; return true; }
    if (state === 'paused') { state = 'playing'; return true; }
    if (state === 'over') {
        if (performance.now() - overSince > 600) { reset(); state = 'playing'; }
        return true;
    }
    return false;
}

function pressJump() {
    if (startOrResume()) return;
    jumpBuffer = 0.12;
}

function releaseJump() {
    if (state === 'playing' && !player.onGround && player.vy < JUMP_CUT) player.vy = JUMP_CUT;
}

function togglePause() {
    if (state === 'playing') state = 'paused';
    else if (state === 'paused') state = 'playing';
}

const JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW'];
const DUCK_KEYS = ['ArrowDown', 'KeyS'];

window.addEventListener('keydown', event => {
    if (JUMP_KEYS.includes(event.code)) {
        event.preventDefault();
        if (!event.repeat) pressJump();
    } else if (DUCK_KEYS.includes(event.code)) {
        event.preventDefault();
        duckHeld = true;
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
        togglePause();
    } else if (event.code === 'KeyM') {
        toggleSound();
    }
});
window.addEventListener('keyup', event => {
    if (JUMP_KEYS.includes(event.code)) releaseJump();
    if (DUCK_KEYS.includes(event.code)) duckHeld = false;
});

canvas.addEventListener('pointerdown', event => {
    event.preventDefault();
    if (startOrResume()) return;
    const box = canvas.getBoundingClientRect();
    const inDuckZone = event.pointerType !== 'mouse' && (event.clientX - box.left) / box.width < DUCK_ZONE;
    if (inDuckZone) {
        duckHeld = true;
        duckPointer = event.pointerId;
    } else {
        jumpBuffer = 0.12;
    }
});
function pointerEnd(event) {
    if (event.pointerId === duckPointer) {
        duckHeld = false;
        duckPointer = null;
    } else {
        releaseJump();
    }
}
window.addEventListener('pointerup', pointerEnd);
window.addEventListener('pointercancel', pointerEnd);
canvas.addEventListener('contextmenu', event => event.preventDefault());
soundButton.addEventListener('click', toggleSound);
document.addEventListener('visibilitychange', () => {
    if (document.hidden && state === 'playing') state = 'paused';
});
window.addEventListener('resize', resize);
// Passage portrait ⇄ paysage sur téléphone : nouvelle mise en page, la partie repart de zéro
PORTRAIT_PHONE.addEventListener('change', () => {
    configure();
    reset();
    state = 'ready';
    resize();
});

// ---------- Mise à jour ----------
function stimulusOf(ob) {
    return ob.kind === 'word' ? ob.lines.join(' ') : ob.label;
}

function die(obstacle) {
    state = 'over';
    overSince = performance.now();
    player.ducking = false;
    const stimulus = stimulusOf(obstacle);
    deaths[stimulus] = (deaths[stimulus] || 0) + 1;
    save(DEATHS_KEY, JSON.stringify(deaths));
    deathInfo = {
        stimulus,
        metaphor: METAPHORS[obstacle.kind],
        quip: pick(QUIPS),
        quote: Math.random() < QUOTE_CHANCE ? pick(QUOTES) : null,
        speech: currentSpeech(),
        read: speechesRead(),
        score: ll(),
    };
    if (deathInfo.score > best) {
        best = deathInfo.score;
        newRecord = true;
        save(BEST_KEY, best.toFixed(2));
    }
    sfx.death();
}

function knock(ob, label) {
    Object.assign(ob, { knocked: true, vx: speed * 0.6, vy: -600, rot: 0, spin: rand(-8, 8) });
    floaters.push({ x: ob.x, y: ob.y - 6, text: label, life: 1, color: C.primary });
    distance += PX_PER_LL * K; // +1 LL
}

function applyItem(item) {
    if (item.kind === 'ethics') {
        shield = true;
    } else {
        effects[item.kind] = EFFECT_TIME[item.kind];
    }
    const { label, color } = ITEMS[item.kind];
    floaters.push({ x: item.x - 20, y: item.y - 8, text: label, life: 1.2, color });
    if (item.kind === 'admin') sfx.malus(); else sfx.bonus();
}

function feetOver(p) {
    return player.x + 6 < p.x + p.w && player.x + PLAYER_W - 6 > p.x;
}

function land(y, support) {
    player.bottom = y;
    player.vy = 0;
    if (!player.onGround && support) sfx.land();
    player.onGround = true;
    player.support = support;
}

function updatePlayer(dt) {
    jumpBuffer -= dt;
    player.dropTimer -= dt;

    if (jumpBuffer > 0 && player.onGround) {
        player.vy = JUMP_V;
        player.onGround = false;
        player.support = null;
        jumpBuffer = 0;
        sfx.jump();
    }

    // « Bas » sur une plateforme : on en descend
    if (duckHeld && player.support) {
        player.support = null;
        player.onGround = false;
        player.dropTimer = 0.2;
    }
    player.ducking = duckHeld && player.onGround;

    if (!player.onGround) {
        player.vy += GRAVITY * dt;
        if (duckHeld) player.vy = Math.max(player.vy, FAST_FALL_V);
        const previous = player.bottom;
        player.bottom += player.vy * dt;
        if (player.vy >= 0 && player.dropTimer <= 0) {
            for (const p of platforms) {
                if (feetOver(p) && previous <= p.y + 0.5 && player.bottom >= p.y) {
                    land(p.y, p);
                    break;
                }
            }
        }
        if (player.bottom >= GROUND) land(GROUND, null);
    } else if (player.support && !feetOver(player.support)) {
        // On a couru jusqu'au bout de la plateforme
        player.onGround = false;
        player.support = null;
    }
    player.runTime += dt * speed / (START_SPEED * K);
}

function update(realDt) {
    time += realDt;
    updateEffects(realDt);
    if (state !== 'playing') {
        if (state === 'ready') bgOffset += 20 * realDt;
        return;
    }

    // Les effets durent en temps réel ; le monde, lui, peut être ralenti ou accéléré
    for (const k of Object.keys(effects)) effects[k] = Math.max(0, effects[k] - realDt);
    grace = Math.max(0, grace - realDt);
    const dt = realDt * worldScale();

    speed = K * Math.min(MAX_SPEED, START_SPEED + (distance / K) * ACCEL);
    const dx = speed * dt;
    distance += dx;
    bgOffset += dx * 0.25;
    floorOffset += dx;

    for (const p of platforms) p.x -= dx;
    platforms = platforms.filter(p => p.x + p.w > -20);

    updatePlayer(dt);

    untilNext -= dx;
    if (untilNext <= 0) spawn();

    const h = playerH();
    const hitbox = { x: player.x + 5, y: player.bottom - h + 4, w: PLAYER_W - 10, h: h - 4 };

    // Obstacles
    for (const ob of obstacles) {
        if (ob.knocked) {
            ob.x += ob.vx * dt;
            ob.y += ob.vy * dt;
            ob.vy += GRAVITY * dt;
            ob.rot += ob.spin * dt;
            continue;
        }
        ob.x -= dx;
        if (ob.kind === 'reviewer') {
            ob.phase += dt * 10;
            ob.x -= 40 * K * dt; // Reviewer 2 est toujours un peu pressé
        }
        const box = { x: ob.x + 2, y: ob.y + 2, w: ob.w - 4, h: ob.h - 4 };
        if (!overlaps(hitbox, box)) continue;
        if (invincible()) {
            knock(ob, 'ARGUMENT IS WAR!');
            sfx.smash();
        } else if (shield) {
            shield = false;
            grace = 0.8;
            knock(ob, 'Ethics says no!');
            sfx.shield();
        } else {
            die(ob);
            return;
        }
    }
    obstacles = obstacles.filter(ob => ob.x + ob.w > -40 && ob.y < H + 80);

    // Bonus / malus
    for (const item of items) {
        item.x -= dx;
        item.bob += dt * 4;
        const box = { x: item.x, y: item.y + Math.sin(item.bob) * 3, w: item.w, h: item.h };
        if (!item.taken && overlaps(hitbox, box)) {
            item.taken = true;
            applyItem(item);
        }
    }
    items = items.filter(item => !item.taken && item.x > -30);

    // Poussière de course (davantage quand on glisse)
    if (player.onGround && Math.random() < (player.ducking ? 0.7 : 0.3)) {
        particles.push({ x: player.x + 4, y: player.bottom - 2, vx: -speed * 0.3, vy: rand(-40, -10), life: 0.4 });
    }

    // Paliers de significativité
    if (milestoneIndex < MILESTONES.length && ll() >= MILESTONES[milestoneIndex][0]) {
        toast = { text: MILESTONES[milestoneIndex][3], life: 2.6 };
        milestoneIndex += 1;
        sfx.milestone();
    }

    // Annonces de la nuit et de l'aube (si aucun autre message n'est affiché)
    const cycle = Math.floor(ll() / DAY_CYCLE_LL);
    const phase = dayPhase();
    if (!toast && phase >= 0.45 && phase < 0.85 && nightToastCycle !== cycle) {
        toast = { text: 'Night shift: the library is all yours', life: 2.6 };
        nightToastCycle = cycle;
    } else if (!toast && phase >= 0.85 && dawnToastCycle !== cycle) {
        toast = { text: 'Dawn. You’ve been here all night.', life: 2.6 };
        dawnToastCycle = cycle;
    }
}

function updateEffects(dt) {
    for (const p of particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
    }
    particles = particles.filter(p => p.life > 0);
    for (const f of floaters) {
        f.y -= 30 * dt;
        f.life -= dt;
    }
    floaters = floaters.filter(f => f.life > 0);
    if (toast) {
        toast.life -= dt;
        if (toast.life <= 0) toast = null;
    }
}

// ---------- Dessin ----------
function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function text(str, x, y, { size = 14, weight = 600, color = C.ink, align = 'left', family = 'Manrope, sans-serif', style = '' } = {}) {
    ctx.font = `${style} ${weight} ${size}px ${family}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
}

function rotated(ob, drawFn) {
    ctx.save();
    if (ob.knocked) {
        ctx.translate(ob.x + ob.w / 2, ob.y + ob.h / 2);
        ctx.rotate(ob.rot);
        ctx.translate(-(ob.x + ob.w / 2), -(ob.y + ob.h / 2));
    }
    drawFn();
    ctx.restore();
}

function drawBackground() {
    rect(0, -TOP, W, GROUND + TOP, C.wall);
    const off = bgOffset % TILE;
    ctx.globalAlpha = 0.45;
    for (const tile of [0, TILE]) {
        for (const b of books) {
            if (b.shelfY < 20 && TOP === 0) continue; // étagère du haut : mobile seulement
            const x = b.x - off + tile;
            if (x > W || x + b.w < 0) continue;
            rect(x, b.y, b.w, b.h, b.color);
            rect(x + 1, b.y + 4, b.w - 2, 2, 'rgba(255,255,255,0.35)');
        }
    }
    for (const shelfY of SHELF_ROWS) if (shelfY > 20 || TOP > 0) rect(0, shelfY, W, 4, C.shelf);
    ctx.globalAlpha = 1;

    // Lampes suspendues (défilent avec les étagères), allumées la nuit
    const night = darkness();
    if (night > 0) rect(0, -TOP, W, GROUND + TOP, `rgba(12,18,48,${0.55 * night})`);
    const lampOff = (bgOffset % 200);
    for (let lx = 100 - lampOff; lx < W + 200; lx += 200) {
        if (night > 0) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const glow = ctx.createRadialGradient(lx, 34, 4, lx, 70, 90);
            glow.addColorStop(0, `rgba(255,210,120,${0.45 * night})`);
            glow.addColorStop(1, 'rgba(255,210,120,0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.moveTo(lx - 10, 32);
            ctx.lineTo(lx + 10, 32);
            ctx.lineTo(lx + 80, GROUND);
            ctx.lineTo(lx - 80, GROUND);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }
        rect(lx - 1, -TOP, 2, 24 + TOP, C.ink);
        ctx.fillStyle = C.primary;
        ctx.beginPath();
        ctx.moveTo(lx - 5, 24);
        ctx.lineTo(lx + 5, 24);
        ctx.lineTo(lx + 11, 33);
        ctx.lineTo(lx - 11, 33);
        ctx.closePath();
        ctx.fill();
        rect(lx - 4, 33, 8, 2, night > 0.3 ? '#ffe08a' : '#cbbfa3');
    }

    // Teinte légère selon l'effet de temps en cours
    if (state === 'playing' && effects.funding > 0) rect(0, -TOP, W, GROUND + TOP, 'rgba(64,90,160,0.10)');
    if (state === 'playing' && effects.admin > 0) rect(0, -TOP, W, GROUND + TOP, 'rgba(186,26,26,0.08)');

    // Parquet
    rect(0, GROUND, W, floorH(), C.floor);
    rect(0, GROUND, W, 3, C.floorDark);
    const plank = 48;
    const fo = floorOffset % plank;
    for (let x = -fo; x < W; x += plank) rect(x, GROUND + 3, 2, 15, C.floorDark);
    for (let x = -((floorOffset + 24) % plank); x < W; x += plank) rect(x, GROUND + 19, 2, floorH(), C.floorDark);
    rect(0, GROUND + 18, W, 1, C.floorDark);
    if (night > 0) rect(0, GROUND, W, floorH(), `rgba(12,18,48,${0.35 * night})`);

    // Au toucher : rappel discret de la zone d'accroupissement
    if (coarsePointer && state === 'playing') {
        rect(0, GROUND + 3, W * DUCK_ZONE, floorH() - 3, 'rgba(2,65,39,0.08)');
        text('hold here ▼ to duck', W * DUCK_ZONE / 2, GROUND + 28, { size: 10, weight: 800, color: 'rgba(2,65,39,0.45)', align: 'center' });
    }
}

// Chaque variante du sprite est rendue une fois dans un petit canvas (1 px par case),
// puis agrandie sans lissage : pas de liseré entre les pixels quelle que soit l'échelle.
const spriteCache = new Map();
function spriteImage(rows) {
    const key = rows.join('|');
    let img = spriteCache.get(key);
    if (!img) {
        img = document.createElement('canvas');
        img.width = rows[0].length;
        img.height = rows.length;
        const g = img.getContext('2d');
        rows.forEach((row, ry) => {
            for (let rx = 0; rx < row.length; rx++) {
                const color = SPRITE_COLORS[row[rx]];
                if (color) { g.fillStyle = color; g.fillRect(rx, ry, 1, 1); }
            }
        });
        spriteCache.set(key, img);
    }
    return img;
}

function drawPlayer() {
    const scared = state === 'over';
    const h = playerH();
    const top = player.bottom - h;
    let rows;
    const tired = darkness() > 0.6;
    if (player.ducking && !scared) {
        rows = SPRITE_DUCK.slice();
        if (tired) rows[4] = TIRED_ROW_DUCK;
    } else {
        let legs;
        if (state === 'ready') legs = SPRITE_LEGS.runA;
        else if (scared || !player.onGround) legs = SPRITE_LEGS.jump;
        else legs = Math.floor(player.runTime * 10) % 2 ? SPRITE_LEGS.runA : SPRITE_LEGS.runB;
        rows = SPRITE_BODY.concat(legs);
        if (tired) rows[5] = TIRED_ROW;
        if (scared) { rows[6] = SPRITE_SCARED_MOUTH[0]; rows[7] = SPRITE_SCARED_MOUTH[1]; }
    }
    const cx = player.x + PLAYER_W / 2;
    const cy = top + h / 2;

    // Halo de caféine (clignote plus vite quand elle va s'arrêter)
    if (effects.coffee > 0 && state === 'playing') {
        const freq = effects.coffee < 1 ? 16 : 8;
        if (Math.floor(time * freq) % 2) ctx.globalAlpha = 0.55;
        ctx.fillStyle = 'rgba(224,176,64,0.35)';
        ctx.beginPath();
        ctx.arc(cx, cy, 24, 0, Math.PI * 2);
        ctx.fill();
    }
    if (grace > 0 && Math.floor(time * 20) % 2) ctx.globalAlpha = 0.4;

    ctx.save();
    if (scared) {
        ctx.translate(cx, player.bottom);
        ctx.rotate(-0.25);
        ctx.translate(-cx, -player.bottom);
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(spriteImage(rows), player.x, top, rows[0].length * PX, rows.length * PX);
    ctx.restore();
    ctx.globalAlpha = 1;

    // Bouclier « ethics approval »
    if (shield && state === 'playing') {
        ctx.strokeStyle = C.green;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 3]);
        ctx.beginPath();
        ctx.arc(cx, cy, 25 + Math.sin(time * 6), 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
    }

    if (scared) {
        // Bulle de cri
        const bx = player.x + PLAYER_W + 2, by = top - 22;
        ctx.fillStyle = C.white;
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(bx, by, 62, 22, 6);
        ctx.fill();
        ctx.stroke();
        text('AAAH!', bx + 31, by + 11, { size: 12, weight: 800, align: 'center' });
    }
}

function drawWord(ob) {
    rotated(ob, () => {
        rect(ob.x + 3, ob.y + 3, ob.w, ob.h, 'rgba(0,0,0,0.18)');
        rect(ob.x, ob.y, ob.w, ob.h, C.red);
        rect(ob.x, ob.y, ob.w, 3, '#d94a4a');
        rect(ob.x, ob.y + ob.h - 3, ob.w, 3, C.redDark);
        ob.lines.forEach((line, i) => {
            text(line, ob.x + ob.w / 2, ob.y + 14 + i * 24, { size: WORD_SIZE, weight: 800, color: C.white, align: 'center' });
        });
    });
}

function drawReviewer(ob) {
    rotated(ob, () => {
        const flap = Math.sin(ob.phase) * 7;
        ctx.fillStyle = C.white;
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 1.5;
        for (const [wx, dir] of [[ob.x + 22, -1], [ob.x + ob.w - 22, 1]]) {
            ctx.beginPath();
            ctx.moveTo(wx, ob.y + 6);
            ctx.lineTo(wx + dir * 14, ob.y - 8 + flap);
            ctx.lineTo(wx + dir * 4, ob.y + 10);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        }
        // Corps : une copie corrigée au stylo rouge
        ctx.fillStyle = C.white;
        ctx.beginPath();
        ctx.roundRect(ob.x, ob.y, ob.w, ob.h, 4);
        ctx.fill();
        ctx.stroke();
        rect(ob.x + 6, ob.y + ob.h - 7, ob.w - 12, 2, C.red);
        text(ob.label, ob.x + ob.w / 2, ob.y + ob.h / 2 - 1, { size: 13, weight: 800, color: C.red, align: 'center' });
    });
}

function drawDeadline(ob) {
    rotated(ob, () => {
        // Cordes jusqu'au plafond
        if (!ob.knocked) {
            ctx.strokeStyle = C.ink;
            ctx.lineWidth = 1.5;
            for (const sx of [ob.x + 12, ob.x + ob.w - 12]) {
                ctx.beginPath();
                ctx.moveTo(sx, -TOP);
                ctx.lineTo(sx, ob.y);
                ctx.stroke();
            }
        }
        rect(ob.x + 3, ob.y + 3, ob.w, ob.h, 'rgba(0,0,0,0.18)');
        rect(ob.x, ob.y, ob.w, ob.h, C.yellow);
        // Bandes de danger en haut et en bas
        for (let sx = 0; sx < ob.w; sx += 8) {
            if ((sx / 8) % 2 === 0) {
                rect(ob.x + sx, ob.y, Math.min(4, ob.w - sx), 4, C.ink);
                rect(ob.x + sx + 4, ob.y + ob.h - 4, Math.min(4, Math.max(0, ob.w - sx - 4)), 4, C.ink);
            }
        }
        text(ob.label, ob.x + ob.w / 2, ob.y + ob.h / 2 + 1, { size: 15, weight: 800, align: 'center' });
    });
}

function drawPlatform(p) {
    rect(p.x + 3, p.y + 3, p.w, p.h, 'rgba(0,0,0,0.18)');
    rect(p.x, p.y, p.w, p.h, C.primary);
    rect(p.x, p.y, p.w, 2, '#29695b');
    text(p.label, p.x + p.w / 2, p.y + p.h / 2 + 1, {
        size: K < 1 ? 12 : 13, weight: 600, color: C.white, align: 'center', family: 'Newsreader, serif', style: 'italic',
    });
}

function drawItem(item) {
    const x = item.x;
    const y = item.y + Math.sin(item.bob) * 3;
    switch (item.kind) {
        case 'coffee': {
            ctx.strokeStyle = 'rgba(90,60,40,0.5)';
            ctx.lineWidth = 1.5;
            for (const sx of [4, 10]) {
                ctx.beginPath();
                ctx.moveTo(x + sx, y - 2);
                ctx.quadraticCurveTo(x + sx + 3 * Math.sin(time * 6 + sx), y - 6, x + sx, y - 10);
                ctx.stroke();
            }
            rect(x, y + 2, 14, 16, C.white);
            rect(x, y + 2, 14, 4, '#6b3d2e');
            rect(x + 14, y + 6, 4, 2, C.white);
            rect(x + 16, y + 6, 2, 8, C.white);
            rect(x + 14, y + 12, 4, 2, C.white);
            ctx.strokeStyle = C.ink;
            ctx.lineWidth = 1;
            ctx.strokeRect(x + 0.5, y + 2.5, 13, 15);
            break;
        }
        case 'ethics': {
            // Formulaire validé : coche verte
            rect(x + 1, y, 16, 19, C.white);
            ctx.strokeStyle = C.ink;
            ctx.lineWidth = 1;
            ctx.strokeRect(x + 1.5, y + 0.5, 15, 18);
            ctx.strokeStyle = C.green;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(x + 4, y + 10);
            ctx.lineTo(x + 8, y + 14);
            ctx.lineTo(x + 15, y + 4);
            ctx.stroke();
            break;
        }
        case 'funding': {
            // Pièce d'or
            ctx.fillStyle = C.gold;
            ctx.strokeStyle = '#8a6d2f';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(x + 9, y + 9, 9, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            text('€', x + 9, y + 10, { size: 13, weight: 800, color: '#6b4f12', align: 'center' });
            break;
        }
        case 'admin': {
            // Formulaire administratif : lignes et tampon rouge
            rect(x + 1, y, 16, 19, '#fde8e6');
            ctx.strokeStyle = C.redDark;
            ctx.lineWidth = 1;
            ctx.strokeRect(x + 1.5, y + 0.5, 15, 18);
            for (const ly of [4, 8, 12]) rect(x + 4, y + ly, 10, 1, C.ink);
            ctx.fillStyle = C.red;
            ctx.beginPath();
            ctx.arc(x + 13, y + 15, 5, 0, Math.PI * 2);
            ctx.fill();
            text('!', x + 13, y + 15, { size: 9, weight: 800, color: C.white, align: 'center' });
            break;
        }
    }
}

const EFFECT_LABELS = { coffee: 'Caffeine', funding: 'Slow-mo', admin: 'Admin rush' };
const EFFECT_COLORS = { coffee: C.gold, funding: '#405a75', admin: C.red };

function drawHud() {
    if (state === 'ready') return;
    const sig = currentSignificance();

    // Effets en cours, empilés en haut à droite
    const active = Object.keys(effects).filter(k => effects[k] > 0 && state === 'playing');
    const rows = (best > 0 ? 1 : 0) + active.length + (shield && state === 'playing' ? 1 : 0);
    ctx.fillStyle = 'rgba(243,234,216,0.85)';
    ctx.beginPath();
    ctx.roundRect(4, 4, 150, speeches.length ? 54 : 40, 6);
    if (rows > 0) ctx.roundRect(W - 154, 4, 150, 10 + rows * 15, 6);
    ctx.fill();

    text(`LL = ${formatLL(ll())} ${sig.stars}`, 12, 16, { size: 15, weight: 800 });
    text(sig.p, 12, 34, { size: 12, weight: 600, color: '#5a5a5a' });
    if (speeches.length) text(`Speeches read: ${speechesRead()}`, 12, 49, { size: 11, weight: 600, color: '#5a5a5a' });

    let ry = 14;
    if (best > 0) {
        text(`Best: ${formatLL(best)}`, W - 12, ry, { size: 13, weight: 600, align: 'right', color: '#5a5a5a' });
        ry += 15;
    }
    if (shield && state === 'playing') {
        text('Ethics approved ✓', W - 12, ry, { size: 11, weight: 800, align: 'right', color: C.green });
        ry += 15;
    }
    for (const k of active) {
        text(EFFECT_LABELS[k], W - 76, ry, { size: 10, weight: 800, align: 'right', color: EFFECT_COLORS[k] });
        rect(W - 70, ry - 3, 58, 6, 'rgba(0,0,0,0.15)');
        rect(W - 70, ry - 3, 58 * effects[k] / EFFECT_TIME[k], 6, EFFECT_COLORS[k]);
        ry += 15;
    }

}

// Textes flottants et annonces : dessinés dans le repère du monde
function drawWorldTexts() {
    for (const f of floaters) {
        ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
        // Contour clair pour rester lisible la nuit
        ctx.font = '800 12px Manrope, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.strokeText(f.text, f.x, f.y);
        text(f.text, f.x, f.y, { size: 12, weight: 800, color: f.color || C.primary });
    }
    ctx.globalAlpha = 1;

    if (toast) {
        ctx.globalAlpha = Math.min(1, toast.life * 2);
        // Police réduite si le message dépasse la largeur (mobile)
        let size = 14;
        ctx.font = `800 ${size}px Manrope, sans-serif`;
        while (size > 9 && ctx.measureText(toast.text).width > W - 40) {
            size -= 1;
            ctx.font = `800 ${size}px Manrope, sans-serif`;
        }
        const tw = ctx.measureText(toast.text).width + 28;
        ctx.fillStyle = C.primary;
        ctx.beginPath();
        ctx.roundRect(W / 2 - tw / 2, 50, tw, 28, 14);
        ctx.fill();
        text(toast.text, W / 2, 64, { size, weight: 800, color: C.white, align: 'center' });
        ctx.globalAlpha = 1;
    }
}

function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(249,249,249,0.94)';
    ctx.strokeStyle = C.primary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();
}

// « Corpus » des morts : les stimuli les plus fréquents, tronqué pour tenir dans la largeur
function deathCorpusLine(maxWidth) {
    const entries = Object.entries(deaths).sort((a, b) => b[1] - a[1]);
    const total = entries.reduce((sum, [, n]) => sum + n, 0);
    ctx.font = '600 11px Manrope, sans-serif';
    for (let count = Math.min(4, entries.length); count >= 1; count--) {
        const list = entries.slice(0, count).map(([word, n]) => `${word} ${n}`).join(' · ');
        const line = `Your corpus of deaths (n = ${total}): ${list}`;
        if (ctx.measureText(line).width <= maxWidth) return line;
    }
    return `Your corpus of deaths: n = ${total}`;
}

function drawOverlay() {
    if (state === 'ready') {
        const oy = (H - 172) / 2 - 14;
        const pw = Math.min(360, W - 12);
        panel((W - pw) / 2, 14 + oy, pw, 172);
        text('Thesis or Terror', W / 2, 38 + oy, { size: 26, weight: 700, family: 'Newsreader, serif', color: C.primary, align: 'center' });
        text('A THESIS IS A JOURNEY', W / 2, 60 + oy, { size: 11, weight: 800, color: '#5a5a5a', align: 'center' });
        text('Jump over fear lexemes.', W / 2, 84 + oy, { size: 13, weight: 800, align: 'center' });
        text(coarsePointer ? 'Hold the left edge to duck under deadlines.' : 'Hold ↓ to duck under deadlines.', W / 2, 104 + oy, { size: 12, align: 'center' });
        text('Run on shell nouns. Dodge Reviewer 2.', W / 2, 120 + oy, { size: 12, align: 'center' });
        text('Coffee, ethics approval & funding help. Forms don’t.', W / 2, 136 + oy, { size: 12, align: 'center' });
        if (Math.floor(time * 2) % 2 === 0) {
            text(coarsePointer ? 'Tap to start' : 'Space, ↑ or click to start', W / 2, 164 + oy, { size: 13, weight: 800, color: C.red, align: 'center' });
        }
    } else if (state === 'paused') {
        panel((W - 160) / 2, (H - 50) / 2, 160, 50);
        text('Paused', W / 2, H / 2, { size: 20, weight: 700, family: 'Newsreader, serif', color: C.primary, align: 'center' });
    } else if (state === 'over' && deathInfo) {
        const PW = Math.min(426, W - 12);
        const margin = W < 500 ? 14 : 24;
        const L = (W - PW) / 2 + margin, R = (W + PW) / 2 - margin, MID = W / 2;
        const oy = (H - 228) / 2 - 6;   // décalage vertical pour centrer le panneau
        panel((W - PW) / 2, 6 + oy, PW, 228);
        ctx.save();
        ctx.translate(0, oy);
        text('Struck with terror!', MID, 28, { size: 24, weight: 700, family: 'Newsreader, serif', color: C.red, align: 'center' });
        // Annotation façon FrameNet
        text('Frame: Fear', L, 52, { size: 12, weight: 800, color: C.primary });
        text('Experiencer: you', L, 68, { size: 12 });
        text(`Stimulus: “${deathInfo.stimulus}”`, L, 84, { size: 12 });
        text('Metaphor: ', L, 100, { size: 12, weight: 800, color: C.primary });
        ctx.font = '800 12px Manrope, sans-serif';
        text(deathInfo.metaphor, L + ctx.measureText('Metaphor: ').width, 100, { size: 12, weight: 800, color: C.tertiary });
        const sig = currentSignificance(deathInfo.score);
        text(`LL = ${formatLL(deathInfo.score)}`, R, 52, { size: 15, weight: 800, align: 'right' });
        text(sig.p, R, 68, { size: 12, color: '#5a5a5a', align: 'right' });
        if (newRecord) text('New record!', R, 84, { size: 12, weight: 800, color: C.gold, align: 'right' });

        // Le discours du corpus que l'on « lisait » au moment de la chute
        if (deathInfo.speech) {
            const sp = deathInfo.speech;
            const font = '600 11px Manrope, sans-serif';
            const tail = `” (${sp.president}, ${sp.date})`;
            ctx.font = font;
            const room = R - L - ctx.measureText('Collapsed while reading “' + tail).width;
            const title = fitText(sp.title, room, font);
            text(`Collapsed while reading “${title}${tail}`, L, 118, { size: 11, color: '#5a5a5a' });
        }
        rect(L, 130, R - L, 1, C.primarySoft);

        if (deathInfo.quote) {
            const font = 'italic 600 14px Newsreader, serif';
            const lines = wrapText(`“${deathInfo.quote.text}”`, R - L, font);
            lines.forEach((ln, i) => text(ln, MID, 146 + i * 16, {
                size: 14, weight: 600, style: 'italic', family: 'Newsreader, serif', color: C.tertiary, align: 'center',
            }));
            text(`— ${deathInfo.quote.source}`, MID, 148 + lines.length * 16, { size: 10, color: '#5a5a5a', align: 'center' });
        } else {
            text(deathInfo.quip, MID, 156, { size: 12, align: 'center', color: C.tertiary });
        }

        text(deathCorpusLine(R - L), MID, 198, { size: 11, align: 'center', color: '#5a5a5a' });
        if (performance.now() - overSince > 600 && Math.floor(time * 2) % 2 === 0) {
            text(coarsePointer ? 'Tap to resubmit' : 'Space or tap to resubmit', MID, 218, { size: 13, weight: 800, color: C.red, align: 'center' });
        }
        ctx.restore();
    }
}

// Tronque une ligne avec « … » pour qu'elle tienne dans maxWidth
function fitText(str, maxWidth, font) {
    ctx.font = font;
    if (ctx.measureText(str).width <= maxWidth) return str;
    let cut = str;
    while (cut.length > 1 && ctx.measureText(cut + '…').width > maxWidth) cut = cut.slice(0, -1);
    return cut.trimEnd() + '…';
}

// Coupe un texte en lignes de largeur maxWidth (2 lignes au plus)
function wrapText(str, maxWidth, font) {
    ctx.font = font;
    const lines = [];
    let current = '';
    for (const word of str.split(' ')) {
        const attempt = current ? `${current} ${word}` : word;
        if (!current || ctx.measureText(attempt).width <= maxWidth) current = attempt;
        else { lines.push(current); current = word; }
    }
    if (current) lines.push(current);
    return lines.slice(0, 2);
}

function draw() {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    ctx.translate(0, TOP);
    drawBackground();
    for (const p of platforms) drawPlatform(p);
    for (const item of items) drawItem(item);
    for (const ob of obstacles) {
        if (ob.kind === 'reviewer') drawReviewer(ob);
        else if (ob.kind === 'deadline') drawDeadline(ob);
        else drawWord(ob);
    }
    for (const p of particles) {
        ctx.globalAlpha = Math.max(0, p.life / 0.4);
        rect(p.x, p.y, 3, 3, C.floorDark);
    }
    ctx.globalAlpha = 1;
    drawPlayer();
    drawWorldTexts();
    ctx.restore();
    drawHud();
    drawOverlay();
}

// ---------- Boucle ----------
let last = performance.now();
function frame(now) {
    const dt = Math.min(1 / 30, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(frame);
}

reset();
updateSoundButton();
resize();
// Attendre les polices pour que la largeur des mots soit juste
(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    resize();
    requestAnimationFrame(frame);
});

// ---------- Annexe F : mot de passe vers jeux.html ----------
initSecretLink(document.querySelector('.egg-secret'));
