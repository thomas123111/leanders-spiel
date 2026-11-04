// ── Welt 65: Biberdamm (letzte Welt, Idee von Leander, 03.11.2026) ──
// Die Geruestfigur ist durch echte Biber ersetzt (Auftrag 1104, Qwen, 04.11.2026). Drei Biber, die ein Kind auf den ersten
// Blick auseinanderhaelt, und der Biber-Ingenieur als Endgegner.
//
// STAMM-BIBER  - laesst einen Holzstamm die Bahn entlangrollen. Die Bahn ist als breite Spur
//                angesagt, ehe der Stamm anrollt; der Stamm rollt sichtbar und braucht lange.
// NAGER-BIBER  - nagt sich in Saetzen heran (Spaene fliegen) und beisst zu. Der Zahnkreis am Ziel
//                ist genau so gross wie die Bissflaeche (Ansagekreis = Trefferkreis).
// SCHWANZ-BIBER- klatscht mit dem Schwanz aufs Wasser: eine kleine Welle laeuft los und schiebt
//                alles, was im Weg steht, beiseite.
// Schluesseltraeger - gelber Bauhelm und ein goldener Zahn (Leanders Wunsch).
//
// Boss BIBER-INGENIEUR (148 LP, zwei Phasen, Bauhelm und Bauplan):
//   Holzwand      - baut kurzlebige Bretterwaende in die Arena; Mark muss aussen herum.
//   Stamm-Lawine  - mehrere Staemme rollen nacheinander auf angesagten Bahnen an.
//   Schwanzklatscher - Welle rundum, schiebt Mark und die Freunde weg.
//   Dammbruch     - eine Flutwelle quert den Raum und schiebt alles zur Seite.
//   Bei wenig Leben wird er nach grossen Angriffen schwindelig (Sterne, kurz wehrlos).
//
// Nur die Wirkungen, die Leander genannt hat: Schaden und Wegschubsen. Kein Gift, kein Schlaf,
// kein Schleim, keine neuen Zustaende. Die zentrale Mindestdauer fuer Ansagen (BOSS_TELL_MIN in
// js/main.js) gilt: jede Vorwarnung traegt einen Namen aus BOSS_TELL_STATE (`...Wind`).
// Freunde verschwinden nie: ein toedlicher Treffer haut Juri und das Krokodil nur um (knockOut).

const BeaverCfg = {
    fur: '#a9713f', furMid: '#8c5a2f', furDark: '#6a4120',      // Stamm-Biber (braun)
    gnawFur: '#9c5a33', gnawMid: '#7f4526', gnawDark: '#5e3218', // Nager-Biber (dunkler, rauer)
    slapFur: '#bd8f5c', slapMid: '#a1744a', slapDark: '#7c5533', // Schwanz-Biber (heller, sandig)
    belly: '#e8c79b', bellyMid: '#d3ab7c',
    tail: '#4e3423', tailMid: '#3a2519',
    tooth: '#ff9f2e', toothLight: '#ffcf8a', gold: '#ffd23f',
    web: '#5a3a22',
    wood: '#c98e50', woodMid: '#a8703a', woodDark: '#7a4f26',
    bark: '#5f3d1e', grain: '#e6bd85',
    helmet: '#ffc93c', helmetMid: '#e8a41c', helmetDark: '#a5700b',
    plan: '#eef6ff', planLine: '#3f7ec0',
    water: '#3fa8c8', waterLight: '#d8f6ff', waterDeep: '#1a6a9a', foam: '#ffffff',
    chip: '#e8c08a',
    warn: '#ff5a3d', warnPush: '#2fa4d8', warnWood: '#ff8c1e',
    eye: '#fff6e2', iris: '#5a2c10',
};

// Drei Fellsaetze, damit die drei Rollen auch ohne Text zu unterscheiden sind
const C_BEAV_LOG = { fur: BeaverCfg.fur, mid: BeaverCfg.furMid, dark: BeaverCfg.furDark };
const C_BEAV_GNAW = { fur: BeaverCfg.gnawFur, mid: BeaverCfg.gnawMid, dark: BeaverCfg.gnawDark };
const C_BEAV_SLAP = { fur: BeaverCfg.slapFur, mid: BeaverCfg.slapMid, dark: BeaverCfg.slapDark };

// Hoechstens so viele eigene Geschosse gleichzeitig unterwegs (wie die Gifttropfen in Welt 53)
const LOG_CAP = 22;
const BEAVER_WAVE_CAP = 30;

// Eine Zahl pro Angriff: Zeichnen und Trefferrechnung lesen dieselbe Konstante (Hausregel Welt 62)
const LOG_R = 14;                        // Radius eines rollenden Stamms
const LOG_LANE_W = 2 * (LOG_R + 14);     // angesagte Bahnbreite = Stamm + Marks halbe Breite (28/2)
const WALL_L = 74, WALL_T = 16;          // Laenge und Dicke einer Holzwand
const WAVE_R_SMALL = 17;                 // Radius einer kleinen Welle
const SLAP_R = 96;                       // Boss: Kreis des Schwanzklatschers (Ansage = Treffer)
const SLAP_R_SMALL = 30;                 // kleiner Biber: derselbe Kreis in klein

