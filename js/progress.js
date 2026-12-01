// ── Fortschritt: Powerpunkte, Upgrades, Quests, Erfahrung, Power-Pfad, Tagesleiste, Glücksboxen ──
// Wünsche von Leander (03.10.2026). Nur Spielregeln und Zahlen, keine Anzeige (die steht in den UI-Dateien).
// Eigener Speicherplatz (PROGRESS_KEY), damit der alte Spielstand (mark_save) unverändert bleibt.

const PROGRESS_KEY = 'mark_progress';

// Kosten je Upgrade-Stufe in Powerpunkten (Stufe 1 … 12 = Max). Leander nannte 13 Zahlen für 12 Stufen
// (die fünfte zweimal: 150 und 185); genommen ist 185, so bleibt das Muster +35/+15 und die Max-Stufe 450.
const POWER_COSTS = [10, 50, 100, 135, 185, 200, 235, 250, 300, 350, 400, 450];
const POWER_MAX = POWER_COSTS.length;

// Wer upgraden kann. from = ab welcher geschafften Welt die Figur dabei ist (Juri ab Welt 6, Krokodil ab 7).
// needs = ein Merker im Spielstand muss gesetzt sein (der Panda ist die Belohnung aus Welt 47).
// Wirkung je Stufe: Mark +1 Lebenspunkt (¼ Herz) und +5 % Schaden; Freunde +8 % Leben und +6 % Schaden.
const POWER_HEROES = [
    { id: 'mark', name: 'Mark', emoji: '🧢', from: 0, hpPerLevel: 1, dmgPerLevel: 0.05 },
    { id: 'juri', name: 'Juri', emoji: '🔨', from: 6, hpMulPerLevel: 0.08, dmgPerLevel: 0.06 },
    { id: 'croc', name: 'Schatten-Krokodil', emoji: '🐊', from: 7, hpMulPerLevel: 0.08, dmgPerLevel: 0.06 },
    { id: 'panda', name: 'Kleiner Panda', emoji: '🐼', from: 47, needs: 'unlockedPandaFriend', hpMulPerLevel: 0.08, dmgPerLevel: 0.06 },
];

// Glücksboxen: fünf Seltenheiten. count = [min, max] Zahl der Belohnungen in der Box,
// size = Zeichengröße (wächst mit jedem Aufstieg), c/hi/lo = Farben wie bei den Bösen Sternen.
const BOX_RARITIES = [
    { name: 'Typisch', c: '#ff8ad8', hi: '#ffd0f0', lo: '#a83a8a', count: [3, 5], size: 0.72 },
    { name: 'Groß', c: '#c77dff', hi: '#ead2ff', lo: '#6a2aa8', count: [5, 8], size: 0.82 },
    { name: 'Supergroß', c: '#5fa8ff', hi: '#cfe6ff', lo: '#1f4fa8', count: [6, 8], size: 0.92 },
    { name: 'Megagroß', c: '#ffcf3d', hi: '#fff3bf', lo: '#b87a00', count: [8, 10], size: 1.02 },
    { name: 'Ultragroß', c: '#ff5fa2', hi: '#ffffff', lo: '#7a2ad0', count: [9, 10], size: 1.12, rainbow: true },
];
const BOX_TRIES = 5;
// Chance je Versuch, eine Stufe aufzusteigen (je aktueller Stufe)
const BOX_UPGRADE_CHANCES = [0.45, 0.3, 0.2, 0.12];

// Glücksrad (Wunsch von Leander, 18./19.10.2026): 15 gleich große Felder, jedes Feld genau EINE Belohnung,
// alle Felder gleich wahrscheinlich. Verteilung: 3 Münzen, 3 Powerpunkte, 3 Upgrades, 2 Juwelen,
// 2 Glücksboxen, 2 Böse Sterne. icon = Bild auf dem Feld (malt js/ui-rad.js), n = Zahl der Belohnung;
// beim Feld „box“ ist n die Seltenheit der Truhe (0 = Typisch, 1 = Groß).
const RAD_FIELDS = [
    { kind: 'coins', n: 150, icon: 'coin', label: '150 Münzen' },
    { kind: 'pp', n: 40, icon: 'pp', label: '40 Powerpunkte' },
    { kind: 'upgrade', icon: 'upgrade', label: '1 Upgrade' },
    { kind: 'coins', n: 250, icon: 'coin', label: '250 Münzen' },
    { kind: 'stars', n: 1, icon: 'star', label: '1 Böser Stern' },
    { kind: 'box', n: 0, icon: 'box', label: 'Glücksbox' },
    { kind: 'pp', n: 60, icon: 'pp', label: '60 Powerpunkte' },
    { kind: 'jewels', n: 15, icon: 'gem', label: '15 Juwelen' },
    { kind: 'upgrade', icon: 'upgrade', label: '1 Upgrade' },
    { kind: 'coins', n: 400, icon: 'coin', label: '400 Münzen' },
    { kind: 'box', n: 1, icon: 'box', label: 'Große Glücksbox' },
    { kind: 'stars', n: 1, icon: 'star', label: '1 Böser Stern' },
    { kind: 'pp', n: 100, icon: 'pp', label: '100 Powerpunkte' },
    { kind: 'jewels', n: 30, icon: 'gem', label: '30 Juwelen' },
    { kind: 'upgrade', icon: 'upgrade', label: '1 Upgrade' },
];
const RAD_SPIN_COST = 50;          // Juwelen je Drehung, sobald die Gratis-Drehung der Woche weg ist
const RAD_FALLBACK_JEWELS = 30;    // Upgrade-Feld, obwohl man alle hat: Juwelen treten an seine Stelle

