// ── Geschenke: die lieben Geschwister der Bösen Sterne (Adventsupdate 9.12.0) ──
// Ein Geschenk funktioniert wie ein Böser Stern: ganzer Bildschirm, oben die Seltenheit, je Versuch ein
// Kreis mit „?", Antippen lässt mit etwas Glück eine Stufe aufsteigen. Seltenheiten, Versuche und
// Aufstiegs-Chancen sind dieselben Werte wie beim Stern (STAR_RARITIES, STAR_TRIES, STAR_UPGRADE_CHANCES
// aus js/ui.js – nichts kopiert) und die Belohnung ist die eines VERDIENTEN Sterns (Game._starReward),
// auch bei einem im Shop gekauften Geschenk (ADVENT-SPEZ Abschnitt 7). Der Böse Stern bleibt unverändert.
// Aussehen nach dem Entwurf geschenke.js: Paket in der Farbe der Seltenheit (Ultralegendär mit
// Regenbogenstreifen), goldenes Band (bei Legendär rotes), große Schleife, große Augen, rosa Bäckchen,
// Liebeslächeln mit Zunge; ab Mythisch Strahlen und aufsteigende Herzen. Nach dem letzten Versuch springt
// der Deckel mit der Schleife hoch und Herzen und Sternchen fliegen – statt der blauen Explosion des Sterns.
// Schnittstelle für die anderen Advents-Teile (ADVENT-SPEZ Abschnitt 9):
// Geschenke.anzahl(), Geschenke.geben(n), Geschenke.oeffnen(zurueck), Geschenke.kaufen().

const GESCHENK_PREIS = 350;    // Münzen je Geschenk – zu kaufen nur in der Weihnachtszeit

