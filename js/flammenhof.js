// ── Welt 67: Flammenhof (Idee von Leander, 02.12.2026) ──
// Feuerhuehner: sie picken auf einer angesagten Kreisflaeche und spucken kleine Feuerbaelle entlang
//   einer angesagten Bahn. Der Schluesseltraeger ist das goldene Feuerhuhn mit blauer Flamme auf dem
//   Kamm – etwas zaeher und schneller, sonst dasselbe Koennen.
// Boss „Glutbello“ (Riesen-Feuerhund), 148 LP vor der zentralen Hochrechnung in js/main.js,
// zwei Angriffe:
//   Feuerkugeln: mehrere grosse Kugeln auf einmal. Vorher leuchtet sein Maul auf und jede Flugbahn
//     steht schon als Warnbahn im Bild (Bahnen werden beim Ausholen festgelegt, nicht beim Feuern).
//   Feuertornado: erst fuellt sich ein Warnkreis, dann wirbelt ein Flammenwirbel los, der langsam
//     ueber das Feld wandert – wer hineinlaeuft, verliert Leben.
// Phase 2 (halbe LP): schneller, mehr Feuerkugeln, kuerzere Pausen, der Wirbel driftet zuegiger.
// Nur die Wirkungen, die Leander genannt hat: Schaden. Kein Gift, kein Schlaf, kein Langsam.
// Freunde verschwinden nie: ein tödlicher Treffer haut Juri und das Krokodil nur um (knockOut).
// Bei allen Ansagen gilt: der gezeichnete Bereich ist genau der Trefferbereich (Kreis = Abstand der
// Mittelpunkte, Bahn = halbe Breite des Trefferstreifens um die Fluglinie).
// Aussehen nach welten-entwurf.html: feuerhuhn, glutbello, flamme, feuerball, tornado.

const FlhCfg = {
    // Feuerhuhn (rot-orange)
    body: '#e8501e', head: '#ff8a3c', wing: '#b8261a', leg: '#c96a00',
    beak: '#ffc21f', wattle: '#e0262f', eye: '#fff4e0', iris: '#2a0a00',
    flame: '#ff3b1f', flameCore: '#ffd23f', flameInk: '#8a1a00',
    tail: '#ff5a1f', tailCore: '#ffd23f', tailInk: '#8a2a00',
    // Schluesseltraeger: goldenes Feuerhuhn mit blauer Flamme
    goldBody: '#f2b81a', goldHead: '#ffe07a', goldWing: '#e0a010', goldCrown: '#ffd23f',
    goldFlame: '#2f6bff', goldFlameCore: '#cfefff', goldFlameInk: '#14307a',
    goldTail: '#3aa7ff', goldTailCore: '#bfefff', goldTailInk: '#1f4fa8',
    // Glutbello: dunkler Hundekoerper mit Glutrissen, Muehle und Ohren aus Feuer
    fur: '#5a1c14', furMid: '#7a2418', furDark: '#3a0e0a', head: '#6a2016',
    crack: '#ff8a1f', crackHot: '#ffe14d', mane: '#ff5a1f', maneCore: '#ffd23f',
    ear: '#ff3b1f', earCore: '#ffe14d', maw: '#6a1e12', mawHot: '#ff5a1f', mawCore: '#fff3a8',
    tooth: '#ffffff', nose: '#1a0805', collar: '#2a2a36', spike: '#c9d1de',
    // Ansagen und Funken
    warn: '#ff4a1f', warnBall: '#ff8a1f', spark: '#ffb21f', ash: '#3a1a0a',
};

const C_FLH_RED = {
    body: FlhCfg.body, head: FlhCfg.head, wing: FlhCfg.wing, leg: FlhCfg.leg,
    beak: FlhCfg.beak, wattle: FlhCfg.wattle, iris: FlhCfg.iris, eye: FlhCfg.eye,
    flame: FlhCfg.flame, flameCore: FlhCfg.flameCore, flameInk: FlhCfg.flameInk,
    tail: FlhCfg.tail, tailCore: FlhCfg.tailCore, tailInk: FlhCfg.tailInk, crown: null,
};
const C_FLH_GOLD = {
    body: FlhCfg.goldBody, head: FlhCfg.goldHead, wing: FlhCfg.goldWing, leg: FlhCfg.leg,
    beak: FlhCfg.beak, wattle: FlhCfg.wattle, iris: FlhCfg.iris, eye: FlhCfg.eye,
    flame: FlhCfg.goldFlame, flameCore: FlhCfg.goldFlameCore, flameInk: FlhCfg.goldFlameInk,
    tail: FlhCfg.goldTail, tailCore: FlhCfg.goldTailCore, tailInk: FlhCfg.goldTailInk,
    crown: FlhCfg.goldCrown,
};

// Masse: der Entwurf in welten-entwurf.html ist in eigenen Einheiten gezeichnet (Huhn rund 110
// Einheiten hoch, Glutbello rund 280). Diese Faktoren rechnen die Zeichnung auf die Spielfigur
// (Huhn 28x26, Boss 100x84 auf 32er-Kacheln, Boss-Raum 352x288).
const FLH_CHICK_S = 0.42;
const FLH_BOSS_S = 0.36;
// Der Feuertornado: Kern (das Feuer selbst) und Treffer-/Ansageradius (der sichtbare Bodenring)
const FLH_TORN_CORE = 26;
const FLH_TORN_R = 40;
// Mindestabstand zweier Wirbeltreffer desselben Ziels (Sekunden)
const FLH_TORN_WAIT = 1;
// Halber Trefferstreifen der Geschosse: Kugelradius + Gnadenspanne. Die Warnbahn einer Ansage ist
// genau so breit, damit der angesagte Bereich der Trefferbereich ist.
const FLH_BAND_SMALL = 8 + 4;
const FLH_BAND_BIG = 14 + 6;
// Hoechstens so viele Feuerbaelle gleichzeitig unterwegs
const FLH_BALL_CAP = 44;