// Quests: laufen immer im Hintergrund mit (Lebenszeit-Zähler). Jede Quest hat Stufen [Ziel, Erfahrung];
// nach der letzten geht sie mit größeren Zielen weiter. „Besiege 500 Gegner = 50 EP“ wünscht sich Leander.
const QUESTS = [
    { id: 'kills', stat: 'kills', text: n => `Besiege ${n} Gegner`, icon: '👊',
        steps: [[25, 10], [100, 20], [250, 30], [500, 50], [1000, 70], [2000, 90], [4000, 120]] },
    { id: 'bosses', stat: 'bosses', text: n => `Besiege ${n} ${n === 1 ? 'Boss' : 'Bosse'}`, icon: '👹',
        steps: [[1, 15], [3, 25], [6, 35], [10, 50], [20, 70], [35, 90], [60, 120]] },
    { id: 'wins', stat: 'wins', text: n => `Schaffe ${n} ${n === 1 ? 'Welt' : 'Welten'}`, icon: '🏁',
        steps: [[1, 10], [5, 25], [10, 40], [20, 60], [40, 80], [70, 100]] },
    { id: 'rounds', stat: 'rounds', text: n => `Spiele ${n} Runden`, icon: '🎮',
        steps: [[3, 10], [10, 20], [25, 35], [50, 50], [100, 80]] },
    { id: 'coins', stat: 'coins', text: n => `Sammle ${n} Münzen im Kampf`, icon: '🪙',
        steps: [[50, 10], [200, 20], [500, 35], [1500, 55], [4000, 80]] },
    { id: 'chests', stat: 'chests', text: n => `Öffne ${n} Truhen`, icon: '🧰',
        steps: [[5, 10], [20, 25], [50, 40], [100, 60], [200, 80]] },
    { id: 'keys', stat: 'keys', text: n => `Finde ${n} Schlüssel`, icon: '🔑',
        steps: [[3, 15], [10, 30], [25, 50], [50, 70]] },
    { id: 'flawless', stat: 'flawless', text: n => `Schaffe ${n === 1 ? 'eine Welt' : n + ' Welten'} ohne Herz zu verlieren`, icon: '💖',
        steps: [[1, 30], [3, 50], [6, 70], [10, 100]] },
    { id: 'hardwins', stat: 'hardwins', text: n => `Schaffe ${n} ${n === 1 ? 'Welt' : 'Welten'} auf Schwer oder Extrem`, icon: '🔥',
        steps: [[1, 25], [5, 50], [10, 80], [25, 120]] },
    { id: 'stars', stat: 'stars', text: n => `Öffne ${n} Böse Sterne`, icon: '😈',
        steps: [[1, 10], [5, 25], [15, 45], [30, 70]] },
    { id: 'boxes', stat: 'boxes', text: n => `Öffne ${n} Glücksboxen`, icon: '🎁',
        steps: [[1, 10], [5, 25], [15, 45], [30, 70]] },
    { id: 'upgrades', stat: 'upgrades', text: n => `Mach ${n} Upgrades mit Powerpunkten`, icon: '⚡',
        steps: [[1, 15], [5, 30], [12, 50], [24, 80], [36, 120]] },
];

// Tagesquests: jeden Tag DAILY_QUEST_COUNT verschiedene aus diesem Vorrat, Ziel und Erfahrung je Tag zufällig
// (gleiches Paar targets[k]/xp[k]). Leichter als die Dauerquests, schaffbar an einem Nachmittag.
const DAILY_QUEST_COUNT = 6;
const DAILY_QUEST_POOL = [
    { id: 'd-kills', stat: 'kills', icon: '👊', text: n => `Besiege heute ${n} Gegner`, targets: [30, 60, 100], xp: [15, 25, 40] },
    { id: 'd-bosses', stat: 'bosses', icon: '👹', text: n => `Besiege heute ${n} ${n === 1 ? 'Boss' : 'Bosse'}`, targets: [1, 2, 3], xp: [15, 25, 35] },
    { id: 'd-wins', stat: 'wins', icon: '🏁', text: n => `Schaffe heute ${n} ${n === 1 ? 'Welt' : 'Welten'}`, targets: [1, 2, 3], xp: [15, 25, 35] },
    { id: 'd-rounds', stat: 'rounds', icon: '🎮', text: n => `Spiele heute ${n} Runden`, targets: [2, 3, 5], xp: [10, 15, 25] },
    { id: 'd-coins', stat: 'coins', icon: '🪙', text: n => `Sammle heute ${n} Münzen im Kampf`, targets: [40, 80, 150], xp: [10, 20, 30] },
    { id: 'd-chests', stat: 'chests', icon: '🧰', text: n => `Öffne heute ${n} Truhen im Kampf`, targets: [3, 6, 10], xp: [10, 20, 30] },
    { id: 'd-keys', stat: 'keys', icon: '🔑', text: n => `Finde heute ${n} Schlüssel`, targets: [1, 2, 3], xp: [10, 20, 30] },
    { id: 'd-flawless', stat: 'flawless', icon: '💖', text: () => 'Schaffe heute eine Welt ohne Herz zu verlieren', targets: [1], xp: [35] },
    { id: 'd-stars', stat: 'stars', icon: '😈', text: n => `Öffne heute ${n === 1 ? 'einen Bösen Stern' : n + ' Böse Sterne'}`, targets: [1, 2], xp: [10, 20] },
    { id: 'd-boxes', stat: 'boxes', icon: '🎁', text: n => `Öffne heute ${n === 1 ? 'eine Glücksbox' : n + ' Glücksboxen'}`, targets: [1, 2], xp: [10, 20] },
];