const Geschenke = {
    // Zeichenwerte des Bildschirms (leben nur während ein Bildschirm offen ist, nie im Spielstand)
    _raf: 0,
    _funken: [],
    _tier: 0,
    _mode: 'gift',             // 'gift' = Geschenk zeigen, 'reward' = Belohnungsbild
    _shake: 0,                 // 1 → 0: Wackeln nach dem Antippen
    _hop: 0,                   // 1 → 0: Hüpfen nach dem Aufstieg
    _lid: 0,                   // 0 = Deckel zu, 1 = Deckel ist hochgesprungen
    _deckel: 0,                // Zielwert von _lid (wird beim Aufspringen auf 1 gesetzt)
    _busy: false,
    _t1: 0,                    // die beiden offenen Timer von _finish (werden beim Neuanfang abgebrochen)
    _t2: 0,
    _lauf: 0,                  // Zahl des laufenden Ablaufs: ein abgebrochener Timer zahlt nicht mehr
    _up: false,
    _justUsed: -1,
    _pages: null,
    _page: 0,
    _pageT: 0,
    _lockUntil: 0,
    _return: null,             // wohin nach der letzten Belohnungsseite (leer = Shop)

    // ── Vorrat im Spielstand (Game.geschenke) ──
    // Prüft jeden Wert aus dem Spielstand und setzt fehlende ein: alte Spielstände laden einfach weiter,
    // einer ohne Geschenkseite hat dann einen leeren Vorrat.
    _zustand() {
        const s = (Game.geschenke && typeof Game.geschenke === 'object') ? Game.geschenke : (Game.geschenke = {});
        const zahl = v => (Number.isFinite(+v) ? Math.max(0, Math.floor(+v)) : 0);
        s.vorrat = zahl(s.vorrat);
        s.aktiv = !!s.aktiv;
        s.tier = clamp(zahl(s.tier), 0, STAR_RARITIES.length - 1);
        s.versuche = s.aktiv ? clamp(zahl(s.versuche), 0, STAR_TRIES) : STAR_TRIES;
        // Ein angefangenes Geschenk ist fertig, wenn kein Versuch mehr übrig ist (oder der Stand es sagt)
        s.fertig = !!(s.aktiv && (s.fertig || s.versuche <= 0));
        return s;
    },

    // Weihnachtszeit (25. November bis 6. Januar) liefert js/advent.js – ein anderer Auftrag.
    // Fehlt die Datei, gilt: keine Weihnachtszeit.
    weihnachtszeit() {
        return typeof Advent !== 'undefined'
            && typeof Advent.weihnachtszeit === 'function' && !!Advent.weihnachtszeit();
    },

    // ── Von außen (ADVENT-SPEZ Abschnitt 9) ──
    anzahl() { return this._zustand().vorrat; },

    // n Geschenke in den Vorrat (Türchen 4/9/15/19, jeder Sieg in einer Advents-Welt, der Shop).
    // Liefert, wie viele wirklich dazukamen.
    geben(n) {
        const s = this._zustand();
        const k = Math.max(0, Math.floor(+n || 0));
        if (!k) return 0;
        s.vorrat += k;
        Game.save();
        return k;
    },

    // Ein Geschenk für GESCHENK_PREIS Münzen – nur in der Weihnachtszeit, bezahlt in MÜNZEN.
    kaufen() {
        if (!this.weihnachtszeit()) return false;
        if (!Game._spendCoins(GESCHENK_PREIS)) return false;
        this.geben(1);
        return true;
    },

    // Geschenk-Bildschirm starten; zurueck = Funktion, die nach den Belohnungen läuft (Vorgabe: Shop).
    // Liefert false, wenn kein Geschenk da ist. Ein angefangenes Geschenk wird fortgesetzt.
    oeffnen(zurueck) {
        const s = this._zustand();
        if (!s.aktiv && s.vorrat <= 0) return false;
        if (!s.aktiv) { s.vorrat--; this._starten(); }
        this._resetRun();
        this._return = zurueck || null;
        this.render();
        return true;
    },

    // ── Ablauf (derselbe Weg wie beim Bösen Stern, nur mit eigenem Zustand) ──
    _starten() {
        const s = this._zustand();
        s.aktiv = true;
        s.tier = 0;
        s.versuche = STAR_TRIES;
        s.fertig = false;
        Game.save();
        return s;
    },

    // Ein Versuch: mit etwas Glück steigt das Geschenk eine Seltenheit auf. Liefert true bei Aufstieg.
    _schritt() {
        const s = this._zustand();
        if (!s.aktiv || s.fertig) return false;
        const max = STAR_RARITIES.length - 1;
        s.versuche--;
        const chance = STAR_UPGRADE_CHANCES[Math.min(s.tier, STAR_UPGRADE_CHANCES.length - 1)];
        const up = s.tier < max && Math.random() < chance;
        if (up) s.tier++;
        if (s.tier >= max || s.versuche <= 0) s.fertig = true;
        Game.save();
        return up;
    },

    // Aufgemacht: genau die Belohnung eines verdienten Sterns (Gekaufte zählen mit). Der Aufrufer
    // zeigt die Belohnungsseiten, das Geschenk selbst ist hier verbraucht. Liefert null, wenn gar kein
    // Geschenk offen ist - ein zweiter (alte Timer!) oder dritter Aufruf zahlt deshalb nie noch einmal.
    _eroeffnen() {
        const s = this._zustand();
        if (!s.aktiv) return null;
        const res = Game._starReward(s.tier, true);
        s.aktiv = false;
        s.fertig = false;
        s.tier = 0;
        s.versuche = STAR_TRIES;
        Game.save();
        return res;
    },

    _resetRun() {
        this._lauf++;             // ein alter _finish-Timer gehört zu einem früheren Ablauf und tut nichts mehr
        clearTimeout(this._t1);
        clearTimeout(this._t2);
        this._t1 = this._t2 = 0;
        this._funken = [];
        this._busy = false;
        this._lid = 0;
        this._deckel = 0;
        this._shake = 0;
        this._hop = 0;
        this._up = false;
        this._justUsed = -1;
        this._pages = null;
        this._page = 0;
    },

    // ── Shop-Karte direkt bei den Bösen Sternen (Abteilung Coinshop) ──
    shopCards() {
        const s = this._zustand();
        const n = s.vorrat;
        const weihnacht = this.weihnachtszeit();
        if (!weihnacht && !n && !s.aktiv) return '';
        const offnen = s.aktiv
            ? '<button class="btn small pink pulse" data-act="giftopen">Weitermachen!</button>'
            : (n ? `<button class="btn small pink" data-act="giftopen">Öffnen (${n} 🎁)</button>` : '');
        const kauf = weihnacht
            ? `<button class="btn small" data-act="giftbuy" ${(Game.coins | 0) >= GESCHENK_PREIS ? '' : 'disabled'}>1 kaufen · 🪙 ${GESCHENK_PREIS}</button>`
            : '';
        return `<div class="card" style="--a:#ff8ac0">
            <div class="head"><span class="ico">🎁</span><div><h3>🎁 Geschenk</h3>
            <p>Genau wie ein Böser Stern, nur lieb: Tippe das Geschenk ${STAR_TRIES}-mal an und es wird mit
            Glück seltener. Drin steckt dieselbe Belohnung wie in einem verdienten Stern –
            ${STAR_RARITIES.map(r => r.name).join(', ')}.</p>
            <p>${weihnacht ? `In der Weihnachtszeit kostet eins 🪙 ${GESCHENK_PREIS}.`
                : 'Zu kaufen gibt es Geschenke nur in der Weihnachtszeit.'}
            Du hast ${n} ${n === 1 ? 'Geschenk' : 'Geschenke'}.${s.aktiv ? ' · eins ist schon angefangen' : ''}</p></div></div>
            <div class="foot">${offnen}${kauf}</div></div>`;
    },

    // ── Knöpfe und das Antippen des Geschenks ──
    onClick(act, btn) {
        if (act === 'giftopen') {
            this._return = null;
            if (!this.oeffnen(null)) UI.renderShop();
            return true;
        }
        if (act === 'giftbuy') {
            if (this.kaufen()) {
                Sound.coin();
                Game.vibrate(60);
                UI.flashMessage('🎁 Geschenk gekauft – es liegt im Vorrat');
            } else {
                UI.flashMessage(this.weihnachtszeit()
                    ? 'Nicht genug Münzen – ein Geschenk kostet 🪙 ' + GESCHENK_PREIS
                    : 'Geschenke gibt es nur in der Weihnachtszeit');
            }
            UI.renderShop();
            return true;
        }
        if (act === 'gifttap') {
            const s = this._zustand();
            if (this._busy || !s.aktiv) return true;
            if (s.fertig) { this._finish(0); return true; }
            const up = this._schritt();
            this._justUsed = s.versuche;      // dieser Kreis verschwindet gerade
            this._shake = 1;
            this._hop = 1;
            if (up) {
                const rar = STAR_RARITIES[s.tier];
                this._up = true;
                this._funkenregen(22, [rar.c, rar.hi, '#ffffff']);
                Sound.powerUp();
                Game.vibrate(60);
            } else {
                Sound.hit();
            }
            this.render();
            // Letzter Versuch: kurz die letzte Seltenheit zeigen, dann springt der Deckel hoch
            if (s.fertig) this._finish(up ? 900 : 450);
            return true;
        }
        if (act === 'giftnext') {
            if (performance.now() < this._lockUntil) return true;
            if (this._pages && this._page < this._pages.length - 1) {
                this._page++;
                this.renderReward();
            } else {
                this._pages = null;
                const back = this._return;
                this._return = null;
                if (typeof back === 'function') back(); else UI.renderShop();
            }
            return true;
        }
        return false;
    },

    // ── Bildschirm: ganzer Bildschirm, oben die Seltenheit, je Versuch ein Kreis mit „?", kein Knopf ──
    render() {
        const el = UI.screens.geschenk;
        const s = this._zustand();
        if (!s.aktiv) { UI.renderShop(); return; }
        const rar = STAR_RARITIES[s.tier];
        const left = s.fertig ? 0 : s.versuche;
        let circles = '';
        for (let i = 0; i < STAR_TRIES; i++) {
            const cls = i < left ? 'q' : (i === this._justUsed ? 'q pop' : 'q gone');
            circles += `<span class="${cls}">?</span>`;
        }
        this._justUsed = -1;
        this._tier = s.tier;
        this._mode = 'gift';
        el.style.setProperty('--c', rar.c);
        // Schon fertiges Geschenk (Spiel war zwischendurch zu): Antippen lässt es aufspringen
        el.innerHTML = `
            <div class="rarity${this._up ? ' up' : ''}${rar.rainbow ? ' rainbow' : ''}">${rar.name}</div>
            <button class="gift-btn" data-act="gifttap" aria-label="Geschenk antippen"><canvas></canvas></button>
            <div class="tries" aria-label="${left} Versuche übrig">${circles}</div>
            <div class="msg">${left ? 'Tipp auf das Geschenk!' : '&nbsp;'}</div>`;
        this._up = false;
        UI.show('geschenk');
        this._animate(el.querySelector('canvas'));
    },

    // Letzter Versuch: der Deckel mit der Schleife springt hoch, Herzen und Sternchen fliegen,
    // dann kommen die gewohnten Belohnungsseiten. Beide Timer gehören zur aktuellen Zahl this._lauf:
    // wer zwischendurch ein anderes Geschenk anfasst (oeffnen -> _resetRun), bricht sie ab, und ein
    // nachtraeglicher Timer zahlt garantiert kein zweites Mal.
    _finish(delay) {
        if (this._busy) return;
        this._busy = true;
        const lauf = this._lauf;
        clearTimeout(this._t1);
        clearTimeout(this._t2);
        this._t1 = setTimeout(() => {
            if (lauf !== this._lauf) return;
            this._deckel = 1;
            this._funkenregen(30, ['#ff3d5a', '#ff8ac0', '#ffd23f', '#ffffff'], 1.3, true);
            Sound.enemyDeath();
            Game.vibrate(120);
            const m = UI.screens.geschenk.querySelector('.msg');
            if (m) m.innerHTML = '&nbsp;';
        }, delay || 0);
        this._t2 = setTimeout(() => {
            this._t2 = 0;
            // Abgebrochener Ablauf: hier ist kein _busy = false noetig, denn die Zahl steigt nur in
            // _resetRun() und die setzt _busy selbst zurück. Wer je die Zahl woanders erhöht, muss dort
            // auch _busy freigeben - sonst bleibt jeder weitere Tipper blockiert.
            if (lauf !== this._lauf) return;
            const res = this._eroeffnen();
            this._busy = false;
            if (!res) {
                // Ist schon aufgemacht (sollte nicht vorkommen): zurück statt auf der leeren Seite stehen
                const back = this._return;
                this._return = null;
                if (typeof back === 'function') back(); else UI.renderShop();
                return;
            }
            this._tier = res.tier;
            this._pages = UI._rewardPages(res);
            this._page = 0;
            this.renderReward();
        }, (delay || 0) + 700);
    },

    // Belohnungsseite: dieselben Seiten wie beim Stern (Münzenberg, Juwelenberg, Bild des Upgrades)
    renderReward() {
        const el = UI.screens.geschenk;
        const pages = this._pages || [];
        const p = pages[this._page] || pages[0];
        const rar = STAR_RARITIES[this._tier || 0];
        this._mode = 'reward';
        this._pageT = performance.now();
        this._lockUntil = performance.now() + 550;    // wildes Weitertippen überspringt keine Belohnung
        const dots = pages.length > 1
            ? `<div class="pages">${pages.map((_, i) => `<span class="${i === this._page ? 'on' : ''}"></span>`).join('')}</div>` : '';
        el.style.setProperty('--c', rar.c);
        el.innerHTML = `
            <div class="rarity${rar.rainbow ? ' rainbow' : ''}">${rar.name}</div>
            <div class="gift-btn"><canvas></canvas></div>
            <div class="reward-label">${p ? p.label : ''}</div>
            ${p && p.note ? `<div class="msg">${p.note}</div>` : ''}
            ${dots}
            <div class="msg small">Tippen zum Weitermachen</div>
            <button class="tap-all" data-act="giftnext" aria-label="Weiter"></button>`;
        this._funkenregen(20, p && p.kind === 'coins' ? ['#ffd23f', '#fff6c2', '#ffb01f']
            : (p && p.kind === 'jewels' ? ['#39d5ff', '#ff5fd2', '#b98cff'] : ['#ff3d5a', '#ff8ac0', '#ffffff']));
        if (p && p.kind === 'coins') Sound.coin(); else if (p && p.kind === 'jewels') Sound.chest(); else Sound.powerUp();
        UI.show('geschenk');
        this._animate(el.querySelector('canvas'));
    },

    // Funkenregen in der Geschenk-Leinwand (herz = echte Herzen statt Sternchen)
    _funkenregen(n, farben, speed = 1, herz = false) {
        const funken = this._funken || (this._funken = []);
        for (let i = 0; i < n; i++) {
            const a = Math.random() * Math.PI * 2, v = (60 + Math.random() * 120) * speed;
            funken.push({
                x: 100, y: 96, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, r: 3 + Math.random() * 4,
                c: farben[i % farben.length], life: 0.7 + Math.random() * 0.6, herz: herz || Math.random() < 0.4,
            });
        }
    },

    // Eigene kleine Leinwand im Menü (nicht im Spiel). Die Schleife endet, sobald ein anderer Bildschirm zeigt.
    _animate(cv) {
        cancelAnimationFrame(this._raf);
        if (!cv) return;
        const funken = this._funken || (this._funken = []);
        let last = performance.now();
        const bild = now => {
            if (UI.current !== 'geschenk') { this._raf = 0; return; }
            now = now || performance.now();
            const dt = Math.min(0.05, (now - last) / 1000);
            last = now;
            const rect = cv.getBoundingClientRect();
            // Direkt nach dem Einblenden hat die Leinwand noch keine Größe: im nächsten Bild zeichnen
            if (rect.width < 4) { this._raf = requestAnimationFrame(bild); return; }
            const dpr = Math.min(2, window.devicePixelRatio || 1);
            const W = Math.max(10, Math.round(rect.width * dpr));
            if (cv.width !== W) { cv.width = W; cv.height = W; }
            const ctx = cv.getContext('2d');
            ctx.save();
            ctx.scale(W / 200, W / 200);
            ctx.clearRect(0, 0, 200, 200);
            const t = now / 1000;
            if (this._mode === 'reward') {
                const seite = (this._pages || [])[this._page] || (this._pages || [])[0];
                UI._drawRewardPage(ctx, t, (now - this._pageT) / 1000, seite, STAR_RARITIES[this._tier || 0]);
            } else {
                this._zeichne(ctx, t, dt);
            }
            for (let i = funken.length - 1; i >= 0; i--) {
                const f = funken[i];
                f.life -= dt;
                if (f.life <= 0) { funken.splice(i, 1); continue; }
                f.x += f.vx * dt; f.y += f.vy * dt;
                f.vy += (f.herz ? -46 : 60) * dt;         // Herzen steigen, Sternchen fallen
                ctx.globalAlpha = Math.min(1, f.life * 2);
                if (f.herz) Art.heart(ctx, f.x, f.y, f.r * 0.9, f.c, { highlight: false });
                else Art.star(ctx, f.x, f.y, f.r, f.c, { lineWidth: 1 });
            }
            ctx.globalAlpha = 1;
            ctx.restore();
            this._raf = requestAnimationFrame(bild);
        };
        bild();
    },

    // Das Geschenk in der Mitte der Leinwand: ruhiges Atmen, Wackeln nach dem Antippen, Hüpfen nach dem
    // Aufstieg; der Deckel schnappt hoch, sobald der letzte Versuch weg ist.
    _zeichne(ctx, t, dt) {
        if (this._shake > 0) this._shake = Math.max(0, this._shake - dt * 2.5);
        if (this._hop > 0) this._hop = Math.max(0, this._hop - dt * 2.2);
        this._lid += (this._deckel - this._lid) * Math.min(1, dt * 6);
        // Der Deckel schnappt mit etwas Ueberschwingen hoch; das Paket sinkt dabei ein Stueck nach unten,
        // damit Deckel und Schleife immer im Bild bleiben.
        const lid = this._lid * (1 + 0.18 * Math.sin(Math.min(1, this._lid) * Math.PI));
        const wackeln = this._shake * Math.sin(t * 42) * 0.09;
        const huepfen = Math.sin(this._hop * Math.PI) * 13;
        const atmen = 1 + Math.sin(t * 2.6) * 0.02 + this._hop * 0.1;
        ctx.save();
        ctx.translate(100, 100 - huepfen + this._lid * 20);
        ctx.rotate(wackeln);
        ctx.scale(atmen, atmen);
        this._pack(ctx, 0, 0, 118, this._tier || 0, { lidUp: lid, t, blick: { x: Math.sin(t) * 0.3, y: 0.15 } });
        ctx.restore();
    },

    // Ein Geschenk, Mitte (x, y), Breite S. lidUp = wie weit der Deckel hochgesprungen ist (0 = zu).
    // Farben, Formen und Gesicht sind aus dem Entwurf geschenke.js übernommen (flach, dicker Umriss).
    _pack(ctx, x, y, S, tier, o = {}) {
        const r = STAR_RARITIES[tier];
        const lidUp = o.lidUp || 0;
        const band = tier === 4 ? '#ff4d6d' : '#ffd23f';          // goldenes Band, bei Legendär rotes
        const bandDunkel = tier === 4 ? '#9e1030' : '#b87400';
        const bw = S, bh = S * 0.72, lw = S * 1.1, lh = S * 0.24;   // Proportionen des Entwurfs
        const bx = x - bw / 2, by = y - bh / 2 + S * 0.12;
        const ecke = (px, py, pw, ph, pr) => { ctx.beginPath(); ctx.roundRect(px, py, pw, ph, pr); };
        // Leuchten und ab Mythisch Strahlen dahinter
        Art.glow(ctx, x, y, S * 1.05, r.c, 0.5 + tier * 0.06);
        if (tier >= 3) {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate((o.t || 0) * 0.25);
            ctx.globalAlpha = 0.16 + 0.05 * tier;
            ctx.fillStyle = r.hi;
            for (let i = 0; i < 12; i++) {
                const w = i * Math.PI / 6;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(Math.cos(w - 0.09) * S * 0.95, Math.sin(w - 0.09) * S * 0.95);
                ctx.lineTo(Math.cos(w + 0.09) * S * 0.95, Math.sin(w + 0.09) * S * 0.95);
                ctx.closePath();
                ctx.fill();
            }
            ctx.restore();
        }
        // Körper in der Farbe der Seltenheit (Ultralegendär: Regenbogenstreifen)
        ctx.lineJoin = 'round';
        ecke(bx, by, bw, bh, S * 0.08);
        if (r.rainbow) {
            ctx.save();
            ctx.clip();
            for (let i = 0; i < 6; i++) {
                ctx.fillStyle = `hsl(${(i * 60 + 330) % 360},92%,64%)`;
                ctx.fillRect(bx + i * bw / 6, by, bw / 6 + 1, bh);
            }
            ctx.restore();
            ecke(bx, by, bw, bh, S * 0.08);
        } else {
            ctx.fillStyle = r.c;
            ctx.fill();
        }
        ctx.lineWidth = S * 0.035;
        ctx.strokeStyle = Art.INK;
        ctx.stroke();
        // Band senkrecht über den Körper
        const rw = S * 0.16;
        ctx.fillStyle = band;
        ctx.fillRect(x - rw / 2, by, rw, bh);
        ctx.lineWidth = S * 0.025;
        ctx.strokeRect(x - rw / 2, by, rw, bh);
        // Gesicht über dem Band: große Augen, rosa Bäckchen, Liebeslächeln mit Zunge
        const fy = by + bh * 0.42;
        Art.eyes(ctx, x, fy, S * 0.11, { gap: S * 0.21, look: o.blick || { x: 0, y: 0.15 }, blink: false, seed: tier });
        Art.blush(ctx, x, fy + S * 0.15, S * 0.065, S * 0.32, '#ff5c8a');
        Art.mouth(ctx, x, fy + S * 0.19, S * 0.32, 'open');
        // Deckel mit Schleife (springt beim Öffnen hoch und kippt dabei)
        const ly = by - lh + S * 0.03 - lidUp * S * 0.3;
        ctx.save();
        ctx.translate(x, ly + lh / 2);
        ctx.rotate(-lidUp * 0.25);
        ctx.translate(-x, -(ly + lh / 2));
        ecke(x - lw / 2, ly, lw, lh, S * 0.07);
        if (r.rainbow) {
            ctx.save();
            ctx.clip();
            for (let i = 0; i < 6; i++) {
                ctx.fillStyle = `hsl(${(i * 60 + 330) % 360},92%,70%)`;
                ctx.fillRect(x - lw / 2 + i * lw / 6, ly, lw / 6 + 1, lh);
            }
            ctx.restore();
            ecke(x - lw / 2, ly, lw, lh, S * 0.07);
        } else {
            ctx.fillStyle = r.hi;
            ctx.fill();
        }
        ctx.lineWidth = S * 0.035;
        ctx.strokeStyle = Art.INK;
        ctx.stroke();
        ctx.fillStyle = band;
        ctx.fillRect(x - rw / 2, ly, rw, lh);
        ctx.lineWidth = S * 0.025;
        ctx.strokeRect(x - rw / 2, ly, rw, lh);
        // Schleife: zwei Schlaufen und ein Knoten
        const ky = ly - S * 0.02;
        for (const dir of [-1, 1]) {
            ctx.beginPath();
            ctx.ellipse(x + dir * S * 0.17, ky - S * 0.1, S * 0.17, S * 0.11, dir * -0.5, 0, TAU);
            ctx.fillStyle = band;
            ctx.fill();
            ctx.lineWidth = S * 0.03;
            ctx.stroke();
            ctx.beginPath();
            ctx.ellipse(x + dir * S * 0.15, ky - S * 0.1, S * 0.07, S * 0.04, dir * -0.5, 0, TAU);
            ctx.fillStyle = bandDunkel;
            ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(x, ky - S * 0.04, S * 0.075, 0, TAU);
        ctx.fillStyle = band;
        ctx.fill();
        ctx.lineWidth = S * 0.03;
        ctx.stroke();
        ctx.restore();
        // Ab Mythisch steigen kleine Herzen auf
        if (tier >= 3) {
            const pts = [[-0.62, -0.35, 0.09], [0.66, -0.5, 0.11], [-0.5, -0.78, 0.07], [0.48, -0.9, 0.06]];
            pts.forEach(([dx, dy, s], i) => {
                const ph = (((o.t || 0) * 0.35 + i * 0.25) % 1);
                Art.heart(ctx, x + dx * S, y + dy * S - ph * S * 0.35, s * S * (1 - ph * 0.3),
                    i % 2 ? '#ff6f9f' : '#ff3d5a', { highlight: false });
            });
        }
    },
};

UI.register({
    screens: { geschenk: 'full' },
    onClick: (act, btn, e) => Geschenke.onClick(act, btn, e),
    shopTab: 'coin',
    shopCards: () => Geschenke.shopCards(),
});
