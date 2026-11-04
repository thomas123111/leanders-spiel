// ── Welt 64: Eulenturm (Idee von Leander, 03.11.2026) ──
// Eulen von vorn, klare Umrisse, passend zum alten Turm bei Nacht (Holz, Mondlicht, Bücher, Federn).
// Zwei Arten, beide erkennen Kinder auf den ersten Blick an der Farbe:
//   Braune Turmeule: sitzt kurz, zielt sichtbar und SCHIESST FEDERPFEILE.
//   Grau blaue Schleicheule: dreht den Kopf einmal ganz herum (man sieht nur noch das Gefieder im
//   Nacken), sagt kurz „Schuhu“, wird lautlos durchscheinend, schleicht sich hinter Mark und kommt
//   im Sturzflug. Der Landekreis ist vorher sichtbar – ohne Ansage schlägt nichts ein.
//   Schlüsselträger: weisse SCHNEEEULE mit GOLDENER BRILLE, etwas zäher.
// Boss „Uhu der Weise“ (148 LP vor der zentralen Hochrechnung in js/main.js, zwei Phasen):
//   großer Uhu mit Federohren, Brille und dickem Buch.
//   Feder-Hagel: Fächer aus Federpfeilen, jede Bahn vorher als Bahn sichtbar.
//   Bücherwurf: drei dicke Bücher fliegen durch den Raum, je eine Bahn angesagt.
//   Hypnoseblick: die Augen leuchten erst, dann ein schmales Feld – wer darin steht, klebt
//   1,5 Sekunden (player.slime, die gewohnte Verlangsamung, kein neuer Zustand).
//   Sturzflug quer durch die Arena: die Bahn liegt als Bahn im Bild, dann fliegt er sie.
//   Bei wenig Leben wird er schwindelig (Sterne, kurz wehrlos) – Marks Zeit zum Zurückhauen.
// Nur die Wirkungen, die Leander genannt hat: Schaden und (beim Hypnoseblick) Schleim. Kein Gift,
// kein Schlaf, keine Betäubung. Freunde verschwinden nie: ein tödlicher Treffer haut Juri und das
// Krokodil nur um (knockOut), beim Hypnoseblick kleben sie wie Mark.

const OwlCfg = {
    feather: '#a97a48',            // braune Turmeule
    featherMid: '#8a6038',
    featherDark: '#5c3d21',
    belly: '#f0dcb4',
    bellyDot: '#c39a63',
    disc: '#e6cfa6',
    beak: '#f5a83c',
    iris: '#ff9a1e',
    dusk: '#6f6f86',               // Schleicheule (kühles Grau-Blau)
    duskMid: '#585a70',
    duskDark: '#393a4c',
    duskBelly: '#cfcbe0',
    duskDisc: '#b9b6cc',
    duskIris: '#ffe14a',
    snow: '#f6f3ea',               // Schneeeule (Schlüsselträger)
    snowMid: '#ddd8c9',
    snowDark: '#a9a491',
    snowBelly: '#ffffff',
    snowDisc: '#ffffff',
    snowIris: '#2f1d12',
    gold: '#ffd23f',               // goldene Brille, Schlüssel
    bossFeather: '#8c6a4a',        // Uhu der Weise
    bossMid: '#6f5136',
    bossDark: '#46311e',
    bossBelly: '#efe0c0',
    bossDisc: '#d9bf95',
    bossIris: '#ff8a1e',
    bookCover: '#b03a2e',          // dicke Bücher
    bookSide: '#8a2a20',
    bookPages: '#f6efd8',
    bookGold: '#ffd23f',
    shaft: '#efe3c8',              // Federpfeil
    shaftDark: '#b39a6d',
    tip: '#d7deea',
    hypno: '#b98aff',              // Hypnoseblick
    hypnoLight: '#e6d4ff',
    warn: '#ff7a4d',
    warnBook: '#ffb347',
    moon: '#cfe0ff',
};

const C_OWL_BROWN = {
    c1: OwlCfg.feather, c2: OwlCfg.featherMid, c3: OwlCfg.featherDark,
    belly: OwlCfg.belly, dot: OwlCfg.bellyDot, disc: OwlCfg.disc,
    iris: OwlCfg.iris, irisDark: '#b3560a',
};
const C_OWL_DUSK = {
    c1: OwlCfg.dusk, c2: OwlCfg.duskMid, c3: OwlCfg.duskDark,
    belly: OwlCfg.duskBelly, dot: '#9a96ae', disc: OwlCfg.duskDisc,
    iris: OwlCfg.duskIris, irisDark: '#a87c00',
};
const C_OWL_SNOW = {
    c1: OwlCfg.snow, c2: OwlCfg.snowMid, c3: OwlCfg.snowDark,
    belly: OwlCfg.snowBelly, dot: '#c9c4b2', disc: OwlCfg.snowDisc,
    iris: OwlCfg.snowIris, irisDark: '#a87c00',
};
const C_BOSS_OWL = {
    c1: OwlCfg.bossFeather, c2: OwlCfg.bossMid, c3: OwlCfg.bossDark,
    belly: OwlCfg.bossBelly, dot: '#c0a678', disc: OwlCfg.bossDisc,
    iris: OwlCfg.bossIris, irisDark: '#a83c05',
};

// Höchstens so viele Federpfeile gleichzeitig unterwegs (wie die Gifttropfen in Welt 53)
// Versatz der zweiten Faelcher-Welle beim Feder-Hagel (Ansage und Wurf nutzen denselben Wert)
const OWL_HAIL2_OFF = 0.34;
const OWL_FEATHER_CAP = 44;
// Der Uhu klebt 1,5 Sekunden – genau so, wie Leander es sich wünscht
const OWL_HYPNO_STICK = 1.5;