const FlhArt = {
    // Schaden an Mark ueber die Engine (Wackeln, Ton, roter Rand); ohne Engine (Galerie) direkt.
    hurt(player, amount, angle, force) {
        if (typeof Game !== 'undefined' && istMarkZiel(player) && typeof Game._hurtPlayer === 'function') {
            Game._hurtPlayer(amount, angle, force);
        } else if (player && player.takeDamage) {
            player.takeDamage(amount, angle, force);
        }
    },

    shake(strength, time) {
        if (typeof Game !== 'undefined' && Game.camera && Game.camera.shake) Game.camera.shake(strength, time);
    },

    burst(x, y, colors, n, speed, life, o) {
        if (typeof FX !== 'undefined') FX.burst(x, y, colors, n, speed, life, o || {});
    },

    ring(x, y, color, radius, life, width) {
        if (typeof FX !== 'undefined') FX.ring(x, y, color, radius, life, width);
    },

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
        this.burst(c.x + (c.w || 20) / 2, c.y + (c.h || 20) / 2, [FlhCfg.furDark, '#ffffff'], 9, 130, 0.42, { kind: 'star' });
    },

    // Innenraum des Boss-Raums (nur im echten Bosskampf), sonst null.
    room(world) {
        if (typeof Game === 'undefined' || !Game.bossActive || typeof Game._bossRoomRect !== 'function') return null;
        return Game._bossRoomRect();
    },

    // Figur in den Boss-Raum zwingen (Bosse verlassen den Raum nie).
    clampToRoom(e, world) {
        const r = this.room(world);
        if (!r) return;
        e.x = clamp(e.x, r.x + 2, r.x + r.w - e.w - 2);
        e.y = clamp(e.y, r.y + 2, r.y + r.h - e.h - 2);
    },

    // Alle treffbaren Ziele (Mark zuerst, dann die Freunde)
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

    // Naechstes Ziel in Reichweite
    nearTarget(player, x, y, maxD) {
        let best = null;
        for (const t of this.targets(player)) {
            const d = Math.hypot(t.x - x, t.y - y);
            if (d > maxD) continue;
            if (!best || d < best.d) best = { t, d };
        }
        return best;
    },

    // Flächenschaden eines angesagten Kreises: Getroffen ist, wessen Mittelpunkt innerhalb von R
    // liegt – genau der Kreis, der als Ansage gezeichnet wird. Jeder höchstens einmal (hit-Liste).
    areaHit(x, y, R, amount, force, hit) {
        const player = typeof Game !== 'undefined' ? Game.player : null;
        let count = 0;
        for (const t of this.targets(player)) {
            if (hit && hit.indexOf(t.ref) >= 0) continue;
            if (t.ref.dead || t.ref.koTimer > 0) continue;
            if (Math.hypot(t.x - x, t.y - y) > R) continue;
            if (hit) hit.push(t.ref);
            count++;
            if (t.isPlayer) this.hurt(t.ref, amount, Math.atan2(t.y - y, t.x - x), force);
            else this.hitCompanion(t.ref, amount);
        }
        return count;
    },

    // Funkenregen und glutiger Ring an einer Einschlagstelle
    hitFx(x, y, R) {
        this.burst(x, y, [FlhCfg.flame, FlhCfg.flameCore, '#ffffff'], 10, 140, 0.4, { kind: 'spark' });
        this.ring(x, y, FlhCfg.spark, R, 0.26, 3);
    },

    // Aschewölkchen unter den Fusstritten
    dustFx(x, y) {
        this.burst(x, y, [FlhCfg.ash, '#8a5a2a', '#ffffff'], 5, 70, 0.36, { kind: 'smoke', size: 3 });
    },

    // ── Flamme (Entwurf: flamme) – aussen gelblich, Kern weissgelb ──
    flame(ctx, x, y, h, w, outer, core, ink, lw) {
        Art.shape(ctx, g => {
            g.moveTo(x - w, y);
            g.bezierCurveTo(x - w * 1.1, y - h * 0.5, x - w * 0.2, y - h * 0.6, x, y - h);
            g.bezierCurveTo(x + w * 0.3, y - h * 0.6, x + w * 1.2, y - h * 0.5, x + w, y);
            g.closePath();
        }, { x: x - w * 1.2, y: y - h, w: w * 2.4, h }, outer, {
            linear: true, outline: ink || undefined, lineWidth: lw || 1.4, highlight: false,
        });
        ctx.beginPath();
        ctx.moveTo(x - w * 0.45, y);
        ctx.quadraticCurveTo(x - w * 0.2, y - h * 0.45, x, y - h * 0.62);
        ctx.quadraticCurveTo(x + w * 0.25, y - h * 0.4, x + w * 0.45, y);
        ctx.closePath();
        ctx.fillStyle = core;
        ctx.fill();
    },

    // ── Feuerball (Entwurf: feuerball) – glimmender Schweif, Glihkugel, Leuchthof ──
    fireball(ctx, x, y, r, t, seed, blue, big) {
        const outer = blue ? FlhCfg.goldTail : FlhCfg.flame;
        const core = blue ? FlhCfg.goldTailCore : FlhCfg.flameCore;
        const wob = Math.sin(t * 11 + seed) * r * 0.16;
        Art.glow(ctx, x, y, r * (big ? 2.6 : 2.2), outer, 0.7);
        // Flammenfahne hinter der Kugel
        ctx.beginPath();
        ctx.moveTo(x - r * 2.6, y - r * 0.4 + wob);
        ctx.quadraticCurveTo(x - r, y - r * 1.2, x, y - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x - r, y + r * 1.2, x - r * 2.6, y + r * 0.4 + wob);
        ctx.closePath();
        ctx.fillStyle = Art.alpha(outer, 0.55);
        ctx.fill();
        // Glihkugel
        Art.body(ctx, x, y, r, r, outer, { outline: Art.dark(outer, 0.45), lineWidth: big ? 1.5 : 1.2, flat: false });
        Art.body(ctx, x - r * 0.2, y - r * 0.22, r * 0.52, r * 0.46, core, { outline: false, highlight: false, flat: true });
        // kleine Züngelchen am Rand
        for (let i = 0; i < 3; i++) {
            const a = t * 4 + seed + (i * TAU) / 3;
            this.flame(ctx, x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85, r * 0.6, r * 0.26,
                outer, core, null, 0.7);
        }
    },

    // ── Flammenwirbel (Entwurf: tornado) – sieben Ringe, die um die Achse laufen ──
    tornado(ctx, x, y, h, w, t, seed) {
        const cols = [FlhCfg.flame, FlhCfg.spark, FlhCfg.ear];
        for (let i = 0; i < 7; i++) {
            const k = i / 6;
            const yy = y - h * k;
            const ww = w * (0.25 + k * 0.9);
            const dx = Math.sin(k * 5 + t * 6 + seed) * w * 0.28;
            Art.body(ctx, x + dx, yy, ww, ww * 0.24, cols[i % cols.length], {
                lineWidth: 1.2, outline: Art.dark(FlhCfg.flame, 0.5), highlight: false, glossy: i > 2,
            });
        }
    },

    // ── Feuerhuhn von vorn rechts (Entwurf: feuerhuhn), Fusspunkt (0, 0) ──
    // p = { c, lw, t, bob, legs: [lift hinten, lift vorn], hx, hy (Kopf-Auslenkung),
    //        mood ('ruhig'|'wut'|'muede'|'tot'), look, glow (Kopf-Glut 0..1), crown }
    chicken(ctx, p) {
        const c = p.c, lw = p.lw, t = p.t;
        const bob = p.bob || 0;
        const by = -42 - bob;                       // Körpermitte
        const hx = p.hx || 0, hy = p.hy || 0;       // KopfAuslenkung (Picken vor, Ausholen zurueck)
        const hxp = 20 + hx, hyp = -72 + hy;        // Kopfmitte
        // Schwanzfedern aus Feuer (hinter dem Körper)
        const flap = Math.sin(t * 6) * 3;
        this.flame(ctx, -34, by + 2, 46 + flap, 12, c.tail, c.tailCore, c.tailInk, lw);
        this.flame(ctx, -44, by + 12, 34 - flap, 9, c.tail, c.tailCore, c.tailInk, lw);
        // Beine mit drei Zehen
        const legs = p.legs || [0, 0];
        for (let i = 0; i < 2; i++) {
            const s = i ? 1 : -1;
            const lift = legs[i] || 0;
            const kx = s * 10, ky = -16 - bob * 0.3;
            Art.limb(ctx, s * 7, by + 24, kx, ky, 4, c.leg, { lineWidth: lw });
            Art.limb(ctx, kx - 8, -lift, kx + 7, -lift, 3, c.leg, { lineWidth: lw });
            Art.limb(ctx, kx, -lift, kx + s * 6, -lift - 3, 2.6, c.leg, { lineWidth: lw });
        }
        // Körper
        Art.body(ctx, 0, by, 34, 30, c.body, { glossy: true, lineWidth: lw });
        // Flügel
        Art.shape(ctx, g => {
            g.moveTo(-10, by - 2);
            g.quadraticCurveTo(-28, by + 12, -6, by + 20);
            g.quadraticCurveTo(4, by + 10, -10, by - 2);
            g.closePath();
        }, { x: -28, y: by - 2, w: 32, h: 22 }, c.wing, { lineWidth: lw });
        // Hals/Kopf
        Art.body(ctx, hxp, hyp, 20, 19, c.head, { glossy: true, lineWidth: lw });
        // Flammenkamm
        const cf = Math.sin(t * 7.5) * 2;
        this.flame(ctx, hxp - 6, hyp - 16, 28 + cf, 9, c.flame, c.flameCore, c.flameInk, lw);
        this.flame(ctx, hxp + 6, hyp - 14, 22 - cf, 7, c.flame, c.flameCore, c.flameInk, lw);
        // Schnabel
        Art.shape(ctx, g => {
            g.moveTo(hxp + 16, hyp - 2);
            g.lineTo(hxp + 32, hyp + 4);
            g.lineTo(hxp + 16, hyp + 10);
            g.closePath();
        }, { x: hxp + 16, y: hyp - 2, w: 16, h: 12 }, c.beak, { lineWidth: lw });
        // Kehllappen
        Art.body(ctx, hxp + 14, hyp + 16, 5, 8, c.wattle, { lineWidth: lw });
        // Krone nur beim Schluesseltraeger
        if (c.crown) {
            Art.shape(ctx, g => {
                g.moveTo(hxp - 14, hyp - 20);
                g.lineTo(hxp - 12, hyp - 32);
                g.lineTo(hxp - 6, hyp - 25);
                g.lineTo(hxp, hyp - 36);
                g.lineTo(hxp + 6, hyp - 25);
                g.lineTo(hxp + 12, hyp - 32);
                g.lineTo(hxp + 14, hyp - 20);
                g.closePath();
            }, { x: hxp - 14, y: hyp - 36, w: 28, h: 16 }, c.crown, { lineWidth: lw, outline: '#8a6a00' });
        }
        // Auge
        const look = p.look || { x: 0, y: 0 };
        if (p.mood === 'tot') {
            LateWorldArt.xEyes(ctx, hxp + 4, hyp - 4, 3.2, 1);
        } else {
            Art.eye(ctx, hxp + 4, hyp - 4, 6.5, { x: look.x, y: look.y }, {
                angry: p.mood !== 'muede', iris: c.iris, sclera: c.eye,
                open: p.mood === 'muede' ? 0.5 : 1,
            });
        }
        // Glühender Schnabel (Ansage des Feuerballs)
        const glow = p.glow || 0;
        if (glow > 0.02) Art.glow(ctx, hxp + 30, hyp + 4, 22 * glow + 6, c.flame, 0.35 + 0.45 * glow);
        return { hxp, hyp, by };
    },

    // ── Glutbello von vorn rechts (Entwurf: glutbello), Fusspunkt (0, 0) ──
    // p = { c, lw, t, bob, legs, hx, hy, jaw (0..1 Maul offen), mood, look }
    dog(ctx, p) {
        const lw = p.lw, t = p.t;
        const bob = p.bob || 0;
        const by = -140 - bob;
        const hx = p.hx || 0, hy = p.hy || 0;
        const hxp = 90 + hx, hyp = -220 + hy;       // Kopfmitte
        // Rute aus Feuer
        const wf = Math.sin(t * 5) * 6;
        this.flame(ctx, -150, by - 10, 90 + wf, 24, FlhCfg.flame, FlhCfg.maneCore, null, lw);
        // Hinterbeine
        for (const dx of [-110, -60]) Art.box(ctx, dx - 20, -90 - bob, 40, 90, 16, FlhCfg.furDark, { lineWidth: lw });
        // Körper
        Art.body(ctx, -40, by, 130, 72, FlhCfg.fur, { glossy: true, lineWidth: lw });
        // Glutrisse im Fell
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = FlhCfg.crack;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-120, by - 10); ctx.lineTo(-96, by + 10); ctx.lineTo(-104, by + 32);
        ctx.moveTo(-40, by - 30); ctx.lineTo(-20, by - 10); ctx.lineTo(-30, by + 14); ctx.lineTo(-10, by + 30);
        ctx.moveTo(30, by - 20); ctx.lineTo(50, by);
        ctx.stroke();
        ctx.strokeStyle = FlhCfg.crackHot;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-40, by - 30); ctx.lineTo(-20, by - 10); ctx.lineTo(-30, by + 14);
        ctx.stroke();
        // Vorderbeine mit Pfoten
        for (let i = 0; i < 2; i++) {
            const dx = i ? 60 : 10;
            const lift = (p.legs && p.legs[i]) || 0;
            Art.box(ctx, dx - 22, -100 - bob - lift, 44, 100, 18, FlhCfg.furMid, { lineWidth: lw });
            Art.body(ctx, dx, -4 - lift, 28, 12, FlhCfg.furDark, { lineWidth: lw });
        }
        // Mähne aus Feuer rund um den Kopf
        for (let i = 0; i < 7; i++) {
            const a = -2.6 + i * 0.45;
            const fx = hxp + Math.cos(a) * 70 - 20, fy = hyp + Math.sin(a) * 60 + 10;
            this.flame(ctx, fx, fy, 62 + Math.sin(t * 7 + i) * 8, 20, FlhCfg.mane, FlhCfg.maneCore, null, lw);
        }
        // Kopf
        Art.body(ctx, hxp, hyp, 74, 62, FlhCfg.head, { glossy: true, lineWidth: lw });
        // Ohren aus Feuer
        this.flame(ctx, hxp - 40, hyp - 48, 60, 18, FlhCfg.ear, FlhCfg.earCore, null, lw);
        this.flame(ctx, hxp + 30, hyp - 52, 64, 18, FlhCfg.ear, FlhCfg.earCore, null, lw);
        // Schnauze
        Art.body(ctx, hxp + 62, hyp + 24, 54, 34, FlhCfg.maw, { lineWidth: lw, rot: 0.1 });
        const jaw = p.jaw || 0;
        if (jaw > 0.02) {
            // offenes, glühendes Maul
            ctx.save();
            const prev = ctx.globalAlpha;
            ctx.globalAlpha = prev * (0.5 + 0.5 * jaw);
            Art.shape(ctx, g => {
                g.moveTo(hxp + 20, hyp + 28);
                g.quadraticCurveTo(hxp + 70, hyp + 70 + jaw * 12, hxp + 116, hyp + 34);
                g.quadraticCurveTo(hxp + 70, hyp + 42, hxp + 20, hyp + 28);
                g.closePath();
            }, { x: hxp + 20, y: hyp + 28, w: 96, h: 46 }, FlhCfg.mawHot, { linear: true, lineWidth: lw, highlight: false });
            ctx.globalAlpha = prev;
            ctx.restore();
            Art.glow(ctx, hxp + 68, hyp + 36, 30 + 26 * jaw, FlhCfg.mawHot, 0.35 + 0.5 * jaw);
            // Zähne
            ctx.fillStyle = FlhCfg.tooth;
            for (let i = 0; i < 4; i++) {
                ctx.beginPath();
                ctx.moveTo(hxp + 32 + i * 20, hyp + 26);
                ctx.lineTo(hxp + 40 + i * 20, hyp + 40);
                ctx.lineTo(hxp + 48 + i * 20, hyp + 28);
                ctx.closePath();
                ctx.fill();
            }
        }
        Art.body(ctx, hxp + 106, hyp + 6, 14, 10, FlhCfg.nose, { lineWidth: lw, highlight: false });
        // Augen
        const look = p.look || { x: 0, y: 0 };
        if (p.mood === 'tot') {
            LateWorldArt.xEyes(ctx, hxp + 6, hyp - 16, 7, 21);
        } else {
            for (const o of [{ x: 6, r: 15 }, { x: 48, r: 13 }]) {
                Art.eye(ctx, hxp + o.x, hyp - 16, o.r, { x: look.x, y: look.y }, {
                    angry: true, iris: FlhCfg.spark, sclera: '#fff2d8',
                });
            }
        }
        // Stachelhalsband
        Art.body(ctx, hxp - 24, hyp + 52, 52, 16, FlhCfg.collar, { lineWidth: lw, rot: -0.3, highlight: false });
        ctx.fillStyle = FlhCfg.spike;
        for (let i = 0; i < 5; i++) {
            const sx = hxp - 62 + i * 18, sy = hyp + 60 - i * 4;
            ctx.beginPath();
            ctx.moveTo(sx - 6, sy); ctx.lineTo(sx, sy + 14); ctx.lineTo(sx + 6, sy);
            ctx.closePath();
            ctx.fill();
        }
        return { hxp, hyp };
    },
};

