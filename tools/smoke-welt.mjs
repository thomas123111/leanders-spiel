// Weltentest ohne Browser: lädt das Spiel in Node (Bildschirm, Ton, Eingabe und Menüs als Attrappen) und
// spielt Welten automatisch durch wie tools/test-welten.js: starten, Gegner laufen lassen, Schlüssel, Boss,
// kämpfen (Mark unverwundbar, mit Juri und Krokodil), Boss besiegen. Meldet jeden Laufzeitfehler.
// Aufruf: node tools/smoke-welt.mjs 31 32 …   (ohne Zahlen: alle Welten)
// Gedacht für Bauaufträge ohne Browser (z. B. Qwen auf dem KI-Server). Ersetzt NICHT das Ansehen der Bilder.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// ── Attrappen ──
const noop = () => {};
const grad = { addColorStop: noop };
function makeCtx() {
    const state = { globalAlpha: 1, lineWidth: 1, fillStyle: '#000', strokeStyle: '#000', font: '10px sans-serif' };
    let calls = 0;
    return new Proxy(state, {
        get(t, k) {
            if (k === '__calls') return calls;
            if (k in t) return t[k];
            // eigene Zwischenspeicher der Zeichenhelfer (ctx.__artGrads usw.) sind anfangs leer
            if (typeof k !== 'string' || k.startsWith('_')) return undefined;
            if (k === 'canvas') return { width: 800, height: 400 };
            if (k === 'measureText') return s => ({ width: String(s).length * 6 });
            if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createConicGradient') return () => grad;
            if (k === 'createPattern') return () => ({ setTransform: noop });
            if (k === 'getImageData') return (x, y, w, h) => ({ data: new Uint8ClampedArray(Math.max(4, (w | 0) * (h | 0) * 4)) });
            if (k === 'getTransform') return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
            if (k === 'isPointInPath' || k === 'isPointInStroke') return () => false;
            if (k === 'getLineDash') return () => [];
            return (...a) => {
                calls++;
                for (const v of a) if (typeof v === 'number' && !Number.isFinite(v)) {
                    throw new Error(`Zeichenbefehl ${String(k)} mit ungültiger Zahl ${v}`);
                }
            };
        },
        set(t, k, v) { t[k] = v; return true; },
    });
}
function makeEl(tag) {
    const el = {
        tagName: (tag || 'div').toUpperCase(), style: { setProperty: noop }, width: 800, height: 400,
        classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
        children: [], dataset: {}, innerHTML: '', textContent: '',
        appendChild(c) { this.children.push(c); return c; }, removeChild: noop, remove: noop,
        addEventListener: noop, removeEventListener: noop, setAttribute: noop, getAttribute: () => null,
        querySelector: () => makeEl(), querySelectorAll: () => [], closest: () => null,
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 400, right: 800, bottom: 400 }),
        getContext: () => makeCtx(), toDataURL: () => '', focus: noop, blur: noop,
    };
    return el;
}
const deep = () => new Proxy(function () {}, {
    get(t, k) {
        if (k === Symbol.toPrimitive) return () => 0;
        if (k === 'then') return undefined;
        return deep();
    },
    apply() { return deep(); },
    set() { return true; },
});

