// ── Saisonpass: der Power-Pfad als Saison (6 Wochen, 50 Stufen, Bronze/Silber/Gold, Titel am Ende) ──
// Regeln und Zahlen: SAISON-SPEZ Abschnitte 1 bis 4. Die drei Bildschirme (Abschnitt 5) baut dasselbe
// Objekt unten in derselben Datei - Formen und Anordnung aus den Entwürfen saison-pfad2-mitte/-ende,
// saison-kaufen und saison-ende, Farben und Deko je Saison (Weihnachten Dunkelblau/Weiß/Rot/Gold).
// Der runde Knopf heißt weiter „Power-Pfad" und steht in js/ui-progress.js: von dort kommen der Aufruf
// von Saison.zeige() und die Zahl am Knopf (Saison.abholbar()). Der alte Power-Pfad in js/progress.js
// lebt nur noch für den Übergang alter Spielstände (Abschnitt 3).

// Beginn der ersten Saison: 25. November 2026 (Thomas, 30.11.2026: die Weihnachtssaison darf schon vor
// dem 1.12. laufen und gilt sofort nach dem Ausrollen). Hier und sonst nirgends ändern - eine Zeile.
const SAISON1_BEGINN = { jahr: 2026, monat: 11, tag: 25 };
const SAISON_KEY = 'mark-saison-v1';
const SAISON_STUFEN = 50;          // jede Saison hat 50 Stufen
const SAISON_TAGE = 42;            // 6 Wochen je Saison
const SAISON1_TAGE = 43;           // die erste reicht bis einschließlich 6. Januar (wie der Advent)
const PASS_PREIS = { silber: 2500, gold: 3500, aufstieg: 1000 };   // nur Juwelen, nie echtes Geld
const PASS_RANG = { bronze: 0, silber: 1, gold: 2 };
const BAHNEN = ['bronze', 'silber', 'gold'];
const BAHN_FARBEN = { bronze: '#d08a4e', silber: '#b9c6d8', gold: '#ffd23f' };
const BAHN_EMOJI = { bronze: '🥉', silber: '🥈', gold: '🥇' };

// Die Saisonliste (Abschnitt 2). Ist sie zu Ende, wiederholt sie sich mit neuer Saisonnummer.
// gabe  = was in Silber und Gold jede 5. Stufe liegt (Geschenk oder Böse Sterne)
// skin  = Gold-Belohnung auf Stufe 50 (ohne skin gibt es dort ein Upgrade)
const SAISONS = [
    {
        nr: 1, name: 'Weihnachtssaison', emoji: '🎄', titel: 'Weihnachtsheld',
        farben: {
            oben: '#16305e', mitte: '#0d1f42', unten: '#071120',
            weg: '#7fa4cc', wegHell: '#eef6ff', wegStrich: '#bcd4ee',
            text: '#eaf3ff', hinweis: '#ffe38a', akzent: '#ff4d4d',
        },
        deko: ['⛄', '🎁', '🌲', '🎄', '🔔', '🛷', '⛄', '🌲'],
        schnee: 46,
        gabe: { gift: 1 },
        skin: 'juri-eis',
    },
    {
        nr: 2, name: 'Dino-Saison', emoji: '🦖', titel: 'Dino-Jäger',
        farben: {
            oben: '#2a5a3a', mitte: '#142a20', unten: '#0b1712',
            weg: '#6b4a24', wegHell: '#c9a46a', wegStrich: '#e8c98e',
            text: '#e8f5ec', hinweis: '#ffe38a', akzent: '#ff9f1c',
        },
        deko: ['🌿', '🦕', '🌴', '🌋', '🦴', '🥚', '🌴', '🌿'],
        schnee: 0,
        gabe: { stars: 1 },
        skin: null,
    },
];