// ══════════════════════════════════════════
// ── Feuerball (Geschoß der Feuerhühner und Glutbellos) ──
// ══════════════════════════════════════════

// Fliegt geradeaus und verbrennt, was er streift. big = die grosse Kugel des Bosses: sie trifft
// Mark und die Freunde, ohne sich beim ersten Treffer aufzulösen. Eigener Besitzer ('lobber'),
// weil die Engine fuer sie keine Treffer prueft – sie rechnet selbst und trifft jeden nur einmal.
class FlhFireball extends Projectile {
    // graze = Gnadenspanne ueber den sichtbaren Ball hinaus; zusammen mit radius der halbe
    // Trefferstreifen, den die Warnbahn der Ansage zeigt.
    constructor(x, y, angle, speed, damage, big, blue, graze) {
        const sp = speed || (big ? 134 : 150);
        super(x, y, Math.cos(angle) * sp, Math.sin(angle) * sp, damage || (big ? 2 : 1), 'lobber', big ? 210 : 120);
        this.radius = big ? 14 : 8;
        this.graze = big ? 6 : 4;
        this.lifetime = big ? 2.6 : 2.1;
        this.big = !!big;
        this.blue = !!blue;
        this.angle = angle;
        this.seed = Math.random() * 10;
        this.hit = [];
    }