const BeaverArt = {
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
        this.burst(c.x + (c.w || 20) / 2, c.y + (c.h || 20) / 2, [BeaverCfg.furDark, '#ffffff'], 9, 130, 0.42, { kind: 'star' });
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

    // Schiebt eine Figur ein Stueck weit weg (Wellen, Flut, Stamm). ueber die Engine-Mechanik
    // aus js/snowman.js und js/mummy.js: _moveWithCollision, damit niemand durch eine Wand fliegt.
    shove(t, dx, dy, dist, world) {
        const len = Math.hypot(dx, dy) || 1;
        const nx = dx / len, ny = dy / len;
        if (!t || !t.ref || t.ref.dead) return 0;
        const w = t.ref._moveWithCollision ? t.ref : null;
        if (!w) return 0;
        let moved = 0;
        for (let i = 0; i < 4; i++) {
            const bx = w.x, by = w.y;
            w._moveWithCollision(nx * (dist / 4), ny * (dist / 4), world);
            moved += Math.hypot(w.x - bx, w.y - by);
        }
        return moved;
    },

    // Flaeche: trifft Mark und die Freunde innerhalb von R, jeder hoechstens einmal (hit-Liste).
    // shove = Strecken, die ein Getroffener beiseite geschoben wird (0 = nur Schaden).
    areaHit(x, y, R, amount, hit, shove, world) {
        const player = typeof Game !== 'undefined' ? Game.player : null;
        let getroffen = 0;
        for (const t of this.targets(player)) {
            if (hit && hit.indexOf(t.ref) >= 0) continue;
            if (t.ref.dead || t.ref.koTimer > 0) continue;
            if (Math.hypot(t.x - x, t.y - y) > R + Math.max(t.w, t.h) / 2) continue;
            if (hit) hit.push(t.ref);
            getroffen++;
            const dirX = t.x - x, dirY = t.y - y;
            if (t.isPlayer) {
                this.hurt(t.ref, amount, Math.atan2(dirY, dirX), 150);
                if (shove) this.shove(t, dirX, dirY, shove, world);
            } else {
                if (shove) this.shove(t, dirX, dirY, shove, world);
                this.hitCompanion(t.ref, amount);
            }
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

    // Freier Punkt in der Welt (fuer Waende und Stamm-Bahnen)?
    free(world, x, y, r) {
        if (!world || !world.collideRect) return true;
        return world.collideRect({ x: x - r, y: y - r, w: r * 2, h: r * 2 }).length === 0;
    },

    // Holzspaene und Splitter (Nagen, Stamm zerschellt, Wand faellt um)
    chipFx(x, y, n) {
        this.burst(x, y, [BeaverCfg.chip, BeaverCfg.grain, '#ffffff'], n || 7, 120, 0.42, { kind: 'spark' });
    },

    // Wasser-Platschern an der Einschlagstelle
    splashFx(x, y, R) {
        this.burst(x, y, [BeaverCfg.waterLight, '#ffffff', BeaverCfg.water], 10, 135, 0.42, { kind: 'spark' });
        this.burst(x, y, BeaverCfg.alphaWater(), 4, 55, 0.5, { kind: 'bubble', size: 4 });
        this.ring(x, y, BeaverCfg.waterLight, R || 26, 0.28, 3.2);
    },

    // ── Warnrechteck fuer die Holzwaende (Kreis-Helfer passt nicht zur eckigen Wand) ──
    warnRect(ctx, x, y, w, h, k, color) {
        const prev = ctx.globalAlpha;
        const pulse = 0.5 + 0.5 * Math.sin(Art.time * 16);
        ctx.lineJoin = 'round';
        ctx.fillStyle = color;
        ctx.globalAlpha = prev * (0.1 + 0.08 * pulse);
        ctx.beginPath();
        ctx.roundRect(x - w / 2, y - h / 2, w, h, 5);
        ctx.fill();
        ctx.globalAlpha = prev * (0.16 + 0.26 * clamp(k, 0, 1));
        ctx.beginPath();
        ctx.roundRect(x - w / 2, y - h / 2, w, h, 5);
        ctx.fill();
        ctx.globalAlpha = prev * (0.55 + 0.45 * pulse);
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(x - w / 2, y - h / 2, w, h, 5);
        ctx.stroke();
        ctx.globalAlpha = prev;
    },

    // ── Holzstamm (seitlich rollend): Rinde, Jahrringe, Splis ──
    log(ctx, x, y, r, rot, len) {
        const L = len || r * 3.1;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        Art.box(ctx, -L / 2, -r, L, r * 2, r * 0.85, BeaverCfg.wood, { lineWidth: 1.4 });
        // Rindenstreifen (drehen sich sichtbar mit)
        ctx.strokeStyle = Art.alpha(BeaverCfg.bark, 0.75);
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 3; i++) {
            const yy = -r * 0.6 + i * r * 0.6;
            ctx.beginPath();
            ctx.moveTo(-L / 2 + 2, yy);
            ctx.quadraticCurveTo(0, yy + r * 0.28, L / 2 - 2, yy);
            ctx.stroke();
        }
        // Stammende mit Jahrringen
        Art.body(ctx, L / 2 - r * 0.35, 0, r * 0.62, r * 0.92, BeaverCfg.grain, { lineWidth: 1.3, glossy: false });
        ctx.strokeStyle = Art.alpha(BeaverCfg.woodDark, 0.8);
        ctx.lineWidth = 1;
        for (const f of [0.62, 0.34]) {
            ctx.beginPath();
            ctx.ellipse(L / 2 - r * 0.35, 0, r * 0.62 * f, r * 0.92 * f, 0, 0, TAU);
            ctx.stroke();
        }
        ctx.restore();
    },

    // ── Wasserwelle: Schaumkamm auf einem Bogen, nach rechts zeigend ──
    wave(ctx, x, y, r, k, big) {
        const w = r * (big ? 1.5 : 1.15);
        Art.glow(ctx, x, y, r * 1.8, BeaverCfg.water, big ? 0.5 : 0.34);
        Art.shape(ctx, c => {
            c.moveTo(x - w, y + r * 0.5);
            c.quadraticCurveTo(x - w * 0.4, y - r * (big ? 1.25 : 1.0), x + w * 0.35, y - r * 0.35);
            c.quadraticCurveTo(x + w * 0.8, y - r * 0.05, x + w, y + r * 0.55);
            c.quadraticCurveTo(x, y + r * 0.95, x - w, y + r * 0.5);
            c.closePath();
        }, { x: x - w, y: y - r * 1.25, w: w * 2, h: r * 2.3 }, big ? BeaverCfg.waterDeep : BeaverCfg.water, { lineWidth: 1.4, glossy: true });
        // Schaumkamm
        ctx.fillStyle = Art.alpha(BeaverCfg.foam, 0.85);
        for (let i = 0; i < 3; i++) {
            const f = (i - 1) * w * 0.42;
            ctx.beginPath();
            ctx.ellipse(x + f, y - r * (0.45 + 0.2 * Math.sin(Art.time * 8 + i)) , r * (0.34 - i * 0.05), r * 0.22, 0, 0, TAU);
            ctx.fill();
        }
        if (k > 0) Art.ring(ctx, x, y + r * 0.4, r * (1.1 + k * 0.5), BeaverCfg.waterLight, 2, 0.35);
    },

    // ── Ganze Figur: Biber von vorn, klarer Umriss, Fusspunkt (0, 0) ──
    // Ein Satz Einheiten = kleiner Biber; der Boss zeichnet dieselbe Figur groesser.
    // p = { c, lw, t, bob, walk, mood, look, tail: {lift, slap}, role: 'log'|'gnaw'|'slap',
    //       helmet (0..1), gold (goldener Zahn), plan (Bauplan), helmetCol, big, chips }
    figure(ctx, p) {
        const c = p.c, lw = p.lw, t = p.t;
        const bob = p.bob || 0;
        const hip = -9 - bob;                        // Huefthoehe, der Oberkoerper hebt und senkt sich
        const tail = p.tail || { lift: 0, slap: 0 };
        const mood = p.mood || 'calm';

        // ── Schwanze (Paddel) hinterm Koerper: beim Schwanz-Biber hoch aufgerichtet ──
        for (const s of [-1, 1]) {
            const base = p.role === 'slap' ? 0.55 : (p.role === 'boss' ? 0.2 : 0.12);
            const raise = base + (tail.lift || 0) * (p.role === 'slap' ? 0.45 : 0.5) - (tail.slap || 0) * 0.95;
            const a = s * 0.5 + clamp(raise, -0.7, 1) * 1.15;
            ctx.save();
            ctx.translate(s * 5.5, hip + 1.5);
            ctx.rotate(a);
            const tl = 15 + (p.role === 'slap' || p.role === 'boss' ? 4 : 0);
            Art.shape(ctx, g => {
                g.moveTo(0, -2.6);
                g.quadraticCurveTo(tl * 0.5, -6.2 - s * 0.4, tl, -2.4);
                g.quadraticCurveTo(tl * 1.1, 1.6, tl * 0.55, 4.2);
                g.quadraticCurveTo(tl * 0.2, 5.4, 0, 3.2);
                g.closePath();
            }, { x: 0, y: -6.6, w: tl * 1.1, h: 12 }, BeaverCfg.tail, { lineWidth: lw, glossy: false });
            // Querrippen des Paddels
            ctx.strokeStyle = Art.alpha(BeaverCfg.tailMid, 0.9);
            ctx.lineWidth = lw * 0.7;
            for (let i = 1; i <= 3; i++) {
                const fx = tl * (0.25 + i * 0.2);
                ctx.beginPath();
                ctx.moveTo(fx, -3.2 + i * 0.3);
                ctx.lineTo(fx, 3.0 - i * 0.2);
                ctx.stroke();
            }
            ctx.restore();
        }

        // ── Fuesse (Schwimmhaute) ──
        const step = p.walk || 0;
        for (const s of [-1, 1]) {
            const lift = Math.max(0, s * step) * 2.4;
            const fx = s * 5.4 + (s > 0 ? 1.4 : -0.6);
            Art.limb(ctx, s * 3.6, hip + 2.4, fx, -2.4 - lift, 4.2, c.mid, { lineWidth: lw });
            Art.shape(ctx, g => {
                g.moveTo(fx - 4.2, -1.2 - lift);
                g.quadraticCurveTo(fx - 1.2, -4.4 - lift, fx + 4.6, -3.0 - lift);
                g.quadraticCurveTo(fx + 5.2, -0.4 - lift, fx + 2.2, 0.4 - lift);
                g.closePath();
            }, { x: fx - 4.2, y: -4.4 - lift, w: 9.4, h: 4.8 }, BeaverCfg.web, { lineWidth: lw * 0.85 });
            ctx.strokeStyle = Art.alpha(BeaverCfg.tailMid, 0.8);
            ctx.lineWidth = lw * 0.6;
            for (let i = 0; i < 2; i++) {
                ctx.beginPath();
                ctx.moveTo(fx - 1.4 + i * 2.2, -3.4 - lift);
                ctx.lineTo(fx - 1.0 + i * 2.2, -0.6 - lift);
                ctx.stroke();
            }
        }

        // ── Koerper: unten breit (dicker Bauch), oben schmal ──
        const top = hip - 15;
        Art.shape(ctx, g => {
            g.moveTo(-6.2, hip + 2.4);
            g.bezierCurveTo(-12.2, hip + 1, -12.8, hip - 8, -9.4, hip - 13);
            g.bezierCurveTo(-7.4, top - 1.4, 7.4, top - 1.4, 9.4, hip - 13);
            g.bezierCurveTo(12.8, hip - 8, 12.2, hip + 1, 6.2, hip + 2.4);
            g.quadraticCurveTo(0, hip + 4.4, -6.2, hip + 2.4);
            g.closePath();
        }, { x: -12.8, y: top - 1.4, w: 25.6, h: 20 }, c.fur, { glossy: true, lineWidth: lw });
        Art.body(ctx, 0.4, hip - 5.4, 6.9, 6.4, BeaverCfg.belly, { highlight: false, lineWidth: lw * 0.75 });

        // ── Arme / Vordertatzen (halten den Stamm, sonst vorn am Bauch) ──
        const holdLog = p.role === 'log';
        const paw = (s, hx, hy, col) => {
            const sx = s * 8.2, sy = hip - 11.4;
            const mx = (sx + hx) / 2 + s * 1.6, my = (sy + hy) / 2 + 1.2;
            Art.limb(ctx, sx, sy, mx, my, 4.2, col, { lineWidth: lw });
            Art.limb(ctx, mx, my, hx, hy, 3.6, col, { lineWidth: lw });
            Art.body(ctx, hx, hy, 2.7, 2.5, BeaverCfg.web, { lineWidth: lw * 0.85 });
        };
        if (holdLog) {
            paw(-1, 3.2, hip - 3.4, c.mid);
            paw(1, 8.4, hip - 3.0, c.fur);
            BeaverArt.log(ctx, 6.4, hip - 5.4, 4.0, -0.18 + Math.sin(t * 2.2) * 0.05, 13);
        } else {
            paw(-1, -6.4, hip - 5.2 + Math.sin(t * 3 + 1) * 0.6, c.mid);
            paw(1, 7.4, hip - 5.6 + Math.sin(t * 3) * 0.6, c.fur);
        }

        // ── Kopf (sitzt direkt auf dem Koerper, kein Hals) ──
        const hx = 1.2, hy = top - 6.4;
        for (const s of [-1, 1]) {
            Art.body(ctx, hx + s * 7.2, hy - 3.2, 3.1, 3.1, c.mid, { lineWidth: lw });
            Art.body(ctx, hx + s * 7.2, hy - 3.2, 1.5, 1.5, BeaverCfg.bellyMid, { highlight: false, outline: false });
        }
        Art.body(ctx, hx, hy, 10.2, 9.2, c.fur, { glossy: true, lineWidth: lw });
        // helle Schnauze, Nase, Barthaare
        Art.body(ctx, hx + 1.2, hy + 3.2, 6.6, 4.6, BeaverCfg.belly, { highlight: false, lineWidth: lw * 0.75 });
        Art.body(ctx, hx + 2.4, hy + 0.6, 2.1, 1.6, BeaverCfg.tailMid, { highlight: false, lineWidth: lw * 0.7 });
        ctx.strokeStyle = Art.alpha(BeaverCfg.tail, 0.75);
        ctx.lineWidth = lw * 0.55;
        for (const s of [-1, 1]) {
            for (let i = 0; i < 3; i++) {
                ctx.beginPath();
                ctx.moveTo(hx + 3.6 + s * 1.2, hy + 1.6 + i * 1.1);
                ctx.lineTo(hx + 3.6 + s * 8.4, hy - 0.4 + i * 2.0);
                ctx.stroke();
            }
        }

        // ── Augen ──
        const look = p.look || { x: 0, y: 0 };
        const ey = hy - 1.6;
        if (mood === 'dead') {
            LateWorldArt.xEyes(ctx, hx, ey, 1.9, 4.4);
        } else if (mood === 'dizzy') {
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = lw * 0.85;
            for (const s of [-1, 1]) {
                ctx.beginPath();
                for (let i = 0; i <= 14; i++) {
                    const a = i * 0.75 + t * 6 * s, r = 0.2 + i * 0.1;
                    const xx = hx + s * 4.4 + Math.cos(a) * r, yy = ey + Math.sin(a) * r;
                    if (i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy);
                }
                ctx.stroke();
            }
        } else {
            for (const s of [-1, 1]) {
                Art.eye(ctx, hx + s * 4.4, ey, 2.5, { x: look.x, y: look.y }, {
                    angry: mood === 'attack' || mood === 'angry',
                    side: s < 0 ? 'left' : 'right',
                    iris: p.red ? '#ff3b3b' : BeaverCfg.iris, sclera: BeaverCfg.eye,
                    open: mood === 'tired' ? 0.5 : 1,
                });
            }
        }
        if (p.red && mood !== 'dead' && mood !== 'dizzy') Art.glow(ctx, hx, ey, 12, '#ff3b3b', 0.24);

        // ── Mund und die zwei grossen Zaehne (das Biber-Merkmal schlechthin) ──
        const my = hy + 6.4;
        Art.mouth(ctx, hx + 1.2, my - 1.2, 5.4, mood === 'attack' ? 'open' : (mood === 'dizzy' || mood === 'tired') ? 'o' : 'smile',
            { color: BeaverCfg.tail });
        const toothCol = p.gold ? BeaverCfg.gold : BeaverCfg.tooth;
        for (const s of [0, 1]) {
            const tx = hx + 0.2 + s * 2.6;
            Art.box(ctx, tx - 1.2, my + 0.4, 2.4, 3.9 + (mood === 'attack' ? 1.1 : 0), 0.8, toothCol, { lineWidth: lw * 0.7 });
            ctx.strokeStyle = Art.alpha('#ffffff', 0.5);
            ctx.lineWidth = lw * 0.5;
            ctx.beginPath();
            ctx.moveTo(tx, my + 0.9);
            ctx.lineTo(tx, my + 3.6);
            ctx.stroke();
        }
        if (p.gold) Art.glow(ctx, hx + 1.6, my + 2, 11, BeaverCfg.gold, 0.45 + 0.15 * Math.sin(t * 4));

        // ── Bauhelm (Schluesseltraeger und Boss) ──
        if (p.helmet > 0) {
            const hc = p.helmetCol || BeaverCfg.helmet;
            const hyy = hy - 4.6;
            const hh = p.helmet;
            ctx.save();
            Art.shape(ctx, g => {
                g.moveTo(hx - 9.8, hyy + 1.4);
                g.quadraticCurveTo(hx - 9.6, hyy - 9.4 * hh, hx, hyy - 9.8 * hh);
                g.quadraticCurveTo(hx + 9.6, hyy - 9.4 * hh, hx + 9.8, hyy + 1.4);
                g.closePath();
            }, { x: hx - 9.8, y: hyy - 9.8 * hh, w: 19.6, h: 11.4 * hh }, hc, { glossy: true, lineWidth: lw });
            Art.box(ctx, hx - 11.6, hyy + 0.4, 23.2, 3.0, 1.5, Art.dark(hc, 0.18), { lineWidth: lw * 0.9 });
            // Kamm ueber der Kalotte
            ctx.strokeStyle = Art.alpha(BeaverCfg.helmetDark, 0.85);
            ctx.lineWidth = lw * 0.9;
            ctx.beginPath();
            ctx.moveTo(hx, hyy - 9.6 * hh);
            ctx.lineTo(hx, hyy + 0.6);
            ctx.stroke();
            Art.shine(ctx, hx - 4.2, hyy - 5.2 * hh, 2.4, 3.2, -0.5, 0.5);
            ctx.restore();
        }

        // ── Bauplan (nur der Boss): gerollte Rolle in der Vordertatze ──
        if (p.plan) {
            ctx.save();
            ctx.translate(12.5, hip - 8.4);
            ctx.rotate(-0.5 + Math.sin(t * 2.4) * 0.07);
            Art.box(ctx, -2.2, -8.4, 4.4, 17, 2.1, BeaverCfg.plan, { lineWidth: lw * 0.9 });
            ctx.strokeStyle = Art.alpha(BeaverCfg.planLine, 0.9);
            ctx.lineWidth = lw * 0.6;
            for (let i = 0; i < 3; i++) {
                ctx.beginPath();
                ctx.moveTo(-1.8, -5.4 + i * 4.4);
                ctx.lineTo(1.8, -5.4 + i * 4.4);
                ctx.stroke();
            }
            Art.body(ctx, 0, -8.4, 2.2, 1.1, BeaverCfg.planLine, { highlight: false, lineWidth: lw * 0.7 });
            ctx.restore();
        }

        // ── frisch genagte Spaene am Maul ──
        if (p.chips) {
            for (let i = 0; i < 3; i++) {
                const a = t * 3 + i * 2.1;
                Art.body(ctx, hx + 6 + Math.cos(a) * 5, hy + 6 + Math.sin(a) * 3, 1.3, 0.8, BeaverCfg.chip,
                    { highlight: false, outline: false, rot: a });
            }
        }
        return { hip, hy, ey, top };
    },
};

BeaverCfg.alphaWater = function () { return Art.alpha(BeaverCfg.water, 0.7); };

// ══════════════════════════════════════════
// ── rollender Holzstamm (Stamm-Biber und Stamm-Lawine des Bosses) ──
// ══════════════════════════════════════════

// Rollt geradeaus ueber den Boden, trifft Mark und die Freunde und schiebt sie ein Stueck weg.
// main.js rechnet den Schaden normaler Gegnergeschoesse selbst - dieser Treffer fuehrt ihn selbst
// aus (wie der Gifttropfen in js/scorpion.js), weil das Wegschubsen dazugehoert: der Stamm wirft
// um, er zieht kein Leben im Voruebergehen ab.
class RollingLog extends Projectile {
    constructor(x, y, angle, speed, damage, shove) {
        const sp = speed || 190;
        super(x, y, Math.cos(angle) * sp, Math.sin(angle) * sp, damage || 1, 'enemy', 120);
        this.radius = LOG_R;
        this.lifetime = 2.6;
        this.shove = shove === undefined ? 26 : shove;
        this.rot = Math.random() * TAU;
        this.seed = Math.random() * 10;
    }

    update(dt, world) {
        this.rot += (dt * Math.hypot(this.vx, this.vy)) / 12;
        super.update(dt, world);
        if (this.dead) {
            BeaverArt.chipFx(this.x, this.y, 6);
            return;
        }
        const player = typeof Game !== 'undefined' ? Game.player : null;
        const worldRef = world || (typeof Game !== 'undefined' ? Game.world : null);
        if (player && !player.dead && !player.dodging) {
            const cx = player.x + player.w / 2, cy = player.y + player.h / 2;
            if (Math.hypot(this.x - cx, this.y - cy) < this.radius + player.w / 2 + 2) {
                BeaverArt.hurt(player, this.damage, Math.atan2(this.vy, this.vx), 150);
                BeaverArt.shove({ ref: player }, this.vx, this.vy, this.shove, worldRef);
                BeaverArt.chipFx(this.x, this.y, 9);
                this.dead = true;
                return;
            }
        }
        for (const c of BeaverArt.companions()) {
            const w = c.w || 20, h = c.h || 20;
            if (Math.hypot(this.x - (c.x + w / 2), this.y - (c.y + h / 2)) >= this.radius + Math.max(w, h) / 2 + 2) continue;
            BeaverArt.shove({ ref: c }, this.vx, this.vy, this.shove, worldRef);
            if (this.damage > 0) BeaverArt.hitCompanion(c, this.damage);
            BeaverArt.chipFx(this.x, this.y, 9);
            this.dead = true;
            return;
        }
        if (typeof FX !== 'undefined' && Math.random() < dt * 9) {
            FX.burst(this.x, this.y + 6, [BeaverCfg.chip, BeaverCfg.grain], 1, 45, 0.4, { kind: 'spark' });
        }
    }

    draw(ctx, camera) {
        const p = camera.worldToScreen(this.x, this.y);
        Art.groundShadow(ctx, p.x, p.y + 10, 13, 4.2, 0.28);
        BeaverArt.log(ctx, p.x, p.y, 13, this.rot, 40);
    }
}

// ══════════════════════════════════════════
// ── Welle (Schwanzklatscher) und Flutwelle (Dammbruch) ──
// ══════════════════════════════════════════

// Lauft geradeaus, schiebt alles beiseite, das sie trifft, und zieht dabei Leben.
// big = true fuer die Flutwelle des Dammbruchs (hoher, breiter, schiebt weiter).
class BeaverWave extends Projectile {
    // maxRange = hoechstens so weit weg vom Startpunkt (0 = unbegrenzt). damage 0 = schiebt nur.
    constructor(x, y, angle, speed, damage, shove, big, maxRange) {
        const sp = speed || 118;
        // owner 'lobber' (Muster js/unicorn.js:423): die Engine prueft fuer diese Welle keine
        // Treffer und loescht sie nicht am Spieler - sie schiebt auch hinter Mark weiter.
        super(x, y, Math.cos(angle) * sp, Math.sin(angle) * sp, damage || 0, 'lobber', 140);
        this.big = !!big;
        this.x0 = x; this.y0 = y;
        this.maxRange = maxRange || 0;
        this.radius = this.big ? 26 : WAVE_R_SMALL;
        this.lifetime = this.big ? 3.2 : 1.9;
        this.shove = shove === undefined ? 34 : shove;
        this.seed = Math.random() * 10;
        this.hit = [];
    }

    update(dt, world) {
        super.update(dt, world);
        if (this.dead) return;
        const worldRef = world || (typeof Game !== 'undefined' ? Game.world : null);
        const player = typeof Game !== 'undefined' ? Game.player : null;
        const R = this.radius * (this.big ? 1.15 : 1);
        if (this.maxRange && Math.hypot(this.x - this.x0, this.y - this.y0) >= this.maxRange) {
            BeaverArt.splashFx(this.x, this.y, this.radius * 0.8);
            this.dead = true;
            return;
        }
        if (player && !player.dead && this.hit.indexOf(player) < 0) {
            const cx = player.x + player.w / 2, cy = player.y + player.h / 2;
            if (Math.hypot(this.x - cx, this.y - cy) < R + player.w / 2) {
                this.hit.push(player);
                if (this.damage > 0) BeaverArt.hurt(player, this.damage, Math.atan2(this.vy, this.vx), 150);
                BeaverArt.shove({ ref: player }, this.vx, this.vy, this.shove, worldRef);
                BeaverArt.splashFx(cx, cy, R);
                return;
            }
        }
        for (const c of BeaverArt.companions()) {
            if (this.hit.indexOf(c) >= 0) continue;
            const w = c.w || 20, h = c.h || 20;
            if (Math.hypot(this.x - (c.x + w / 2), this.y - (c.y + h / 2)) >= R + Math.max(w, h) / 2) continue;
            this.hit.push(c);
            BeaverArt.shove({ ref: c }, this.vx, this.vy, this.shove, worldRef);
            BeaverArt.hitCompanion(c, this.damage);
            BeaverArt.splashFx(c.x + w / 2, c.y + h / 2, R);
        }
        if (typeof FX !== 'undefined' && Math.random() < dt * 14) {
            FX.burst(this.x, this.y + 4, [BeaverCfg.waterLight, '#ffffff'], 1, 40, 0.4, { kind: 'bubble', size: 3 });
        }
    }

    draw(ctx, camera) {
        const p = camera.worldToScreen(this.x, this.y);
        const a = Math.atan2(this.vy, this.vx);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(a);
        BeaverArt.wave(ctx, 0, 0, this.radius, 0, this.big);
        ctx.restore();
    }
}

// ══════════════════════════════════════════
// ── kurzlebige Holzwand des Biber-Ingenieurs (liegt in Game.props) ──
// ══════════════════════════════════════════

// Steht einige Sekunden in der Arena und schiebt Mark und die Freunde aus sich heraus - sie kommen
// also nicht hindurch, sondern mussen aussen herum. Haelt nicht aus, faellt in Spaenen auseinander.
// main.js zeichnet und aktualisiert `Game.props` (js/main.js:1827 und 2675), toteprops tun nichts mehr.
class WoodWall {
    constructor(x, y, horiz, life) {
        this.beaverWall = true;
        this.horiz = horiz !== false;
        this.w = this.horiz ? WALL_L : WALL_T;
        this.h = this.horiz ? WALL_T : WALL_L;
        this.x = x - this.w / 2;
        this.y = y - this.h / 2;
        this.life = life || 5.4;
        this.age = 0;
        this.rise = 0;                   // 0..1: die Wandwachst in gut 0,4 s aus dem Boden
        this.gone = false;
        this.seed = Math.random() * 10;
    }

    update(dt, world, player, enemies) {
        if (this.gone) {
            // main.js entfernt props nie selbst (js/main.js:1827, 2675) - der Erzeuger raumt auf.
            if (typeof Game !== 'undefined' && Game.props) {
                const i = Game.props.indexOf(this);
                if (i >= 0) Game.props.splice(i, 1);
            }
            return;
        }
        this.age += dt;
        this.rise = clamp(this.age / 0.4, 0, 1);
        // Der Sieg ueber den Ingenieur laesst den Damm zerfallen: keine Wand schiebt danach weiter.
        if (this.age >= this.life || (typeof Game !== 'undefined' && Game.bossDefeated)) {
            this.gone = true;
            BeaverArt.chipFx(this.x + this.w / 2, this.y + this.h / 2, 14);
            BeaverArt.shake(2.4, 0.1);
            return;
        }
        if (this.rise < 0.35) return;      // erst ausgewachsen, dann schiebt sie weg
        const targets = BeaverArt.targets(player);
        for (const t of targets) {
            if (t.ref.dead || t.ref.koTimer > 0) continue;
            const r = { x: t.x - t.w / 2, y: t.y - t.h / 2, w: t.w, h: t.h };
            if (!rectOverlap(r, this)) continue;
            // kleinste Ueberschneidung aufbricht die Richtung, heraus geschoben
            const left = r.x + r.w - this.x;
            const right = this.x + this.w - r.x;
            const up = r.y + r.h - this.y;
            const down = this.y + this.h - r.y;
            let dx = 0, dy = 0;
            const m = Math.min(left, right, up, down);
            if (m === left) dx = -left; else if (m === right) dx = right;
            else if (m === up) dy = -up; else dy = down;
            const step = Math.min(240 * dt, Math.max(Math.abs(dx), Math.abs(dy)) + 0.5);
            const len = Math.hypot(dx, dy) || 1;
            if (t.ref._moveWithCollision) t.ref._moveWithCollision((dx / len) * step, (dy / len) * step, world);
        }
    }

    draw(ctx, camera) {
        if (this.gone) return;
        const p = camera.worldToScreen(this.x, this.y);
        const cx = p.x + this.w / 2, cy = p.y + this.h / 2;
        const old = this.age > this.life - 0.7 ? clamp((this.life - this.age) / 0.7, 0, 1) : 1;
        const grow = this.rise;
        Art.groundShadow(ctx, cx, cy + Math.max(this.w, this.h) * 0.16, Math.max(this.w, this.h) * 0.5, 6, 0.3);
        ctx.save();
        ctx.translate(cx, cy);
        if (!this.horiz) ctx.rotate(Math.PI / 2);
        const L = WALL_L, H = WALL_T * grow * (0.7 + 0.3 * old);
        // drei Bretter uebereinander, zwei Pfosten davor
        for (let i = 0; i < 3; i++) {
            const yy = -H / 2 + (i + 0.5) * (H / 3) - H * 0.06;
            Art.box(ctx, -L / 2 + (i % 2) * 2, yy - H / 6.4, L - (i % 2) * 4, H / 3.4, 2,
                i % 2 ? BeaverCfg.woodMid : BeaverCfg.wood, { lineWidth: 1.3 });
        }
        for (const s of [-1, 1]) {
            Art.box(ctx, s * (L / 2 - 7) - 2.6, -H / 2 - 2.4, 5.2, H + 4.4, 1.8, BeaverCfg.woodDark, { lineWidth: 1.2 });
            ctx.fillStyle = Art.alpha(BeaverCfg.helmetDark, 0.85);
            ctx.beginPath();
            ctx.arc(s * (L / 2 - 7), -H * 0.16, 1.05, 0, TAU);
            ctx.fill();
        }
        if (old < 1) {
            ctx.globalAlpha = (1 - old) * 0.8;
            BeaverArt.chipFx(0, 0, 1);
            ctx.globalAlpha = 1;
        }
        ctx.restore();
    }
}

// ══════════════════════════════════════════
// ── der Biber (drei Rollen, eine Klasse) ──
// ══════════════════════════════════════════

// main.js setzt pro Welt eine Gegnerklasse ein (js/main.js:1318 `add(Beaver, 22)`), die Rollen
// steckt sich jeder Biber selbst zu: Stamm-, Nager- und Schwanz-Biber. Der Schluesseltraeger
// (Flag setzt main.js) traegt Bauhelm und goldenen Zahn.
class Beaver extends Enemy {
    constructor(x, y) {
        super(x, y, 30, 28);
        const rollen = ['log', 'gnaw', 'slap'];
        this.role = rollen[randInt(0, 2)];
        this.hp = this.maxHp = this.role === 'gnaw' ? 6 : 7;
        this.speed = this.role === 'gnaw' ? randRange(56, 66) : randRange(42, 52);
        this.damage = 1;
        this.contactDamage = true;
        this.phasesThroughWalls = false;
        this.flying = false;
        this.fxColor = this.role === 'slap' ? BeaverCfg.water : BeaverCfg.wood;
        this.seed = Math.random() * 10;
        this.detectionRange = this.role === 'log' ? 260 : this.role === 'gnaw' ? 210 : 250;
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
        this.hitOnce = [];
        this.golden = false;
        this._keyInit = false;
    }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    _colors() {
        if (this.role === 'gnaw') return C_BEAV_GNAW;
        if (this.role === 'slap') return C_BEAV_SLAP;
        return C_BEAV_LOG;
    }

    // Reichweite der jeweiligen Wirkung
    _R() { return this.role === 'gnaw' ? 30 : 34; }

    update(dt, world, player, enemies, projectiles) {
        this.baseUpdate(dt, world);
        if (this.dead) return;
        if (this.isKeyGhost && !this._keyInit) {
            // Schluesseltraeger (Flag setzt main.js): Bauhelm, goldener Zahn, etwas fliker und zaeher
            this._keyInit = true;
            this.golden = true;
            this.hp = this.maxHp = 10;
            this.speed = randRange(58, 66);
        }
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        this.moving = false;
        const still = this.state === 'rollWind' || this.state === 'slapWind' || this.state === 'biteWind' || this.state === 'bite';
        if (!still) {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 7);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 7);
            if (Math.abs(dx) > 6) this.face = dx > 0 ? 1 : -1;
        }
        this.stateT -= dt;
        switch (this.state) {
            case 'rollWind':
                if (this.stateT <= 0) {
                    const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
                    if (list && this._unterCap(list, LOG_CAP, RollingLog)) {
                        const a = Math.atan2(this.dir.y, this.dir.x);
                        list.push(new RollingLog(mx + this.dir.x * 22, my + this.dir.y * 22 + 6, a, this.golden ? 214 : 190, 1, this.golden ? 34 : 26));
                        BeaverArt.chipFx(mx + this.dir.x * 22, my + 10, 7);
                        BeaverArt.shake(2.0, 0.1);
                    }
                    this._set('roll', 0.28);
                }
                break;
            case 'roll':
                if (this.stateT <= 0) {
                    this.cool = this.golden ? randRange(1.5, 2.1) : randRange(2.0, 2.8);
                    this._set('walk', 0);
                }
                break;
            case 'biteWind':
                if (this.stateT <= 0) {
                    const a = this.aim || { x: mx + this.face * 26, y: my };
                    BeaverArt.areaHit(a.x, a.y, this._R(), this.damage, this.hitOnce, 22, world);
                    BeaverArt.chipFx(a.x, a.y, 11);
                    BeaverArt.ring(a.x, a.y, BeaverCfg.tooth, this._R(), 0.24, 3);
                    BeaverArt.shake(2.6, 0.12);
                    this._set('bite', 0.2);
                }
                break;
            case 'bite':
                if (this.stateT <= 0) {
                    this.cool = this.golden ? randRange(0.9, 1.4) : randRange(1.3, 1.9);
                    this._set('gnawHop', 0.34);
                }
                break;
            case 'gnawHop':
                this._hop(dt, world, dist, dx, dy);
                if (this.stateT <= 0) this._set('walk', 0);
                break;
            case 'slapWind':
                if (this.stateT <= 0) {
                    const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
                    this.hitOnce = [];
                    BeaverArt.areaHit(mx, my, SLAP_R_SMALL, this.damage, this.hitOnce, 26, world);
                    if (list && this._unterCap(list, BEAVER_WAVE_CAP, BeaverWave)) {
                        const a = Math.atan2(this.dir.y, this.dir.x);
                        const w = new BeaverWave(mx + this.dir.x * 4, my + this.dir.y * 4, a, this.golden ? 138 : 118, 0, this.golden ? 44 : 34, false, 0);
                        w.maxRange = Math.max(6, SLAP_R_SMALL - 4 - w.radius);   // die Welle endet an der Ansage
                        BeaverArt.splashFx(mx, my + 8, 30);
                        BeaverArt.shake(3.0, 0.14);
                    }
                    this._set('slap', 0.24);
                }
                break;
            case 'slap':
                if (this.stateT <= 0) {
                    this.cool = this.golden ? randRange(1.6, 2.2) : randRange(2.2, 3.0);
                    this._set('walk', 0);
                }
                break;
            default: this._walk(dt, world, player, dist, dx, dy);
        }
    }

    // nicht mehr als `cap` eigene Geschosse dieser Art gleichzeitig unterwegs
    _unterCap(list, cap, K) {
        let n = 0;
        for (const p of list) if (!p.dead && p instanceof K) n++;
        return n < cap;
    }

    // ── Verhalten bis zum Ansatz: Abstand halten, dann die eigene Wirkung ──
    _walk(dt, world, player, dist, dx, dy) {
        if (player.dead) {
            this.step += dt * 2.2;
            Kit915.rush(this, Math.sin(this.step) * this.speed * 0.22 * dt, Math.cos(this.step * 0.7) * this.speed * 0.22 * dt, world);
            return;
        }
        this.cool -= dt;
        const nah = this.role === 'gnaw' ? 46 : 96;
        const fern = this.role === 'slap' ? 150 : 120;
        let vx = 0, vy = 0;
        if (dist > fern) { vx = dx / dist; vy = dy / dist; }
        else if (dist < nah) { vx = -dx / dist; vy = -dy / dist; }
        if (vx || vy) {
            Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
            this.moving = true;
            this.step += dt * 8.6;
        } else this.step += dt * 1.8;
        if (this.cool > 0 || dist > this.detectionRange) return;
        const near = BeaverArt.nearTarget(player, this.centerX(), this.centerY(), this.detectionRange);
        const ziel = near ? { x: near.t.x, y: near.t.y } : { x: this.centerX() + this.face * 40, y: this.centerY() };
        this.dir = { x: ziel.x - this.centerX(), y: ziel.y - this.centerY() };
        const len = Math.hypot(this.dir.x, this.dir.y) || 1;
        this.dir.x /= len;
        this.dir.y /= len;
        if (Math.abs(this.dir.x) > 0.25) this.face = this.dir.x > 0 ? 1 : -1;
        this.hitOnce = [];
        if (this.role === 'log') {
            this.aim = ziel;
            this._set('rollWind', this.golden ? 0.46 : 0.58);
        } else if (this.role === 'slap') {
            this.aim = ziel;
            this._set('slapWind', this.golden ? 0.46 : 0.58);
        } else if (dist < 132) {
            this.aim = { x: ziel.x, y: ziel.y };
            this._set('biteWind', this.golden ? 0.42 : 0.52);
        } else {
            this._set('gnawHop', 0.36);          // nagt sich in Saetzen heran
        }
    }

    // Nag-Satz: kurzer schneller Sprung in Richtung Ziel, Spaene fliegen
    _hop(dt, world, dist, dx, dy) {
        const vx = dist > 30 ? dx / dist : 0, vy = dist > 30 ? dy / dist : 0;
        Kit915.rush(this, vx * this.speed * 1.7 * dt, vy * this.speed * 1.7 * dt, world);
        this.moving = true;
        this.step += dt * 15;
        if (Math.random() < dt * 16) BeaverArt.chipFx(this.centerX() + this.face * 8, this.centerY() + 6, 3);
    }

    // Ansagen am Boden: Stamm-Bahn, Biss-Kreis, Klatsch-Kreis (unter allen Figuren)
    drawUnder(ctx, camera) {
        if (this.dead) return;
        const st = this.state;
        const k = this._k();
        const s = camera.worldToScreen(this.centerX(), this.centerY());
        if (st === 'rollWind') {
            const len = Kit915.laneLength(this, this.dir.x, this.dir.y, typeof Game !== 'undefined' ? Game.world : null, 300);
            LateWorldArt.lane(ctx, s.x, s.y, Math.atan2(this.dir.y, this.dir.x), Math.max(40, len), LOG_LANE_W, k, BeaverCfg.warnWood);
            return;
        }
        if (st === 'biteWind' || st === 'bite') {
            const a = this.aim || { x: this.centerX() + this.face * 26, y: this.centerY() };
            const p = camera.worldToScreen(a.x, a.y);
            LateWorldArt.warn(ctx, p.x, p.y, this._R(), st === 'bite' ? 1 : k, BeaverCfg.warn);
            if (st === 'biteWind') LateWorldArt.chevrons(ctx, s.x, s.y, Math.atan2(a.y - this.centerY(), a.x - this.centerX()), k, BeaverCfg.tooth);
            return;
        }
        if (st === 'slapWind' || st === 'slap') {
            Art.ring(ctx, s.x, s.y + 6, 16 + 14 * k, BeaverCfg.water, 2.6, 0.35 + 0.35 * k);
            if (st === 'slapWind') {
                LateWorldArt.warn(ctx, s.x, s.y + 6, SLAP_R_SMALL, k, BeaverCfg.warnPush);
                LateWorldArt.chevrons(ctx, s.x, s.y, Math.atan2(this.dir.y, this.dir.x), k, BeaverCfg.warnPush);
            }
        }
    }

    draw(ctx, camera) {
        const pos = camera.worldToScreen(this.x, this.y);
        const cx = pos.x + this.w / 2;
        const foot = pos.y + this.h;
        ctx.save();
        if (this.dead) {
            if (LateWorldArt.deathPop(ctx, this, cx, foot - 15)) {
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
        const c = this._colors();
        const k = this._k();
        const tired = !dead && this.hp <= this.maxHp / 3;
        const wind = (st === 'rollWind' || st === 'slapWind' || st === 'biteWind') ? k : 0;
        const doing = st === 'roll' || st === 'slap' || st === 'bite';
        const hop = st === 'gnawHop';
        const walk = this.moving && !dead ? Math.sin(this.step * 2) : 0;
        const liftTail = st === 'slapWind' ? k : (st === 'slap' ? 0 : 0);
        const slap = st === 'slap' ? 1 : 0;
        const bob = dead ? -1 : (hop ? Math.abs(Math.sin(this.step * 2)) * 2.4
            : this.moving ? Math.abs(walk) * 1.1 : Math.sin(t * 2.1) * 0.7) + wind * 2.2 - (doing ? 1.6 : 0);
        const squ = dead ? 0 : (this.moving ? Math.abs(walk) * 0.028 : Math.sin(t * 2.1) * 0.014) + wind * 0.02;
        ctx.save();
        Kit915.scaleAt(ctx, 0, 0, 1 + squ, 1 - squ);
        ctx.scale(this.face, 1);
        if (this.isKeyGhost && !dead) Art.glow(ctx, 0, -22, 28, BeaverCfg.gold, 0.28 + 0.1 * Math.sin(t * 3));
        const mood = dead ? 'dead' : (wind > 0 || doing) ? 'attack' : tired ? 'tired' : 'calm';
        BeaverArt.figure(ctx, {
            c, lw: 1.25, t, bob, walk, mood,
            role: this.role,
            tail: { lift: liftTail, slap },
            helmet: this.golden ? 1 : 0,
            gold: this.golden,
            chips: !dead && (this.role === 'gnaw' && (hop || st === 'biteWind' || st === 'bite')),
            look: { x: this.look.x * this.face, y: this.look.y },
        });
        ctx.restore();
    }
}

// ══════════════════════════════════════════
// ── Boss: BIBER-INGENIEUR (Endgegner Welt 65) ──
// ══════════════════════════════════════════

// Grosser Biber mit Bauhelm und Bauplan, 148 LP, bleibt im Boss-Raum (Dammkrone ueber dem Kanal).
//   Bauhelm-Ablauf Phase 1: Holzwand -> Baumstamm-Lawine -> Schwanzklatscher -> Verschnaufpause,
//   und einmal pro Umlauf der Dammbruch. Phase 2 (halbe LP): schneller, drei Waende, fuenf Staemme,
//   die Flut kommt in jedem zweiten Umlauf. Nach grossen Angriffen wird er bei wenig Leben
//   schwindelig (Sterne, kurz wehrlos) - Marks Zeit zum Zurueckschlagen.
// Schaden macht nur, was angesagt ist (contactDamage = false).
class BossBeaverEngineer extends Enemy {
    constructor(x, y) {
        super(x, y, 92, 78);
        this.hp = 148;
        this.maxHp = 148;
        this.speed = 34;
        this.damage = 2;
        this.isBoss = true;
        this.contactDamage = false;
        this.phasesThroughWalls = false;
        this.shadow = { rx: 42, ry: 13, dy: 37, alpha: 0.32 };
        this.fxColor = BeaverCfg.wood;
        this.seed = Math.random() * 10;
        this.face = 1;
        this.look = { x: 0, y: 0.2 };
        this.phase = 1;
        this.state = 'intro';
        this.stateT = 1.9;
        this.stateDur = 1.9;
        this.seq = 0;
        this.cool = 0.7;
        this.step = 0;
        this.moving = false;
        this.angry = 0;
        this.bigHits = 0;
        this.hitOnce = [];
        // Holzwand
        this.wallSpots = [];
        // Stamm-Lawine
        this.lanes = [];
        this.logLeft = 0;
        this.logT = 0;
        // Schwanzklatscher
        this.slapR = SLAP_R;
        // Dammbruch
        this.floodDir = 1;
        this.floodT = 0;
        this.floodProg = 0;
        this.floodSpan = null;
        this.floodWaves = [];
    }

    static room(world) { return BeaverArt.room(world); }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    // Innenraum des Kampfs: im echten Bosskampf der Boss-Raum, sonst eine Flaeche um den Startpunkt
    _arena(world) {
        const r = BeaverArt.room(world);
        if (r) return r;
        const hx = this.homeX || this.centerX(), hy = this.homeY || this.centerY();
        return { x: hx - 178, y: hy - 142, w: 356, h: 284 };
    }

    // Wo der Biber Staemme rollen laesst (vor seinen Tatzen)
    _muzzle() { return { x: this.centerX() + this.face * 26, y: this.centerY() + 12 }; }

    update(dt, world, player, enemies, projectiles) {
        this.baseUpdate(dt, world);
        if (this.dead) return;
        this.angry += ((this.phase === 2 ? 1 : 0) - this.angry) * Math.min(1, dt * 3);
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        if (this.phase === 1 && this.hp <= this.maxHp * 0.5) {
            this.phase = 2;
            this.speed = 46;
            this.bigHits = 0;
            BeaverArt.burst(mx, my - 26, [BeaverCfg.wood, '#ffffff', BeaverCfg.helmet], 24, 205, 0.7, { kind: 'star' });
            BeaverArt.ring(mx, my, BeaverCfg.helmet, 108, 0.6, 6);
            BeaverArt.shake(8, 0.45);
        }
        const still = this.state === 'intro' || this.state === 'dizzy';
        if (!still) {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 6);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 6);
            const zielstreu = this.state === 'logWind' || this.state === 'logRun' || this.state === 'floodWind' || this.state === 'floodRun';
            if (!zielstreu && Math.abs(dx) > 12) this.face = dx > 0 ? 1 : -1;
        }
        this.stateT -= dt;
        switch (this.state) {
            case 'intro':
                if (this.stateT <= 0) this._set('walk', 0);
                break;
            case 'walk': this._walk(dt, world, player, dist, dx, dy); break;
            case 'wallWind':
                if (this.stateT <= 0) { this._raiseWalls(); this._set('wallBuild', 0.34); }
                break;
            case 'wallBuild':
                if (this.stateT <= 0) { this.wallSpots = []; this._afterBig(); }
                break;
            case 'logWind':
                if (this.stateT <= 0) {
                    this.logLeft = this.lanes.length;
                    this.logT = 0;
                    this._set('logRun', 0.24 + this.lanes.length * 0.2);
                }
                break;
            case 'logRun': this._runLogs(dt, projectiles); break;
            case 'slapWind':
                if (this.stateT <= 0) { this._slap(world, projectiles); this._set('slap', 0.26); }
                break;
            case 'slap':
                if (this.stateT <= 0) this._afterBig();
                break;
            case 'floodWind':
                if (this.stateT <= 0) this._startFlood(world, projectiles);
                break;
            case 'floodRun': this._runFlood(dt); break;
            case 'dizzy':
                if (this.stateT <= 0) {
                    this.cool = this.phase === 2 ? 0.45 : 0.8;
                    this._set('walk', 0);
                }
                break;
            default:                // pant
                if (this.stateT <= 0) this._set('walk', 0);
        }
        BeaverArt.clampToRoom(this, world);
    }

    // ── Bewegung im Raum, dann der naechste grosse Angriff ──
    _walk(dt, world, player, dist, dx, dy) {
        this.moving = !player.dead;
        if (player.dead) { this.step += dt * 1.8; return; }
        this.step += dt * 5.4;
        let vx = 0, vy = 0;
        if (dist > 138) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 76) { vx = -dx / dist; vy = -dy / dist; }
        else { vx = (-dy / dist) * (this.seed > 5 ? 1 : -1); vy = (dx / dist) * (this.seed > 5 ? 1 : -1); }
        Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
        if (this.moving && Math.random() < dt * 6) BeaverArt.chipFx(this.centerX() - vx * 26, this.y + this.h - 3, 4);
        this.cool -= dt;
        if (this.cool > 0) return;
        const cyc = this.phase === 2 ? BossBeaverEngineer.CYCLE2 : BossBeaverEngineer.CYCLE1;
        let what = cyc[this.seq % cyc.length];
        this.seq++;
        if (this.phase === 1 && what === 'logs' && this.seq % 3 === 0) what = 'flood';   // Flut nur alle drei Umlaeufe
        if (what === 'wall') this._startWalls(world, player);
        else if (what === 'logs') this._startLogs(world, player);
        else if (what === 'slap') this._set('slapWind', this.phase === 2 ? 0.46 : 0.6);
        else if (what === 'flood') this._startFloodWind(world);
        else this.cool = this.phase === 2 ? 0.45 : 0.9;       // bewusste Verschnaufpause
    }

    // ── a) Holzwaende: kurzlebig, Mark muss aussen herum ──
    _startWalls(world, player) {
        this.wallSpots = this._wallSpots(world, player);
        this._set('wallWind', this.phase === 2 ? 0.62 : 0.82);
    }

    // Freie Plaetze im Raum, weit genug von Mark und Boss entfernt, nicht an der Boss-Tuer
    _wallSpots(world, player) {
        const r = this._arena(world);
        const want = this.phase === 2 ? 3 : 2;
        const out = [];
        const targets = BeaverArt.targets(player);
        for (let tries = 0; tries < 60 && out.length < want; tries++) {
            const horiz = Math.random() < 0.5;
            const w = horiz ? WALL_L : WALL_T, h = horiz ? WALL_T : WALL_L;
            const x = randRange(r.x + 56, r.x + r.w - 56);
            const y = randRange(r.y + 52, r.y + r.h - 52);
            if (!BeaverArt.free(world, x, y, 26)) continue;
            if (Math.hypot(x - this.centerX(), y - this.centerY()) < 74) continue;
            let nah = false;
            for (const t of targets) if (Math.hypot(t.x - x, t.y - y) < 64) nah = true;
            for (const s of out) if (Math.hypot(s.x - x, s.y - y) < 92) nah = true;
            if (nah) continue;
            out.push({ x, y, horiz, w, h });
        }
        return out;
    }

    _raiseWalls() {
        if (typeof Game === 'undefined' || !Game.props) return;
        for (const s of this.wallSpots) {
            const wall = new WoodWall(s.x, s.y, s.horiz, this.phase === 2 ? 4.8 : 6.0);
            Game.props.push(wall);
            BeaverArt.chipFx(s.x, s.y, 12);
            BeaverArt.ring(s.x, s.y, BeaverCfg.wood, 44, 0.3, 4);
        }
        BeaverArt.shake(5.0, 0.2);
    }

    // ── b) Baumstamm-Lawine: mehrere Staemme nacheinander auf angesagten Bahnen ──
    _startLogs(world, player) {
        const m = this._muzzle();
        const n = this.phase === 2 ? 5 : 3;
        const pts = BeaverArt.targets(player)
            .map(t => ({ t, d: Math.hypot(t.x - m.x, t.y - m.y) }))
            .sort((a, b) => a.d - b.d)
            .slice(0, n)
            .map(o => ({ x: o.t.x, y: o.t.y }));
        // Fehlende Ziele: die uebrigen Bahnen faechern um Mark herum
        const basis = pts.length ? Math.atan2(pts[0].y - m.y, pts[0].x - m.x) : Math.atan2(this.look.y, this.look.x);
        let i = 0;
        while (pts.length < n) {
            const a = basis + (i + 1) * (i % 2 ? -0.42 : 0.42);
            pts.push({ x: m.x + Math.cos(a) * 150, y: m.y + Math.sin(a) * 150 });
            i++;
        }
        this.lanes = pts.map(p => {
            const a = Math.atan2(p.y - m.y, p.x - m.x);
            const len = Math.max(60, Kit915.laneLength(this, Math.cos(a), Math.sin(a), world, 320));
            return { x: m.x, y: m.y, a, len };
        });
        if (Math.abs(Math.cos(this.lanes[0].a)) > 0.2) this.face = Math.cos(this.lanes[0].a) > 0 ? 1 : -1;
        this._set('logWind', this.phase === 2 ? 0.62 : 0.84);
    }

    // Die Staemme rollen nacheinander an - die Bahn stand vorher fest, sie wird nicht umgeworfen
    _runLogs(dt, projectiles) {
        this.logT -= dt;
        const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
        while (this.logLeft > 0 && this.logT <= 0) {
            const lane = this.lanes[this.lanes.length - this.logLeft];
            this.logLeft--;
            this.logT = 0.22;
            if (!list) continue;
            let n = 0;
            for (const p of list) if (!p.dead && p instanceof RollingLog) n++;
            if (n >= LOG_CAP) continue;
            list.push(new RollingLog(lane.x + Math.cos(lane.a) * 18, lane.y + Math.sin(lane.a) * 18,
                lane.a, this.phase === 2 ? 236 : 208, 1, this.phase === 2 ? 42 : 30));
            BeaverArt.chipFx(lane.x + Math.cos(lane.a) * 18, lane.y + 10, 7);
            BeaverArt.shake(2.4, 0.1);
        }
        if (this.stateT <= 0 || (this.logLeft <= 0 && this.logT <= 0)) this._afterBig();
    }

    // ── c) Schwanzklatscher: Welle rundum, schiebt weg ──
    _slap(world, projectiles) {
        const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
        const cx = this.centerX(), cy = this.centerY();
        const n = this.phase === 2 ? 8 : 6;
        // Der angesagte Kreis ist der Trefferkreis; die Wellen darunter schieben nur beiseite.
        this.hitOnce = [];
        BeaverArt.areaHit(cx, cy, this.slapR, this.damage, this.hitOnce, 46, world);
        BeaverArt.splashFx(cx, cy + 12, this.slapR);
        BeaverArt.ring(cx, cy + 10, BeaverCfg.waterLight, this.slapR, 0.42, 6);
        BeaverArt.shake(6.5, 0.26);
        if (!list) return;
        for (let i = 0; i < n; i++) {
            let live = 0;
            for (const p of list) if (!p.dead && p instanceof BeaverWave) live++;
            if (live >= BEAVER_WAVE_CAP) break;
            const a = (TAU * i) / n + 0.2;
            const w = new BeaverWave(cx + Math.cos(a) * 8, cy + Math.sin(a) * 8, a, 122, 0, this.phase === 2 ? 52 : 40, false, 0);
            w.maxRange = Math.max(6, this.slapR - 8 - w.radius);                 // die Welle endet an der Ansage
        }
    }

    // ── d) Dammbruch: eine Flutwelle quert den Raum und schiebt alles zur Seite ──
    // Die Richtung steht in der Ansage fest und wird nicht mehr umgeworfen.
    _startFloodWind(world) {
        const r = this._arena(world);
        const horizontal = r.w >= r.h;
        this.floodSpan = { horizontal, x: r.x, y: r.y, w: r.w, h: r.h, sx: 0, sy: 0 };
        const e = this._floodEdge();
        this.floodSpan.sx = e.x; this.floodSpan.sy = e.y;
        this.floodDir = horizontal
            ? (this.centerX() > r.x + r.w / 2 ? -1 : 1)
            : (this.centerY() > r.y + r.h / 2 ? -1 : 1);
        this.floodT = 0;
        this._set('floodWind', this.phase === 2 ? 0.86 : 1.05);
    }

    // Winkel der Flutwellen: entlang der gewaehlten Achse in Flutrichtung
    _floodAngle() {
        const s = this.floodSpan;
        if (s && !s.horizontal) return this.floodDir > 0 ? Math.PI / 2 : -Math.PI / 2;
        return this.floodDir > 0 ? 0 : Math.PI;
    }

    // Kante, an der das Wasser bricht, und wie weit die Front schon im Raum steht (in Kachel-Einheiten)
    _floodEdge() {
        const s = this.floodSpan;
        if (!s) return null;
        return s.horizontal
            ? { x: this.floodDir > 0 ? s.x : s.x + s.w, y: s.y }
            : { x: s.x, y: this.floodDir > 0 ? s.y : s.y + s.h };
    }

    _startFlood(world, projectiles) {
        const s = this.floodSpan;
        if (!s) { this._afterBig(); return; }
        const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
        const e = this._floodEdge();
        const a = this._floodAngle();
        this.floodT = 0;
        this.floodProg = 0;
        this.floodWaves = [];
        const n = s.horizontal ? 5 : 4;
        if (list) {
            for (let i = 0; i < n; i++) {
                let live = 0;
                for (const p of list) if (!p.dead && p instanceof BeaverWave) live++;
                if (live >= BEAVER_WAVE_CAP) break;
                const x = s.horizontal ? e.x : s.x + ((i + 0.5) / n) * s.w;
                const y = s.horizontal ? s.y + ((i + 0.5) / n) * s.h : e.y;
                const wave = new BeaverWave(x, y, a, 158, 1, 70, true);
                wave.lifetime = 3.6;
                list.push(wave);
                this.floodWaves.push(wave);
            }
        }
        BeaverArt.splashFx(e.x, e.y + (s.horizontal ? s.h / 2 : 0), 60);
        BeaverArt.shake(9, 0.4);
        // Die Zustandszeit laeuft in Boss-Zeit (BOSS_TEMPO 3,45): das Wasser selbst fliegt in
        // echter Zeit und braucht gut 2,4 s durch den Raum - so lange bleibt der Zustand an.
        this._set('floodRun', 8.4);
    }

    // Der Wasserstand folgt den laufenden Wellen (Zeichenlage) - das Schieben besorgen die
    // Wellen selbst. Der Zustand endet, wenn die letzte Welle den Raum verlassen hat.
    _runFlood(dt) {
        this.floodT += dt;
        const s = this.floodSpan;
        let lebt = false, vor = 0;
        const span = s ? (s.horizontal ? s.w : s.h) : 1;
        for (const w of this.floodWaves) {
            if (!w || w.dead) continue;
            lebt = true;
            vor = Math.max(vor, s ? Math.abs((s.horizontal ? w.x - s.sx : w.y - s.sy)) : 0);
        }
        this.floodProg = clamp(vor / Math.max(1, span), 0, 1);
        if (this.stateT <= 0 || (!lebt && this.floodT > 0.35)) {
            this.floodSpan = null;
            this.floodWaves = [];
            this._afterBig();
        }
    }

    // Nach grossen Angriffen: Verschnaufpause - und bei wenig Leben wird er schwindelig.
    _afterBig() {
        this.bigHits++;
        const low = this.hp <= this.maxHp * 0.35;
        if (low) {
            this._set('dizzy', this.hp <= this.maxHp * 0.2 ? 2.2 : 1.7);
            BeaverArt.burst(this.centerX(), this.y + 8, ['#ffe35a', '#ffffff'], 12, 100, 0.5, { kind: 'star' });
            return;
        }
        if (this.phase === 2 && this.bigHits % 2 === 0) {
            this._set('dizzy', 1.3);
            BeaverArt.burst(this.centerX(), this.y + 8, ['#ffe35a', '#ffffff'], 9, 90, 0.45, { kind: 'star' });
            return;
        }
        this.cool = this.phase === 2 ? 0.5 : 0.9;
        this._set('pant', this.cool + 0.4);
    }

    // Ansagen am Boden: Waende, Stamm-Bahnen, Klatschkreis, Flutbahn - immer unter allen Figuren
    drawUnder(ctx, camera) {
        if (this.dead) return;
        const st = this.state;
        const k = this._k();
        if (st === 'wallWind') {
            for (const s of this.wallSpots) {
                const p = camera.worldToScreen(s.x, s.y);
                BeaverArt.warnRect(ctx, p.x, p.y, s.w, s.h, k, BeaverCfg.warnWood);
                Art.limb(ctx, p.x - 8, p.y + 6, p.x + 8, p.y - 6, 2.4, Art.alpha('#ffffff', 0.5 + 0.4 * k));
            }
            return;
        }
        if (st === 'logWind' || st === 'logRun') {
            for (let i = 0; i < this.lanes.length; i++) {
                const lane = this.lanes[i];
                const p = camera.worldToScreen(lane.x, lane.y);
                const schon = st === 'logRun' && i < this.lanes.length - this.logLeft;
                LateWorldArt.lane(ctx, p.x, p.y, lane.a, lane.len, LOG_LANE_W, schon ? 1 : k,
                    schon ? BeaverCfg.wood : BeaverCfg.warnWood);
                if (!schon) Art.text(ctx, String(i + 1), p.x + Math.cos(lane.a) * 26, p.y + Math.sin(lane.a) * 26,
                    { size: 13, color: '#ffffff', outline: 'rgba(60,30,4,0.85)' });
            }
            return;
        }
        if (st === 'slapWind' || st === 'slap') {
            const p = camera.worldToScreen(this.centerX(), this.centerY() + 10);
            LateWorldArt.warn(ctx, p.x, p.y, this.slapR, st === 'slap' ? 1 : k, BeaverCfg.warnPush);
            if (st === 'slapWind') Art.ring(ctx, p.x, p.y, this.slapR * (0.35 + 0.65 * k), BeaverCfg.water, 3, 0.4);
            return;
        }
        if (st === 'floodWind' || st === 'floodRun') {
            const s = this.floodSpan;
            if (!s) return;
            if (st === 'floodWind') {
                const p = camera.worldToScreen(s.x + s.w / 2, s.y + s.h / 2);
                const a = this._floodAngle();
                const len = s.horizontal ? s.w : s.h;
                LateWorldArt.lane(ctx, p.x - Math.cos(a) * len / 2, p.y - Math.sin(a) * len / 2, a, len,
                    s.horizontal ? s.h : s.w, k, BeaverCfg.warnPush);
                return;
            }
            // laufende Flut: das Wasser hinter der Front liegt sichtbar in der Arena
            const a = camera.worldToScreen(s.x, s.y);
            const prog = clamp(this.floodProg, 0, 1);
            const prev = ctx.globalAlpha;
            ctx.fillStyle = Art.alpha(BeaverCfg.water, 0.34);
            if (s.horizontal) {
                const wp = s.w * prog;
                ctx.fillRect(this.floodDir > 0 ? a.x : a.x + s.w - wp, a.y, wp, s.h);
            } else {
                const hp = s.h * prog;
                ctx.fillRect(a.x, this.floodDir > 0 ? a.y : a.y + s.h - hp, s.w, hp);
            }
            ctx.globalAlpha = prev;
        }
    }

    draw(ctx, camera) {
        const pos = camera.worldToScreen(this.x, this.y);
        const cx = pos.x + this.w / 2;
        const foot = pos.y + this.h;
        ctx.save();
        if (this.dead) {
            LateWorldArt.bossDeath(ctx, this, cx, foot - 32);
            ctx.translate(cx, foot);
            this._body(ctx, true);
            ctx.restore();
            return;
        }
        ctx.translate(cx, foot);
        this._body(ctx, false);
        ctx.restore();
    }

    // Riesiger Biber: dieselbe Figur wie die kleinen, 2,35-mal so gross, mit Bauhelm, Bauplan
    // und Werkzeugguertel. Phase 2 mit roten Augen, gerissener Helm-Kralle und Spaenen im Fell.
    _body(ctx, dead) {
        const S = 2.35;
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const p2 = this.phase === 2;
        const k = this._k();
        const dizzy = st === 'dizzy';
        const rest = st === 'pant';
        const intro = st === 'intro';
        const wallWind = st === 'wallWind' ? k : 0;
        const wallBuild = st === 'wallBuild';
        const logWind = st === 'logWind' ? k : 0;
        const logRun = st === 'logRun';
        const slapWind = st === 'slapWind' ? k : 0;
        const slap = st === 'slap';
        const floodWind = st === 'floodWind' ? k : 0;
        const floodRun = st === 'floodRun';
        const wind = Math.max(wallWind, logWind, slapWind, floodWind);
        const walk = this.moving && !dizzy && !dead ? Math.sin(this.step * 2) : 0;
        const liftTail = slapWind ? k : 0;
        const slapAmt = slap || floodRun ? 1 : 0;
        const bob = dead ? -1 : (this.moving ? Math.abs(walk) * 1.2 : Math.sin(t * 1.7) * 1.0)
            + wind * 3.4 - ((logRun || wallBuild) ? 2.2 : 0) - (rest ? 1.6 : 0);
        const squ = dead ? 0 : (this.moving ? Math.abs(walk) * 0.03 : Math.sin(t * 1.7) * 0.014) + wind * 0.022;
        ctx.save();
        Kit915.scaleAt(ctx, 0, 0, 1 + squ, 1 - squ);
        ctx.scale(this.face * S, S);
        if (p2 && !dead) Art.glow(ctx, 0, -26, 34, BeaverCfg.wood, 0.16 * this.angry + 0.06 * Math.sin(t * 6));
        const mood = dead ? 'dead' : dizzy ? 'dizzy'
            : (wind > 0 || logRun || wallBuild || slap || floodRun || intro) ? 'attack'
                : rest ? 'tired' : 'calm';
        const f = BeaverArt.figure(ctx, {
            c: p2 ? C_BEAV_GNAW : C_BEAV_LOG, lw: 0.78, t, bob, walk, mood,
            role: 'boss', tail: { lift: liftTail, slap: slapAmt },
            helmet: 1.16, helmetCol: p2 ? BeaverCfg.helmetMid : BeaverCfg.helmet,
            plan: true, gold: false, red: p2,
            chips: p2 && !dead,
            look: { x: this.look.x * this.face, y: this.look.y },
        });
        ctx.restore();
        if (dizzy && !dead) LateWorldArt.dizzy(ctx, 0, f.ey * S - 12, 30, 4.8);
        // Dammriss-Zeichen in Phase 2: Wasser tropfelt vom Bauplan
        if (p2 && !dizzy && !dead) {
            const prev = ctx.globalAlpha;
            ctx.fillStyle = BeaverCfg.waterLight;
            for (let i = 0; i < 3; i++) {
                const q = (t * 0.9 + i / 3) % 1;
                ctx.globalAlpha = prev * (1 - q) * 0.5;
                ctx.beginPath();
                ctx.arc(12 * S + Math.sin(t * 3 + i) * 3, (f.hip - 6) * S + q * 26, 2.4 + q * 3.4, 0, TAU);
                ctx.fill();
            }
            ctx.globalAlpha = prev;
        }
    }
}

BossBeaverEngineer.CYCLE1 = ['wall', 'logs', 'slap', 'walk'];
BossBeaverEngineer.CYCLE2 = ['logs', 'wall', 'flood', 'slap', 'logs', 'walk'];

