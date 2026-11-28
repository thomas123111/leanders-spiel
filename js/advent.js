// ── Advent: Advents-Knopf, Kalender mit 24 Türchen, Advents-Welten, Schnee und Lichterkette ──
// Regeln und Zeiten stehen in ADVENT-SPEZ Abschnitte 1, 2, 3, 4, 6 und 9. Die Bildschirme baut
// UI-advent-artig unten in dieser Datei; die Seiten selbst zeichnen über UI.register.
// Aufrufe zu den parallel gebauten Teilen (js/geschenke.js, js/skins.js, Welten 66-69) laufen immer
// abgesichert über typeof-Prüfungen - fehlt der Baustein noch, passiert nichts und nichts geht kaputt.

// Beginn der Weihnachtszeit: ab 25. November (Monat 1-12 gezählt), Ende ist der 6. Januar.
// Den Beginn hier und sonst nirgends ändern - eine Zeile.
const ADVENT_BEGINN = { monat: 11, tag: 25 };
const ADVENT_ENDE = { monat: 1, tag: 6 };
const ADVENT_KEY = 'mark-advent-v1';

// Inhalt der 24 Türchen (fest, ADVENT-SPEZ Abschnitt 3): n -> Gutschrift.
// box = Start-Seltenheit einer Glücksbox (0 = einfache, wie in der Tagesleiste), gift = ein Geschenk,
// upgrade = ein zufälliges noch fehlendes kaufbares Extra, skins = die vier Advents-Skins.
const ADVENT_TUERCHEN = {
    1: { coins: 500 }, 2: { jewels: 50 }, 3: { box: 0 }, 4: { gift: 1 }, 5: { pp: 60 }, 6: { upgrade: 1 },
    7: { coins: 800 }, 8: { jewels: 100 }, 9: { gift: 1 }, 10: { box: 0 }, 11: { pp: 80 }, 12: { coins: 1000 },
    13: { upgrade: 1 }, 14: { jewels: 150 }, 15: { gift: 1 }, 16: { box: 0 }, 17: { coins: 1500 }, 18: { pp: 100 },
    19: { gift: 1 }, 20: { upgrade: 1 }, 21: { jewels: 200 }, 22: { box: 0 }, 23: { coins: 2000 }, 24: { skins: 1 },
};

// Die vier Advents-Skins aus Türchen 24 (gebaut in js/skins.js, Auftrag K).
const ADVENT_SKINS = [
    { id: 'mark-weihnacht', hero: 'mark', name: 'Weihnachtsmann-Mark', emoji: '🎅' },
    { id: 'juri-rentier', hero: 'juri', name: 'Rentier-Juri', emoji: '🦌' },
    { id: 'croc-keks', hero: 'croc', name: 'Keks-Krokodil', emoji: '🍪' },
    { id: 'panda-weihnacht', hero: 'panda', name: 'Weihnachts-Panda', emoji: '🐼' },
];

// Die vier Advents-Welten (gebaut in eigenen Dateien, Auftrag G; hier nur die Karte dazu).
const ADVENT_WELTEN = [
    { nr: 66, name: 'Lebkuchendorf', emoji: '🍪', boss: 'Krümelkönig', hero: 'mark', reward: 'Weihnachtskugel-Werfer', farbe: '#e0a060' },
    { nr: 67, name: 'Glitzerwald', emoji: '🌲', boss: 'Oberstern-Tanne', hero: 'panda', reward: 'Tannenbaum-Schläger', farbe: '#3ddc97' },
    { nr: 68, name: 'Wichtelwerkstatt', emoji: '🧝', boss: 'Oberwichtel Grummel', hero: 'juri', reward: 'Konfetti-Hammer', farbe: '#ff6b6b' },
    { nr: 69, name: 'Nordpol-Dorf', emoji: '🎅', boss: 'Schlittenkönig Frost', hero: 'croc', reward: 'Lichterketten-Schwanz', farbe: '#4cc9f0' },
];