    // halbe Breite des Trefferstreifens (fuers Zeichnen der Ansage und fuers Nachmessen)
    band() { return this.big ? FLH_BAND_BIG : FLH_BAND_SMALL; }

    update(dt, world) {
        super.update(dt, world);
        if (this.dead) { this._pop(); return; }
        const player = typeof Game !== 'undefined' ? Game.player : null;
        const R = this.band();
        if (player && !player.dead && !player.dodging && this.hit.indexOf(player) < 0) {
            const cx = player.x + player.w / 2, cy = player.y + player.h / 2;
            if (Math.hypot(this.x - cx, this.y - cy) < R) {
                this.hit.push(player);
                FlhArt.hurt(player, this.damage, Math.atan2(this.vy, this.vx), this.knockback);
                if (this.big) FlhArt.hitFx(cx, cy, this.radius);
                else { this._pop(); this.dead = true; return; }
            }
        }
        for (const c of FlhArt.companions()) {
            if (this.hit.indexOf(c) >= 0) continue;
            const w = c.w || 20, h = c.h || 20;
            if (Math.hypot(this.x - (c.x + w / 2), this.y - (c.y + h / 2)) >= R) continue;
            this.hit.push(c);
            FlhArt.hitCompanion(c, this.damage);
            if (!this.big) { this._pop(); this.dead = true; return; }
            FlhArt.hitFx(c.x + w / 2, c.y + h / 2, this.radius);
        }
        if (typeof FX !== 'undefined' && Math.random() < dt * (this.big ? 26 : 13)) {
            FX.burst(this.x, this.y, [this.blue ? FlhCfg.goldTail : FlhCfg.flame, FlhCfg.spark], 1, 30, 0.38, { kind: 'spark' });
        }
    }

    _pop() {
        FlhArt.burst(this.x, this.y, [this.blue ? FlhCfg.goldTail : FlhCfg.flame, FlhCfg.flameCore, '#ffffff'],
            this.big ? 12 : 7, this.big ? 150 : 100, 0.4, { kind: 'spark' });
        FlhArt.ring(this.x, this.y, FlhCfg.spark, this.radius * (this.big ? 1.8 : 1.2), 0.22, this.big ? 4 : 2.4);
        if (this.big) FlhArt.shake(3.2, 0.14);
    }

    draw(ctx, camera) {
        const p = camera.worldToScreen(this.x, this.y);
        FlhArt.fireball(ctx, p.x, p.y, this.radius, Art.time + this.seed, this.seed, this.blue, this.big);
    }
}

// ══════════════════════════════════════════
// ── Feuertornado (wandert durch den Boss-Raum, liegt in Game.props) ──
// ══════════════════════════════════════════

// Wirbelnder Flammenwirbel, der langsam ueber das Feld zieht und beim Hineinlaufen Leben kostet.
// main.js entfernt `Game.props` nie (js/main.js:2199) – er nimmt sich selbst raus, wenn seine Zeit
// um ist oder wenn der Boss besiegt ist. Getroffen ist, wessen Mittelpunkt innerhalb des sichtbaren
// Bodenrings liegt (radius = FLH_TORN_R), und zwar hoechstens alle FLH_TORN_WAIT Sekunden.
class FlhTornado {
    constructor(x, y, angle, speed, life) {
        this.r = FLH_TORN_R;
        this.core = FLH_TORN_CORE;
        // Prallkasten = sichtbarer Bodenring: der angesagte Kreis bleibt ganz im Boss-Raum
        this.w = this.r * 2;
        this.h = this.r * 2;
        this.x = x - this.r;
        this.y = y - this.r;
        this.speed = speed || 30;
        this.vx = Math.cos(angle) * this.speed;
        this.vy = Math.sin(angle) * this.speed;
        this.life = life || 6.6;
        this.age = 0;
        this.gone = false;
        this.seed = Math.random() * 10;
        this.cool = [];                    // [{ref, t}] – wer gerade nicht wieder getroffen wird
    }

    cx() { return this.x + this.r; }
    cy() { return this.y + this.r; }

