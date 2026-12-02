// ── Hauptspiel: Zustände, Spielschleife, Welten, Belohnungen ──

const SAVE_KEY = 'mark_save';
const SETTINGS_KEY = 'mark_settings';

// Welten 9 und 10 haben keine eigene Vorlage in world.js
const WORLD9_LEVEL = generateLevel(50, 48, 14, 909);
const WORLD10_LEVEL = generateLevel(52, 48, 14, 1010);
const LEVELS = [TUTORIAL_LEVEL, WORLD1_LEVEL, WORLD2_LEVEL, WORLD3_LEVEL, WORLD4_LEVEL,
    WORLD5_LEVEL, WORLD6_LEVEL, WORLD7_LEVEL, WORLD8_LEVEL, WORLD9_LEVEL, WORLD10_LEVEL,
    WORLD11_LEVEL, WORLD12_LEVEL, WORLD13_LEVEL, WORLD14_LEVEL, WORLD15_LEVEL,
    WORLD16_LEVEL, WORLD17_LEVEL, WORLD18_LEVEL, WORLD19_LEVEL, WORLD20_LEVEL, WORLD21_LEVEL,
    WORLD22_LEVEL, WORLD23_LEVEL, WORLD24_LEVEL,
    WORLD25_LEVEL, WORLD26_LEVEL, WORLD27_LEVEL, WORLD28_LEVEL, WORLD29_LEVEL, WORLD30_LEVEL,
    WORLD31_LEVEL, WORLD32_LEVEL, WORLD33_LEVEL, WORLD34_LEVEL, WORLD35_LEVEL, WORLD36_LEVEL,
    WORLD37_LEVEL, WORLD38_LEVEL, WORLD39_LEVEL, WORLD40_LEVEL, WORLD41_LEVEL, WORLD42_LEVEL,
    WORLD43_LEVEL, WORLD44_LEVEL,
    WORLD45_LEVEL, WORLD46_LEVEL, WORLD47_LEVEL, WORLD48_LEVEL, WORLD49_LEVEL, WORLD50_LEVEL,
    WORLD51_LEVEL, WORLD52_LEVEL, WORLD53_LEVEL,
    WORLD54_LEVEL, WORLD55_LEVEL, WORLD56_LEVEL, WORLD57_LEVEL,
    WORLD58_LEVEL, WORLD59_LEVEL, WORLD60_LEVEL, WORLD61_LEVEL,
    WORLD62_LEVEL, WORLD63_LEVEL, WORLD64_LEVEL, WORLD65_LEVEL,
    WORLD66_LEVEL, WORLD67_LEVEL, WORLD68_LEVEL, WORLD69_LEVEL];

// Welten 67 bis 75 (Flammenhof bis Riesengarten): ihre Karte kommt auf den Platz aus ihren Daten
// (Platz = Nummer + 4), nicht auf einen Feldstand der Liste – sonst rueckte alles zusammen, sobald eine
// Tageswelt dazu kommt oder fehlt. Welt 66 der Tageswelten belegt weiter Platz 70.
const NEUE_WELTEN_KARTEN = {
    flammenhof: FLAMMENHOF_LEVEL, koboldschlucht: KOBOLDSCHLUCHT_LEVEL, monsterstadt: MONSTERSTADT_LEVEL,
    yetigipfel: YETIGIPFEL_LEVEL, saurierklippen: SAURIERKLIPPEN_LEVEL, geisterturnier: GEISTERTURNIER_LEVEL,
    piratenbucht: PIRATENBUCHT_LEVEL, spielzeugkiste: SPIELZEUGKISTE_LEVEL, riesengarten: RIESENGARTEN_LEVEL,
};
if (typeof WELTEN_AB_66 !== 'undefined') {
    WELTEN_AB_66.forEach((w) => {
        const platz = weltPlatz(w.nr), karte = NEUE_WELTEN_KARTEN[w.theme];
        if (platz > 0 && karte) LEVELS[platz] = karte;
    });
}

// Tageswelten (Platz = Nummer + 4): jede bekommt ihre eigene Karte, für immer dieselbe (der Seed folgt dem
// Platz). Gebaut in js/world.js, damit tools/pruefe-karten.mjs dieselbe Karte pruefen kann.
if (typeof TAGESWELTEN_LISTE !== 'undefined') {
    TAGESWELTEN_LISTE.forEach((w) => {
        const platz = weltPlatz(w.nr);
        if (platz > 0) LEVELS[platz] = tagesweltLevel(platz);
    });
}

// Start-Countdown in jeder Welt (TAGESWELT-SPEZ Abschnitt 1): jede Zahl steht eine Sekunde, danach
// leuchtet „GO!“ 0,8 Sekunden, waehrend die Welt schon laeuft.
const COUNTDOWN_SEKUNDEN = 5;
const GO_SEKUNDEN = 0.8;
// Rückenwind (Sonderregel): Mark kommt 25 % schneller voran
const RUECKENWIND = 1.25;
// Schnelle Gegner (Sonderregel): für sie läuft die Zeit 35 % schneller
const GEGNER_TEMPO = 1.35;
// Riesige Gegner (Sonderregel): 1,3-mal so gross, 1,6-mal so viel Leben
const RIESEN_FAKTOR = 1.3;
// Kleine Gegner (Sonderregel): dafuer doppelt so viele
const MINIGEGNER_FAKTOR = 0.66;
// Boss mit Schild-Phase (Sonderregel): alle RHYTHM Sekunden wird er DAUER Sekunden undurchdringlich
const BOSS_SCHILD_RHYTHM = 6;
const BOSS_SCHILD_DAUER = 1.6;

// Alles schwerer (Thomas und Leander, 20.10.2026: „das ist alles noch sehr einfach und langsam“).
// Die Werte stehen zentral hier und in der Gegner-Grundklasse js/entities.js, nicht in den Welt-Dateien.
//
// Normale Gegner: FOE_HP-mal so viel Leben, FOE_TEMPO-mal so schnell unterwegs und greifen
// FOE_TEMPO-mal so oft an (für sie läuft die Zeit schneller, dadurch kürzere Pausen und Abklingzeiten).
// Beides wirkt auf ALLE Schwierigkeitsstufen: Schwer und Extrem rechnen wie bisher darauf.
const FOE_HP = 1.5;
const FOE_TEMPO = 1.3;

// Bosse: BOSS_HP-mal so viel Leben und BOSS_TOUGHNESS-mal so zäh wie vor dieser Änderung - zusammen
// halten sie es aus wie früher der Wochen-Boss (Leanders Wunsch „alle Bosse wie der Wochen-Boss“).
// BOSS_TOUGHNESS teilt den Schaden, BOSS_HP hebt die Lebensanzeige selbst an: Kinder sehen daran,
// dass der Boss mehr aushält. Bosse, deren Phase 2 an einer festen Lebenszahl hing, prüfen jetzt den
// Anteil ihrer Lebenspunkte (Liste in der ERGEBNIS-Datei zum Auftrag).
// BOSS_TEMPO lässt die Zeit für Bosse schneller laufen (Laufen, Angriffe, Pausen), Geschosse fliegen normal:
// BOSS_TEMPO_BASE war das Tempo vorher, BOSS_HASTE ist der Wunsch „Angriffe koennen beim Boss x3 sein“
// (Thomas, 20.10.2026) - dreimal so schnell wie in 9.8.1, das Doppelte des Zwischenstands von 1,5.
const BOSS_HP = 3.2;
const BOSS_TOUGHNESS = 2.1;             // 1,5 (vorher) mal 1,4
const BOSS_TEMPO_BASE = 1.15;           // das Tempo von vor dieser Änderung
const BOSS_HASTE = 3.0;                 // Angriffstempo 3-mal (Vorwarnungen bleiben >= BOSS_TELL_MIN)
const BOSS_TEMPO = BOSS_TEMPO_BASE * BOSS_HASTE;
// Ruhe, damit Kinder ausweichen können: eine Ansage (Vorwarnung) dauert mindestens so viele
// Sekunden echte Zeit, und eine Schwindel-Pause behält ihre alte Länge (Leander, 20.10.2026).
const BOSS_TELL_MIN = 0.35;
// Zustandsnamen, im Spiel eine Vorwarnung ankündigen (…Wind, …Aim, warn, crouch, charge, …).
// Dazu drei Namen, die keiner Muster-Silbe folgen, aber eine Vorwarnung sind: `bomb` - der
// Landekreis der Riesenbombe (js/fox.js:747), `clap` - der Warnkreis bis zum Einschlag
// (js/entities.js:361, Schaden erst bei 0,7 von 1,4 s) und `lift` - das Ausholen des
// Feuerspeiers vor dem Tritt (js/golem.js:676). Bewusst NICHT aufgenommen: `slam` - der Wortteil
// steckt auch in den Ausführungs-Zuständen der Tritte (js/golem.js:669, js/devil.js:904, je
// 0,12-0,14 s bis zum Aufprall); die Ansagen davor heissen `lift`, `slamRaise` und `rising` und
// sind schon erfasst.
const BOSS_TELL_STATE = /wind|windup|aim|warn|threat|tell|crouch|coil|rear|hiss|charge|raise|hold|bomb|clap|lift/i;
// Zustände, in denen der Boss benommen ist und Mark frei zuschlagen kann
const BOSS_DIZZY_STATE = /dizzy|stun|dazed|stagger/i;
// Der Wochen-Boss bleibt eine Stufe über den normalen Bossen: auf deren neue Werte nochmal
// SUPERBOSS_HP-mal Leben und SUPERBOSS_TOUGHNESS-mal Zähigkeit (vorher 3,2 und 1,4 auf alter Basis).
const SUPERBOSS_HP = 1.5;
const SUPERBOSS_TOUGHNESS = 1.2;

// Jeder Boss bekommt die neuen Werte beim Spawnen - in allen Welten und in allen Extra-Modi.
// hpGrund = Lebenspunkte, die die Klasse gebaut hat (oder eine Welt vorgesetzt hat).
function bossStarke(boss, hpGrund) {
    const grund = Math.max(1, hpGrund || boss.maxHp || 40);
    boss.maxHp = Math.round(grund * BOSS_HP);
    boss.hp = boss.maxHp;
    boss.toughness = BOSS_TOUGHNESS;
    boss.tempo = BOSS_TEMPO;
    // Bosse, die ihr Leben spaeter selbst neu setzen (der Vampir nach der Verwandlung in
    // js/vampire.js), brauchen den Faktor, damit sie nicht auf die unkalierte Klasse zurueckfallen.
    boss._g1BossSkala = BOSS_HP;
    return boss;
}

// Schwierigkeit (Einstellung; „Extrem“ sind Leanders Wunschwerte). Gilt für normale Gegner, nicht für Bosse
// und nicht fürs Training. anzahl = Vielfaches der Gegner, tempo = Laufgeschwindigkeit,
// treffer = Würfe/Schläge, die ein durchschnittlicher Gegner mit Marks Waffe dieser Welt aushält
// (Welt 1–8, 9–16, 17 und höher); null = Lebenspunkte wie gebaut (dazu kommt überall FOE_HP).
const DIFFICULTY = {
    normal: { name: 'Normal', anzahl: 1, tempo: 1, treffer: null },
    schwer: { name: 'Schwer', anzahl: 2, tempo: 1.5, treffer: [3, 3, 4] },
    extrem: { name: 'Extrem', anzahl: 5, tempo: 3, treffer: [3, 4, 5] },
};

const KEEP_ALIVE = o => !o.dead;
const KEEP_ENEMY = e => !(e.dead && e.deathTimer <= 0 && !e.isBoss);
const KEEP_COIN = c => !c.collected;

// Knallball (Belohnung Welt 46): Radius der Explosionswelle in Welt-Einheiten
const BOOM_BALL_RADIUS = 60;