// Mega-Quest (Wunsch von Leander, 30.10.2026): genau EINS je Kalenderwoche, in dieser Reihenfolge im
// Wechsel, danach wieder von vorn. Dasselbe Ziel wie beim Glücksrad: die Woche zählt (Progress.radWeekKey()),
// nicht der Tag. Gezählt wird über dieselben Lebenszeit-Zähler wie bei den Quests, aber erst ab dem Stand
// beim Wochenbeginn (base) - genau wie die Tagesquests ab dem Tagesbeginn zählen.
const MEGA_QUESTS = [
    { id: 'mega-keys', stat: 'keys', target: 100, icon: '🔑',
        text: n => `Finde ${n} Schlüssel` },
    { id: 'mega-kills', stat: 'kills', target: 2000, icon: '👊', text: n => `Besiege ${n} Gegner` },
    { id: 'mega-bosses', stat: 'bosses', target: 50, icon: '👹', text: n => `Besiege ${n} Bosse` },
    { id: 'mega-flawless', stat: 'flawless', target: 30, icon: '💖', text: n => `Schaffe ${n} Welten ohne Herz zu verlieren` },
    { id: 'mega-stars', stat: 'stars', target: 25, icon: '😈', text: n => `Öffne ${n} Böse Sterne` },
    { id: 'mega-coins', stat: 'coins', target: 10000, icon: '🪙', text: n => `Sammle ${n} Münzen im Kampf` },
];
// Belohnung (Thomas, 30.10.2026): 1.000 EP plus je ein zufälliges noch fehlendes kaufbares Extra für die
// vier Figuren - keine Weltbelohnung. Hat eine Figur keins mehr offen (oder ist der Panda nicht
// freigeschaltet), tritt der Juwelen-Ersatz in Höhe ihres Extra-Preises an.
const MEGA_XP = 1000;
const MEGA_FIGURES = ['mark', 'juri', 'croc', 'panda'];
// Zusätzlich: das erste je geschaffte Mega-Quest gibt das Neon-Krokodil, das zweite den
// Astronauten-Panda. Die Skin-Auswahl baut ein paralleler Auftrag (Skins.geben(id)).
const MEGA_SKINS = ['croc-neon', 'panda-astro'];
// Erste Mega-Quest-Woche = die Woche ab Montag 2.11.2026 (ISO-Woche 45/2026): dort beginnt die
// Reihenfolge mit den Schlüsseln, jede weitere Woche nimmt das nächste Quest.
const MEGA_EPOCH_WEEK = 2966;

// Power-Pfad: 100 Belohnungen. Erfahrung für Stufe n: 20, 20, 20, 20, 25, … (alle 4 Stufen +5), Stufe 100 = 140.
const PATH_STEPS = 100;
function pathCost(n) { return 20 + 5 * Math.floor((n - 1) / 4); }
// Belohnung der Stufe n (1 … 100): jede 10. Stufe etwas Großes, dazwischen ein Wechsel aus Münzen,
// Powerpunkten, Glücksboxen und Bösen Sternen, wachsend mit der Stufe.
function pathReward(n) {
    const k = 1 + Math.floor((n - 1) / 10) * 0.25;           // wird alle 10 Stufen um 25 % größer
    if (n === 100) return { box: 4, label: 'Ultragroße Glücksbox' };
    if (n % 25 === 0) return { box: 3, label: 'Megagroße Glücksbox' };
    if (n % 10 === 0) return { jewels: n >= 50 ? 30 : 20, label: (n >= 50 ? 30 : 20) + ' Juwelen' };
    const r5 = n % 5;
    if (r5 === 0) return { box: n >= 40 ? 2 : 1, label: (n >= 40 ? 'Supergroße' : 'Große') + ' Glücksbox' };
    if (r5 === 1) return { coins: round5(50 * k), label: round5(50 * k) + ' Münzen' };
    if (r5 === 2) return { pp: round5(20 * k), label: round5(20 * k) + ' Powerpunkte' };
    if (r5 === 3) return n % 3 === 0 ? { stars: 1, label: '1 Böser Stern' } : { box: 0, label: 'Glücksbox' };
    return { pp: round5(30 * k), label: round5(30 * k) + ' Powerpunkte' };
}
function round5(v) { return Math.max(5, Math.round(v / 5) * 5); }

// Tagesleiste: 10 Belohnungen je Tag, nach jeder Runde gibt es die nächste.
const DAILY_SLOTS = 10;