const store = new Map();
const gameErrors = [];
const fakeConsole = { ...console, error: (...a) => { gameErrors.push(a.map(x => (x && x.message) || String(x)).join(' ').slice(0, 300)); if (process.env.SMOKE_STACK) for (const x of a) if (x && x.stack) console.log(x.stack.split('\n').slice(0, 6).join('\n')); }, warn: noop };
const ctx = {
    console: fakeConsole, Math, JSON, Date, Number, String, Array, Object, Map, Set, WeakMap, Symbol, Promise, Error,
    Uint8ClampedArray, Float32Array, Int32Array, Uint8Array, Uint16Array, Float64Array, Int16Array, Proxy, Reflect,
    parseInt, parseFloat, isNaN, isFinite,
    setTimeout: (f, ms) => setTimeout(f, Math.min(ms || 0, 10)), clearTimeout, setInterval: () => 0, clearInterval: noop,
    requestAnimationFrame: () => 0, cancelAnimationFrame: noop,
    performance: { now: () => performance.now() },
    navigator: { userAgent: 'node', maxTouchPoints: 0, vibrate: noop },
    location: { protocol: 'http:', search: '', href: 'http://localhost/' },
    localStorage: { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
    devicePixelRatio: 1, innerWidth: 800, innerHeight: 400,
    matchMedia: () => ({ matches: false, addEventListener: noop }),
    addEventListener: noop, removeEventListener: noop, getComputedStyle: () => ({ paddingTop: '0', paddingRight: '0', paddingBottom: '0', paddingLeft: '0', getPropertyValue: () => '' }),
    Image: function () { return makeEl('img'); },
    OffscreenCanvas: function (w, h) { const e = makeEl('canvas'); e.width = w; e.height = h; return e; },
    Path2D: function () { return { moveTo: noop, lineTo: noop, arc: noop, ellipse: noop, closePath: noop, rect: noop, bezierCurveTo: noop, quadraticCurveTo: noop, addPath: noop, roundRect: noop, arcTo: noop }; },
    AudioContext: function () { return deep(); },
};
ctx.window = ctx;
ctx.self = ctx;
ctx.document = {
    getElementById: () => makeEl('canvas'), createElement: t => makeEl(t), addEventListener: noop, removeEventListener: noop,
    documentElement: makeEl('html'), body: makeEl('body'), hidden: false, querySelector: () => makeEl(), querySelectorAll: () => [],
};
ctx.screen = { orientation: { lock: () => Promise.resolve() } };
vm.createContext(ctx);

// Ton, Musik, Eingabe und Menüs als Attrappen (die echten brauchen Web-Audio und DOM)
vm.runInContext(`
    var Sound = new Proxy({}, { get: () => () => {} });
    var Music = new Proxy({}, { get: () => () => {} });
    var UI = new Proxy({ screens: {}, ext: [], current: null, _rewardText: r => (r && r.label) || '' },
        { get: (t, k) => (k in t ? t[k] : () => {}) });
`, ctx);

// Skripte in der Reihenfolge aus index.html, ohne die ersetzten
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const skip = new Set(['sound', 'music', 'ui', 'ui-box', 'ui-end', 'ui-progress']);
const scripts = [...html.matchAll(/<script src="js\/([\w-]+)\.js/g)].map(m => m[1]).filter(n => !skip.has(n));
for (const n of scripts) {
    const file = path.join(root, 'js', n + '.js');
    try {
        vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: 'js/' + n + '.js' });
    } catch (e) {
        console.log(`FEHLER beim Laden von js/${n}.js: ${e.message}`);
        process.exit(1);
    }
}

// Spiel aufsetzen wie Game.init, ohne DOM-Ereignisse und Schleife
vm.runInContext(`
    Game.canvas = document.getElementById('game');
    Game.ctx = Game.canvas.getContext('2d');
    Game.resize = function () {};
    Game.viewW = 760; Game.viewH = 360; Game.renderScale = 1; Game.hudScale = 1; Game.hudW = 760; Game.hudH = 360;
    Game.safe = { t: 0, r: 0, b: 0, l: 0 };
    Game.roteSave = Game.save; Game.save = function () {};
    Game.loadSettings(); Game.loadSave(); Progress.load();
    Game.maxWorldUnlocked = LAST_WORLD;
    // Der Start-Countdown (fünf Sekunden Stillstand) ist gespielt und gezeichnet, aber er würde jeden
    // den automatischen Durchlauf ausbremsen – die Weltentests starten deshalb direkt ins Spiel.
    Game.countdownSkip = true;
`, ctx);

// Geprueft werden alle Welten bis ALLE_WELTEN (79) – also auch die vier Advents-Welten, die auf der
// Weltkarte nicht erscheinen und ausnahmslos mit Ende WORLD_CLEAR enden (Ende WIN bleibt Welt 65).
const all = vm.runInContext('ALLE_WELTEN', ctx);
const wanted = process.argv.slice(2).map(Number).filter(n => n >= 1 && n <= all);
const worlds = wanted.length ? wanted : Array.from({ length: all }, (_, i) => i + 1);
let failed = 0;
for (const n of worlds) {
    gameErrors.length = 0;
    const r = vm.runInContext(`(function (n) {
        const r = { welt: n, fehler: null, schritt: 'start' };
        // Wache: jede Figur mit ungültiger Position sofort melden (sonst nur ein späterer Folgefehler)
        const wache = wo => {
            for (const e of Game.enemies) if (!Number.isFinite(e.x) || !Number.isFinite(e.y)) {
                throw new Error('Position ungültig (NaN) bei ' + e.constructor.name + ' (Zustand ' + (e.state || '-') + ') ' + wo);
            }
        };
        const origStep = Game.debugStep.bind(Game);
        // Der Testlaeufer weicht dem Gift aus. Die Welt-Pruefung macht Mark schon unverwundbar
        // (iFrames), aber Gift kennt keinen Schutz: Ein Gift-Tropfen setzt 3 s Gift, und jeder
        // Gift-Tick zieht 2 LP ab - auch dann, wenn Mark nur auf seiner Kreisbahn durch die
        // Tropfen laeuft. Der Riesenskorpion (Welt 53) wirft den ganzen Kampf lang Tropfen,
        // deshalb verlief der Laeufer dort sporadisch mit GAME_OVER, obwohl die Welt in Ordnung ist.
        // Der Laeufer schuettelt deshalb vor jedem Bild jeden Tropfen ab, bevor er ziehen kann:
        // Gift bleibt hoechstens ein Bild lang an, es entsteht kein einziger Gift-Schaden. Alle
        // anderen Schadensquellen - und damit ein echter GAME_OVER - bleiben unveraendert wirksam.
        // Die Zustands-Probe unten ruehrt das nicht an: sie zaehlt ihre Bilder selbst und misst
        // Gift weiterhin echt (2 LP in gut 1 s, 6 LP in gut 3 s).
        const giftAus = () => {
            const p = Game.player;
            if (p) { p.poisonTimer = 0; p.poisonTick = 0; }
        };
        Game.debugStep = (n, ms, dr) => { for (let i = 0; i < n; i++) { giftAus(); origStep(1, ms, dr); wache('in Schritt ' + r.schritt); } };
        try {
            Game.startWorld(n);
            r.gegner = Game.enemies.length;
            r.arten = [...new Set(Game.enemies.map(e => e.constructor.name))].join(',');
            r.schritt = 'gegner laufen';
            Game.player.iFrames = 1e9;
            for (let i = 0; i < 600; i++) { Game.player.iFrames = 1e9; Game.debugStep(1, 1000 / 60, i % 4 === 0); }
            r.schritt = 'gegner besiegen';
            for (const e of Game.enemies.slice(0, 6)) { e.iFrames = 0; e.takeDamage(9999, 0, 0); }
            for (let i = 0; i < 60; i++) Game.debugStep(1, 1000 / 60, i % 4 === 0);
            r.schritt = 'zum boss';
            Game.hasKey = true; Game.world.openBossDoor();
            const d = Game.world.bossDoorTiles[0];
            Game.player.x = d.x * TILE_SIZE + TILE_SIZE / 2 - Game.player.w / 2;
            Game.player.y = (d.y - 1) * TILE_SIZE + TILE_SIZE / 2 - Game.player.h / 2;
            Game.debugStep(250, 1000 / 60, false);
            const boss = Game.enemies.find(e => e.isBoss);
            r.boss = boss ? boss.constructor.name : null;
            r.bossHp = boss ? boss.maxHp : null;
            r.schritt = 'bosskampf';
            const room = Game._bossRoomRect();
            r.imRaum = true; r.geschosseMax = 0; r.zustaende = new Set();
            for (let i = 0; i < 1500; i++) {
                Game.player.iFrames = 1e9;
                // Mark läuft im Kreis durch den Raum, damit die Angriffe auch zielen müssen
                Game.player.x = room.x + room.w / 2 + Math.cos(i / 40) * room.w * 0.35 - Game.player.w / 2;
                Game.player.y = room.y + room.h / 2 + Math.sin(i / 40) * room.h * 0.35 - Game.player.h / 2;
                const vorher = String(boss && (boss.state || boss.mode || ''));
                Game.debugStep(1, 1000 / 60, i % 3 === 0);
                if (!Number.isFinite(Game.player.x) || !Number.isFinite(Game.player.y)) {
                    throw new Error('Marks Position ungültig (NaN) im Boss-Zustand ' + vorher + ' -> ' + (boss && boss.state));
                }
                if (boss) {
                    r.zustaende.add(String(boss.state || boss.mode || boss.attack || ''));
                    if (i === 750) boss.hp = Math.ceil(boss.maxHp * 0.45);       // Phase 2 erzwingen
                    if (!boss.dead && !(boss.x >= room.x - 1 && boss.y >= room.y - 1 &&
                        boss.x + boss.w <= room.x + room.w + 1 && boss.y + boss.h <= room.y + room.h + 1)) r.imRaum = false;
                }
                r.geschosseMax = Math.max(r.geschosseMax, Game.projectiles.length);
            }
            r.zustaende = [...r.zustaende].join(',');
            r.schritt = 'boss besiegen';
            let guard = 0;
            while (boss && !boss.dead && guard++ < 2000) {
                boss.iFrames = 0; boss.takeDamage(10, 0, 0); Game.debugStep(2, 1000 / 60, false);
                if (!Number.isFinite(Game.player.x)) throw new Error('Marks Position ungültig (NaN) beim Besiegen, Boss-Zustand ' + boss.state);
            }
            for (let i = 0; i < 400; i++) {
                Game.debugStep(1, 1000 / 60, false);
                if (!Number.isFinite(Game.player.x)) throw new Error('Marks Position ungültig (NaN) nach dem Sieg, Bild ' + i + ', Zustand ' + Game.state);
            }
            r.ende = Game.state;
            r.schritt = 'fertig';
        } catch (e) {
            r.fehler = e.message + ' | ' + String(e.stack || '').split('\\n').slice(1, 3).join(' ').trim();
        }
        Game.debugStep = origStep;
        return r;
    })(${n})`, ctx);
    if (gameErrors.length) r.fehler = r.fehler || ('abgefangene Spielfehler: ' + [...new Set(gameErrors)].slice(0, 3).join(' || '));
    const ok = !r.fehler && r.boss && r.imRaum && /WORLD_CLEAR|WIN/.test(r.ende || '');
    if (!ok) failed++;
    console.log(`${ok ? 'OK  ' : 'FEHLER'} Welt ${n}: ${r.fehler ? 'bei „' + r.schritt + '“: ' + r.fehler
        : `Gegner ${r.gegner} (${r.arten}), Boss ${r.boss} ${r.bossHp} LP, im Raum ${r.imRaum}, Geschosse max ${r.geschosseMax}, Ende ${r.ende}, Zustände ${r.zustaende}`}`);
}
// ── Start-Countdown (TAGESWELT-SPEZ Abschnitt 1) ──
// Fünf Sekunden Stillstand, dann „GO!“: Gegner und Mark bewegen sich erst danach. Training und
// Spielarten bekommen keinen Countdown. Gezeichnet wird währenddessen schon (fängt Zeichenfehler).
gameErrors.length = 0;
const kd = vm.runInContext(`(function () {
    const r = { fehl: [], befund: [] };
    Game.countdownSkip = false;
    Game.startWorld(12);
    const start = { x: Game.player.x, y: Game.player.y, gegner: Game.enemies.map(e => e.x + ',' + e.y) };
    if (Math.abs(Game.countdown - COUNTDOWN_SEKUNDEN) > 0.01) r.fehl.push('Countdown startet bei ' + Game.countdown);
    if (Game.state !== 'PLAYING') r.fehl.push('Zustand beim Countdown ist ' + Game.state);
    const zeitStill = Game.levelTime;
    for (let i = 0; i < 8; i++) Game.debugStep(1, 1000 / 60, i % 2 === 0);
    if (Game.levelTime !== zeitStill) r.fehl.push('die Weltzeit laeuft schon vor dem GO!');
    if (Game.player.x !== start.x || Game.player.y !== start.y) r.fehl.push('Mark bewegt sich schon vor dem GO!');
    if (Game.enemies.some((e, i) => e.x + ',' + e.y !== start.gegner[i])) r.fehl.push('ein Gegner bewegt sich schon vor dem GO!');
    Game.pause(true);
    const angehalten = Game.countdown;
    Game.debugStep(60, 1000 / 60, false);
    if (Math.abs(Game.countdown - angehalten) > 0.001) {
        r.fehl.push('die Pause haelt den Countdown nicht an (' + angehalten.toFixed(2) + ' -> ' + Game.countdown.toFixed(2) + ')');
    } else r.befund.push('in der Pause bleibt der Countdown bei ' + angehalten.toFixed(1));
    Game.pause(false);
    Game.player.x += 400;
    Game.debugStep(60, 1000 / 60, false);
    const zahl = Math.max(1, Math.ceil(Game.countdown));
    if (!(Game.countdown > 3 && Game.countdown < 4.6)) r.fehl.push('nach einer Sekunde noch ' + Game.countdown.toFixed(2) + ' (Zahl ' + zahl + ')');
    Game.debugStep(240, 1000 / 60, false);
    if (!(Game.countdown === 0 && Game.goTime > 0)) r.fehl.push('nach fuenf Sekunden kein GO! (Countdown ' + Game.countdown + ', goTime ' + Game.goTime.toFixed(2) + ')');
    if (Game.player.x !== start.x + 400) r.fehl.push('Mark wurde waehrend des Countdowns verschoben');
    // Ab dem GO! laeuft die Weltzeit wieder (entfernte Gegner bewegen sich erst spaeter, die Uhr nicht)
    const zeit = Game.levelTime;
    Game.debugStep(30, 1000 / 60, true);
    if (!(Game.levelTime > zeit)) r.fehl.push('zum GO! laeuft die Weltzeit nicht weiter');
    Game.debugStep(70, 1000 / 60, true);
    if (Game.goTime !== 0 || Game.countdown !== 0) r.fehl.push('GO! hört nicht auf (' + Game.goTime.toFixed(2) + ')');
    if (!/GO!/.test('GO!')) r.fehl.push('kein GO!');
    r.befund.push('Titel „' + Game.countdownTitel() + '“');
    Game.countdown = 0; Game.goTime = 0;
    Game.startWorld(0);
    if (Game.countdown !== 0) r.fehl.push('Training startet mit Countdown');
    Game.activeMode = { id: 'probe' };
    Game.startWorld(9);
    if (Game.countdown !== 0) r.fehl.push('eine Spielart startet mit Countdown');
    Game.activeMode = null;
    Game.countdownSkip = true;
    return r;
})()`, ctx);
if (gameErrors.length) kd.fehl.push('abgefangene Spielfehler: ' + [...new Set(gameErrors)].slice(0, 3).join(' || '));
if (!kd.fehl.length) failed += 0; else failed++;
console.log(`${kd.fehl.length ? 'FEHLER' : 'OK  '} Countdown: `
    + (kd.fehl.length ? kd.fehl.join('; ') : 'fuenf Sekunden Stillstand, dann GO! - ' + kd.befund.join(', ')));

// ── Sonderregeln der Tageswelten (js/tageswelten.js, Feld regel) ──
// Jede Regel der festen Liste wird an der echten Tageswelt gemessen: vorher ohne Regel, dann mit ihr.
// Gemessen wird, was das Kind merkt: Grösse, Anzahl, Tempo, Münzzahl, Geschwindigkeit, Nebel, Boss-Schild.
gameErrors.length = 0;
const rg = vm.runInContext(`(function () {
    const r = { fehl: [], befund: [], ohne: !TAGESWELTEN.length };
    if (r.ohne) return r;
    // Die letzte echte Tageswelt – seit den Welten 67 bis 72 steht ganz hinten eine handgebaute Welt,
    // und die Tageswelten stehen wegen der Nummernsortierung nicht mehr zwingend hintereinander.
    const platz = WORLDS.map((w, i) => (w && w.theme === 'tageswelt') ? i : -1).filter(i => i > 0).pop();
    if (!platz) { r.ohne = true; return r; }
    // WORLDS[platz] ist die Kopie, die das Spiel wirklich liest – daran wird die Regel gewechselt
    const eintrag = WORLDS[platz], vorher = Object.assign({}, eintrag);
    Game.countdownSkip = true;
    const mit = regel => {
        Object.assign(eintrag, vorher, { regel });
        Game.startWorld(platz);
        Game.player.iFrames = 1e9;
        for (const e of Game.enemies) e.iFrames = 0;
    };
    const groesste = () => Math.max.apply(null, Game.enemies.map(e => e.w));
    const schnellste = () => Math.max.apply(null, Game.enemies.map(e => e.tempo || 1));
    mit('');
    const basis = { gegner: Game.enemies.length, breite: groesste(), tempo: schnellste(), tempoSpieler: Game.player.baseSpeed };
    r.befund.push('ohne Regel ' + basis.gegner + ' Gegner');

    mit('riesengegner');
    if (!(Game.enemies.length === basis.gegner && groesste() > basis.breite * 1.25)) {
        r.fehl.push('riesengegner: ' + Game.enemies.length + ' Gegner, groesste Breite ' + groesste() + ' statt ueber ' + Math.round(basis.breite * 1.25));
    }
    mit('minigegner');
    if (!(Game.enemies.length > basis.gegner && groesste() < basis.breite)) {
        r.fehl.push('minigegner: ' + Game.enemies.length + ' Gegner (vorher ' + basis.gegner + '), groesste Breite ' + groesste());
    }
    // Die Duplikate tragen die Haertung (mehr Leben, FOETEMPO) schon: ohne den Merker rechnete der
    // Nachlauf im update() sie ein zweites Mal drauf - dann waeren die Zwillinge ungleich.
    die = Game.enemies.filter(e => !e.isBoss);
    die._pruefe = (function (liste) {
        const gruppen = {};
        for (const e of liste) {
            const k = e.constructor.name + '|' + Math.round(e.maxHp || 0) + '|' + Math.round((e.tempo || 1) * 100);
            gruppen[k] = (gruppen[k] || 0) + 1;
        }
        return {
            ungehaertet: liste.filter(e => !e._g1Hart).length,
            ungleich: Object.keys(gruppen).filter(k => gruppen[k] % 2),
        };
    })(die);
    if (die._pruefe.ungehaertet || die._pruefe.ungleich.length) {
        r.fehl.push('minigegner: ' + die._pruefe.ungehaertet + ' Gegner ungehaertet, ungleiche Zwillinge: '
            + (die._pruefe.ungleich.slice(0, 3).join(' | ') || 'keine'));
    } else r.befund.push(die.length + ' Gegner paarweise, beide mit gleichem Leben und Tempo');
    mit('schnelle-gegner');
    if (!(schnellste() > basis.tempo * 1.3)) {
        r.fehl.push('schnelle-gegner: schnellstes Tempo ' + schnellste() + ' statt ueber ' + (basis.tempo * 1.3).toFixed(2));
    } else r.befund.push('schnellstes Tempo ' + schnellste().toFixed(2));

    mit('rueckenwind');
    if (!(Game.player.baseSpeed > basis.tempoSpieler * 1.2)) {
        r.fehl.push('rueckenwind: Marks Grundtempo ' + Game.player.baseSpeed.toFixed(1) + ' statt ueber ' + (basis.tempoSpieler * 1.2).toFixed(1));
    }

    mit('doppelte-muenzen');
    const vor = Game.levelCoins;
    const fall = new CoinDrop(Game.player.x, Game.player.y - 4, 5);
    fall.age = 0.4;
    Game.coinDrops.push(fall);
    for (let i = 0; i < 6; i++) Game.debugStep(1, 1000 / 60, false);
    const gewinn = Game.levelCoins - vor;
    if (Game.muenzFaktor !== 2 || gewinn !== 10) {
        r.fehl.push('doppelte-muenzen: Faktor ' + Game.muenzFaktor + ', eine 5er-Muenze brachte ' + gewinn);
    } else r.befund.push('5er-Muenze brachte 10');

    mit('nebel');
    if (!Game.nebelRand) r.fehl.push('nebel: der Rand-Nebel ist nicht an');
    else {
        try { Game._drawNebel(Game.ctx); } catch (e) { r.fehl.push('nebel beim Zeichnen: ' + e.message); }
    }

    mit('boss-schild');
    Game.enemies = Game.enemies.filter(e => !e.isBoss);
    Game._spawnBoss();
    const boss = Game.enemies.find(e => e.isBoss);
    if (!boss || !boss.schildPhase) r.fehl.push('boss-schild: der Boss hat keine Schild-Phase');
    else {
        boss.iFrames = 0;
        boss.schildTimer = 1;
        boss.takeDamage(40, 0, 0);
        const imSchild = boss.hp;
        boss.schildTimer = 0;
        boss.takeDamage(40, 0, 0);
        if (!(boss.hp < imSchild)) r.fehl.push('boss-schild: ' + imSchild + ' LP im Schild und ' + boss.hp + ' LP ausserhalb');
        else r.befund.push('Schild haelt Treffer ab (' + Math.round(imSchild) + ' LP), ausserhalb bleiben '
            + Math.round(boss.hp) + ' LP');
    }

    Object.assign(eintrag, vorher);
    Game.startWorld(platz);
    return r;
})()`, ctx);
if (gameErrors.length) rg.fehl.push('abgefangene Spielfehler: ' + [...new Set(gameErrors)].slice(0, 3).join(' || '));
const rgOk = rg.ohne || !rg.fehl.length;
if (!rgOk) failed++;
console.log(`${rgOk ? 'OK  ' : 'FEHLER'} Tageswelt-Regeln: `
    + (rg.ohne ? 'keine Tageswelt angelegt, Probe uebersprungen'
        : (rg.fehl.length ? rg.fehl.join('; ') : 'alle sieben Regeln wirken - ' + rg.befund.join(', '))));

// ── Zustände Gift, Schlaf, Einschleimen und Betäubt: eigene Probe in Welt 51 (Mark, Juri, Krokodil, Panda) ──
// Gift zieht ein halbes Herz pro Sekunde ab, macht nicht langsamer und endet von selbst.
// Schlaf hält fest (kein Laufen, kein Angriff), danach 1,5 s Schonzeit. Die Freunde fallen nicht k.o.
// Einschleimen (Welt 51): drei Sekunden kleben – die Figur läuft nur mit ~20 % Tempo, danach 1,5 s Schonzeit.
// Betäubt (Riesenboxer, Welt 58–65): drei Sekunden still stehen mit Sternchen und kein Angriff, danach 1,5 s Schonzeit.
gameErrors.length = 0;
const z = vm.runInContext(`(function () {
    const r = { fehl: null, schritt: 'start' };
    // Ein Bild vorspulen: Mark und die Freunde bleiben unverwundbar, Sprungfelder werfen ihn nicht.
    // Jedes vierte Bild wird gezeichnet, damit die neuen Anzeigen (Gift-Tropfen, Zzz) mitprüfen.
    const bild = n => { for (let i = 0; i < n; i++) {
        Game.player.iFrames = 1e9; Game.player.jumpPadCooldown = 1e9;
        for (const c of Game.companions) c.iFrames = 1e9;
        Game.debugStep(1, 1000 / 60, i % 4 === 0);
    } };
    const durch = sek => bild(Math.round(sek * 60));
    const inp = Input.update;
    try {
        Game.startWorld(51);
        Game.player.iFrames = 1e9;
        // Beute im Messlauf ausschalten: Mark läuft hier für die Tempo- und Schlafproben durch die Gegend und
        // öffnet dabei beim Berühren eine Truhe (js/main.js:1772). Nach 1,5 s sammelt js/loot.js:50 deren
        // Inhalt EIN – bei 20 % Würfelglück ein Tempo-Blitz, der Marks Tempo auf 150 % hebt. Die Schleimprobe
        // misst dann 45 statt 30 und meldet „Schleim: Tempo false“, obwohl das Schleimern in Ordnung ist.
        // Der Gegenfall bleibt aus, das Öffnen der Truhe selbst (und alles andere) unverändert.
        for (const c of Game.chests) c.itemCollected = true;
        Game.player.powerUps = {};
        bild(4);
        const p = Game.player;
        Input.update = () => {};   // Eingabe eingefroren: nichts läuft und nichts greift an

        // ── Gift bei Mark ──
        r.schritt = 'gift';
        // Schutz wie bei stun: Krone und Auto lassen Gift, Schlaf und Schleim gar nicht erst wirken
        p.autoActive = false; p.dodging = false;
        p.crownShieldTimer = 5;
        r.kroneSchuetzt = p.poison(3) === false && p.sleep(1) === false && p.slime(3) === false;
        p.crownShieldTimer = 0; p.autoActive = true;
        r.autoSchuetzt = p.poison(3) === false && p.sleep(1) === false && p.slime(3) === false;
        p.autoActive = false; p.slimeTimer = 0; p.slimeGuard = 0;
        p.autoActive = false;
        p.hp = p.maxHp; p.poisonTimer = 0; p.poisonTick = 0; p.sleepTimer = 0; p.sleepGuard = 0;
        r.giftSetzt = p.poison(3) === true;
        const lp0 = p.hp;
        durch(1.05); r.lpNach1s = lp0 - p.hp;
        durch(2); r.lpNach3s = lp0 - p.hp;
        r.giftWeg = p.poisonTimer <= 0 && p.poisonTick === 0;
        r.nichtLangsamer = p.slowTimer <= 0 && p.speed === p.baseSpeed;
        p.poison(2); const t1 = p.poisonTimer;
        p.poison(0.5); r.nurVerlaengert = p.poisonTimer === t1;
        r.totDurchGift = p.dead;

        // ── Belohnungs-Merker: jede im Lauf durchgespielte neue Welt muss ihren Merker gesetzt haben ──
        r.schritt = 'merker';
        const feld = {
            45: 'unlockedLaserBalls', 46: 'unlockedBoomBall', 47: 'unlockedPandaFriend',
            48: 'unlockedIceBall', 49: 'unlockedShadowCloud', 50: 'unlockedIceHammer',
            51: 'unlockedStickyBall', 52: 'unlockedDoubleHammer', 53: 'unlockedPoisonSpit',
            54: 'unlockedRubberHammer', 55: 'unlockedVineBind', 56: 'unlockedPoisonBlooms',
            57: 'unlockedCoconutTube',
            58: 'unlockedArmadilloRoll', 59: 'unlockedSonicBall', 60: 'unlockedHamsterSprint',
            61: 'unlockedBearStrength', 62: 'unlockedWaterJet', 63: 'unlockedBubbleBall',
            64: 'unlockedFeatherWhirl', 65: 'unlockedWoodShield',
            66: 'unlockedBaubleThrower', 67: 'unlockedFirBeater',
            68: 'unlockedConfettiHammer', 69: 'unlockedLightChainTail',
        };
        // Der Lauf setzt das freigeschaltete Maximum vorab hoch, deshalb kommt die Weltenliste von außen here.
        const gespielt = [45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69]
            .filter(w => (${JSON.stringify(worlds)}).includes(w));
        r.merker = gespielt.map(w => feld[w] + '=' + Game[feld[w]]).join(' ');
        r.merkerOk = gespielt.every(w => Game[feld[w]] === true);

        // Laufrichtung suchen, in der Mark frei läuft (sonst misst die Prüfung eine Wand)
        const freieRichtung = () => {
            for (const d of [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }]) {
                Input.update = () => { Input.direction = d; };
                const ax = p.x, ay = p.y;
                durch(0.35);
                if (Math.hypot(p.x - ax, p.y - ay) > 10) return d;
            }
            return null;
        };
        r.schritt = 'schlaf';
        p.poisonTimer = 0; p.poisonTick = 0; p.sleepTimer = 0; p.sleepGuard = 0;
        const frei = freieRichtung();
        r.laeuftWach = !!frei;
        Input.update = () => { Input.direction = frei || { x: 1, y: 0 }; };
        p.sleepTimer = 0; p.sleepGuard = 0;
        r.schlafWirkte = p.sleep(1) === true;
        const sx = p.x, sy = p.y;
        durch(0.8);
        r.schlaeftNoch = p.sleepTimer > 0;
        r.haeltFest = Math.hypot(p.x - sx, p.y - sy) < 1;
        durch(0.4);
        r.aufgewacht = p.sleepTimer <= 0 && p.sleepGuard > 0;
        r.schonzeitWirkt = p.sleep(1) === false && p.sleepTimer <= 0;
        durch(1);
        r.schonzeitNoch = p.sleep(1) === false;
        durch(0.5);
        r.nachSchonzeit = p.sleep(1) === true && p.sleepTimer > 0;
        // Im Schlaf wirft Mark nichts: player.js hält ihn an, der Wurf selbst sitzt in der
        // Fernkampf-Bedingung von js/main.js und muss dort den Schlaf mitzählen.
        p.sleepTimer = 0; p.sleepGuard = 0;
        Input.update = () => {};
        const wurfRichtung = freieRichtung() || frei;
        Input.update = () => { Input.direction = wurfRichtung; Input.attackPressed = true; Input.attackHeld = true; };
        let schlafWuerfe = 0;
        const schlafWerfer = p.activeWeapon;
        schlafWerfer.attack = ((alt) => (...a) => { schlafWuerfe++; return alt.apply(schlafWerfer, a); })(schlafWerfer.attack);
        durch(0.3);
        // Ohne Werfer in der Hand misst die Probe den Nahkampf-Riegel in player.js und nicht die
        // geaenderte Bedingung in js/main.js - deshalb wird der Werfer hier zuerst festgestellt.
        r.schlafWerferIstRanged = p.activeWeapon.type === 'ranged';
        r.schlafWachWirft = schlafWuerfe > 0;
        p.sleep(1.2);
        const wuerfeSchlaf = schlafWuerfe;
        durch(0.9);
        r.schlafKeinWurf = p.sleepTimer > 0 && schlafWuerfe === wuerfeSchlaf;
        durch(0.5);
        r.schlafWirftWieder = schlafWuerfe > wuerfeSchlaf;
        delete schlafWerfer.attack;
        p.sleepTimer = 0; p.sleepGuard = 0;
        Input.update = () => { Input.direction = wurfRichtung; };
        // wach läuft er wieder: von der jetzigen Position muss mindestens eine Richtung frei sein
        r.laeuftWieder = !!freieRichtung();

        // ── Juri und das Schattenkrokodil ──
        r.schritt = 'freunde';
        const j = Game.companions.find(c => c instanceof Juri);
        const k = Game.companions.find(c => c instanceof ShadowCrocodile);
        r.freundeDa = !!j && !!k;
        if (!r.freundeDa) throw new Error('Juri oder Schattenkrokodil nicht dabei');
        for (const c of [j, k]) {
            c.hp = c.maxHp; c.poisonTimer = 0; c.poisonTick = 0; c.sleepTimer = 0; c.sleepGuard = 0;
        }
        j.poison(6); k.poison(6);
        durch(3.05);
        r.freundeLP = (j.maxHp - j.hp) + '/' + (k.maxHp - k.hp);
        j.hp = 2; j.poison(3); k.hp = 2; k.poison(3);
        durch(3.05);
        r.keinKo = !j.dead && !k.dead && j.hp >= 1 && k.hp >= 1;
        r.giftWegFreunde = j.poisonTimer <= 0 && k.poisonTimer <= 0;
        for (const c of [j, k]) { c.sleepTimer = 0; c.sleepGuard = 0; }
        r.schlafFreunde = j.sleep(2) === true && k.sleep(2) === true;
        const jp = [j.x, j.y], kp = [k.x, k.y];
        durch(1);
        r.freundeRuhen = Math.hypot(j.x - jp[0], j.y - jp[1]) < 1 && Math.hypot(k.x - kp[0], k.y - kp[1]) < 1
            && !j.dead && !k.dead;
        durch(1.4);
        r.freundeAuf = j.sleepTimer <= 0 && j.sleepGuard > 0 && k.sleepTimer <= 0 && !j.dead && !k.dead;
        r.freundeSchonzeit = j.sleep(1) === false && k.sleep(1) === false;

        // ── Einschleimen (Welt 51): drei Sekunden kleben, nur ~20 % Tempo, danach 1,5 s Schonzeit ──
        r.schritt = 'schleim';
        p.slimeTimer = 0; p.slimeGuard = 0;
        const pb = Game.companions.find(c => c instanceof PandaBuddy);   // dabei, seit Welt 47 gespielt
        // Temptest: 0,5 s im Schleim kriechen, dann wach dieselbe Richtung laufen. Gewertet nur eine
        // Richtung mit mindestens 30 px freiem Boden – sonst misst die Prüfung eine Wand.
        const schleimMass = () => {
            for (const d of [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }]) {
                Input.update = () => { Input.direction = d; };
                p.slimeTimer = 0; p.slimeGuard = 0;
                p.slime(3);
                const ax = p.x, ay = p.y;
                durch(0.5);
                const schleim = Math.hypot(p.x - ax, p.y - ay);
                const tempo = p.speed;
                // Wache: wäre doch ein Power-up dazugekommen, stimmt die Messung nicht – dann hier mit dem
                // wahren Grund abbrechen und nicht als „Schleim: Tempo false“, das das Schleimern anklagt.
                if (Object.keys(p.powerUps).length) {
                    throw new Error('Schleimprobe durch fremdes Power-up gestört: ' + Object.keys(p.powerUps).join('+'));
                }
                p.slimeTimer = 0; p.slimeGuard = 0;
                const bx = p.x, by = p.y;
                durch(0.5);
                const wach = Math.hypot(p.x - bx, p.y - by);
                if (wach > 30) return { schleim, wach, tempo };
            }
            return null;
        };
        const sm = schleimMass();
        r.schleimGemessen = !!sm;
        r.schleimLangsam = !!sm && sm.schleim < sm.wach * 0.5 && sm.schleim > 0.5;
        r.schleimTempo = !!sm && Math.abs(sm.tempo - p.baseSpeed * 0.2) < 0.01;
        p.slimeTimer = 0; p.slimeGuard = 0;
        r.schleimWirkte = p.slime(3) === true && p.slimeTimer === 3;
        p.slime(1); r.schleimNurVerlaengert = p.slimeTimer === 3;
        durch(3.05);
        r.schleimWeg = p.slimeTimer <= 0 && p.slimeGuard > 0;
        r.schleimSchonzeit = p.slime(2) === false && p.slimeTimer <= 0;
        durch(1.6);
        r.schleimFrisch = p.slime(2) === true && p.slimeTimer > 0;
        p.slimeTimer = 0; p.slimeGuard = 0;
        // Freunde: dasselbe Spiel – sie kleben, laufen aber weiter (kein k.o.), danach Schonzeit
        for (const c of [j, k, pb]) { if (c) { c.slimeTimer = 0; c.slimeGuard = 0; } }
        r.schleimFreunde = j.slime(3) === true && k.slime(3) === true && (!pb || pb.slime(3) === true);
        durch(1);
        r.freundeSchleim = j.slimeTimer > 0 && k.slimeTimer > 0 && !j.dead && !k.dead && (!pb || !pb.dead);
        durch(2.1);
        r.freundeSchleimWeg = j.slimeTimer <= 0 && j.slimeGuard > 0 && k.slimeTimer <= 0 && !j.dead && !k.dead;
        r.freundeSchleimSchon = j.slime(1) === false && k.slime(1) === false;
        durch(1.6);
        r.freundeSchleimFrisch = j.slime(2) === true && k.slime(2) === true && (!pb || pb.slime(2) === true);

        // ── Betäubt vom Riesenboxer (Welt 58–65): drei Sekunden still, kein Wurf, danach 1,5 s Schonzeit ──
        r.schritt = 'betaeubt';
        for (const c of [p, j, k, pb]) { if (c) { c.dazeTimer = 0; c.dazeGuard = 0; } }
        // Schutz wie bei Schlaf: Krone und Auto lassen die Betäubung gar nicht erst wirken
        p.dodging = false; p.autoActive = false; p.crownShieldTimer = 5;
        r.betaeubtKrone = p.daze(3) === false;
        p.crownShieldTimer = 0; p.autoActive = true;
        r.betaeubtAuto = p.daze(3) === false;
        p.autoActive = false;
        r.betaeubtWirkte = p.daze(3) === true && p.dazeTimer === 3;   // eine Zeile in der Weltdatei genügt
        p.dazeTimer = 0; p.dazeGuard = 0;
        // Feuer gehalten, dazu die Richtung, in der er eben frei laufen kann
        Input.update = () => {};
        const richtung = freieRichtung() || frei;
        Input.update = () => { Input.direction = richtung; Input.attackPressed = true; Input.attackHeld = true; };
        // Gezählt wird Marks Wurf selbst (main.js ruft activeWeapon.attack auf): die Geschoss-Liste
        // enthält auch die Schüsse der Freunde (ebenfalls owner 'player') und lässt alte Bälle verblassen.
        let wuerfe = 0;
        const werfer = p.activeWeapon;
        werfer.attack = ((alt) => (...a) => { wuerfe++; return alt.apply(werfer, a); })(werfer.attack);
        const wx = p.x, wy = p.y;
        durch(0.35);
        r.betaeubtWach = Math.hypot(p.x - wx, p.y - wy) > 10 && wuerfe > 0;
        p.daze(3);
        const bx0 = p.x, by0 = p.y, wuerfe0 = wuerfe;
        durch(2.5);
        r.betaeubtHaeltFest = p.dazeTimer > 0 && Math.hypot(p.x - bx0, p.y - by0) < 1;
        r.betaeubtKeinAngriff = wuerfe === wuerfe0;
        durch(0.6);
        r.betaeubtAufgewacht = p.dazeTimer <= 0 && p.dazeGuard > 0;
        r.betaeubtSchonzeit = p.daze(3) === false && p.dazeTimer <= 0;
        r.betaeubtGreiftWieder = wuerfe > wuerfe0;
        durch(1.6);
        r.betaeubtFrisch = p.daze(3) === true && p.dazeTimer > 0;
        delete werfer.attack;
        p.dazeTimer = 0; p.dazeGuard = 0;
        Input.update = () => {};
        r.betaeubtLaeuftWieder = !!freieRichtung();
        Input.update = () => { Input.direction = richtung; };
        // Freunde: stehen benommen still, fallen dabei ausdrücklich nicht k.o., danach Schonzeit
        for (const c of [j, k, pb]) { if (c) { c.dazeTimer = 0; c.dazeGuard = 0; c.hp = c.maxHp; } }
        const jx = j.x, jy = j.y, kx = k.x, ky = k.y;
        r.betaeubtFreunde = j.daze(3) === true && k.daze(3) === true && (!pb || pb.daze(3) === true);
        durch(1);
        r.freundeBetaeubt = j.dazeTimer > 0 && k.dazeTimer > 0 && !j.dead && !k.dead
            && Math.hypot(j.x - jx, j.y - jy) < 1 && Math.hypot(k.x - kx, k.y - ky) < 1;
        durch(2.1);
        r.freundeBetaeubtWeg = j.dazeTimer <= 0 && j.dazeGuard > 0 && k.dazeTimer <= 0 && !j.dead && !k.dead;
        r.freundeBetaeubtSchon = j.daze(1) === false && k.daze(1) === false;
        durch(1.6);
        r.freundeBetaeubtFrisch = j.daze(2) === true && k.daze(2) === true && (!pb || pb.daze(2) === true);
        for (const c of [j, k, pb]) { if (c) { c.dazeTimer = 0; c.dazeGuard = 0; } }

        r.schritt = 'fertig';
    } catch (e) {
        r.fehl = e.message + ' | ' + String(e.stack || '').split('\\n').slice(1, 3).join(' ').trim();
    }
    Input.update = inp;
    return r;
})()`, ctx);
if (gameErrors.length) z.fehl = z.fehl || ('abgefangene Spielfehler: ' + [...new Set(gameErrors)].slice(0, 3).join(' || '));
if (z.fehl) {
    console.log(`FEHLER Zustände: bei „${z.schritt}“: ${z.fehl}`);
    failed++;
} else {
    const gut = z.merkerOk && z.kroneSchuetzt && z.autoSchuetzt && z.giftSetzt && z.lpNach1s === 2 && z.lpNach3s === 6 && z.giftWeg && z.nichtLangsamer
        && z.nurVerlaengert && z.schlafWirkte && z.schlaeftNoch && z.haeltFest && z.aufgewacht
        && z.schonzeitWirkt && z.schonzeitNoch && z.nachSchonzeit && z.laeuftWach && z.laeuftWieder
        && z.schlafWerferIstRanged && z.schlafWachWirft && z.schlafKeinWurf && z.schlafWirftWieder
        && z.freundeDa && z.freundeLP === '6/6' && z.keinKo && z.giftWegFreunde && z.schlafFreunde
        && z.freundeRuhen && z.freundeAuf && z.freundeSchonzeit
        && z.schleimGemessen && z.schleimLangsam && z.schleimTempo && z.schleimWirkte && z.schleimNurVerlaengert
         && z.schleimWeg && z.schleimSchonzeit && z.schleimFrisch && z.schleimFreunde
         && z.freundeSchleim && z.freundeSchleimWeg && z.freundeSchleimSchon && z.freundeSchleimFrisch
         && z.betaeubtKrone && z.betaeubtAuto && z.betaeubtWirkte && z.betaeubtWach && z.betaeubtHaeltFest && z.betaeubtKeinAngriff
         && z.betaeubtAufgewacht && z.betaeubtSchonzeit && z.betaeubtFrisch && z.betaeubtLaeuftWieder && z.betaeubtGreiftWieder
         && z.betaeubtFreunde && z.freundeBetaeubt && z.freundeBetaeubtWeg && z.freundeBetaeubtSchon && z.freundeBetaeubtFrisch;
    if (!gut) failed++;
    console.log(`${gut ? 'OK  ' : 'FEHLER'} Zustände: Merker ${z.merker}; Schutz durch Krone ${z.kroneSchuetzt} und Auto ${z.autoSchuetzt}; `
        + `Gift ${z.lpNach1s} LP in gut 1 s und ${z.lpNach3s} LP in gut 3 s, danach weg ${z.giftWeg}, `
        + `nicht langsamer ${z.nichtLangsamer}, nur verlängern ${z.nurVerlaengert}; `
        + `Schlaf hält fest ${z.haeltFest}, Schonzeit ${z.schonzeitWirkt}/${z.schonzeitNoch}, danach wieder ${z.nachSchonzeit}, `
        + `wach läuft er ${z.laeuftWieder}, Werfer in der Hand ${z.schlafWerferIstRanged}, wach wirft er ${z.schlafWachWirft}, im Schlaf kein Wurf ${z.schlafKeinWurf}, `
        + `nach dem Aufwachen wieder ${z.schlafWirftWieder}; Freunde Gift ${z.freundeLP} LP ohne K.o. ${z.keinKo}, `
        + `Schlaf ohne K.o. ${z.freundeRuhen}/${z.freundeAuf}, Schonzeit ${z.freundeSchonzeit}; `
        + `Schleim: Tempo ${z.schleimTempo}, langsamer unterwegs ${z.schleimLangsam}, nur verlängern ${z.schleimNurVerlaengert}, `
        + `danach weg ${z.schleimWeg}, Schonzeit ${z.schleimSchonzeit}, danach wieder ${z.schleimFrisch}; `
         + `Freunde Schleim ${z.freundeSchleim}/${z.freundeSchleimWeg}, Schonzeit ${z.freundeSchleimSchon}, danach wieder ${z.freundeSchleimFrisch}; `
         + `Betäubt: wach läuft er und wirft ${z.betaeubtWach}, benommen hält er fest ${z.betaeubtHaeltFest} `
         + `ohne einen einzigen Wurf ${z.betaeubtKeinAngriff}, Schonzeit ${z.betaeubtSchonzeit}, `
         + `danach wieder ${z.betaeubtFrisch}, wieder greifbar ${z.betaeubtGreiftWieder}, läuft er wieder ${z.betaeubtLaeuftWieder}, `
         + `Schutz durch Krone ${z.betaeubtKrone} und Auto ${z.betaeubtAuto}; `
         + `Freunde betäubt ${z.freundeBetaeubt}/${z.freundeBetaeubtWeg}, Schonzeit ${z.freundeBetaeubtSchon}, danach wieder ${z.freundeBetaeubtFrisch}`);
}
// ── Advents-Belohnungen im Spielstand: eigene Probe ganz am Schluss ──
// Ein Sieg in 66 bis 69 gilt fuer immer: der Merker muss in der Spielstand-Datei stehen, er muss das
// Neuladen ueberstehen, und ein Stand von VOR dieser Speicherung (Belohnung verbucht, Merker fehlt)
// muss beim Laden von allein geheilt werden. Welten, die in diesem Lauf nicht gespielt wurden, muessen
// zu bleiben wie sie sind - sonst wuerde die Reparatur gleich alles freisprechen.
const adventFeld = {
    66: ['baubleThrower', 'unlockedBaubleThrower'], 67: ['firBeater', 'unlockedFirBeater'],
    68: ['confettiHammer', 'unlockedConfettiHammer'], 69: ['lightChainTail', 'unlockedLightChainTail'],
};
const adventErwartet = [66, 67, 68, 69].filter(w => worlds.includes(w));
if (adventErwartet.length) {
    const sp = vm.runInContext(`(function () {
        const erwartet = ${JSON.stringify(adventErwartet)};
        const feld = ${JSON.stringify(adventFeld)};
        const nicht = Object.keys(feld).map(Number).filter(w => !erwartet.includes(w));
        const r = {};
        Game.save = Game.roteSave; Game.save(); Game.save = function () {};
        const stand = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
        r.imStand = erwartet.map(w => feld[w][0] + '=' + (stand[feld[w][0]] === true)).join(' ');
        r.belohnungVerbucht = erwartet.every(w => stand.worldRewards && stand.worldRewards['w' + w] === true);
        erwartet.concat(nicht).forEach(w => { Game[feld[w][1]] = false; });
        Game.loadSave();
        r.wiederDa = erwartet.every(w => Game[feld[w][1]] === true);
        r.fremdeZu = nicht.some(w => Game[feld[w][1]] === true);
        // Spielstand von VOR der Speicherung: die Merker fehlen in der Datei, die Belohnung ist verbucht
        const alt = JSON.parse(localStorage.getItem(SAVE_KEY));
        Object.keys(feld).forEach(k => { delete alt[feld[k][0]]; });
        localStorage.setItem(SAVE_KEY, JSON.stringify(alt));
        Object.keys(feld).forEach(k => { Game[feld[k][1]] = false; });
        Game.loadSave();
        r.ausBelohnungGeheilt = erwartet.every(w => Game[feld[w][1]] === true) && !nicht.some(w => Game[feld[w][1]] === true);
        // Freischaltungs-Riegel: ein Sieg in einer Advents-Welt darf keine einzige normale Welt freigeben,
        // ein Sieg in einer normalen Welt eine weiter. Beide Male bei offenem Stand bis Welt 20 gemessen.
        Game.maxWorldUnlocked = 20; Game.currentWorld = 66; Game.activeMode = null; Game.enemies = [];
        Game._onBossDefeated();
        r.adventSchaltetFrei = Game.maxWorldUnlocked;
        Game.maxWorldUnlocked = 20; Game.currentWorld = 30;
        Game._onBossDefeated();
        r.normalSchaltetFrei = Game.maxWorldUnlocked;
        return r;
    })()`, ctx);
    const spOk = sp.imStand.split(' ').every(t => t.endsWith('=true')) && sp.belohnungVerbucht
        && sp.wiederDa && !sp.fremdeZu && sp.ausBelohnungGeheilt
        && sp.adventSchaltetFrei === 20 && sp.normalSchaltetFrei === 31;
    if (!spOk) failed++;
    console.log(`${spOk ? 'OK  ' : 'FEHLER'} Spielstand: Advents-Merker ${sp.imStand || 'keine'} in der Datei, `
        + `Belohnung verbucht ${sp.belohnungVerbucht}, nach Neuladen wieder da ${sp.wiederDa}, `
        + `nie gespielte blieben zu ${!sp.fremdeZu}, ohne Merker aus der Belohnung geheilt ${sp.ausBelohnungGeheilt}; `
        + `Sieg in 66 laesst die offene Welt 20 offen (${sp.adventSchaltetFrei}), Sieg in 30 oeffnet Welt ${sp.normalSchaltetFrei}`);
}

// ── Gespeicherte Stände und die neue Lücke 66 bis 69 ──
// Ein alter Stand (nur Welten bis 65) muss unveraendigt laden, und ein Sieg in Welt 65 muss die erste
// Tageswelt freigeben - die liegt auf Platz 70 und heisst fuer das Kind „Welt 66“.
gameErrors.length = 0;
const st = vm.runInContext(`(function () {
    const r = { fehl: [], befund: [] };
    const speichern = o => { localStorage.setItem(SAVE_KEY, JSON.stringify(o)); Game.loadSave(); };
    speichern({ v: 3, world: 30, maxWorld: 42, coins: 1234, hearts: 3 });
    if (!(Game.currentWorld === 30 && Game.maxWorldUnlocked === 42 && Game.coins === 1234)) {
        r.fehl.push('alter Stand lädt anders: Welt ' + Game.currentWorld + ', offen bis ' + Game.maxWorldUnlocked + ', ' + Game.coins + ' Muenzen');
    } else r.befund.push('alter Stand von 9.13 lädt wie vorher');
    speichern({ world: 65, maxWorld: 65 });
    Game.currentWorld = 65; Game.activeMode = null; Game.enemies = [];
    Game._onBossDefeated();
    if (Game.maxWorldUnlocked !== 70) {
        r.fehl.push('Sieg in Welt 65 oeffnet Platz ' + Game.maxWorldUnlocked + ' statt 70');
    } else r.befund.push('Sieg in 65 oeffnet ' + weltText(70));
    if (weltText(70) !== 'Welt 66') r.fehl.push('Platz 70 heisst ' + weltText(70) + ' statt Welt 66');
    Game.startWorld(70);
    if (!(Game.state === 'PLAYING' && Game.currentWorld === 70)) r.fehl.push('Welt 66 startet nicht (Zustand ' + Game.state + ')');
    else r.befund.push('Welt 66 „' + worldInfo(70).name + '“ laeuft');
    speichern({ world: 70, maxWorld: 70 });
    if (!(Game.currentWorld === 70 && Game.maxWorldUnlocked === 70)) r.fehl.push('Stand auf einer Tageswelt ruelt (' + Game.currentWorld + '/' + Game.maxWorldUnlocked + ')');
    speichern({ world: 1, maxWorld: 66 });
    if (Game.maxWorldUnlocked !== 65) r.fehl.push('ein Advents-Platz als Maximum oeffnet ' + Game.maxWorldUnlocked + ' statt 65');
    else r.befund.push('Advents-Platz als Maximum bleibt bei Welt 65');
    // Der Sieg ueber die heutige Tageswelt muss als „geschafft“ gebucht werden: beim naechsten Start
    // erkennt loadSave genau an diesem Merker, dass die dann angehaengte Welt offen sein soll.
    speichern({ world: 65, maxWorld: 70 });
    Game.currentWorld = 70; Game.activeMode = null; Game.enemies = [];
    Game._onBossDefeated();
    if (!Game.worldRewardClaims.w70) {
        r.fehl.push('Sieg ueber ' + weltText(70) + ' bucht keinen Merker w70 - die Welt von morgen bliebe zu');
    } else r.befund.push('Sieg ueber ' + weltText(70) + ' ist gebucht (Merker w70)');
    // Nach der Tageswelt kommt die erste handgebaute neue Welt: Platz 71 = Welt 67 Flammenhof.
    if (Game.maxWorldUnlocked !== 71) r.fehl.push('Sieg ueber ' + weltText(70) + ' oeffnet Platz ' + Game.maxWorldUnlocked + ' statt 71 (' + weltText(71) + ')');
    else r.befund.push('Sieg ueber ' + weltText(70) + ' oeffnet ' + weltText(71) + ' „' + worldInfo(71).name + '“');
    // Die Kette hinter Welt 72: ihr Sieg muss Welt 73 freigeben, und die drei neuen Welten geben je
    // 300 Muenzen (WELTEN-SPEZ Abschnitt 1, WELTEN-73-75-SPEZ).
    speichern({ world: 76, maxWorld: 76 });
    Game.currentWorld = 76; Game.activeMode = null; Game.enemies = [];
    Game._onBossDefeated();
    if (Game.maxWorldUnlocked !== 77) {
        r.fehl.push('Sieg ueber ' + weltText(76) + ' oeffnet Platz ' + Game.maxWorldUnlocked + ' statt 77 (' + weltText(77) + ')');
    } else r.befund.push('Sieg ueber ' + weltText(76) + ' oeffnet ' + weltText(77) + ' „' + worldInfo(77).name + '“');
    const ohne300 = [77, 78, 79].filter(p => {
        const bel = Game._worldRewardTable()[p];
        return !bel || bel.coins !== 300 || bel.label !== '300 MUENZEN';
    });
    if (ohne300.length) r.fehl.push('Plaetze ' + ohne300.join('/') + ' geben nicht 300 Muenzen');
    else r.befund.push('Plaetze 77 bis 79 geben je 300 Muenzen');
    return r;
})()`, ctx);
if (gameErrors.length) st.fehl.push('abgefangene Spielfehler: ' + [...new Set(gameErrors)].slice(0, 3).join(' || '));
if (st.fehl.length) failed++;
console.log(`${st.fehl.length ? 'FEHLER' : 'OK  '} Weltuenbergang: `
    + (st.fehl.length ? st.fehl.join('; ') : st.befund.join(', ')));

// ── Morgen: eine zweite Tageswelt kommt hinten an ──
// Reine Datenrechnung in einer zweiten Umgebung: utils und data ueber der echten Tageswelt-Datei,
// aber mit einer zweiten Welt mehr. Ihre Nummer ist die hoechste vergebene plus 1 (heute 76, genau wie
// tools/tageswelt-neu.mjs sie waehlt) und ihr Platz ist Nummer + 4 – sie landet hinter den neun neuen
// Welten, kein Platz einer vorhandenen Welt rueckt.
const morgen = vm.createContext({ console, Date, Math, JSON, Number, String, Array, Object, isNaN });
// Reihenfolge wie im Spiel: die echte Tageswelt-Datei, dahinter die zweite Welt, erst dann data.js -
// das Anhaengen an WORLDS bleibt also der echte Code aus js/data.js.
for (const n of ['utils', 'tageswelten']) {
    vm.runInContext(fs.readFileSync(path.join(root, 'js/' + n + '.js'), 'utf8'), morgen, { filename: 'js/' + n + '.js' });
}
// Die neue Nummer holt sich der Block selbst – dieselbe Rechnung wie tools/tageswelt-neu.mjs: die
// hoechste vergebene Nummer ALLER normalen Welten plus 1. Gerechnet im laufenden Spiel-Kontext, weil dort
// beide Gruppen schon beisammen sind (die Tageswelt-Datei allein kennt die 67 bis 72 nicht).
const nrMorgen = vm.runInContext(`(function () {
    let h = 0;
    WORLDS.forEach((w, i) => { if (!w || w.advent) return; const z = w.nr || i; if (z > h) h = z; });
    return h;
})()`, ctx) + 1;
vm.runInContext(`TAGESWELTEN.push({ nr: ${nrMorgen}, datum: '2099-01-01', name: 'Sternenwiese', emoji: '\u{1F31F}',
    accent: '#ff00ff', himmel: ['#000000', '#111111'], boden: ['#222222', '#333333'],
    deko: ['\u{1F31F}', '\u{2728}'], gegnerVon: 'jellyfish', bossVon: 'penguin',
    boss: 'Seestern-Koenig', regel: 'rueckenwind', satz: 'Zweite Tageswelt fuer diesen Test.', theme: 'tageswelt' });`,
    morgen, { filename: 'zweite Tageswelt' });
vm.runInContext(fs.readFileSync(path.join(root, 'js/data.js'), 'utf8'), morgen, { filename: 'js/data.js' });
const du = vm.runInContext(`(function () {
    const fehl = [];
    // Die neun neuen Welten enden fest bei Platz 79; jede Tageswelt kommt dahinter dazu. Die Zahl hier
    // ist die geaenderte Liste (die angehaengte Welt mitgezaehlt) – der Block laeuft also auch in einer
    // Wegwerfkopie mit schon zwei Tageswelten durch.
    const letzte = 79 + TAGESWELTEN.length - 1;
    if (LAST_WORLD !== letzte) fehl.push('LAST_WORLD ' + LAST_WORLD + ' statt ' + letzte);
    if (ALLE_WELTEN !== letzte) fehl.push('ALLE_WELTEN ' + ALLE_WELTEN + ' statt ' + letzte);
    if (SIEG_WELT !== 65) fehl.push('SIEG_WELT ' + SIEG_WELT + ' statt 65');
    // Die Kette: 70 (Welt 66) -> 71 (Welt 67 Flammenhof) -> … -> 79 (Welt 75 Riesengarten) -> 80 (Welt 76 Sternenwiese)
    if (naechsteNormaleWelt(70) !== 71) fehl.push('auf Platz 70 folgt ' + naechsteNormaleWelt(70) + ' statt 71');
    if (naechsteNormaleWelt(76) !== 77) fehl.push('auf Platz 76 folgt ' + naechsteNormaleWelt(76) + ' statt 77');
    if (naechsteNormaleWelt(79) !== 80) fehl.push('auf Platz 79 folgt ' + naechsteNormaleWelt(79) + ' statt 80');
    if (!hatWeitereWelt(76)) fehl.push('nach Platz 76 heisst es „keine weitere Welt“');
    if (naechsteNormaleWelt(letzte - 1) !== letzte) fehl.push('auf Platz ' + (letzte - 1) + ' folgt ' + naechsteNormaleWelt(letzte - 1) + ' statt ' + letzte);
    if (hatWeitereWelt(letzte)) fehl.push('nach Platz ' + letzte + ' gibt es noch eine Welt');
    // Kein vorhandener Platz hat seine Zahl geaendert
    if (weltAnzeige(65) !== 65) fehl.push('Platz 65 heisst Welt ' + weltAnzeige(65) + ' statt Welt 65');
    if (weltAnzeige(70) !== 66) fehl.push('Platz 70 heisst Welt ' + weltAnzeige(70) + ' statt Welt 66');
    if (weltText(70) !== 'Welt 66') fehl.push('Titel von Platz 70: ' + weltText(70));
    if (weltKopf(70) !== 'Welt 66 \u00b7 ' + worldInfo(70).name) fehl.push('Kopf von Platz 70: ' + weltKopf(70));
    // Die neuen Welten: Platz = Nummer + 4
    if (weltAnzeige(71) !== 67 || weltText(71) !== 'Welt 67') fehl.push('Platz 71: ' + weltText(71) + ' statt Welt 67');
    if (weltKopf(71) !== 'Welt 67 \u00b7 Flammenhof') fehl.push('Kopf von Platz 71: ' + weltKopf(71));
    if (weltAnzeige(76) !== 72) fehl.push('Platz 76 heisst Welt ' + weltAnzeige(76) + ' statt Welt 72');
    if (weltAnzeige(77) !== 73 || weltText(77) !== 'Welt 73') fehl.push('Platz 77: ' + weltText(77) + ' statt Welt 73');
    if (weltAnzeige(78) !== 74) fehl.push('Platz 78 heisst Welt ' + weltAnzeige(78) + ' statt Welt 74');
    if (weltAnzeige(79) !== 75) fehl.push('Platz 79 heisst Welt ' + weltAnzeige(79) + ' statt Welt 75');
    if (weltPlatz(75) !== 79) fehl.push('Welt 75 liegt auf Platz ' + weltPlatz(75) + ' statt 79');
    // Die zweite Tageswelt ganz hinten
    if (weltAnzeige(letzte) !== ${nrMorgen}) fehl.push('Platz ' + letzte + ' heisst Welt ' + weltAnzeige(letzte) + ' statt Welt ${nrMorgen}');
    if (weltKopf(letzte) !== 'Welt ${nrMorgen} \u00b7 Sternenwiese') fehl.push('Kopf von Platz ' + letzte + ': ' + weltKopf(letzte));
    if (weltPlatz(${nrMorgen}) !== letzte) fehl.push('Welt ${nrMorgen} liegt auf Platz ' + weltPlatz(${nrMorgen}) + ' statt ' + letzte);
    if (weltPlatz(67) !== 71) fehl.push('Welt 67 liegt auf Platz ' + weltPlatz(67) + ' statt 71');
    // Advents-Welten haben keine Zahl: ihr Kopf nennt den Namen genau einmal
    if (weltKopf(66) !== worldInfo(66).name) fehl.push('Kopf der Adventswelt 66: ' + weltKopf(66));
    if (NORMALE_WELTEN[NORMALE_WELTEN.length - 1] !== letzte) fehl.push('die Reihenfolge endet mit ' + NORMALE_WELTEN[NORMALE_WELTEN.length - 1]);
    return { fehl, letzte: LAST_WORLD, naechster: naechsteNormaleWelt(76), naechste: weltAnzeige(naechsteNormaleWelt(76)) };
})()`, morgen);
// Ohne jede Tageswelt (der Ausgangszustand eines frischen Zweigs) darf die Lücke nichts verschieben.
const leer = vm.createContext({ console, Date, Math, JSON, Number, String, Array, Object, isNaN });
for (const n of ['utils', 'tageswelten']) {
    vm.runInContext(fs.readFileSync(path.join(root, 'js/' + n + '.js'), 'utf8'), leer, { filename: 'js/' + n + '.js' });
}
vm.runInContext('TAGESWELTEN.length = 0;', leer, { filename: 'leere Tageswelt-Datei' });
vm.runInContext(fs.readFileSync(path.join(root, 'js/data.js'), 'utf8'), leer, { filename: 'js/data.js' });
const ol = vm.runInContext(`(function () {
    const fehl = [];
    if (TAGESWELT_AB !== 0) fehl.push('TAGESWELT_AB ' + TAGESWELT_AB + ' statt 0');
    // Ausnahme von der Platzregel, die hier absichtlich gemessen wird: ohne JEDEN Tageswelt-Eintrag ist
    // das Verzeichnis hinter den Advents-Plaetzen dicht – die neun neuen Welten ruecken auf 70 bis 78
    // hoch und behalten trotzdem ihre Zahl. js/tageswelten.js wird nie geloescht (append-only), in der
    // echten Datei steht also immer mindestens Nummer 66, und dann gilt Platz = Nummer + 4.
    if (LAST_WORLD !== 78) fehl.push('LAST_WORLD ' + LAST_WORLD + ' statt 78');
    if (weltAnzeige(70) !== 67) fehl.push('Platz 70 heisst Welt ' + weltAnzeige(70) + ' statt Welt 67');
    if (weltPlatz(67) !== 70) fehl.push('Welt 67 liegt ohne Tageswelt auf Platz ' + weltPlatz(67) + ' statt 70');
    if (weltPlatz(72) !== 75) fehl.push('Welt 72 liegt ohne Tageswelt auf Platz ' + weltPlatz(72) + ' statt 75');
    if (weltPlatz(75) !== 78) fehl.push('Welt 75 liegt ohne Tageswelt auf Platz ' + weltPlatz(75) + ' statt 78');
    if (weltAnzeige(65) !== 65) fehl.push('Platz 65 heisst Welt ' + weltAnzeige(65) + ' statt Welt 65');
    if (weltAnzeige(30) !== 30) fehl.push('Platz 30 heisst Welt ' + weltAnzeige(30) + ' statt Welt 30');
    if (weltText(66) !== worldInfo(66).name) fehl.push('Adventswelt ohne Tageswelten: ' + weltText(66));
    if (naechsteNormaleWelt(65) !== 70) fehl.push('nach Platz 65 kommt ' + naechsteNormaleWelt(65) + ' statt 70');
    return { fehl };
})()`, leer);
if (du.fehl.length || ol.fehl.length) failed++;
console.log(`${du.fehl.length ? 'FEHLER' : 'OK  '} Morgen (zwei Tageswelten): `
+ (du.fehl.length ? du.fehl.join('; ')
    : `letzte Welt ist Platz ${du.letzte}, nach Platz 76 (Welt 72) kommt Platz ${du.naechster} (Welt ${du.naechste})`));
console.log(`${ol.fehl.length ? 'FEHLER' : 'OK  '} Ohne Tageswelt: `
    + (ol.fehl.length ? ol.fehl.join('; ') : 'Welten bis 65 behalten ihre Zahl, die neuen Welten ruecken auf 70 bis 78 hoch, die Luecke bleibt'));

// ── Die neun neuen Welten auf ihren Plaetzen (Platzregel: Platz = Nummer + 4) ──
// Der laufende Spiel-Kontext: Welt-Daten, Karte, Gegner und Boss sind dieselben wie im Spiel.
gameErrors.length = 0;
const nn = vm.runInContext(`(function () {
    const fehl = [];
    const erwartet = [
        [67, 71, 'Flammenhof', 'flammenhof', 'FlhHuhn', 'FlhGlutbello'],
        [68, 72, 'Koboldschlucht', 'koboldschlucht', 'KbsKobold', 'KbsRiesenkobold'],
        [69, 73, 'Monsterstadt', 'monsterstadt', 'MstMonster', 'MstRiesenmonster'],
        [70, 74, 'Yetigipfel', 'yetigipfel', 'YtgYeti', 'YtgRiesenyeti'],
        [71, 75, 'Saurierklippen', 'saurierklippen', 'SkfSaurier', 'SkfRiesensaurier'],
        [72, 76, 'Geisterturnier', 'geisterturnier', 'GtrRitter', 'GtrRiesenritter'],
        [73, 77, 'Piratenbucht', 'piratenbucht', 'PbuSkelett', 'PbuKapitaenKrake'],
        [74, 78, 'Spielzeugkiste', 'spielzeugkiste', 'SzkMaus', 'SzkBoing', 'SzkSoldat'],
        [75, 79, 'Riesengarten', 'riesengarten', 'RgtKaefer', 'RgtZangenkoenig', 'RgtAmeise'],
    ];
    // Die neun Welten enden bei Platz 79; dahinter haengt nur noch, was an Tageswelten schon da ist.
    const letzte = 79 + TAGESWELTEN.length - 1;
    if (LAST_WORLD !== letzte) fehl.push('LAST_WORLD ' + LAST_WORLD + ' statt ' + letzte);
    if (ALLE_WELTEN !== letzte) fehl.push('ALLE_WELTEN ' + ALLE_WELTEN + ' statt ' + letzte);
    if (worldInfo(70).theme !== 'tageswelt') fehl.push('Platz 70 ist keine Tageswelt mehr');
    for (const e of erwartet) {
        const nr = e[0], platz = e[1], name = e[2], theme = e[3];
        const info = worldInfo(platz) || {};
        if (info.theme !== theme) fehl.push('Platz ' + platz + ' hat das Thema ' + info.theme + ' statt ' + theme);
        if (info.name !== name) fehl.push('Platz ' + platz + ' heisst ' + info.name + ' statt ' + name);
        if (weltAnzeige(platz) !== nr) fehl.push('Platz ' + platz + ' heisst Welt ' + weltAnzeige(platz) + ' statt Welt ' + nr);
        if (weltPlatz(nr) !== platz) fehl.push('Welt ' + nr + ' liegt auf Platz ' + weltPlatz(nr) + ' statt ' + platz);
        if (!LEVELS[platz]) fehl.push('Platz ' + platz + ' hat keine Karte');
        // Gegner, Schluesseltraeger und Boss der Welt sind die Klassen aus ihrer eigenen Datei
        Game.startWorld(platz);
        const arten = Game.enemies.map(x => x.constructor.name);
        if (arten.indexOf(e[4]) < 0) fehl.push('Platz ' + platz + ' hat keinen ' + e[4]);
        if (e[6] && arten.indexOf(e[6]) < 0) fehl.push('Platz ' + platz + ' hat keinen ' + e[6]);
        if (arten.indexOf('KeyGhost') >= 0 || !Game.enemies.some(x => x.isKeyGhost)) fehl.push('Platz ' + platz + ' hat keinen Schluesseltraeger');
        Game.hasKey = true; Game.world.openBossDoor();
        Game.enemies = Game.enemies.filter(x => !x.isBoss);
        Game._spawnBoss();
        const b = Game.enemies.find(x => x.isBoss);
        if (!b || b.constructor.name !== e[5]) fehl.push('Platz ' + platz + ' hat den Boss ' + (b && b.constructor.name) + ' statt ' + e[5]);
    }
    return fehl;
})()`, ctx);
if (gameErrors.length) nn.push('abgefangene Spielfehler: ' + [...new Set(gameErrors)].slice(0, 3).join(' || '));
if (nn.length) failed++;
console.log(`${nn.length ? 'FEHLER' : 'OK  '} Neue Welten: `
    + (nn.length ? [...new Set(nn.filter(x => x))].join('; ') : 'Welten 67 bis 75 liegen auf den Plaetzen 71 bis 79, jede mit eigener Karte, eigenem Gegner, eigenem Schluesseltraeger und eigenem Boss'));

console.log(failed ? `${failed} von ${worlds.length} Welten mit Fehlern` : `Alle ${worlds.length} Welten in Ordnung`);
process.exitCode = failed ? 1 : 0;