    update(dt, world, player) {
        if (this.gone) { this._remove(); return; }
        this.age += dt;
        const beaten = typeof Game !== 'undefined' && Game.bossDefeated;
        if (this.age >= this.life || beaten) {
            this.gone = true;
            FlhArt.burst(this.cx(), this.cy(), [FlhCfg.flame, FlhCfg.spark, '#ffffff'], 16, 165, 0.5, { kind: 'spark' });
            FlhArt.ring(this.cx(), this.cy(), FlhCfg.spark, this.r, 0.3, 4);
            this._remove();
            return;
        }
        // Driften, an der Raumwand (sonst der Kartenwand) abprallen
        const room = FlhArt.room(world);
        let nx = this.x + this.vx * dt, ny = this.y + this.vy * dt;
        if (room) {
            if (nx < room.x + 2 || nx + this.w > room.x + room.w - 2) {
                this.vx = -this.vx;
                nx = clamp(nx, room.x + 2, room.x + room.w - this.w - 2);
            }
            if (ny < room.y + 2 || ny + this.h > room.y + room.h - 2) {
                this.vy = -this.vy;
                ny = clamp(ny, room.y + 2, room.y + room.h - this.h - 2);
            }
        } else if (world && world.isWall) {
            if (world.isWall(nx + this.r, this.y + this.r)) { this.vx = -this.vx; nx = this.x; }
            if (world.isWall(nx + this.r, ny + this.r)) { this.vy = -this.vy; ny = this.y; }
        }
        this.x = nx;
        this.y = ny;
        // Wartezeit je Ziel ablaufen lassen
        for (let i = this.cool.length - 1; i >= 0; i--) {
            this.cool[i].t -= dt;
            if (this.cool[i].t <= 0) this.cool.splice(i, 1);
        }
        const who = typeof Game !== 'undefined' && Game.player ? Game.player : player;
        for (const t of FlhArt.targets(who)) {
            if (t.ref.dead || t.ref.koTimer > 0) continue;
            let waited = false;
            for (const o of this.cool) if (o.ref === t.ref) { waited = true; break; }
            if (waited) continue;
            if (Math.hypot(t.x - this.cx(), t.y - this.cy()) > this.r) continue;
            this.cool.push({ ref: t.ref, t: FLH_TORN_WAIT });
            if (t.isPlayer) FlhArt.hurt(t.ref, 1, Math.atan2(t.y - this.cy(), t.x - this.cx()), 170);
            else FlhArt.hitCompanion(t.ref, 1);
            FlhArt.burst(t.x, t.y, [FlhCfg.flame, FlhCfg.spark, '#ffffff'], 8, 120, 0.4, { kind: 'spark' });
        }
        if (typeof FX !== 'undefined' && Math.random() < dt * 20) {
            const a = Math.random() * TAU;
            FX.burst(this.cx() + Math.cos(a) * this.core, this.cy() - 8 + Math.sin(a) * this.core * 0.6,
                [FlhCfg.spark, FlhCfg.flame], 1, 40, 0.5, { kind: 'spark' });
        }
    }

    _remove() {
        if (typeof Game !== 'undefined' && Game.props) {
            const i = Game.props.indexOf(this);
            if (i >= 0) Game.props.splice(i, 1);
        }
    }

    // Der Bodenring unter dem Wirbel: genau der Trefferbereich
    drawUnder(ctx, camera) {
        if (this.gone) return;
        const p = camera.worldToScreen(this.cx(), this.cy());
        const k = clamp(this.age / 0.3, 0, 1);
        const prev = ctx.globalAlpha;
        ctx.fillStyle = FlhCfg.warn;
        ctx.globalAlpha = prev * 0.2 * k;
        ctx.beginPath();
        ctx.arc(p.x, p.y, this.r, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = prev;
        Art.ring(ctx, p.x, p.y, this.r, FlhCfg.warn, 2.4, 0.55 + 0.25 * k);
    }

    draw(ctx, camera) {
        if (this.gone) return;
        const p = camera.worldToScreen(this.cx(), this.cy() + this.core);
        const up = clamp(this.age / 0.28, 0, 1);
        Art.glow(ctx, p.x, p.y - this.core * 1.4 * up, this.core * 2.4, FlhCfg.flame, 0.45);
        FlhArt.tornado(ctx, p.x, p.y, this.core * 3 * up, this.core * 0.95, Art.time, this.seed);
    }
}

// ══════════════════════════════════════════
// ── Feuerhuhn (normaler Gegner) ──
// ══════════════════════════════════════════

// Feuerhuhn: haelt Abstand, pickt auf einer angesagten Kreisflaeche und spuckt aus dem gluehenden
// Schnabel einen kleinen Feuerball entlang einer angesagten Bahn. Bei halben Lebenspunkten muede.
// Das goldene Feuerhuhn (Schluesseltraeger, Flagge setzt main.js) ist zaeher, schneller und traegt
// eine blaue Flamme – sein Koennen ist dasselbe.
class FlhHuhn extends Enemy {
    constructor(x, y) {
        super(x, y, 28, 26);
        this.hp = 8;
        this.maxHp = 8;
        this.speed = randRange(46, 56);
        this.damage = 1;
        this.contactDamage = true;
        this.phasesThroughWalls = false;
        this.flying = false;
        this.fxColor = FlhCfg.body;
        this.glowColor = FlhCfg.flame;
        this.detectionRange = 230;
        this.seed = Math.random() * 10;
        this.face = Math.random() < 0.5 ? 1 : -1;
        this.look = { x: 0, y: 0.1 };
        this.state = 'walk';
        this.stateT = 0;
        this.stateDur = 0;
        this.cool = randRange(0.7, 1.8);
        this.step = 0;
        this.moving = false;
        this.gold = false;
        this.aim = null;                 // {x, y} Mitte des Puck-Kreises
        this.peckHit = [];
        this.from = null;                // Ansatzpunkt des Schnabels (Bahn-Ansage)
        this.aimA = 0;                   // Flugrichtung des Feuerballs
        this.band = 0;                   // halbe Breite der angesagten Bahn
        this.flyLen = 0;                 // Laenge der angesagten Bahn
        this._keyInit = false;
        this._engaged = false;
    }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    _colors() { return this.gold ? C_FLH_GOLD : C_FLH_RED; }

    // Pickkreis – der angesagte Kreis ist genau der Trefferbereich
    _R() { return this.gold ? 34 : 30; }

    // Wo der Schnabel den Feuerball ausspuckt (Weltpunkt)
    _beak() {
        return { x: this.centerX() + this.face * 13, y: this.y + 4 };
    }