const OwlArt = {
    // ── Ziele und Schaden (Mark zuerst, dann die Freunde) ──
    // Wache, treffbare Begleiter (nicht die Schlange auf Marks Schulter)
    companions() {
        const out = [];
        const list = typeof Game !== 'undefined' && Game.companions ? Game.companions : [];
        for (const c of list) {
            if (!c || c.dead || typeof c.knockOut !== 'function' || c.koTimer > 0) continue;
            out.push(c);
        }
        return out;
    },

    // Begleiter treffen: nie verschwinden lassen, ein tödlicher Treffer haut nur um.
    hitCompanion(c, amount) {
        if (c.hp - amount <= 0) c.knockOut(7);
        else c.takeDamage(amount);
        this.burst(c.x + (c.w || 20) / 2, c.y + (c.h || 20) / 2, [OwlCfg.featherDark, '#ffffff'], 9, 130, 0.42, { kind: 'star' });
    },

    targets(player) {
        const out = [];
        if (player && !player.dead) {
            out.push({ ref: player, x: player.x + player.w / 2, y: player.y + player.h / 2, w: player.w, h: player.h, isPlayer: true });
        }
        for (const c of this.companions()) {
            out.push({ ref: c, x: c.x + (c.w || 20) / 2, y: c.y + (c.h || 20) / 2, w: c.w || 20, h: c.h || 20 });
        }
        return out;
    },

    nearTarget(player, x, y, maxD) {
        let best = null;
        for (const t of this.targets(player)) {
            const d = Math.hypot(t.x - x, t.y - y) || 1;
            if (d > maxD) continue;
            if (!best || d < best.d) best = { t, d };
        }
        return best;
    },

    // Innenraum des Boss-Raums (nur im echten Bosskampf), sonst null.
    room(world) {
        if (typeof Game === 'undefined' || !Game.bossActive || typeof Game._bossRoomRect !== 'function') return null;
        return Game._bossRoomRect();
    },

    clampToRoom(e, world) {
        const r = this.room(world);
        if (!r) return;
        e.x = clamp(e.x, r.x + 2, r.x + r.w - e.w - 2);
        e.y = clamp(e.y, r.y + 2, r.y + r.h - e.h - 2);
    },

    free(world, x, y, r) {
        if (!world || !world.collideRect) return true;
        return world.collideRect({ x: x - r, y: y - r, w: r * 2, h: r * 2 }).length === 0;
    },

    burst(x, y, colors, n, speed, life, o) {
        if (typeof FX !== 'undefined') FX.burst(x, y, colors, n, speed, life, o || {});
    },

    ring(x, y, color, radius, life, width) {
        if (typeof FX !== 'undefined') FX.ring(x, y, color, radius, life, width);
    },

    shake(strength, time) {
        if (typeof Game !== 'undefined' && Game.camera && Game.camera.shake) Game.camera.shake(strength, time);
    },

    // Flächenschaden: Mark und die Freunde innerhalb von R, jeder höchstens einmal (hit-Liste).
    // stick = Sekunden Schleim für jeden Getroffenen (0 = nur Schaden)
    areaHit(x, y, R, amount, force, hit, stick) {
        const player = typeof Game !== 'undefined' ? Game.player : null;
        let getroffen = 0;
        for (const t of this.targets(player)) {
            if (hit && hit.indexOf(t.ref) >= 0) continue;
            if (t.ref.dead || t.ref.koTimer > 0) continue;
            if (Math.hypot(t.x - x, t.y - y) > R + Math.max(t.w, t.h) / 2) continue;
            if (hit) hit.push(t.ref);
            getroffen++;
            if (t.isPlayer) {
                LateWorldArt.hurt(t.ref, amount, Math.atan2(t.y - y, t.x - x), force);
                if (stick) t.ref.slime(stick);
            } else {
                if (stick) t.ref.slime(stick);
                this.hitCompanion(t.ref, amount);
            }
        }
        return getroffen;
    },

    // Federwolke beim Einschlag eines Federpfeils
    featherFx(x, y) {
        this.burst(x, y, [OwlCfg.shaft, OwlCfg.belly, '#ffffff'], 7, 105, 0.42, { kind: 'spark' });
        this.burst(x, y, [OwlCfg.feather], 3, 45, 0.7, { kind: 'smoke', size: 4 });
        this.ring(x, y, OwlCfg.belly, 14, 0.2, 2.2);
    },

    // Berstende Bücher (Seiten fliegen)
    bookFx(x, y) {
        this.burst(x, y, [OwlCfg.bookPages, '#ffffff', OwlCfg.bookCover], 10, 140, 0.5, { kind: 'confetti' });
        this.ring(x, y, OwlCfg.bookSide, 20, 0.24, 3);
        this.shake(2.6, 0.1);
    },

    // Hypnose-Feld: schmaler Keil vom leuchtenden Auge, k = 0..1 Füllstand
    hypnoCone(ctx, x, y, a, half, len, k, color) {
        const prev = ctx.globalAlpha;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        ctx.fillStyle = color;
        ctx.globalAlpha = prev * (0.1 + 0.1 * k);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, len * clamp(k, 0, 1), -half, half);
        ctx.closePath();
        ctx.fill();
        // spiralige Ringe quer durch das Feld – daran erkennt man die Hypnose
        ctx.strokeStyle = OwlCfg.hypnoLight;
        ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) {
            const q = ((Art.time * 0.9 + i / 4) % 1);
            const d = 18 + q * len * clamp(k, 0, 1);
            ctx.globalAlpha = prev * (1 - q) * 0.55;
            ctx.beginPath();
            ctx.arc(0, 0, d, -half * (1 - q * 0.4), half * (1 - q * 0.4));
            ctx.stroke();
        }
        ctx.globalAlpha = prev;
        ctx.restore();
    },

    // ── Eine Feder (spitze Schaftspitze nach +x, Bart links und rechts) ──
    feather(ctx, len, c, o = {}) {
        const w = o.width || len * 0.3;
        Art.shape(ctx, g => {
            g.moveTo(len * 0.52, 0);
            g.quadraticCurveTo(len * 0.1, -w, -len * 0.5, -w * 0.62);
            g.quadraticCurveTo(-len * 0.62, 0, -len * 0.5, w * 0.62);
            g.quadraticCurveTo(len * 0.1, w, len * 0.52, 0);
            g.closePath();
        }, { x: -len * 0.62, y: -w, w: len * 1.14, h: w * 2 }, o.color || c.belly, { lineWidth: o.lw || 1.1, flat: o.flat });
        // Federkiel
        ctx.strokeStyle = o.ink || Art.dark(c.belly, 0.4);
        ctx.lineWidth = Math.max(0.7, len * 0.05);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-len * 0.46, 0);
        ctx.quadraticCurveTo(0, 0, len * 0.5, 0);
        ctx.stroke();
        // Widerhaken
        ctx.lineWidth = Math.max(0.6, len * 0.035);
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
            const px = -len * 0.3 + i * len * 0.18;
            ctx.moveTo(px, 0);
            ctx.lineTo(px - len * 0.07, -w * 0.55);
            ctx.moveTo(px, 0);
            ctx.lineTo(px - len * 0.07, w * 0.55);
        }
        ctx.stroke();
        if (o.tip) {
            Art.shape(ctx, g => {
                g.moveTo(len * 0.92, 0);
                g.quadraticCurveTo(len * 0.5, -w * 0.34, len * 0.34, 0);
                g.quadraticCurveTo(len * 0.5, w * 0.34, len * 0.92, 0);
                g.closePath();
            }, { x: len * 0.34, y: -w * 0.4, w: len * 0.62, h: w * 0.8 }, OwlCfg.tip, { lineWidth: (o.lw || 1.1) * 0.8 });
        }
    },

    // ── Dickes Buch (mittig bei 0,0), o = { open, rot, lw } ──
    book(ctx, w, h, o = {}) {
        const lw = o.lw || 1.2;
        const open = o.open || 0;
        ctx.save();
        ctx.rotate(o.rot || 0);
        // Deckel
        Art.box(ctx, -w / 2, -h / 2, w, h, 2.2, OwlCfg.bookCover, { lineWidth: lw });
        // Rücken links
        Art.box(ctx, -w / 2 - 1.6, -h / 2 + 1, 3.2, h - 2, 1.4, OwlCfg.bookSide, { lineWidth: lw * 0.85 });
        // Seiten am rechten Rand
        ctx.fillStyle = OwlCfg.bookPages;
        ctx.beginPath();
        ctx.roundRect(w / 2 - 3.4, -h / 2 + 2.2, 3.6, h - 4.4, 1.2);
        ctx.fill();
        ctx.strokeStyle = Art.ink(OwlCfg.bookPages);
        ctx.lineWidth = lw * 0.7;
        ctx.stroke();
        // Goldpräging (drei Streifen und ein Kreis)
        ctx.strokeStyle = OwlCfg.bookGold;
        ctx.lineWidth = Math.max(0.8, h * 0.07);
        ctx.beginPath();
        ctx.moveTo(-w * 0.3, -h * 0.3); ctx.lineTo(w * 0.2, -h * 0.3);
        ctx.moveTo(-w * 0.3, h * 0.3); ctx.lineTo(w * 0.2, h * 0.3);
        ctx.stroke();
        Art.ring(ctx, -w * 0.04, 0, h * 0.2, OwlCfg.bookGold, Math.max(0.8, h * 0.06));
        // Aufgeschlagen: zwei helle Seiten, die nach oben aufklappen
        if (open > 0.02) {
            ctx.save();
            ctx.rotate(-open * 0.5);
            for (const s of [-1, 1]) {
                ctx.fillStyle = OwlCfg.bookPages;
                ctx.beginPath();
                ctx.moveTo(0, -h * 0.5);
                ctx.quadraticCurveTo(s * w * 0.34, -h * (0.5 + 0.34 * open), s * w * 0.6, -h * (0.42 + 0.5 * open));
                ctx.lineTo(s * w * 0.5, -h * (0.24 + 0.5 * open));
                ctx.quadraticCurveTo(s * w * 0.3, -h * (0.3 + 0.3 * open), 0, -h * 0.42);
                ctx.closePath();
                ctx.fill();
                ctx.lineWidth = lw * 0.8;
                ctx.strokeStyle = Art.ink(OwlCfg.bookPages);
                ctx.stroke();
            }
            ctx.restore();
        }
        ctx.restore();
    },

    // ── Ganze Eule von vorn (Fußpunkt 0,0) ──
    // p = { c, lw, t, bob, fly (0..1 Flügelschlag), spread (0..1 Flügel gespreizt),
    //       turn (0..1 Kopf ganz herum), mood, look, tufts, glasses, book (0..1), glow,
    //       talons, dive (0..1), sway }
    figure(ctx, p) {
        const c = p.c, lw = p.lw, t = p.t;
        const bob = p.bob || 0;
        const bodyY = -15 - bob;
        const headY = -31 - bob;
        const fly = p.fly || 0;
        const spread = p.spread || 0;

        // ── Schwanzfedern (Fächer hinten unten) ──
        ctx.save();
        ctx.translate(0, bodyY + 10);
        for (let i = -2; i <= 2; i++) {
            ctx.save();
            ctx.rotate(i * (0.16 + fly * 0.1));
            this.feather(ctx, 13, c, { color: c.c2, width: 3.1, lw: lw * 0.75 });
            ctx.restore();
        }
        ctx.restore();

        // ── Flügel (hinter dem Körper; gespreizt beim Fliegen und im Sturzflug) ──
        for (const s of [-1, 1]) {
            ctx.save();
            ctx.translate(s * 8.4, bodyY - 1.4);
            const flap = Math.sin(p.flapPhase || 0) * 0.5 * fly;
            ctx.rotate(s * (0.22 - spread * 0.5 - flap));
            ctx.scale(s, 1);
            Art.shape(ctx, g => {
                g.moveTo(-1, -8);
                g.bezierCurveTo(9, -9 - spread * 5, 17 + spread * 9, 2 + spread * 4, 12 + spread * 7, 12 + spread * 5);
                g.bezierCurveTo(7, 9, 2, 5, -1.5, 4);
                g.closePath();
            }, { x: -1, y: -9 - spread * 5, w: 18 + spread * 9, h: 21 + spread * 9 }, Art.light(c.c3, 0.18), { lineWidth: lw, glossy: spread > 0.2 });
            // Federsäume am Flügelende
            ctx.strokeStyle = Art.light(c.c3, 0.5);
            ctx.lineWidth = lw * 0.7;
            for (let i = 0; i < 3; i++) {
                ctx.beginPath();
                ctx.moveTo(4 + i * 2.6, 2 + i * 1.6);
                ctx.lineTo(9 + i * 3 + spread * 5, 7 + i * 2 + spread * 3.4);
                ctx.stroke();
            }
            ctx.restore();
        }

        // ── Körper mit heller Brust und Spritzgefieder ──
        Art.body(ctx, 0, bodyY, 11.6, 13.2, c.c1, { glossy: true, lineWidth: lw });
        Art.body(ctx, 0, bodyY + 3.4, 7.6, 8.4, c.belly, { lineWidth: lw * 0.85 });
        ctx.fillStyle = Art.alpha(c.dot, 0.75);
        for (let i = 0; i < 9; i++) {
            const a = i * 2.4, r = 2.2 + (i % 3) * 1.9;
            ctx.beginPath();
            ctx.ellipse(Math.cos(a) * r, bodyY + 2 + Math.sin(a) * r * 1.25, 1.1, 0.8, a, 0, TAU);
            ctx.fill();
        }
        // Schulterfedern (zwei Bögen über dem Ansatz der Flügel)
        ctx.strokeStyle = Art.dark(c.c1, 0.3);
        ctx.lineWidth = lw * 0.8;
        for (const s of [-1, 1]) {
            ctx.beginPath();
            ctx.arc(s * 5.2, bodyY - 5.4, 5.4, s < 0 ? 0.2 : 0.9, s < 0 ? 2.2 : 2.94);
            ctx.stroke();
        }

        // ── Füße mit Krallen (eingezogen beim Flug) ──
        const tuck = fly * 5.5;
        for (const s of [-1, 1]) {
            const fx = s * 4.4, fy = -1.2 + tuck;
            Art.body(ctx, fx, fy, 2.5, 1.7, c.c3, { highlight: false, lineWidth: lw * 0.8 });
            ctx.strokeStyle = OwlCfg.beak;
            ctx.lineWidth = Math.max(0.8, lw * 0.85);
            ctx.lineCap = 'round';
            ctx.beginPath();
            for (let i = -1; i <= 1; i++) {
                ctx.moveTo(fx + i * 1.2, fy + 0.6);
                ctx.lineTo(fx + i * 1.7, fy + 2.6 - tuck * 0.3);
            }
            ctx.stroke();
        }

        // ── Kopf: dreht sich einmal ganz herum (dann sieht man nur den Nacken) ──
        const turn = clamp(p.turn || 0, 0, 1);
        const face = Math.cos(turn * Math.PI);          // 1 = Gesicht, -1 = Nacken
        ctx.save();
        ctx.translate(0, headY);
        ctx.rotate((p.sway || 0) * 0.12 + turn * 0.5);
        ctx.scale(Math.max(0.07, Math.abs(face)), 1);
        // Federohren (nur beim Uhu)
        if (p.tufts) {
            for (const s of [-1, 1]) {
                Art.shape(ctx, g => {
                    g.moveTo(s * 5.2, -8.2);
                    g.quadraticCurveTo(s * 8.6, -17.5, s * 5.4, -16.6);
                    g.quadraticCurveTo(s * 3.2, -12.4, s * 2.6, -9.4);
                    g.closePath();
                }, { x: s < 0 ? -9 : 2.6, y: -17.5, w: 6.4, h: 9.4 }, c.c2, { lineWidth: lw });
            }
        }
        // Kopffeder-Kranz
        Art.body(ctx, 0, 0, 11, 10.4, c.c1, { glossy: true, lineWidth: lw });
        if (face > 0.04) {
            // Gesichtsscheibe (Herzform aus zwei Lappen)
            for (const s of [-1, 1]) {
                Art.body(ctx, s * 3.5, -0.6, 5.9, 6.4, c.disc, { lineWidth: lw * 0.75, highlight: false, rot: s * 0.16 });
            }
            Art.body(ctx, 0, -3.2, 8.4, 5.4, c.disc, { lineWidth: lw * 0.7, highlight: false });
            const look = p.look || { x: 0, y: 0 };
            const mood = p.mood;
            if (mood === 'dead') {
                LateWorldArt.xEyes(ctx, 0, -0.8, 2.4, 4.9);
            } else if (mood === 'dizzy') {
                for (const s of [-1, 1]) {
                    ctx.strokeStyle = '#ffffff';
                    ctx.lineWidth = lw * 0.9;
                    ctx.beginPath();
                    for (let i = 0; i <= 14; i++) {
                        const a = i * 0.75 + t * 6 * s, r = 0.25 + i * 0.13;
                        const x = s * 4.9 + Math.cos(a) * r, y = -0.8 + Math.sin(a) * r;
                        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
                    }
                    ctx.stroke();
                }
            } else {
                const glowEyes = p.glow || 0;
                for (const s of [-1, 1]) {
                    Art.eye(ctx, s * 4.9, -0.8, 3.5, { x: look.x, y: look.y }, {
                        iris: c.iris, irisSize: p.glasses ? 0.62 : 0.92, sclera: '#fffaf0',
                        angry: mood === 'aim' || mood === 'open', side: s < 0 ? 'left' : 'right',
                        open: mood === 'tired' ? 0.45 : 1, tall: 1.12,
                    });
                    if (glowEyes > 0) Art.glow(ctx, s * 4.9, -0.8, 9 + glowEyes * 7, OwlCfg.hypno, 0.45 + glowEyes * 0.45);
                }
            }
            // Schnabel
            Art.shape(ctx, g => {
                g.moveTo(0, 0.4);
                g.quadraticCurveTo(2.4, 2.6, 0, 5.4);
                g.quadraticCurveTo(-2.4, 2.6, 0, 0.4);
                g.closePath();
            }, { x: -2.4, y: 0.4, w: 4.8, h: 5 }, OwlCfg.beak, { glossy: true, lineWidth: lw * 0.85 });
            if (mood === 'open') Art.mouth(ctx, 0, 6.2, 4.6, 'o', { color: OwlCfg.beak });
            // Goldene Brille (Schneeeule und der Uhu)
            if (p.glasses) {
                for (const s of [-1, 1]) {
                    ctx.strokeStyle = Art.dark(c.c3, 0.45);
                    ctx.lineWidth = Math.max(1.6, lw * 1.5);
                    ctx.beginPath();
                    ctx.arc(s * 4.9, -0.8, 5.2, 0, TAU);
                    ctx.stroke();
                }
                ctx.strokeStyle = Art.light(OwlCfg.gold, 0.18);
                ctx.lineWidth = Math.max(1, lw * 0.95);
                for (const s of [-1, 1]) {
                    ctx.beginPath();
                    ctx.arc(s * 4.9, -0.8, 5.2, 0, TAU);
                    ctx.stroke();
                }
                ctx.beginPath();
                ctx.moveTo(-0.6, -1.4);
                ctx.quadraticCurveTo(0, -2.4, 0.6, -1.4);
                ctx.stroke();
                for (const s of [-1, 1]) {
                    ctx.beginPath();
                    ctx.moveTo(s * 10.1, -2.4);
                    ctx.lineTo(s * 11.8, -3.6);
                    ctx.stroke();
                }
                Art.shine(ctx, -6.4, -3.1, 1.3, 0.7, -0.6, 0.5);
            }
        } else {
            // Nacken: nur Gefieder, heller Scheitel, kein Gesicht
            ctx.fillStyle = Art.alpha(c.belly, 0.5);
            ctx.beginPath();
            ctx.ellipse(0, -2.6, 6, 5.2, 0, 0, TAU);
            ctx.fill();
            ctx.strokeStyle = Art.dark(c.c1, 0.35);
            ctx.lineWidth = lw * 0.7;
            for (let i = 0; i < 3; i++) {
                ctx.beginPath();
                ctx.arc(0, 1.4, 3.4 + i * 2.4, Math.PI + 0.5, TAU - 0.5);
                ctx.stroke();
            }
        }
        ctx.restore();

        // ── Das dicke Buch (vom Uhu in einem Flügel getragen) ──
        if (p.book > 0) {
            ctx.save();
            ctx.translate(12.4, bodyY + 2.6 - p.book * 1.4);
            this.book(ctx, 15, 12, { rot: -0.24 + Math.sin(t * 2) * 0.04, open: p.bookOpen || 0, lw: lw });
            ctx.restore();
        }

        return { bodyY, headY };
    },
};