const Advent = {
    // Testdatum nur für Proben (ADVENT-SPEZ 1): ersetzt das heutige Datum. Nirgends sichtbar, nie gespeichert.
    testDatum: null,
    _st: null,
    seite: 1,

    // ── Zeiten (Abschnitt 1) ──
    heute() {
        const d = this.testDatum instanceof Date ? this.testDatum : null;
        return d ? new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0, 0) : new Date();
    },
    // Weihnachtszeit: 25. November bis einschließlich 6. Januar (die Saison reicht über den Jahreswechsel).
    weihnachtszeit() {
        const d = this.heute();
        const m = d.getMonth() + 1, t = d.getDate();
        const abBeginn = m > ADVENT_BEGINN.monat || (m === ADVENT_BEGINN.monat && t >= ADVENT_BEGINN.tag);
        const bisEnde = m < ADVENT_ENDE.monat || (m === ADVENT_ENDE.monat && t <= ADVENT_ENDE.tag);
        return (m >= ADVENT_BEGINN.monat && abBeginn) || (m <= ADVENT_ENDE.monat && bisEnde);
    },
    // Saison = Jahr des Dezembers, der die Saison eröffnet (Januar gehört zum Dezember davor).
    saison() {
        const d = this.heute();
        return d.getMonth() + 1 === ADVENT_ENDE.monat ? d.getFullYear() - 1 : d.getFullYear();
    },
    // Zahl der Dezembertage, die schon um sind: November -> 0 (alles zu), Januar -> 31 (keins geht mehr).
    _dezTag() {
        const d = this.heute();
        const m = d.getMonth() + 1;
        if (m === 12) return d.getDate();
        if (m === ADVENT_ENDE.monat) return 31;
        return 0;
    },

    // ── Spielstand je Saison (alte Spielstände ohne Advent laden einfach weiter) ──
    _neu() { return { saison: this.saison(), offen: {}, welten: {}, bonus: false }; },
    _laden() {
        const s = this.saison();
        if (this._st && this._st.saison === s) return this._st;
        let st = null;
        try {
            const d = JSON.parse(localStorage.getItem(ADVENT_KEY));
            if (d && typeof d === 'object' && d.saison === s) {
                st = {
                    saison: s,
                    offen: d.offen && typeof d.offen === 'object' ? d.offen : {},
                    welten: d.welten && typeof d.welten === 'object' ? d.welten : {},
                    bonus: !!d.bonus,
                };
            }
        } catch (e) { /* kaputter Stand: die Saison beginnt neu */ }
        this._st = st || this._neu();
        return this._st;
    },
    _sichern() {
        try { localStorage.setItem(ADVENT_KEY, JSON.stringify(this._laden())); } catch (e) { /* privater Modus */ }
    },

    geoeffnet(n) { return !!this._laden().offen[n]; },
    // Bis zu welchem Tag sind Türchen auf: der Dezembertag, höchstens 24; ab 25. Dezember (und im Januar)
    // hebt keins mehr auf - dann 0.
    _grenze() {
        const dez = this._dezTag();
        return dez > 24 ? 0 : dez;
    },
    // Türchen n lässt sich öffnen: ab dem n. Dezember, bis einschließlich 24. Dezember, je Saison einmal.
    oeffenbar(n) {
        return n >= 1 && n <= 24 && this.weihnachtszeit() && n <= this._grenze() && !this.geoeffnet(n);
    },
    // Zahl der heute offenen Türchen (Zahl am Advents-Knopf).
    offenHeute() {
        if (!this.weihnachtszeit()) return 0;
        let c = 0;
        for (let n = 1; n <= this._grenze(); n++) if (!this.geoeffnet(n)) c++;
        return c;
    },

    // ── Schnittstelle für die anderen Teile (Abschnitt 9) ──
    // Öffnet den Advents-Bildschirm auf Seite 1 (Kalender) oder 2 (Advents-Welten).
    zeige(seite) {
        if (!this.weihnachtszeit()) return false;
        this.seite = seite === 2 ? 2 : 1;
        if (typeof this.render === 'function') this.render();
        return true;
    },
    // Sieg in einer Adventswelt (66-69): merkt ihn, gibt je Sieg 1 Geschenk, prüft die große Belohnung
    // und liefert den kurzen Text für die Endseite.
    weltGeschafft(nr) {
        nr |= 0;
        if (!ADVENT_WELTEN.some(w => w.nr === nr) || !this.weihnachtszeit()) return '';
        const st = this._laden();
        st.welten[nr] = true;
        const teks = [];
        if (typeof Geschenke !== 'undefined' && Geschenke && typeof Geschenke.geben === 'function') {
            try { Geschenke.geben(1); teks.push('+1 Geschenk 🎁'); } catch (e) { /* Geschenketeil noch nicht da */ }
        }
        if (!st.bonus && ADVENT_WELTEN.every(w => st.welten[w.nr])) {
            st.bonus = true;
            if (typeof Progress !== 'undefined' && Progress.grant) {
                Progress.grant({ jewels: 1000, stars: 3 });
                for (let i = 0; i < 5; i++) Progress.grant({ box: 0 });
            }
            teks.push('Große Advents-Belohnung: 1.000 💎 · 5 Glücksboxen · 3 Böse Sterne');
        }
        this._sichern();
        return teks.join(' · ');
    },

    // Geschenk-Vorrat für die Zeile unten auf Seite 1 (0 ohne js/geschenke.js).
    geschenke() {
        if (typeof Geschenke === 'undefined' || !Geschenke || typeof Geschenke.anzahl !== 'function') return 0;
        try { return Math.max(0, Geschenke.anzahl() | 0); } catch (e) { return 0; }
    },

    // ── Knopf auf der Startseite (Abschnitt 2) ──
    titleButtons() {
        if (!this.weihnachtszeit()) return '';
        const n = this.offenHeute();
        return `<div class="pg-side"><span class="pg-side-item">
            <button class="pg-round${n ? ' adv-glow' : ''}" data-act="advent" aria-label="Advent">🎄${n ? `<b class="pg-badge">${n > 99 ? '99' : n}</b>` : ''}</button>
            <span class="pg-rlab">Advent</span></span></div>`;
    },

    // ── Antippen (Knöpfe beider Seiten und der Türchen) ──
    click(act, btn) {
        if (act === 'advent') { this.zeige(1); return true; }
        if (act === 'advtab') { this.zeige(+btn.dataset.seite); return true; }
        if (act === 'advdoor') { this._oeffne(btn, +btn.dataset.n); return true; }
        if (act === 'advgift') {
            const back = () => this.zeige(1);
            if (typeof Geschenke !== 'undefined' && Geschenke && typeof Geschenke.oeffnen === 'function') {
                try { if (Geschenke.oeffnen(back)) return true; } catch (e) { /* Baustein noch nicht fertig */ }
            }
            return true;
        }
        if (act === 'advplay') { this._spiele(+btn.dataset.nr); return true; }
        return false;
    },
    _welt(nr) { return ADVENT_WELTEN.find(w => w.nr === nr); },
    // Eine Advents-Welt spielen - aber nur, wenn ihre Weltdaten schon im Spiel stecken
    // (die vier Welten baut ein paralleler Auftrag; ohne sie darf hier nichts kaputtgehen).
    _spiele(nr) {
        const hat = typeof WORLDS !== 'undefined' && typeof LEVELS !== 'undefined'
            && !!WORLDS[nr] && !!LEVELS[nr]
            && typeof Game !== 'undefined' && typeof Game.startWorld === 'function';
        if (!hat) {
            const w = this._welt(nr);
            UI.flashMessage(`${w ? w.emoji + ' ' + w.name : 'Diese Advents-Welt'} kommt bald ins Spiel`);
            return;
        }
        Game.startWorld(nr);
    },

    // ── Bildschirm bauen (Seite 1 Kalender, Seite 2 Advents-Welten) ──
    render() {
        const el = typeof UI !== 'undefined' && UI.screens ? UI.screens.advent : null;
        if (!el) return;
        el.innerHTML = this.seite === 2 ? this._seite2() : this._seite1();
        UI.show('advent');
        if (this.seite === 2) this._weltBilder(el);
        this._wischen(el);
    },
    _head(titel) {
        return `<div class="page-head">
            <button class="btn small gray" data-act="title">◀ Zurück</button>
            <h2>${titel}</h2>${UI._chips()}</div>`;
    },
    _tabs() {
        return `<div class="adv-tabs">
            <button class="${this.seite === 1 ? 'on' : ''}" data-act="advtab" data-seite="1">Kalender</button>
            <button class="${this.seite === 2 ? 'on' : ''}" data-act="advtab" data-seite="2">Advents-Welten</button>
        </div>`;
    },
    // Fallende Flocken als einfache Kreise (Abschnitt 6): höchstens 80, ohne Weichzeichner und ohne Farbfilter.
    _snowHtml(n) {
        let s = '';
        for (let i = 0; i < n; i++) {
            s += `<i style="--s:${2 + (i * 7) % 5}px;left:${(i * 37) % 100}%;--d:${6 + (i * 11) % 9}s;--dl:${-((i * 53) % 140) / 10}s;--w:${((i * 29) % 61) - 30}px;opacity:${0.35 + ((i * 13) % 6) / 10}"></i>`;
        }
        return `<div class="adv-snow" aria-hidden="true">${s}</div>`;
    },
    _lightsHtml() {
        let b = '';
        const cs = ['#ff4d4d', '#ffe14d', '#3ddc97', '#4cc9f0', '#ff8fc0'];
        // eigene Zeichenzahlen von 0..844: ein Pfad in Prozent gibt eine ungültige d-Zeile
        for (let i = 0; i < 26; i++) {
            const x = ((2 + i * 3.8) / 100 * 844).toFixed(1), y = (8 + Math.sin(i * 0.9) * 5 + 6).toFixed(1);
            b += `<circle cx="${x}" cy="${y}" r="4.5" fill="${cs[i % 5]}"/><circle cx="${x}" cy="${y}" r="9" fill="${cs[i % 5]}" opacity="0.25"/>`;
        }
        return `<div class="adv-lights" aria-hidden="true"><svg viewBox="0 0 844 26" preserveAspectRatio="none">
            <path d="M0 8 Q 211 22 422 10 T 844 8" stroke="#2b5a2b" stroke-width="3" fill="none" vector-effect="non-scaling-stroke"/>${b}</svg></div>`;
    },

    // ── Seite 1: Kalender mit 24 Türchen (Entwurf advent-kalender.png) ──
    _seite1() {
        const dez = this._grenze();
        const hinweis = this._dezTag() === 0
            ? '<div class="adv-note">Das erste Türchen geht am 1. Dezember auf!</div>' : '';
        let tuer = '';
        for (let n = 1; n <= 24; n++) tuer += this._tuerchenHtml(n, dez);
        const g = this.geschenke();
        const fuss = g > 0
            ? `<div class="adv-foot"><button class="adv-giftbar" data-act="advgift">🎁 ${g} ${g === 1 ? 'Geschenk' : 'Geschenke'} · Öffnen</button></div>`
            : '';
        return this._head('🎄 Adventskalender') + this._tabs() + hinweis
            + `<div class="adv-grid">${this._snowHtml(60)}${this._lightsHtml()}${tuer}</div>` + fuss;
    },
    _tuerchenHtml(n, dez) {
        const auf = this.geoeffnet(n);
        const kan = this.oeffenbar(n);
        const c = ADVENT_TUER_FARBEN[(n * 7) % ADVENT_TUER_FARBEN.length];
        const klassen = ['adv-door',
            auf ? 'open' : '',
            kan && dez === n ? 'today' : '',
            !auf && dez < n ? 'locked' : '',
            n === 24 ? 'big' : ''].join(' ');
        const innen = this._tuerchenBild(n);
        return `<button class="${klassen}" style="--c1:${c[0]};--c2:${c[1]}" data-n="${n}"${kan ? ' data-act="advdoor"' : ' disabled'}
            aria-label="Türchen ${n}">
            <span class="adv-back">${auf ? `<i>${innen[0]}</i><small>${innen[1]}</small><b class="adv-ok">✓</b>` : ''}</span>
            <span class="adv-rays"></span>
            <span class="adv-front"><b>${n}</b>${n === 24 ? '<span class="adv-gift">🎁</span>' : ''}</span>
        </button>`;
    },
    // Inhaltsbild + Kurztext auf der Rückseite eines geöffneten Türchens.
    _tuerchenBild(n) {
        const r = ADVENT_TUERCHEN[n];
        if (r.coins) return ['🪙', r.coins.toLocaleString('de-DE')];
        if (r.jewels) return ['💎', String(r.jewels)];
        if (r.pp) return ['🟣', r.pp + ' PP'];
        if (r.box !== undefined) return ['🧰', 'Box'];
        if (r.gift) return ['🎁', 'Geschenk'];
        if (r.upgrade) return ['🎖️', 'Extra'];
        return ['🎄', 'Skins'];
    },

    // ── Seite 2: die vier Advents-Welten (Entwurf advent-seite2.png) ──
    _seite2() {
        const st = this._laden();
        let karten = '';
        for (const w of ADVENT_WELTEN) {
            karten += `<div class="adv-card" style="--a:${w.farbe}">
                <span class="adv-kreuz${st.welten[w.nr] ? ' on' : ''}" title="geschafft">✓</span>
                <canvas class="adv-card-cv" data-welt="${w.nr}" width="336" height="180"></canvas>
                <span class="adv-card-txt"><b>${w.emoji} ${w.name}</b>
                    <small>Boss: ${w.boss} · Belohnung: ${w.reward}</small></span>
                <button class="btn small green adv-play" data-act="advplay" data-nr="${w.nr}">▶ Spielen</button>
            </div>`;
        }
        const fuss = `<div class="adv-bonus">Alle vier geschafft: 1.000 Juwelen · 5 Glücksboxen · 3 Böse Sterne${st.bonus ? ' <b class="got">✓ bekommen</b>' : ''}</div>`;
        return this._head('🎄 Advent') + this._tabs() + this._snowHtml(50)
            + `<div class="adv-cards">${karten}</div>` + fuss;
    },

    // Wischen zwischen den beiden Seiten (Knöpfe oben tun dasselbe).
    _wischen(el) {
        if (el._advWisch) return;
        el._advWisch = true;
        let sx = null;
        el.addEventListener('pointerdown', e => { sx = e.clientX; });
        el.addEventListener('pointercancel', () => { sx = null; });
        el.addEventListener('pointerup', e => {
            if (sx === null) return;
            const dx = e.clientX - sx;
            sx = null;
            if (Math.abs(dx) < 60) return;
            this.zeige(this.seite === 1 ? 2 : 1);
        });
    },

    // ── Türchen öffnen: die Tür klappt mit Lichtstrahlen auf, dann die Belohnungsseite ──
    _oeffne(btn, n) {
        if (!this.oeffenbar(n)) return;
        const st = this._laden();
        st.offen[n] = true;                 // schon vor der Belohnung gemerkt: Neuladen behält das Türchen
        this._sichern();
        btn.classList.remove('today');
        btn.classList.add('open');
        btn.disabled = true;
        setTimeout(() => this._belohnung(n), 750);
    },
    _belohnung(n) {
        const r = ADVENT_TUERCHEN[n];
        const back = () => this.zeige(1);
        const kopf = '🎄 Türchen ' + n;
        if (r.box !== undefined) {
            if (typeof Progress !== 'undefined' && Progress.grant) Progress.grant({ box: r.box });
            if (typeof BoxUI !== 'undefined' && BoxUI.openNow(r.box, back)) return;
            UI.flashMessage('Glücksbox im Vorrat 🧰');
            this.zeige(1);
            return;
        }
        if (r.gift) {
            let offen = false;
            if (typeof Geschenke !== 'undefined' && Geschenke) {
                if (typeof Geschenke.geben === 'function') { try { Geschenke.geben(r.gift); } catch (e) { /* noch nicht da */ } }
                if (typeof Geschenke.oeffnen === 'function') { try { offen = !!Geschenke.oeffnen(back); } catch (e) { offen = false; } }
            }
            if (offen) return;
            UI.flashMessage('🎁 ' + r.gift + ' Geschenk im Vorrat');
            this.zeige(1);
            return;
        }
        if (r.upgrade) { this._tuerchenUpgrade(back, kopf); return; }
        if (r.skins) { this._tuerchenSkins(back, kopf); return; }
        if (typeof Progress !== 'undefined' && Progress.grant) Progress.grant(r);
        if (typeof BoxUI !== 'undefined' && BoxUI.showRewards([r], back, { head: kopf })) return;
        UI.flashMessage('Belohnung: ' + (typeof Progress !== 'undefined' ? Progress.rewardText(r) : ''));
        this.zeige(1);
    },
    // Türchen 6, 13, 20: ein zufälliges noch fehlendes kaufbares Extra (keine Weltbelohnung) einer
    // freigeschalteten Figur. Hat keine mehr offen: Juwelen in Höhe des Extra-Preises - derselbe
    // Juwelen-Ersatz wie beim Mega-Quest (js/progress.js, upgradePrice()).
    _tuerchenUpgrade(back, kopf) {
        const pool = (typeof upgradesToBuy === 'function' ? upgradesToBuy(typeof Game !== 'undefined' ? Game : null) : [])
            .filter(u => typeof Progress !== 'undefined' && Progress.heroUnlocked(u.figur));
        if (pool.length) {
            const u = pool[Math.floor(Math.random() * pool.length)];
            if (typeof Progress !== 'undefined' && Progress.grant) Progress.grant({ upgrade: u.id });
            this._sternSeiten([{ kind: 'upgrade', ids: [u.id], label: u.name }], back, kopf);
            return;
        }
        const jue = typeof upgradePrice === 'function' ? upgradePrice({ figur: 'mark' }) : 0;
        if (typeof Progress !== 'undefined' && Progress.grant) Progress.grant({ jewels: jue });
        if (typeof BoxUI !== 'undefined' && BoxUI.showRewards([{ jewels: jue }], back, { head: kopf })) return;
        UI.flashMessage('+' + jue + ' 💎');
        this.zeige(1);
    },
    // Türchen 24: die vier Advents-Skins, dann vier Seiten - je Skin die Figur im Skin mit Namen.
    _tuerchenSkins(back, kopf) {
        if (typeof Skins !== 'undefined' && Skins && typeof Skins.geben === 'function') {
            for (const s of ADVENT_SKINS) { try { Skins.geben(s.id); } catch (e) { /* Skin-Katalog noch ohne diesen */ } }
        }
        this._sternSeiten(ADVENT_SKINS.map(s => ({
            kind: 'skin', hero: s.hero, skin: s.id, label: s.name + ' ' + s.emoji,
        })), back, kopf);
    },
    // Belohnungsseiten auf dem gewohnten Belohnungsschirm (js/ui.js): Kopf zeigt „Türchen N".
    _sternSeiten(seiten, back, kopf) {
        this._sternKopf = kopf;
        UI._starSparks = [];
        UI._starBoom = null;
        UI._starBusy = false;
        UI._starTier = 3;
        UI._starPages = seiten;
        UI._starPage = 0;
        UI._starReturn = () => { this._sternKopf = null; back(); };
        UI.renderStarReward();
    },
    // Skin-Seite: die Figur in ihrer Haut, einmal in eine eigene Leinwand gemalt (das Umfärben der
    // Haut ist zu teuer für jeden Frame), dann weich hereinwachsend. Ohne js/skins.js die blanke Figur.
    drawSkin(ctx, p, age) {
        if (p._bild === undefined) p._bild = this._skinBild(p);
        const cv = p._bild;
        if (!cv) return;
        const k = Math.min(1, age / 0.45);
        const pop = Math.max(0.05, 1 + Math.sin(k * Math.PI) * 0.25 - (1 - k) * 0.6);
        const s = 150 * pop;
        ctx.drawImage(cv, 100 - s / 2, 100 - s / 2 + Math.sin(age * 2.4) * 3, s, s);
    },
    _skinBild(p) {
        if (typeof document === 'undefined' || typeof Player === 'undefined') return null;
        const cv = document.createElement('canvas');
        cv.width = 300; cv.height = 300;
        const c = cv.getContext('2d');
        if (!c) return null;
        let o = null;
        try {
            if (p.hero === 'mark') o = new Player(0, 0);
            else if (p.hero === 'juri') o = new Juri(0, 0);
            else if (p.hero === 'croc' && typeof ShadowCrocodile !== 'undefined') o = new ShadowCrocodile(0, 0);
            else if (p.hero === 'panda' && typeof PandaBuddy !== 'undefined') o = new PandaBuddy(0, 0);
        } catch (e) { return null; }
        if (!o || !o.w || !o.h) return null;
        const cam = { x: 0, y: 0, width: 100, height: 100, shakeX: 0, shakeY: 0, worldToScreen(x, y) { return { x, y }; } };
        const SK = typeof Skins !== 'undefined' && Skins;
        let zeigen = false;
        if (SK && p.skin && typeof SK.hat === 'function' && typeof SK.vorschauAn === 'function' && SK.hat(p.skin)) {
            try { SK.vorschauAn(p.hero, p.skin); zeigen = true; } catch (e) { zeigen = false; }
        }
        const k = Math.min(280 / (o.w + 16), 280 / (o.h + 16));
        c.translate(150, 150);
        c.scale(k, k);
        o.x = -o.w / 2;
        o.y = -o.h / 2;
        if (p.hero === 'mark') { o.facingAngle = Math.PI * 0.12; o.aimAngle = o.facingAngle; }
        else { o.faceX = 1; o.moving = false; o.target = null; }
        try { o.draw(c, cam); } catch (e) { /* die Figur bleibt halbfertig */ }
        if (zeigen) { try { Skins.vorschauZurueck(); } catch (e) { /* egal */ } }
        return cv;
    },

    // ── Die vier Weltbilder der Karten (Entwurf advent-seite2.js: Dorf und Wald, dazu Werkstatt und
    //    Nordpol im selben Stil) - flach, mit dickem Umriss, ohne Weichzeichner und Farbfilter ──
    _weltBilder(el) {
        el.querySelectorAll('.adv-card-cv').forEach(cv => {
            const c = cv.getContext('2d');
            if (!c) return;
            c.save();
            c.scale(cv.width / 340, cv.height / 150);
            try {
                const nr = +cv.dataset.welt;
                if (nr === 67) this._bildWald(c);
                else if (nr === 68) this._bildWerkstatt(c);
                else if (nr === 69) this._bildNordpol(c);
                else this._bildDorf(c);
            } catch (e) { /* das Kartenbild bleibt leer */ }
            c.restore();
        });
    },
    _ln(c, w, col) { c.lineWidth = w; c.strokeStyle = col; c.lineJoin = 'round'; c.lineCap = 'round'; },
    _haus(c, x, y, w, h, dach) {
        c.fillStyle = '#a65a24';
        this._ln(c, 2, '#4a2208');
        c.fillRect(x, y, w, h);
        c.strokeRect(x, y, w, h);
        c.fillStyle = dach || '#8a4418';
        c.beginPath(); c.moveTo(x - 8, y + 2); c.lineTo(x + w / 2, y - h * 0.62); c.lineTo(x + w + 8, y + 2); c.closePath(); c.fill(); c.stroke();
        this._ln(c, 5, '#ffffff');
        c.beginPath(); c.moveTo(x - 8, y + 2); c.lineTo(x + w / 2, y - h * 0.62); c.lineTo(x + w + 8, y + 2); c.stroke();
        c.fillStyle = '#fff';
        for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(x - 4 + i * (w + 8) / 5, y + 4, 3, 0, Math.PI); c.fill(); }
        c.fillStyle = '#ffe14d';
        c.fillRect(x + w * 0.38, y + h * 0.45, w * 0.24, h * 0.55);
        this._ln(c, 2, '#fff');
        c.strokeRect(x + w * 0.38, y + h * 0.45, w * 0.24, h * 0.55);
    },
    _zuckerstange(c, x, y, h) {
        this._ln(c, 7, '#ffffff');
        c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h); c.arc(x + 8, y - h, 8, Math.PI, 0); c.stroke();
        this._ln(c, 3, '#e0262f');
        c.setLineDash([5, 6]);
        c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h); c.arc(x + 8, y - h, 8, Math.PI, 0); c.stroke();
        c.setLineDash([]);
    },
    _keksmann(c, x, y, s) {
        const TAU = Math.PI * 2;
        c.save(); c.translate(x, y); c.scale(s, s);
        c.fillStyle = '#b8682e';
        this._ln(c, 2.5, '#5a2c0e');
        c.beginPath(); c.arc(0, -22, 12, 0, TAU); c.fill(); c.stroke();
        c.beginPath(); c.moveTo(-10, -12); c.quadraticCurveTo(-28, -10, -24, -2); c.lineTo(-10, -2); c.lineTo(-14, 22);
        c.quadraticCurveTo(-8, 28, -2, 22); c.lineTo(0, 10); c.lineTo(2, 22); c.quadraticCurveTo(8, 28, 14, 22);
        c.lineTo(10, -2); c.lineTo(24, -2); c.quadraticCurveTo(28, -10, 10, -12); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(-4, -24, 2.2, 0, TAU); c.arc(4, -24, 2.2, 0, TAU); c.fill();
        c.fillStyle = '#2a1206'; c.beginPath(); c.arc(-4, -24, 1, 0, TAU); c.arc(4, -24, 1, 0, TAU); c.fill();
        this._ln(c, 1.8, '#fff'); c.beginPath(); c.arc(0, -19, 5, 0.3, Math.PI - 0.3); c.stroke();
        ['#e0262f', '#22c476', '#2f86ff'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(0, -4 + i * 7, 2.6, 0, TAU); c.fill(); });
        const cs = ['#ff4d8d', '#ffe14d', '#3ddc97', '#4cc9f0', '#b58cff', '#ff9f1c'];
        for (let i = 0; i < 26; i++) {
            const a = i * 2.4, r = 6 + (i * 5) % 16;
            c.save(); c.translate(Math.cos(a) * r * 0.8, -6 + Math.sin(a) * r); c.rotate(a);
            c.fillStyle = cs[i % 6]; c.fillRect(-2.5, -1, 5, 2); c.restore();
        }
        c.restore();
    },
    _tanne(c, x, y, s, opt) {
        const TAU = Math.PI * 2;
        c.save(); c.translate(x, y); c.scale(s, s);
        c.fillStyle = '#6b3d1e'; c.fillRect(-5, 0, 10, 12);
        for (let i = 0; i < 3; i++) {
            const w = 34 - i * 8, ty = -i * 18;
            c.fillStyle = i % 2 ? '#1f8a4c' : '#17733f';
            this._ln(c, 2, '#0b3d22');
            c.beginPath(); c.moveTo(-w, ty + 4); c.lineTo(0, ty - 26); c.lineTo(w, ty + 4); c.closePath(); c.fill(); c.stroke();
            c.fillStyle = '#ffffff'; c.globalAlpha = 0.85;
            c.beginPath(); c.moveTo(-w * 0.55, ty - 8); c.lineTo(0, ty - 26); c.lineTo(w * 0.55, ty - 8);
            c.quadraticCurveTo(0, ty - 14, -w * 0.55, ty - 8); c.fill();
            c.globalAlpha = 1;
        }
        if (opt && opt.balls) {
            const cs = ['#e0262f', '#ffd23f', '#2f86ff', '#b58cff', '#ff8fc0'];
            [[-18, -2], [14, -4], [-6, -18], [10, -24], [-10, -36], [4, -44], [22, 0]].forEach(([bx, by], i) => {
                c.fillStyle = cs[i % 5]; c.beginPath(); c.arc(bx, by, 4, 0, TAU); c.fill();
                c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.arc(bx - 1.3, by - 1.3, 1.3, 0, TAU); c.fill();
            });
        }
        if (opt && opt.star) {
            c.fillStyle = '#ffe14d';
            c.beginPath();
            for (let i = 0; i < 10; i++) {
                const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 4.5 : 10;
                c.lineTo(Math.cos(a) * r, -64 + Math.sin(a) * r);
            }
            c.closePath(); c.fill();
            c.globalAlpha = 0.3; c.beginPath(); c.arc(0, -64, 16, 0, TAU); c.fill(); c.globalAlpha = 1;
        }
        c.restore();
    },
    _geschenk(c, x, y, w, h, a, b) {
        c.fillStyle = a; c.fillRect(x, y, w, h);
        c.fillStyle = b; c.fillRect(x + w * 0.4, y, w * 0.2, h); c.fillRect(x, y + h * 0.35, w, h * 0.22);
        this._ln(c, 1.5, 'rgba(0,0,0,0.35)'); c.strokeRect(x, y, w, h);
    },
    _himmel(c, oben, unten) {
        const g = c.createLinearGradient(0, 0, 0, 150);
        g.addColorStop(0, oben); g.addColorStop(1, unten);
        c.fillStyle = g; c.fillRect(0, 0, 340, 150);
    },
    _schneeboden(c, y, col) {
        c.fillStyle = col;
        c.beginPath(); c.moveTo(0, y);
        for (let x = 0; x <= 340; x += 22) c.quadraticCurveTo(x + 11, y - 6 + (x % 44 ? 4 : -2), x + 22, y);
        c.lineTo(340, 150); c.lineTo(0, 150); c.fill();
    },
    _lichterkette(c, x0, y0, x1, y1, n) {
        const cs = ['#ff4d4d', '#ffe14d', '#3ddc97', '#4cc9f0', '#ff8fc0'];
        this._ln(c, 1.2, '#0b3d22');
        c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, y0 + 16, x1, y1); c.stroke();
        for (let i = 0; i < n; i++) {
            const t = i / (n - 1);
            const bx = x0 + (x1 - x0) * t;
            const by = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 12;
            c.fillStyle = cs[i % 5]; c.beginPath(); c.arc(bx, by, 3, 0, Math.PI * 2); c.fill();
            c.globalAlpha = 0.3; c.beginPath(); c.arc(bx, by, 6, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
        }
    },
    _bildDorf(c) {
        this._himmel(c, '#ffd9a8', '#f2b874');
        this._schneeboden(c, 112, '#fff6ea');
        this._haus(c, 18, 52, 64, 52);
        this._haus(c, 250, 44, 72, 60);
        this._zuckerstange(c, 104, 108, 40);
        this._zuckerstange(c, 228, 112, 34);
        ['#ff4d8d', '#3ddc97', '#ffe14d', '#4cc9f0'].forEach((col, i) => {
            c.fillStyle = col; c.beginPath(); c.arc(120 + i * 30, 132 - (i % 2) * 6, 7, Math.PI, 0); c.fill();
        });
        this._keksmann(c, 150, 92, 1.15);
        this._keksmann(c, 205, 96, 1.0);
        this._lichterkette(c, 160, 64, 40, 52, 20);
    },
    _bildWald(c) {
        this._himmel(c, '#16305e', '#2a4f8a');
        c.fillStyle = '#ffffff';
        for (let i = 0; i < 40; i++) {
            c.globalAlpha = 0.5 + (i % 4) / 8;
            c.beginPath(); c.arc((i * 47) % 340, (i * 29) % 110, 1 + (i % 3) * 0.6, 0, Math.PI * 2); c.fill();
        }
        c.globalAlpha = 1;
        this._schneeboden(c, 116, '#e8f2ff');
        this._lichterkette(c, 30, 60, 190, 56, 12);
        this._tanne(c, 34, 110, 1.15, { balls: true });
        this._tanne(c, 300, 112, 1.25, { balls: true, star: true });
        this._tanne(c, 196, 108, 1.0, { star: false });
        this._tanne(c, 128, 114, 0.9, { balls: true });
        this._geschenk(c, 250, 120, 18, 14, '#e0262f', '#ffe14d');
        this._geschenk(c, 84, 124, 18, 14, '#2f86ff', '#ffffff');
    },
    _bildWerkstatt(c) {
        this._himmel(c, '#7a4a1e', '#4a2a10');
        // Holzboden aus Brettern
        c.fillStyle = '#8a5a28'; c.fillRect(0, 96, 340, 54);
        this._ln(c, 1.5, '#5f3a14');
        for (let y = 106; y < 150; y += 12) { c.beginPath(); c.moveTo(0, y); c.lineTo(340, y); c.stroke(); }
        for (let x = 20; x < 340; x += 60) { c.beginPath(); c.moveTo(x, 96); c.lineTo(x + 14, 150); c.stroke(); }
        // warmes Licht von oben
        const g = c.createLinearGradient(0, 0, 0, 90);
        g.addColorStop(0, 'rgba(255,214,120,0.4)'); g.addColorStop(1, 'rgba(255,214,120,0)');
        c.fillStyle = g; c.fillRect(0, 0, 340, 90);
        // Werkbank
        c.fillStyle = '#6b3d1e'; c.fillRect(196, 76, 118, 12); c.strokeRect(196, 76, 118, 12);
        c.fillRect(202, 88, 10, 34); c.fillRect(300, 88, 10, 34);
        // Werkzeug an der Wand
        this._ln(c, 4, '#c9c9d6');
        c.beginPath(); c.moveTo(220, 40); c.lineTo(220, 66); c.stroke();
        c.beginPath(); c.moveTo(212, 46); c.lineTo(228, 46); c.stroke();
        this._ln(c, 4, '#b8682e');
        c.beginPath(); c.moveTo(252, 66); c.lineTo(252, 44); c.stroke();
        c.fillStyle = '#8d8d9c'; c.fillRect(244, 34, 16, 12);
        // Förderband mit Geschenken
        c.fillStyle = '#3a3a4a'; c.fillRect(0, 118, 190, 14);
        c.fillStyle = '#55556a';
        for (let x = 6; x < 190; x += 26) c.fillRect(x, 121, 12, 8);
        this._geschenk(c, 24, 96, 22, 20, '#e0262f', '#ffe14d');
        this._geschenk(c, 92, 100, 18, 16, '#2f86ff', '#ffffff');
        this._geschenk(c, 140, 98, 20, 18, '#22c476', '#ff8fc0');
        // Wichtel: grüner Kittel, rote Zipfelmütze
        for (const [x, s] of [[58, 1], [300, 0.85]]) {
            c.save(); c.translate(x, 84); c.scale(s, s);
            c.fillStyle = '#22c476';
            this._ln(c, 2, '#0b5b34');
            c.beginPath(); c.moveTo(-11, 0); c.quadraticCurveTo(-13, -24, 0, -24); c.quadraticCurveTo(13, -24, 11, 0); c.closePath(); c.fill(); c.stroke();
            c.fillStyle = '#ffcfa0'; c.beginPath(); c.arc(0, -28, 8, 0, Math.PI * 2); c.fill(); c.stroke();
            c.fillStyle = '#e0262f';
            c.beginPath(); c.moveTo(-9, -32); c.quadraticCurveTo(0, -50, 12, -40); c.quadraticCurveTo(6, -32, 9, -31); c.closePath(); c.fill(); c.stroke();
            c.fillStyle = '#ffe14d'; c.beginPath(); c.arc(12, -40, 3.4, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#2a1206'; c.beginPath(); c.arc(-3, -28, 1.4, 0, Math.PI * 2); c.arc(3, -28, 1.4, 0, Math.PI * 2); c.fill();
            c.restore();
        }
        this._lichterkette(c, 10, 18, 330, 20, 18);
    },
    _bildNordpol(c) {
        this._himmel(c, '#0a1a3f', '#1d3a6e');
        // Polarlicht: zwei leuchtende Bänder
        for (const [col, y, a] of [['#3ddc97', 30, 0.28], ['#4cc9f0', 46, 0.2]]) {
            c.globalAlpha = a; c.fillStyle = col;
            c.beginPath(); c.moveTo(0, y);
            for (let x = 0; x <= 340; x += 20) c.quadraticCurveTo(x + 10, y - 10 + (x / 20 % 2 ? 8 : -6), x + 20, y);
            c.lineTo(340, y + 22);
            for (let x = 340; x >= 0; x -= 20) c.quadraticCurveTo(x - 10, y + 30 - (x / 20 % 2 ? 6 : -8), x - 20, y + 24);
            c.closePath(); c.fill();
        }
        c.globalAlpha = 1;
        c.fillStyle = '#ffffff';
        for (let i = 0; i < 26; i++) {
            c.beginPath(); c.arc((i * 71 + 30) % 340, (i * 23) % 60, 1.1, 0, Math.PI * 2); c.fill();
        }
        this._schneeboden(c, 110, '#eef6ff');
        this._haus(c, 26, 56, 58, 50);
        this._haus(c, 246, 50, 66, 56);
        // Tannen und Geschenkberg
        this._tanne(c, 122, 104, 0.75, { balls: true });
        this._tanne(c, 224, 106, 0.8, { star: true });
        this._geschenk(c, 146, 116, 20, 16, '#e0262f', '#ffe14d');
        this._geschenk(c, 168, 120, 16, 12, '#2f86ff', '#ffffff');
        this._geschenk(c, 154, 102, 16, 14, '#22c476', '#ff8fc0');
        // Schlittenspuren im Schnee
        this._ln(c, 2, 'rgba(70,110,160,0.5)');
        c.beginPath(); c.moveTo(120, 148); c.quadraticCurveTo(190, 134, 260, 146); c.stroke();
        c.beginPath(); c.moveTo(126, 150); c.quadraticCurveTo(194, 138, 262, 149); c.stroke();
        // kleiner fliegender Schlitten oben rechts
        c.save(); c.translate(300, 30); c.rotate(-0.15);
        c.fillStyle = '#e0262f';
        this._ln(c, 2, '#7a0f16');
        c.beginPath(); c.moveTo(-14, 0); c.quadraticCurveTo(-16, -10, -6, -10); c.lineTo(10, -10); c.quadraticCurveTo(16, -10, 14, 0); c.closePath(); c.fill(); c.stroke();
        this._ln(c, 3, '#ffe14d');
        c.beginPath(); c.moveTo(-18, 4); c.quadraticCurveTo(0, 8, 16, 3); c.stroke();
        c.restore();
    },

    // ── Schnee, Lichterkette und weißer Schimmer über Startseite und allen Welten (Abschnitt 6) ──
    // Eine festliegende Ebene über dem Canvas; sichtbar nur in der Weihnachtszeit und nur, wenn
    // Startseite, Pause oder gar kein Bildschirm zeigt (in den Menüs und auf den Adventsseiten
    // ist kein Schnee). Flocken sind einfache Kreise, höchstens 80.
    _decoBauen() {
        if (typeof document === 'undefined') return null;
        let el = document.getElementById('adv-deco');
        if (!el) {
            el = document.createElement('div');
            el.id = 'adv-deco';
            el.setAttribute('aria-hidden', 'true');
            el.innerHTML = '<div class="adv-ground"></div>' + this._snowHtml(80) + this._lightsHtml();
            document.body.appendChild(el);
        }
        return el;
    },
    _decoZeigen(id) {
        const el = document.getElementById('adv-deco');
        if (!el) return;
        const frei = id === null || id === undefined || id === 'title' || id === 'pause';
        el.style.display = this.weihnachtszeit() && frei ? 'block' : 'none';
    },
};