    update(dt, world, player, enemies, projectiles) {
        this.baseUpdate(dt, world);
        if (this.dead) return;
        if (this.isKeyGhost && !this._keyInit) {
            // Schluesseltraeger: golden, blaue Flamme, zaeher und schneller
            this._keyInit = true;
            this.gold = true;
            this.hp = this.maxHp = 11;
            this.speed = randRange(64, 72);
        }
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        this.moving = false;
        const busy = this.state === 'peckWind' || this.state === 'peck' || this.state === 'shotWind' || this.state === 'shot';
        if (!busy) {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 7);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 7);
            if (Math.abs(dx) > 5) this.face = dx > 0 ? 1 : -1;
        }
        if (!this._engaged && !player.dead && dist < this.detectionRange) {
            this._engaged = true;
            this._set('threat', 0.5);     // Drohstellung: Kamm-Flamme auflodern lassen
            return;
        }
        this.stateT -= dt;
        switch (this.state) {
            case 'threat':
                if (this.stateT <= 0) this._set('walk', 0);
                break;
            case 'peckWind':
                if (this.stateT <= 0) {
                    FlhArt.areaHit(this.aim.x, this.aim.y, this._R(), this.damage, 165, this.peckHit);
                    FlhArt.hitFx(this.aim.x, this.aim.y, this._R() * 0.7);
                    FlhArt.shake(1.8, 0.08);
                    this._set('peck', 0.16);
                }
                break;
            case 'peck':
                if (this.stateT <= 0) {
                    this.cool = this.gold ? randRange(0.8, 1.3) : randRange(1.2, 1.9);
                    this._set('walk', 0);
                }
                break;
            case 'shotWind':
                if (this.stateT <= 0) {
                    this._shoot(projectiles);
                    this._set('shot', 0.2);
                }
                break;
            case 'shot':
                if (this.stateT <= 0) {
                    this.cool = this.gold ? randRange(0.9, 1.5) : randRange(1.5, 2.3);
                    this._set('walk', 0);
                }
                break;
            default: this._walk(dt, world, player, dist, dx, dy);
        }
    }

    // ── Ansatz: Abstand halten, dann picken oder spucken ──
    _walk(dt, world, player, dist, dx, dy) {
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        if (player.dead) {
            this.step += dt * 2;
            this._moveWithCollision(Math.sin(this.step) * this.speed * 0.25 * dt, Math.cos(this.step * 0.7) * this.speed * 0.25 * dt, world);
            return;
        }
        this.cool -= dt;
        let vx = 0, vy = 0;
        if (dist > 86) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 36) { vx = -dx / dist; vy = -dy / dist; }
        if (vx || vy) {
            Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
            this.moving = true;
            this.step += dt * 7.6;
            if (Math.random() < dt * 5) FlhArt.dustFx(this.centerX(), this.y + this.h - 2);
        } else this.step += dt * 1.9;
        if (this.cool > 0) return;
        const mx = this.centerX(), my = this.centerY();
        if (dist <= 62) {
            // picken: der rote Kreis fuellt sich, dann saust der Kopf darauf herab
            const near = FlhArt.nearTarget(player, mx, my, 62);
            this.aim = near ? { x: near.t.x, y: near.t.y } : { x: mx + this.face * 24, y: my + 4 };
            if (Math.abs(this.aim.x - mx) > 3) this.face = this.aim.x > mx ? 1 : -1;
            this.peckHit = [];
            this._set('peckWind', this.gold ? 0.38 : 0.5);
            return;
        }
        if (dist <= 186) {
            // Feuerball: Richtung und Bahn stehen fest, bevor der Schnabel glueht
            const near = FlhArt.nearTarget(player, mx, my, 186);
            const to = near ? { x: near.t.x, y: near.t.y } : { x: px, y: py };
            if (Math.abs(to.x - mx) > 3) this.face = to.x > mx ? 1 : -1;
            this.from = this._beak();
            this.aimA = Math.atan2(to.y - this.from.y, to.x - this.from.x);
            const sp = this.gold ? 166 : 150;
            const probe = { x: this.from.x - 6, y: this.from.y - 6, w: 12, h: 12 };
            this.flyLen = Math.max(24, Kit915.laneLength(probe, Math.cos(this.aimA), Math.sin(this.aimA), world, sp * 2.1));
            this.band = FLH_BAND_SMALL;
            this._set('shotWind', this.gold ? 0.4 : 0.52);
        }
    }

    // Der Ball fliegt genau die Bahn entlang, die die Ansage zeigt (Lebensdauer = Laenge der Bahn)
    _shoot(projectiles) {
        const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
        const sp = this.gold ? 166 : 150;
        // Start ist der angesagte Ansatzpunkt, nicht der Schnabel von jetzt: ein Stoss
        // (Knockback) waehrend des Ausholens verschiebt die Figur, die Ansage gilt trotzdem.
        const from = this.from || this._beak();
        FlhArt.burst(from.x, from.y, [this.gold ? FlhCfg.goldTail : FlhCfg.flame, FlhCfg.flameCore, '#ffffff'],
            7, 105, 0.34, { kind: 'spark' });
        if (!list || list.length > FLH_BALL_CAP) return;
        const b = new FlhFireball(from.x, from.y, this.aimA, sp, 1, false, this.gold);
        b.lifetime = this.flyLen / sp + 0.05;
        list.push(b);
    }

    // Ansagen am Boden (unter allen Figuren): Pickkreis, Bahn des Feuerballs
    drawUnder(ctx, camera) {
        if (this.dead) return;
        const st = this.state;
        const k = this._k();
        if ((st === 'peckWind' || st === 'peck') && this.aim) {
            const p = camera.worldToScreen(this.aim.x, this.aim.y);
            LateWorldArt.warn(ctx, p.x, p.y, this._R(), st === 'peck' ? 1 : k, FlhCfg.warn);
            if (st === 'peckWind') {
                const s = camera.worldToScreen(this.centerX(), this.y + 4);
                LateWorldArt.chevrons(ctx, s.x, s.y, Math.atan2(this.aim.y - (this.y + 4), this.aim.x - this.centerX()), k, FlhCfg.flameCore);
            }
            return;
        }
        if ((st === 'shotWind' || st === 'shot') && this.from) {
            const p = camera.worldToScreen(this.from.x, this.from.y);
            LateWorldArt.lane(ctx, p.x, p.y, this.aimA, this.flyLen, this.band * 2, st === 'shot' ? 1 : k, FlhCfg.warnBall);
        }
    }

    draw(ctx, camera) {
        const pos = camera.worldToScreen(this.x, this.y);
        const cx = pos.x + this.w / 2;
        const foot = pos.y + this.h;
        ctx.save();
        if (this.dead) {
            if (LateWorldArt.deathPop(ctx, this, cx, foot - 18)) {
                ctx.translate(cx, foot);
                this._body(ctx, true);
            }
            ctx.restore();
            return;
        }
        ctx.translate(cx, foot);
        this._body(ctx, false);
        ctx.restore();
        if (this.isKeyGhost) LateWorldArt.keyBadge(ctx, cx, pos.y - 20 + Math.sin(Art.time * 3 + this.seed) * 2);
    }

    // Feuerhuhn mit Fusspunkt (0, 0); Zeichnung in FlhArt.chicken
    _body(ctx, dead) {
        const t = Art.time + this.seed;
        const st = dead ? 'tot' : this.state;
        const c = this._colors();
        const k = this._k();
        const tired = !dead && this.hp <= this.maxHp / 2;
        const threat = st === 'threat' ? k : 0;
        const peckWind = st === 'peckWind' ? k : 0;
        const peck = st === 'peck' ? 1 : 0;
        const shotWind = st === 'shotWind' ? k : 0;
        const shot = st === 'shot';
        const walk = this.moving && !dead ? Math.sin(this.step * 2) : 0;
        // Kopf: beim Picken erst zurueck, dann herab und vor; beim Spucken zurueck und hoch
        const hx = -peckWind * 12 + peck * 20 - shotWind * 6 + threat * 2;
        const hy = -peckWind * 6 + peck * 16 - shotWind * 4 + threat * -2;
        const bob = dead ? -1 : (this.moving ? Math.abs(walk) * 1.4 : Math.sin(t * 2.4) * 0.9) + peckWind * 2 - peck * 1.6;
        const squ = dead ? 0 : (this.moving ? Math.abs(walk) * 0.03 : Math.sin(t * 2.4) * 0.016);
        const legs = [
            Math.max(0, Math.sin(this.step * 2)) * 4,
            Math.max(0, Math.sin(this.step * 2 + Math.PI)) * 4,
        ];
        ctx.save();
        Kit915.scaleAt(ctx, 0, 0, 1 + squ, 1 - squ);
        ctx.scale(this.face * FLH_CHICK_S, FLH_CHICK_S);
        if (this.isKeyGhost && !dead) Art.glow(ctx, -6, -50, 46, FlhCfg.goldTail, 0.26 + 0.1 * Math.sin(t * 3));
        FlhArt.chicken(ctx, {
            c, lw: 3, t, bob, legs, hx, hy,
            mood: dead ? 'tot' : tired ? 'muede' : 'wut',
            look: { x: this.look.x * this.face, y: this.look.y },
            glow: dead ? 0 : (shotWind > 0.25 ? shotWind : (shot ? 1 : 0)) + threat * 0.3,
        });
        ctx.restore();
    }
}