// ══════════════════════════════════════════
// ── Federpfeil (Geschoß der Eulen) ──
// ══════════════════════════════════════════

// Fliegt geradeaus, spitz voraus, mit leiser Federwolke hinterher. Trifft Mark über die eigene
// Prüfung (wie die Gifttropfen in Welt 53) und Juri und das Krokodil ebenfalls – ohne Zustände:
// ein Federpfeil zieht nur Leben ab.
class FeatherArrow extends Projectile {
    constructor(x, y, angle, speed, damage) {
        const sp = speed || 168;
        super(x, y, Math.cos(angle) * sp, Math.sin(angle) * sp, damage || 1, 'enemy', 95);
        this.radius = 6;
        this.lifetime = 2.4;
        this.seed = Math.random() * 10;
        this.angle = angle;
    }

    update(dt, world) {
        super.update(dt, world);
        if (this.dead) return;
        const player = typeof Game !== 'undefined' ? Game.player : null;
        if (player && !player.dead && !player.dodging) {
            const cx = player.x + player.w / 2, cy = player.y + player.h / 2;
            if (Math.hypot(this.x - cx, this.y - cy) < this.radius + player.w / 2) {
                LateWorldArt.hurt(player, this.damage, Math.atan2(this.vy, this.vx), 105);
                OwlArt.featherFx(this.x, this.y);
                this.dead = true;
                return;
            }
        }
        for (const c of OwlArt.companions()) {
            const w = c.w || 20, h = c.h || 20;
            if (Math.hypot(this.x - (c.x + w / 2), this.y - (c.y + h / 2)) >= this.radius + Math.max(w, h) / 2) continue;
            OwlArt.hitCompanion(c, this.damage);
            OwlArt.featherFx(this.x, this.y);
            this.dead = true;
            return;
        }
        if (typeof FX !== 'undefined' && Math.random() < dt * 14) {
            FX.burst(this.x, this.y, [OwlCfg.belly], 1, 14, 0.4, { kind: 'smoke', size: 3 });
        }
    }