// Farbpaare der Türchen (Entwurf advent-kalender.png)
const ADVENT_TUER_FARBEN = [
    ['#ff6b6b', '#c81e3a'], ['#3ddc97', '#128a55'], ['#4cc9f0', '#1f6fd0'],
    ['#b58cff', '#6a3df0'], ['#ffb347', '#e0700a'],
];

// Bildschirm und Knopf meldet das Modul dem UI an, sobald js/ui.js durch ist (aufrufe gehen
// erst raus, wenn das Spiel längst läuft - dann stehen alle Teile dieser Datei).
if (typeof UI !== 'undefined') {
    UI.register({
        screens: { advent: 'page' },
        onClick: (act, btn, e) => (typeof Advent.click === 'function' ? Advent.click(act, btn, e) : false),
        titleButtons: () => (typeof Advent.titleButtons === 'function' ? Advent.titleButtons() : ''),
    });

    // Schnee und Lichterkette hängen an jedem Bildschirmwechsel mit (UI.show ist die einzige Stelle,
    // durch die jeder Bildschirm läuft).
    if (!UI._advDeco) {
        UI._advDeco = true;
        const ursprunglichZeigen = UI.show;
        UI.show = function (id) {
            ursprunglichZeigen.call(this, id);
            Advent._decoBauen();
            Advent._decoZeigen(id);
        };
    }

    // Auf den Belohnungsseiten der Türchen steht statt der Seltenheit „Türchen N" oben.
    if (!UI._advSternKopf) {
        UI._advSternKopf = true;
        const urspruenglichBelohnung = UI.renderStarReward;
        UI.renderStarReward = function () {
            urspruenglichBelohnung.call(this);
            if (Advent._sternKopf && this.current === 'star' && this._starMode === 'reward') {
                const k = this.screens.star.querySelector('.rarity');
                if (k) k.textContent = Advent._sternKopf;
            }
        };
    }
}