const Saison = {
    // Testdatum nur für Proben (Abschnitt 2): ersetzt das heutige Datum. Nirgends sichtbar, nie gespeichert.
    testDatum: null,
    _st: null,
    _amRechnen: false,
    seite: 'pfad',
    _kopf: null,

    // ── Zeit (Abschnitt 2) ──
    heute() {
        const d = this.testDatum instanceof Date ? this.testDatum : null;
        return d ? new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0, 0) : new Date();
    },
    dauer(nr) { return nr === 1 ? SAISON1_TAGE : SAISON_TAGE; },
    defFuer(nr) { return SAISONS[(Math.max(1, nr) - 1) % SAISONS.length]; },
    // Laufende Saison: Nummer (zählt über die Liste hinaus weiter), Gestalt, Tag und Resttage.
    info() {
        const d = this.heute();
        const start = new Date(SAISON1_BEGINN.jahr, SAISON1_BEGINN.monat - 1, SAISON1_BEGINN.tag, 12);
        const jetzt = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
        let tage = Math.round((jetzt.getTime() - start.getTime()) / 86400000);
        let nr = 1;
        while (tage >= this.dauer(nr) && nr < 5000) { tage -= this.dauer(nr); nr++; }
        const dauer = this.dauer(nr);
        return { nr, def: this.defFuer(nr), dauer, tag: tage + 1,
            tageRestlich: Math.max(1, dauer - Math.max(0, tage)), laeuft: tage >= 0 };
    },

    // ── Spielstand (alte Stände ohne diesen Teil laden einfach weiter) ──
    _xp() { return typeof Progress !== 'undefined' && Progress ? (Progress.xp | 0) : 0; },
    _neu(nr) {
        return { saison: nr, pass: 'bronze', claimed: { bronze: 0, silber: 0, gold: 0 },
            xpBase: this._xp(), titeln: [], ende: null, uebertragen: false };
    },
    _heilen(d) {
        const zahl = v => (Number.isFinite(+v) ? Math.max(0, Math.floor(+v)) : 0);
        const st = this._neu(Math.max(1, zahl(d.saison)));
        st.pass = PASS_RANG[d.pass] === undefined ? 'bronze' : d.pass;
        for (const b of BAHNEN) st.claimed[b] = Math.min(SAISON_STUFEN, zahl(d.claimed && d.claimed[b]));
        st.xpBase = zahl(d.xpBase);
        st.titeln = Array.isArray(d.titeln) ? d.titeln.filter(x => typeof x === 'string').slice(0, 40) : [];
        st.uebertragen = !!d.uebertragen;
        if (d.ende && typeof d.ende === 'object' && Array.isArray(d.ende.texte)) {
            st.ende = { name: String(d.ende.name || ''), emoji: String(d.ende.emoji || '🏆'),
                titel: d.ende.titel ? String(d.ende.titel) : null, geschafft: !!d.ende.geschafft,
                texte: d.ende.texte.filter(x => typeof x === 'string').slice(0, 12) };
        }
        return st;
    },
    _lesen() {
        let st = null;
        try {
            const d = JSON.parse(localStorage.getItem(SAISON_KEY));
            if (d && typeof d === 'object') st = this._heilen(d);
        } catch (e) { /* kaputter Stand: die Saison beginnt neu */ }
        this._st = st || this._neu(this.info().nr);
        return this._st;
    },
    _sichern() {
        try { localStorage.setItem(SAISON_KEY, JSON.stringify(this._st)); } catch (e) { /* privater Modus */ }
    },
    // Der eine Einstiegspunkt: lädt, rechnet eine verpasste Saison ab und überträgt den alten Power-Pfad.
    // `_amRechnen` hält die Gutschrift davon ab, beim Nachlesen wieder hier hereinzufallen.
    zustand() {
        if (!this._st) this._lesen();
        const st = this._st;
        if (this._amRechnen) return st;
        this._amRechnen = true;
        try {
            const info = this.info();
            let geändert = false;
            // Liegen mehrere Saisonen zurück (z. B. im Urlaub), wird eine nach der anderen abgewickelt -
            // sonst verschmelzen sie zu einer und die mittlere fällt samt Belohnungen und Titel weg.
            for (let sicher = 0; info.nr > st.saison && sicher < 400; sicher++) {
                this._abschluss(st, info);
                geändert = true;
            }
            if (!st.uebertragen) { this._uebertrag(st); geändert = true; }
            if (geändert) this._sichern();
        } finally {
            this._amRechnen = false;
        }
        return st;
    },
    // main.js ruft das direkt nach Progress.load() auf - so wird auch ohne geöffneten Pfad abgerechnet.
    init() { this.zustand(); return this; },

    // ── Erfahrung und Stufe (Abschnitt 3) ──
    // Saison-Erfahrung = Lebens-Erfahrung seit Saisonbeginn (Progress.xp selbst bleibt, wie es ist).
    erfahrung() { return Math.max(0, this._xp() - this.zustand().xpBase); },
    // So viele Stufen sind mit dieser Erfahrung erreicht (Kosten wie bisher: pathCost(n)).
    // So viel Erfahrung haben n Stufen zusammen gekostet (dieselben Kosten wie im alten Pfad).
    _erfahrungBis(n) { let t = 0; for (let i = 1; i <= Math.min(SAISON_STUFEN, n); i++) t += pathCost(i); return t; },
    stufeFuer(xp) {
        let n = 0, sum = 0;
        while (n < SAISON_STUFEN) { const k = pathCost(n + 1); if (xp < sum + k) break; sum += k; n++; }
        return n;
    },
    stufe() { return this.stufeFuer(this.erfahrung()); },
    // Anzeige: eine ganz frische Saison steht auf Stufe 1 (jede Saison beginnt bei Stufe 1).
    stufeAnzeige() { return Math.max(1, Math.min(SAISON_STUFEN, this.stufe())); },
    // Fortschritt innerhalb der laufenden Stufe (für Zahl und Balken).
    schritt() {
        const n = this.stufe(), xp = this.erfahrung();
        let base = 0;
        for (let i = 1; i <= n; i++) base += pathCost(i);
        const need = n >= SAISON_STUFEN ? 1 : pathCost(n + 1);
        const cur = n >= SAISON_STUFEN ? need : Math.max(0, Math.min(need, xp - base));
        return { n, base, need, cur, pct: Math.round(cur / need * 100) };
    },

    // ── Belohnungen (Abschnitt 4) ──
    gabe(def) { return def.gabe.gift ? { gift: def.gabe.gift } : { stars: def.gabe.stars }; },
    // Belohnung der Stufe n in einer Bahn. Bronze = der bisherige Power-Pfad; Silber und Gold liegen obendrauf.
    belohnung(def, bahn, n) {
        if (bahn === 'bronze') {
            if (n < SAISON_STUFEN) return pathReward(n);
            return { jewels: 500, box: 4, titel: def.titel,
                label: 'Titel ' + def.titel + ' · 500 Juwelen · Ultragroße Glücksbox' };
        }
        if (bahn === 'silber') {
            if (n % 10 === 0) return { jewels: 100, label: '100 Juwelen' };
            if (n % 5 === 0) return this.gabe(def);
            if (n % 2 === 1) { const v = round5(100 + 10 * n); return { coins: v }; }
            return { pp: 30 + 2 * n };
        }
        if (n >= SAISON_STUFEN) return def.skin ? { skin: def.skin } : { upgrade: 1 };
        if (n % 10 === 0) return { upgrade: 1 };
        if (n % 5 === 0) return this.gabe(def);
        if (n % 2 === 1) return { jewels: 20, label: '20 Juwelen' };
        return { box: 0, label: 'Glücksbox' };
    },
    skinName(id) {
        const s = typeof Skins !== 'undefined' && Skins && Skins.dickel ? Skins.dickel[id] : null;
        return s ? s.name : 'Saison-Skin';
    },
    skinEmoji(id) {
        const s = typeof Skins !== 'undefined' && Skins && Skins.dickel ? Skins.dickel[id] : null;
        return s ? s.emoji : '🎨';
    },
    skinFigur(id) {
        const s = typeof Skins !== 'undefined' && Skins && Skins.dickel ? Skins.dickel[id] : null;
        return s ? s.figur : 'mark';
    },
    // Ein zufälliges noch fehlendes kaufbares Extra einer freigeschalteten Figur - derselbe Helfer wie
    // beim Mega-Quest und den Advents-Türchen. Fehlt keines, treten Juwelen in Höhe des Extra-Preises an.
    fehlendesUpgrade() {
        const pool = (typeof upgradesToBuy === 'function' ? upgradesToBuy(typeof Game !== 'undefined' ? Game : null) : [])
            .filter(u => typeof Progress !== 'undefined' && Progress.heroUnlocked(u.figur));
        return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
    },

    // ── Gutschrift (eine Stelle für alle drei Bahnen) ──
    // Liefert denselben Eintrag für die Anzeige zurück: bei einem Extra zusätzlich Id und Name,
    // ist kein Extra mehr offen, statt dessen Juwelen in Höhe des Extra-Preises.
    geben(r) {
        if (!r) return null;
        const out = Object.assign({}, r);
        if (out.upgrade) {
            const u = this.fehlendesUpgrade();
            if (u) {
                out.upgradeId = u.id;
                out.name = u.name;
                if (typeof Progress !== 'undefined' && Progress.grant) Progress.grant({ upgrade: u.id });
            } else {
                // Gar kein Extra mehr offen: Juwelen als Ersatz. Weil zu keinem Eintrag mehr eine Figur
                // gehört, zahlt die Stufe das teuerste Extra überhaupt (850 für Mark) - keiner verliert.
                out.juwelenErsatz = true;
                const preise = ['mark', 'juri', 'croc', 'panda']
                    .map(f => (typeof upgradePrice === 'function' ? upgradePrice({ figur: f }) : 0));
                out.jewels = (out.jewels | 0) + Math.max(0, ...preise);
            }
            delete out.upgrade;
        }
        if (out.gift && typeof Geschenke !== 'undefined' && Geschenke && typeof Geschenke.geben === 'function') {
            try { Geschenke.geben(out.gift); } catch (e) { /* Geschenketeil nicht da */ }
        }
        if (out.skin && typeof Skins !== 'undefined' && Skins && typeof Skins.geben === 'function') {
            try { Skins.geben(out.skin); } catch (e) { /* Skin-Katalog noch ohne diesen */ }
        }
        const g = {};
        for (const k of ['coins', 'jewels', 'pp', 'stars', 'box']) if (out[k] !== undefined) g[k] = out[k];
        if (Object.keys(g).length && typeof Progress !== 'undefined' && Progress.grant) Progress.grant(g);
        if (out.titel) {
            const st = this.zustand();
            if (!st.titeln.includes(out.titel)) st.titeln.push(out.titel);
        }
        return out;
    },

    // ── Anzeige-Texte einer Belohnung ──
    icon(r) {
        if (r.skin) return this.skinEmoji(r.skin);
        if (r.gift) return '🎁';
        if (r.upgrade || r.upgradeId) return '🎖️';
        if (r.titel) return '🏆';
        return typeof Progress !== 'undefined' ? Progress.rewardIcon(r) : '🪙';
    },
    text(r) {
        if (r.label) return r.label;
        if (r.skin) return 'Skin ' + this.skinName(r.skin);
        if (r.gift) return r.gift + (r.gift === 1 ? ' Geschenk' : ' Geschenke');
        if (r.upgradeId) return r.name || '1 Upgrade';
        if (r.upgrade) return '1 Upgrade';
        if (r.juwelenErsatz) return (r.jewels | 0) + ' Juwelen (Extra schon da)';
        if (r.titel) return 'Titel ' + r.titel;
        return typeof Progress !== 'undefined' ? Progress.rewardText(r) : '';
    },
    // winziger Text im Kasten über der Station (die Art zeigt schon das Bild)
    kurz(r) {
        if (r.titel) return 'Titel';
        if (r.skin) return 'Skin';
        if (r.gift) return 'Geschenk';
        if (r.upgrade || r.upgradeId) return 'Extra';
        if (r.box !== undefined && r.box !== null) return r.box >= 3 ? 'riesig' : 'Box';
        if (r.coins || r.jewels || r.pp || r.stars) return String(r.coins || r.jewels || r.pp || r.stars);
        return '✓';
    },

    // ── Bahnen, Stand, Abholen ──
    besitzt(bahn) { return PASS_RANG[this.zustand().pass] >= PASS_RANG[bahn]; },
    preis(bahn) {
        if (bahn === 'silber') return PASS_PREIS.silber;
        return this.zustand().pass === 'silber' ? PASS_PREIS.aufstieg : PASS_PREIS.gold;
    },
    // Zahl der Belohnungen, die in allen eigenen Bahnen abholbar sind (rote Zahl am Knopf).
    abholbar() {
        const st = this.zustand(), erreicht = this.stufe();
        let n = 0;
        for (const b of BAHNEN) if (PASS_RANG[st.pass] >= PASS_RANG[b]) n += Math.max(0, erreicht - st.claimed[b]);
        return n;
    },
    // Station n in Bahn b abholen: gibt alles seit der letzten Abholung bis n (wie früher beim Power-Pfad).
    abholen(bahn, n) {
        const st = this.zustand();
        if (PASS_RANG[st.pass] < PASS_RANG[bahn]) return null;
        if (n < 1 || n > SAISON_STUFEN || n > this.stufe() || n <= st.claimed[bahn]) return null;
        const def = this.defFuer(st.saison);
        const items = [];
        for (let k = st.claimed[bahn] + 1; k <= n; k++) items.push(this.geben(this.belohnung(def, bahn, k)));
        st.claimed[bahn] = n;
        this._sichern();
        return items;
    },
    // Pass kaufen - nur mit Juwelen. Silber 2.500, Gold 3.500; wer Silber hat, steigt für 1.000 auf.
    // Ein gekaufter Pass gilt nur für die laufende Saison (beim Saisonende geht er weg).
    kaufen(bahn) {
        const st = this.zustand();
        if (bahn !== 'silber' && bahn !== 'gold') return false;
        if (PASS_RANG[st.pass] >= PASS_RANG[bahn]) return false;
        const preis = this.preis(bahn);
        if (typeof Game === 'undefined' || !Game._spendJewels || !Game._spendJewels(preis)) return false;
        st.pass = bahn;
        this._sichern();
        // Die Juwelen sind weg - beides zusammen sichern, sonst hilft ein Abbruch ohne pagehide
        // und der Pass ist zweimal zu haben (dieselbe Regel wie beim Extra-Kauf in js/upgrades.js).
        if (typeof Game !== 'undefined' && Game.save) Game.save();
        return true;
    },

    // ── Saisonende (Abschnitt 3): alles Abholbare gutgeschrieben, beim nächsten Öffnen die Ende-Seite ──
    _abschluss(st, info) {
        const def = this.defFuer(st.saison);
        const erreicht = this.stufeFuer(Math.max(0, this._xp() - st.xpBase));
        const items = [];
        for (const b of BAHNEN) {
            if (PASS_RANG[st.pass] < PASS_RANG[b]) continue;
            for (let k = st.claimed[b] + 1; k <= Math.min(erreicht, SAISON_STUFEN); k++) {
                items.push(this.geben(this.belohnung(def, b, k)));
            }
        }
        const geschafft = erreicht >= SAISON_STUFEN;
        const sammlung = this._sammeln(items);
        st.ende = { name: def.name, emoji: geschafft ? '🏆' : def.emoji, titel: geschafft ? def.titel : null,
            geschafft, texte: sammlung.map(x => x.text) };
        if (geschafft && !st.titeln.includes(def.titel)) st.titeln.push(def.titel);
        // Die nächste Saison fängt bei Stufe 1 an (SAISON-SPEZ Abschnitt 1): Bahnen weg, Abholen bei null,
        // Erfahrung bei null. Nichts wird in die nächste Saison mitgenommen.
        st.saison += 1;
        st.pass = 'bronze';
        for (const b of BAHNEN) st.claimed[b] = 0;
        st.xpBase = this._xp();
        if (info.nr === st.saison) {
            this._melden(`Ende der ${def.name}: ${sammlung.length ? sammlung.map(x => x.text).join(' · ') : 'nichts mehr offen'}`);
        }
        return st;
    },
    // Übergang vom alten Power-Pfad: erreichte, aber nicht abgeholte Belohnungen - einmal, mit Meldung.
    _uebertrag(st) {
        st.uebertragen = true;
        const P = typeof Progress !== 'undefined' ? Progress : null;
        if (!P || typeof P.pathReached !== 'function') return;
        const offen = P.pathReached() - (P.pathClaimed | 0);
        if (offen > 0) {
            const items = [];
            for (let k = (P.pathClaimed | 0) + 1; k <= P.pathReached(); k++) items.push(this.geben(pathReward(k)));
            this._melden(`Alter Power-Pfad: ${this._sammeln(items).map(x => x.text).join(' · ')} gutgeschrieben`);
        }
        // Danach gilt nur noch der Saisonpass: der alte Pfad bleibt abgeschlossen und taucht nie wieder auf.
        P.pathClaimed = PATH_STEPS;
        if (typeof P.save === 'function') P.save();
    },
    _melden(text) {
        if (typeof document === 'undefined' || !document.body) return;
        if (typeof UI === 'undefined' || !UI || typeof UI.flashMessage !== 'function') return;
        try { UI.flashMessage(text); } catch (e) { /* die Meldung ist nur Schmuck */ }
    },
    // Viele Belohnungen zu wenigen Chips zusammenfassen (Ende-Seite und kurze Meldungen).
    _sammeln(items) {
        const s = { coins: 0, jewels: 0, pp: 0, stars: 0, box: 0, gift: 0, upgrade: 0, skins: [], titel: null };
        for (const r of items || []) {
            if (!r) continue;
            if (r.coins) s.coins += r.coins;
            if (r.jewels) s.jewels += r.jewels;
            if (r.pp) s.pp += r.pp;
            if (r.stars) s.stars += r.stars;
            if (r.box !== undefined && r.box !== null) s.box++;
            if (r.gift) s.gift += r.gift;
            if (r.upgradeId || r.upgrade || r.juwelenErsatz) s.upgrade++;
            if (r.skin) s.skins.push(r.skin);
            if (r.titel) s.titel = r.titel;
        }
        const out = [];
        const zahl = n => n.toLocaleString('de-DE');
        if (s.coins) out.push({ icon: '🪙', text: zahl(s.coins) + ' Münzen' });
        if (s.jewels) out.push({ icon: '💎', text: zahl(s.jewels) + ' Juwelen' });
        if (s.pp) out.push({ icon: '🟣', text: zahl(s.pp) + ' Powerpunkte' });
        if (s.box) out.push({ icon: '🧰', text: s.box + (s.box === 1 ? ' Glücksbox' : ' Glücksboxen') });
        if (s.stars) out.push({ icon: '😈', text: s.stars + (s.stars === 1 ? ' Böser Stern' : ' Böse Sterne') });
        if (s.gift) out.push({ icon: '🎁', text: s.gift + (s.gift === 1 ? ' Geschenk' : ' Geschenke') });
        if (s.upgrade) out.push({ icon: '🎖️', text: s.upgrade + (s.upgrade === 1 ? ' Upgrade' : ' Upgrades') });
        for (const id of s.skins) out.push({ icon: this.skinEmoji(id), text: 'Skin ' + this.skinName(id) });
        if (s.titel) out.push({ icon: '🏆', text: 'Titel ' + s.titel });
        return out;
    },

    // Titel der letzten geschafften Saison (bleibt für immer) - kleine Zeile auf der Startseite.
    titel() { const st = this.zustand(); return st.titeln.length ? st.titeln[st.titeln.length - 1] : null; },
    titelZeile() {
        const t = this.titel();
        return t ? `<p class="ss-titel">🏆 ${t}</p>` : '';
    },

    // ── Bildschirme (Abschnitt 5) ──
    zeige(seite) {
        const el = typeof UI !== 'undefined' && UI.screens ? UI.screens.path : null;
        if (!el) return false;
        const st = this.zustand();
        this.seite = seite || (st.ende ? 'ende' : 'pfad');
        const info = this.info();
        const f = info.def.farben;
        el.style.setProperty('--ss-bg', `linear-gradient(180deg, ${f.oben} 0%, ${f.mitte} 58%, ${f.unten} 100%)`);
        el.style.setProperty('--ss-text', f.text);
        el.style.setProperty('--ss-hinweis', f.hinweis);
        el.innerHTML = this.seite === 'kaufen' ? this._seiteKaufen(info, st)
            : this.seite === 'ende' ? this._seiteEnde(st) : this._seitePfad(info, st);
        UI.show('path');
        if (this.seite === 'pfad') this._zurStufe(el);
        return true;
    },
    _kopfZeile() {
        return `<div class="page-head">
            <button class="btn small gray" data-act="title">◀ Zurück</button>
            <h2>🛤️ Power-Pfad</h2>${typeof UI !== 'undefined' && UI._chips ? UI._chips() : ''}</div>`;
    },
    // Oben auf dem Pfad: Saison-Name mit Emoji, „noch N Tage", Stufe und Balken, Kaufknöpfe.
    _banner(info, st) {
        const s = this.schritt();
        const jue = typeof Game !== 'undefined' ? (Game.jewels | 0) : 0;
        const knopf = (bahn, emoji, wort) => {
            const preis = this.preis(bahn), kann = jue >= preis, text = `${emoji} ${wort}`;
            return `<button class="btn small ${bahn === 'gold' ? '' : 'blue'}${kann ? '' : ' gray'}"
                data-act="sskaufen" data-bahn="${bahn}"${kann ? '' : ' disabled'}
                aria-label="${text} für ${preis} Juwelen">${emoji}<span class="ss-wort"> ${wort} ·</span> 💎 ${preis.toLocaleString('de-DE')}</button>`;
        };
        const kaufe = st.pass === 'gold' ? ''
            : (st.pass === 'silber' ? knopf('gold', '🥇', 'Auf Gold') : knopf('silber', '🥈', 'Silber') + knopf('gold', '🥇', 'Gold'));
        const fertig = s.n >= SAISON_STUFEN;
        return `<div class="ss-ban">
            <div class="ss-theme"><i>${info.def.emoji}</i><span class="ss-snr">Saison ${info.nr} · </span>${info.def.name}</div>
            <span class="ss-days">noch ${info.tageRestlich} ${info.tageRestlich === 1 ? 'Tag' : 'Tage'}</span>
            <span class="ss-lvl">Stufe ${this.stufeAnzeige()} von ${SAISON_STUFEN}${fertig ? '' : ` · ${s.cur}/${s.need} EP`}</span>
            <span class="ss-bar"><b style="width:${fertig ? 100 : s.pct}%"></b></span>
            <span class="ss-kauf">${kaufe}</span></div>`;
    },

    // ── Der Weg: 50 Stationen, darüber Silber und Gold, Stufe 50 als großer Pokal mit dem Titel ──
    _seitePfad(info, st) {
        const STEP = 96, AMP = 16;
        // Auf niedrigen Bildschirmen (800x360 und kleiner) wird der Streifen kürzer, damit der Weg mit den
        // Kästen und dem Text darunter nicht abgeschnitten wird. 236 ist der Entwurfswert bei 390 px Höhe.
        const hoch = typeof innerHeight === 'number' && innerHeight ? innerHeight : 390;
        const H = Math.max(196, Math.min(236, hoch - 154)), MID = H - 86;
        const cy = n => MID + Math.sin(n * 0.62) * AMP;
        const cx = n => (n - 1) * STEP + STEP / 2;
        const erreicht = this.stufe();
        const width = SAISON_STUFEN * STEP;
        const linie = k => {
            let d = `M -30 ${cy(0).toFixed(1)}`, px = -30, py = cy(0);
            for (let n = 1; n <= k; n++) {
                const x = cx(n), y = cy(n), m = (px + x) / 2;
                d += ` C ${m.toFixed(1)} ${py.toFixed(1)} ${m.toFixed(1)} ${y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
                px = x; py = y;
            }
            return d;
        };
        let stations = '';
        for (let n = 1; n <= SAISON_STUFEN; n++) stations += this._station(st, info.def, n, cx(n), cy(n), erreicht);
        let deko = '';
        for (let i = 0; i < info.def.deko.length; i++) {
            const n = 3 + i * 6;
            if (n > SAISON_STUFEN - 2) break;
            deko += `<span class="ss-deco" style="left:${(cx(n) + 30).toFixed(0)}px;top:${(i % 2 ? cy(n) + 44 : cy(n) - 122).toFixed(0)}px;font-size:${24 + (i % 3) * 6}px">${info.def.deko[i]}</span>`;
        }
        const f = info.def.farben;
        const d = linie(SAISON_STUFEN);
        const road = `<svg class="ss-road" width="${width}" height="${H}" viewBox="0 0 ${width} ${H}" aria-hidden="true">
            <path d="${d}" stroke="${f.weg}" stroke-width="30" fill="none" stroke-linecap="round"/>
            <path d="${d}" stroke="${f.wegHell}" stroke-width="21" fill="none" stroke-linecap="round"/>
            <path d="${linie(Math.max(1, erreicht))}" stroke="${BAHN_FARBEN.gold}" stroke-width="21" fill="none" stroke-linecap="round" opacity="0.4"/>
            <path d="${d}" stroke="${f.wegStrich}" stroke-width="2" fill="none" stroke-dasharray="7 11"/></svg>`;
        const legende = `<div class="ss-leg">${BAHNEN.map(b =>
            `<span><em style="--c:${BAHN_FARBEN[b]}"></em>${BAHN_EMOJI[b]} ${this._bahnName(b)}${this.besitzt(b) ? ' · hast du' : ''}</span>`).join('')}
            <span class="ss-leg-hint">Station antippen = abholen</span></div>`;
        const hinweis = info.laeuft ? '' : `<div class="ss-note">Die ${info.def.name} beginnt am ${SAISON1_BEGINN.tag}.${SAISON1_BEGINN.monat}.${SAISON1_BEGINN.jahr}.</div>`;
        return this._kopfZeile() + this._banner(info, st) + hinweis
            + `<div class="page-body"><div class="ss-scroll"><div class="ss-track" style="width:${width}px;height:${H}px">
                ${road}${deko}${this._schnee(info.def.schnee)}${stations}</div></div></div>` + legende;
    },
    _bahnName(b) { return b[0].toUpperCase() + b.slice(1); },
    // eine Station: Bronze-Kreis auf dem Weg, darüber die Silber- und die Gold-Belohnung
    _station(st, def, n, x, y, erreicht) {
        const gross = n >= SAISON_STUFEN;
        const rb = gross ? 37 : 27;
        let out = '';
        const kasten = (bahn, dy) => {
            const r = this.belohnung(def, bahn, n);
            const eigene = PASS_RANG[st.pass] >= PASS_RANG[bahn];
            const got = eigene && n <= st.claimed[bahn];
            const can = eigene && n <= erreicht && n > st.claimed[bahn];
            const akt = can ? ' data-act="ssabholen"' : (!eigene ? ' data-act="sskaufen"' : ' disabled');
            const klassen = ['ss-x', can ? 'can' : '', got ? 'got' : '', !eigene ? 'lock' : ''].join(' ');
            return `<button class="${klassen}" data-bahn="${bahn}" data-stufe="${n}" style="--c:${BAHN_FARBEN[bahn]};left:${(x - 20).toFixed(1)}px;top:${(y - rb - 37 + dy).toFixed(1)}px"${akt}
                aria-label="${bahn} Stufe ${n}: ${this.text(r)}"><i>${this.icon(r)}</i><small>${this.kurz(r)}</small></button>`;
        };
        out += kasten('gold', -35);
        out += kasten('silber', 0);
        const gotB = n <= st.claimed.bronze;
        const canB = !gotB && n <= erreicht;
        out += `<button class="ss-b${gotB ? ' got' : ''}${canB ? ' can' : ''}${gross ? ' goal' : ''}"
            data-bahn="bronze" data-stufe="${n}" style="left:${(x - rb).toFixed(1)}px;top:${(y - rb).toFixed(1)}px"
            ${canB ? ' data-act="ssabholen"' : ' disabled'} aria-label="Bronze Stufe ${n}: ${this.text(this.belohnung(def, 'bronze', n))}">
            <b>${n}</b><i>${gross ? '🏆' : this.icon(this.belohnung(def, 'bronze', n))}</i>${gotB ? '<s>✓</s>' : ''}</button>`;
        out += `<span class="ss-lab" style="left:${x}px;top:${(y + rb + 3).toFixed(1)}px">
            ${gross ? `<em class="ss-pill">🏆 ${def.titel}</em>` : this.text(this.belohnung(def, 'bronze', n))}</span>`;
        return out;
    },
    _schnee(n) {
        if (!n) return '';
        let s = '';
        for (let i = 0; i < n; i++) {
            s += `<i style="left:${(i * 103) % 4780}px;top:${(i * 47) % 190}px;--s:${2 + (i * 7) % 4}px;--d:${7 + (i * 11) % 8}s;--dl:-${((i * 53) % 140) / 10}s;--w:${((i * 29) % 61) - 30}px;opacity:${0.3 + ((i * 13) % 6) / 10}"></i>`;
        }
        return `<span class="ss-snow" aria-hidden="true">${s}</span>`;
    },
    // Der Pfad springt beim Öffnen zur aktuellen Stufe.
    _zurStufe(el) {
        const go = Math.min(SAISON_STUFEN, Math.max(1, this.stufe()));
        requestAnimationFrame(() => {
            const scroll = el.querySelector('.ss-scroll');
            const knoten = el.querySelector(`.ss-b[data-stufe="${go}"]`);
            if (!scroll || !knoten) return;
            scroll.scrollLeft = Math.max(0, knoten.offsetLeft - scroll.clientWidth / 2 + knoten.offsetWidth / 2);
        });
    },

    // ── Kaufseite: die drei Pässe nebeneinander (Entwurf saison-kaufen.png) ──
    _seiteKaufen(info, st) {
        const def = info.def;
        const gabe = def.gabe.gift ? 'jede 5. Stufe 1 Geschenk' : 'jede 5. Stufe 1 Böser Stern';
        const gold50 = def.skin ? `Stufe 50: Skin „${this.skinName(def.skin)}“` : 'Stufe 50: 1 Upgrade';
        const jue = typeof Game !== 'undefined' ? (Game.jewels | 0) : 0;
        const pass = (bahn, punkte) => {
            const eigene = this.besitzt(bahn);
            let fuss;
            if (bahn === 'bronze' || (bahn === 'silber' && st.pass === 'silber') || (bahn === 'gold' && st.pass === 'gold')) {
                fuss = '<span class="ss-owned">✓ hast du schon</span>';
            } else {
                const preis = this.preis(bahn);
                const aufstieg = bahn === 'gold' && st.pass === 'silber';
                const text = aufstieg ? 'Auf Gold' : 'Kaufen';
                fuss = `<button class="btn small ${bahn === 'gold' ? '' : 'blue'}${jue >= preis ? ' pulse' : ' gray'}"
                    data-act="sskaufen-tun" data-bahn="${bahn}"${jue >= preis ? '' : ' disabled'}>${text} · 💎 ${preis.toLocaleString('de-DE')}</button>
                    <span class="ss-hint">${aufstieg ? 'Aufstieg von Silber ·' : ''} gilt nur für diese Saison</span>`;
            }
            return `<div class="ss-pass${bahn === 'gold' ? ' best' : ''}" style="--c:${BAHN_FARBEN[bahn]}">
                ${bahn === 'gold' ? '<span class="ss-tag">das Beste</span>' : ''}
                <h3><i>${BAHN_EMOJI[bahn]}</i>${this._bahnName(bahn)}</h3>
                <ul>${punkte.map(t => `<li>${t}</li>`).join('')}</ul>
                <div class="ss-foot">${fuss}</div></div>`;
        };
        const kaesten = `<div class="ss-buy">
            ${pass('bronze', ['Für alle, gratis', 'Münzen, Powerpunkte, Glücksboxen',
                'wie der bisherige Power-Pfad', `Stufe 50: Titel „${def.titel}“`])}
            ${pass('silber', ['Alles von Bronze obendrauf', 'ungerade Stufen Münzen, gerade Powerpunkte',
                gabe, 'jede 10. Stufe 100 Juwelen'])}
            ${pass('gold', ['Alles von Bronze und Silber obendrauf', 'ungerade Stufen 20 Juwelen, gerade Glücksbox',
                gabe, 'jede 10. Stufe 1 Upgrade', gold50])}
        </div>`;
        return this._kopfZeile() + this._banner(info, st) + `<div class="page-body ss-scroll-y">${kaesten}</div>`;
    },

    // ── Ende-Seite: „Saison geschafft" bzw. „Saison vorbei" mit dem, was dazukam ──
    _seiteEnde(st) {
        const e = st.ende || { name: '', emoji: '🏆', titel: null, geschafft: false, texte: [] };
        return this._kopfZeile() + `<div class="ss-end">
            <div class="ss-rays" aria-hidden="true"></div>
            <div class="ss-big">${e.emoji}</div>
            <h3>${e.geschafft ? 'Saison geschafft!' : 'Saison vorbei'}</h3>
            <small class="ss-sub">${e.name}${e.geschafft ? '' : ' · alles Abholbare ist gutgeschrieben'}</small>
            ${e.titel ? `<div class="ss-pill gross">🏆 ${e.titel}</div>` : ''}
            <div class="ss-loot">${(e.texte || []).map(t => `<span>${t}</span>`).join('')}</div>
            <button class="btn green" data-act="ssende-weiter">Weiter</button>
        </div>`;
    },

    // ── Antippen ──
    click(act, btn) {
        if (act === 'ssabholen') {
            const items = this.abholen(btn.dataset.bahn, +btn.dataset.stufe);
            if (items && items.length) {
                if (typeof Sound !== 'undefined' && Sound.powerUp) Sound.powerUp();
                this._zeigeBelohnungen(items, 'Saisonpass');
            } else {
                this.zeige('pfad');
            }
            return true;
        }
        if (act === 'sskaufen') { this.zeige('kaufen'); return true; }
        if (act === 'sskaufen-tun') {
            const bahn = btn.dataset.bahn;
            if (this.kaufen(bahn)) {
                if (typeof Sound !== 'undefined' && Sound.powerUp) Sound.powerUp();
                this._melden(this._bahnName(bahn) + '-Pass gekauft 💎');
                this.zeige('pfad');
            } else {
                this._melden('Zu wenig Juwelen für diesen Pass');
                this.zeige('kaufen');
            }
            return true;
        }
        if (act === 'ssende-weiter') {
            const st = this.zustand();
            st.ende = null;
            this._sichern();
            this.zeige('pfad');
            return true;
        }
        return false;
    },

    // Die gewohnten Belohnungsseiten: Extras und Skins auf dem Belohnungsschirm, danach die Berge für
    // Münzen, Juwelen und Powerpunkte. Eine einzelne Glücksbox wird wie bisher sofort geöffnet.
    _zeigeBelohnungen(items, kopf) {
        const rest = [];
        const seiten = [];
        const extras = items.filter(r => r.upgradeId);
        if (extras.length) {
            seiten.push({ kind: 'upgrade', ids: extras.map(r => r.upgradeId),
                label: 'Neue Extras: ' + extras.map(r => r.name || 'Extra').join(' · ') });
        }
        for (const r of items) {
            if (r.skin) seiten.push({ kind: 'skin', hero: this.skinFigur(r.skin), skin: r.skin, label: 'Skin ' + this.skinName(r.skin) });
            else if (r.coins) rest.push({ coins: r.coins });
            else if (r.jewels) rest.push({ jewels: r.jewels });
            else if (r.pp) rest.push({ pp: r.pp });
        }
        const eineBox = items.length === 1 && items[0].box !== undefined && items[0].box !== null
            && !seiten.length && !rest.length;
        if (eineBox && typeof BoxUI !== 'undefined' && BoxUI.openNow && BoxUI.openNow(items[0].box, () => this.zeige('pfad'))) return;
        if (seiten.length) {
            this._kopf = kopf;
            UI._starSparks = [];
            UI._starBoom = null;
            UI._starBusy = false;
            UI._starTier = 3;
            UI._starPages = seiten;
            UI._starPage = 0;
            UI._starReturn = () => { this._kopf = null; this._berge(items, kopf); };
            UI.renderStarReward();
            return;
        }
        this._berge(items, kopf);
    },
    // Glücksboxen, Böse Sterne und Geschenke haben keinen Berg auf den Belohnungsseiten (js/ui-box.js zeigt
    // nur Münzen, Juwelen und Powerpunkte) - deshalb kurzer Hinweis, damit nichts ungefragt verschwindet.
    _sonst(items) {
        let box = 0, sterne = 0, geschenk = 0, titel = null;
        for (const r of items || []) {
            if (!r) continue;
            if (r.box !== undefined && r.box !== null) box++;
            if (r.stars) sterne += r.stars;
            if (r.gift) geschenk += r.gift;
            if (r.titel) titel = r.titel;
        }
        const out = [];
        if (titel) out.push('🏆 Titel ' + titel);
        if (box) out.push(box + (box === 1 ? ' Glücksbox' : ' Glücksboxen'));
        if (sterne) out.push(sterne + (sterne === 1 ? ' Böser Stern' : ' Böse Sterne'));
        if (geschenk) out.push(geschenk + (geschenk === 1 ? ' Geschenk' : ' Geschenke'));
        return out;
    },
    // Ein Berg je Sorte statt zwanzig einzelner Seiten: wer eine spätere Station holt, bekommt viele
    // Belohnungen auf einmal und wischt danach über höchstens drei Berge.
    _zusammen(rest) {
        let munzen = 0, juwelen = 0, punkte = 0;
        for (const r of rest || []) {
            if (!r) continue;
            if (r.coins) munzen += r.coins;
            if (r.jewels) juwelen += r.jewels;
            if (r.pp) punkte += r.pp;
        }
        const out = [];
        if (munzen) out.push({ coins: munzen });
        if (juwelen) out.push({ jewels: juwelen });
        if (punkte) out.push({ pp: punkte });
        return out;
    },
    // items = die ganzen Belohnungen dieser Abholung: für die Berge nur Münzen/Juwelen/Powerpunkte,
    // für die kurze Meldung alles, was dort nicht gezeigt wird (Boxen, Sterne, Geschenke, Titel).
    _berge(items, kopf) {
        const sonst = this._sonst(items);
        if (sonst.length) this._melden('dazu: ' + sonst.join(' · '));
        const berge = this._zusammen(items);
        if (berge.length && typeof BoxUI !== 'undefined' && BoxUI.showRewards
            && BoxUI.showRewards(berge, () => this.zeige('pfad'), { head: kopf || 'Saisonpass' })) return;
        const texte = this._sammeln(items).map(x => x.text);
        if (texte.length) this._melden(texte.join(' · '));
        this.zeige('pfad');
    },
};

// Knopf-Texte der Erweiterungen und der Kopf auf den Belohnungsseiten (derselbe Weg wie beim Adventskalender).
if (typeof UI !== 'undefined') {
    UI.register({
        onClick: (act, btn, e) => (typeof Saison.click === 'function' ? Saison.click(act, btn, e) : false),
        titleLine: () => (typeof Saison.titelZeile === 'function' ? Saison.titelZeile() : ''),
    });
    if (!UI._ssKopf) {
        UI._ssKopf = true;
        const urspruenglichBelohnung = UI.renderStarReward;
        UI.renderStarReward = function () {
            urspruenglichBelohnung.call(this);
            if (Saison._kopf && this.current === 'star' && this._starMode === 'reward') {
                const k = this.screens.star.querySelector('.rarity');
                if (k) k.textContent = Saison._kopf;
            }
        };
    }
}