// Kleiner fester Zufall (gleiche Tagesleiste beim Neuladen am selben Tag)
function seededRandom(seed) {
    let s = seed >>> 0;
    return () => {
        s = (s + 0x6D2B79F5) >>> 0;
        let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const Progress = {
    pp: 0,                      // Powerpunkte
    levels: { mark: 0, juri: 0, croc: 0 },
    xp: 0,                      // gesammelte Erfahrung insgesamt (wird nie ausgegeben)
    pathClaimed: 0,             // so viele Pfad-Belohnungen sind abgeholt
    questStep: {},              // id → Index der aktuellen Stufe
    stats: {},                  // Lebenszeit-Zähler für die Quests
    daily: { date: '', list: [], got: 0 },
    boxes: [],                  // ungeöffnete Glücksboxen (Start-Seltenheit je Box)
    box: null,                  // gerade geöffnete Box: { tier, tries, done }
    dailyQ: null,               // Tagesquests: { date, list: [{ id, stat, icon, target, xp, base }], claimed: [ids] }
    round: null,                // Zähler der laufenden Runde
    rad: { week: '' },          // Glücksrad: Kalenderwoche der letzten Drehung (leer = noch nie gedreht)
    mega: { week: '', index: 0, base: 0, claimed: false, count: 0, lastSkin: null, pendingSkins: [] },

    // ── Speichern ──
    load() {
        try {
            const d = JSON.parse(localStorage.getItem(PROGRESS_KEY));
            if (d && typeof d === 'object') {
                const num = v => (Number.isFinite(+v) ? Math.max(0, Math.floor(+v)) : 0);
                this.pp = num(d.pp);
                for (const h of POWER_HEROES) this.levels[h.id] = Math.min(POWER_MAX, num(d.levels && d.levels[h.id]));
                this.xp = num(d.xp);
                this.pathClaimed = Math.min(PATH_STEPS, num(d.pathClaimed));
                this.questStep = d.questStep && typeof d.questStep === 'object' ? d.questStep : {};
                this.stats = d.stats && typeof d.stats === 'object' ? d.stats : {};
                if (d.daily && Array.isArray(d.daily.list)) this.daily = d.daily;
                this.boxes = Array.isArray(d.boxes) ? d.boxes.map(t => clamp(t | 0, 0, BOX_RARITIES.length - 1)) : [];
                this.box = d.box && typeof d.box === 'object' ? d.box : null;
                if (d.dailyQ && Array.isArray(d.dailyQ.list)) this.dailyQ = d.dailyQ;
                // alter Spielstand ohne das Rad: leere Woche = die erste Drehung ist gratis
                this.rad = d.rad && typeof d.rad === 'object' && typeof d.rad.week === 'string'
                    ? { week: d.rad.week } : { week: '' };
                // alter Spielstand ohne Mega-Quest: leere Woche = das Quest dieser Woche fängt bei 0 an
                this.mega = d.mega && typeof d.mega === 'object' ? {
                    week: typeof d.mega.week === 'string' ? d.mega.week : '',
                    index: clamp(Math.floor(num(d.mega.index)), 0, MEGA_QUESTS.length - 1),
                    base: num(d.mega.base),
                    claimed: !!d.mega.claimed,
                    count: num(d.mega.count),
                    lastSkin: d.mega.lastSkin && typeof d.mega.lastSkin === 'object' && d.mega.lastSkin.id
                        ? { id: String(d.mega.lastSkin.id), wartet: !!d.mega.lastSkin.wartet } : null,
                    pendingSkins: Array.isArray(d.mega.pendingSkins)
                        ? d.mega.pendingSkins.filter(x => typeof x === 'string').slice(0, MEGA_SKINS.length) : [],
                } : { week: '', index: 0, base: 0, claimed: false, count: 0, lastSkin: null, pendingSkins: [] };
            }
        } catch (e) { /* kaputter Stand: neu beginnen */ }
        this._ensureDaily();
        this._giveWaitingSkins();
    },

    save() {
        try {
            localStorage.setItem(PROGRESS_KEY, JSON.stringify({
                pp: this.pp, levels: this.levels, xp: this.xp, pathClaimed: this.pathClaimed,
                questStep: this.questStep, stats: this.stats, daily: this.daily, boxes: this.boxes, box: this.box,
                dailyQ: this.dailyQ, rad: this.rad, mega: this.mega,
            }));
        } catch (e) { /* privater Modus */ }
    },

    // ── Belohnungen gutschreiben (eine Stelle für alles) ──
    // r = { coins, jewels, pp, stars, box (Start-Seltenheit), xp }
    grant(r) {
        if (!r) return;
        if (r.coins) Game._grantCoins(r.coins);
        if (r.jewels) Game._grantJewels(r.jewels);
        if (r.pp) this.pp += r.pp;
        if (r.stars) Game.boseStarUses = (Game.boseStarUses || 0) + r.stars;
        if (r.box !== undefined && r.box !== null) this.boxes.push(clamp(r.box | 0, 0, BOX_RARITIES.length - 1));
        if (r.upgrade && typeof upgradeKnown === 'function' && upgradeKnown(r.upgrade) && Game.boughtUpgrades) {
            // Ein vom Glücksrad gewonnenes Extra: derselbe Merker wie ein Kauf im Shop (js/upgrades.js)
            Game.boughtUpgrades[r.upgrade] = true;
        }
        if (r.xp) this.xp += r.xp;
        this.save();
        Game.save();
    },

    // Kurzer Text für eine Belohnung, z. B. „+40 🪙“
    rewardText(r) {
        if (!r) return '';
        if (r.label) return r.label;
        const p = [];
        if (r.coins) p.push(r.coins + ' Münzen');
        if (r.jewels) p.push(r.jewels + ' Juwelen');
        if (r.pp) p.push(r.pp + ' Powerpunkte');
        if (r.stars) p.push(r.stars + (r.stars === 1 ? ' Böser Stern' : ' Böse Sterne'));
        if (r.box !== undefined && r.box !== null) p.push((r.box ? BOX_RARITIES[r.box].name + ' ' : '') + 'Glücksbox');
        if (r.xp) p.push(r.xp + ' EP');
        return p.join(', ');
    },

    rewardIcon(r) {
        if (!r) return '';
        if (r.box !== undefined && r.box !== null) return '🎁';
        if (r.stars) return '😈';
        if (r.jewels) return '💎';
        if (r.pp) return '<span class="pp-orb"></span>';
        if (r.xp) return '⭐';
        return '🪙';
    },

    // ── Upgrades mit Powerpunkten ──
    heroUnlocked(id) {
        const h = POWER_HEROES.find(x => x.id === id);
        if (!h) return false;
        if (!h.from) return true;
        // Feste Freischaltung im Spielstand (Panda: Belohnung für Welt 47)
        if (h.needs) return !!(Game[h.needs]);
        return !!(Game.worldRewardClaims && Game.worldRewardClaims['w' + h.from]) || (Game.maxWorldUnlocked || 1) > h.from;
    },
    nextCost(id) {
        const lv = this.levels[id] || 0;
        return lv >= POWER_MAX ? null : POWER_COSTS[lv];
    },
    canUpgrade(id) {
        const c = this.nextCost(id);
        return c !== null && this.heroUnlocked(id) && this.pp >= c;
    },
    upgrade(id) {
        if (!this.canUpgrade(id)) return false;
        this.pp -= this.nextCost(id);
        this.levels[id] = (this.levels[id] || 0) + 1;
        this.addStat('upgrades', 1);
        this.save();
        return true;
    },
    // Beim Weltstart: Stufen auf Mark und die Freunde anwenden (main.js ruft das nach dem Aufbau auf)
    applyPower(game) {
        const p = game.player;
        const lm = this.levels.mark || 0;
        if (p && lm) {
            p.maxHp += lm * POWER_HEROES[0].hpPerLevel;
            p.hp = p.maxHp;
            const k = 1 + lm * POWER_HEROES[0].dmgPerLevel;
            if (p.meleeWeapon) p.meleeWeapon.damage *= k;
            if (p.rangedWeapon) p.rangedWeapon.damage *= k;
        }
        for (const c of game.companions) {
            const id = c instanceof Juri ? 'juri'
                : (typeof ShadowCrocodile !== 'undefined' && c instanceof ShadowCrocodile ? 'croc'
                    : (typeof PandaBuddy !== 'undefined' && c instanceof PandaBuddy ? 'panda' : null));
            const lv = id ? this.levels[id] || 0 : 0;
            if (!lv) continue;
            const h = POWER_HEROES.find(x => x.id === id);
            c.maxHp = Math.round(c.maxHp * (1 + lv * h.hpMulPerLevel));
            c.hp = c.maxHp;
            if (c.damage) c.damage *= 1 + lv * h.dmgPerLevel;
            c.powerLevel = lv;
        }
        if (p) p.powerLevel = lm;
    },

    // ── Quests ──
    addStat(key, n) {
        this.stats[key] = (this.stats[key] || 0) + n;
    },
    // Aktuelle Stufe einer Quest: { quest, index, target, xp, have, done, text }
    questState(q) {
        const i = this.questStep[q.id] || 0;
        let target, xp;
        if (i < q.steps.length) [target, xp] = q.steps[i];
        else {
            // nach der letzten Stufe: Ziel ×1,5, Erfahrung +20 je weitere Stufe
            const [lt, lx] = q.steps[q.steps.length - 1];
            const extra = i - q.steps.length + 1;
            target = Math.round(lt * Math.pow(1.5, extra) / 5) * 5 || lt + extra;
            xp = lx + 20 * extra;
        }
        const have = this.stats[q.stat] || 0;
        return { quest: q, index: i, target, xp, have: Math.min(have, target), done: have >= target, text: q.text(target) };
    },
    allQuests() { return QUESTS.map(q => this.questState(q)); },
    claimableQuests() {
        return this.allQuests().filter(s => s.done).length + this.dailyQuestStates().filter(s => s.done && !s.claimed).length
            + (this.megaState().done && !this.megaState().claimed ? 1 : 0);
    },

    // ── Tagesquests: jeden Tag 6 neue (Wunsch von Leander, 04.10.2026) ──
    // Zählen über dieselben Lebenszeit-Zähler, ab dem Stand beim Erzeugen (base).
    _ensureDailyQuests() {
        const today = typeof Game !== 'undefined' && Game._todayKey ? Game._todayKey() : '';
        if (!today || (this.dailyQ && this.dailyQ.date === today)) return;
        const rnd = seededRandom(parseInt(today.replace(/-/g, ''), 10) * 7 + 3);
        const pool = DAILY_QUEST_POOL.slice();
        const list = [];
        while (list.length < DAILY_QUEST_COUNT && pool.length) {
            const t = pool.splice(Math.floor(rnd() * pool.length), 1)[0];
            const k = Math.floor(rnd() * t.targets.length);
            list.push({ id: t.id, stat: t.stat, icon: t.icon, target: t.targets[k], xp: t.xp[k], base: this.stats[t.stat] || 0 });
        }
        this.dailyQ = { date: today, list, claimed: [] };
        this.save();
    },
    // Stand der Tagesquests: [{ id, icon, text, have, target, done, claimed, xp, daily: true }]
    dailyQuestStates() {
        this._ensureDailyQuests();
        if (!this.dailyQ) return [];
        return this.dailyQ.list.map(q => {
            const t = DAILY_QUEST_POOL.find(x => x.id === q.id);
            const have = Math.min(q.target, Math.max(0, (this.stats[q.stat] || 0) - q.base));
            return { id: q.id, icon: q.icon, text: t ? t.text(q.target) : q.id, have, target: q.target,
                done: have >= q.target, claimed: this.dailyQ.claimed.includes(q.id), xp: q.xp, daily: true };
        });
    },
    claimDailyQuest(id) {
        const s = this.dailyQuestStates().find(x => x.id === id);
        if (!s || !s.done || s.claimed) return 0;
        this.dailyQ.claimed.push(id);
        this.xp += s.xp;
        this.save();
        return s.xp;
    },
    // Erledigte Quest antippen: Erfahrung gutschreiben, nächste Stufe. Liefert die Erfahrung oder 0.
    claimQuest(id) {
        const q = QUESTS.find(x => x.id === id);
        if (!q) return 0;
        const s = this.questState(q);
        if (!s.done) return 0;
        this.questStep[id] = s.index + 1;
        this.xp += s.xp;
        this.save();
        return s.xp;
    },

    // ── Mega-Quest (Wunsch von Leander, 30.10.2026: jede Woche eins, extrem schwer) ──
    // Nummer der laufenden Woche = ganze Wochen seit dem ersten Donnerstag seit dem 1.1.1970
    // (derselbe Wochenrechner wie beim Wochenschlüssel des Glücksrads, hier nur als Zahl).
    megaWeekNumber(d) {
        const t = d || new Date();
        const day = new Date(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()));
        const wd = day.getUTCDay() || 7;                       // Montag = 1 … Sonntag = 7
        day.setUTCDate(day.getUTCDate() + 4 - wd);             // auf den Donnerstag dieser Woche stellen
        return Math.floor(day.getTime() / 604800000);
    },
    // Welches Mega-Quest gerade läuft: die Reihenfolge der Liste, Woche für Woche weitergedreht.
    // Der Schlüssel ist die Woche des Glücksrads („JJJJ-Wnn“) – Reihenfolge und Woche hängen damit am
    // exakt selben Faden (der Donnerstag der ISO-Woche zählt, wie bei radWeekKey()).
    megaWeekNumberForKey(key) {
        const m = /^(\d{4})-W(\d{1,2})$/.exec(String(key || ''));
        if (!m) return this.megaWeekNumber();
        const mon = new Date(Date.UTC(+m[1], 0, 4));
        mon.setUTCDate(mon.getUTCDate() + (1 - (mon.getUTCDay() || 7)));      // Montag der ISO-Woche 1
        return Math.floor((mon.getTime() + (+m[2] - 1) * 604800000 + 3 * 86400000) / 604800000);
    },
    megaIndexForWeek(key) {
        const n = (this.megaWeekNumberForKey(key) - MEGA_EPOCH_WEEK) % MEGA_QUESTS.length;
        return (n + MEGA_QUESTS.length) % MEGA_QUESTS.length;
    },
    megaIndexForDate(d) { return this.megaIndexForWeek(this.radWeekKey(d)); },
    // Ganze Tage bis zum nächsten Wochenbeginn (Montag Mitternacht, Ortszeit) – für „noch 3 Tage“.
    // Gerechnet wird von Mitternacht zu Mitternacht und gerundet, damit die Zeitumstellung
    // (24,5 bzw. 23,5 Stunden) nicht einen Tag zu viel anzeigt.
    megaDaysLeft() {
        const now = new Date();
        const heute = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (8 - (now.getDay() || 7))).getTime();
        return Math.max(1, Math.round((mon - heute) / 86400000));
    },
    // Neue Woche: das nächste Mega-Quest der Reihe, sein Zähler beginnt beim Stand des Wochenbeginns.
    _ensureMega() {
        const week = this.radWeekKey();
        if (this.mega.week === week) return;
        this.mega.week = week;
        this.mega.index = this.megaIndexForWeek(week);
        this.mega.claimed = false;
        this.mega.lastSkin = null;
        this.mega.base = this.stats[MEGA_QUESTS[this.mega.index].stat] || 0;
        this.save();
    },
    // Stand des Mega-Quests dieser Woche: { id, icon, text, have, target, done, claimed, xp, daysLeft, skin }
    megaState() {
        this._ensureMega();
        const q = MEGA_QUESTS[this.mega.index];
        const have = Math.max(0, (this.stats[q.stat] || 0) - this.mega.base);
        return { id: q.id, icon: q.icon, text: q.text(q.target), have: Math.min(have, q.target), target: q.target,
            done: have >= q.target, claimed: !!this.mega.claimed, xp: MEGA_XP, daysLeft: this.megaDaysLeft(),
            skin: this.mega.lastSkin };
    },
    // Skin geben: die Skin-Auswahl kommt aus einem parallelen Auftrag. Fehlt `Skins` noch, bleibt der Skin
    // im Spielstand als „wartet“ stehen und wird beim nächsten Laden nachgereicht (dann ist js/skins.js da).
    _giveSkin(id) {
        if (typeof Skins === 'undefined' || !Skins || typeof Skins.geben !== 'function') return false;
        try { Skins.geben(id); return true; } catch (e) { return false; }
    },
    _giveWaitingSkins() {
        if (!this.mega || !this.mega.pendingSkins.length) return;
        const offen = this.mega.pendingSkins.filter(id => !this._giveSkin(id));
        if (offen.length === this.mega.pendingSkins.length) return;    // Skins ist noch nicht da: weiter warten
        this.mega.pendingSkins = offen;
        const l = this.mega.lastSkin;
        if (l && l.wartet && !offen.includes(l.id)) l.wartet = false;
        this.save();
    },
    // Geschafftes Mega-Quest abholen: 1.000 EP, je ein zufälliges noch fehlendes kaufbares Extra der vier
    // Figuren (keine Weltbelohnung; hat eine keins mehr offen oder ist der Panda nicht freigeschaltet:
    // Juwelen in Höhe ihres Extra-Preises) und für das erste bzw. zweite Mal den besonderen Skin.
    // Liefert { xp, upgrades: [Ids], jewels, skins: [Ids] } oder null, wenn nichts zu holen ist.
    claimMega() {
        const s = this.megaState();
        if (!s.done || s.claimed) return null;
        this.mega.claimed = true;
        this.mega.count++;
        const out = { xp: MEGA_XP, upgrades: [], jewels: 0, skins: [] };
        const kaufbar = typeof upgradesToBuy === 'function' ? upgradesToBuy(Game) : [];
        for (const figur of MEGA_FIGURES) {
            const offen = (figur === 'panda' && !this.heroUnlocked('panda')) ? [] : kaufbar.filter(u => u.figur === figur);
            if (!offen.length) {
                out.jewels += typeof upgradePrice === 'function' ? upgradePrice({ figur }) : 0;
                continue;
            }
            out.upgrades.push(offen[Math.floor(Math.random() * offen.length)].id);
        }
        if (this.mega.count <= MEGA_SKINS.length) {
            const id = MEGA_SKINS[this.mega.count - 1];
            out.skins.push(id);
            const gegeben = this._giveSkin(id);
            this.mega.lastSkin = { id, wartet: !gegeben };
            if (!gegeben && !this.mega.pendingSkins.includes(id)) this.mega.pendingSkins.push(id);
        }
        this.grant({ xp: out.xp, jewels: out.jewels });
        for (const id of out.upgrades) this.grant({ upgrade: id });
        return out;
    },

    // ── Power-Pfad ──
    // Wie viel Erfahrung bis einschließlich Stufe n nötig ist
    pathTotal(n) { let t = 0; for (let i = 1; i <= n; i++) t += pathCost(i); return t; },
    pathReached() { let n = 0; while (n < PATH_STEPS && this.xp >= this.pathTotal(n + 1)) n++; return n; },
    pathClaimable() { return this.pathReached() - this.pathClaimed; },
    // Nächste erreichte Belohnung abholen. Liefert die Belohnung oder null.
    claimPath() {
        if (this.pathClaimed >= this.pathReached()) return null;
        const n = this.pathClaimed + 1;
        const r = pathReward(n);
        this.pathClaimed = n;
        this.grant(r);
        return { step: n, ...r };
    },

    // ── Tagesleiste (10 Belohnungen je Tag, eine nach jeder Runde) ──
    _ensureDaily() {
        const today = typeof Game !== 'undefined' && Game._todayKey ? Game._todayKey() : '';
        if (!today || this.daily.date === today) return;
        const rnd = seededRandom(parseInt(today.replace(/-/g, ''), 10));
        const list = [];
        for (let i = 0; i < DAILY_SLOTS; i++) {
            const x = rnd();
            const late = i >= 6;          // die letzten Felder sind etwas besser
            let r;
            if (x < 0.03) r = { jewels: 5 + 5 * Math.floor(rnd() * 2) };                 // Juwelen: sehr selten
            else if (x < 0.13) r = { stars: 1 };
            else if (x < 0.25) r = { box: late && rnd() < 0.4 ? 1 : 0 };
            else if (x < 0.62) r = { pp: round5((late ? 15 : 10) + rnd() * 25) };
            else r = { coins: round5((late ? 40 : 20) + rnd() * 60) };
            list.push(r);
        }
        this.daily = { date: today, list, got: 0 };
        this.save();
    },
    dailyList() { this._ensureDaily(); return this.daily; },

    // ── Runde: Zähler während des Kampfs ──
    startRound(world) {
        this.round = { world, kills: 0, bosses: 0, coins: 0, chests: 0, keys: 0, hurt: 0, ended: false,
            before: this.allQuests().map(s => ({ id: s.quest.id, have: s.have, done: s.done })),
            beforeDaily: this.dailyQuestStates().map(s => ({ id: s.id, done: s.done })) };
    },
    onKill(enemy) { if (this.round && !this.round.ended && this.round.world > 0) { if (enemy.isBoss) this.round.bosses++; else this.round.kills++; } },
    onCoin(v) { if (this.round && !this.round.ended && this.round.world > 0) this.round.coins += v; },
    onChest() { if (this.round && !this.round.ended && this.round.world > 0) this.round.chests++; },
    onKey() { if (this.round && !this.round.ended && this.round.world > 0) this.round.keys++; },
    onHurt() { if (this.round && !this.round.ended) this.round.hurt++; },

    // Runde vorbei (won = Welt geschafft). Zählt die Quests weiter, gibt die nächste Tagesbelohnung und
    // liefert eine Zusammenfassung für die Endseite. Training und abgebrochene Runden zählen nicht.
    endRound(won) {
        const r = this.round;
        if (!r || r.ended) return this.lastSummary || null;
        r.ended = true;
        if (r.world <= 0) { this.lastSummary = null; return null; }
        this.addStat('kills', r.kills);
        this.addStat('bosses', r.bosses);
        this.addStat('coins', r.coins);
        this.addStat('chests', r.chests);
        this.addStat('keys', r.keys);
        this.addStat('rounds', 1);
        if (won) {
            this.addStat('wins', 1);
            if (r.hurt === 0) this.addStat('flawless', 1);
            if (Game.settings && Game.settings.difficulty !== 'normal') this.addStat('hardwins', 1);
        }
        // Endseite: zuerst alle Tagesquests, dann die Dauerquests, die in dieser Runde weitergekommen sind
        const quests = this.dailyQuestStates().map(s => {
            const b = (r.beforeDaily || []).find(x => x.id === s.id);
            return { ...s, newlyDone: s.done && !s.claimed && !!b && !b.done };
        });
        for (const s of this.allQuests()) {
            const b = r.before.find(x => x.id === s.quest.id);
            if (!b || (s.have === b.have && s.done === b.done)) continue;
            quests.push({ id: s.quest.id, icon: s.quest.icon, text: s.text, have: s.have, target: s.target,
                done: s.done, newlyDone: s.done && !b.done, xp: s.xp });
        }
        // Tagesleiste: nächste Belohnung. In einer WELT gibt es sie erst nach einem Sieg (Wunsch von
        // Leander, 02.11.2026) - eine verlorene Welt bringt nichts mehr, auch keinen einzigen besiegten
        // Gegner. In den Extra-Modi bleibt es wie bisher: dort zählt eine verlorene Runde mit, sobald
        // mindestens ein Gegner besiegt wurde (Modi haben ein „Gewonnen“ im engeren Sinn selten).
        let daily = null;
        const d = this.dailyList();
        const modus = typeof Game !== 'undefined' && !!Game.activeMode;
        if (d.got < d.list.length && (won || (modus && r.kills > 0))) {
            daily = { index: d.got, ...d.list[d.got] };
            d.got++;
            this.grant(daily);
        }
        this.save();
        this.lastSummary = { won, world: r.world, kills: r.kills, bosses: r.bosses, coins: r.coins, quests, daily };
        return this.lastSummary;
    },

    // ── Glücksboxen öffnen (wie die Bösen Sterne: 5 Versuche, Aufstieg mit Glück, kein Zurück) ──
    startBox(preferTier) {
        if (this.box) return true;                 // angefangene Box läuft weiter
        if (!this.boxes.length) return false;
        // gewünschte Stufe (gerade gekauft/bekommen), sonst die beste vorhandene Box zuerst
        let best = 0;
        for (let i = 1; i < this.boxes.length; i++) if (this.boxes[i] > this.boxes[best]) best = i;
        const want = preferTier === undefined || preferTier === null ? -1 : this.boxes.lastIndexOf(preferTier | 0);
        if (want >= 0) best = want;
        const tier = this.boxes.splice(best, 1)[0];
        this.box = { tier, tries: BOX_TRIES, done: tier >= BOX_RARITIES.length - 1 };
        this.save();
        return true;
    },
    // Ein Versuch. Liefert true bei Aufstieg.
    boxTap() {
        const b = this.box;
        if (!b || b.done) return false;
        b.tries--;
        const max = BOX_RARITIES.length - 1;
        const up = b.tier < max && Math.random() < BOX_UPGRADE_CHANCES[Math.min(b.tier, BOX_UPGRADE_CHANCES.length - 1)];
        if (up) b.tier++;
        if (b.tier >= max || b.tries <= 0) b.done = true;
        this.save();
        return up;
    },
    // Box öffnen: Liste der Belohnungen (jede einzeln, z. B. { coins: 35 }). Wird sofort gutgeschrieben.
    openBox() {
        const b = this.box;
        if (!b) return null;
        const tier = b.tier;
        const rar = BOX_RARITIES[tier];
        const n = randInt(rar.count[0], rar.count[1]);
        // Keine Bösen Sterne mehr aus der Glücksbox (Wunsch von Leander, 10.10.2026). An die Stelle des
        // Sterns treten Münzen oder Powerpunkte; die Anteile der übrigen Teile bleiben wie sie waren.
        const items = [];
        for (let i = 0; i < n; i++) {
            const x = Math.random();
            let it;
            // Mehr Juwelen (Wunsch von Leander, 01.12.2026): dreimal so oft, doppelt so viel
            if (x < 0.12 + tier * 0.03) it = { jewels: round5(10 + Math.random() * (10 + tier * 10)) };
            else if (x < 0.15 + tier * 0.04) it = Math.random() < 0.5                                       // bisher: ein böser Teil
                ? { coins: round5((15 + Math.random() * 45) * (1 + tier * 0.5)) }
                : { pp: round5((8 + Math.random() * 17) * (1 + tier * 0.35)) };
            else if (x < 0.5) it = { pp: round5((8 + Math.random() * 17) * (1 + tier * 0.35)) };
            else it = { coins: round5((15 + Math.random() * 45) * (1 + tier * 0.5)) };
            items.push(it);
            this.grant(it);
        }
        this.box = null;
        this.addStat('boxes', 1);
        this.save();
        return { tier, items };
    },

    // ── Glücksrad (Wunsch von Leander, 18./19.10.2026) ──
    // Genau EINE Drehung pro Kalenderwoche ist gratis (die Woche steht im Spielstand), jede weitere kostet
    // RAD_SPIN_COST Juwelen. Zu finden im Shop als Karte „Glücksrad“ (js/ui-rad.js).
    // Kalenderwoche nach ISO 8601 als Schlüssel „JJJJ-W01“ … (die Woche, nicht der Tag zählt).
    radWeekKey(d) {
        const t = d || new Date();
        const day = new Date(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()));
        const wd = day.getUTCDay() || 7;                       // Montag = 1 … Sonntag = 7
        day.setUTCDate(day.getUTCDate() + 4 - wd);             // auf den Donnerstag dieser Woche stellen
        const first = new Date(Date.UTC(day.getUTCFullYear(), 0, 1));
        const week = 1 + Math.round(((day.getTime() - first.getTime()) / 86400000 - 3) / 7);
        return day.getUTCFullYear() + '-W' + (week < 10 ? '0' : '') + week;
    },
    radFree() { return this.rad.week !== this.radWeekKey(); },
    radCanSpin() {
        return this.radFree() || (typeof Game !== 'undefined' && (Game.jewels | 0) >= RAD_SPIN_COST);
    },
    // Gleichmäßig eins der 15 Felder – jedes mit der Chance 1/15.
    radDraw() { return Math.floor(Math.random() * RAD_FIELDS.length); },
    // Die Belohnung eines Feldes als Gutschrift-Objekt (für grant()) mit kurzem Anzeigetext.
    // Das Upgrade-Feld nimmt ein zufälliges Extra, das noch fehlt und kaufbar wäre (ohne welt-Feld);
    // fehlt keines, geben die Felder Juwelen her.
    radReward(f) {
        if (f.kind === 'coins') return { coins: f.n, label: f.label };
        if (f.kind === 'pp') return { pp: f.n, label: f.label };
        if (f.kind === 'jewels') return { jewels: f.n, label: f.label };
        if (f.kind === 'stars') return { stars: f.n, label: f.label };
        if (f.kind === 'box') return { box: f.n, label: f.label };
        const pool = typeof upgradesToBuy === 'function' ? upgradesToBuy(Game) : [];
        if (pool.length) {
            const u = pool[Math.floor(Math.random() * pool.length)];
            return { upgrade: u.id, emoji: u.emoji, name: u.name, text: u.text, label: u.name };
        }
        return { jewels: RAD_FALLBACK_JEWELS, label: RAD_FALLBACK_JEWELS + ' Juwelen' };
    },
    // Drehen: bezahlt (oder zählt die Wochen-Drehung), zieht ein Feld und schreibt die Belohnung gut.
    // Liefert null, wenn die Woche schon gedreht ist und die Juwelen nicht reichen – dann dreht das Rad auch nicht.
    // gekauft = die Drehung wurde schon bezahlt (Fragezeichen-Feld im Coinshop): weder Juwelen noch die
    // Gratis-Drehung der Woche werden angetastet.
    radSpin(gekauft) {
        const free = !gekauft && this.radFree();
        if (!free && !gekauft && !Game._spendJewels(RAD_SPIN_COST)) return null;
        const index = this.radDraw();
        const reward = this.radReward(RAD_FIELDS[index]);
        if (free) this.rad.week = this.radWeekKey();
        this.grant(reward);            // grant() speichert den Spielstand
        return { index, field: RAD_FIELDS[index], reward, free };
    },
};