    draw(ctx, camera) {
        const p = camera.worldToScreen(this.x, this.y);
        const sp = Math.hypot(this.vx, this.vy) || 1;
        const a = Math.atan2(this.vy / sp, this.vx / sp);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(a + Math.sin(Art.time * 9 + this.seed) * 0.07);
        OwlArt.feather(ctx, 20, C_OWL_BROWN, { color: OwlCfg.shaft, width: 4.4, lw: 1.15, tip: true });
        ctx.restore();
    }
}

// ══════════════════════════════════════════
// ── Dicke Bücher (Wurf des Uhu) ──
// ══════════════════════════════════════════

// Drehen sich beim Flug, platzen am Rand mit flatternden Seiten. Wieder nur Schaden, kein Zustand.
class ThrownBook extends Projectile {
    constructor(x, y, angle, speed, damage) {
        const sp = speed || 138;
        super(x, y, Math.cos(angle) * sp, Math.sin(angle) * sp, damage || 1, 'enemy', 140);
        this.radius = 9;
        this.lifetime = 3.1;
        this.seed = Math.random() * 10;
        this.spin = randRange(6, 9) * (Math.random() < 0.5 ? -1 : 1);
    }

    update(dt, world) {
        const warTot = this.dead;
        super.update(dt, world);
        if (this.dead) {
            if (!warTot) OwlArt.bookFx(this.x, this.y);
            return;
        }
        const player = typeof Game !== 'undefined' ? Game.player : null;
        if (player && !player.dead && !player.dodging) {
            const cx = player.x + player.w / 2, cy = player.y + player.h / 2;
            if (Math.hypot(this.x - cx, this.y - cy) < this.radius + player.w / 2) {
                LateWorldArt.hurt(player, this.damage, Math.atan2(this.vy, this.vx), 150);
                OwlArt.bookFx(this.x, this.y);
                this.dead = true;
                return;
            }
        }
        for (const c of OwlArt.companions()) {
            const w = c.w || 20, h = c.h || 20;
            if (Math.hypot(this.x - (c.x + w / 2), this.y - (c.y + h / 2)) >= this.radius + Math.max(w, h) / 2) continue;
            OwlArt.hitCompanion(c, this.damage);
            OwlArt.bookFx(this.x, this.y);
            this.dead = true;
            return;
        }
    }

    draw(ctx, camera) {
        const p = camera.worldToScreen(this.x, this.y);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(this.age * this.spin);
        OwlArt.book(ctx, 18, 14, { rot: 0.2, lw: 1.2 });
        ctx.restore();
        Art.glow(ctx, p.x, p.y, 15, OwlCfg.bookGold, 0.22);
    }
}

// ══════════════════════════════════════════
// ── Normale Eule ──
// ══════════════════════════════════════════

// Schwebt, hält 60–150 Einheiten Abstand und schießt Federpfeile (braune Turmeule).
// Die graublaue Schleicheule dreht erst den Kopf ganz herum („Schuhu“), wird lautlos durchscheinend,
// schleicht sich hinter das Ziel und schlägt im Sturzflug auf einem vorher sichtbaren Kreis ein.
// Schlüsselträger ist die weisse Schneeeule mit goldener Brille.
class Owl extends Enemy {
    constructor(x, y) {
        super(x, y, 28, 30);
        this.hp = 7;
        this.maxHp = 7;
        this.speed = randRange(52, 62);
        this.damage = 1;
        this.contactDamage = true;
        this.phasesThroughWalls = false;
        this.flying = true;
        this.shadow = { rx: 12, ry: 5, dy: 15, alpha: 0.26 };
        this.fxColor = OwlCfg.feather;
        this.seed = Math.random() * 10;
        this.detectionRange = 260;
        this.face = Math.random() < 0.5 ? 1 : -1;
        this.look = { x: 0, y: 0.1 };
        this.state = 'idle';
        this.stateT = 0;
        this.stateDur = 0;
        this.cool = randRange(0.8, 1.9);
        this.step = 0;
        this.moving = false;
        this.silent = Math.random() < 0.45;      // Schleicheule (Kopf ganz herum, Sturzflug)
        this.snow = false;                       // Schneeeule (Schlüsselträger)
        this.aim = null;                         // { x, y } angesagter Einschlag
        this.diveHit = [];
        this.ghost = 1;
        this.headTurn = 0;
        this._keyInit = false;
        this._engaged = false;
        this._ghostT = 0;
    }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    _colors() { return this.snow ? C_OWL_SNOW : this.silent ? C_OWL_DUSK : C_OWL_BROWN; }

    _R() { return this.snow ? 30 : 26; }

    // Wo der Federpfeil herkommt (Schnabelhöhe)
    _muzzle() { return { x: this.centerX() + this.face * 8, y: this.y + 5 }; }

