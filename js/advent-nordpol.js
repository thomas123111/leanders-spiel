// ── Welt 69 (Advent): Nordpol-Dorf (Auftrag 1128, Qwen, 28.11.2026) ──
// Die Geruestfiguren sind durch echte Figuren ersetzt. Ein Kind erkennt sie auf den ersten Blick:
// kleine boese Weihnachtsmaenner in rot mit weissem Bart und schiefer Muetze, der Schluesseltraeger
// im goldenen Mantel mit Gloeckchen an der Muetze, und der Schlittenkoenig Frost als grosser
// Weihnachtsmann im fliegenden Schlitten ueber der Arena.
//
// NASTY SANTA (drei Rollen, eine Klasse):
//   Kugel-Werfer - wirft glitzernde Weihnachtskugeln auf Mark und die Freunde.
//   Ketten-Peitsche - holt mit der Lichterkette aus; die angesagte Bahn ist genau die Trefferbahn.
//   Schlafstaub-Streuer - streut Schlafstaub: wer getroffen wird, schlaeft kurz ein (Zustand Schlaf).
// Schluesseltraeger - goldener Mantel, Gloeckchen an der Muetze, etwas fixer und zaehher.
//
// Boss SCHLITTENKOENIG FROST (148 LP vor der zentralen Hochrechnung, fliegt):
//   Laser-Kugeln  - drei leuchtende Kugeln mit Lichtspur in angesagten Bahnen.
//   Ketten-Peitsche - riesige Lichterkette, Bahn angesagt, trifft in der Bahn.
//   Schlafzauber-Wirbelsturm - ein Wirbel aus glitzerndem Schlafstaub wandert durch die Arena;
//     die angesagte Bahn (Breite = 2 x Wirbelradius) ist genau das Schlaeffeld.
//   Bei wenig Leben landet der Schlitten sichtbar und er ist schwindelig (Sternchen, kurz wehrlos).
//
// Nur die Wirkungen, die in ADVENT-SPEZ.md Abschnitt 5 stehen: Schaden (Kugeln, Ketten) und Schlaf
// (Staubb, Wirbel). Kein Gift, kein Schleim, keine neuen Zustaende. Die zentrale Mindestdauer fuer
// Ansagen (BOSS_TELL_MIN in js/main.js) gilt: jede Vorwarnung traegt einen Namen aus BOSS_TELL_STATE
// (`...Wind`). Freunde verschwinden nie: ein toedlicher Treffer haut Juri und das Krokodil nur um.

const NpCfg = {
    red: '#c22a35', redMid: '#9c1f2a', redDark: '#6d1220',
    fur: '#fdf7ee', furShade: '#dbe6f2',
    gold: '#e8b23a', goldMid: '#c1861d', goldDark: '#8a5a10',
    bell: '#ffd23f',
    belt: '#2c1a12', buckle: '#ffd23f',
    boot: '#241812', bootMid: '#3d2818',
    skin: '#ffd9b8', skinDark: '#e8ab84', nose: '#ff8f7d',
    beard: '#f6f9ff', beardShade: '#d7e2f0',
    eyeWhite: '#fffdf6', iris: '#3f7ec0', evil: '#ff3b3b',
    mitten: '#241812', mittenMid: '#4a3322',
    wire: '#274a35',
    bulbs: ['#ffd23f', '#ff5a5a', '#6fd6ff', '#7dff9a', '#ff9de2'],
    dust: '#cfc4ff', dustDeep: '#8f7fd8', dustLight: '#f2ecff', starDust: '#ffe35a',
    baubles: ['#e0313e', '#ffd23f', '#5aa9ff', '#43c76f', '#b06fe8'],
    ice: '#9fd8ff', iceDeep: '#3f88c8', frost: '#d8f2ff',
    sleigh: '#b8202e', sleighMid: '#8c1424', sleighDark: '#5e0c1a',
    goldTrim: '#ffd23f', goldTrimMid: '#d9a41f',
    auroraA: '#6fe3b4', auroraB: '#7fb8ff',
    warn: '#ff5a3d', warnChain: '#ffb02e', warnSleep: '#9a7fe8', warnIce: '#3fa8d8',
};

// Hoechstens so viele eigene Geschosse gleichzeitig unterwegs (Muster Welt 65)
const NP_SHOT_CAP = 16;
const NP_DUST_CAP = 10;
const NP_STORM_CAP = 1;

// Eine Zahl pro Angriff: Zeichnen und Trefferrechnung lesen dieselbe Konstante (Hausregel Welt 62).
const BAUB_R = 8;                              // Radius einer Weihnachtskugel
const BAUB_LANE_W = 2 * (BAUB_R + 14);         // angesagte Bahn = Kugel + Marks halbe Breite (28/2)
const LASER_R = 9;                             // Radius einer Laser-Kugel
const LASER_LANE_W = 2 * (LASER_R + 14);       // deren angesagte Bahn
const DUST_R = 13;                             // Radius eines Schlafstaub-Kuelschens
const CHAIN_HALF_S = 20;                       // kleine Kettenpeitsche: halbe Bahnbreite = Trefferbreite
const CHAIN_HALF_B = 30;                       // Boss-Kettenpeitsche
const STORM_R = 42;                            // Schlafzauber-Wirbel: Radius (Ansage = Treffer)
const SLEEP_DUST = 2.2;                        // Sekunden Schlaf nach Schlafstaub
const SLEEP_STORM = 1.8;                       // Sekunden Schlaf im Wirbel