// ══════════════════════════════════════════
// ── Schluesseltraeger: goldenes Feuerhuhn ──
// ══════════════════════════════════════════

// Dasselbe Koennen wie die anderen Feuerhuehner, nur zaeher, schneller und mit blauer Flamme auf
// dem Kamm (WELTEN-SPEZ Abschnitt 2). main.js setzt `isKeyGhost` erst nach dem Erzeugen; die
// goldene Gestalt stellt sich im ersten Bild ein (siehe FlhHuhn.update), diese Klasse ist der
// im Verzeichnis genannte Schluesseltraeger.
class FlhGoldHuhn extends FlhHuhn {
    constructor(x, y) {
        super(x, y);
        this.gold = true;
        this.hp = 11;
        this.maxHp = 11;
        this.speed = randRange(64, 72);
    }

    update(dt, world, player, enemies, projectiles) {
        super.update(dt, world, player, enemies, projectiles);
        if (!this.dead) this.gold = true;
    }
}

// ══════════════════════════════════════════
// ── Boss: „Glutbello“, der Riesen-Feuerhund (Endgegner Welt 67) ──
// ══════════════════════════════════════════

// Bleibt im Boss-Raum (der ausgebrannte Stall), 148 LP vor der zentralen Hochrechnung.
// Ablauf: Drohen -> Feuerkugeln -> Feuertornado -> Verschnaufpause …
//   Feuerkugeln: das Maul leuchtet auf, jede Bahn steht als Warnbahn im Bild, dann fliegen mehrere
//     grosse Kugeln genau diese Bahnen entlang.
//   Feuertornado: ein Warnkreis fuellt sich, ein Richtungspfeil zeigt das Losziehen; dann wirbelt
//     der Flammenwirbel los und wandert langsam ueber das Feld.
// Phase 2 (halbe LP): laeuft schneller, mehr Kugeln, kuerzere Pausen, der Wirbel ist zuegiger.
// Er macht Schaden nur durch das, was angesagt ist – contactDamage aus.
class FlhGlutbello extends Enemy {
    constructor(x, y) {
        super(x, y, 100, 84);
        this.hp = 148;
        this.maxHp = 148;
        this.speed = 40;
        this.damage = 2;
        this.isBoss = true;
        this.contactDamage = false;
        this.phasesThroughWalls = false;
        this.shadow = { rx: 46, ry: 14, dy: 40, alpha: 0.32 };
        this.fxColor = FlhCfg.flame;
        this.seed = Math.random() * 10;
        this.face = 1;
        this.look = { x: 0, y: 0.15 };
        this.phase = 1;
        this.state = 'intro';
        this.stateT = 1.8;
        this.stateDur = 1.8;
        this.seq = 0;
        this.cool = 0.6;
        this.step = 0;
        this.moving = false;
        // Feuerkugeln
        this.lanes = [];                 // [{a, len, band}] – stehen vor dem Feuern fest
        // Feuertornado
        this.spinAt = null;              // Mittelpunkt des angesagten Wirbel-Kreises
        this.spinDir = 0;                // Zugrichtung des Wirbels
        this.spinBand = FLH_TORN_R;
        this.tornado = null;
    }

    static room(world) { return FlhArt.room(world); }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    // Anzahl Kugeln je Salve
    _n() { return this.phase === 2 ? 5 : 3; }

    // Gliihendes Maul (Weltpunkt) – dasselbe Muster wie die Zeichnung in FlhArt.dog
    _mouth() {
        // Anker der Zeichnung: gluehendes Maul bei (158, -184) in Entwurfs-Einheiten
        return {
            x: this.centerX() + this.face * FLH_BOSS_S * 158,
            y: this.y + this.h - FLH_BOSS_S * 184,
        };
    }