    update(dt, world, player, enemies, projectiles) {
        this.baseUpdate(dt, world);
        if (this.dead) return;
        if (this.isKeyGhost && !this._keyInit) {
            // Schlüsselträger (Flag setzt main.js nach dem Erzeugen): Schneeeule mit Brille, zäher
            this._keyInit = true;
            this.snow = true;
            this.silent = false;
            this.hp = this.maxHp = 10;
            this.speed = randRange(60, 68);
            this.fxColor = OwlCfg.snow;
        }
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        this.moving = false;
        const still = this.state === 'aim' || this.state === 'shoot' || this.state === 'turn';
        if (!still) {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 7);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 7);
            if (Math.abs(dx) > 5) this.face = dx > 0 ? 1 : -1;
        }
        if (!this._engaged && !player.dead && dist < this.detectionRange) {
            this._engaged = true;
            this._set('threat', 0.6);
        }
        // Kein Berührungsschaden, während sie lautlos schleicht oder im Sturzflugfliegt
        this.contactDamage = !(this.state === 'sneak' || this.state === 'turn' || this.state === 'swoop');
        this.stateT -= dt;
        switch (this.state) {
            case 'threat':
                if (this.stateT <= 0) this._set('idle', 0);
                break;
            case 'aim':
                if (this.stateT <= 0) {
                    this._shoot(projectiles);
                    this._set('shoot', 0.22);
                }
                break;
            case 'shoot':
                if (this.stateT <= 0) this._set('hop', 0.3);
                break;
            case 'hop':
                this._hop(dt, world, dx, dy, dist);
                if (this.stateT <= 0) this._set('idle', 0);
                break;
            case 'turn':
                this.headTurn = this._k();
                if (this.stateT <= 0) {
                    this._ghostT = 0;
                    this._set('sneak', 1.05);
                }
                break;
            case 'sneak': {
                this.ghost += (0.22 - this.ghost) * Math.min(1, dt * 5);
                this.headTurn = 1;
                // hinter das Ziel schleichen: gegenüber seiner Blickrichtung
                const away = this._flankPoint(player);
                const ax = away.x - mx, ay = away.y - my;
                const ad = Math.hypot(ax, ay) || 1;
                Kit915.rush(this, (ax / ad) * this.speed * 1.5 * dt, (ay / ad) * this.speed * 1.5 * dt, world);
                this.moving = true;
                this.step += dt * 7;
                this.face = ax > 0 ? 1 : -1;
                if (ad < 40 || this.stateT <= 0) {
                    this.aim = { x: player.x + player.w / 2, y: player.y + player.h / 2 };
                    this.diveHit = [];
                    this._set('diveAim', 0.72);
                }
                break;
            }
            case 'diveAim':
                // das Ziel ist entwischt? neuer Kreis, aber erst wenn der alte leer ist
                if (this.stateT < this.stateDur * 0.45) {
                    this.aim = { x: player.x + player.w / 2, y: player.y + player.h / 2 };
                }
                if (this.stateT <= 0) {
                    const a = Math.atan2(this.aim.y - my, this.aim.x - mx);
                    this.diveAngle = a;
                    this._set('swoop', 0.62);
                    OwlArt.shake(2, 0.1);
                }
                break;
            case 'swoop': {
                const sp = 300;
                const st = Kit915.rush(this, Math.cos(this.diveAngle) * sp * dt, Math.sin(this.diveAngle) * sp * dt, world);
                this.moving = true;
                OwlArt.areaHit(this.centerX(), this.centerY(), 22, this.damage, 190, this.diveHit, 0);
                if (typeof FX !== 'undefined' && Math.random() < dt * 26) {
                    FX.burst(this.centerX(), this.centerY(), [OwlCfg.belly, '#ffffff'], 1, 30, 0.4, { kind: 'smoke', size: 4 });
                }
                if (st || this.stateT <= 0) {
                    OwlArt.burst(this.centerX(), this.centerY(), [OwlCfg.belly, OwlCfg.feather, '#ffffff'], 9, 120, 0.45, { kind: 'smoke', size: 5 });
                    this._set('settle', 0.5);
                }
                break;
            }
            case 'settle':
                this.ghost += (1 - this.ghost) * Math.min(1, dt * 4);
                this.headTurn += (0 - this.headTurn) * Math.min(1, dt * 5);
                if (this.stateT <= 0) {
                    this.ghost = 1;
                    this.headTurn = 0;
                    this.cool = this.silent ? randRange(2.2, 3) : randRange(1.2, 1.9);
                    this._set('idle', 0);
                }
                break;
            default: this._idle(dt, world, player, dist, dx, dy);
        }
    }

    // Punkt hinter dem Ziel (von der Eule aus gesehen die abgewandte Seite)
    _flankPoint(player) {
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const a = Math.atan2(py - my, px - mx);
        for (const d of [46, 34, 24]) {
            const x = px + Math.cos(a) * d, y = py + Math.sin(a) * d;
            if (OwlArt.free(typeof Game !== 'undefined' ? Game.world : null, x, y, 14)) return { x, y };
        }
        return { x: px, y: py };
    }

    // Schweben, Abstand halten, dann Ansatz
    _idle(dt, world, player, dist, dx, dy) {
        this.headTurn += (0 - this.headTurn) * Math.min(1, dt * 6);
        this.ghost += (1 - this.ghost) * Math.min(1, dt * 6);
        if (player.dead) {
            this.step += dt * 2;
            Kit915.rush(this, Math.sin(this.step) * this.speed * 0.3 * dt, Math.cos(this.step * 0.7) * this.speed * 0.3 * dt, world);
            return;
        }
        this.cool -= dt;
        let vx = 0, vy = 0;
        if (dist > 120) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 58) { vx = -dx / dist; vy = -dy / dist; }
        else { vx = (-dy / dist) * (this.seed > 5 ? 1 : -1); vy = (dx / dist) * (this.seed > 5 ? 1 : -1); }
        vx += Math.sin(this.step * 1.6) * 0.3;
        vy += Math.cos(this.step * 1.3) * 0.25;
        Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
        this.moving = true;
        this.step += dt * 5.4;
        if (this.cool > 0 || dist > 230) return;
        if (this.silent) {
            // Kopf einmal ganz herum, dabei das kurze „Schuhu“
            this._set('turn', 0.95);
            return;
        }
        const near = OwlArt.nearTarget(player, this.centerX(), this.centerY(), 220);
        this.aim = near ? { x: near.t.x, y: near.t.y }
            : { x: this.centerX() + (dx > 0 ? 24 : -24), y: this.centerY() + (dy > 0 ? 14 : -14) };
        if (Math.abs(this.aim.x - this.centerX()) > 3) this.face = this.aim.x > this.centerX() ? 1 : -1;
        this._set('aim', 0.6);
    }

    // Kurzes Zurückfedern nach dem Schuss (Flügel schlagen)
    _hop(dt, world, dx, dy, dist) {
        Kit915.rush(this, (-dx / dist) * this.speed * 0.9 * dt, (-dy / dist) * this.speed * 0.9 * dt - 14 * dt, world);
        this.moving = true;
        this.step += dt * 9;
    }

    _shoot(projectiles) {
        const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
        if (!list || list.length > OWL_FEATHER_CAP) { this.cool = 0.4; return; }
        const m = this._muzzle();
        const a = this.aim ? Math.atan2(this.aim.y - m.y, this.aim.x - m.x) : (this.face > 0 ? 0 : Math.PI);
        OwlArt.burst(m.x, m.y, [OwlCfg.shaft, OwlCfg.belly, '#ffffff'], 6, 95, 0.32, { kind: 'spark' });
        OwlArt.shake(1.4, 0.08);
        list.push(new FeatherArrow(m.x + Math.cos(a) * 10, m.y + Math.sin(a) * 10, a, this.snow ? 186 : 168, 1));
        this.cool = this.snow ? randRange(1.15, 1.7) : randRange(1.5, 2.2);
    }

    // Ansagen am Boden: Schussbahn, Landekreis des Sturzflugs – unter allen Figuren
    drawUnder(ctx, camera) {
        if (this.dead) return;
        const st = this.state;
        const k = this._k();
        if (st === 'aim' || st === 'shoot') {
            if (!this.aim) return;
            const m = this._muzzle();
            const a = Math.atan2(this.aim.y - m.y, this.aim.x - m.x);
            const s = camera.worldToScreen(m.x, m.y);
            LateWorldArt.lane(ctx, s.x, s.y, a, Math.min(210, Math.hypot(this.aim.x - m.x, this.aim.y - m.y)), 13,
                st === 'shoot' ? 1 : k, OwlCfg.warn);
            if (st === 'aim') LateWorldArt.chevrons(ctx, s.x, s.y, a, k, OwlCfg.warn);
            return;
        }
        if (st === 'turn' || st === 'sneak') {
            // die einzige Warnung vor dem lautlosen Sturzflug: das kurze „Schuhu“
            const p = camera.worldToScreen(this.centerX(), this.y - 26);
            const a = st === 'turn' ? clamp(this._k() * 2, 0, 1) * clamp(2 - this._k() * 2, 0, 1) : clamp(1.4 - this._k() * 1.6, 0, 1);
            if (a > 0.02) {
                const prev = ctx.globalAlpha;
                ctx.globalAlpha = prev * a;
                Art.text(ctx, 'Schuhu!', p.x, p.y - (1 - a) * 8, { size: 13, color: OwlCfg.moon, outline: 'rgba(10,14,40,0.9)' });
                ctx.globalAlpha = prev;
            }
            return;
        }
        if (st === 'diveAim' || st === 'swoop') {
            if (!this.aim) return;
            const p = camera.worldToScreen(this.aim.x, this.aim.y);
            LateWorldArt.warn(ctx, p.x, p.y, this._R(), st === 'swoop' ? 1 : k, OwlCfg.warn);
            if (st === 'diveAim') {
                const s = camera.worldToScreen(this.centerX(), this.centerY());
                const a = Math.atan2(this.aim.y - this.centerY(), this.aim.x - this.centerX());
                LateWorldArt.lane(ctx, s.x, s.y, a, Math.min(200, Math.hypot(this.aim.x - this.centerX(), this.aim.y - this.centerY())), 15, k, OwlCfg.warn);
            }
        }
    }

    draw(ctx, camera) {
        const pos = camera.worldToScreen(this.x, this.y);
        const cx = pos.x + this.w / 2;
        const foot = pos.y + this.h;
        ctx.save();
        if (this.ghost < 1) ctx.globalAlpha *= this.ghost;
        if (this.dead) {
            if (LateWorldArt.deathPop(ctx, this, cx, foot - 14)) {
                ctx.translate(cx, foot);
                this._body(ctx, true);
            }
            ctx.restore();
            return;
        }
        ctx.translate(cx, foot);
        this._body(ctx, false);
        ctx.restore();
        if (this.isKeyGhost) LateWorldArt.keyBadge(ctx, cx, pos.y - 17 + Math.sin(Art.time * 3 + this.seed) * 2);
    }

    // Eule mit Fußpunkt (0, 0); Zeichnung in OwlArt.figure
    _body(ctx, dead) {
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const c = this._colors();
        const k = this._k();
        const tired = !dead && this.hp <= this.maxHp / 2;
        const flyState = st === 'idle' || st === 'sneak' || st === 'hop' || st === 'settle' || st === 'threat';
        const fly = dead ? 0 : flyState ? 0.6 + 0.4 * Math.abs(Math.sin(t * 3.4)) : 0.16;
        const flapPhase = t * 7.4 + this.seed;
        const spread = (st === 'aim' || st === 'shoot' || st === 'swoop') ? 0.55 + (st === 'swoop' ? 0.45 : k * 0.3)
            : st === 'threat' ? 0.4 : st === 'hop' ? 0.5 : 0.05;
        const bob = dead ? -1 : (flyState ? Math.sin(t * 3.1) * 1.1 : Math.sin(t * 2.1) * 0.5)
            + (st === 'aim' ? k * 1.8 : 0) - (st === 'swoop' ? 3 : 0);
        ctx.save();
        if (st === 'swoop') {
            ctx.rotate(Math.sin(t * 22) * 0.05 + (this.diveAngle || 0) * 0.25 * this.face);
        }
        ctx.scale(this.face, 1);
        if (this.isKeyGhost && !dead) Art.glow(ctx, 0, -18, 26, OwlCfg.gold, 0.3 + 0.1 * Math.sin(t * 3));
        const mood = dead ? 'dead' : (st === 'aim' || st === 'shoot' || st === 'swoop' || st === 'diveAim') ? 'aim'
            : st === 'threat' ? 'open' : tired ? 'tired' : 'calm';
        OwlArt.figure(ctx, {
            c, lw: 1.25, t, bob, fly, flapPhase, spread, mood,
            turn: dead ? 0 : this.headTurn,
            glasses: this.snow,
            look: { x: this.look.x * this.face, y: this.look.y },
            sway: Math.sin(t * 1.7) * 0.5,
        });
        ctx.restore();
        if (st === 'sneak') {
            // lautlos: ein Hauch Federn, der hinter ihr herweht
            Art.sparkle(ctx, -10 * this.face, -20 + Math.sin(t * 4) * 3, 2.4, OwlCfg.moon, 0.5);
        }
    }
}