const NpArt = {
    // Schaden an Mark ueber die Engine (Wackeln, Ton, roter Rand); ohne Engine direkt.
    hurt(player, amount, angle, force) {
        if (typeof Game !== 'undefined' && Game.player === player && typeof Game.hurtPlayer === 'function') {
            Game.hurtPlayer(amount, angle, force);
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

    // Begleiter treffen: nie verschwinden lassen, ein toedlicher Treffer haut nur um.
    hitCompanion(c, amount) {
        if (c.hp - amount <= 0) c.knockOut(7);
        else c.takeDamage(amount);
        this.burst(c.x + (c.w || 20) / 2, c.y + (c.h || 20) / 2, [NpCfg.redDark, '#ffffff'], 9, 130, 0.42, { kind: 'star' });
    },

    // Schlaf (Zustand aus dem Geruest, Welt 48): wirkt auf Mark und die Freunde, ohne Schaden.
    // Die Schonzeit (sleepGuard) liegt beim Zustand selbst - pro Treffer wirkt er hoechstens einmal.
    sleep(t, seconds) {
        if (!t || t.dead) return false;
        if (typeof t.sleep !== 'function') return false;
        if (!t.sleep(seconds)) return false;
        this.burst(t.x + (t.w || 20) / 2, t.y - 8, [NpCfg.dustLight, NpCfg.starDust, '#ffffff'], 8, 60, 0.7, { kind: 'star' });
        return true;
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

    // Naechster Ziel-Punkt (Mark oder ein Freund)
    nearTarget(player, x, y, maxD) {
        let best = null;
        for (const t of this.targets(player)) {
            const d = Math.hypot(t.x - x, t.y - y);
            if (d > maxD) continue;
            if (!best || d < best.d) best = { t, d };
        }
        return best;
    },

    // Flaeche: trifft Mark und die Freunde innerhalb von R, jeder hoechstens einmal (hit-Liste).
    areaHit(x, y, R, amount, hit, world) {
        const player = typeof Game !== 'undefined' ? Game.player : null;
        let getroffen = 0;
        for (const t of this.targets(player)) {
            if (hit && hit.indexOf(t.ref) >= 0) continue;
            if (t.ref.dead || t.ref.koTimer > 0) continue;
            if (Math.hypot(t.x - x, t.y - y) > R + Math.max(t.w, t.h) / 2) continue;
            if (hit) hit.push(t.ref);
            getroffen++;
            if (t.isPlayer) this.hurt(t.ref, amount, Math.atan2(t.y - y, t.x - x), 150);
            else this.hitCompanion(t.ref, amount);
        }
        return getroffen;
    },

    // Schlaefeld: alle, deren Mitte in der angesagten Bahn liegt (laengs 0..len, quer <= half).
    // Die Bahn wird exakt so gezeichnet, wie hier gerechnet wird (Ansage = Treffer).
    stripHit(x, y, dx, dy, len, half, hit, apply) {
        const player = typeof Game !== 'undefined' ? Game.player : null;
        let getroffen = 0;
        for (const t of this.targets(player)) {
            if (hit && hit.indexOf(t.ref) >= 0) continue;
            if (t.ref.dead || t.ref.koTimer > 0) continue;
            const rx = t.x - x, ry = t.y - y;
            const along = rx * dx + ry * dy;
            if (along < -2 || along > len + 2) continue;
            if (Math.abs(rx * dy - ry * dx) > half) continue;
            if (hit) hit.push(t.ref);
            getroffen++;
            apply(t);
        }
        return getroffen;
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

    // Wie weit reicht ein Strahl von (x,y) in Richtung (dx,dy) bis zur Wand?
    ray(world, x, y, dx, dy, max) {
        if (!world || !world.collideRect) return max;
        for (let d = 10; d <= max; d += 8) {
            const px = x + dx * d, py = y + dy * d;
            if (world.collideRect({ x: px - 6, y: py - 6, w: 12, h: 12 }).length) return d - 8;
        }
        return max;
    },

    // Glitzer-Partikel fuer Kugel, Staub und Kettenlicht
    sparkleFx(x, y, colors, n) {
        this.burst(x, y, colors, n || 7, 120, 0.45, { kind: 'spark' });
    },

    // ── Weihnachtskugel (glatt, mit Kappenring und Lichtblick) ──
    bauble(ctx, x, y, r, color, t) {
        Art.glow(ctx, x, y, r * 2.1, color, 0.3);
        Art.body(ctx, x, y, r, r, color, { lineWidth: 1.2 });
        Art.box(ctx, x - r * 0.34, y - r - 2.2, r * 0.68, 3.2, 1, NpCfg.goldTrimMid, { lineWidth: 0.9 });
        ctx.strokeStyle = Art.alpha('#ffffff', 0.9);
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(x, y, r * 0.62, -2.4, -1.2);
        ctx.stroke();
        if (t !== undefined) {
            ctx.fillStyle = Art.alpha('#ffffff', 0.55 + 0.35 * Math.sin(t * 9));
            ctx.beginPath();
            ctx.arc(x + r * 0.4, y - r * 0.35, 1.1, 0, TAU);
            ctx.fill();
        }
    },

    // ── Lichterkette: Draht mit leuchtenden Birnen, von (x0,y0) nach (x1,y1) (Bildschirmkoordinaten) ──
    chain(ctx, x0, y0, x1, y1, bow, t, lw) {
        const dx = x1 - x0, dy = y1 - y0;
        const len = Math.hypot(dx, dy) || 1;
        const px = -dy / len, py = dx / len;
        const w = bow === undefined ? Math.min(22, len * 0.3) : bow;
        const mx = (x0 + x1) / 2 + px * w, my = (y0 + y1) / 2 + py * w;
        ctx.strokeStyle = NpCfg.wire;
        ctx.lineWidth = lw || 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(mx, my, x1, y1);
        ctx.stroke();
        for (let i = 0; i <= 6; i++) {
            const s = i / 6;
            const bx = (1 - s) * (1 - s) * x0 + 2 * (1 - s) * s * mx + s * s * x1;
            const by = (1 - s) * (1 - s) * y0 + 2 * (1 - s) * s * my + s * s * y1;
            const col = NpCfg.bulbs[i % NpCfg.bulbs.length];
            const lit = 0.55 + 0.45 * Math.sin(t * 7 + i * 1.7);
            Art.glow(ctx, bx, by, 7, col, 0.35 * lit + 0.15);
            Art.body(ctx, bx, by, 2.4, 2.9, col, { highlight: false, lineWidth: 0.8 });
        }
    },

    // ── Schlafstaebchen: weicher lavendelfarbener Kuelschen mit Sternchen ──
    dustPuff(ctx, x, y, r, t) {
        Art.glow(ctx, x, y, r * 2.2, NpCfg.dust, 0.34);
        for (let i = 0; i < 4; i++) {
            const a = t * 2.6 + i * (TAU / 4);
            Art.body(ctx, x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.34, r * 0.62, r * 0.52,
                i % 2 ? NpCfg.dust : NpCfg.dustLight, { highlight: false, outline: false });
        }
        Art.body(ctx, x, y, r * 0.72, r * 0.62, NpCfg.dustLight, { lineWidth: 1 });
        for (let i = 0; i < 3; i++) {
            const a = -t * 3.2 + i * 2.1;
            Art.star(ctx, x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.7, 1.6, NpCfg.starDust, { lineWidth: 0.7 });
        }
    },

    // ── Schlitten (von vorn): rote Wanne, goldene Schwuenge, Kufen, Geschenkberg dahinter ──
    // sleigh(ctx, x, y, s, front, landed) - front false = Teil hinter dem Koenig, true = Wanne vorn.
    sleigh(ctx, x, y, s, front, t) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(s, s);
        if (!front) {
            // Geschenkberg hinter der Lehne
            const gifts = [[-26, -30, 11, 9, NpCfg.baubles[3], NpCfg.goldTrim], [24, -32, 10, 8, NpCfg.auroraB, NpCfg.red], [0, -38, 12, 9, NpCfg.gold, NpCfg.redMid]];
            for (const g of gifts) {
                Art.box(ctx, g[0] - g[2] / 2, g[1] - g[3] / 2, g[2], g[3], 1.8, g[4], { lineWidth: 1.2 });
                Art.box(ctx, g[0] - 1, g[1] - g[3] / 2, 2, g[3], 0.8, g[5], { lineWidth: 0.8, outline: false });
            }
            // hohe Lehne mit Krone-Muster
            Art.shape(ctx, g => {
                g.moveTo(-30, -8);
                g.lineTo(-30, -34);
                g.quadraticCurveTo(-24, -42, -14, -36);
                g.quadraticCurveTo(-6, -44, 0, -38);
                g.quadraticCurveTo(6, -44, 14, -36);
                g.quadraticCurveTo(24, -42, 30, -34);
                g.lineTo(30, -8);
                g.closePath();
            }, { x: -30, y: -44, w: 60, h: 38 }, NpCfg.sleigh, { glossy: true, lineWidth: 1.5 });
            Art.box(ctx, -31, -36, 62, 4.4, 2.2, NpCfg.goldTrim, { lineWidth: 1.1 });
        } else {
            // Kufen
            for (const sgn of [-1, 1]) {
                ctx.strokeStyle = NpCfg.goldTrimMid;
                ctx.lineWidth = 3.4;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(sgn * -26, 4);
                ctx.lineTo(sgn * 30, 4);
                ctx.quadraticCurveTo(sgn * 40, 4, sgn * 40, -6);
                ctx.stroke();
                Art.box(ctx, sgn * 22 - 1.6, -8, 3.2, 12, 1.4, NpCfg.goldTrimMid, { lineWidth: 0.9, outline: false });
            }
            // vordere Wanne mit Zierleiste
            Art.shape(ctx, g => {
                g.moveTo(-34, -12);
                g.quadraticCurveTo(-38, -2, -30, 0);
                g.lineTo(30, 0);
                g.quadraticCurveTo(38, -2, 34, -12);
                g.quadraticCurveTo(0, -18, -34, -12);
                g.closePath();
            }, { x: -38, y: -18, w: 76, h: 20 }, NpCfg.sleigh, { glossy: true, lineWidth: 1.5 });
            Art.box(ctx, -33, -12, 66, 3.6, 1.8, NpCfg.goldTrim, { lineWidth: 1 });
            // Frost am Rand
            ctx.strokeStyle = Art.alpha(NpCfg.frost, 0.8);
            ctx.lineWidth = 1;
            for (let i = 0; i < 5; i++) {
                const fx = -24 + i * 12;
                ctx.beginPath();
                ctx.moveTo(fx, -8);
                ctx.lineTo(fx + Math.sin(t * 3 + i) * 1.5, -3);
                ctx.stroke();
            }
        }
        ctx.restore();
    },

    // ── Ganze Figur: Weihnachtsmann von vorn, klarer Umriss, Fusspunkt (0, 0) ──
    // Ein Satz Einheiten = kleiner Wichtel-Santa; der Boss zeichnet dieselbe Figur groesser.
    // p = { c, lw, t, bob, walk, mood, look, role, tilt, gold (Mantel), bell, crown, arm (0..1 Heben),
    //       boss, seated }
    figure(ctx, p) {
        const lw = p.lw, t = p.t;
        const bob = p.bob || 0;
        const hip = -10 - bob;                       // Huefthoehe; der Oberkoerper hebt und senkt sich
        const mood = p.mood || 'calm';
        const coat = p.gold ? [NpCfg.gold, NpCfg.goldMid, NpCfg.goldDark] : [NpCfg.red, NpCfg.redMid, NpCfg.redDark];
        const arm = p.arm || 0;

        // ── Beine + Stiefel ──
        const step = p.walk || 0;
        for (const s of [-1, 1]) {
            const lift = Math.max(0, s * step) * 2.2;
            Art.box(ctx, s * 4.6 - 2.6, hip + 2.2, 5.2, -hip - 4.4 - lift, 1.6, NpCfg.redDark, { lineWidth: lw * 0.8 });
            Art.box(ctx, s * 4.9 - 3.4, -4 - lift, 6.8, 4 + lift, 1.6, NpCfg.boot, { lineWidth: lw });
            Art.box(ctx, s * 4.9 - 3.4, -4 - lift, 6.8, 1.6, 0.8, NpCfg.bootMid, { lineWidth: 0.7, outline: false });
        }

        // ── Koerper: runder roter Rock mit weissem Saum und schwarzem Guertel ──
        const top = hip - 14;
        Art.shape(ctx, g => {
            g.moveTo(-7.2, hip + 2.6);
            g.bezierCurveTo(-13.4, hip + 1, -13.8, hip - 8, -10, hip - 13);
            g.bezierCurveTo(-8, top - 1.6, 8, top - 1.6, 10, hip - 13);
            g.bezierCurveTo(13.8, hip - 8, 13.4, hip + 1, 7.2, hip + 2.6);
            g.quadraticCurveTo(0, hip + 4.8, -7.2, hip + 2.6);
            g.closePath();
        }, { x: -13.8, y: top - 1.6, w: 27.6, h: 20.6 }, coat[0], { glossy: true, lineWidth: lw });
        // weisser Saum
        Art.shape(ctx, g => {
            g.moveTo(-7.6, hip + 2.8);
            g.quadraticCurveTo(0, hip + 5, 7.6, hip + 2.8);
            g.quadraticCurveTo(0, hip + 8.4, -7.6, hip + 2.8);
            g.closePath();
        }, { x: -7.6, y: hip + 2.6, w: 15.2, h: 6 }, NpCfg.fur, { lineWidth: lw * 0.8 });
        // weisse Knopfleiste + Guertel
        Art.box(ctx, -1.7, top + 1.6, 3.4, 9.4, 1.4, NpCfg.fur, { lineWidth: lw * 0.7 });
        Art.box(ctx, -12.6, hip - 6.6, 25.2, 4.4, 1.6, NpCfg.belt, { lineWidth: lw * 0.8 });
        Art.box(ctx, -2.6, hip - 7.4, 5.2, 6, 1.4, NpCfg.buckle, { lineWidth: lw * 0.8 });

        // ── Arme (fausthoch beim Ausholen, tiefer im Stand) ──
        const paw = (s, hx, hy, col) => {
            const sx = s * 9, sy = top + 4.4;
            const mx = (sx + hx) / 2 + s * 1.8, my = (sy + hy) / 2 + 1.4;
            Art.limb(ctx, sx, sy, mx, my, 4.6, col, { lineWidth: lw });
            Art.limb(ctx, mx, my, hx, hy, 4, col, { lineWidth: lw });
            Art.body(ctx, hx, hy, 2.9, 2.7, NpCfg.mitten, { lineWidth: lw * 0.85 });
        };
        const swing = mood === 'attack' ? 1 : arm;
        const handL = { x: -8.4 - swing * 4.2, y: hip - 7.4 - swing * 6.2 + Math.sin(t * 3 + 1) * 0.5 };
        const handR = { x: 8.8 + swing * 5.4, y: hip - 6.4 - swing * 7.4 + Math.sin(t * 3) * 0.5 };
        paw(-1, handL.x, handL.y, coat[1]);
        paw(1, handR.x, handR.y, coat[0]);

        // Rollen-Requisite in der rechten Faust
        if (p.role === 'bauble') {
            this.bauble(ctx, handR.x + 2.6, handR.y - 2.4, 4.4, NpCfg.baubles[(p.bseed || 0) % NpCfg.baubles.length], t);
        } else if (p.role === 'chain') {
            this.chain(ctx, handR.x, handR.y, handR.x + 9 + swing * 6, handR.y - 8 - swing * 9, 6, t, 1.6);
        } else if (p.role === 'dust') {
            Art.shape(ctx, g => {
                g.moveTo(handL.x - 3.4, handL.y);
                g.quadraticCurveTo(handL.x - 4.4, handL.y + 6.4, handL.x, handL.y + 7);
                g.quadraticCurveTo(handL.x + 4.4, handL.y + 6.4, handL.x + 3.4, handL.y);
                g.quadraticCurveTo(handL.x, handL.y - 2.2, handL.x - 3.4, handL.y);
                g.closePath();
            }, { x: handL.x - 4.6, y: handL.y - 2.4, w: 9.2, h: 10 }, NpCfg.dustDeep, { lineWidth: lw * 0.85 });
            Art.star(ctx, handL.x, handL.y - 4.6 + Math.sin(t * 4) * 1.2, 1.5, NpCfg.starDust, { lineWidth: 0.6 });
        }

        // ── Kopf ──
        const hx = 0.8, hy = top - 6.6;
        Art.body(ctx, hx, hy, 7.4, 6.9, NpCfg.skin, { glossy: true, lineWidth: lw });
        // grosser weisser Bart (drei Flaumwolken) + Schnurrbart
        Art.shape(ctx, g => {
            g.moveTo(hx - 7.4, hy + 0.6);
            g.quadraticCurveTo(hx - 8.6, hy + 8, hx - 4.4, hy + 10.6);
            g.quadraticCurveTo(hx, hy + 13.4, hx + 4.4, hy + 10.6);
            g.quadraticCurveTo(hx + 8.6, hy + 8, hx + 7.4, hy + 0.6);
            g.quadraticCurveTo(hx, hy + 4.4, hx - 7.4, hy + 0.6);
            g.closePath();
        }, { x: hx - 8.6, y: hy + 0.4, w: 17.2, h: 13 }, NpCfg.beard, { lineWidth: lw * 0.85 });
        Art.body(ctx, hx - 4.4, hy + 9.4, 2.6, 2.2, NpCfg.beardShade, { highlight: false, outline: false });
        Art.body(ctx, hx + 4.6, hy + 8.6, 2.4, 2, NpCfg.beardShade, { highlight: false, outline: false });
        for (const s of [-1, 1]) {
            Art.body(ctx, hx + s * 2.9, hy + 4.4, 3.2, 2.1, NpCfg.beard, { lineWidth: lw * 0.7 });
        }
        if (p.boss) {
            // Eiszapfen im Bart
            for (const s of [-1, 0, 1]) {
                Art.shape(ctx, g => {
                    const ix = hx + s * 4.2, iy = hy + 10.4 + Math.abs(s) * -1.4;
                    g.moveTo(ix - 1.1, iy);
                    g.lineTo(ix + 1.1, iy);
                    g.lineTo(ix, iy + 3.6 + Math.sin(t * 2 + s) * 0.5);
                    g.closePath();
                }, { x: hx + s * 4.2 - 1.1, y: hy + 9, w: 2.2, h: 5.4 }, NpCfg.frost, { lineWidth: 0.7 });
            }
        }

        // Nase, Augen, bose Augenbrauen
        Art.body(ctx, hx + 0.6, hy + 2.6, 2.2, 1.9, NpCfg.nose, { lineWidth: lw * 0.7 });
        const look = p.look || { x: 0, y: 0 };
        const ey = hy - 1.4;
        if (mood === 'dead') {
            LateWorldArt.xEyes(ctx, hx, ey, 1.8, 3.9);
        } else if (mood === 'dizzy') {
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = lw * 0.85;
            for (const s of [-1, 1]) {
                ctx.beginPath();
                for (let i = 0; i <= 14; i++) {
                    const a = i * 0.75 + t * 6 * s, r = 0.2 + i * 0.1;
                    const xx = hx + s * 3.9 + Math.cos(a) * r, yy = ey + Math.sin(a) * r;
                    if (i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy);
                }
                ctx.stroke();
            }
        } else {
            for (const s of [-1, 1]) {
                Art.eye(ctx, hx + s * 3.9, ey, 2.3, { x: look.x, y: look.y }, {
                    angry: mood === 'attack' || mood === 'angry',
                    side: s < 0 ? 'left' : 'right',
                    iris: p.boss ? NpCfg.iceDeep : NpCfg.iris, sclera: NpCfg.eyeWhite,
                    open: mood === 'tired' ? 0.5 : 1,
                });
            }
        }
        if (!p.boss && mood !== 'dead' && mood !== 'dizzy') {
            // das bose Funkeln in den Augen
            Art.glow(ctx, hx, ey, 10, NpCfg.evil, 0.16 + 0.1 * Math.sin(t * 5));
            ctx.fillStyle = Art.alpha('#ffffff', 0.85);
            ctx.beginPath();
            ctx.arc(hx - 3 + 1, ey - 0.8, 0.6, 0, TAU);
            ctx.arc(hx + 3 + 1, ey - 0.8, 0.6, 0, TAU);
            ctx.fill();
        }
        Art.mouth(ctx, hx + 0.4, hy + 6.4, 4.6, mood === 'attack' ? 'open' : (mood === 'dizzy' || mood === 'tired') ? 'o' : 'angry',
            { color: NpCfg.redDark });

        // ── Zipfelmuetze (klein schief, beim Koenig gerade) ──
        const tilt = p.tilt === undefined ? 0 : p.tilt;
        const by = hy - 4.6;
        ctx.save();
        ctx.translate(hx, by);
        ctx.rotate(tilt);
        Art.shape(ctx, g => {
            g.moveTo(-8.2, 1.2);
            g.quadraticCurveTo(-8, -8.4, -1.4, -10.4);
            g.quadraticCurveTo(6.6, -12.6, 11.2 - (p.boss ? 3.4 : 0), -6.4 - (p.boss ? 2 : 0));
            g.quadraticCurveTo(12.4, -2.4, 8.2, 1.2);
            g.closePath();
        }, { x: -8.2, y: -12.6, w: 21, h: 14.4 }, coat[0], { glossy: true, lineWidth: lw });
        Art.box(ctx, -9.2, 0, 18.4, 3.6, 1.8, NpCfg.fur, { lineWidth: lw * 0.85 });
        const tx = p.boss ? 7.6 : 11.6, ty = p.boss ? -8.6 : -6.6;
        if (p.bell) {
            Art.body(ctx, tx + 1.4, ty - 1.4, 2.6, 2.6, NpCfg.fur, { lineWidth: lw * 0.8 });
            Art.body(ctx, tx + 1.6, ty + 2.6, 2.8, 2.6, NpCfg.bell, { lineWidth: lw * 0.8 });
            Art.box(ctx, tx + 0.4, ty + 3.8, 2.4, 1.2, 0.5, NpCfg.goldDark, { lineWidth: 0.6, outline: false });
            Art.shine(ctx, tx + 0.8, ty + 1.8, 0.9, 1.2, -0.5, 0.5);
        } else {
            Art.body(ctx, tx + 1.6, ty - 0.4, 3, 3, NpCfg.fur, { lineWidth: lw * 0.85 });
        }
        ctx.restore();

        // ── Krone des Schlittenkoenigs ──
        if (p.crown) {
            const cy2 = hy - 9.2;
            Art.shape(ctx, g => {
                g.moveTo(-6.4, cy2 + 2.6);
                g.lineTo(-6.4, cy2 - 2.4);
                g.lineTo(-3, cy2 + 0.4);
                g.lineTo(0, cy2 - 4);
                g.lineTo(3, cy2 + 0.4);
                g.lineTo(6.4, cy2 - 2.4);
                g.lineTo(6.4, cy2 + 2.6);
                g.closePath();
            }, { x: hx - 6.4, y: cy2 - 4, w: 12.8, h: 7 }, NpCfg.goldTrim, { lineWidth: lw * 0.8 });
            Art.body(ctx, hx, cy2 + 0.6, 1.3, 1.3, NpCfg.red, { highlight: false, lineWidth: lw * 0.6 });
            Art.glow(ctx, hx, cy2, 12, NpCfg.goldTrim, 0.3 + 0.12 * Math.sin(t * 4));
        }
        return { hip, hy, ey, top };
    },
};

// ══════════════════════════════════════════
// ── Weihnachtskugel (Kugel-Werfer und Boss-Laser-Kugeln) ──
// ══════════════════════════════════════════

// Fliegt geradeaus auf ein angesagtes Ziel. Die Engine wuerde sie beim ersten Treffer loeschen und
// haette keinen Weg fuer die Freunde - also owner 'lobber' (Muster js/unicorn.js:423): der Treffer
// wird selbst gerechnet, Mark und die Freunde werden beide erfasst.
class NpBaubleShot extends Projectile {
    constructor(x, y, angle, speed, damage, o = {}) {
        const sp = speed || 210;
        super(x, y, Math.cos(angle) * sp, Math.sin(angle) * sp, damage || 1, 'lobber', 90);
        this.radius = o.laser ? LASER_R : BAUB_R;
        this.lifetime = o.life || 1.7;
        this.color = o.color || NpCfg.baubles[randInt(0, NpCfg.baubles.length - 1)];
        this.laser = !!o.laser;
        this.seed = Math.random() * 10;
        this.trail = [];
    }

    update(dt, world) {
        if (this.laser) {
            this.trail.push({ x: this.x, y: this.y });
            if (this.trail.length > 12) this.trail.shift();
        }
        super.update(dt, world);
        if (this.dead) {
            NpArt.sparkleFx(this.x, this.y, [this.color, '#ffffff'], 7);
            return;
        }
        const player = typeof Game !== 'undefined' ? Game.player : null;
        const cx = this.x, cy = this.y;
        if (player && !player.dead && player.iFrames <= 0) {
            const px = player.x + player.w / 2, py = player.y + player.h / 2;
            if (Math.hypot(cx - px, cy - py) < this.radius + player.w / 2) {
                NpArt.hurt(player, this.damage, Math.atan2(this.vy, this.vx), 140);
                NpArt.sparkleFx(cx, cy, [this.color, '#ffffff'], 9);
                this.dead = true;
                return;
            }
        }
        for (const c of NpArt.companions()) {
            const w = c.w || 20, h = c.h || 20;
            if (Math.hypot(cx - (c.x + w / 2), cy - (c.y + h / 2)) >= this.radius + Math.max(w, h) / 2) continue;
            NpArt.hitCompanion(c, this.damage);
            NpArt.sparkleFx(cx, cy, [this.color, '#ffffff'], 9);
            this.dead = true;
            return;
        }
        if (typeof FX !== 'undefined' && Math.random() < dt * (this.laser ? 30 : 9)) {
            FX.burst(cx, cy, this.laser ? [NpCfg.frost, NpCfg.ice, '#ffffff'] : [this.color], 1, 35, 0.36, { kind: 'spark' });
        }
    }

    draw(ctx, camera) {
        const p = camera.worldToScreen(this.x, this.y);
        if (this.laser && this.trail.length > 1) {
            // Lichtspur: abnehmend helle Punkte der letzten Bilder
            for (let i = 0; i < this.trail.length; i++) {
                const q = camera.worldToScreen(this.trail[i].x, this.trail[i].y);
                const k = i / this.trail.length;
                ctx.fillStyle = Art.alpha(NpCfg.frost, 0.1 + k * 0.4);
                ctx.beginPath();
                ctx.arc(q.x, q.y, 1.2 + k * this.radius * 0.5, 0, TAU);
                ctx.fill();
            }
            Art.glow(ctx, p.x, p.y, this.radius * 3.2, NpCfg.ice, 0.5);
        }
        NpArt.bauble(ctx, p.x, p.y, this.radius, this.laser ? NpCfg.frost : this.color, Art.time + this.seed);
        if (this.laser) {
            Art.ring(ctx, p.x, p.y, this.radius * 1.35, NpCfg.ice, 1.6, 0.8);
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(p.x, p.y, 2, 0, TAU);
            ctx.fill();
        }
    }
}

// ══════════════════════════════════════════
// ── Schlafstaub-Kuelschen (Schlafstaub-Streuer) ──
// ══════════════════════════════════════════

// Langsames Kuelschen aus glitzerndem Schlafstaub: kein Schaden, nur Schlaf (Zustand aus Welt 48).
// owner 'lobber' - die Engine kennt keinen Schlaf-Treffer, das Kuelschen rechnet selbst.
class SleepPuff extends Projectile {
    constructor(x, y, angle, speed) {
        const sp = speed || 150;
        super(x, y, Math.cos(angle) * sp, Math.sin(angle) * sp, 0, 'lobber', 60);
        this.radius = DUST_R;
        this.lifetime = 1.7;
        this.seed = Math.random() * 10;
        this.hit = [];
    }

    update(dt, world) {
        super.update(dt, world);
        if (this.dead) return;
        const player = typeof Game !== 'undefined' ? Game.player : null;
        for (const t of NpArt.targets(player)) {
            if (this.hit.indexOf(t.ref) >= 0) continue;
            if (t.ref.dead || t.ref.koTimer > 0) continue;
            if (Math.hypot(this.x - t.x, this.y - t.y) > this.radius + Math.max(t.w, t.h) / 2) continue;
            this.hit.push(t.ref);
            NpArt.sleep(t.ref, SLEEP_DUST);
        }
        if (typeof FX !== 'undefined' && Math.random() < dt * 22) {
            FX.burst(this.x + randRange(-6, 6), this.y + randRange(-6, 6), [NpCfg.dust, NpCfg.dustLight, NpCfg.starDust], 1, 30, 0.5, { kind: 'spark' });
        }
    }

    draw(ctx, camera) {
        const p = camera.worldToScreen(this.x, this.y);
        NpArt.dustPuff(ctx, p.x, p.y, this.radius, Art.time + this.seed);
    }
}

// ══════════════════════════════════════════
// ── Lichtketten-Peitschenschlag (Ketten-Peitsche, kleiner und Boss) ──
// ══════════════════════════════════════════

// Die Ketzenspitze saust in der angesagten Bahn nach vorn. Getroffen, wessen Mitte die Spitze
// innerhalb der halben Bahnbreite erwischt - dieselbe Zahl, mit der die Bahn gemalt wurde.
class ChainStrike extends Projectile {
    constructor(x, y, angle, len, half, damage, speed) {
        const sp = speed || 640;
        super(x, y, Math.cos(angle) * sp, Math.sin(angle) * sp, damage || 1, 'lobber', 120);
        this.angle = angle;
        this.x0 = x; this.y0 = y;
        this.len = len;
        this.half = half;
        this.radius = half;
        this.lifetime = len / sp + 0.25;
        this.hit = [];
        this.seed = Math.random() * 10;
    }

    update(dt, world) {
        this.age += dt;
        this.lifetime -= dt;
        const ahead = Math.hypot(this.x - this.x0, this.y - this.y0) + Math.hypot(this.vx, this.vy) * dt;
        if (this.lifetime <= 0) { this.dead = true; return; }
        if (world && world.isWall(this.x + this.vx * dt, this.y + this.vy * dt) && ahead > 24) {
            this.dead = true;
            NpArt.sparkleFx(this.x, this.y, NpCfg.bulbs, 6);
            return;
        }
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        const applied = t => {
            if (t.isPlayer) NpArt.hurt(t.ref, this.damage, this.angle, 150);
            else NpArt.hitCompanion(t.ref, this.damage);
            NpArt.sparkleFx(t.x, t.y, NpCfg.bulbs, 8);
        };
        // stripHit braucht die Richtung als Einheitsvektor; das Trefferfenster reicht bis
        // exakt an das angesagte Bahnende (nie weiter, damit auch die Zielmitte dort trifft)
        NpArt.stripHit(this.x0, this.y0, Math.cos(this.angle), Math.sin(this.angle),
            Math.min(ahead, this.len), this.half, this.hit, applied);
        // die Bahn ist abgefahren - Spitze am Ende ankommen lassen und auflösen
        if (Math.hypot(this.x - this.x0, this.y - this.y0) >= this.len) this.dead = true;
    }

    draw(ctx, camera) {
        const tip = camera.worldToScreen(this.x, this.y);
        const backDist = Math.min(120, Math.hypot(this.x - this.x0, this.y - this.y0) + 60);
        const back = camera.worldToScreen(this.x - Math.cos(this.angle) * backDist, this.y - Math.sin(this.angle) * backDist);
        Art.glow(ctx, tip.x, tip.y, this.half * 1.5, NpCfg.warnChain, 0.34);
        NpArt.chain(ctx, back.x, back.y, tip.x, tip.y, 14, Art.time + this.seed, 2.6);
        Art.ring(ctx, tip.x, tip.y, this.half * 0.7, NpCfg.warnChain, 2, 0.6);
    }
}

// ══════════════════════════════════════════
// ── Schlafzauber-Wirbelsturm (nur der Boss) ──
// ══════════════════════════════════════════

// Ein Wirbel aus glitzerndem Schlafstaub wandert in der angesagten Bahn durch die Arena.
// Wer in seinem Kreis steht, schlaeft kurz ein - jeder nur einmal pro Wirbel.
// owner 'lobber': die Engine kennt keinen Schlaf-Treffer.
class SleepStorm extends Projectile {
    constructor(x, y, angle, speed, maxRange) {
        const sp = speed || 125;
        super(x, y, Math.cos(angle) * sp, Math.sin(angle) * sp, 0, 'lobber', 60);
        this.radius = STORM_R;
        this.x0 = x; this.y0 = y;
        this.maxRange = maxRange || 420;
        this.lifetime = this.maxRange / sp + 0.6;
        this.seed = Math.random() * 10;
        this.hit = [];
        this.spin = 0;
    }

    update(dt, world) {
        this.age += dt;
        this.spin += dt * 5.5;
        this.lifetime -= dt;
        if (this.lifetime <= 0) { this.dead = true; return; }
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        // der Wirbel endet genau am Ende der angesagten Bahn (Muster Welle, Welt 65)
        if (Math.hypot(this.x - this.x0, this.y - this.y0) >= this.maxRange) {
            NpArt.burst(this.x, this.y, [NpCfg.dust, NpCfg.dustLight], 8, 60, 0.5, { kind: 'spark' });
            this.dead = true;
            return;
        }
        if (this.age >= 0.2 && world && world.collideRect) {
            const r = world.collideRect({ x: this.x - 8, y: this.y - 8, w: 16, h: 16 });
            if (r.length) { this.dead = true; return; }
        }
        const player = typeof Game !== 'undefined' ? Game.player : null;
        for (const t of NpArt.targets(player)) {
            if (this.hit.indexOf(t.ref) >= 0) continue;
            if (t.ref.dead || t.ref.koTimer > 0) continue;
            if (Math.hypot(this.x - t.x, this.y - t.y) > this.radius) continue;
            this.hit.push(t.ref);
            NpArt.sleep(t.ref, SLEEP_STORM);
        }
        if (typeof FX !== 'undefined' && Math.random() < dt * 34) {
            const a = Math.random() * TAU;
            FX.burst(this.x + Math.cos(a) * this.radius * 0.8, this.y + Math.sin(a) * this.radius * 0.5,
                [NpCfg.dust, NpCfg.dustLight, NpCfg.starDust], 1, 45, 0.55, { kind: 'spark' });
        }
    }

    draw(ctx, camera) {
        const p = camera.worldToScreen(this.x, this.y);
        const t = Art.time + this.seed;
        Art.glow(ctx, p.x, p.y, this.radius * 1.7, NpCfg.dust, 0.32);
        // wandernde Staubb-Ringe: der Wirbel dreht sich sichtbar
        for (let i = 0; i < 4; i++) {
            const k = ((t * 0.9 + i / 4) % 1);
            const ry = 7 - k * 4;
            const rx = this.radius * (1.02 - k * 0.55);
            ctx.strokeStyle = Art.alpha(i % 2 ? NpCfg.dust : NpCfg.dustLight, 0.75 - k * 0.4);
            ctx.lineWidth = 2.6 - k;
            ctx.beginPath();
            ctx.ellipse(p.x + Math.sin(this.spin + i) * 3, p.y + 8 - k * 26, rx, Math.max(2, ry), 0, 0, TAU);
            ctx.stroke();
        }
        // Glitzerkorn im Wirbel
        for (let i = 0; i < 7; i++) {
            const a = this.spin * 1.4 + i * (TAU / 7);
            const k = (i % 3) / 2;
            Art.star(ctx, p.x + Math.cos(a) * this.radius * (0.9 - k * 0.4), p.y + 6 - k * 20 + Math.sin(a) * 5,
                1.8, NpCfg.starDust, { lineWidth: 0.7 });
        }
        // Z wie Schlaf ueber dem Wirbel
        Art.text(ctx, 'z', p.x + 12, p.y - 26 - 3 * Math.sin(t * 2.4), { size: 13, color: NpCfg.dustLight, outline: 'rgba(60,40,120,0.8)' });
        Art.ring(ctx, p.x, p.y + 8, this.radius, NpCfg.warnSleep, 2, 0.3);
    }
}

// ══════════════════════════════════════════
// ── der kleine boese Weihnachtsmann (drei Rollen, eine Klasse) ──
// ══════════════════════════════════════════

// main.js setzt pro Welt eine Gegnerklasse ein (js/main.js:1355 `add(NastySanta, 22)`), die Rollen
// steckt sich jeder Santa selbst zu: Kugel-Werfer, Ketten-Peitsche, Schlafstaub-Streuer. Der
// Schluesseltraeger (Flag setzt main.js) traegt den goldenen Mantel und das Gloeckchen an der Muetze.
class NastySanta extends Enemy {
    constructor(x, y) {
        super(x, y, 28, 30);
        const rollen = ['bauble', 'chain', 'dust'];
        this.role = rollen[randInt(0, 2)];
        this.hp = this.maxHp = this.role === 'chain' ? 8 : 9;
        this.speed = this.role === 'chain' ? randRange(56, 64) : randRange(46, 54);
        this.damage = 1;
        this.contactDamage = true;
        this.phasesThroughWalls = false;
        this.flying = false;
        this.fxColor = this.role === 'dust' ? NpCfg.dust : this.role === 'chain' ? NpCfg.warnChain : NpCfg.red;
        this.seed = Math.random() * 10;
        this.tilt = randRange(-0.2, 0.2);            // die schiefe Muetze
        this.detectionRange = this.role === 'chain' ? 205 : this.role === 'dust' ? 245 : 275;
        this.face = Math.random() < 0.5 ? 1 : -1;
        this.look = { x: 0, y: 0.2 };
        this.state = 'idle';
        this.stateT = 0;
        this.stateDur = 0;
        this.cool = randRange(1.1, 2.2);
        this.step = 0;
        this.moving = false;
        this.aim = null;
        this.dir = { x: 1, y: 0 };
        this.lane = 0;
        this.golden = false;
        this._keyInit = false;
    }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    _unterCap(list, cap, K) {
        let n = 0;
        for (const p of list) if (!p.dead && p instanceof K) n++;
        return n < cap;
    }

    update(dt, world, player, enemies, projectiles) {
        this.baseUpdate(dt, world);
        if (this.dead) return;
        if (this.isKeyGhost && !this._keyInit) {
            // Schluesseltraeger (Flag setzt main.js): goldener Mantel, Gloeckchen, fixer und zaehher
            this._keyInit = true;
            this.golden = true;
            this.hp = this.maxHp = 12;
            this.speed = randRange(60, 68);
            this.tilt = randRange(0.12, 0.24) * (Math.random() < 0.5 ? 1 : -1);
        }
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        this.moving = false;
        const still = this.state === 'throwWind' || this.state === 'dustWind' || this.state === 'chainWind';
        if (!still) {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 7);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 7);
            if (Math.abs(dx) > 6) this.face = dx > 0 ? 1 : -1;
        }
        this.stateT -= dt;
        switch (this.state) {
            case 'throwWind':
                if (this.stateT <= 0) {
                    const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
                    if (list && this._unterCap(list, NP_SHOT_CAP, NpBaubleShot)) {
                        const a = Math.atan2(this.dir.y, this.dir.x);
                        list.push(new NpBaubleShot(mx + this.dir.x * 18, my + this.dir.y * 18 - 4, a, this.golden ? 235 : 210, 1));
                        NpArt.sparkleFx(mx + this.dir.x * 18, my - 6, [NpCfg.fur, '#ffffff'], 5);
                    }
                    this._set('throw', 0.22);
                }
                break;
            case 'throw':
                if (this.stateT <= 0) {
                    this.cool = this.golden ? randRange(1.5, 2.1) : randRange(2.0, 2.8);
                    this._set('walk', 0);
                }
                break;
            case 'dustWind':
                if (this.stateT <= 0) {
                    const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
                    if (list && this._unterCap(list, NP_DUST_CAP, SleepPuff)) {
                        const a = Math.atan2(this.dir.y, this.dir.x);
                        list.push(new SleepPuff(mx + this.dir.x * 16, my + this.dir.y * 16 - 2, a, this.golden ? 165 : 150));
                        NpArt.burst(mx + this.dir.x * 16, my - 4, [NpCfg.dust, NpCfg.dustLight, NpCfg.starDust], 8, 70, 0.6, { kind: 'spark' });
                    }
                    this._set('dust', 0.2);
                }
                break;
            case 'dust':
                if (this.stateT <= 0) {
                    this.cool = this.golden ? randRange(1.7, 2.3) : randRange(2.3, 3.1);
                    this._set('walk', 0);
                }
                break;
            case 'chainWind':
                if (this.stateT <= 0) {
                    const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
                    const mx2 = mx + this.dir.x * 10, my2 = my + this.dir.y * 10;
                    if (list) {
                        list.push(new ChainStrike(mx2, my2, Math.atan2(this.dir.y, this.dir.x), this.lane, CHAIN_HALF_S, 1, this.golden ? 700 : 640));
                        NpArt.sparkleFx(mx2, my2, NpCfg.bulbs, 6);
                        NpArt.shake(2.2, 0.1);
                    }
                    this._set('chain', 0.2);
                }
                break;
            case 'chain':
                if (this.stateT <= 0) {
                    this.cool = this.golden ? randRange(1.6, 2.2) : randRange(2.2, 3.0);
                    this._set('walk', 0);
                }
                break;
            default: this._walk(dt, world, player, dist, dx, dy);
        }
    }

    // ── Verhalten bis zum Ansatz: Abstand halten, dann die eigene Wirkung ──
    _walk(dt, world, player, dist, dx, dy) {
        if (player.dead) {
            this.step += dt * 2.2;
            Kit915.rush(this, Math.sin(this.step) * this.speed * 0.22 * dt, Math.cos(this.step * 0.7) * this.speed * 0.22 * dt, world);
            return;
        }
        this.cool -= dt;
        const nah = this.role === 'chain' ? 44 : this.role === 'dust' ? 96 : 120;
        const fern = this.role === 'chain' ? 120 : this.role === 'dust' ? 170 : 210;
        let vx = 0, vy = 0;
        if (dist > fern) { vx = dx / dist; vy = dy / dist; }
        else if (dist < nah) { vx = -dx / dist; vy = -dy / dist; }
        if (vx || vy) {
            Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
            this.moving = true;
            this.step += dt * 8.6;
        } else this.step += dt * 1.8;
        if (this.cool > 0 || dist > this.detectionRange) return;
        const near = NpArt.nearTarget(player, this.centerX(), this.centerY(), this.detectionRange);
        if (!near) return;
        const tx = near.t.x - this.centerX(), ty = near.t.y - this.centerY();
        const len = Math.hypot(tx, ty) || 1;
        this.dir = { x: tx / len, y: ty / len };
        this.aim = { x: near.t.x, y: near.t.y };
        if (Math.abs(this.dir.x) > 0.25) this.face = this.dir.x > 0 ? 1 : -1;
        if (this.role === 'bauble') {
            this._set('throwWind', this.golden ? 0.42 : 0.5);
        } else if (this.role === 'dust') {
            this._set('dustWind', this.golden ? 0.42 : 0.5);
        } else if (dist < 175) {
            this.lane = Math.max(40, Math.min(175, Kit915.laneLength(this, this.dir.x, this.dir.y, world, 175)));
            this._set('chainWind', this.golden ? 0.46 : 0.55);
        }
    }

    // Ansagen am Boden: Wurf- und Staubrichtung, Ketten-Bahn (unter allen Figuren)
    drawUnder(ctx, camera) {
        if (this.dead) return;
        const st = this.state;
        const k = this._k();
        const s = camera.worldToScreen(this.centerX(), this.centerY());
        if (st === 'throwWind') {
            LateWorldArt.chevrons(ctx, s.x, s.y, Math.atan2(this.dir.y, this.dir.x), k, NpCfg.warn);
            return;
        }
        if (st === 'dustWind') {
            // Richtung ist angesagt (Pfeilspitzen); das Kuelschen trifft wie ein Wurf am Ort
            LateWorldArt.chevrons(ctx, s.x, s.y, Math.atan2(this.dir.y, this.dir.x), k, NpCfg.warnSleep);
            return;
        }
        if (st === 'chainWind' || st === 'chain') {
            const a = Math.atan2(this.dir.y, this.dir.x);
            const ox = this.centerX() + this.dir.x * 10, oy = this.centerY() + this.dir.y * 10;
            const p = camera.worldToScreen(ox, oy);
            LateWorldArt.lane(ctx, p.x, p.y, a, Math.max(40, this.lane), 2 * CHAIN_HALF_S, st === 'chain' ? 1 : k, NpCfg.warnChain);
        }
    }

    draw(ctx, camera) {
        const pos = camera.worldToScreen(this.x, this.y);
        const cx = pos.x + this.w / 2;
        const foot = pos.y + this.h;
        ctx.save();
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
        if (this.isKeyGhost) LateWorldArt.keyBadge(ctx, cx, pos.y - 20 + Math.sin(Art.time * 3 + this.seed) * 2);
    }

    _body(ctx, dead) {
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const k = this._k();
        const tired = !dead && this.hp <= this.maxHp / 3;
        const wind = (st === 'throwWind' || st === 'dustWind' || st === 'chainWind') ? k : 0;
        const doing = st === 'throw' || st === 'dust' || st === 'chain';
        const walk = this.moving && !dead ? Math.sin(this.step * 2) : 0;
        const bob = dead ? -1 : (this.moving ? Math.abs(walk) * 1.1 : Math.sin(t * 2.1) * 0.7)
            + wind * 2.0 - (doing ? 1.4 : 0);
        const squ = dead ? 0 : (this.moving ? Math.abs(walk) * 0.028 : Math.sin(t * 2.1) * 0.014) + wind * 0.02;
        ctx.save();
        Kit915.scaleAt(ctx, 0, 0, 1 + squ, 1 - squ);
        ctx.scale(this.face, 1);
        if (this.golden && !dead) Art.glow(ctx, 0, -20, 27, NpCfg.bell, 0.28 + 0.1 * Math.sin(t * 3));
        const mood = dead ? 'dead' : (wind > 0 || doing) ? 'attack' : tired ? 'tired' : 'angry';
        NpArt.figure(ctx, {
            lw: 1.25, t, bob, walk, mood,
            look: { x: this.look.x * this.face, y: this.look.y },
            role: this.role, tilt: this.tilt + (wind > 0 ? wind * 0.1 : 0),
            gold: this.golden, bell: this.golden, arm: wind, bseed: Math.floor(this.seed * 3),
        });
        ctx.restore();
    }
}

// ══════════════════════════════════════════
// ── Boss: SCHLITTENKOENIG FROST (Endgegner Welt 69) ──
// ══════════════════════════════════════════

// Grosser Weihnachtsmann im fliegenden Schlitten (148 LP, bevor js/main.js zentral hochrechnet),
// der ueber der Arena kreist. Bauhelmloser Vorgabe-Gegner aus dem Geruest ist ersetzt.
//   Laser-Kugeln      - drei leuchtende Kugeln mit Lichtspur auf angesagten Bahnen.
//   Ketten-Peitsche   - Lichterkette saest durch die angesagte Bahn (Breite = Trefferbreite).
//   Schlafzauber      - ein Wirbel aus glitzerndem Schlafstaub wandert durch die angesagte Bahn;
//                       wer in seinem Kreis steht, schlaeft kurz ein.
//   Bei wenig Leben   - der Schlitten landet sichtbar und der Koenig ist schwindelig
//                       (Sternchen, kurz wehrlos) - Marks Zeit zurueckzuschlagen.
// Schaden macht nur, was angesagt ist (contactDamage = false).
class BossSledKingFrost extends Enemy {
    constructor(x, y) {
        super(x, y, 88, 76);
        this.hp = 148;
        this.maxHp = 148;
        this.speed = 34;
        this.damage = 2;
        this.isBoss = true;
        this.contactDamage = false;
        this.phasesThroughWalls = false;
        this.flying = true;
        this.shadow = { rx: 44, ry: 13, dy: 48, alpha: 0.3 };
        this.fxColor = NpCfg.ice;
        this.seed = Math.random() * 10;
        this.face = 1;
        this.look = { x: 0, y: 0.2 };
        this.state = 'intro';
        this.stateT = 1.9;
        this.stateDur = 1.9;
        this.seq = 0;
        this.cool = 0.7;
        this.step = 0;
        this.moving = false;
        this.landT = 0;                      // 0 = schwebt, 1 = landet/landet bereits
        this.landed = false;
        this.lanes = [];
        this.shotLeft = 0;
        this.shotT = 0;
        this.whipLane = 0;
        this.whipDir = { x: 1, y: 0 };
        this.storm = null;
        this.stormTimer = 0;
        this.stormStart = null;
        this.stormDir = { x: 1, y: 0 };
        this.stormLen = 0;
        this.hitOnce = [];
    }

    static room(world) { return NpArt.room(world); }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    // Innenraum des Kampfs: im echten Bosskampf der Boss-Raum, sonst eine Flaeche um den Startpunkt
    _arena(world) {
        const r = NpArt.room(world);
        if (r) return r;
        const hx = this.homeX || this.centerX(), hy = this.homeY || this.centerY();
        return { x: hx - 178, y: hy - 142, w: 356, h: 284 };
    }

    // Wo der Koenig seine Kugeln abschiest (vor seiner Faust)
    _muzzle() { return { x: this.centerX() + this.face * 28, y: this.centerY() + 4 }; }

    // Bei wenig Leben: unter dieser Grenze landet der Schlitten
    _low() { return this.hp <= this.maxHp * 0.4; }

    update(dt, world, player, enemies, projectiles) {
        this.baseUpdate(dt, world);
        if (this.dead) return;
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        const still = this.state === 'intro' || this.state === 'dizzy' || this.state === 'landWind';
        if (!still) {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 6);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 6);
            const zielstreu = this.state === 'laserWind' || this.state === 'laserRun'
                || this.state === 'whipWind' || this.state === 'stormWind' || this.state === 'stormRun';
            if (!zielstreu && Math.abs(dx) > 12) this.face = dx > 0 ? 1 : -1;
        }
        this.stateT -= dt;
        switch (this.state) {
            case 'intro':
                if (this.stateT <= 0) this._set('walk', 0);
                break;
            case 'walk': this._walk(dt, world, player, dist, dx, dy); break;
            case 'laserWind':
                if (this.stateT <= 0) {
                    this.shotLeft = this.lanes.length;
                    this.shotT = 0;
                    this._set('laserRun', 0.2 + this.lanes.length * 0.16);
                }
                break;
            case 'laserRun': this._runLasers(dt, projectiles); break;
            case 'whipWind':
                if (this.stateT <= 0) { this._crack(projectiles); this._set('whip', 0.24); }
                break;
            case 'whip':
                if (this.stateT <= 0) this._afterBig();
                break;
            case 'stormWind':
                if (this.stateT <= 0) this._castStorm(world, projectiles);
                break;
            case 'stormRun': this._runStorm(dt); break;
            case 'landWind':
                this.landT = clamp(this.landT + dt / Math.max(0.01, this.stateDur), 0, 1);
                if (this.stateT <= 0) {
                    this.landed = true;
                    this.speed = 26;
                    this.flying = false;
                    NpArt.burst(mx, this.y + this.h - 4, [NpCfg.frost, '#ffffff', NpCfg.ice], 20, 160, 0.6, { kind: 'spark' });
                    NpArt.ring(mx, this.y + this.h - 4, NpCfg.frost, 74, 0.4, 5);
                    NpArt.shake(7, 0.3);
                    this._set('dizzy', 2.1);
                }
                break;
            case 'dizzy':
                if (this.stateT <= 0) {
                    this.cool = 0.7;
                    this._set('walk', 0);
                }
                break;
            default:                // pant
                if (this.stateT <= 0) this._set('walk', 0);
        }
        NpArt.clampToRoom(this, world);
    }

    // ── Bewegung ueber der Arena, dann der naechste grosse Angriff ──
    _walk(dt, world, player, dist, dx, dy) {
        this.moving = !player.dead;
        if (player.dead) { this.step += dt * 1.8; return; }
        this.step += dt * (this.landed ? 4.4 : 6.2);
        let vx = 0, vy = 0;
        const side = this.seed > 5 ? 1 : -1;
        if (dist > 150) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 84) { vx = -dx / dist; vy = -dy / dist; }
        else { vx = (-dy / dist) * side; vy = (dx / dist) * side; }
        Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
        if (!this.landed && Math.random() < dt * 8) {
            NpArt.burst(this.centerX() - vx * 30, this.y + this.h - 6, [NpCfg.frost, NpCfg.ice], 1, 40, 0.5, { kind: 'spark' });
        }
        this.cool -= dt;
        if (this.cool > 0) return;
        // Bei wenig Leben: zuerst landet der Schlitten, danach wird er nach jedem grossen
        // Angriff schwindelig (das besorgt _afterBig).
        if (this._low() && !this.landed) {
            this._set('landWind', 0.9);
            return;
        }
        const cyc = BossSledKingFrost.CYCLE;
        const what = cyc[this.seq % cyc.length];
        this.seq++;
        if (what === 'lasers') this._startLasers(world, player);
        else if (what === 'whip') this._startWhip(world, player);
        else if (what === 'storm') this._startStorm(world, player);
        else this.cool = 0.85;       // bewusste Verschnaufpause
    }

    // ── a) Laser-Kugeln: drei leuchtende Kugeln auf angesagten Bahnen ──
    _startLasers(world, player) {
        const m = this._muzzle();
        const near = NpArt.nearTarget(player, m.x, m.y, 420);
        const basis = near ? Math.atan2(near.t.y - m.y, near.t.x - m.x) : Math.atan2(this.look.y, this.look.x);
        this.lanes = [];
        for (const off of [-0.2, 0, 0.2]) {
            const a = basis + off;
            const len = Math.max(60, NpArt.ray(world, m.x, m.y, Math.cos(a), Math.sin(a), 320));
            this.lanes.push({ x: m.x, y: m.y, a, len });
        }
        if (Math.abs(Math.cos(this.lanes[1].a)) > 0.2) this.face = Math.cos(this.lanes[1].a) > 0 ? 1 : -1;
        this._set('laserWind', 0.72);
    }

    _runLasers(dt, projectiles) {
        this.shotT -= dt;
        const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
        while (this.shotLeft > 0 && this.shotT <= 0) {
            const lane = this.lanes[this.lanes.length - this.shotLeft];
            this.shotLeft--;
            this.shotT = 0.16;
            if (!list) continue;
            list.push(new NpBaubleShot(lane.x + Math.cos(lane.a) * 12, lane.y + Math.sin(lane.a) * 12,
                lane.a, 235, 1, { laser: true, life: (lane.len + 60) / 235 }));
            NpArt.burst(lane.x + Math.cos(lane.a) * 12, lane.y + Math.sin(lane.a) * 12, [NpCfg.frost, NpCfg.ice, '#ffffff'], 6, 90, 0.4, { kind: 'spark' });
            NpArt.shake(2.2, 0.08);
        }
        if (this.stateT <= 0 || (this.shotLeft <= 0 && this.shotT <= 0)) this._afterBig();
    }

    // ── b) Ketten-Peitsche: die riesige Lichterkette faehrt durch die angesagte Bahn ──
    _startWhip(world, player) {
        const m = this._muzzle();
        const near = NpArt.nearTarget(player, this.centerX(), this.centerY(), 360);
        if (near) {
            const tx = near.t.x - this.centerX(), ty = near.t.y - this.centerY();
            const len = Math.hypot(tx, ty) || 1;
            this.whipDir = { x: tx / len, y: ty / len };
        }
        this.whipLane = Math.max(70, NpArt.ray(world, m.x, m.y, this.whipDir.x, this.whipDir.y, 300));
        if (Math.abs(this.whipDir.x) > 0.25) this.face = this.whipDir.x > 0 ? 1 : -1;
        this._set('whipWind', 0.78);
    }

    _crack(projectiles) {
        const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
        const m = this._muzzle();
        if (!list) return;
        list.push(new ChainStrike(m.x, m.y, Math.atan2(this.whipDir.y, this.whipDir.x),
            this.whipLane, CHAIN_HALF_B, this.damage, 700));
        NpArt.sparkleFx(m.x, m.y, NpCfg.bulbs, 10);
        NpArt.shake(5, 0.18);
    }

    // ── c) Schlafzauber-Wirbelsturm: wandert durch die angesagte Bahn ──
    _startStorm(world, player) {
        const r = this._arena(world);
        const near = NpArt.nearTarget(player, this.centerX(), this.centerY(), 520);
        const ziel = near ? { x: near.t.x, y: near.t.y } : { x: r.x + r.w / 2, y: r.y + r.h / 2 };
        // Er startet an derArena-Kante hinter Ziels und wandert quer durch den Raum
        const fromLeft = ziel.x >= r.x + r.w / 2;
        const sy = clamp(ziel.y, r.y + STORM_R + 8, r.y + r.h - STORM_R - 8);
        const sx = fromLeft ? r.x + STORM_R + 6 : r.x + r.w - STORM_R - 6;
        this.stormStart = { x: sx, y: sy };
        this.stormDir = { x: fromLeft ? 1 : -1, y: 0 };
        this.stormLen = Math.max(120, NpArt.ray(world, sx, sy, this.stormDir.x, this.stormDir.y, r.w));
        this._set('stormWind', 0.9);
    }

    _castStorm(world, projectiles) {
        const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
        this.stormTimer = 0;
        if (!list || !this.stormStart) { this._afterBig(); return; }
        let live = 0;
        for (const p of list) if (!p.dead && p instanceof SleepStorm) live++;
        if (live >= NP_STORM_CAP) { this._afterBig(); return; }
        this.storm = new SleepStorm(this.stormStart.x, this.stormStart.y,
            Math.atan2(this.stormDir.y, this.stormDir.x), 125, this.stormLen);
        list.push(this.storm);
        NpArt.burst(this.stormStart.x, this.stormStart.y, [NpCfg.dust, NpCfg.dustLight, NpCfg.starDust], 16, 130, 0.6, { kind: 'spark' });
        NpArt.shake(4.5, 0.2);
        // Der Wirbel fliegt in echter Zeit (gut 3 s durch den Raum); der Zustand laeuft in
        // Boss-Zeit - deshalb die lange Zeitspanne (Muster Dammbruch, Welt 65).
        this._set('stormRun', Math.max(4, this.stormLen / 125 * 3.45));
    }

    // Der Zustand endet, sobald der Wirbel sich aufgelöst hat.
    _runStorm(dt) {
        this.stormTimer += dt;
        const tot = !this.storm || this.storm.dead;
        if (this.stateT <= 0 || (tot && this.stormTimer > 0.35)) {
            this.storm = null;
            this.stormStart = null;
            this._afterBig();
        }
    }

    // Nach grossen Angriffen: Verschnaufpause - und bei wenig Leben wird er schwindelig,
    // weil der Schlitten am Boden liegt.
    _afterBig() {
        if (this._low() && this.landed) {
            this._set('dizzy', 2.0);
            NpArt.burst(this.centerX(), this.y + 8, ['#ffe35a', '#ffffff'], 12, 100, 0.5, { kind: 'star' });
            return;
        }
        this.cool = 0.85;
        this._set('pant', this.cool + 0.4);
    }

    // Ansagen am Boden: Laser-Bahnen, Ketten-Bahn, Wirbel-Bahn, Landekreis - unter allen Figuren
    drawUnder(ctx, camera) {
        if (this.dead) return;
        const st = this.state;
        const k = this._k();
        if (st === 'laserWind' || st === 'laserRun') {
            for (let i = 0; i < this.lanes.length; i++) {
                const lane = this.lanes[i];
                const p = camera.worldToScreen(lane.x, lane.y);
                const schon = st === 'laserRun' && i >= this.lanes.length - this.shotLeft;
                LateWorldArt.lane(ctx, p.x, p.y, lane.a, lane.len, LASER_LANE_W, schon ? 1 : k,
                    schon ? NpCfg.frost : NpCfg.warnIce);
            }
            return;
        }
        if (st === 'whipWind' || st === 'whip') {
            const m = this._muzzle();
            const p = camera.worldToScreen(m.x, m.y);
            LateWorldArt.lane(ctx, p.x, p.y, Math.atan2(this.whipDir.y, this.whipDir.x),
                Math.max(70, this.whipLane), 2 * CHAIN_HALF_B, st === 'whip' ? 1 : k, NpCfg.warnChain);
            return;
        }
        if (st === 'stormWind' || st === 'stormRun') {
            if (!this.stormStart) return;
            const p = camera.worldToScreen(this.stormStart.x, this.stormStart.y);
            const a = Math.atan2(this.stormDir.y, this.stormDir.x);
            if (st === 'stormWind') {
                LateWorldArt.lane(ctx, p.x, p.y, a, this.stormLen, 2 * STORM_R, k, NpCfg.warnSleep);
                LateWorldArt.warn(ctx, p.x, p.y + 6, STORM_R, k, NpCfg.warnSleep);
            }
            return;
        }
        if (st === 'landWind') {
            const p = camera.worldToScreen(this.centerX(), this.y + this.h - 2);
            Art.ring(ctx, p.x, p.y, 26 + 40 * (1 - k), NpCfg.frost, 2.6, 0.4 + 0.4 * k);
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
        // Schweben: der Schlitten hebt und senkt sich sichtbar; beim Landen sinkt er auf den Boden
        const t = Art.time + this.seed;
        const lift = (1 - this.landT) * (11 + Math.sin(t * 2.1) * 2.4);
        ctx.translate(cx, foot - lift);
        this._body(ctx, false);
        ctx.restore();
    }

    // Riesiger Weihnachtsmann im Schlitten: dieselbe Figur wie die kleinen, 2,1-mal so gross,
    // mit Krone, Glöckchen-Ziere und Eiszapfen im Bart. Der Schlitten traegt ihn.
    _body(ctx, dead) {
        const S = 2.1;
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const k = this._k();
        const dizzy = st === 'dizzy';
        const rest = st === 'pant';
        const intro = st === 'intro';
        const laserWind = st === 'laserWind' ? k : 0;
        const laserRun = st === 'laserRun';
        const whipWind = st === 'whipWind' ? k : 0;
        const whip = st === 'whip';
        const stormWind = st === 'stormWind' ? k : 0;
        const stormRun = st === 'stormRun';
        const land = st === 'landWind' || this.landed;
        const wind = Math.max(laserWind, whipWind, stormWind);
        const walk = this.moving && !dizzy && !dead && land ? Math.sin(this.step * 2) : 0;
        const bob = dead ? -1 : (this.moving && land ? Math.abs(walk) * 1.1 : Math.sin(t * 1.7) * 0.9)
            + wind * 3.0 - (rest ? 1.5 : 0);
        const squ = dead ? 0 : (land && this.moving ? Math.abs(walk) * 0.025 : Math.sin(t * 1.7) * 0.012) + wind * 0.02;
        ctx.save();
        Kit915.scaleAt(ctx, 0, 0, 1 + squ, 1 - squ);
        // Schlitten-Lehne und Geschenkberg hinter dem Koenig
        NpArt.sleigh(ctx, 0, -6, 1, false, t);
        Art.glow(ctx, 0, -30, 46, NpCfg.ice, 0.14 + 0.06 * Math.sin(t * 5));
        ctx.scale(this.face * S, S);
        const mood = dead ? 'dead' : dizzy ? 'dizzy'
            : (wind > 0 || laserRun || whip || whipWind || stormWind || stormRun || intro) ? 'attack'
                : rest ? 'tired' : 'angry';
        const f = NpArt.figure(ctx, {
            lw: 0.82, t, bob, walk, mood,
            look: { x: this.look.x * this.face, y: this.look.y },
            role: 'bauble', tilt: 0, crown: true, boss: true, arm: wind, bseed: Math.floor(this.seed * 3),
        });
        ctx.restore();
        // vordere Schlittenwanne vor den Beinen (skaliert wie der Rest)
        if (!dead) NpArt.sleigh(ctx, 0, -6, 1, true, t);
        if (dizzy && !dead) LateWorldArt.dizzy(ctx, 0, -64, 26, 4.6);
    }
}

BossSledKingFrost.CYCLE = ['lasers', 'whip', 'pant', 'storm'];