const Game = {
    canvas: null,
    ctx: null,
    state: 'TITLE',
    currentWorld: 0, // 0 = Training
    player: null,
    world: null,
    camera: null,
    enemies: [],
    projectiles: [],
    companions: [], // Juri, Krokodil
    shadowClouds: [], // Schattenwolken des Krokodils (Belohnung Welt 49)
    particles: [],
    chests: [],
    coinDrops: [],
    props: [],
    keyDrops: [],
    hasKey: false,
    bossActive: false,
    bossDefeated: false,
    bossIntroTime: 0,
    lastTime: 0,
    levelCoins: 0,
    lastReward: null,
    lastUnlockText: '',
    lastAdventText: '',     // was der Advents-Teil nach einem Sieg in 66-69 auf der Endseite zeigen will
    lastDailyText: '',
    lastDailyReward: null,   // was die Gratis-Tagesbelohnung brachte ({ coins }), für den Berg auf der Belohnungsseite
    titleSpin: 0,
    titleIndex: 0,      // vordere Figur im Karussell der Startseite (zählt weiter, Auswahl = Rest durch Anzahl)
    _titleRot: 0,       // gezeichnete Drehung, läuft titleIndex weich hinterher

    // Dauerhafte Freischaltungen
    unlockedRanged: false,
    unlockedAuto: false,
    unlockedCrown: false,
    // Kostüme der vier Figuren (js/skins.js): { besitzt: [id], getragen: {mark, juri, croc, panda} }
    skins: null,
    unlockedTripleShot: false,
    unlockedShadowCaster: false,
    unlockedFruitUpgrades: false,
    unlockedGamerPistol: false,
    unlockedBoneBat: false,
    unlockedSnakeCompanion: false,
    unlockedPetrifyStone: false,
    // Belohnungen aus Welt 45–50: nur der Merker, die Wirkung kommt mit den spaeteren Auftraegen
    unlockedLaserBalls: false,
    unlockedBoomBall: false,
    unlockedPandaFriend: false,
    unlockedIceBall: false,
    unlockedShadowCloud: false,
    unlockedIceHammer: false,
    // Belohnungen aus Welt 51–53: nur der Merker, die Wirkung kommt mit den spaeteren Auftraegen
    unlockedStickyBall: false,
    unlockedDoubleHammer: false,
    unlockedPoisonSpit: false,
    // Belohnungen aus Welt 54-57: nur der Merker, die Wirkung sitzt am Upgrade in js/upgrades-*.js
    unlockedRubberHammer: false,
    unlockedVineBind: false,
    unlockedPoisonBlooms: false,
    unlockedCoconutTube: false,
    // Belohnungen aus Welt 58-65: nur der Merker, die Wirkung sitzt am Upgrade in js/upgrades-*.js
    unlockedArmadilloRoll: false,
    unlockedSonicBall: false,
    unlockedHamsterSprint: false,
    unlockedBearStrength: false,
    unlockedWaterJet: false,
    unlockedBubbleBall: false,
    unlockedFeatherWhirl: false,
    unlockedWoodShield: false,
    unlockedBaubleThrower: false,
    unlockedFirBeater: false,
    unlockedConfettiHammer: false,
    unlockedLightChainTail: false,
    maxWorldUnlocked: 1,
    trainingCompleted: false,
    coins: 0,
    jewels: 0,
    dailyRewardClaimDate: '',
    shopFelder: null,          // Fragezeichen-Felder im Coinshop { date, felder } - siehe js/shop-felder.js
    shopWoche: null,           // Wochenangebote { woche, angebote } - siehe js/shop-woche.js
    freeStarTier: null,
    boseStarUses: 0,
    shopRandomStarActive: false,
    shopRandomStarTier: 0,
    shopRandomStarAttempts: 6, // STAR_TRIES (ui.js)
    shopRandomStarFinished: false,
    shopRandomStarRevealReady: false,
    // Geschenke (Adventsupdate): Vorrat und ein angefangenes Geschenk, gebaut und geheilt von js/geschenke.js.
    // Alte Spielstände kennen das Feld nicht: dann bleibt der Vorrat einfach leer.
    geschenke: null,
    worldRewardClaims: {},
    rewardValues: {},
    activeMode: null,
    // Bestleistung je Extra-Modus ({ 'zeitrennen': 83.4 }); alte Spielstaende haben einfach keine
    modeRecords: {},
    // true, wenn ein Modus die naechste Welt seitenverkehrt haben will (js/modes.js)
    levelMirror: false,

    settings: { sound: true, music: true, vibration: true, aimAssist: true, difficulty: 'normal' },

    // Epischer Stillstand beim Boss-Sieg
    epicFreezeActive: false,
    epicFreezeTimer: 0,
    epicFreezeBoss: null,
    hitstopTimer: 0,

    // Überblendung
    fadeAlpha: 0,
    fadeDir: 0, // 0 = keine, 1 = ausblenden, -1 = einblenden
    fadeCallback: null,

    // Darstellung: logische Sicht (Welt-Einheiten) und Pixel pro Einheit
    viewW: 800,
    viewH: 400,
    renderScale: 1,
    hudScale: 1,
    hudW: 800,
    hudH: 400,
    cssW: 800,
    cssH: 400,
    quality: 1,
    paused: false,
    // Start-Countdown (nur PLAYING, nur Welten ab 1): countdown = Sekunden bis „GO!“, goTime = Sekunden,
    // die „GO!“ noch leuchtet. countdownSkip ist die Testeinstellung der Weltentests.
    countdown: 0,
    goTime: 0,
    countdownSkip: false,
    // Tageswelt-Sonderregeln, die das Spiel selbst betreffen (js/tageswelten.js)
    muenzFaktor: 1,
    nebelRand: false,
    tagesweltRegel: '',
    _drawList: [],
    _frameTimes: [],
    _qualityTimer: 0,

    init() {
        this.canvas = document.getElementById('game');
        this.ctx = this.canvas.getContext('2d', { alpha: false });
        this.loadSettings();
        this.resize();
        this._lastDpr = window.devicePixelRatio;
        // Größenänderungen sammeln und einmal pro Bild anwenden (Drehen/Vollbild feuern mehrere Ereignisse)
        const later = () => {
            if (this._resizeQueued) return;
            this._resizeQueued = true;
            requestAnimationFrame(() => { this._resizeQueued = false; this.resize(); });
            setTimeout(() => { if (this._resizeQueued) { this._resizeQueued = false; this.resize(); } }, 300);
        };
        window.addEventListener('resize', later);
        window.addEventListener('orientationchange', () => setTimeout(later, 250));
        if (window.visualViewport) window.visualViewport.addEventListener('resize', later);
        document.addEventListener('fullscreenchange', later);
        document.addEventListener('webkitfullscreenchange', later);
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) this.onHidden();
            else Sound.resume();
        });
        window.addEventListener('pagehide', () => this.onHidden());

        Sound.init();
        this.applySettings();
        Input.init(this.canvas);
        this.loadSave();
        Progress.load();
        if (typeof Saison !== 'undefined') Saison.init();
        UI.init();
        this.setState('TITLE');
        // Offline-Fähigkeit (nur auf der echten Seite, nicht beim lokalen Entwickeln)
        if ('serviceWorker' in navigator && location.protocol === 'https:') {
            navigator.serviceWorker.register('sw.js').catch(() => {});
        }
        this.lastTime = performance.now();
        requestAnimationFrame(t => this.gameLoop(t));
    },

    setState(state) {
        const prev = this.state;
        this.state = state;
        this._stateSince = performance.now();
        if (state !== 'PLAYING' && state !== 'BOSS_INTRO') this.paused = false;
        // Gehaltene Finger aus dem vorigen Bildschirm nicht in den nächsten mitnehmen –
        // zwischen Spielen und Boss-Einblendung bleiben die Sticks aber in der Hand
        const fightSwitch = (prev === 'BOSS_INTRO' && state === 'PLAYING') || (prev === 'PLAYING' && state === 'BOSS_INTRO');
        if (fightSwitch) Input.releaseActions();
        else Input.releaseAll();
        this._updateMusic(state);
        // Runde vorbei: Quests weiterzählen, nächste Tagesbelohnung (vor der Anzeige der Endseite)
        if (state === 'WORLD_CLEAR' || state === 'WIN') this.roundSummary = Progress.endRound(true);
        else if (state === 'GAME_OVER') this.roundSummary = Progress.endRound(false);
        UI.onState(state);
    },

    // ── Bildschirm ──

    // Canvas an Bildschirm anpassen: scharf (devicePixelRatio), unverzerrt, Figuren groß genug fürs Handy.
    resize() {
        const vv = window.visualViewport;
        const cssW = Math.max(1, Math.round(vv ? vv.width : window.innerWidth));
        const cssH = Math.max(1, Math.round(vv ? vv.height : window.innerHeight));
        const dpr = Math.min(window.devicePixelRatio || 1, 2) * this.quality;
        this.cssW = cssW;
        this.cssH = cssH;
        this.canvas.style.width = cssW + 'px';
        this.canvas.style.height = cssH + 'px';
        const bw = Math.max(1, Math.round(cssW * dpr));
        const bh = Math.max(1, Math.round(cssH * dpr));
        // Nur bei echter Größenänderung neu anlegen (jedes Setzen leert und belegt die Fläche neu)
        if (this.canvas.width !== bw) this.canvas.width = bw;
        if (this.canvas.height !== bh) this.canvas.height = bh;

        // Kurze Bildschirmseite zeigt ~330–470 Welt-Einheiten (Handy quer: ~360 → Figuren schön groß).
        const shortSide = Math.min(cssW, cssH);
        const viewShort = clamp(shortSide * 0.92, 330, 470);
        const cssPerUnit = shortSide / viewShort;
        this.viewW = cssW / cssPerUnit;
        this.viewH = cssH / cssPerUnit;
        this.renderScale = this.canvas.width / this.viewW;

        // HUD in CSS-Pixeln, auf Tablets etwas größer.
        const uiZoom = clamp(shortSide / 400, 1, 1.45);
        this.hudScale = (this.canvas.width / cssW) * uiZoom;
        this.hudW = cssW / uiZoom;
        this.hudH = cssH / uiZoom;
        this.safe = this._readSafeArea(uiZoom);
        // Menüs auf Tablets im gleichen Verhältnis vergrößern wie das HUD
        document.documentElement.style.setProperty('--ui-zoom', uiZoom.toFixed(3));

        if (this.camera) {
            this.camera.width = this.viewW;
            this.camera.height = this.viewH;
        }
        if (this.world && this.world.invalidateCache) this.world.invalidateCache();
        this._pausedFrameDrawn = false;
        // Handy hochkant gedreht (Dreh-Hinweis deckt das Spiel ab): mitten im Kampf pausieren
        if (cssH > cssW && cssW <= 700 && typeof Input !== 'undefined' && Input.isMobile &&
            (this.state === 'PLAYING' || this.state === 'BOSS_INTRO') && !this.paused) {
            this.pause(true);
        }
    },

    // Abstände für Notch/abgerundete Ecken (CSS env(safe-area-inset-*)) in HUD-Einheiten.
    _readSafeArea(uiZoom) {
        if (!this._safeProbe) {
            const d = document.createElement('div');
            d.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;' +
                'padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
            document.body.appendChild(d);
            this._safeProbe = d;
        }
        const cs = getComputedStyle(this._safeProbe);
        const px = v => (parseFloat(v) || 0) / uiZoom;
        return { t: px(cs.paddingTop), r: px(cs.paddingRight), b: px(cs.paddingBottom), l: px(cs.paddingLeft) };
    },

    // Auflösung bei Bedarf senken/heben (schwache Handys). Gesenkt wird nur, wenn das Spiel selbst
    // viel Zeit braucht – ein 30-Hz-Stromsparmodus allein ist kein Grund, unscharf zu werden.
    _workTimes: [],
    _trackPerformance(frameMs, workMs) {
        const ft = this._frameTimes;
        const wt = this._workTimes;
        ft.push(frameMs);
        wt.push(workMs);
        if (ft.length > 90) ft.shift();
        if (wt.length > 90) wt.shift();
        this._qualityTimer += frameMs / 1000;
        if (this._qualityTimer < 3 || ft.length < 60 || this.state !== 'PLAYING' || this.paused) return;
        this._qualityTimer = 0;
        const med = arr => arr.slice().sort((a, b) => a - b)[Math.floor(arr.length / 2)];
        const frame = med(ft);
        const work = med(wt);
        let q = this.quality;
        if (frame > 24 && work > frame * 0.45 && q > 0.7) q = Math.max(0.7, q - 0.15);
        else if ((frame < 18 || work < frame * 0.25) && q < 1) q = Math.min(1, q + 0.1);
        if (q !== this.quality) {
            this.quality = q;
            this.resize();
        }
    },

    // Vollbild, danach Querformat sperren (Chrome erlaubt die Sperre erst im Vollbild).
    enterFullscreen() {
        const el = document.documentElement;
        const lock = () => {
            if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
        };
        if (document.fullscreenElement || document.webkitFullscreenElement) {
            lock();
            return;
        }
        const request = el.requestFullscreen || el.webkitRequestFullscreen;
        if (!request) return;
        try {
            const p = request.call(el, { navigationUI: 'hide' });
            if (p && typeof p.then === 'function') p.then(lock).catch(() => {});
            else setTimeout(lock, 300);
        } catch (e) { /* kein Vollbild möglich */ }
    },

    // Auf dem Handy beim ersten Spielen automatisch Vollbild (nicht als installierte App).
    maybeFullscreen() {
        const standalone = window.matchMedia && window.matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
        if (Input.isMobile && !standalone) this.enterFullscreen();
    },

    // App im Hintergrund / Bildschirm aus: pausieren, speichern, Ton anhalten
    onHidden() {
        if (this.state === 'PLAYING' || this.state === 'BOSS_INTRO') this.pause(true);
        this.save();
        Input.releaseAll();
        Sound.suspend();
    },

    pause(on) {
        if (this.state !== 'PLAYING' && this.state !== 'BOSS_INTRO') {
            this.paused = false;
            return;
        }
        this.paused = !!on;
        Input.releaseAll();
        Music.duck(this.paused);
        UI.showPause(this.paused);
    },

    // ── Einstellungen ──
    loadSettings() {
        try {
            const s = JSON.parse(localStorage.getItem(SETTINGS_KEY));
            if (s && typeof s === 'object') Object.assign(this.settings, s);
        } catch (e) { /* Standardwerte */ }
        // Auto-Angriff gibt es nicht mehr (Wunsch: keine automatischen Attacken)
        delete this.settings.autoFire;
        if (!DIFFICULTY[this.settings.difficulty]) this.settings.difficulty = 'normal';
    },

    difficulty() {
        return DIFFICULTY[this.settings.difficulty] || DIFFICULTY.normal;
    },

    saveSettings() {
        try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings)); } catch (e) { /* egal */ }
    },

    applySettings() {
        Sound.setMuted(!this.settings.sound);
        Music.setEnabled(this.settings.music);
    },

    // Passende Musik zum Zustand
    _updateMusic(state) {
        if (['TITLE', 'WORLD_SELECT', 'SHOP', 'EXTRA_MENU'].includes(state)) Music.play('menu');
        else if (state === 'BOSS_INTRO' || (state === 'PLAYING' && this.bossActive && !this.bossDefeated)) Music.play('boss');
        else if (state === 'PLAYING' && this.world) Music.playForWorld(this.world.theme);
        else if (state === 'WORLD_CLEAR' || state === 'GAME_OVER' || state === 'WIN' || state === 'MODE_RESULT') Music.stop();
    },

    // ── Menüs ──
    openWorldSelect() {
        Sound.resume();
        this.clearMode();
        this.setState('WORLD_SELECT');
        this.save();
    },

    openExtraMode() {
        Sound.resume();
        this.clearMode();
        this.setState('EXTRA_MENU');
    },

    openShop() {
        this.setState('SHOP');
    },

    // Laufenden Extra-Modus aufgeben (Menü verlassen, normale Welt starten, Startseite)
    clearMode() {
        this.activeMode = null;
        if (typeof Modes !== 'undefined') Modes.zuruecksetzen();
    },

    returnToTitle() {
        if (this.currentWorld === 0 && (this.state === 'PLAYING' || this.state === 'WORLD_CLEAR')) {
            this.trainingCompleted = true;
            this.maxWorldUnlocked = Math.max(1, this.maxWorldUnlocked);
        }
        this.clearMode();
        this.paused = false;
        this.unlockRoundUpgrade();
        this._resultDelay = 0;
        this._resultState = null;
        this.setState('TITLE');
        this.save();
    },

    // ── Speicherstand (gleiches Format wie bisher, damit Leanders Fortschritt erhalten bleibt) ──
    save() {
        try {
            localStorage.setItem(SAVE_KEY, JSON.stringify({
                world: this.currentWorld,
                maxWorld: this.maxWorldUnlocked,
                coins: this.coins,
                jewels: this.jewels,
                trainingDone: this.trainingCompleted,
                dailyRewardClaimDate: this.dailyRewardClaimDate,
                felder: this.shopFelder || null,
                woche: this.shopWoche || null,
                freeStarTier: this.freeStarTier,
                boseStarUses: this.boseStarUses,
                worldRewards: this.worldRewardClaims,
                rewardValues: this.rewardValues,
                ranged: this.unlockedRanged,
                auto: this.unlockedAuto,
                crown: this.unlockedCrown,
                skins: this.skins || null,
                triple: this.unlockedTripleShot,
                shadow: this.unlockedShadowCaster,
                fruit: this.unlockedFruitUpgrades,
                gamer: this.unlockedGamerPistol,
                bone: this.unlockedBoneBat,
                snake: this.unlockedSnakeCompanion,
                petrify: this.unlockedPetrifyStone,
                laser: this.unlockedLaserBalls,
                boom: this.unlockedBoomBall,
                pandaFriend: this.unlockedPandaFriend,
                iceBall: this.unlockedIceBall,
                shadowCloud: this.unlockedShadowCloud,
                iceHammer: this.unlockedIceHammer,
                stickyBall: this.unlockedStickyBall,
                doubleHammer: this.unlockedDoubleHammer,
                poisonSpit: this.unlockedPoisonSpit,
                rubberHammer: this.unlockedRubberHammer,
                vineBind: this.unlockedVineBind,
                poisonBlooms: this.unlockedPoisonBlooms,
                coconutTube: this.unlockedCoconutTube,
                armadilloRoll: this.unlockedArmadilloRoll,
                sonicBall: this.unlockedSonicBall,
                hamsterSprint: this.unlockedHamsterSprint,
                bearStrength: this.unlockedBearStrength,
                waterJet: this.unlockedWaterJet,
                bubbleBall: this.unlockedBubbleBall,
                featherWhirl: this.unlockedFeatherWhirl,
                woodShield: this.unlockedWoodShield,
                baubleThrower: this.unlockedBaubleThrower,
                firBeater: this.unlockedFirBeater,
                confettiHammer: this.unlockedConfettiHammer,
                lightChainTail: this.unlockedLightChainTail,
                modeRecords: this.modeRecords,
                upgrades: this.activeUpgrades,
                boughtUps: this.boughtUpgrades,
                star: this.shopRandomStarActive ? {
                    tier: this.shopRandomStarTier, tries: this.shopRandomStarAttempts, done: this.shopRandomStarFinished,
                    earned: !!this.shopRandomStarWithStar,
                } : null,
                // Geschenke-Vorrat und ein angefangenes Geschenk (roh - js/geschenke.js prüft und heilt jeden Wert)
                geschenke: this.geschenke || null,
            }));
        } catch (e) { /* Speichern nicht möglich (privater Modus) */ }
    },

    loadSave() {
        try {
            const data = JSON.parse(localStorage.getItem(SAVE_KEY));
            if (data) {
                // currentWorld darf eine Advents-Welt (Platz 66 bis 69) sein; das Maximum der normalen
                // Weltkette bleibt eine normale Welt. Ein alter Stand, der als Maximum auf einen
                // Advents-Platz zeigt, meint die letzte normale Welt – nie eine Tageswelt.
                this.currentWorld = clamp(typeof data.world === 'number' ? data.world : 1, 0, ALLE_WELTEN);
                const maxWorld = typeof data.maxWorld === 'number'
                    ? data.maxWorld
                    : (typeof data.world === 'number' ? data.world : 1);
                const maxPlatz = clamp(maxWorld, 1, LAST_WORLD);
                this.maxWorldUnlocked = istAdventWelt(maxPlatz)
                    ? Math.min(SIEG_WELT, LAST_WORLD) : normaleWelt(maxPlatz);
                const num = v => (Number.isFinite(+v) ? Math.max(0, Math.floor(+v)) : 0);
                this.coins = num(data.coins);
                this.jewels = num(data.jewels);
                this.trainingCompleted = !!data.trainingDone;
                this.dailyRewardClaimDate = data.dailyRewardClaimDate || '';
                // Fragezeichen-Felder: roh übernommen - js/shop-felder.js prüft jeden Eintrag und heilt ihn
                this.shopFelder = data.felder && typeof data.felder === 'object' ? data.felder : null;
                // Wochenangebote: roh übernommen - js/shop-woche.js prüft jedes Angebot und zieht es neu
                this.shopWoche = data.woche && typeof data.woche === 'object' ? data.woche : null;
                this.freeStarTier = data.freeStarTier || null;
                this.boseStarUses = num(data.boseStarUses);
                this.worldRewardClaims = data.worldRewards || {};
                this.rewardValues = data.rewardValues || {};
                // Neue Welten werden hinten angehängt: wer eine Welt geschafft hat, für den ist die nächste offen
                // (früher endete das Spiel mit Welt 21, dann blieb maxWorld bei 21 stehen)
                for (const k in this.worldRewardClaims) {
                    const n = parseInt(String(k).slice(1), 10);
                    // Advents-Welten zahlen eine Belohnung, schalten aber keine Welt frei
                    if (this.worldRewardClaims[k] && n >= 1 && !istAdventWelt(n)) {
                        // nach Platz 65 kommt Platz 70 (die erste Tageswelt), nie ein Advents-Platz
                        this.maxWorldUnlocked = Math.max(this.maxWorldUnlocked,
                            Math.min(LAST_WORLD, naechsteNormaleWelt(n)));
                    }
                }
                this.unlockedRanged = !!data.ranged;
                this.unlockedAuto = !!data.auto;
                this.unlockedCrown = !!data.crown;
                this.skins = (data.skins && typeof data.skins === 'object') ? data.skins : null;
                // Geschenke: roh übernommen - js/geschenke.js prüft jeden Wert und heilt ihn
                // (alte Spielstände kennen die Datei gar nicht: dann bleibt der Vorrat einfach leer)
                this.geschenke = (data.geschenke && typeof data.geschenke === 'object') ? data.geschenke : null;
                this.unlockedTripleShot = !!data.triple;
                this.unlockedShadowCaster = !!data.shadow;
                this.unlockedFruitUpgrades = !!data.fruit;
                this.unlockedGamerPistol = !!data.gamer;
                this.unlockedBoneBat = !!data.bone;
                this.unlockedSnakeCompanion = !!data.snake;
                this.unlockedPetrifyStone = !!data.petrify;
                // Alte Spielstaende kennen die sechs neuen Merker nicht: dann bleiben sie einfach aus
                this.unlockedLaserBalls = !!data.laser;
                this.unlockedBoomBall = !!data.boom;
                this.unlockedPandaFriend = !!data.pandaFriend;
                this.unlockedIceBall = !!data.iceBall;
                this.unlockedShadowCloud = !!data.shadowCloud;
                this.unlockedIceHammer = !!data.iceHammer;
                // Alte Spielstaende kennen die drei neuen Merker nicht: dann bleiben sie einfach aus
                this.unlockedStickyBall = !!data.stickyBall;
                this.unlockedDoubleHammer = !!data.doubleHammer;
                this.unlockedPoisonSpit = !!data.poisonSpit;
                // Alte Spielstaende kennen die vier neuen Merker nicht: dann bleiben sie einfach aus
                this.unlockedRubberHammer = !!data.rubberHammer;
                this.unlockedVineBind = !!data.vineBind;
                this.unlockedPoisonBlooms = !!data.poisonBlooms;
                this.unlockedCoconutTube = !!data.coconutTube;
                // Alte Spielstaende kennen die acht neuen Merker nicht: dann bleiben sie einfach aus
                this.unlockedArmadilloRoll = !!data.armadilloRoll;
                this.unlockedSonicBall = !!data.sonicBall;
                this.unlockedHamsterSprint = !!data.hamsterSprint;
                this.unlockedBearStrength = !!data.bearStrength;
                this.unlockedWaterJet = !!data.waterJet;
                this.unlockedBubbleBall = !!data.bubbleBall;
                this.unlockedFeatherWhirl = !!data.featherWhirl;
                this.unlockedWoodShield = !!data.woodShield;
                // Die vier Advents-Belohnungen (Welten 66 bis 69) gelten fuer immer. Ein Stand, der den Sieg
                // schon verbucht hat, bekommt das Extra auch dann zurueck, wenn der Merker selbst noch nicht
                // gespeichert war (Spielstaende von vor dieser Speicherung).
                this.unlockedBaubleThrower = !!data.baubleThrower || !!this.worldRewardClaims.w66;
                this.unlockedFirBeater = !!data.firBeater || !!this.worldRewardClaims.w67;
                this.unlockedConfettiHammer = !!data.confettiHammer || !!this.worldRewardClaims.w68;
                this.unlockedLightChainTail = !!data.lightChainTail || !!this.worldRewardClaims.w69;
                // Rekorde der Extra-Modi: nur echte Zahlen, alte Spielstaende haben gar keine
                this.modeRecords = {};
                if (data.modeRecords && typeof data.modeRecords === 'object') {
                    for (const k in data.modeRecords) {
                        const v = +data.modeRecords[k];
                        if (Number.isFinite(v) && v > 0) this.modeRecords[k] = Math.round(v * 10) / 10;
                    }
                }
                // Gewählte Extras (Knopf „Waffen“): je Figur höchstens eins, unbekannte Einträge fallen weg.
                // Alter Spielstand (bis 9.6.0) kannte genau EIN gewähltes Extra in `data.upgrade` - es wird
                // seiner Figur zugeordnet und bleibt so erhalten (Leanders Regel, 18.10.2026).
                this.activeUpgrades = {};
                if (data.upgrades && typeof data.upgrades === 'object') {
                    for (const h of UPGRADE_HEROES) {
                        const id = data.upgrades[h.id];
                        if (upgradeKnown(id) && UPGRADE_BY_ID[id].figur === h.id) this.activeUpgrades[h.id] = id;
                    }
                } else if (upgradeKnown(data.upgrade)) {
                    const alt = UPGRADE_BY_ID[data.upgrade];
                    this.activeUpgrades[alt.figur] = alt.id;
                }
                // Im Shop gekaufte Extras: ebenfalls nur Einträge, die die Liste heute kennt
                this.boughtUpgrades = {};
                if (data.boughtUps && typeof data.boughtUps === 'object') {
                    for (const k in data.boughtUps) {
                        if (data.boughtUps[k] && upgradeKnown(k)) this.boughtUpgrades[k] = true;
                    }
                }
                if (data.star && typeof data.star === 'object') {
                    this.shopRandomStarActive = true;
                    this.shopRandomStarTier = clamp(data.star.tier | 0, 0, STAR_RARITIES.length - 1);
                    // Seit 12.10.2026 gibt es sechs Versuche: ein alter Spielstand mit fünf übrigen läuft
                    // mit genau diesen fünf weiter (nach oben auf STAR_TRIES begrenzt).
                    this.shopRandomStarAttempts = clamp(data.star.tries | 0, 0, STAR_TRIES);
                    this.shopRandomStarFinished = !!data.star.done;
                    this.shopRandomStarRevealReady = !!data.star.done;
                    this.shopRandomStarWithStar = !!data.star.earned;
                }
            }
        } catch (e) { /* kaputter Speicherstand: neu beginnen */ }
    },

    clearSave() {
        try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* egal */ }
    },

    // ── Belohnungen und Shop ──
    _todayKey() {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    },

    _worldRewardKey(worldNum) {
        return `w${worldNum}`;
    },

    _worldRewardTable() {
        return {
            1: { label: 'Kein Bonus', coins: 0, jewels: 0 },
            2: { label: 'BASEBALL-WERFER', coins: 0, jewels: 0, item: 'unlockedRanged' },
            3: { label: 'AUTO', coins: 0, jewels: 0, item: 'unlockedAuto' },
            4: { label: 'KRONE', coins: 0, jewels: 0, item: 'unlockedCrown' },
            5: { label: 'Kein Bonus', coins: 0, jewels: 0 },
            6: { label: 'Juri', coins: 0, jewels: 0 },
            7: { label: 'Schatten-Krokodil', coins: 0, jewels: 0 },
            8: { label: 'Kein Bonus', coins: 0, jewels: 0 },
            9: { label: 'SCHATTEN-WERFER', coins: 0, jewels: 0, item: 'unlockedShadowCaster' },
            10: { label: 'OBST-UPGRADES', coins: 0, jewels: 0, item: 'unlockedFruitUpgrades' },
            11: { label: 'GAMER-PISTOLE', coins: 0, jewels: 0, item: 'unlockedGamerPistol' },
            12: { label: 'Kein Bonus', coins: 0, jewels: 0 },
            13: { label: 'KNOCHEN-UPGRADE', coins: 0, jewels: 0 },
            14: { label: 'SCHLANGE', coins: 0, jewels: 0 },
            15: { label: 'STEIN-GIFT', coins: 0, jewels: 0 },
            16: { label: '1000 MUENZEN', coins: 1000, jewels: 0 },
            17: { label: '50 JUWELEN', coins: 0, jewels: 50 },
            18: { label: '1 BOESER STERN', coins: 0, jewels: 0, star: 'green' },
            19: { label: '1 SCHATTEN-MEISTER-STERN', coins: 0, jewels: 0, star: 'yellow' },
            20: { label: '3 BOESE STERNE', coins: 0, jewels: 0, starPack: 3 },
            21: { label: '500 MUENZEN', coins: 500, jewels: 0 },
            22: { label: '1000 MUENZEN', coins: 1000, jewels: 0 },
            23: { label: '100 JUWELEN', coins: 0, jewels: 100 },
            24: { label: '2000 MUENZEN', coins: 2000, jewels: 0 },
            25: { label: '150 JUWELEN', coins: 0, jewels: 150 },
            26: { label: '3 BOESE STERNE', coins: 0, jewels: 0, starPack: 3 },
            27: { label: '2500 MUENZEN', coins: 2500, jewels: 0 },
            28: { label: '200 JUWELEN', coins: 0, jewels: 200 },
            29: { label: '3000 MUENZEN', coins: 3000, jewels: 0 },
            30: { label: '5000 MUENZEN', coins: 5000, jewels: 0 },
            31: { label: '200 JUWELEN', coins: 0, jewels: 200 },
            32: { label: '3 BOESE STERNE', coins: 0, jewels: 0, starPack: 3 },
            33: { label: '3000 MUENZEN', coins: 3000, jewels: 0 },
            34: { label: '250 JUWELEN', coins: 0, jewels: 250 },
            35: { label: '3500 MUENZEN', coins: 3500, jewels: 0 },
            36: { label: '3 BOESE STERNE', coins: 0, jewels: 0, starPack: 3 },
            37: { label: '4000 MUENZEN', coins: 4000, jewels: 0 },
            38: { label: '300 JUWELEN', coins: 0, jewels: 300 },
            39: { label: '4500 MUENZEN', coins: 4500, jewels: 0 },
            40: { label: '3 BOESE STERNE', coins: 0, jewels: 0, starPack: 3 },
            41: { label: '400 JUWELEN', coins: 0, jewels: 400 },
            42: { label: '500 JUWELEN', coins: 0, jewels: 500 },
            43: { label: '500 JUWELEN', coins: 0, jewels: 500 },
            44: { label: '10000 MUENZEN', coins: 10000, jewels: 0 },
            // Welt 45–50: neue Fähigkeiten als Belohnung (Merker wirkt ein spaeterer Auftrag)
            45: { label: 'BASEBALL-LASERKUGELN', coins: 0, jewels: 0, item: 'unlockedLaserBalls' },
            46: { label: 'KNALLBALL', coins: 0, jewels: 0, item: 'unlockedBoomBall' },
            47: { label: 'PANDA-FREUND', coins: 0, jewels: 0, item: 'unlockedPandaFriend' },
            48: { label: 'EISBALL', coins: 0, jewels: 0, item: 'unlockedIceBall' },
            49: { label: 'SCHATTENWOLKE', coins: 0, jewels: 0, item: 'unlockedShadowCloud' },
            50: { label: 'EISHAMMER', coins: 0, jewels: 0, item: 'unlockedIceHammer' },
            // Welt 51–53: neue Faehigkeiten als Belohnung (Merker wirkt ein spaeterer Auftrag)
            51: { label: 'KLEBEBALL', coins: 0, jewels: 0, item: 'unlockedStickyBall' },
            52: { label: 'DOPPELHAMMER', coins: 0, jewels: 0, item: 'unlockedDoubleHammer' },
            53: { label: 'GIFTSPUCKE', coins: 0, jewels: 0, item: 'unlockedPoisonSpit' },
            // Welt 54-57: Upgrades als Weltbelohnung - danach nicht mehr im Shop kaufbar
            54: { label: 'GUMMIHAMMER', coins: 0, jewels: 0, item: 'unlockedRubberHammer' },
            55: { label: 'RANKENFESSEL', coins: 0, jewels: 0, item: 'unlockedVineBind' },
            56: { label: 'GIFTBLUETEN', coins: 0, jewels: 0, item: 'unlockedPoisonBlooms' },
            57: { label: 'KOKOSNUSS-ROHR', coins: 0, jewels: 0, item: 'unlockedCoconutTube' },
            // Welt 58-65: Upgrades als Weltbelohnung - danach nicht mehr im Shop kaufbar
            58: { label: 'PANZERROLLE', coins: 0, jewels: 0, item: 'unlockedArmadilloRoll' },
            59: { label: 'SCHALLBALL', coins: 0, jewels: 0, item: 'unlockedSonicBall' },
            60: { label: 'HAMSTERRAD-SPRINT', coins: 0, jewels: 0, item: 'unlockedHamsterSprint' },
            61: { label: 'BÄRENKRAFT', coins: 0, jewels: 0, item: 'unlockedBearStrength' },
            62: { label: 'WASSERSTRAHL', coins: 0, jewels: 0, item: 'unlockedWaterJet' },
            63: { label: 'BLUBBERBALL', coins: 0, jewels: 0, item: 'unlockedBubbleBall' },
            64: { label: 'FEDER-WIRBEL', coins: 0, jewels: 0, item: 'unlockedFeatherWhirl' },
            65: { label: 'HOLZSCHILD', coins: 0, jewels: 0, item: 'unlockedWoodShield' },
            // Welten 66-69 (Advent): das Advents-Upgrade der Welt, nicht kaufbar, behält man für immer
            66: { label: 'WEIHNACHTSKUGEL-WERFER', coins: 0, jewels: 0, item: 'unlockedBaubleThrower' },
            67: { label: 'TANNENBAUM-SCHLÄGER', coins: 0, jewels: 0, item: 'unlockedFirBeater' },
            68: { label: 'KONFETTI-HAMMER', coins: 0, jewels: 0, item: 'unlockedConfettiHammer' },
            69: { label: 'LICHTERKETTEN-SCHWANZ', coins: 0, jewels: 0, item: 'unlockedLightChainTail' },
            // Welten 67 bis 75 (Plaetze 71 bis 79): 300 Münzen, kein Upgrade (WELTEN-SPEZ Abschnitt 1).
            71: { label: '300 MUENZEN', coins: 300, jewels: 0 },
            72: { label: '300 MUENZEN', coins: 300, jewels: 0 },
            73: { label: '300 MUENZEN', coins: 300, jewels: 0 },
            74: { label: '300 MUENZEN', coins: 300, jewels: 0 },
            75: { label: '300 MUENZEN', coins: 300, jewels: 0 },
            76: { label: '300 MUENZEN', coins: 300, jewels: 0 },
            77: { label: '300 MUENZEN', coins: 300, jewels: 0 },
            78: { label: '300 MUENZEN', coins: 300, jewels: 0 },
            79: { label: '300 MUENZEN', coins: 300, jewels: 0 },
        };
    },

    _claimWorldReward(worldNum) {
        const key = this._worldRewardKey(worldNum);
        if (this.worldRewardClaims[key]) return null;
        let reward = this._worldRewardTable()[worldNum];
        // Eine Tageswelt hat keinen Bonus zu vergeben, ihr Sieg muss aber trotzdem gebucht werden:
        // beim naechsten Start erkennt loadSave genau an diesem Merker, dass die uebermorgen
        // angehaengte Welt frei sein soll (TAGESWELT-SPEZ Abschnitt 3).
        if (!reward) {
            if (typeof tagesweltZu === 'function' && tagesweltZu(worldNum)) this.worldRewardClaims[key] = true;
            return null;
        }
        this.worldRewardClaims[key] = true;
        this.rewardValues[key] = 0;
        if (reward.star) this.boseStarUses = (this.boseStarUses || 0) + 1;
        if (reward.starPack) this.boseStarUses = (this.boseStarUses || 0) + reward.starPack;
        // Steht in dieser Welt ein Extra, das längst im Shop gekauft wurde, gibt es stattdessen Juwelen
        // in Höhe seines Shop-Preises (Thomas, 29.10.2026) - die Seite sagt „Hast du schon: dafür 💎 850“.
        const ersatz = this._upgradeErsatz(worldNum);
        if (ersatz) reward = { ...reward, jewels: (reward.jewels | 0) + ersatz.juwelen, schonUpgrade: ersatz };
        return { ...reward, rewardValue: 0 };
    },

    // Die Extras dieser Welt, die schon gekauft wurden (Merker boughtUpgrades): Ersatz in Juwelen in Höhe
    // ihres Shop-Preises, als Summe - eine Welt hat höchstens zwei eigene Extras (js/upgrades.js `welt`).
    _upgradeErsatz(worldNum) {
        if (typeof UPGRADES === 'undefined') return null;
        const eigenen = UPGRADES.filter(u => u.welt === worldNum && this.hasBoughtUpgrade(u.id) && upgradePrice(u) > 0);
        if (!eigenen.length) return null;
        return { namen: eigenen.map(u => u.name), juwelen: eigenen.reduce((s, u) => s + upgradePrice(u), 0) };
    },

    _getWorldReward(worldNum) {
        const key = this._worldRewardKey(worldNum);
        const reward = this._worldRewardTable()[worldNum] || { label: 'Kein Bonus', coins: 0, jewels: 0 };
        return {
            ...reward,
            rewardValue: this.worldRewardClaims[key] ? 0 : (reward.coins || reward.jewels || reward.starPack || 0),
            claimed: !!this.worldRewardClaims[key],
        };
    },

    _grantCoins(amount) {
        this.coins = Math.max(0, this.coins + amount);
    },

    _grantJewels(amount) {
        this.jewels = Math.max(0, this.jewels + amount);
    },

    _spendCoins(amount) {
        if (this.coins < amount) return false;
        this.coins -= amount;
        return true;
    },

    _spendJewels(amount) {
        if (this.jewels < amount) return false;
        this.jewels -= amount;
        return true;
    },

    // Gratis-Tagesbelohnung im Shop: genau einmal am Tag, kein Nachkaufen (Wunsch von Leander, 03.10.2026).
    // Ein Böser Stern daraus wird direkt geöffnet (lastDailyStar, siehe ui.js), Münzen erscheinen als Berg
    // (lastDailyReward, siehe ui.js und BoxUI.showRewards).
    _grantDailyReward() {
        const today = this._todayKey();
        if (this.dailyRewardClaimDate === today) return false;
        this.lastDailyStar = false;
        this.lastDailyReward = null;
        const roll = Math.random();
        if (roll < 0.45) {
            const amount = randInt(150, 700);
            this._grantCoins(amount);
            this.lastDailyReward = { coins: amount };
            this.lastDailyText = amount + ' Münzen! 🪙';
        } else if (roll < 0.7) {
            const upgrades = [
                ['unlockedTripleShot', 'Schnell-Wurf'], ['unlockedShadowCaster', 'Schatten-Werfer'],
                ['unlockedGamerPistol', 'Gamer-Pistole'], ['unlockedFruitUpgrades', 'Obst-Upgrades'],
            ];
            const next = upgrades.find(u => !this[u[0]]);
            if (next) {
                this[next[0]] = true;
                this.lastDailyText = next[1] + ' freigeschaltet! 🎁';
            } else {
                this._grantCoins(300);
                this.lastDailyReward = { coins: 300 };
                this.lastDailyText = '300 Münzen! 🪙';
            }
        } else {
            this.boseStarUses = (this.boseStarUses || 0) + 1;
            this.lastDailyStar = true;
            this.lastDailyText = 'Ein Böser Stern! 😈';
        }
        this.dailyRewardClaimDate = today;
        this.save();
        return true;
    },

    _consumeFreeStar() {
        const tier = this.freeStarTier;
        this.freeStarTier = null;
        return tier;
    },

    _applyStarReward(tier, free = false) {
        const price = { green: 50, yellow: 150, orange: 200, red: 350 }[tier] || 50;
        if (!free && !this._spendCoins(price)) return false;
        if (tier === 'green') this.unlockedTripleShot = true;
        else if (tier === 'yellow') this.unlockedShadowCaster = true;
        else if (tier === 'orange') this.unlockedGamerPistol = true;
        else if (tier === 'red') this.unlockedCrown = true;
        this.save();
        return true;
    },

    // Böser Stern: ein verdienter Stern (buy = false) oder gekauft für BAD_STAR_PRICE Juwelen (buy = true,
    // Wunsch von Leander 04.10.2026: 100 Juwelen, vorher 100 Münzen). Gekaufte zahlen wie verdiente aus,
    // weil 100 Juwelen (= 1000 Münzen) weit über dem Erwartungswert liegen.
    startBadStar(buy) {
        // Angefangener (schon bezahlter) Stern läuft weiter, statt verloren zu gehen
        if (this.shopRandomStarActive) return true;
        if (buy) {
            if (!this._spendJewels(BAD_STAR_PRICE)) return false;
        } else if ((this.boseStarUses || 0) > 0) {
            this.boseStarUses--;
        } else {
            return false;
        }
        this.shopRandomStarWithStar = true;
        this.shopRandomStarActive = true;
        this.shopRandomStarTier = 0;
        this.shopRandomStarAttempts = STAR_TRIES;
        this.shopRandomStarFinished = false;
        this.shopRandomStarRevealReady = false;
        this.save();
        return true;
    },

    // Ein Versuch: mit etwas Glück steigt der Stern eine Seltenheit auf. Liefert true bei Aufstieg.
    _advanceRandomStarStep() {
        if (this.shopRandomStarFinished) return false;
        const max = STAR_RARITIES.length - 1;
        this.shopRandomStarAttempts--;
        const chance = STAR_UPGRADE_CHANCES[Math.min(this.shopRandomStarTier, STAR_UPGRADE_CHANCES.length - 1)];
        const up = this.shopRandomStarTier < max && Math.random() < chance;
        if (up) this.shopRandomStarTier++;
        if (this.shopRandomStarTier >= max || this.shopRandomStarAttempts <= 0) {
            this.shopRandomStarFinished = true;
            this.shopRandomStarRevealReady = true;
        }
        this.save();
        return up;
    },

    // Belohnung je Seltenheit: der gemeinsame Helfer der Bösen Sterne und der Geschenke
    // (Adventsupdate 9.12.0, Wunsch: Stern-Logik mitbenutzen statt kopieren). Liefert
    // { tier, coins, jewels, upgrades, owned, text } (upgrades = Namen der Game-Flags, owned = Name eines
    // Upgrades, das man schon hatte) und schreibt Münzen/Juwelen gut. Zähler und Zustand erledigt der Aufrufer.
    // `verdient` = großzüger Wurf; ein Geschenk zählt IMMER als verdient, auch das im Shop gekaufte
    // (ADVENT-SPEZ Abschnitt 7: gekaufte Geschenke geben genauso viel wie verdiente).
    _starReward(tier, verdient) {
        const max = STAR_RARITIES.length - 1;
        tier = clamp(tier || 0, 0, max);
        const rar = STAR_RARITIES[tier];
        // Jeder Stern bringt EINE Belohnung: Münzen, Juwelen oder ein Upgrade (Wunsch von Leander, 03.10.2026).
        // Die Menge ist zufällig zwischen min und max, kleine Mengen häufig, die Höchstmenge sehr selten.
        // Verdiente Sterne würfeln großzügiger (hoch 2) als gekaufte (hoch 3): gekauft liegt der Erwartungswert
        // bei ca. 71 Münzen ohne Upgrades (Juwel = 10 Münzen), also unter dem Preis von 100 → keine Gelddruckmaschine.
        const earned = !!verdient;
        const roll = (min, max) => {
            const u = Math.pow(Math.random(), earned ? 2 : 3);
            return Math.max(min, Math.round((min + (max - min) * u) / 5) * 5);
        };
        // p = Anteil je Art (Münzen, Juwelen, Upgrade); ups = mögliche Upgrades dieser Seltenheit
        const ALL_UPS = ['unlockedTripleShot', 'unlockedShadowCaster', 'unlockedGamerPistol', 'unlockedFruitUpgrades'];
        const rewards = [
            // Mehr Juwelen (Wunsch von Leander, 01.12.2026): öfter Juwelen und größere Mengen. Ein gekaufter Stern
            // bringt im Mittel etwa 17 Juwelen und 28 Münzen, ein Geschenk etwa 20 Juwelen und 36 Münzen -
            // beides bleibt unter seinem Preis (Stern 100 Juwelen, Geschenk 350 Münzen).
            { coins: [5, 30], jewels: [5, 20], p: [0.8, 0.2, 0] },                            // Selten
            { coins: [5, 100], jewels: [10, 40], p: [0.45, 0.4, 0.15], ups: ALL_UPS.slice(0, 1) }, // Superselten
            { coins: [5, 250], jewels: [10, 100], p: [0.35, 0.45, 0.2], ups: ALL_UPS.slice(0, 2) }, // Episch
            { coins: [5, 450], jewels: [20, 200], p: [0.35, 0.45, 0.2], ups: ALL_UPS.slice(0, 3) }, // Mythisch
            { coins: [5, 1000], jewels: [50, 400], p: [0.4, 0.3, 0.3], ups: ALL_UPS },             // Legendär
            { coins: [5, 1500], jewels: [50, 500], p: [0.3, 0.5, 0.2], ups: ALL_UPS },             // Ultralegendär
        ];
        const r = rewards[Math.min(tier, rewards.length - 1)];
        const res = { tier, coins: 0, jewels: 0, upgrades: [], owned: null };
        const x = Math.random();
        const kind = x < r.p[0] ? 'coins' : x < r.p[0] + r.p[1] ? 'jewels' : 'upgrade';
        const missing = (r.ups || []).filter(f => !this[f]);
        if (kind === 'upgrade' && missing.length) {
            // Leander (18.10.2026): ein Böser Stern gibt IMMER genau EINE Belohnung - auch Ultralegendär
            // höchstens ein Upgrade, damit es bei einer Belohnungsseite ohne Zahl bleibt.
            const f = missing[randInt(0, missing.length - 1)];
            this[f] = true;
            res.upgrades.push(f);
        } else if (kind === 'jewels') {
            res.jewels = roll(r.jewels[0], r.jewels[1]);
        } else {
            // Münzen, auch wenn ein Upgrade gezogen wurde, das man schon alle hat
            res.coins = roll(r.coins[0], r.coins[1]);
            if (kind === 'upgrade') res.owned = r.ups.length > 1 ? 'Alle Upgrades' : UPGRADE_INFO[r.ups[0]].name;
        }
        if (res.coins) this._grantCoins(res.coins);
        if (res.jewels) this._grantJewels(res.jewels);
        const parts = [];
        if (res.coins) parts.push('+' + res.coins + ' Münzen');
        if (res.jewels) parts.push('+' + res.jewels + ' Juwelen');
        if (res.upgrades.length) parts.push(UPGRADE_INFO[res.upgrades[0]].name);
        res.text = rar.name + '! ' + parts.join(', ') + ' ' + rar.emoji;
        return res;
    },

    // Stern öffnen: Belohnung je Seltenheit (Berechnung im gemeinsamen Helfer _starReward), danach ist
    // der Stern weg und der Stern-Zähler der Fortschrittsseite steigt um eins.
    openBadStar() {
        const res = this._starReward(this.shopRandomStarTier, !!this.shopRandomStarWithStar);
        Progress.addStat('stars', 1);
        Progress.save();
        this.shopRandomStarActive = false;
        this.shopRandomStarFinished = false;
        this.shopRandomStarRevealReady = false;
        this.shopRandomStarTier = 0;
        this.shopRandomStarAttempts = STAR_TRIES;
        this.save();
        return res;
    },

    // ── Kleine Effekte ──
    doHitstop(duration) {
        this.hitstopTimer = Math.max(this.hitstopTimer, duration);
    },

    vibrate(ms) {
        if (this.settings.vibration && navigator.vibrate) {
            try { navigator.vibrate(ms); } catch (e) { /* egal */ }
        }
    },

    fadeOut(callback) {
        this.fadeDir = 1;
        this.fadeAlpha = 0;
        this.fadeCallback = callback;
    },

    fadeIn() {
        this.fadeDir = -1;
        this.fadeAlpha = 1;
        this.fadeCallback = null;
    },

    // ── Welt starten ──
    startWorld(worldNum) {
        // bis ALLE_WELTEN: die Advents-Welten (Platz 66 bis 69) startet nur der Advents-Knopf, und die
        // Tageswelten dahinter liegen jenseits von LAST_WORLD – deshalb ist hier ALLE_WELTEN die Grenze
        worldNum = clamp(worldNum | 0, 0, ALLE_WELTEN);
        // Laufende Spielart merken, bevor clearMode sie weg wirft: sie startet ihre Welt ohne Countdown
        const imModus = !!this.activeMode;
        // Ein Extra-Modus gehört nur zu der Welt, die er selbst gestartet hat (js/modes.js)
        if (typeof Modes !== 'undefined' && !Modes.keepNextWorldStart) this.clearMode();
        Sound.resume();
        this.currentWorld = worldNum;
        this.trainingMode = worldNum === 0;
        this.paused = false;
        this._startCountdown(worldNum, imModus);
        this.hitstopTimer = 0;
        this.epicFreezeActive = false;
        this.epicFreezeTimer = 0;
        this.epicFreezeBoss = null;
        this.fadeCallback = null;
        this.fadeIn();
        this.enemies = [];
        this.projectiles = [];
        this.particles = [];
        this.chests = [];
        this.coinDrops = [];
        this.props = [];
        this.companions = [];
        this.shadowClouds = [];
        this.keyDrops = [];
        this.hasKey = false;
        this.bossActive = false;
        this.bossDefeated = false;
        this.bossIntroTime = 0;
        this.levelCoins = 0;
        this.levelTime = 0;
        this.lastReward = null;
        this.lastUnlockText = '';
        this.lastAdventText = '';
        this.lastHowTo = '';
        this._trainingDoneShown = false;

        // Welt laden
        this.world = new World();
        this.world.theme = worldInfo(worldNum).theme;
        this.world.worldNum = worldNum;
        this.world.load(LEVELS[worldNum]);
        // Spiegelmodus: Kacheln und Startpunkte seitenverkehrt, bevor Spieler, Bodenfelder und Gegner gesetzt werden
        if (this.levelMirror && typeof Modes !== 'undefined') {
            Modes.spiegleWelt(this.world);
            this.levelMirror = false;
        }

        this.player = new Player(this.world.spawnPoint.x, this.world.spawnPoint.y);
        // Vom Start aus erreichbare Kacheln (für sichere Landeplätze, z. B. nach dem Auto)
        this._reach = reachableTiles(this.world.tiles,
            Math.floor(this.world.spawnPoint.x / TILE_SIZE), Math.floor(this.world.spawnPoint.y / TILE_SIZE));
        this._resultDelay = 0;
        this._resultState = null;

        // Die gewählten Extras (eins je Figur) werden hier für die ganze Runde festgehalten
        // (js/upgrades.js): Pause und andere Menüs können sie in der Runde nicht mehr ändern.
        this.lockRoundUpgrade();

        // Die Runden-Haken (js/upgrades.js) beginnen leer; das gewählte Upgrade füllt sie in seinem apply().
        this.setupRoundHooks();

        // Begleiter: Juri ist die Belohnung aus Welt 6 (ab Welt 7 dabei), das Krokodil die aus Welt 7 (ab Welt 8).
        // Dabei sein ist Grundausstattung - ihre Extras wirken nur, wenn genau sie gewählt wurden.
        if (worldNum >= 7) {
            const juri = new Juri(this.player.x + 30, this.player.y + 20);
            if (this.upgradeOn('juriFireCircle')) juri.fireCircle = true;
            if (this.upgradeOn('fruit')) juri.melonHammers = true;
            if (this.upgradeOn('juriIceHammer')) juri.iceHammer = true;
            this.companions.push(juri);
        }
        if (worldNum >= 8) {
            const croc = new ShadowCrocodile(this.player.x - 30, this.player.y + 20);
            if (this.upgradeOn('crocFire')) croc.fireExplosion = true;
            if (this.upgradeOn('fruit')) croc.fruitAmmo = true;
            if (this.upgradeOn('crocShadowCloud')) croc.shadowVeil = true;
            this.companions.push(croc);
        }
        // Der kleine Panda ist die Belohnung für Welt 47: ab der Freischaltung rollt er in jeder Welt
        // mit (nur im Training nicht). Stufen aus den Power-Upgrades wendet js/progress.js an.
        if (worldNum > 0 && this.unlockedPandaFriend && typeof PandaBuddy !== 'undefined') {
            this.companions.push(new PandaBuddy(this.player.x + 16, this.player.y + 28));
        }

        // Grundausstattung und die Extras, für die das gewählte Upgrade ihrer Figur steht (js/upgrades.js)
        if (this.unlockedRanged || worldNum >= 3) {
            this.unlockedRanged = true;
            const w = new BaseballLauncher();
            w.tripleShot = true;
            w.poison = true;
            if (this.upgradeOn('shadowCaster')) {
                w.damage = 5;
                w.shadowCaster = true;
            }
            if (this.upgradeOn('gamerPistol')) {
                w.damage = 7;
                w.gamerPistol = true;
            }
            // Stern „Scharf“ (Schnell-Wurf): schnellere Würfe
            if (this.upgradeOn('tripleShot')) w.cooldown = 0.22;
            // Die drei neuen Würfe aus Welten 45 bis 48 (Wirkung in js/weapons.js und der Geschoss-Schleife)
            if (this.upgradeOn('laserBalls')) w.laserBalls = true;
            if (this.upgradeOn('boomBall')) w.boomBall = true;
            if (this.upgradeOn('iceBall')) w.iceBall = true;
            this.player.rangedWeapon = w;
            if (worldNum >= 3) this.player.activeWeapon = w;
        }
        // Obst-Upgrades (Orangen-Explosion bei Treffern, Begleiter mit Obst)
        if (this.upgradeOn('fruit')) this.player.orangeExplosion = true;
        // Knochen-Schläger (mehr Schaden)
        if (this.upgradeOn('boneBat')) {
            this.player.meleeWeapon.damage += 2;
            this.player.meleeWeapon.boneBat = true;
        }
        // Kleine Schlange auf Marks Schulter spuckt Gift
        if (this.upgradeOn('snake') && worldNum > 0 && typeof SnakeBuddy !== 'undefined') {
            this.companions.push(new SnakeBuddy(this.player.x, this.player.y));
        }
        if (this.unlockedAuto) {
            this.player.hasAuto = true;
            if (worldNum === 3) {
                // In Welt 3 muss das Auto erst mit 5 Schleim-Treffern aufgeladen werden
                this.player.autoReady = false;
                this.player.autoCharges = 0;
            }
        }
        if (this.upgradeOn('crown')) {
            this.player.hasCrown = true;
            this.player.startCrownShield();
        }
        if (worldNum === 0) {
            this.player.hasAuto = false;
            this.player.rangedWeapon = null;
            this.player.activeWeapon = this.player.meleeWeapon;
        }
        // Upgrade-Stufen aus den Powerpunkten, Zähler für Quests und Tagesleiste (js/progress.js)
        if (worldNum > 0) Progress.applyPower(this);
        Progress.startRound(worldNum);

        // Kamera
        this.camera = new Camera(this.viewW, this.viewH);
        this.camera.x = this.player.x + this.player.w / 2 - this.viewW / 2;
        this.camera.y = this.player.y + this.player.h / 2 - this.viewH / 2;
        this.camera.clampTo(this.world.pixelWidth, this.world.pixelHeight);
        this._lastCam = { x: this.camera.x, y: this.camera.y };
        FX.reset();
        FX.setAmbient(this.world.theme, this.viewW, this.viewH);

        // Freie Bodenfelder für Gegner (nicht im Boss-Raum), gemischt
        this._floorTiles = [];
        for (let y = 2; y < this.world.height - 2; y++) {
            for (let x = 2; x < this.world.width - 2; x++) {
                if (this.world.tiles[y][x] === TILE_FLOOR && !this._isBossRoomTile(x, y)) {
                    this._floorTiles.push({ x: x * TILE_SIZE + TILE_SIZE / 2, y: y * TILE_SIZE + TILE_SIZE / 2 });
                }
            }
        }
        for (let i = this._floorTiles.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this._floorTiles[i], this._floorTiles[j]] = [this._floorTiles[j], this._floorTiles[i]];
        }

        this._spawnWorldContent(worldNum);

        // Das Upgrade-Gerüst (js/upgrades.js): hat ein gewähltes Upgrade eine eigene apply-Funktion
        // (aus seiner Datei js/upgrades-mark|juri|croc|panda.js), wirkt sie genau einmal pro Runde -
        // hier, nachdem Ausrüstung, Power-Stufen und Weltinhalt stehen. Jede Figur kann ihr Extra
        // gewählt haben, also laufen alle gewählten apply-Funktionen. c nennt die Figuren;
        // Begleiter stehen nur drin, wenn sie in dieser Welt dabei sind (sonst null).
        const auftraege = this.selectedUpgrades().filter(u => typeof u.apply === 'function' && !u._appliedRound);
        if (auftraege.length) {
            const c = {
                game: this, welt: this.world, player: this.player,
                juri: (typeof Juri !== 'undefined' && this.companions.find(cf => cf instanceof Juri)) || null,
                croc: (typeof ShadowCrocodile !== 'undefined' && this.companions.find(cf => cf instanceof ShadowCrocodile)) || null,
                panda: (typeof PandaBuddy !== 'undefined' && this.companions.find(cf => cf instanceof PandaBuddy)) || null,
            };
            for (const auftrag of auftraege) {
                auftrag._appliedRound = true;
                try { auftrag.apply(c); }
                catch (err) {
                    // ein kaputtes Upgrade hält den Weltstart nicht an, meldet sich aber in der Konsole
                    if (typeof hookProblem === 'function') hookProblem('apply ' + auftrag.id, err);
                }
            }
        }
        this._tagesweltAnfang();
        HUD.onWorldStart();
        this.setState('PLAYING');
    },

    // ── Start-Countdown (TAGESWELT-SPEZ Abschnitt 1) ──
    // Training (Welt 0) und Spielarten, die ihre Welt selbst starten, bekommen keinen. Ein Test kann ihn
    // über Game.countdownSkip überspringen – im Spiel selbst gibt es keinen Weg, ihn zu überspringen.
    _startCountdown(worldNum, imModus) {
        this.countdown = 0;
        this.goTime = 0;
        if (this.countdownSkip || imModus || worldNum <= 0) return;
        this.countdown = COUNTDOWN_SEKUNDEN;
    },

    // Läuft der Countdown noch (Zahl oder „GO!“)? Nur während PLAYING, nie im Pausenbild.
    _countdownLaeuft() {
        return this.state === 'PLAYING' && (this.countdown > 0 || this.goTime > 0);
    },

    // „Welt 66 · Zuckerwatte-Hügel“ – Nummer und Name, wie der Spieler sie sieht
    countdownTitel() {
        return weltKopf(this.currentWorld);
    },

    // Die große, dicke, weiße Zahl (5 bis 1) oder „GO!“
    _drawCountdown(ctx) {
        const w = this.hudW, h = this.hudH;
        const info = worldInfo(this.currentWorld);
        const zahl = this.countdown > 0 ? String(Math.max(1, Math.ceil(this.countdown))) : 'GO!';
        const groesse = clamp(h * 0.34, 42, 132);
        const titelGroesse = clamp(w * 0.036, 12, 22);
        // Weichzeichner ist verboten: Schatten als versetzte zweite Schrift, Kontur über strokeText
        Art.text(ctx, this.countdownTitel(), w / 2 + 2, h * 0.15 + 2,
            { size: titelGroesse, color: 'rgba(8,4,20,0.55)', lineWidth: titelGroesse * 0.34 });
        Art.text(ctx, this.countdownTitel(), w / 2, h * 0.15,
            { size: titelGroesse, color: (info && info.accent) || '#ffffff', lineWidth: titelGroesse * 0.34 });
        Art.text(ctx, zahl, w / 2 + 3, h * 0.45 + 4,
            { size: groesse, color: 'rgba(8,4,20,0.5)', lineWidth: groesse * 0.26 });
        Art.text(ctx, zahl, w / 2, h * 0.45,
            { size: groesse, color: '#ffffff', lineWidth: Math.max(5, groesse * 0.15) });
        // Tageswelten zeigen unter der Zahl ihren Satz (Feld satz in js/tageswelten.js)
        const eigene = typeof tagesweltZu === 'function' ? tagesweltZu(this.currentWorld) : null;
        const satz = String((eigene && eigene.satz) || '');
        if (satz) {
            Art.text(ctx, satz, w / 2 + 1, h * 0.74 + 2,
                { size: clamp(w * 0.024, 10, 15), color: 'rgba(8,4,20,0.5)', lineWidth: 5 });
            Art.text(ctx, satz, w / 2, h * 0.74,
                { size: clamp(w * 0.024, 10, 15), color: '#ffffff', lineWidth: 5 });
        }
    },

    // ── Tageswelt-Anfang: Sonderregeln, die den Spieler und die Anzeige betreffen ──
    _tagesweltAnfang() {
        const d = typeof tagesweltZu === 'function' ? tagesweltZu(this.currentWorld) : null;
        this.muenzFaktor = 1;
        this.nebelRand = false;
        this.tagesweltRegel = d ? String(d.regel || '') : '';
        if (!d) return;
        if (d.regel === 'doppelte-muenzen') this.muenzFaktor = 2;
        if (d.regel === 'nebel') this.nebelRand = true;
        // Rueckenwind über baseSpeed: Upgrades und Power-ups bauen darauf auf und setzen es nicht zurück
        if (d.regel === 'rueckenwind' && this.player) {
            this.player.baseSpeed *= RUECKENWIND;
            this.player.speed *= RUECKENWIND;
        }
    },

    // Nebel am Rand (Sonderregel): weicher Saum aus vier Verläufen, kein Bildfilter
    _drawNebel(ctx) {
        const w = this.viewW, h = this.viewH;
        const band = Math.max(44, Math.min(w, h) * 0.24);
        const dicht = (0.5 + 0.05 * Math.sin(Art.time * 0.9)).toFixed(3);
        const rand = (x0, y0, x1, y1, rx, ry, rw, rh) => {
            const g = ctx.createLinearGradient(x0, y0, x1, y1);
            g.addColorStop(0, 'rgba(226,238,255,' + dicht + ')');
            g.addColorStop(1, 'rgba(226,238,255,0)');
            ctx.fillStyle = g;
            ctx.fillRect(rx, ry, rw, rh);
        };
        rand(0, 0, 0, band, 0, 0, w, band);
        rand(0, h, 0, h - band, 0, h - band, w, band);
        rand(0, 0, band, 0, 0, 0, band, h);
        rand(w, 0, w - band, 0, w - band, 0, band, h);
    },

    _getSpawnPos(minDist) {
        minDist = minDist || 100;
        const px = this.world.spawnPoint.x;
        const py = this.world.spawnPoint.y;
        for (let i = 0; i < this._floorTiles.length; i++) {
            const t = this._floorTiles[i];
            if (Math.abs(t.x - px) + Math.abs(t.y - py) > minDist) {
                this._floorTiles.splice(i, 1);
                return t;
            }
        }
        return this._floorTiles.pop() || { x: px + 64, y: py };
    },

    _isBossRoomTile(tx, ty) {
        if (!this.world) return false;
        const r = this._bossRoomTiles();
        if (this.world.bossRoomRect && r) {
            return tx >= r.x0 && tx <= r.x1 && ty >= r.y0 && ty <= r.y1;
        }
        return tx >= this.world.width - 13 &&
            tx <= this.world.width - 3 &&
            ty >= this.world.height - 11 &&
            ty <= this.world.height - 3;
    },

    // Boss-Bereich samt Wandring (Kachelkoordinaten)
    _isBossBlockTile(tx, ty) {
        if (!this.world) return false;
        const r = this._bossRoomTiles();
        if (this.world.bossRoomRect && r) {
            return tx >= r.x0 - 1 && tx <= r.x1 + 1 && ty >= r.y0 - 1 && ty <= r.y1 + 1;
        }
        return tx >= this.world.width - 14 && tx <= this.world.width - 2 &&
            ty >= this.world.height - 12 && ty <= this.world.height - 2;
    },

    // Innenraum des Boss-Raums in Welt-Einheiten. Eine normale Welt hat ihn unten rechts.
    // Ein Extra-Modus kann ihn umlegen (Spiegelwelt) oder auf seine Halle setzen (Arena):
    // dann steht das Maß an world.bossRoomRect (js/modes.js), weil sonst Boss und Mark
    // jeden Frame in die falsche Ecke gezogen werden.
    _bossRoomRect() {
        const w = this.world.width;
        const h = this.world.height;
        if (this.world.bossRoomRect) return this.world.bossRoomRect;
        return { x: (w - 13) * TILE_SIZE, y: (h - 11) * TILE_SIZE, w: 11 * TILE_SIZE, h: 9 * TILE_SIZE };
    },

    // derselbe Raum in Kachelzahlen (für Gegner Spawn-Ausnahme und Zielsuche)
    _bossRoomTiles() {
        if (!this.world) return null;
        const r = this._bossRoomRect();
        if (!r) return null;
        return {
            x0: Math.floor(r.x / TILE_SIZE), x1: Math.ceil((r.x + r.w) / TILE_SIZE) - 1,
            y0: Math.floor(r.y / TILE_SIZE), y1: Math.ceil((r.y + r.h) / TILE_SIZE) - 1,
        };
    },

    _spawnAt(EnemyClass, minDist) {
        const p = this._getSpawnPos(minDist || 150);
        return new EnemyClass(p.x, p.y);
    },

    _spawnChestAt() {
        const p = this._getSpawnPos(80);
        return new Chest(p.x - 12, p.y - 10);
    },

    // Gegner, Schlüsselträger und Truhen je Welt. `schwerWelt` ist die Welt, deren Schwierigkeit zählt –
    // eine Tageswelt lässt ihre Gegner aus einer anderen Welt kommen, will aber selbst schwer sein.
    _spawnWorldContent(worldNum, schwerWelt) {
        const diff = worldNum === 0 ? DIFFICULTY.normal : this.difficulty();
        const add = (K, n, minDist) => {
            const count = Math.round(n * diff.anzahl);
            for (let i = 0; i < count; i++) this.enemies.push(this._spawnAt(K, minDist));
        };
        const chests = n => { for (let i = 0; i < n; i++) this.chests.push(this._spawnChestAt()); };
        const keyCarrier = K => {
            const e = this._spawnAt(K, 300);
            e.isKeyGhost = true;
            this.enemies.push(e);
        };
        // Tageswelt: Gegner, Schlüsselträger und Truhen kommen aus der Welt, deren Aussehen ihre Gegner
        // hat (Feld gegnerVon). Schweregrad: die eigene Nummer – die liegt über 65 und damit wie ab
        // Welt 60 (TAGESWELT-SPEZ Abschnitt 4).
        const tages = typeof tagesweltZu === 'function' ? tagesweltZu(worldNum) : null;
        if (tages) {
            const quellPlatz = weltMitTheme(tages.gegnerVon);
            const von = this.enemies.length;
            if (quellPlatz > 0) this._spawnWorldContent(quellPlatz, schwerWelt || worldNum);
            else {
                add(KeyGhost, 20); keyCarrier(KeyGhost); chests(10);
                this._applyDifficulty(schwerWelt || worldNum, diff);
            }
            this._tagesweltRegel(tages, von);
            return;
        }
        switch (worldNum) {
            case 0:
                add(TrainingTargetRobot, 4, 120);
                add(TrainingPatrolRobot, 4, 160);
                add(TrainingShooterRobot, 3, 200);
                for (let i = 0; i < 4; i++) {
                    const p = this._getSpawnPos(60);
                    this.props.push(new SkullProp(p.x - 8, p.y - 8));
                }
                break;
            case 1: add(Ghost, 25); this.enemies.push(this._spawnAt(KeyGhost, 300)); chests(6); break;
            case 2:
                add(RoboChick, 6); add(MiniRoboChick, 4); add(Drone, 5);
                this.enemies.push(this._spawnAt(GiantEgg, 300)); chests(6); break;
            case 3: add(Slime, 16); this.enemies.push(this._spawnAt(KeyGhost, 300)); chests(6); break;
            case 4: add(ShadowKnight, 10); add(GiantBat, 6); this.enemies.push(this._spawnAt(KeyKnight, 300)); chests(6); break;
            case 5: add(WalkingMushroom, 18); this.enemies.push(this._spawnAt(KeyGhost, 300)); chests(7); break;
            case 6: add(SwampMosquito, 20); this.enemies.push(this._spawnAt(CrocodileKid, 300)); chests(7); break;
            case 7: add(IcePenguin, 16); add(GiantBat, 4); this.enemies.push(this._spawnAt(KeyGhost, 300)); chests(7); break;
            case 8: add(LavaBall, 20); this.enemies.push(this._spawnAt(KeyGhost, 300)); chests(7); break;
            case 9: add(ShadowGhost, 16); add(ShadowWraith, 4); this.enemies.push(this._spawnAt(KeyGhost, 300)); chests(7); break;
            case 10: add(AngryFruit, 18); add(GiantPlant, 5); this.enemies.push(this._spawnAt(KeyGhost, 300)); chests(7); break;
            case 11: add(PixelGhost, 20); add(PixelRobot, 1, 300); this.enemies.push(this._spawnAt(KeyGhost, 300)); chests(7); break;
            case 12: add(StarKnight, 18); this.enemies.push(this._spawnAt(KeyGhost, 300)); chests(7); break;
            case 13: add(SkeletonArcher, 16); add(BoomerangSkeleton, 1, 300); this.enemies.push(this._spawnAt(KeyGhost, 300)); chests(7); break;
            case 14: add(PoisonSnake, 22); this.enemies.push(this._spawnAt(KeyGhost, 300)); chests(7); break;
            case 15: add(StoneSamurai, 16); this.enemies.push(this._spawnAt(KeyGhost, 300)); chests(7); break;
            case 16:
                add(AppleNinja, 10); add(KiwiNinja, 8); this.enemies.push(this._spawnAt(KeyGhost, 300)); chests(7);
                for (let i = 0; i < 6; i++) {
                    const p = this._getSpawnPos(80);
                    this.props.push(new SkullProp(p.x - 8, p.y - 8));
                }
                break;
            case 17: add(MiniTRex, 16); add(Triceratops, 6); this.enemies.push(this._spawnAt(KeyGhost, 300)); chests(8); break;
            case 18: add(TimeClock, 14); keyCarrier(TimeClock); chests(6); break;
            case 19: add(ShadowCrocodileRunner, 16); keyCarrier(ShadowCrocodileRunner); chests(7); break;
            case 20: add(FootballEnemy, 18); keyCarrier(FootballEnemy); chests(7); break;
            case 21: add(ScrapRaccoon, 16); keyCarrier(ScrapRaccoon); chests(7); break;
            case 22: add(Zombie, 22); keyCarrier(Zombie); chests(7); break;
            case 23: add(StarButterfly, 18); keyCarrier(StarButterfly); chests(7); break;
            case 24:
                add(DragonKid, 20); keyCarrier(DragonKid); chests(8);
                // Der Drachenvater bewacht seine Kinder: sein Schatten fliegt ab und zu über die Karte
                this.props.push(new DragonFatherShadow());
                break;
            // Welt 25–30: Ideen von Leander (Oktober 2026)
            case 25: add(Werewolf, 18); keyCarrier(Werewolf); chests(8); break;
            case 26: add(EvilAngel, 18); keyCarrier(EvilAngel); chests(8); break;
            case 27: add(Mummy, 22); keyCarrier(Mummy); chests(8); break;
            case 28: add(FirePig, 18); keyCarrier(FirePig); chests(8); break;
            case 29: add(ThunderBall, 18); keyCarrier(ThunderBall); chests(8); break;
            case 30: add(WitchKid, 21); keyCarrier(WitchKid); chests(9); break;
            // Welt 31–42: Ideen von Leander (04.10.2026)
            case 31: add(HammerBunny, 22); keyCarrier(HammerBunny); chests(9); break;
            case 32: add(ShadowDevil, 18); keyCarrier(ShadowDevil); chests(9); break;
            case 33: add(AlienGunner, 18); keyCarrier(AlienGunner); chests(9); break;
            case 34: add(PoisonSpider, 20); keyCarrier(PoisonSpider); chests(9); break;
            case 35: add(SlimeFrog, 18); keyCarrier(SlimeFrog); chests(9); break;
            case 36: add(GardenDwarf, 20); keyCarrier(GardenDwarf); chests(9); break;
            case 37: add(TreeMonster, 18); keyCarrier(TreeMonster); chests(9); break;
            case 38: add(FireGolem, 16); keyCarrier(FireGolem); chests(9); break;
            case 39: add(PumpkinKid, 20); keyCarrier(PumpkinKid); chests(9); break;
            case 40: add(Crab, 20); keyCarrier(Crab); chests(9); break;
            case 41: add(Eagle, 18); keyCarrier(Eagle); chests(9); break;
            case 42: add(FoxSoldier, 20); keyCarrier(FoxSoldier); chests(10); break;
            case 43: add(Porcupine, 20); keyCarrier(Porcupine); chests(10); break;
            case 44: add(Gorilla, 20); keyCarrier(Gorilla); chests(10); break;
            // Welt 45–50: Ideen von Leander (12.10.2026), Figuren noch Platzhalter
            case 45: add(Peacock, 20); keyCarrier(Peacock); chests(10); break;
            case 46: add(Clown, 21); keyCarrier(Clown); chests(10); break;
            case 47: add(BambooPanda, 19); keyCarrier(BambooPanda); chests(10); break;
            case 48: add(Unicorn, 20); keyCarrier(Unicorn); chests(10); break;
            case 49: add(Vampire, 20); keyCarrier(Vampire); chests(10); break;
            case 50: add(Snowman, 22); keyCarrier(Snowman); chests(11); break;
            // Welt 51–53: Ideen von Leander (13./18.10.2026), Figuren noch Platzhalter
            case 51: add(GummyBear, 20); keyCarrier(GummyBear); chests(10); break;
            case 52: add(ArmorRat, 21); keyCarrier(ArmorRat); chests(10); break;
            case 53: add(Scorpion, 22); keyCarrier(Scorpion); chests(11); break;
            // Welt 54-57: Ideen von Leander (19.10.2026), Figuren noch Platzhalter
            case 54: add(PuddingMonster, 20); keyCarrier(PuddingMonster); chests(10); break;
            case 55: add(NoodleMonster, 21); keyCarrier(NoodleMonster); chests(10); break;
            case 56: add(Bee, 22); keyCarrier(Bee); chests(10); break;
            case 57: add(Monkey, 22); keyCarrier(Monkey); chests(11); break;
            // Welt 58-65: Ideen von Leander (03.11.2026), Figuren noch Platzhalter
            case 58: add(Armadillo, 21); keyCarrier(Armadillo); chests(10); break;
            case 59: add(EchoBat, 22); keyCarrier(EchoBat); chests(10); break;
            case 60: add(Hamster, 21); keyCarrier(Hamster); chests(10); break;
            case 61: add(HoneyBear, 19); keyCarrier(HoneyBear); chests(10); break;
            case 62: add(SeahorseRider, 22); keyCarrier(SeahorseRider); chests(10); break;
            case 63: add(Mermaid, 21); keyCarrier(Mermaid); chests(10); break;
            case 64: add(Owl, 22); keyCarrier(Owl); chests(10); break;
            case 65: add(Beaver, 22); keyCarrier(Beaver); chests(11); break;
            // Advents-Welten 66-69: die Figuren baut je eigener Auftrag in js/advent-*.js
            case 66: add(GingerbreadMan, 22); keyCarrier(GingerbreadMan); chests(10); break;
            case 67: add(GlitterTree, 22); keyCarrier(GlitterTree); chests(10); break;
            case 68: add(Wichtel, 23); keyCarrier(Wichtel); chests(10); break;
            case 69: add(NastySanta, 22); keyCarrier(NastySanta); chests(11); break;
            // Welten 67 bis 75 (Plaetze 71 bis 79): Ideen von Leander und Claude (02.12.2026), Figuren noch
            // Platzhalter in js/flammenhof.js, js/koboldschlucht.js, js/monsterstadt.js, js/yetigipfel.js,
            // js/saurierklippen.js, js/geisterturnier.js, js/piratenbucht.js, js/spielzeugkiste.js,
            // js/riesengarten.js. Der Schluesseltraeger hat dort eine eigene Klasse.
            case 71: add(FlhHuhn, 22); keyCarrier(FlhGoldHuhn); chests(10); break;
            case 72: add(KbsKobold, 22); keyCarrier(KbsLaternenkobold); chests(10); break;
            case 73: add(MstMonster, 21); keyCarrier(MstDreiauge); chests(10); break;
            case 74: add(YtgYeti, 21); keyCarrier(YtgEiszapfenyeti); chests(10); break;
            case 75: add(SkfSaurier, 23); keyCarrier(SkfGoldflug); chests(10); break;
            case 76: add(GtrRitter, 22); keyCarrier(GtrSchwarzritter); chests(11); break;
            case 77: add(PbuSkelett, 22); keyCarrier(PbuDreispitz); chests(10); break;
            case 78: add(SzkMaus, 14); add(SzkSoldat, 9); keyCarrier(SzkGoldmaus); chests(10); break;
            case 79: add(RgtKaefer, 13); add(RgtAmeise, 10); keyCarrier(RgtGoldkaefer); chests(11); break;
        }
        this._applyDifficulty(schwerWelt || worldNum, diff);
    },

    // ── Sonderregel einer Tageswelt (js/tageswelten.js, Feld regel) ──
    // Angewandt auf die Gegner, die gerade ab Index `von` entstanden sind. Die Regeln, die den Spieler
    // betreffen (Münzen, Tempo, Nebel), stehen in _tagesweltAnfang, die Boss-Regel in _spawnBoss.
    _tagesweltRegel(daten, von) {
        const neu = this.enemies.slice(von).filter(e => !e.isBoss);
        if (!neu.length) return;
        const regel = String(daten.regel || '');
        if (regel === 'schnelle-gegner') {
            for (const e of neu) e.tempo = (e.tempo || 1) * GEGNER_TEMPO;
        } else if (regel === 'riesengegner') {
            for (const e of neu) {
                this._skaliereGegner(e, RIESEN_FAKTOR);
                e.maxHp = Math.max(1, Math.round((e.maxHp || 4) * 1.6));
                e.hp = e.maxHp;
            }
        } else if (regel === 'minigegner') {
            // jeder Gegner kommt ein zweites Mal dazu: gleiche Art, eigener freier Platz, gleiche Werte
            const mehr = [];
            for (const e of neu) {
                const k = this._spawnAt(e.constructor, 120);
                k.tempo = e.tempo; k.toughness = e.toughness;
                k.maxHp = e.maxHp; k.hp = e.hp;
                // Die Haertung (mehr Leben, FOE_TEMPO) tragt das Duplikat schon - ohne den Merker
                // wuerde der Nachlauf in update() sie ein zweites Mal draufrechnen.
                k._g1Hart = e._g1Hart; k._g1Leben = e._g1Leben;
                if (e.isKeyGhost) k.isKeyGhost = true;
                this._skaliereGegner(e, MINIGEGNER_FAKTOR);
                this._skaliereGegner(k, MINIGEGNER_FAKTOR);
                mehr.push(k);
            }
            for (const k of mehr) this.enemies.push(k);
        }
    },

    // Größe eines Gegners ändern (Riesen- und Minigegner): Kollision, Trefferkreis und die meisten
    // Figuren hängen an w und h, deshalb wirkt das auf alles zugleich.
    _skaliereGegner(e, faktor) {
        const cx = e.centerX(), cy = e.centerY();
        e.w = Math.max(6, Math.round(e.w * faktor));
        e.h = Math.max(6, Math.round(e.h * faktor));
        e.x = cx - e.w / 2;
        e.y = cy - e.h / 2;
    },

    // Boss mit Schild-Phase (Sonderregel): alle BOSS_SCHILD_RHYTHM Sekunden macht er sich
    // BOSS_SCHILD_DAUER Sekunden undurchdringlich – gut sichtbar an einem Ring um ihn herum.
    _bossSchild(boss) {
        boss.schildPhase = true;
        boss.schildTimer = 0;
        boss.schildRhythmus = BOSS_SCHILD_RHYTHM;
        const treffen = boss.takeDamage.bind(boss);
        boss.takeDamage = (menge, winkel, kraft) => {
            if (boss.schildTimer > 0) {
                FX.burst(boss.centerX(), boss.centerY(), ['#c9f2ff', '#ffffff'], 5, 90, 0.4, { kind: 'spark' });
                return;
            }
            return treffen(menge, winkel, kraft);
        };
        if (typeof boss.draw === 'function') {
            const malen = boss.draw.bind(boss);
            boss.draw = (ctx, camera) => {
                malen(ctx, camera);
                if (boss.schildTimer > 0 && !boss.dead) {
                    const p = camera.worldToScreen(boss.x, boss.y);
                    Art.ring(ctx, p.x + boss.w / 2, p.y + boss.h / 2,
                        Math.max(boss.w, boss.h) * 0.78, '#9fe4ff', 3.5);
                }
            };
        }
    },

    // Alle Gegner schwerer (Thomas, 20.10.2026): 1,5-mal Leben und 1,3-mal Tempo - auf JEDEM
    // Schwierigkeitsgrad. Schwer und Extrem rechnen wie früher darauf: zäher über den Schadensteiler
    // (bemessen an Marks Waffe dieser Welt, ein durchschnittlicher Gegner hält „treffer“ Treffer aus)
    // und ihr eigenes Tempo. Reihenfolge: erst die Zähigkeit am gebauten Leben bemessen, dann das Leben
    // erhöhen - sonst würde „Schwer“ durch das mehr Leben selbst wieder weicher.
    _applyDifficulty(worldNum, diff) {
        if (worldNum === 0) return;             // Training bleibt zum Lernen da
        const foes = this.enemies.filter(e => !e.isBoss);
        if (!foes.length) return;
        let tough = 1;
        if (diff.treffer) {
            const target = diff.treffer[worldNum <= 8 ? 0 : worldNum <= 16 ? 1 : 2];
            const dmg = (this.player.activeWeapon && this.player.activeWeapon.damage) || 3;
            const avgHp = foes.reduce((s, e) => s + (e.maxHp || 4), 0) / foes.length;
            tough = Math.max(1, (target - 0.5) * dmg / avgHp);
        }
        for (const e of foes) {
            if (tough > 1) e.toughness = tough;
            e.tempo = diff.tempo;               // Normal = 1, Schwer 1,5, Extrem 3
            this._harteGegner(e);               // darauf: mehr Leben und FOE_TEMPO
        }
    },

    // Ein normaler Gegner bekommt die zentralen Gegner-Werte: FOE_HP-mal Leben, FOE_TEMPO-mal Tempo
    // (für ihn läuft die Zeit schneller - Laufen, Angriffe und Abklingzeiten werden kürzer, gemessen am
    // e.speed käme das kaum an, viele Gegner bewegen sich über eigene Sprünge und Schritte).
    // Steht als eigener Schritt, damit auch Gegner, die erst im Kampf auftauchen (die Kinder der Bosse,
    // Gegner in Extra-Modi), dieselben Werte bekommen. Pro Gegner genau einmal.
    _harteGegner(e) {
        if (e._g1Hart) return;
        e._g1Hart = true;
        if (typeof e.maxHp === 'number' && e.maxHp > 0) {
            e.maxHp = Math.max(1, Math.round(e.maxHp * FOE_HP));
            e.hp = Math.max(1, Math.round((typeof e.hp === 'number' ? e.hp : e.maxHp) * FOE_HP));
        }
        e.tempo = (e.tempo || 1) * FOE_TEMPO;
        e._g1Leben = e.maxHp;
    },

    // Die Schlüsselträger der Welten 31–57 setzen ihr Leben im ersten Bild selbst auf einen festen
    // Wert (9 oder 10) und entgehen so der zentralen Rechnung. Wer das Leben nach dem ersten Bild
    // geändert hat, bekommt deshalb hier noch einmal das zentrale Gegner-Leben.
    _schluesselTraegerLeben(e) {
        if (e.isBoss || !e.isKeyGhost || e._g1Schluessel || typeof e._g1Leben !== 'number') return;
        e._g1Schluessel = true;
        // Nachgezogen wird nur, wenn die Welt-Datei das Leben im ersten Bild WIRKLICH selbst gesetzt
        // hat. Zwei Anzeichen: der Wert hat sich seit dem Bild vor dem Update geändert, oder die
        // Datei hat ihren eigenen Schalter _keyInit gesetzt (22 Welt-Dateien tun das in genau diesem
        // Block). Der Vergleich mit dem hochgerechneten Klassenleben (e._g1Leben) reicht nicht: bei
        // Klassenleben 6 und Schlüsselwert 9 fallen beide auf 9 (6 · 1,5), der Nachzug fiele aus.
        const hatDateiWert = e.maxHp !== e._g1VorBild || !!e._keyInit;
        if (typeof e._g1VorBild !== 'number' || !hatDateiWert) return;
        e.maxHp = Math.max(1, Math.round(e.maxHp * FOE_HP));
        e.hp = e.maxHp;
    },

    // Takt eines Gegners: Grundtempo (BOSS_TEMPO bei Bossen, Schwierigkeits-Tempo bei normalen
    // Gegnern) mal eine Verlangsamung. Bei Bossen kommt die Rücksicht aufs Kind dazu:
    // - eine Schwindel-Pause bleibt so lang, wie sie vor dem neuen Angriffstempo war,
    // - eine Ansage (Vorwarnung) dauert immer mindestens BOSS_TELL_MIN Sekunden echte Zeit,
    //   damit Leander noch ausweichen kann.
    _tempoScale(enemy) {
        let tempo = enemy.tempo || 1;
        if (enemy.slowTimer > 0) tempo *= (enemy.slowFactor || 1);
        if (!enemy.isBoss) return tempo;
        const zustand = String(enemy.state || enemy.mode || '');
        // Angesetzte Zeit des Zustands: die neuen Bosse führen stateDur (von ihrem _set gesetzt).
        // Die alten Bosse der Dateien entities.js/entities2.js kennen nur ihren Zustandszähler
        // stateT, der im Bild des Wechsels noch die volle Länge zeigt. Wer stateDur führt, bekommt
        // stateT nie als Ansatz - bei denen ist der Zähler kein Zustandszähler.
        const zaehler = typeof enemy.stateT === 'number' ? enemy.stateT : 0;
        const kennt = 'stateDur' in enemy;
        if (zustand !== enemy._g1Zustand) {
            enemy._g1Zustand = zustand;
            const angesetzt = typeof enemy.stateDur === 'number' ? enemy.stateDur : 0;
            enemy._g1Ansage = angesetzt > 0 ? angesetzt : (kennt ? 0 : zaehler);
        } else if (!kennt && zaehler > enemy._g1Ansage) {
            enemy._g1Ansage = zaehler;      // derselbe Zustand wurde mit neuer Länge angesetzt
        }
        if (BOSS_DIZZY_STATE.test(zustand)) return Math.max(1, tempo / BOSS_HASTE);
        if (enemy._g1Ansage > 0 && BOSS_TELL_STATE.test(zustand))
            return Math.min(tempo, enemy._g1Ansage / BOSS_TELL_MIN);
        return tempo;
    },

    // Haelt einen Boss Bilder lang an, wenn seine Ansage (Vorwarnung) sonst keine
    // BOSS_TELL_MIN Sekunden echte Zeit zu sehen waere. Bei 3-mal Angriffstempo waere eine
    // kurze oder abgebrochene Vorwarnung nach 0,1 s weg - fuer Kinder zu schnell zum Ausweichen.
    // Massstab ist der eigene Zustandszaehler des Bosses: `stateT` steigt mit der angesetzten
    // Zeit in `_set(...)` ein und laeuft in seinem Update auf 0 herunter. Reicht diese Restzeit
    // bei seinem Tempo - das durch das Clamping in `_tempoScale()` auf hoechstens
    // `angesetzte Zeit / BOSS_TELL_MIN` eingebremst ist - bis zur Untergrenze, bleibt der Boss
    // in Ruhe; sonst wird er angehalten, spaetestens jedoch nach BOSS_TELL_MIN echten Bildern,
    // damit in einem Halt nichts haengen bleiben kann.
    // Hochzaehlende Zaehler (js/butterfly.js im Zustand `rain`, js/thunder.js bei `salve` und
    // `rings`) koennen nicht in diesen Zweig geraten: keiner dieser Zustandsnamen ist eine
    // Ansage, kein Name passt zu `BOSS_TELL_STATE`. Reicht die abgelesene Restzeit nicht bis zur
    // Untergrenze, oder fuehrt der Boss gar keinen Zustandszaehler (Riesenfuchs `aim` in Welt 42,
    // Steinwoelf `windup` in Welt 15 - beide steuern ihre Ansage ueber einen eigenen Fortschritt),
    // wird angehalten: hoechstens eine Untergrenze lang. Damit wird auch eine zu kurz angesetzte
    // Ansage (der Ansturm des Clowns: 0,33 s) auf die Untergrenze gedehnt, statt sie durchzuwinken.
    // Im Halt steht auch der Beruehrungsschaden des Bosses aus (main.js-Kontaktschaden nach dem
    // `continue`): steht ein Kind im festgehaltenen Boss, bekommt es in dieser Zeit keinen
    // Treffer - gewollt, die Ansage soll ausweichbar bleiben.
    _g1TellHold(enemy, dt) {
        const zustand = String(enemy.state || enemy.mode || '');
        if (!BOSS_TELL_STATE.test(zustand)) { enemy._g1TellZeit = 0; return false; }
        const zustandswechsler = zustand !== enemy._g1TellZustand;
        if (zustandswechsler) {                             // neue Ansage: von vorn zaehlen
            enemy._g1TellZustand = zustand;
            enemy._g1TellZeit = 0;
            enemy._g1TellZaehler = false;
        }
        enemy._g1TellZeit += dt;
        if (enemy._g1TellZeit >= BOSS_TELL_MIN) return false;   // lang genug sichtbar - vorbei
        const rest = typeof enemy.stateT === 'number' ? enemy.stateT : -1;
        const lesbar = rest > 0;
        if (lesbar) {
            // Tempo, mit dem der Boss gleich wirklich laeuft (`_tempoScale()` klemmt es bei
            // Ansagen auf `angesetzte Zeit / BOSS_TELL_MIN` ein) - daraus die echten Sekunden,
            // die der Boss in dieser Ansage noch vor sich hat
            const angesetzte = typeof enemy.stateDur === 'number' && enemy.stateDur > 0 ? enemy.stateDur : 0;
            const takt = Math.min(enemy.tempo || 1, angesetzte > 0 ? angesetzte / BOSS_TELL_MIN : Infinity);
            // ein Bild Toleranz: der Zaehler des Bosses laeuft auf einem Bildrand ab, das Bild
            // selbst wird nicht mehr mitgezaehlt - ohne die Toleranz waere eine angesetzte Zeit
            // knapp an der Untergrenze (Welt 46: 0,33 s) sichtbar 0,30 s
            if (rest / Math.max(0.05, takt) >= BOSS_TELL_MIN - enemy._g1TellZeit - dt) return false;
        }
        // Kein lesbarer Zaehler, oder die abgelesene Restzeit reicht bei seinem Tempo nicht bis
        // zur Untergrenze: angehalten. Ein Halt nach einer *Zaehler*-Freigabe waere ein Hin und
        // Her (der Halt friert genau den Zaehler ein, der die Freigabe gegeben hat) - so kurz
        // nach der Freigabe ist die Restzeit aber gerade nicht lesbar. Darum gilt der Halt nur,
        // solange es diese Freigabe nicht gab: die Lesbarkeit wird fuer die ganze Ansage
        // festgehalten (`_g1TellZaehler`), weil ein Boss, der gar keinen Zustandszaehler fuehrt
        // (Riesenfuchs `aim`, Steinwoelf `windup` in Welt 15), nie eine bekommen kann. Diese
        // Bosse werden bis zur Untergrenze angehalten - laengstens eine Untergrenze lang, damit
        // in einem Halt nichts haengen bleiben kann.
        if (!zustandswechsler && lesbar) enemy._g1TellZaehler = true;   // nur ein zahlender Zaehler
        if (enemy._g1TellZaehler && !lesbar) return false;      // vom Zaehler freigegeben
        return true;
    },

    _spawnBoss() {
        this.bossActive = true;
        this.bossIntroTime = 0;
        this.setState('BOSS_INTRO');
        Sound.bossIntro();
        this.vibrate(200);
        const bosses = {
            1: BossGhost, 2: BossGhostChick, 3: BossSlime, 4: BossKnightBat, 5: BossMushroomGiant,
            6: BossMosquito, 7: BossSnowEagle, 8: BossFirePhoenix, 9: BossShadowMaster, 10: BossFruitKing,
            11: BossGhostChick, 12: BossKnightBat, 13: BossSkeletonRider, 14: BossHydra, 15: BossStoneDemon,
            16: BossFruitGiant, 17: BossStingRex, 18: BossTimeSphere, 19: BossShadowCrocodile,
            20: BossFootball, 21: BossScrapRaccoon, 22: BossGiantZombie, 23: BossTripleButterfly,
            24: BossDragonFather, 25: BossGiantWerewolf, 26: BossSwordAngel, 27: BossTripleMummy,
            28: BossPigQueen, 29: BossThunderBall, 30: BossOldWitch,
            31: BossGiantBunny, 32: BossFourArmDevil, 33: BossAlienShip, 34: BossGiantSpider, 35: BossTripleToad,
            36: BossGiantDwarf, 37: BossGiantTree, 38: BossFireGolem, 39: BossPumpkinFather, 40: BossGiantCrab,
            41: BossGiantEagle, 42: BossGiantFox, 43: BossGiantPorcupine, 44: BossGiantGorilla,
            45: BossGiantPeacock, 46: BossGiantClown, 47: BossGiantPanda, 48: BossGiantUnicorn,
            49: BossGiantVampire, 50: BossGiantSnowman,
            51: BossGiantGummyBear, 52: BossGiantRat, 53: BossGiantScorpion,
            54: BossGiantPudding, 55: BossGiantNoodle, 56: BossBeeQueen, 57: BossGiantMonkey,
            58: BossGiantArmadillo, 59: BossBatMother, 60: BossGiantHamster, 61: BossGrizzly,
            62: BossSeaDragon, 63: BossMermaidQueen, 64: BossGreatOwl, 65: BossBeaverEngineer,
            66: BossCrumbKing, 67: BossTopStarTree, 68: BossHeadWichtel, 69: BossSledKingFrost,
            // Welten 67 bis 75 (Plaetze 71 bis 79): die Platzhalter-Bosse erben das Angriffsschema des
            // Bosses, der am besten zu ihrem Aussehen passt (gebaut in js/flammenhof.js bis js/riesengarten.js).
            71: FlhGlutbello, 72: KbsRiesenkobold, 73: MstRiesenmonster, 74: YtgRiesenyeti,
            75: SkfRiesensaurier, 76: GtrRiesenritter, 77: PbuKapitaenKrake, 78: SzkBoing,
            79: RgtZangenkoenig,
        };
        // Welt 11/12 bekommen eigene Boss-Varianten (Pixel-Roboter, Sternen-Ritter), falls vorhanden
        if (typeof BossPixelRobot !== 'undefined') bosses[11] = BossPixelRobot;
        if (typeof BossStarKnight !== 'undefined') bosses[12] = BossStarKnight;
        // Tageswelt: ihr Boss ist der Boss der Welt aus bossVon (deren Aussehen er geerbt hat) – unter
        // dem neuen Namen, der in ihren Daten steht.
        const tages = typeof tagesweltZu === 'function' ? tagesweltZu(this.currentWorld) : null;
        const bossPlatz = tages ? weltMitTheme(tages.bossVon) : this.currentWorld;
        const K = bosses[bossPlatz] || BossGhost;
        const boss = new K(this.world.bossSpawn.x, this.world.bossSpawn.y);
        boss.isBoss = true;
        if (this.currentWorld === 11) { boss.hp = 55; boss.maxHp = 55; }
        if (this.currentWorld === 12) { boss.hp = 65; boss.maxHp = 65; }
        if (!bosses[bossPlatz]) { boss.hp = 50; boss.maxHp = 50; }
        bossStarke(boss);           // 3,2-mal Leben, 1,4-mal zäher, Angriffe 3-mal so oft
        // Tageswelt mit der Regel „boss-schild": derselbe Boss, aber mit undurchdringlichen Phasen
        if (this.tagesweltRegel === 'boss-schild') this._bossSchild(boss);
        this.enemies.push(boss);
    },

    _onBossDefeated() {
        this.bossDefeated = true;
        Music.stop();
        // Bei einem laufenden Modus gibt es NIE eine Welt-Belohnung und NIE eine
        // Freischaltung - sonst wäre ein Modus mit Tempo- und Herzernst ein billigerer
        // Weg durchs Spiel. Hat er onWorldClear, übernimmt er; sonst endet die Runde.
        if (this.activeMode && typeof Modes !== 'undefined') {
            if (!Modes.bossBesiegt()) Modes.finish({ text: 'Runde geschafft.' });
            return;
        }
        // Boss-Ton, Vibration und Wackeln kamen schon zu Beginn des Stillstands

        // Advents-Welten schalten nichts frei: sie haengen hinter der letzten normalen Welt und sind nur
        // ueber den Advents-Knopf erreichbar. Wer frueh in 66 siegt, darf nicht die ganze Kette offen haben.
        if (!istAdventWelt(this.currentWorld)) {
            // wer Welt 65 schafft, bekommt die erste Tageswelt frei (Platz 70), nie einen Advents-Platz
            this.maxWorldUnlocked = Math.min(LAST_WORLD,
                Math.max(this.maxWorldUnlocked, naechsteNormaleWelt(this.currentWorld)));
        }
        Sound.worldClear();

        const reward = this._claimWorldReward(this.currentWorld);
        if (reward) {
            if (reward.coins) this.coins += reward.coins;
            if (reward.jewels) this.jewels += reward.jewels;
        }
        this.lastReward = reward;

        const unlocks = {
            2: ['unlockedRanged', 'Baseball-Werfer! ⚾'],
            3: ['unlockedAuto', 'Das Auto! 🚗'],
            4: ['unlockedCrown', 'Goldene Krone! 👑'],
            9: ['unlockedShadowCaster', 'Schatten-Werfer! 🌈'],
            10: ['unlockedFruitUpgrades', 'Obst-Upgrades! 🍊'],
            11: ['unlockedGamerPistol', 'Gamer-Pistole! 🔫'],
            13: ['unlockedBoneBat', 'Knochen-Upgrade! 🦴'],
            14: ['unlockedSnakeCompanion', 'Schlangen-Freund! 🐍'],
            15: ['unlockedPetrifyStone', 'Stein-Gift! 🪨'],
            // Welt 45–50: Merker und Text, die Wirkung baut ein spaeterer Auftrag
            45: ['unlockedLaserBalls', 'Baseball-Laserkugeln! ⚾'],
            46: ['unlockedBoomBall', 'Knallball! 💥'],
            47: ['unlockedPandaFriend', 'Panda-Freund! 🐼'],
            48: ['unlockedIceBall', 'Eisball! ❄️'],
            49: ['unlockedShadowCloud', 'Schattenwolke! 🌑'],
            50: ['unlockedIceHammer', 'Eishammer! 🔨'],
            // Welt 51–53: Merker und Text, die Wirkung baut ein spaeterer Auftrag
            51: ['unlockedStickyBall', 'Klebeball! 🍬'],
            52: ['unlockedDoubleHammer', 'Doppelhammer! 🔨'],
            53: ['unlockedPoisonSpit', 'Giftspucke! 🦂'],
            54: ['unlockedRubberHammer', 'Gummihammer! 🪀'],
            55: ['unlockedVineBind', 'Rankenfessel! 🌿'],
            56: ['unlockedPoisonBlooms', 'Giftblüten! 🌸'],
            57: ['unlockedCoconutTube', 'Kokosnuss-Rohr! 🥥'],
            // Welt 58-65: Merker und Text, die Wirkung baut ein Folgeauftrag
            58: ['unlockedArmadilloRoll', 'Panzerrolle! 🟤'],
            59: ['unlockedSonicBall', 'Schallball! 🔊'],
            60: ['unlockedHamsterSprint', 'Hamsterrad-Sprint! 💨'],
            61: ['unlockedBearStrength', 'Bärenkraft! 💪'],
            62: ['unlockedWaterJet', 'Wasserstrahl! 💦'],
            63: ['unlockedBubbleBall', 'Blubberball! 🫧'],
            64: ['unlockedFeatherWhirl', 'Feder-Wirbel! 🪶'],
            65: ['unlockedWoodShield', 'Holzschild! 🛡️'],
            // Welten 66-69 (Advent): Merker und Text, die Wirkung bauen die Advents-Upgrades
            66: ['unlockedBaubleThrower', 'Weihnachtskugel-Werfer! 🎄'],
            67: ['unlockedFirBeater', 'Tannenbaum-Schläger! 🌲'],
            68: ['unlockedConfettiHammer', 'Konfetti-Hammer! 🎉'],
            69: ['unlockedLightChainTail', 'Lichterketten-Schwanz! 💡'],
        };
        const u = unlocks[this.currentWorld];
        this.lastUnlockText = '';
        this.lastHowTo = '';
        if (u) {
            if (!this[u[0]]) {
                this.lastUnlockText = u[1];
                this.lastHowTo = this._howTo(this.currentWorld);
            }
            this[u[0]] = true;
        }
        // Ersatz für ein schon gekauftes Welt-Extra: die Endseite zeigt den Ersatz, nicht die Freischaltung.
        if (reward && reward.schonUpgrade) {
            this.lastUnlockText = 'Hast du schon: dafür 💎 ' + reward.schonUpgrade.juwelen;
            this.lastHowTo = '';
        }
        if (reward && (reward.star || reward.starPack)) this.lastHowTo = 'Löse Böse Sterne im Shop ein – sie zahlen besonders viel aus!';
        if (!this.lastUnlockText && reward) {
            if (reward.star || reward.starPack) this.lastUnlockText = UI._rewardText(reward) + ' 😈';
            else if (this.currentWorld === 6) this.lastUnlockText = 'Juri hilft dir bald! 🧒';
            else if (this.currentWorld === 7) this.lastUnlockText = 'Das Schatten-Krokodil hilft dir bald! 🐊';
        }

        // Sieg in einer Advents-Welt: der Advents-Teil (js/advent.js, entsteht in einem anderen Auftrag)
        // merkt den Sieg, gibt das Geschenk und liefert den Text für die Endseite. Ohne diesen Teil –
        // und bei jedem Fehler darin – bleibt die Endseite genau so wie heute.
        this.lastAdventText = '';
        if (istAdventWelt(this.currentWorld) && typeof Advent !== 'undefined'
            && typeof Advent.weltGeschafft === 'function') {
            try { this.lastAdventText = String(Advent.weltGeschafft(this.currentWorld) || ''); }
            catch (err) { this.lastAdventText = ''; }
        }

        this.save();
        FX.confetti(this.player.x + this.player.w / 2, this.player.y, 60);
        // Kurz den Sieg genießen, dann Ergebnis zeigen
        this._resultDelay = 1.2;
        // Nach Welt 65 (SIEG_WELT) endet das Spiel wie bisher. Eine Advents-Welt endet NIE als Sieg des
        // ganzen Spiels: auch nach Platz 69 kommt Ende WORLD_CLEAR, die Endseite zeigt „Weiter“ zum
        // Advents-Teil (ADVENT-SPEZ Abschnitt 5). Eine Tageswelt endet wie jede andere Welt: geschafft.
        this._resultState = (!istAdventWelt(this.currentWorld) && this.currentWorld === SIEG_WELT)
            ? 'WIN' : 'WORLD_CLEAR';
    },

    // Kurze Erklärung zur neuen Fähigkeit, passend zum Eingabegerät
    _howTo(world) {
        const touch = Input.lastInput === 'touch' || Input.isMobile;
        const t = {
            2: touch ? 'Rechts ziehen = zielen und werfen. Mit der Waffen-Taste oben rechts wechselst du zum Schläger.'
                : 'Maus zielt, Klick wirft. Mit Q wechselst du zum Schläger.',
            3: (touch ? 'Tipp auf die 🚗-Taste' : 'Drück E') + ': 15 Sekunden durch Wände fahren und unverwundbar sein. Danach lädt es sich mit 5 besiegten Gegnern wieder auf.',
            4: 'Jede Welt startest du jetzt mit 15 Sekunden Schutzschild.',
            9: 'Dein Werfer macht jetzt mehr Schaden.',
            10: 'Deine Treffer lassen Orangen explodieren, Juri und das Krokodil kämpfen mit Obst.',
            11: 'Noch mehr Schaden mit Pixel-Strahlen!',
            13: 'Dein Schläger haut jetzt kräftiger zu.',
            14: 'Eine kleine Schlange auf deiner Schulter spuckt Gift auf Gegner.',
            15: 'Deine Würfe versteinern Gegner manchmal für einen Moment.',
        };
        return t[world] || '';
    },

    _advanceToNextWorld() {
        // „WEITER“ folgt der normalen Weltkette und überspringt die Adventsplätze 66 bis 69.
        // Aus einer Advents-Welt fuehrt er in die Weltauswahl - die Tageswelt ist nicht sein Naechstes.
        if (istAdventWelt(this.currentWorld)) { this.openWorldSelect(); return; }
        const next = naechsteNormaleWelt(this.currentWorld);
        if (next !== this.currentWorld && next <= Math.max(1, this.maxWorldUnlocked)) this.startWorld(next);
        else this.openWorldSelect();
    },

    // ── Spielschleife ──
    gameLoop(timestamp) {
        const rawMs = timestamp - this.lastTime;
        this.lastTime = timestamp;
        // Bildschirm mit anderer Pixeldichte (z. B. Fenster auf anderen Monitor gezogen)
        if (window.devicePixelRatio !== this._lastDpr) {
            this._lastDpr = window.devicePixelRatio;
            this.resize();
        }
        const t0 = performance.now();
        this._frame(rawMs);
        if (rawMs > 0 && rawMs < 250) this._trackPerformance(rawMs, performance.now() - t0);
        requestAnimationFrame(t => this.gameLoop(t));
    },

    // Für Tests: n Bilder simulieren, ohne auf requestAnimationFrame zu warten.
    debugStep(n = 1, ms = 1000 / 60, draw = false) {
        const r = this.render;
        if (!draw) this.render = () => {};
        try {
            for (let i = 0; i < n; i++) this._frame(ms);
        } finally {
            this.render = r;
        }
    },

    _frame(rawMs) {
        let dt = this.paused ? 0 : Math.min(rawMs / 1000, 0.05);
        if (this.hitstopTimer > 0 && dt > 0) {
            this.hitstopTimer -= dt;
            dt *= 0.12;
        }
        Art.time += dt;
        FX.update(dt);
        HUD.update(dt);
        if (this.titleSpin > 0) this.titleSpin = Math.max(0, this.titleSpin - rawMs / 900);

        if (this.fadeDir !== 0) {
            this.fadeAlpha += this.fadeDir * Math.min(rawMs / 1000, 0.05) * 3;
            if (this.fadeDir === 1 && this.fadeAlpha >= 1) {
                this.fadeAlpha = 1;
                this.fadeDir = 0;
                if (this.fadeCallback) this.fadeCallback();
            } else if (this.fadeDir === -1 && this.fadeAlpha <= 0) {
                this.fadeAlpha = 0;
                this.fadeDir = 0;
            }
        }

        if (this.paused) {
            if (Input.pausePressed) this.pause(false);
            Input.postUpdate();
        } else {
            try {
                this.update(dt);
            } catch (err) {
                // Ein unerwarteter Fehler darf das Spiel nicht einfrieren.
                Input.postUpdate();
                if (!this._updateErrorShown) {
                    this._updateErrorShown = true;
                    console.error('Spielfehler:', err);
                }
            }
        }
        // In der Pause reicht ein einziges Bild (spart Akku)
        if (this.paused && this._pausedFrameDrawn) return;
        this._pausedFrameDrawn = this.paused;
        try {
            this.render();
        } catch (err) {
            if (!this._renderErrorShown) {
                this._renderErrorShown = true;
                console.error('Zeichenfehler:', err);
            }
            this.ctx.setTransform(1, 0, 0, 1, 0, 0);
        }
    },

    update(dt) {
        const playerScreenPos = this.player && this.camera
            ? this.camera.worldToScreen(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2)
            : null;
        Input.update(dt, playerScreenPos);

        // Menüs: nur Tastatur-Kürzel, Rest läuft über die Oberfläche
        if (['TITLE', 'WORLD_SELECT', 'EXTRA_MENU', 'SHOP'].includes(this.state)) {
            if (this.state === 'TITLE' && Input.keyPressed('Enter')) this.openWorldSelect();
            if (this.state === 'TITLE' && Input.keyPressed('ArrowRight')) UI.titleTurn(1);
            if (this.state === 'TITLE' && Input.keyPressed('ArrowLeft')) UI.titleTurn(-1);
            // Beim Bösen Stern, am Glücksrad und beim Geschenk gibt es kein Zurück (Wunsch von Leander), auch nicht per Escape –
            // am Rad führt der einzige Weg nach dem Gewinn über „Weiter" zurück in den Shop, beim Geschenk ebenso
            else if (this.state !== 'TITLE' && Input.keyPressed('Escape') && UI.current !== 'star'
                && UI.current !== 'rad' && UI.current !== 'geschenk') this.returnToTitle();
            if (this.state === 'TITLE' && Input.keyPressed('KeyF')) this.enterFullscreen();
            Input.postUpdate();
            return;
        }
        // Ergebnis-Bildschirme: erst nach einer halben Sekunde auf Tasten reagieren
        const settled = performance.now() - (this._stateSince || 0) > 500;
        if (this.state === 'GAME_OVER') {
            // Enter startet, was gerade lief: einen Modus neu, sonst die nackte Welt
            if (settled && Input.keyPressed('Enter')) {
                if (this.activeMode && typeof Modes !== 'undefined') Modes.neuStarten();
                else this.startWorld(this.currentWorld);
            }
            Input.postUpdate();
            return;
        }
        if (this.state === 'MODE_RESULT') {
            // Ergebnisseite eines Extra-Modus: die Welt läuft nicht weiter, die Knöpfe kommen aus js/modes.js
            if (settled && Input.keyPressed('Enter')) Modes.neuStarten();
            else if (settled && Input.keyPressed('Escape')) Modes.insMenue();
            this._updateAmbientOnly(dt);
            Input.postUpdate();
            return;
        }
        if (this.state === 'WORLD_CLEAR' || this.state === 'WIN') {
            if (settled && Input.keyPressed('Enter')) this._advanceToNextWorld();
            this._updateAmbientOnly(dt);
            Input.postUpdate();
            return;
        }
        if (Input.pausePressed) {
            this.pause(true);
            Input.postUpdate();
            return;
        }
        if (this.state === 'BOSS_INTRO') {
            this.bossIntroTime += dt;
            if (this.bossIntroTime >= 2.2) this.setState('PLAYING');
            this._updateAmbientOnly(dt);
            Input.postUpdate();
            return;
        }

        // ── Spielen ──

        // Start-Countdown: bis zum „GO!“ steht alles still – Gegner, Geschosse, Weltzeit und Boss-Zeit
        // laufen nicht und Mark lässt sich nicht steuern. Gezeichnet wird die Welt schon. Pausieren hält
        // auch den Countdown an (er läuft nur in update, und das läuft in der Pause nicht).
        if (this.countdown > 0) {
            this.countdown -= dt;
            if (this.countdown <= 0) { this.countdown = 0; this.goTime = GO_SEKUNDEN; }
            this._updateAmbientOnly(dt);
            Input.postUpdate();
            return;
        }
        if (this.goTime > 0) this.goTime = Math.max(0, this.goTime - dt);

        // Boss mit Schild-Phase (Tageswelt-Regel): alle paar Sekunden wird er undurchdringlich
        if (this.bossActive && !this.bossDefeated) {
            const bSchild = this.enemies.find(e => e.isBoss && !e.dead && e.schildPhase);
            if (bSchild) {
                bSchild.schildRhythmus -= dt;
                if (bSchild.schildRhythmus <= 0) {
                    bSchild.schildRhythmus = BOSS_SCHILD_RHYTHM;
                    bSchild.schildTimer = BOSS_SCHILD_DAUER;
                }
                if (bSchild.schildTimer > 0) bSchild.schildTimer -= dt;
            }
        }

        // Boss besiegt: epischer Stillstand – alles hält an, Mark ist sicher, dann Explosion
        if (this.bossActive && !this.bossDefeated && !this.epicFreezeActive) {
            const boss = this.enemies.find(e => e.isBoss);
            if (boss && boss.dead) {
                this.epicFreezeActive = true;
                this.epicFreezeTimer = 1.6;
                this.epicFreezeBoss = boss;
                if (this.player.dead) {
                    // Gleichzeitig besiegt? Der Sieg zählt – Mark steht wieder auf.
                    this.player.dead = false;
                    this.player.hp = Math.max(4, this.player.hp);
                }
                this.player.iFrames = Math.max(this.player.iFrames, 3);
                this.projectiles = this.projectiles.filter(p => p.owner === 'player');
                Sound.bossDeath();
                this.camera.shake(10, 0.6);
                FX.screenFlash('#ffffff', 0.6);
                this.vibrate(400);
            }
        }
        if (this.epicFreezeActive) {
            this.epicFreezeTimer -= dt;
            // Boss bleibt eingefroren stehen und flackert weiß
            if (this.epicFreezeBoss) this.epicFreezeBoss.hitFlash = Math.floor(this.epicFreezeTimer * 9) % 2 ? 0.1 : 0;
            if (Math.random() < dt * 8 && this.epicFreezeBoss) {
                const b = this.epicFreezeBoss;
                FX.burst(b.x + Math.random() * b.w, b.y + Math.random() * b.h, ['#ffd23f', '#ffffff'], 6, 120, 0.4, { kind: 'spark' });
            }
            for (const p of this.particles) p.update(dt);
            compactInPlace(this.particles, KEEP_ALIVE);
            if (this.epicFreezeTimer <= 0) {
                this.epicFreezeActive = false;
                if (this.epicFreezeBoss) {
                    const bc = this.epicFreezeBoss.center();
                    FX.burst(bc.x, bc.y, ['#ffd23f', '#ff9f1c', '#ff4d6d', '#ffffff'], 36, 280, 1.1);
                    FX.ring(bc.x, bc.y, '#fff6a8', 160, 0.7, 6);
                    FX.screenFlash('#fff6a8', 0.5);
                    for (let i = 0; i < 12; i++) this._dropCoin(bc.x, bc.y, 5, true);
                    this.epicFreezeBoss.deathTimer = 0;
                }
                this._onBossDefeated();
            }
            this._updateCamera(dt);
            Input.postUpdate();
            return;
        }

        this.levelTime = (this.levelTime || 0) + dt;
        this.world.update(dt);
        this._updateAssist();
        this.player.update(dt, this.world);
        // onUpdate-Haken (Upgrade-Gerüst, js/upgrades.js): je ein Takt für Mark und die Runde
        if (typeof dispatchHooks === 'function') {
            if (this.player.hooks) dispatchHooks(this.player, 'onUpdate', [dt]);
            if (this.roundHooks) dispatchHooks(null, 'onUpdate', [dt]);
        }
        // Extra-Modus (js/modes.js): Uhr, Wellen und der update-Haken des Modus
        if (this.activeMode && typeof Modes !== 'undefined') Modes.takt(dt);
        if (this.player.autoActive) this._crashWalls();
        if (this.player.dodging && !this._wasDodging) {
            FX.burst(this.player.x + this.player.w / 2, this.player.y + this.player.h - 2, 'rgba(230,240,255,0.9)', 6, 60, 0.4, { kind: 'smoke', size: 4 });
            // onDodge (Upgrade-Gerüst): genau einmal beim Start des Ausweichens
            if (typeof dispatchHooks === 'function' && this.player.hooks) dispatchHooks(this.player, 'onDodge', []);
        }
        this._wasDodging = this.player.dodging;

        for (const c of this.companions) {
            c.update(dt, this.world, this.player, this.enemies);
            // onUpdate-Haken der Begleiter (Juri, Krokodil, Panda - js/upgrades.js)
            if (typeof dispatchHooks === 'function' && c.hooks) dispatchHooks(c, 'onUpdate', [dt]);
        }
        // Zeitweilige Helfer (spawnHelper aus js/upgrades.js): der Zähler läuft pro Bild ab,
        // ist er durch, verschwindet der Helfer von allein. Echte Begleiter sind ohne Zähler.
        for (let i = this.companions.length - 1; i >= 0; i--) {
            const c = this.companions[i];
            if (c.helperTimer === undefined) continue;
            c.helperTimer -= dt;
            if (c.helperTimer <= 0) this.companions.splice(i, 1);
        }
        for (const prop of this.props) prop.update(dt, this.world, this.player, this.enemies);

        // Tod des Spielers (nach dem Bosssieg zählt er nicht mehr)
        if (this.player.dead && this.player.deathTimer <= 0 && this.state === 'PLAYING' && !this.bossDefeated) {
            Sound.gameOver();
            this.vibrate(300);
            this.save();
            // Ein Modus mit eigenem onPlayerDeath zeigt seine eigene Ergebnis-Seite
            if (!(this.activeMode && typeof Modes !== 'undefined' && Modes.spielerGestorben())) this.setState('GAME_OVER');
            Input.postUpdate();
            return;
        }

        // Schattenwolken (Belohnung des Schattenkrokodils) zuerst: die Gegner-Schleife gleich
        // braucht ihren aktuellen Zustand, und Bosse finden Mark nach 1,5 Sekunden zurück.
        if (this.shadowClouds.length) compactInPlace(this.shadowClouds, c => c.update(dt));

        // Gegner
        const playerBush = this.world.isBush(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2);
        for (const enemy of this.enemies) {
            if (enemy.hitFlash > 0) enemy.hitFlash -= dt;
            if (enemy.dead) {
                enemy.deathTimer -= dt;
                if (!enemy._deathFxDone) this._onEnemyDeathFx(enemy);
                continue;
            }
            // Alles schwerer: Gegner, die erst im Kampf auftauchen (die Kinder der Bosse, Gegner in
            // Extra-Modi), bekommen die zentralen Werte spätestens in ihrem ersten Bild.
            if (!enemy.isBoss && !enemy._g1Hart && this.currentWorld !== 0) this._harteGegner(enemy);
            // Versteinert (Stein-Gift Welt 15), eingefroren (Eisball, Eishammer) oder im Busch
            // versteckt: wartet, bleibt aber verwundbar
            const frozen = enemy.stoneTimer > 0 || enemy.freezeTimer > 0;
            if (enemy.stoneTimer > 0) enemy.stoneTimer -= dt;
            if (enemy.freezeTimer > 0) enemy.freezeTimer -= dt;
            if (enemy.freezeCooldown > 0) enemy.freezeCooldown -= dt;
            // slowEnemy (Helfer aus js/upgrades.js): zeitweise langsam - der Takt wird gedrosselt,
            // Schutzzeiten (iFrames) laufen weiter in echter Zeit (baseUpdate teilt durch `tempo`).
            if (enemy.slowTimer > 0) {
                enemy.slowTimer -= dt;
                if (enemy.slowTimer <= 0) enemy.slowFactor = 1;
            }
            const enemyBush = this.world.isBush(enemy.centerX(), enemy.centerY());
            const tempoScale = this._tempoScale(enemy);
            // Ansage-Nachhalt (nur Bosse): ein Zustandwechsel mitten in der Vorwarnung wird
            // zurueckgehalten, bis die Vorwarnung BOSS_TELL_MIN Sekunden echt sichtbar war.
            const tellHold = !!(enemy.isBoss && !enemy.dead && this._g1TellHold(enemy, dt));
            if (frozen || tellHold || (enemyBush && !playerBush && !enemy.isBoss)) {
                if (enemy.iFrames > 0) enemy.iFrames -= dt;
                continue;
            }
            // Alle Gegner bekommen die Geschoss-Liste. Früher bekamen Bosse die Partikel-Liste –
            // Bosse aus Welt 5–8 legten ihre Geschosse dort ab, was das Spiel abstürzen ließ.
            // tempo: Bosse BOSS_TEMPO, normale Gegner je nach Schwierigkeit (für sie läuft die Zeit schneller)
            // Steht Mark in einer Schattenwolke, erhält er statt Mark ein Ersatzziel (zielen und folgen).
            enemy._tempoEff = tempoScale;
            if (enemy.isKeyGhost && !enemy._g1Schluessel) enemy._g1VorBild = enemy.maxHp;   // vor dem ersten Bild
            enemy.update(dt * tempoScale, this.world, this._aimTarget(enemy), this.enemies, this.projectiles);
            if (enemy.isKeyGhost && !enemy._g1Schluessel && this.currentWorld !== 0) this._schluesselTraegerLeben(enemy);

            // Berührungsschaden
            if (!enemy.dead && enemy.contactDamage && !this.player.dead &&
                rectOverlap(this.player, enemy)) {
                const angle = angleBetween(
                    { x: enemy.centerX(), y: enemy.centerY() },
                    { x: this.player.x + this.player.w / 2, y: this.player.y + this.player.h / 2 }
                );
                this._hurtPlayer(enemy.damage, angle, 150);
            }
        }

        // Sicherheitsnetz im Bosskampf: Boss und Mark bleiben im Boss-Raum, niemand steckt in einer Wand
        if (this.bossActive && !this.bossDefeated) {
            const room = this._bossRoomRect();
            for (const e of this.enemies) {
                if (!e.isBoss || e.dead) continue;
                e.x = clamp(e.x, room.x, Math.max(room.x, room.x + room.w - e.w));
                e.y = clamp(e.y, room.y, Math.max(room.y, room.y + room.h - e.h));
            }
            if (!this.player.dead) {
                this.player.x = clamp(this.player.x, room.x, room.x + room.w - this.player.w);
                this.player.y = clamp(this.player.y, room.y, room.y + room.h - this.player.h);
            }
        }
        if (!this.player.autoActive && !this.player.dead) escapeFromWalls(this.player, this.world, 4);

        // Effekt-Partikel, die Bosse in die Geschoss-Liste gelegt haben, gehören zu den Partikeln
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            if (this.projectiles[i] instanceof Particle) this.particles.push(this.projectiles.splice(i, 1)[0]);
        }

        // Nahkampf-Treffer
        if (this.player.activeWeapon.type === 'melee') {
            const hitEnemies = this.player.activeWeapon.getHitEntities(this.player, this.enemies);
            for (const enemy of hitEnemies) {
                if (enemy.iFrames > 0) continue;
                const angle = angleBetween(
                    { x: this.player.x + this.player.w / 2, y: this.player.y + this.player.h / 2 },
                    { x: enemy.centerX(), y: enemy.centerY() }
                );
                let damage = this.player.activeWeapon.damage;
                if (this.player.hasPowerUp('attack')) damage += 2;
                enemy.takeDamage(damage, angle, this.player.activeWeapon.knockback);
                // onMeleeHit (Upgrade-Gerüst, js/upgrades.js): Upgrades aus js/upgrades-mark.js reagieren
                if (typeof dispatchHooks === 'function' && this.player.hooks && this.player.hooks.onMeleeHit.length) {
                    dispatchHooks(this.player, 'onMeleeHit', [enemy, damage]);
                }
                this.camera.shake(3, 0.15);
                Sound.hit();
                if (enemy.dead) {
                    Sound.enemyDeath();
                    this.doHitstop(0.05);
                }
                FX.burst(enemy.centerX(), enemy.centerY(), ['#fff6a8', '#ffd23f'], 5, 110, 0.3, { kind: 'spark' });
            }
        }

        // Fernkampf – nach einem Boxhieb (betäubt, Welt 58–65) wirft Mark nichts: player.js hält ihn zwar
        // an, aber der Wurf selbst sitzt hier und nicht in player.js. Dasselbe gilt im Schlaf.
        if (this.player.activeWeapon.type === 'ranged' && !this.player.dead && !(this.player.stunTimer > 0) &&
            !(this.player.dazeTimer > 0) && !(this.player.sleepTimer > 0) &&
            (Input.attackPressed || Input.attackHeld || this.player.autoAttack)) {
            // Wurf-Erkennung: was der Werfer in diesem Bild neu in die Geschoss-Liste gelegt hat
            const before = this.projectiles.length;
            if (this.player.activeWeapon.attack(this.player.facingAngle, this.player, this.projectiles)) {
                Sound.shoot();
                // onThrow (Upgrade-Gerüst): jedes Geschoss, das der Werfer in diesem Bild
                // neu in die Liste gelegt hat (die Zerleger-Splitter entstehen später im
                // Geschoss-Takt und laufen daher nicht noch einmal durch diesen Hak)
                if (typeof dispatchHooks === 'function' && this.player.hooks && this.player.hooks.onThrow.length) {
                    for (let i = before; i < this.projectiles.length; i++) {
                        const pj = this.projectiles[i];
                        if (pj && pj.owner === 'player' && !pj._thrownHooked) {
                            pj._thrownHooked = true;
                            dispatchHooks(this.player, 'onThrow', [pj]);
                        }
                    }
                }
            }
        }

        // Geschosse
        for (const proj of this.projectiles) {
            proj.update(dt, this.world);
            // Knallball (Welt 46): explodiert auch, wenn er an eine Wand läuft oder abläuft.
            // Nur Marks eigener Ball - die Bomben-Früchte des Riesenbaums (Welt 37) heissen auch `boom`
            // und liegen in derselben Liste, gehören aber dem Boss und knallen nicht für Mark.
            if (proj.owner === 'player' && proj.boom && proj.dead) this._boomSplash(proj, null);
            if (proj.dead) continue;
            if (proj.owner === 'player') {
                for (const enemy of this.enemies) {
                    if (enemy.dead) continue;
                    // Laserkugeln fliegen durch Gegner hindurch - jeder Gegner wird pro Ball nur einmal getroffen
                    if (proj.pierceHits && proj.pierceHits.indexOf(enemy) >= 0) continue;
                    const dist = Math.hypot(proj.x - enemy.centerX(), proj.y - enemy.centerY());
                    if (dist < proj.radius + Math.max(enemy.w, enemy.h) / 2) {
                        let damage = proj.damage;
                        if (this.player.hasPowerUp('attack')) damage += 1;
                        enemy.takeDamage(damage, Math.atan2(proj.vy, proj.vx), proj.knockback);
                        Sound.hit();
                        // onProjectileHit (Upgrade-Gerüst, js/upgrades.js): Upgrades reagieren auf den Treffer
                        if (typeof dispatchHooks === 'function' && this.player.hooks && this.player.hooks.onProjectileHit.length) {
                            dispatchHooks(this.player, 'onProjectileHit', [enemy, proj]);
                        }
                        if (enemy.dead) Sound.enemyDeath();
                        FX.burst(proj.x, proj.y, ['#ffffff', proj.laser ? '#6fd6ff' : (proj.poison ? '#7dff6a' : '#ffd23f')], 4, 90, 0.25, { kind: 'spark' });
                        // Eisball (Welt 48): getroffene Gegner frieren ein (Dauer und Bosse: Enemy.freeze)
                        if (proj.freeze) enemy.freeze(proj.freeze);
                        // Bambus-Pflanze des kleinen Pandas: Gift, das über ein paar Sekunden Leben zieht
                        // (Zähler und Tropfen in js/pandafreund.js, ab der Welt-47-Freischaltung)
                        if (proj.pandaPlant && typeof PandaBuddy !== 'undefined') {
                            PandaBuddy.poisonEnemy(enemy, proj.poisonSeconds, proj.poisonDamage);
                        }
                        // Welt 15: Stein-Gift versteinert manchmal kurz
                        if (this.upgradeOn('petrifyStone') && !enemy.dead && !enemy.isBoss && Math.random() < 0.2) {
                            enemy.stoneTimer = 1.5;
                            FX.burst(enemy.centerX(), enemy.centerY(), ['#b9c3d6', '#ffffff'], 6, 70, 0.4);
                        }
                        // Welt 10: Orangen-Explosion trifft Gegner in der Nähe
                        if (this.player.orangeExplosion) this._orangeSplash(proj.x, proj.y, enemy);
                        // Feuer-Geschosse (z. B. Schatten-Krokodil ab Welt 9) explodieren
                        if (proj.explosive) this._orangeSplash(proj.x, proj.y, enemy, ['#ff5a1f', '#ffd23f', '#ff9f1c']);
                        // Knallball (Welt 46): beim Aufprall auf einen Gegner
                        if (proj.boom) this._boomSplash(proj, enemy);
                        // Baseball-Laserkugeln (Welt 45): durch bis zu drei Gegner, erst dann weg
                        if (proj.pierce > 0) {
                            proj.pierce--;
                            (proj.pierceHits || (proj.pierceHits = [])).push(enemy);
                        } else {
                            proj.dead = true;
                            break;
                        }
                    }
                }
            } else if (proj.owner === 'enemy' && proj.hitsCompanions && this._hitCompanion(proj)) {
                continue;
            } else if (proj.owner === 'enemy' && !this.player.dead) {
                const dist = Math.hypot(proj.x - (this.player.x + this.player.w / 2), proj.y - (this.player.y + this.player.h / 2));
                if (dist < proj.radius + this.player.w / 2) {
                    // Gegnergeschosse: 1 Schaden, starke (z. B. Feuerball) höchstens 2
                    this._hurtPlayer(clamp(proj.damage || 1, 1, 2), Math.atan2(proj.vy, proj.vx), 100);
                    if (proj.slow && this.player.applySlow) this.player.applySlow(2.5, 0.55);
                    if (proj.poison && this.player.applySlow) this.player.applySlow(1.5, 0.8);
                    proj.dead = true;
                }
            }
        }

        // Truhen: öffnen beim Berühren oder per Tippen in der Nähe
        for (const chest of this.chests) {
            if (!chest.opened && chest.canInteract(this.player) &&
                (Input.attackPressed || rectOverlap(this.player, { x: chest.x - 4, y: chest.y - 4, w: chest.w + 8, h: chest.h + 8 }))) {
                chest.open();
                Progress.onChest();
                Sound.chest();
                FX.burst(chest.x + chest.w / 2, chest.y + chest.h / 2, ['#ffd23f', '#fff6a8', '#ff9f1c'], 12, 130, 0.6, { kind: 'star', gravity: 160 });
                for (let i = 0; i < 3; i++) this._dropCoin(chest.x + chest.w / 2, chest.y + chest.h / 2, randInt(2, 5), true);
                const names = { heart: 'Herz! ❤️', halfheart: 'Halbes Herz! ❤️', speed: 'Tempo! ⚡', attack: 'Stärke! 💪' };
                if (chest.item) HUD.toast(names[chest.item.type] || chest.item.name, '#ffe38a', 1.8);
            }
            const wasCollected = chest.itemCollected;
            chest.update(dt, this.player);
            if (!wasCollected && chest.itemCollected) Sound.powerUp();
        }

        // Schlüssel
        for (const key of this.keyDrops) {
            if (key.update(dt, this.player)) {
                this.hasKey = true;
                this.world.openBossDoor();
                Progress.onKey();
                Sound.key();
                this.vibrate(80);
                FX.burst(key.x + key.w / 2, key.y + key.h / 2, ['#ffd23f', '#fff6a8'], 14, 140, 0.7, { kind: 'star' });
                HUD.toast('Schlüssel! Ab zur Boss-Tür! 🔑', '#ffd23f', 3);
            }
        }
        for (const enemy of this.enemies) {
            if (enemy.isKeyGhost && enemy.dead && !enemy.droppedKey) {
                enemy.droppedKey = true;
                // Schlüssel immer auf eine freie Kachel legen (nie in eine Wand)
                const spot = nearestFreeTileCenter(this.world, enemy.centerX(), enemy.centerY());
                this.keyDrops.push(new KeyDrop(spot.x - 8, spot.y - 8));
            }
        }

        // Auto lädt sich mit besiegten Gegnern auf (in Welt 3 nur mit Schleimen, wie bisher)
        if (this.player.hasAuto && !this.player.autoActive && !this.player.autoReady) {
            for (const enemy of this.enemies) {
                if (enemy.dead && !enemy._countedForCharge && !enemy.isBoss &&
                    (this.currentWorld !== 3 || enemy instanceof Slime)) {
                    enemy._countedForCharge = true;
                    this.player.addAutoCharge();
                    if (this.player.autoReady) HUD.toast('Auto bereit! 🚗', '#5ff2ff', 1.8);
                }
            }
        }

        // Training geschafft, wenn alle Übungsroboter besiegt sind
        if (this.currentWorld === 0 && !this._trainingDoneShown && this.enemies.every(e => e.dead)) {
            this._trainingDoneShown = true;
            this.trainingCompleted = true;
            this.maxWorldUnlocked = Math.max(1, this.maxWorldUnlocked);
            this.lastReward = null;
            this.lastUnlockText = 'Welt 1 ist offen! 👻';
            Sound.worldClear();
            FX.confetti(this.player.x + this.player.w / 2, this.player.y, 50);
            this.save();
            this._resultDelay = 1.2;
            this._resultState = 'WORLD_CLEAR';
        }

        // Boss-Tür
        if (this.hasKey && this.world.bossDoorOpen && !this.bossActive && !this.bossDefeated) {
            const px = this.player.x + this.player.w / 2;
            const py = this.player.y + this.player.h / 2;
            for (const dPos of this.world.bossDoorTiles) {
                const doorCX = dPos.x * TILE_SIZE + TILE_SIZE / 2;
                const doorCY = dPos.y * TILE_SIZE + TILE_SIZE / 2;
                if (Math.hypot(px - doorCX, py - doorCY) < 40) {
                    this.player.x = this.world.bossSpawn.x - this.player.w / 2;
                    this.player.y = this.world.bossSpawn.y - this.player.h / 2 - 64;
                    this.fadeIn();
                    // Gegner-Geschosse aus dem Flur mitnehmen wäre unfair
                    this.projectiles = this.projectiles.filter(p => p.owner === 'player');
                    this._spawnBoss();
                    for (const pos of this.world.bossDoorTiles) this.world.setTile(pos.x, pos.y, TILE_WALL);
                    break;
                }
            }
        }

        // Münzen
        this._updateCoins(dt);

        // Partikel
        for (const p of this.particles) p.update(dt);

        // Aufräumen (an Ort und Stelle, ohne neue Arrays)
        compactInPlace(this.enemies, KEEP_ENEMY);
        compactInPlace(this.projectiles, KEEP_ALIVE);
        compactInPlace(this.coinDrops, KEEP_COIN);
        compactInPlace(this.particles, KEEP_ALIVE);
        if (this.particles.length > MAX_PARTICLES) this.particles.splice(0, this.particles.length - MAX_PARTICLES);
        if (this.projectiles.length > 400) this.projectiles.splice(0, this.projectiles.length - 400);

        // Ergebnis nach kurzer Siegespause zeigen
        if (this._resultDelay > 0) {
            this._resultDelay -= dt;
            if (this._resultDelay <= 0) {
                this._resultDelay = 0;
                this.setState(this._resultState);
            }
        }

        this._updateCamera(dt);
        Input.postUpdate();
    },

    _updateCamera(dt) {
        if (!this.player.dead) {
            this.camera.follow(this.player, this.world.pixelWidth, this.world.pixelHeight, dt);
        } else {
            this.camera.updateShake(dt);
        }
        const last = this._lastCam || (this._lastCam = { x: this.camera.x, y: this.camera.y });
        FX.updateAmbient(dt, this.viewW, this.viewH, this.camera.x - last.x, this.camera.y - last.y);
        last.x = this.camera.x;
        last.y = this.camera.y;
    },

    _updateAmbientOnly(dt) {
        if (!this.camera) return;
        for (const p of this.particles) p.update(dt);
        compactInPlace(this.particles, KEEP_ALIVE);
        FX.updateAmbient(dt, this.viewW, this.viewH, 0, 0);
    },

    // Gegnergeschoss mit hitsCompanions (z. B. Hammer des Riesen-Zombies) trifft einen Begleiter:
    // der Begleiter ist kurz betäubt. Begleiter ohne stun() (Schlange auf Marks Schulter) werden nicht getroffen.
    _hitCompanion(proj) {
        for (const c of this.companions) {
            if (c.dead || typeof c.stun !== 'function' || c.stunTimer > 0 || c.koTimer > 0) continue;
            const w = c.w || 20, h = c.h || 20;
            if (Math.hypot(proj.x - (c.x + w / 2), proj.y - (c.y + h / 2)) < proj.radius + Math.max(w, h) / 2) {
                c.stun(proj.stunTime || 3);
                proj.dead = true;
                FX.burst(proj.x, proj.y, ['#ffd23f', '#ffffff'], 8, 110, 0.4, { kind: 'star' });
                Sound.hit();
                return true;
            }
        }
        return false;
    },

    // Öffentliche Schnittstelle für Gegner (gleich wie _hurtPlayer)
    // Auto fährt durch Mauern und reißt sie ein (Wunsch von Leander, 04.10.2026): vorher sah es aus, als
    // flöge es darüber. Nur normale Mauern, nie der äußere Rand und nie der Boss-Bereich samt Wandring.
    // Die Karte wird beim nächsten Weltstart frisch aus der Vorlage geladen, die Mauern sind dann wieder da.
    _crashWalls() {
        const p = this.player, w = this.world;
        const x0 = Math.floor((p.x - 2) / TILE_SIZE), x1 = Math.floor((p.x + p.w + 2) / TILE_SIZE);
        const y0 = Math.floor((p.y - 2) / TILE_SIZE), y1 = Math.floor((p.y + p.h + 2) / TILE_SIZE);
        const col = (w.palette && w.palette.wall) || '#9a8a7a';
        const dark = (w.palette && w.palette.wallF) || '#5a4a3a';
        for (let ty = y0; ty <= y1; ty++) {
            for (let tx = x0; tx <= x1; tx++) {
                if (tx < 1 || ty < 1 || tx > w.width - 2 || ty > w.height - 2) continue;
                if (w.tiles[ty][tx] !== TILE_WALL || this._isBossBlockTile(tx, ty)) continue;
                w.setTile(tx, ty, TILE_FLOOR);
                const cx = tx * TILE_SIZE + TILE_SIZE / 2, cy = ty * TILE_SIZE + TILE_SIZE / 2;
                FX.burst(cx, cy, [col, dark, Art.light(col, 0.3)], 14, 190, 0.7, { gravity: 260, size: 4 });
                FX.burst(cx, cy, 'rgba(225,215,200,0.85)', 5, 50, 0.7, { kind: 'smoke', size: 7 });
                this.camera.shake(5, 0.18);
                Sound.hit();
                this.vibrate(25);
            }
        }
    },

    hurtPlayer(amount, angle, force) {
        this._hurtPlayer(amount, angle, force);
    },

    // Schaden am Spieler mit Rückmeldung (Wackeln, Ton, Vibration, roter Rand)
    _hurtPlayer(amount, angle, force) {
        const before = this.player.hp;
        this.player.takeDamage(amount, angle, force);
        if (this.player.hp < before) {
            this.camera.shake(4, 0.2);
            Sound.playerHit();
            this.vibrate(50);
            FX.screenFlash('#ff2d55', 0.28);
            FX.burst(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2, ['#ff4d6d', '#ffffff'], 6, 110, 0.35);
        }
    },

    // Zielhilfe und Auto-Angriff für Touch
    _updateAssist() {
        const p = this.player;
        p.assistAim = undefined;
        p.autoAttack = false;
        if (p.dead || Input.lastInput !== 'touch') return;
        const cx = p.x + p.w / 2;
        const cy = p.y + p.h / 2;
        const ranged = p.activeWeapon.type === 'ranged';
        const range = ranged ? 290 : 72;
        const aimA = Input.aiming ? Input.aimAngle : null;
        let best = null;
        let bestScore = Infinity;
        for (const e of this.enemies) {
            if (e.dead) continue;
            const dx = e.centerX() - cx;
            const dy = e.centerY() - cy;
            const d = Math.hypot(dx, dy) - Math.max(e.w, e.h) / 2;
            if (d > range) continue;
            const a = Math.atan2(dy, dx);
            let score = d;
            if (aimA !== null) {
                let diff = a - aimA;
                while (diff > Math.PI) diff -= TAU;
                while (diff < -Math.PI) diff += TAU;
                if (Math.abs(diff) > 0.42) continue;
                score = d * (1 + Math.abs(diff) * 3);
            }
            if (score < bestScore) {
                bestScore = score;
                best = a;
            }
        }
        if (aimA !== null) {
            if (best !== null && this.settings.aimAssist) {
                let diff = best - aimA;
                while (diff > Math.PI) diff -= TAU;
                while (diff < -Math.PI) diff += TAU;
                p.assistAim = aimA + diff * 0.75;
            }
        } else if (best !== null && (Input.attackPressed || Input.attackHeld)) {
            if (this.settings.aimAssist) p.assistAim = best;
        }
        // Kein Auto-Angriff mehr: Mark greift nur an, wenn Leander es selbst auslöst (p.autoAttack bleibt aus)
    },

    // ── Schattenwolke (Belohnung des Schattenkrokodils, Welt 49) ──
    // Steht Mark in einer der Wolken, sehen die normalen Gegner ihn nicht mehr: sie bekommen das
    // Ersatzziel der Wolke und zielen und laufen danach. Bosse verlieren ihn nur für 1,5 Sekunden.
    _aimTarget(enemy) {
        if (!this.shadowClouds.length || this.player.dead) return this.player;
        const px = this.player.x + this.player.w / 2;
        const py = this.player.y + this.player.h / 2;
        for (const c of this.shadowClouds) {
            if (c.timer <= 0 || !c.decoy || !c.covers(px, py)) continue;
            if (enemy.isBoss && c.bossTimer <= 0) continue;
            return c.decoy;
        }
        return this.player;
    },

    // Knallball (Belohnung Welt 46): der Ball explodiert beim Aufprall auf einen Gegner oder an der
    // Wand. Die Welle trifft alle Gegner im Umkreis - auch hinter Ecken, denn sie geht durch Wände.
    _boomSplash(proj, except) {
        if (proj.boomed) return;
        proj.boomed = true;
        proj.dead = true;
        const x = proj.x, y = proj.y;
        FX.ring(x, y, '#ffd23f', BOOM_BALL_RADIUS, 0.35, 6);
        FX.ring(x, y, '#ff7a1f', BOOM_BALL_RADIUS * 0.6, 0.3, 4);
        FX.burst(x, y, ['#ff5a1f', '#ffd23f', '#ffe9a8', '#ffffff'], 16, 210, 0.5);
        if (this.camera) this.camera.shake(5, 0.2);
        if (!except) Sound.hit();     // Wand: es hat nur geknallt, vorher lief kein Treffer-Sound
        for (const e of this.enemies) {
            if (e === except || e.dead) continue;
            const ex = e.centerX(), ey = e.centerY();
            if (Math.hypot(ex - x, ey - y) < BOOM_BALL_RADIUS + Math.max(e.w, e.h) / 2) {
                e.takeDamage(proj.damage, Math.atan2(ey - y, ex - x), 220);
                if (e.dead) Sound.enemyDeath();
            }
        }
    },

    _orangeSplash(x, y, except, colors = ['#ff9f1c', '#ffd23f', '#ffe9a8']) {
        FX.burst(x, y, colors, 8, 120, 0.35);
        FX.ring(x, y, '#ffb347', 34, 0.25, 3);
        for (const e of this.enemies) {
            if (e === except || e.dead) continue;
            if (Math.hypot(e.centerX() - x, e.centerY() - y) < 36 + Math.max(e.w, e.h) / 2) {
                e.takeDamage(1, Math.atan2(e.centerY() - y, e.centerX() - x), 60);
            }
        }
    },

    // ── Münzen ──
    _dropCoin(x, y, value, burst) {
        const c = new CoinDrop(x - 7, y - 7, value);
        const a = randRange(0, TAU);
        const s = burst ? randRange(90, 180) : randRange(20, 60);
        c.vx = Math.cos(a) * s;
        c.vy = Math.sin(a) * s;
        c.age = 0;
        this.coinDrops.push(c);
    },

    _updateCoins(dt) {
        const p = this.player;
        const px = p.x + p.w / 2;
        const py = p.y + p.h / 2;
        for (const c of this.coinDrops) {
            if (c.collected) continue;
            c.age = (c.age || 0) + dt;
            const damp = Math.exp(-5 * dt);
            c.vx = (c.vx || 0) * damp;
            c.vy = (c.vy || 0) * damp;
            const cx = c.x + c.w / 2;
            const cy = c.y + c.h / 2;
            const d = Math.hypot(px - cx, py - cy);
            if (c.age > 0.35 && d < 95 && !p.dead) {
                const pull = 520 * (1 - d / 110);
                c.vx += (px - cx) / (d || 1) * pull * dt * 6;
                c.vy += (py - cy) / (d || 1) * pull * dt * 6;
            }
            const nx = c.x + c.vx * dt;
            const ny = c.y + c.vy * dt;
            if (!this.world.isWall(nx + c.w / 2, c.y + c.h / 2)) c.x = nx; else c.vx *= -0.5;
            if (!this.world.isWall(c.x + c.w / 2, ny + c.h / 2)) c.y = ny; else c.vy *= -0.5;
            if (c.age > 0.35 && !p.dead && c.update(dt, p)) {
                // Tageswelt mit „doppelte-muenzen“: jeder Fund zählt doppelt (muenzFaktor in main.js)
                const wert = Math.round(c.value * (this.muenzFaktor || 1));
                this.coins += wert;
                this.levelCoins += wert;
                Progress.onCoin(wert);
                FX.text(cx, cy - 6, '+' + wert, '#ffd23f', 10, { life: 0.6 });
                Sound.coin();
            } else if (c.age <= 0.35) {
                c.bobOffset += dt;
            }
        }
    },

    // Einmalige Effekte (und Münzen), wenn ein Gegner stirbt.
    _onEnemyDeathFx(enemy) {
        enemy._deathFxDone = true;
        Progress.onKill(enemy);
        // Die Tod-Haken des Gerüsts (js/upgrades.js): onKill an Mark, onEnemyKilled an die Runde
        if (typeof dispatchHooks === 'function') {
            if (this.player && this.player.hooks) dispatchHooks(this.player, 'onKill', [enemy]);
            if (this.roundHooks) dispatchHooks(null, 'onEnemyKilled', [enemy]);
        }
        const cx = enemy.centerX();
        const cy = enemy.centerY();
        const color = enemy.fxColor || '#ffe066';
        const big = enemy.isBoss;
        FX.burst(cx, cy, [color, '#ffffff', Art.light(color, 0.4)], big ? 26 : 12, big ? 260 : 150, big ? 0.9 : 0.5);
        FX.burst(cx, cy, 'rgba(235,225,255,0.9)', big ? 10 : 5, 60, big ? 0.9 : 0.55, { kind: 'smoke', size: big ? 7 : 4.5 });
        FX.ring(cx, cy, Art.light(color, 0.3), big ? 120 : Math.max(26, enemy.w * 1.4), big ? 0.6 : 0.3, big ? 5 : 3);
        if (!big && this.currentWorld > 0) {
            const tough = enemy.maxHp >= 8;
            if (enemy.isKeyGhost) this._dropCoin(cx, cy, 5, true);
            else if (Math.random() < (tough ? 0.7 : 0.4)) this._dropCoin(cx, cy, tough ? randInt(2, 4) : randInt(1, 2), true);
        }
    },

    // ── Zeichnen ──

    // Bodenschatten einer Figur. Steuerbar über e.flying / e.shadow = {rx, ry, dy, alpha}.
    _drawShadow(ctx, e) {
        if (e.noShadow || (e.dead && e.deathTimer <= 0)) return;
        const c = this.camera.worldToScreen(e.x + e.w / 2, e.y + e.h / 2);
        const flying = e.flying !== undefined ? e.flying : !!e.phasesThroughWalls;
        const sh = e.shadow || {};
        let rx = sh.rx || Math.max(6, e.w * (e.isBoss ? 0.5 : 0.46));
        let ry = sh.ry || rx * 0.36;
        let dy = sh.dy !== undefined ? sh.dy : e.h / 2 - 1;
        let a = sh.alpha || (flying ? 0.2 : 0.34);
        if (flying && sh.dy === undefined) {
            dy += 8;
            rx *= 0.8;
            ry *= 0.8;
        }
        if (e.dead) a *= Math.max(0, (e.deathTimer || 0) / (e === this.player ? 1.5 : 0.4));
        Art.groundShadow(ctx, c.x, c.y + dy, rx, ry, a);
    },

    _drawEntity(ctx, e) {
        const camera = this.camera;
        const inBush = e !== this.player && !e.isBoss && typeof e.centerX === 'function' &&
            this.world.isBush(e.centerX(), e.centerY());
        const playerInBush = e === this.player && this.world.isBush(e.x + e.w / 2, e.y + e.h / 2);
        ctx.save();
        if (inBush || playerInBush) ctx.globalAlpha = 0.35;
        try {
            if (e.stoneTimer > 0 && !e.dead) {
                FX.drawFlashing(ctx, e, camera, this.renderScale, 0.62, '#8f98ad');
            } else if (e.hitFlash > 0 && (!e.dead || e === this.epicFreezeBoss)) {
                if (e.isBoss || this._flashesThisFrame >= 4) {
                    // Große Figuren: zweites, aufhellendes Zeichnen statt teurer Hilfsfläche
                    e.draw(ctx, camera);
                    ctx.globalCompositeOperation = 'lighter';
                    ctx.globalAlpha *= Math.min(0.55, e.hitFlash * 5);
                    e.draw(ctx, camera);
                } else {
                    this._flashesThisFrame++;
                    FX.drawFlashing(ctx, e, camera, this.renderScale, Math.min(0.85, e.hitFlash * 7));
                }
            } else {
                e.draw(ctx, camera);
            }
        } catch (err) {
            const name = e.constructor ? e.constructor.name : '?';
            this._drawErrors = this._drawErrors || {};
            if (!this._drawErrors[name]) {
                this._drawErrors[name] = true;
                console.error('Zeichenfehler in ' + name + ':', err);
            }
        }
        // Eingefroren (Eisball, Eishammer): der Eispanzer kommt über die Figur, auch bei Treffer-Blitz
        if (e.freezeTimer > 0 && !e.dead) this._drawFrozen(ctx, e, camera);
        ctx.restore();
    },

    // Eispanzer eines eingefrorenen Gegners: blauer Schimmer, helle Schale, Eiskristall und Funkeln.
    // Läuft in den letzten 0,4 Sekunden weich aus.
    _drawFrozen(ctx, e, camera) {
        const p = camera.worldToScreen(e.x, e.y);
        const cx = p.x + e.w / 2;
        const cy = p.y + e.h / 2;
        const rx = Math.max(e.w, e.h) * 0.6 + 2;
        const t = Art.time;
        const a = clamp(e.freezeTimer / 0.4, 0, 1);
        ctx.save();
        ctx.globalAlpha *= 0.5 * a;
        ctx.fillStyle = '#6fd6ff';
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * 0.82, rx * 0.92, 0, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = Math.min(1, 0.7 * a);
        ctx.fillStyle = 'rgba(201,242,255,0.5)';
        ctx.strokeStyle = '#2a6f9e';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, rx * 1.06, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.globalAlpha = Math.min(1, 0.9 * a);
        ctx.strokeStyle = '#ffffff';
        ctx.lineCap = 'round';
        ctx.beginPath();
        const cr = rx * 0.52;
        for (let i = 0; i < 3; i++) {
            const ang = i * Math.PI / 3 + t * 0.35;
            ctx.moveTo(cx + Math.cos(ang) * cr, cy + Math.sin(ang) * cr);
            ctx.lineTo(cx - Math.cos(ang) * cr, cy - Math.sin(ang) * cr);
        }
        ctx.stroke();
        Art.sparkle(ctx, cx + Math.cos(t * 2 + e.x) * rx * 0.78, cy + Math.sin(t * 2 + e.y) * rx * 0.8, 2.2, '#ffffff', 0.75);
        ctx.restore();
    },

    _drawEnemyBars(ctx) {
        for (const e of this.enemies) {
            if (e.dead || e.isBoss || e.maxHp < 6 || e.hp >= e.maxHp || e.hideHpBar) continue;
            if (!isOnScreen(e, this.camera, 20)) continue;
            const p = this.camera.worldToScreen(e.x + e.w / 2, e.y);
            const w = clamp(e.w * 0.9, 16, 40);
            const k = clamp(e.hp / e.maxHp, 0, 1);
            ctx.fillStyle = 'rgba(20,8,40,0.75)';
            ctx.beginPath();
            ctx.roundRect(p.x - w / 2 - 1, p.y - 9, w + 2, 5, 2.5);
            ctx.fill();
            ctx.fillStyle = k > 0.5 ? '#6ee06e' : (k > 0.25 ? '#ffc23d' : '#ff4d5e');
            ctx.beginPath();
            ctx.roundRect(p.x - w / 2, p.y - 8, Math.max(1.5, w * k), 3, 1.5);
            ctx.fill();
        }
    },

    // Hintergrund der Startseite: Mark groß, mit Geistern und Sternen
    _drawTitleScene(ctx) {
        const W = this.viewW;
        const H = this.viewH;
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#2b1660');
        g.addColorStop(0.65, '#1a0d3a');
        g.addColorStop(1, '#0f0826');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        if (!this._titleAmbient) {
            FX.setAmbient('space', W, H);
            this._titleAmbient = true;
        }
        FX.updateAmbient(1 / 60, W, H, 0.15, 0);
        FX.drawAmbient(ctx);

        const mx = W * 0.22;
        const my = H * 0.6;
        const scale = H / 112;
        Art.glow(ctx, mx, my - 20 * scale, 95 * scale / 2.4, '#7b4dff', 0.55);
        // Bühne (breit genug für den Figurenkreis)
        ctx.fillStyle = 'rgba(123,77,255,0.18)';
        ctx.beginPath();
        ctx.ellipse(mx, my + 13 * scale, 44 * scale, 11 * scale, 0, 0, TAU);
        ctx.fill();

        // Umherschwebende Geister im Hintergrund
        if (!this._titleGhosts) {
            this._titleGhosts = [];
            for (let i = 0; i < 3; i++) {
                try { this._titleGhosts.push(new Ghost(0, 0)); } catch (e) { /* ohne Geister */ }
            }
        }
        const ghostCam = { x: 0, y: 0, width: W, height: H, shakeX: 0, shakeY: 0, worldToScreen(x, y) { return { x, y }; } };
        this._titleGhosts.forEach((gh, i) => {
            const a = Art.time * 0.5 + i * 2.1;
            gh.x = mx + Math.cos(a) * 46 * scale - gh.w / 2;
            gh.y = my - 34 * scale + Math.sin(a * 1.3) * 10 * scale - gh.h / 2;
            gh.chasing = false;
            ctx.save();
            const k = 0.8 + (i % 2) * 0.3;
            ctx.globalAlpha = 0.8;
            ctx.translate(gh.x + gh.w / 2, gh.y + gh.h / 2);
            ctx.scale(k, k);
            ctx.translate(-(gh.x + gh.w / 2), -(gh.y + gh.h / 2));
            try { gh.draw(ctx, ghostCam); } catch (e) { /* egal */ }
            ctx.restore();
        });

        this._drawTitleCarousel(ctx, mx, my, scale);
    },

    // Figurenkreis der Startseite (Wunsch von Leander): die vordere Figur groß und kräftig, die anderen
    // stehen dahinter im Kreis, kleiner und etwas blasser. Alle schauen immer nach vorne.
    // Wischen dreht den Kreis (UI.titleTurn), Tippen lässt die vordere Figur springen.
    _drawTitleCarousel(ctx, mx, my, scale) {
        // Der Panda steht nur im Kreis, wenn er freigeschaltet ist – die Liste deshalb an den
        // Freischaltungsstand binden (titleCharList in js/ui.js) und bei Änderung neu bauen.
        const visible = titleCharList();
        const shownKey = visible.map(c => c.id).join(',');
        if (!this._titleChars || this._titleCharsKey !== shownKey) {
            this._titleCharsKey = shownKey;
            this._titleChars = visible.map(c => {
                let obj = null;
                try {
                    if (c.id === 'mark') obj = new Player(0, 0);
                    else if (c.id === 'juri') obj = new Juri(0, 0);
                    else if (c.id === 'croc') obj = new ShadowCrocodile(0, 0);
                    else if (c.id === 'panda' && typeof PandaBuddy !== 'undefined') obj = new PandaBuddy(0, 0);
                } catch (e) { /* Figur fehlt: Platz bleibt leer */ }
                return { id: c.id, obj };
            });
        }
        const chars = this._titleChars;
        const n = chars.length;
        // Drehung weich nachführen (bildratenunabhängig über die Zeit seit dem letzten Bild)
        const now = performance.now();
        const dt = Math.min(0.05, (now - (this._titleLast || now)) / 1000);
        this._titleLast = now;
        this._titleRot += (this.titleIndex - this._titleRot) * (1 - Math.exp(-dt * 9));
        if (Math.abs(this.titleIndex - this._titleRot) < 0.001) this._titleRot = this.titleIndex;
        const front = ((this.titleIndex % n) + n) % n;
        const RX = 30 * scale, RY = 7 * scale;
        const list = chars.map((c, i) => {
            const th = (i - this._titleRot) * TAU / n;
            const z = Math.cos(th);                    // 1 = ganz vorne, -1 = ganz hinten
            return { c, i, x: mx + Math.sin(th) * RX, y: my - (1 - z) * RY, z };
        }).sort((a, b) => a.z - b.z);
        const cam = { x: 0, y: 0, width: 100, height: 100, shakeX: 0, shakeY: 0, worldToScreen(x, y) { return { x, y }; } };
        const spin = this.titleSpin;
        for (const e of list) {
            const o = e.c.obj;
            if (!o) continue;
            const k = (e.z + 1) / 2;                   // 0 hinten … 1 vorne
            const s = scale * (0.62 + 0.38 * k);
            const isFront = e.i === front;
            const jump = isFront && spin > 0 ? Math.sin((1 - spin) * Math.PI) * 22 : 0;
            ctx.save();
            ctx.globalAlpha = 0.42 + 0.58 * k;         // hinten etwas blasser
            Art.groundShadow(ctx, e.x, e.y + 15 * s, 14 * s, 4.5 * s, 0.45 * ctx.globalAlpha);
            ctx.translate(e.x, e.y - jump * s * 0.4);
            ctx.scale(s, s);
            o.x = -o.w / 2;
            o.y = -o.h / 2;
            if (e.c.id === 'mark') {
                o.facingAngle = isFront && spin > 0 ? (1 - spin) * TAU * 2 : Math.sin(Art.time * 0.8) * 0.5 + Math.PI * 0.12;
                o.aimAngle = o.facingAngle;
            } else {
                // Juri und das Krokodil drehen sich beim Antippen wie Mark (zweimal um sich selbst):
                // die Breite folgt dem Kosinus, bei negativem Wert schauen sie zur anderen Seite
                if (isFront && spin > 0) {
                    const c = Math.cos((1 - spin) * TAU * 2);
                    ctx.scale(Math.abs(c) < 0.08 ? 0.08 * Math.sign(c || 1) : c, 1);
                }
                o.faceX = 1;
                o.moving = false;
                o.target = null;
            }
            try { o.draw(ctx, cam); } catch (err) { /* egal */ }
            ctx.restore();
        }
    },

    _drawMenuBackdrop(ctx) {
        const W = this.viewW;
        const H = this.viewH;
        ctx.fillStyle = '#140b2a';
        ctx.fillRect(0, 0, W, H);
    },

    render() {
        const ctx = this.ctx;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';

        const menu = ['TITLE', 'WORLD_SELECT', 'EXTRA_MENU', 'SHOP'].includes(this.state);
        if (menu || !this.world || !this.camera || !this.player) {
            ctx.fillStyle = '#140b2a';
            ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            ctx.setTransform(this.renderScale, 0, 0, this.renderScale, 0, 0);
            if (this.state === 'TITLE') this._drawTitleScene(ctx);
            else this._drawMenuBackdrop(ctx);
            return;
        }
        this._titleAmbient = false;

        const camera = this.camera;
        this._flashesThisFrame = 0;
        ctx.fillStyle = (this.world.palette && this.world.palette.void) || '#140b2a';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        ctx.setTransform(this.renderScale, 0, 0, this.renderScale, 0, 0);

        // Welt (Boden, Wände)
        this.world.draw(ctx, camera);
        // Tageswelt: ihre Emojis schweben über dem Boden und hinter allen Figuren
        if (this.world.drawBackdrop) this.world.drawBackdrop(ctx, camera);
        FX.drawRings(ctx, camera);
        // Bodenwarnungen der Gegner (Warnkreise, Bahnen) unter allen Figuren
        for (const e of this.enemies) {
            if (e.drawUnder && !(e.dead && e.deathTimer <= 0)) {
                try { e.drawUnder(ctx, camera); } catch (err) { /* nur Deko */ }
            }
        }
        // Boden-Deko wie der Schatten des Drachenvaters (Welt 24)
        for (const p of this.props) {
            if (p.drawUnder) {
                try { p.drawUnder(ctx, camera); } catch (err) { /* nur Deko */ }
            }
        }

        // Figuren sammeln, von oben nach unten sortieren
        const list = this._drawList;
        list.length = 0;
        for (const c of this.chests) list.push(c);
        for (const k of this.keyDrops) if (!k.collected) list.push(k);
        for (const c of this.coinDrops) if (!c.collected) list.push(c);
        for (const p of this.props) if (!p.onlyUnder) list.push(p);
        for (const e of this.enemies) {
            if (e.dead && e.deathTimer <= 0) continue;
            if (!e.isBoss && !isOnScreen(e, camera, 40)) continue;
            list.push(e);
        }
        for (const c of this.companions) list.push(c);
        list.push(this.player);
        list.sort((a, b) => (a.y + a.h) - (b.y + b.h));

        for (const e of list) {
            if (e === this.player || typeof e.centerX === 'function') this._drawShadow(ctx, e);
        }
        for (const e of list) this._drawEntity(ctx, e);

        // Verdeckt ein Boss Mark (z. B. fliegend über ihm), Mark halbdurchsichtig obendrauf zeigen
        const p = this.player;
        if (!p.dead && this.bossActive && this.enemies.some(e => e.isBoss && !e.dead && list.indexOf(e) > list.indexOf(p) && rectOverlap(e, p))) {
            ctx.save();
            ctx.globalAlpha = 0.55;
            try { p.draw(ctx, camera); } catch (err) { /* egal */ }
            ctx.restore();
        }

        // Geschosse und Partikel über den Figuren
        for (const proj of this.projectiles) {
            if (!pointOnScreen(proj.x, proj.y, camera, 40)) continue;
            try { proj.draw(ctx, camera); } catch (err) { proj.dead = true; }
        }
        for (const p of this.particles) {
            // Zeichenobjekte ohne Position (z. B. Boss-Warnungen) immer zeichnen
            if (typeof p.x === 'number' && !pointOnScreen(p.x, p.y, camera, 60)) continue;
            try { p.draw(ctx, camera); } catch (err) { p.dead = true; }
        }
        // Schattenwolken (Belohnung Welt 49) über den Figuren: Mark bleibt darin nur schemenhaft sichtbar
        for (const c of this.shadowClouds) c.draw(ctx, camera);
        if (this.world.drawOverlay) this.world.drawOverlay(ctx, camera);
        // onDrawWorld (Upgrade-Gerüst, js/upgrades.js): eigene Welt-Ebene über den Figuren,
        // unter den Lebensbalken - kamera ist dasselbe Objekt wie bei world.draw
        if (typeof dispatchHooks === 'function' && this.roundHooks && this.roundHooks.onDrawWorld.length) {
            dispatchHooks(null, 'onDrawWorld', [ctx, camera]);
        }
        this._drawEnemyBars(ctx);
        FX.drawFloaters(ctx, camera);

        // Hinweis an Truhen
        for (const chest of this.chests) {
            if (!chest.opened && chest.canInteract(this.player)) {
                const pos = camera.worldToScreen(chest.x + chest.w / 2, chest.y - 12 + Math.sin(Art.time * 5) * 2);
                Art.text(ctx, 'Öffnen!', pos.x, pos.y, { size: 9, color: '#ffe066' });
            }
        }

        // Bildschirm-Ebene: Umgebungspartikel, Licht, Vignette, Blitz
        FX.drawAmbient(ctx);
        if (this.world.drawLighting) this.world.drawLighting(ctx, camera, this.viewW, this.viewH);
        // Leuchtendes über der Nacht-Abdunklung (z. B. rote Werwolf-Augen, Welt 25)
        for (const e of this.enemies) {
            if (e.dead || !e.drawOverLight) continue;
            if (!e.isBoss && !isOnScreen(e, camera, 40)) continue;
            try { e.drawOverLight(ctx, camera); } catch (err) { /* nur Deko */ }
        }
        FX.drawVignette(ctx, this.viewW, this.viewH, (this.world.palette && this.world.palette.vignette) || 0.42);
        // Tageswelt-Regel „nebel“: Nebel am Rand des Bildschirms
        if (this.nebelRand) this._drawNebel(ctx);
        if (this.player.hp <= 4 && !this.player.dead) FX.drawVignette(ctx, this.viewW, this.viewH, 0.25 + Math.sin(Art.time * 6) * 0.08);
        FX.drawScreenFlash(ctx, this.viewW, this.viewH);
        // Dunkelheit eines Extra-Modus (Lichtkreis um Mark), noch in Koordinaten der Spielansicht
        if (this.activeMode && typeof Modes !== 'undefined' &&
            (this.state === 'PLAYING' || this.state === 'BOSS_INTRO')) Modes.zeichneDunkelheit(ctx, camera);

        // HUD in CSS-Pixel-Koordinaten
        ctx.setTransform(this.hudScale, 0, 0, this.hudScale, 0, 0);
        if (this.state === 'PLAYING' || this.state === 'BOSS_INTRO') {
            HUD.draw(ctx, this);
            // Start-Countdown über dem HUD: Weltname, dann 5 bis 1, dann „GO!“
            if (this._countdownLaeuft()) this._drawCountdown(ctx);
            // Der Modus malt seine eigene Anzeige über das übliche HUD
            if (typeof Modes !== 'undefined') Modes.zeichneHud(ctx);
        }

        if (this.fadeAlpha > 0) {
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.fillStyle = `rgba(10,4,24,${this.fadeAlpha})`;
            ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        }
    },
};

// ── Start ──
window.addEventListener('load', () => Game.init());