// ══════════════════════════════════════════
// ── Boss Welt 64: UHU DER WEISE (Endgegner des Eulenturms) ──
// ══════════════════════════════════════════

// Riesiger Uhu mit Federohren, goldener Brille und dickem Buch, 148 LP (vor der zentralen
// Hochrechnung in js/main.js – dieselbe Größenordnung wie die Welten 54 bis 57). Bleibt im
// Boss-Raum (Turmspitze unter dem Mondfenster). Ablauf Phase 1:
//   Drohen → Feder-Hagel (Fächer) → Bücherwurf → Hypnoseblick → Sturzflug → Verschnaufpause …
//   Hypnoseblick klebt 1,5 Sekunden (player.slime) – nur wer im angesagten Feld steht.
// Phase 2 (halbe LP): schneller, der Hagel wird breiter, die Bücher kommen von zwei Seiten.
// Bei wenig Leben wird er nach großen Angriffen schwindelig (Sterne, kurz wehrlos).
class BossGreatOwl extends Enemy {
    constructor(x, y) {
        super(x, y, 88, 78);
        this.hp = 148;
        this.maxHp = 148;
        this.speed = 30;
        this.damage = 2;
        this.isBoss = true;
        this.contactDamage = false;      // Schaden macht nur, was angesagt ist
        this.phasesThroughWalls = false;
        this.flying = true;
        this.shadow = { rx: 40, ry: 13, dy: 36, alpha: 0.3 };
        this.fxColor = OwlCfg.bossFeather;
        this.seed = Math.random() * 10;
        this.face = 1;
        this.look = { x: 0, y: 0.15 };
        this.phase = 1;
        this.state = 'intro';
        this.stateT = 2;
        this.stateDur = 2;
        this.seq = 0;
        this.cool = 0.7;
        this.step = 0;
        this.moving = false;
        this.angry = 0;
        this.bigHits = 0;
        // Feder-Hagel
        this.fanA = 0;
        this.fanN = 5;
        this.fanLeft = 0;
        this.fanT = 0;
        // Bücherwurf
        this.books = [];                 // [{x, y, a, done}]
        this.bookT = 0;
        this.bookNext = 0;
        // Hypnoseblick
        this.hypnoA = 0;
        // Sturzflug
        this.diveA = 0;
        this.diveLen = 200;
        this.diveHit = [];
        this.headTurn = 0;
    }

    static room(world) { return OwlArt.room(world); }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    _muzzle() { return { x: this.centerX() + this.face * 22, y: this.y + 12 }; }

    // Augen (Ursprung des Hypnosefelds)
    _eyes() { return { x: this.centerX() + this.face * 14, y: this.y + 8 }; }

    _fanCount() { return this.phase === 2 ? 9 : 5; }