    update(dt, world, player, enemies, projectiles) {
        this.baseUpdate(dt, world);
        if (this.dead) return;
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        if (this.phase === 1 && this.hp <= this.maxHp * 0.5) {
            this.phase = 2;
            this.speed = 54;
            FlhArt.burst(mx, my - 26, [FlhCfg.flame, FlhCfg.crackHot, '#ffffff'], 26, 210, 0.7, { kind: 'spark' });
            FlhArt.ring(mx, my, FlhCfg.spark, 108, 0.6, 6);
            FlhArt.shake(8, 0.45);
        }
        const still = this.state === 'intro' || this.state === 'ballWind' || this.state === 'ballFire' || this.state === 'spinWind';
        if (!still) {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 6);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 6);
            if (Math.abs(dx) > 12) this.face = dx > 0 ? 1 : -1;
        }
        this.stateT -= dt;
        switch (this.state) {
            case 'intro':
                if (this.stateT <= 0) this._set('walk', 0);
                break;
            case 'walk': this._walk(dt, world, player, dist, dx, dy); break;
            case 'ballWind':
                if (this.stateT <= 0) {
                    this._fireBalls(projectiles);
                    this._set('ballFire', 0.3);
                }
                break;
            case 'ballFire':
                if (this.stateT <= 0) this._after();
                break;
            case 'spinWind':
                if (this.stateT <= 0) {
                    this._spawnTornado();
                    this._set('spinGo', 0.4);
                }
                break;
            case 'spinGo':
                if (this.stateT <= 0) this._after();
                break;
            default:                    // pant (Verschnaufpause)
                if (this.stateT <= 0) this._set('walk', 0);
        }
        FlhArt.clampToRoom(this, world);
    }

    // ── Bewegung im Raum, dann der naechste grosse Angriff ──
    _walk(dt, world, player, dist, dx, dy) {
        this.moving = !player.dead;
        if (player.dead) { this.step += dt * 1.8; return; }
        this.step += dt * 5;
        let vx = 0, vy = 0;
        if (dist > 140) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 84) { vx = -dx / dist; vy = -dy / dist; }
        else { vx = (-dy / dist) * (this.seed > 5 ? 1 : -1); vy = (dx / dist) * (this.seed > 5 ? 1 : -1); }
        Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
        if (this.moving && Math.random() < dt * 5) FlhArt.dustFx(this.centerX() - vx * 30, this.y + this.h - 3);
        this.cool -= dt;
        if (this.cool > 0) return;
        const cyc = this.phase === 2 ? FlhGlutbello.CYCLE2 : FlhGlutbello.CYCLE1;
        let what = cyc[this.seq % cyc.length];
        this.seq++;
        const live = this.tornado && !this.tornado.gone;
        if (what === 'spin' && live) what = 'balls';              // nie zwei Wirbel zugleich
        if (what === 'balls') this._startBalls(world, player);
        else if (what === 'spin') this._startSpin(player);
        else this.cool = this.phase === 2 ? 0.5 : 0.95;          // bewusste Verschnaufpause
    }

    // ── a) Grosse Feuerkugeln: mehrere auf einmal, vorher leuchtet das Maul auf ──
    _startBalls(world, player) {
        const n = this._n();
        const targets = FlhArt.targets(player);
        // zuerst die Blickrichtung: das Maul sitzt seitlich am Kopf und aendert mit ihr seinen Punkt
        const first = targets[0] || { x: player.x + player.w / 2, y: player.y + player.h / 2 };
        if (Math.abs(first.x - this.centerX()) > 6) this.face = first.x > this.centerX() ? 1 : -1;
        const m = this._mouth();
        const sp = 134;
        const probe = { x: m.x - 8, y: m.y - 8, w: 16, h: 16 };
        const maxLen = sp * 2.6;
        this.lanes = [];
        for (let i = 0; i < n; i++) {
            // Mark zuerst, dann die Freunde; sind es zu wenige, facher die Kugeln um die Mitte auf
            let a;
            if (i < targets.length) {
                a = Math.atan2(targets[i].y - m.y, targets[i].x - m.x);
            } else {
                const mid = this.lanes.length ? this.lanes[0].a : Math.atan2(first.y - m.y, first.x - m.x);
                a = mid + (i - targets.length + 1) * 0.26 * (i % 2 ? 1 : -1);
            }
            const len = Math.max(40, Kit915.laneLength(probe, Math.cos(a), Math.sin(a), world, maxLen));
            this.lanes.push({ a, len });
        }
        this._set('ballWind', this.phase === 2 ? 0.56 : 0.78);
    }

    _fireBalls(projectiles) {
        const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
        const m = this._mouth();
        const sp = 134;
        FlhArt.burst(m.x, m.y, [FlhCfg.flame, FlhCfg.mawCore, '#ffffff'], 16, 175, 0.45, { kind: 'spark' });
        FlhArt.shake(5, 0.2);
        if (!list) return;
        for (const l of this.lanes) {
            if (list.length > FLH_BALL_CAP) break;
            const b = new FlhFireball(m.x + Math.cos(l.a) * 10, m.y + Math.sin(l.a) * 10, l.a, sp, 2, true, false);
            b.lifetime = l.len / sp + 0.05;    // erlischt genau am Ende der angesagten Bahn
            list.push(b);
        }
    }

    // ── b) Feuertornado: Wirbel, der langsam ueber das Feld wandert ──
    _startSpin(player) {
        const mx = this.centerX(), my = this.centerY();
        const near = FlhArt.nearTarget(player, mx, my, 330);
        const at = near ? { x: near.t.x, y: near.t.y } : { x: mx + this.face * 70, y: my + 16 };
        const room = FlhArt.room(typeof Game !== 'undefined' ? Game.world : null);
        if (room) {
            at.x = clamp(at.x, room.x + FLH_TORN_R + 4, room.x + room.w - FLH_TORN_R - 4);
            at.y = clamp(at.y, room.y + FLH_TORN_R + 4, room.y + room.h - FLH_TORN_R - 4);
        }
        this.spinAt = at;
        // Zugrichtung steht schon in der Ansage fest (Pfeile), nicht erst beim Loswirbeln
        this.spinDir = Math.atan2(at.y - my, at.x - mx) + randRange(-0.5, 0.5);
        this._set('spinWind', this.phase === 2 ? 0.66 : 0.9);
    }

    _spawnTornado() {
        if (!this.spinAt) return;
        const t = new FlhTornado(this.spinAt.x, this.spinAt.y, this.spinDir,
            this.phase === 2 ? 40 : 30, this.phase === 2 ? 6 : 6.8);
        this.tornado = t;
        if (typeof Game !== 'undefined' && Game.props) Game.props.push(t);
        FlhArt.burst(this.spinAt.x, this.spinAt.y, [FlhCfg.flame, FlhCfg.spark, FlhCfg.ear], 18, 150, 0.55, { kind: 'spark' });
        FlhArt.shake(4.4, 0.24);
    }

    _after() {
        this.cool = this.phase === 2 ? 0.55 : 1.05;
        this._set('pant', this.cool + 0.4);
    }

    // Ansagen am Boden: Maul-Aufleuchten bleibt an der Figur, hier kommen Bahnen und Wirbelkreis
    drawUnder(ctx, camera) {
        if (this.dead) return;
        const st = this.state;
        const k = this._k();
        if (st === 'ballWind' || st === 'ballFire') {
            const m = this._mouth();
            const p = camera.worldToScreen(m.x, m.y);
            for (const l of this.lanes) {
                LateWorldArt.lane(ctx, p.x, p.y, l.a, l.len, FLH_BAND_BIG * 2, st === 'ballFire' ? 1 : k, FlhCfg.warnBall);
            }
            return;
        }
        if (st === 'spinWind' && this.spinAt) {
            const p = camera.worldToScreen(this.spinAt.x, this.spinAt.y);
            LateWorldArt.warn(ctx, p.x, p.y, this.spinBand, k, FlhCfg.warn);
            LateWorldArt.chevrons(ctx, p.x, p.y, this.spinDir, k, FlhCfg.spark);
            return;
        }
        if (st === 'spinGo' && this.spinAt) {
            const p = camera.worldToScreen(this.spinAt.x, this.spinAt.y);
            LateWorldArt.warn(ctx, p.x, p.y, this.spinBand, 1, FlhCfg.warn);
        }
    }

    draw(ctx, camera) {
        const pos = camera.worldToScreen(this.x, this.y);
        const cx = pos.x + this.w / 2;
        const foot = pos.y + this.h;
        ctx.save();
        if (this.dead) {
            LateWorldArt.bossDeath(ctx, this, cx, foot - 36);
            ctx.translate(cx, foot);
            this._body(ctx, true);
            ctx.restore();
            return;
        }
        ctx.translate(cx, foot);
        this._body(ctx, false);
        ctx.restore();
    }

    // Glutbello mit Fusspunkt (0, 0); Zeichnung in FlhArt.dog
    _body(ctx, dead) {
        const t = Art.time + this.seed;
        const st = dead ? 'tot' : this.state;
        const k = this._k();
        const p2 = this.phase === 2;
        const intro = st === 'intro';
        const walk = this.moving && !dead ? Math.sin(this.step * 2) : 0;
        const ballWind = st === 'ballWind' ? k : 0;
        const ballFire = st === 'ballFire';
        const spinWind = st === 'spinWind' ? k : 0;
        const rest = st === 'pant';
        const jaw = dead ? 0 : Math.max(ballWind, ballFire ? 1 : 0, intro ? 0.4 : 0);
        const lift = ballWind * 3 + spinWind * 2 + (intro ? 3 : 0) - (rest ? 2 : 0);
        const bob = dead ? -1 : (this.moving ? Math.abs(walk) * 2.4 : Math.sin(t * 1.8) * 1.6) + lift;
        const squ = dead ? 0 : (this.moving ? Math.abs(walk) * 0.022 : Math.sin(t * 1.8) * 0.01);
        const legs = [
            Math.max(0, Math.sin(this.step * 2)) * 7,
            Math.max(0, Math.sin(this.step * 2 + Math.PI)) * 7,
        ];
        ctx.save();
        Kit915.scaleAt(ctx, 0, 0, 1 + squ, 1 - squ);
        ctx.scale(this.face * FLH_BOSS_S, FLH_BOSS_S);
        // Glut im Koerper: Phase 2 leuchtet durch die Risse
        if (!dead) Art.glow(ctx, -40, -140, 150, FlhCfg.crack, 0.1 + (p2 ? 0.14 : 0.04) + 0.04 * Math.sin(t * 5));
        FlhArt.dog(ctx, {
            c: FlhCfg, lw: 3.4, t, bob, legs, jaw,
            mood: dead ? 'tot' : 'wut',
            look: { x: this.look.x * this.face, y: this.look.y },
        });
        ctx.restore();
    }
}

FlhGlutbello.CYCLE1 = ['balls', 'spin', 'walk'];
FlhGlutbello.CYCLE2 = ['balls', 'spin', 'balls', 'walk'];