    update(dt, world, player, enemies, projectiles) {
        this.baseUpdate(dt, world);
        if (this.dead) return;
        this.angry += ((this.phase === 2 ? 1 : 0) - this.angry) * Math.min(1, dt * 3);
        const mx = this.centerX(), my = this.centerY();
        const tx = player.x + player.w / 2, ty = player.y + player.h / 2;
        const dx = tx - mx, dy = ty - my;
        const dist = Math.hypot(dx, dy) || 1;
        if (this.phase === 1 && this.hp <= this.maxHp * 0.5) {
            this.phase = 2;
            this.speed = 44;
            this.bigHits = 0;
            OwlArt.burst(mx, my - 26, [OwlCfg.hypno, '#ffffff', OwlCfg.bookGold], 26, 210, 0.7, { kind: 'star' });
            OwlArt.ring(mx, my, OwlCfg.hypno, 108, 0.6, 6);
            OwlArt.shake(8, 0.45);
        }
        const still = this.state === 'intro' || this.state === 'dizzy' || this.state === 'hypnoWarn'
            || this.state === 'hailWind' || this.state === 'hailFire';
        if (!still) {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 6);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 6);
            if (this.state !== 'hailWind' && this.state !== 'bookWind' && Math.abs(dx) > 12) this.face = dx > 0 ? 1 : -1;
        }
        this.headTurn += (0 - this.headTurn) * Math.min(1, dt * 5);
        this.stateT -= dt;
        switch (this.state) {
            case 'intro':
                if (this.stateT <= 0) this._set('walk', 0);
                break;
            case 'walk': this._walk(dt, world, player, dist, dx, dy); break;
            case 'hailWind':
                if (this.stateT > this.stateDur * 0.3) {
                    const near = OwlArt.nearTarget(player, mx, my, 520);
                    if (near) {
                        this.fanA = Math.atan2(near.t.y - this._muzzle().y, near.t.x - this._muzzle().x);
                        if (Math.abs(Math.cos(this.fanA)) > 0.2) this.face = Math.cos(this.fanA) > 0 ? 1 : -1;
                    }
                }
                if (this.stateT <= 0) {
                    this.fanN = this._fanCount();
                    this.fanLeft = this._fanTotal();
                    this.fanT = 0;
                    this._set('hailFire', this.phase === 2 ? 1 : 0.45);
                }
                break;
            case 'hailFire': this._hail(dt, projectiles); break;
            case 'bookWind':
                if (!this.books.length) this._aimBooks(player);
                if (this.stateT <= 0) {
                    this.bookT = 0;
                    this.bookNext = 0;
                    this._set('bookThrow', 0.32 + this.books.length * 0.12);
                }
                break;
            case 'bookThrow': this._throwBooks(dt, projectiles); break;
            case 'hypnoWarn':
                if (this.stateT > this.stateDur * 0.35) {
                    const near = OwlArt.nearTarget(player, mx, my, 320);
                    const e0 = this._eyes();
                    this.hypnoA = near ? Math.atan2(near.t.y - e0.y, near.t.x - e0.x) : Math.atan2(dy, dx);
                    if (Math.abs(Math.cos(this.hypnoA)) > 0.2) this.face = Math.cos(this.hypnoA) > 0 ? 1 : -1;
                }
                if (this.stateT <= 0) {
                    this._hypnoStrike(player);
                    this._set('hypno', 0.42);
                }
                break;
            case 'hypno':
                if (this.stateT <= 0) this._afterBig();
                break;
            case 'diveWind':
                if (this.stateT > this.stateDur * 0.4) {
                    const near = OwlArt.nearTarget(player, mx, my, 620);
                    this.diveA = near ? Math.atan2(near.t.y - my, near.t.x - mx) : Math.atan2(dy, dx);
                    this.face = Math.cos(this.diveA) > 0 ? 1 : -1;
                    this.diveLen = Kit915.laneLength(this, Math.cos(this.diveA), Math.sin(this.diveA), world, 330);
                }
                if (this.stateT <= 0) {
                    this.diveHit = [];
                    this._set('swoop', 2);
                    OwlArt.shake(4, 0.16);
                }
                break;
            case 'swoop': this._swoop(dt, world); break;
            case 'land':
                if (this.stateT <= 0) this._afterBig();
                break;
            case 'dizzy':
                if (this.stateT <= 0) {
                    this.cool = this.phase === 2 ? 0.4 : 0.75;
                    this._set('walk', 0);
                }
                break;
            default:                // pant
                if (this.stateT <= 0) this._set('walk', 0);
        }
        OwlArt.clampToRoom(this, world);
    }

    // ── Schweben im Raum, dann nächster großer Angriff ──
    _walk(dt, world, player, dist, dx, dy) {
        this.moving = !player.dead;
        if (player.dead) { this.step += dt * 1.8; return; }
        this.step += dt * 5;
        let vx = 0, vy = 0;
        if (dist > 150) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 78) { vx = -dx / dist; vy = -dy / dist; }
        else { vx = (-dy / dist) * (this.seed > 5 ? 1 : -1); vy = (dx / dist) * (this.seed > 5 ? 1 : -1); }
        vy += Math.sin(this.step * 1.4) * 0.3;
        Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
        if (this.moving && Math.random() < dt * 5) {
            OwlArt.burst(this.centerX() - vx * 22, this.y + this.h - 4, [OwlCfg.bossBelly], 1, 24, 0.5, { kind: 'smoke', size: 4 });
        }
        this.cool -= dt;
        if (this.cool > 0) return;
        const cyc = this.phase === 2 ? BossGreatOwl.CYCLE2 : BossGreatOwl.CYCLE1;
        let what = cyc[this.seq % cyc.length];
        this.seq++;
        if (what === 'dive' && dist < 90) what = 'hail';        // quer durch die Arena reicht von nah nicht
        if (what === 'hail') this._startHail();
        else if (what === 'books') this._startBooks(player);
        else if (what === 'hypno') this._startHypno();
        else if (what === 'dive') this._startDive();
        else this.cool = this.phase === 2 ? 0.4 : 0.85;         // bewusste Verschnaufpause
    }

    _fanTotal() { return this.phase === 2 ? 2 : 1; }

    // Versatz der noch ausstehenden Faelcher-Wellen (Nummern wie im Wurf)
    _fanOffsets(von) {
        const out = [];
        for (let w = von; w < this._fanTotal(); w++) out.push(w === 1 ? OWL_HAIL2_OFF : 0);
        return out;
    }

    // ── a) Feder-Hagel: Fächer aus Federpfeilen, jede Bahn vorher sichtbar ──
    _startHail() {
        this.fanLeft = 0;
        this.fanN = this._fanCount();
        this._set('hailWind', this.phase === 2 ? 0.86 : 1);
    }

    _hail(dt, projectiles) {
        this.fanT -= dt;
        if (this.fanT <= 0 && this.fanLeft > 0) {
            this.fanLeft--;
            this.fanT = 0.34;
            this._fireHail(projectiles);
        }
        if (this.stateT <= 0 || (this.fanLeft === 0 && this.fanT <= 0)) this._afterBig();
    }

    _fireHail(projectiles) {
        const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
        const m = this._muzzle();
        const step = 0.21;
        OwlArt.burst(m.x, m.y, [OwlCfg.shaft, OwlCfg.belly, '#ffffff'], 11, 140, 0.38, { kind: 'spark' });
        OwlArt.shake(2.8, 0.14);
        if (!list) return;
        for (let i = 0; i < this.fanN; i++) {
            if (list.length > OWL_FEATHER_CAP) break;
            const off = (this._fanTotal() - this.fanLeft - 1) === 1 ? OWL_HAIL2_OFF : 0;
            const a = this.fanA + off + (i - (this.fanN - 1) / 2) * step;
            list.push(new FeatherArrow(m.x + Math.cos(a) * 12, m.y + Math.sin(a) * 12, a, randRange(150, 176), 1));
        }
    }

    // ── b) Bücherwurf: drei dicke Bücher auf drei angesagte Bahnen ──
    _startBooks(player) {
        this.books = [];
        this._set('bookWind', this.phase === 2 ? 0.7 : 0.88);
    }

    _aimBooks(player) {
        const e0 = this._muzzle();
        const pts = OwlArt.targets(player)
            .map(t => ({ t, d: Math.hypot(t.x - e0.x, t.y - e0.y) }))
            .sort((a, b) => a.d - b.d)
            .slice(0, 3)
            .map(o => ({ x: o.t.x, y: o.t.y }));
        const need = this.phase === 2 ? 4 : 3;
        while (pts.length < need) {
            const base = pts.length ? { x: pts[0].x, y: pts[0].y } : { x: e0.x + this.face * 60, y: e0.y + 10 };
            const a = this.face > 0 ? -0.5 + pts.length * 0.5 : Math.PI + 0.5 - pts.length * 0.5;
            pts.push({ x: base.x + Math.cos(a) * 52, y: base.y + Math.sin(a) * 40 });
        }
        this.books = pts.map(p => ({ x: p.x, y: p.y, a: Math.atan2(p.y - e0.y, p.x - e0.x), done: false }));
    }

    _throwBooks(dt, projectiles) {
        this.bookT += dt;
        const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
        while (this.bookNext < this.books.length && this.bookT >= this.bookNext * 0.13) {
            const b = this.books[this.bookNext];
            this.bookNext++;
            if (!b || b.done) continue;
            b.done = true;
            const m = this._muzzle();
            if (list) list.push(new ThrownBook(m.x + Math.cos(b.a) * 12, m.y + Math.sin(b.a) * 12, b.a, randRange(132, 152), 1));
            OwlArt.burst(m.x, m.y, [OwlCfg.bookPages, OwlCfg.bookGold], 5, 90, 0.34, { kind: 'spark' });
            OwlArt.shake(2, 0.1);
        }
        if (this.stateT <= 0) {
            this.books = [];
            this._afterBig();
        }
    }

    // ── c) Hypnoseblick: Augen leuchten erst, dann klebt das Feld 1,5 Sekunden ──
    _startHypno() {
        this._set('hypnoWarn', this.phase === 2 ? 1 : 1.25);
    }

    _hypnoStrike(player) {
        const e0 = this._eyes();
        const half = 0.42;
        const len = 190;
        OwlArt.burst(e0.x, e0.y, [OwlCfg.hypno, OwlCfg.hypnoLight, '#ffffff'], 12, 150, 0.45, { kind: 'spark' });
        OwlArt.ring(e0.x, e0.y, OwlCfg.hypno, 46, 0.32, 3.4);
        let getroffen = 0;
        for (const t of OwlArt.targets(player)) {
            if (t.ref.dead || t.ref.koTimer > 0) continue;
            const d = Math.hypot(t.x - e0.x, t.y - e0.y);
            if (d > len + Math.max(t.w, t.h) / 2) continue;
            let da = Math.atan2(t.y - e0.y, t.x - e0.x) - this.hypnoA;
            while (da > Math.PI) da -= TAU;
            while (da < -Math.PI) da += TAU;
            if (Math.abs(da) > half) continue;
            getroffen++;
            if (t.isPlayer) t.ref.slime(OWL_HYPNO_STICK);
            else { if (t.ref.slime(OWL_HYPNO_STICK)) this.hitCompanionStick(t.ref); }
        }
        if (getroffen) OwlArt.shake(3, 0.12);
    }

    // Beim Hypnoseblick zieht der Blick kein Leben ab – die Freunde kleben nur
    hitCompanionStick(c) {
        OwlArt.burst(c.x + (c.w || 20) / 2, c.y + (c.h || 20) / 2, [OwlCfg.hypno, OwlCfg.hypnoLight], 7, 70, 0.5, { kind: 'star' });
    }

    // ── d) Sturzflug quer durch die Arena ──
    _startDive() {
        this.diveHit = [];
        this._set('diveWind', 0.9);
    }

    _swoop(dt, world) {
        const sp = 165;
        const hitWall = Kit915.rush(this, Math.cos(this.diveA) * sp * dt, Math.sin(this.diveA) * sp * dt, world);
        this.moving = true;
        OwlArt.areaHit(this.centerX(), this.centerY(), 34, this.damage, 240, this.diveHit, 0);
        if (typeof FX !== 'undefined' && Math.random() < dt * 30) {
            FX.burst(this.centerX() - Math.cos(this.diveA) * 26, this.centerY() - Math.sin(this.diveA) * 26,
                [OwlCfg.bossBelly, '#ffffff'], 1, 34, 0.45, { kind: 'smoke', size: 5 });
        }
        if (this.stateT <= 0 || hitWall) {
            OwlArt.burst(this.centerX(), this.centerY() + 20, [OwlCfg.bossBelly, OwlCfg.bossFeather, '#ffffff'], 12, 130, 0.5, { kind: 'smoke', size: 6 });
            OwlArt.shake(4.4, 0.18);
            this._set('land', 0.6);
        }
    }

    // Nach großen Angriffen: Verschnaufpause – und bei wenig Leben wird er schwindelig.
    _afterBig() {
        this.bigHits++;
        const low = this.hp <= this.maxHp * 0.35;
        if (low) {
            this._set('dizzy', this.hp <= this.maxHp * 0.2 ? 2.3 : 1.8);
            OwlArt.burst(this.centerX(), this.y + 4, ['#ffe35a', '#ffffff'], 13, 100, 0.5, { kind: 'star' });
            return;
        }
        if (this.phase === 2 && this.bigHits % 2 === 0) {
            this._set('dizzy', 1.4);
            OwlArt.burst(this.centerX(), this.y + 4, ['#ffe35a', '#ffffff'], 10, 90, 0.45, { kind: 'star' });
            return;
        }
        this.cool = this.phase === 2 ? 0.45 : 0.85;
        this._set('pant', this.cool + 0.4);
    }

    // Ansagen: Hagelbahnen, Buchbahnen, Hypnosefeld, Sturzflugbahn – immer unter allen Figuren
    drawUnder(ctx, camera) {
        if (this.dead) return;
        const st = this.state;
        const k = this._k();
        if (st === 'hailWind' || st === 'hailFire') {
            const m = this._muzzle();
            const p = camera.worldToScreen(m.x, m.y);
            const step = 0.21;
            const offs = this._fanOffsets(st === 'hailFire' ? this._fanTotal() - this.fanLeft : 0);
            for (const a0 of offs) {
                for (let i = 0; i < this.fanN; i++) {
                    LateWorldArt.lane(ctx, p.x, p.y, this.fanA + a0 + (i - (this.fanN - 1) / 2) * step, 200, 15,
                        st === 'hailFire' ? 1 : k, OwlCfg.warn);
                }
            }
            if (st === 'hailWind') Art.ring(ctx, p.x, p.y, 20 + 13 * k, OwlCfg.feather, 2.4, 0.3 + 0.3 * k);
            return;
        }
        if (st === 'bookWind' || st === 'bookThrow') {
            const m = this._muzzle();
            const p = camera.worldToScreen(m.x, m.y);
            for (const b of this.books) {
                if (st === 'bookWind') {
                    LateWorldArt.lane(ctx, p.x, p.y, b.a, Math.min(250, Math.hypot(b.x - m.x, b.y - m.y)), 22, k, OwlCfg.warnBook);
                } else if (!b.done) {
                    const bp = camera.worldToScreen(b.x, b.y);
                    LateWorldArt.warn(ctx, bp.x, bp.y, 22, 1, OwlCfg.warnBook);
                }
            }
            return;
        }
        if (st === 'hypnoWarn' || st === 'hypno') {
            const e0 = this._eyes();
            const p = camera.worldToScreen(e0.x, e0.y);
            OwlArt.hypnoCone(ctx, p.x, p.y, this.hypnoA, 0.42, 190, st === 'hypno' ? 1 : k, OwlCfg.hypno);
            if (st === 'hypnoWarn') Art.ring(ctx, p.x, p.y, 12 + 10 * k, OwlCfg.hypnoLight, 2.2, 0.4 + 0.3 * k);
            return;
        }
        if (st === 'diveWind' || st === 'swoop') {
            const p = camera.worldToScreen(this.centerX(), this.centerY());
            LateWorldArt.lane(ctx, p.x, p.y, this.diveA, this.diveLen, 44, st === 'swoop' ? 1 : k, OwlCfg.warn);
            if (st === 'diveWind') {
                const t = camera.worldToScreen(this.centerX() + Math.cos(this.diveA) * this.diveLen,
                    this.centerY() + Math.sin(this.diveA) * this.diveLen);
                LateWorldArt.warn(ctx, t.x, t.y, 34, k, OwlCfg.warn);
            }
        }
    }

    draw(ctx, camera) {
        const pos = camera.worldToScreen(this.x, this.y);
        const cx = pos.x + this.w / 2;
        const foot = pos.y + this.h;
        ctx.save();
        if (this.dead) {
            LateWorldArt.bossDeath(ctx, this, cx, foot - 30);
            ctx.translate(cx, foot);
            this._body(ctx, true);
            ctx.restore();
            return;
        }
        ctx.translate(cx, foot);
        this._body(ctx, false);
        ctx.restore();
    }

    // Uhu: dieselbe Figur wie die kleinen Eulen, 2,35-mal so groß, mit Federohren, Brille und
    // dickem Buch; Phase 2 mit violettem Schimmer und aufgeschlagenem Buch.
    _body(ctx, dead) {
        const S = 2.35;
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const p2 = this.phase === 2;
        const k = this._k();
        const dizzy = st === 'dizzy';
        const rest = st === 'pant';
        const intro = st === 'intro';
        const hailWind = st === 'hailWind' ? k : 0;
        const hailFire = st === 'hailFire';
        const bookWind = st === 'bookWind' ? k : 0;
        const bookThrow = st === 'bookThrow';
        const hypnoWarn = st === 'hypnoWarn' ? k : 0;
        const hypno = st === 'hypno';
        const diveWind = st === 'diveWind' ? k : 0;
        const swoop = st === 'swoop';
        const wind = Math.max(hailWind, bookWind, hypnoWarn, diveWind);
        const flyState = st === 'walk' || intro || rest || dizzy;
        const fly = dead ? 0 : flyState ? 0.5 + 0.35 * Math.abs(Math.sin(t * 2.4)) : 0.2;
        const spread = swoop ? 1 : (hailWind || hailFire || diveWind) ? 0.6 + wind * 0.3
            : (bookWind || bookThrow) ? 0.45 : hypnoWarn ? 0.3 : flyState ? 0.18 : 0.1;
        const bob = dead ? -1 : (flyState ? Math.sin(t * 1.8) * 1.3 : Math.sin(t * 1.4) * 0.7)
            + wind * 3 - (swoop ? 4 : 0) - (rest ? 1.6 : 0);
        ctx.save();
        if (swoop) ctx.rotate(Math.sin(t * 20) * 0.04 + this.diveA * 0.22 * this.face);
        Kit915.scaleAt(ctx, 0, 0, 1 + (swoop ? 0.04 : 0), 1 - (swoop ? 0.04 : 0));
        ctx.scale(this.face * S, S);
        if (p2 && !dead) Art.glow(ctx, 0, -22, 34, OwlCfg.hypno, 0.14 * this.angry + 0.05 * Math.sin(t * 6));
        const mood = dead ? 'dead' : dizzy ? 'dizzy'
            : (hailFire || bookThrow || hypno || swoop) ? 'open'
                : (wind > 0) ? 'aim' : rest ? 'tired' : 'calm';
        OwlArt.figure(ctx, {
            c: C_BOSS_OWL, lw: 0.72, t, bob, fly, flapPhase: t * 5.6 + this.seed, spread, mood,
            turn: dead ? 0 : this.headTurn,
            tufts: true, glasses: true,
            book: 1, bookOpen: intro ? 0.9 : (bookThrow ? clamp(1 - k, 0, 1) : hypnoWarn * 0.6),
            glow: hypnoWarn > 0 || hypno ? clamp(hypnoWarn + (hypno ? 1 : 0), 0, 1) : 0,
            look: { x: this.look.x * this.face, y: this.look.y },
            sway: Math.sin(t * 1.4) * 0.6 + (dizzy ? Math.sin(t * 5) * 2.4 : 0),
        });
        ctx.restore();
        if (dizzy && !dead) LateWorldArt.dizzy(ctx, 0, -31 * S - 16, 30, 5);
        // Federn, die im Zorn vom Uhu abwärts wirbeln (Phase 2)
        if (p2 && !dead && !dizzy) {
            ctx.save();
            ctx.fillStyle = OwlCfg.bossBelly;
            for (let i = 0; i < 3; i++) {
                const q = (t * 0.7 + i / 3) % 1;
                ctx.globalAlpha = (1 - q) * 0.4;
                ctx.beginPath();
                ctx.ellipse((i - 1) * 30 + Math.sin(t * 2.4 + i) * 6, (-10 + q * 40) , 5 + q * 4, 2.6, Math.sin(t + i), 0, TAU);
                ctx.fill();
            }
            ctx.restore();
        }
    }
}

BossGreatOwl.CYCLE1 = ['hail', 'books', 'hypno', 'walk', 'dive', 'walk'];
BossGreatOwl.CYCLE2 = ['hail', 'dive', 'books', 'hypno', 'hail', 'walk'];
