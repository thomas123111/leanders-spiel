// ── Welt 67 (Advent): Glitzerwald ──
// Echte Figuren fuer die Advents-Welt 67 (Auftrag 1128, Qwen, 28.11.2026) statt des Geruests.
//
// TANNENBAUM MIT ARMEN (GlitterTree) - traegt Weihnachtskugeln als Schmuck und schiesst genau diese
//   Kugeln auf Mark und seine Freunde. Haelt 96-196 Abstand, holt mit einem Astarm sichtbar aus und
//   laesst eine Kugel genau entlang der vorher angesagten Wurfbahn fliegen.
// SCHLUESSELTRAEGERTANNENBAUM - derselbe Baum, behaengt mit ganz vielen Lichterketten: wirft drei
//   Kugeln auf drei angesagten Bahnen nebeneinander und ist etwas fliker und zaeher.
//
// BOSS „Oberstern-Tanne“ (BossTopStarTree) - Riesen-Tannenbaum mit leuchtendem Stern an der Spitze.
//   Kugel-Salve  - fuenf (Phase 2 sieben) Weihnachtskugeln, jede auf einer vorher angesagten und
//                  durchnummerierten Wurfbahn; die Kugeln fliegen genau diese Bahnen und enden mit ihnen.
//   Kugeltornado  - Weihnachtskugeln kreisen um ihn und fliegen nach aussen: die kreisende Welle
//                   wandert vom Stamm bis an den angesagten Kreis und trifft alles darin - ausserhalb
//                   des angesagten Kreises trifft der Tornado nichts (die Kugeln platzen an seinem Rand).
//   Kugelhagel    - Kugeln stuerzen auf angesagte Kreise herab und platschen genau darin auf.
//   Bei wenig Leben wird er nach seinen grossen Angriffen schwindelig (Sternchen, kurz wehrlos).
//
// Nur die Wirkungen, die Leander genannt hat: Weihnachtskugeln ziehen Leben ab, mehr nicht. Kein
// Gift, kein Schlaf, kein Schleim, keine neuen Zustaende. Die zentrale Mindestdauer fuer Ansagen
// (BOSS_TELL_MIN in js/main.js) gilt: jede Vorwarnung traegt einen Ansagenamen aus BOSS_TELL_STATE
// (`...Wind`) und wird von main.js notfalls angehalten. Ansage = Treffer:
//   - Wurfbahn: LateWorldArt.lane ist 2 * (BAUBLE_R + 14) breit, die Engine trifft Mark mit
//     radius + player.w / 2 (js/main.js:2083) - dieselbe Zahl.
//   - Kugelhagel: der angesagte Kreis ist der Radius, in dem die Kugel aufschlaegt.
//   - Kugeltornado: der angesagte Kreis ist die weiteste Radius, den die kreisende Welle erreicht;
//     ausserhalb dieses Kreises trifft der Tornado nichts.
// Freunde verschwinden nie: ein toedlicher Kugeltreffer haut Juri und das Krokodil nur um (knockOut).

const GlitterCfg = {
    pine: '#2f8a58', pineMid: '#23724a', pineDeep: '#17533a', pineShade: '#0e3a28',
    snow: '#eef9ff', snowMid: '#cfe6f2',
    bark: '#7a4a26', barkDeep: '#54301a',
    eye: '#f2fff6', iris: '#173f2a',
    gold: '#ffd23f', goldDeep: '#b5820f',
    star: '#ffe35a',
    chains: ['#ff5a6e', '#ffd23f', '#7fe0ff', '#7fdc6a', '#ffffff'],
    baubles: ['#ff4a5e', '#ffd23f', '#7fe0ff', '#b980ff', '#7fdc6a'],
    warn: '#ff5a3d', warnHail: '#ff8c1e', warnTornado: '#7fe0c8',
};

// Ein Tannenbaum traegt dieselben Farben; der Boss zeichnet dieselbe Figur groesser.
const C_GLITZ = { pine: GlitterCfg.pine, mid: GlitterCfg.pineMid, deep: GlitterCfg.pineDeep };
const C_GLAENZ = { pine: '#3f9a6a', mid: '#2b7c53', deep: '#1a5c3e' };
const C_GLITZ_ZWO = { pine: '#2a7a4c', mid: '#1d6740', deep: '#113f2c' };   // Boss Phase 2

// Hoechstens so viele eigene Geschosse gleichzeitig unterwegs (Wie die Schneebaelle in Welt 50)
const BAUBLE_CAP = 80;

// Eine Zahl pro Wirkung: Zeichnen und Trefferrechnung lesen dieselbe Konstante.
const BAUBLE_R = 7;                            // Radius einer fliegenden Weihnachtskugel
const BAUBLE_LANE_W = 2 * (BAUBLE_R + 14);     // angesagte Wurfbahn = Kugel + Marks halbe Breite (28/2)
const TORNADO_R = 104;                         // Boss: weiteste Radius der kreisenden Welle = Ansagekreis
const TORNADO_BAND = 19;                       // Breite der kreisenden Welle (Halbbreite eines Kugelleibs)
const TORNADO_N = 14;                          // Boss: Kugeln, die den Tornado bilden
const TORNADO_R0 = 22;                         // Radius, an dem die Kugeln am Stamm starten
const TORNADO_SPEED = 86;                      // px/s echte Zeit, mit der die Welle nach aussen wandert
const TORNADO_SPIN = 3.2;                      // rad/s, mit der die Kugeln um den Stamm kreisen
const HAIL_R = 32;                             // Boss: Ansagekreis eines herabstuerzenden Kugelhagels
const HAIL_DROP = 150;                         // Boss: Höhe, aus der der Kugelhagel faellt

const GlitterArt = {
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
        this.burst(c.x + (c.w || 20) / 2, c.y + (c.h || 20) / 2, [GlitterCfg.baubles[0], '#ffffff'], 8, 125, 0.4, { kind: 'star' });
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

    // Naechstes Ziel (Mark oder ein Freund)
    nearTarget(player, x, y, maxD) {
        let best = null;
        for (const t of this.targets(player)) {
            const d = Math.hypot(t.x - x, t.y - y);
            if (d > maxD) continue;
            if (!best || d < best.d) best = { t, d };
        }
        return best;
    },

    // Flaeche: trifft jede Figur, deren MITTE innerhalb des angesagten Kreises steht. Jeder hoechstens
    // einmal (hit-Liste). Bewusst enger als die Engine (die addiert die halbe Breite der Figur): so ist
    // der angesagte Kreis die hoechste gefaehrliche Radius, wer ausserhalb steht, kann nicht getroffen
    // werden.
    areaHit(x, y, R, amount, hit) {
        const player = typeof Game !== 'undefined' ? Game.player : null;
        let getroffen = 0;
        for (const t of this.targets(player)) {
            if (hit && hit.indexOf(t.ref) >= 0) continue;
            if (t.ref.dead || t.ref.koTimer > 0) continue;
            if (Math.hypot(t.x - x, t.y - y) > R) continue;
            if (hit) hit.push(t.ref);
            getroffen++;
            if (t.isPlayer) this.hurt(t.ref, amount, Math.atan2(t.y - y, t.x - x), 120);
            else this.hitCompanion(t.ref, amount);
        }
        return getroffen;
    },

    // Ring (Kugeltornado): trifft jede Figur, deren MITTE im Ring zwischen rIn und rOut steht.
    // rOut liegt nie ueber dem angesagten Kreis, die Welle verlaesst ihn also nicht.
    bandHit(x, y, rIn, rOut, amount, hit) {
        const player = typeof Game !== 'undefined' ? Game.player : null;
        let getroffen = 0;
        for (const t of this.targets(player)) {
            if (hit && hit.indexOf(t.ref) >= 0) continue;
            if (t.ref.dead || t.ref.koTimer > 0) continue;
            const d = Math.hypot(t.x - x, t.y - y);
            if (d < rIn || d > rOut) continue;
            if (hit) hit.push(t.ref);
            getroffen++;
            if (t.isPlayer) this.hurt(t.ref, amount, Math.atan2(t.y - y, t.x - x), 130);
            else this.hitCompanion(t.ref, amount);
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

    // Freier Punkt in der Welt?
    free(world, x, y, r) {
        if (!world || !world.collideRect) return true;
        return world.collideRect({ x: x - r, y: y - r, w: r * 2, h: r * 2 }).length === 0;
    },

    // Berstende Weihnachtskugel: Glas-Scherben und Funkeln
    glassFx(x, y, col, n) {
        this.burst(x, y, [col, '#ffffff', GlitterCfg.snow], n || 10, 135, 0.42, { kind: 'spark' });
        if (typeof FX !== 'undefined') {
            for (let i = 0; i < 3; i++) {
                FX.burst(x, y, [GlitterCfg.gold], 1, 55, 0.5, { kind: 'star' });
            }
        }
    },

    // Glitzer-Wolke (fuer Phasenwechsel und Stern)
    sparkleFx(x, y, n) {
        this.burst(x, y, [GlitterCfg.star, GlitterCfg.snow, GlitterCfg.warnTornado], n || 14, 150, 0.6, { kind: 'star' });
    },

    // ── Weihnachtskugel: Glas-Kugel mit Metallkappe, Oehre, Zierstreifen und Glanz ──
    bauble(ctx, x, y, r, col, rot, o) {
        const lw = (o && o.lw) || 1.2;
        ctx.save();
        ctx.translate(x, y);
        if (rot) ctx.rotate(rot);
        Art.body(ctx, 0, 0, r, r * 1.02, col, { glossy: true, lineWidth: lw });
        Art.box(ctx, -r * 0.32, -r * 1.34, r * 0.64, r * 0.46, r * 0.16, GlitterCfg.goldDeep, { lineWidth: lw * 0.65, highlight: false });
        ctx.strokeStyle = Art.alpha(GlitterCfg.gold, 0.95);
        ctx.lineWidth = Math.max(0.55, r * 0.15);
        ctx.beginPath();
        ctx.arc(0, -r * 1.5, r * 0.22, Math.PI * 0.12, Math.PI * 0.88, true);
        ctx.stroke();
        ctx.strokeStyle = Art.alpha('#ffffff', 0.55);
        ctx.lineWidth = Math.max(0.55, r * 0.17);
        ctx.beginPath();
        ctx.ellipse(0, r * 0.12, r * 0.74, r * 0.3, 0.28, 0, TAU);
        ctx.stroke();
        Art.shine(ctx, -r * 0.34, -r * 0.4, r * 0.24, r * 0.16, -0.5, 0.7);
        ctx.restore();
    },

    // ── Lichterkette: durchhaengender Zweig mit Leuchtkuerzen (Schluesseltraeger-Schmuck) ──
    chainArc(ctx, x0, y0, x1, y1, sag, seed, bright) {
        const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + sag;
        ctx.strokeStyle = Art.alpha(GlitterCfg.pineDeep, 0.9);
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(mx, my, x1, y1);
        ctx.stroke();
        for (let i = 0; i <= 4; i++) {
            const u = i / 4, v = 1 - u;
            const bx = v * v * x0 + 2 * v * u * mx + u * u * x1;
            const by = v * v * y0 + 2 * v * u * my + u * u * y1;
            const col = GlitterCfg.chains[(i + seed) % GlitterCfg.chains.length];
            const pulse = 0.55 + 0.45 * Math.sin(Art.time * 4.2 + i * 1.7 + seed);
            Art.glow(ctx, bx, by, 3.6, col, bright * pulse * 0.45);
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.arc(bx, by, 1.2, 0, TAU);
            ctx.fill();
        }
    },

    // ── Eine Tannenetage von vorn: Dreieck mit gezackter Unterkante, Schnee obendrauf ──
    firTier(ctx, hw, bot, top, col, lw, snow) {
        Art.shape(ctx, g => {
            g.moveTo(0, top);
            g.lineTo(hw, bot - 1.2);
            const n = 3;
            for (let i = 0; i < n; i++) {
                g.lineTo(hw * (1 - (i + 0.5) / n), bot - 4.6);
                g.lineTo(hw * (1 - (i + 1) / n), bot - 1.2);
            }
            for (let i = 0; i < n; i++) {
                g.lineTo(-hw * (1 - (i + 0.5) / n), bot - 4.6);
                g.lineTo(-hw * (1 - (i + 1) / n), bot - 1.2);
            }
            g.closePath();
        }, { x: -hw, y: top, w: hw * 2, h: bot - top }, col, { lineWidth: lw, glossy: false });
        if (!snow) return;
        for (let i = 0; i < 3; i++) {
            const sx = -hw * 0.62 + (hw * 1.24 * i) / 2;
            Art.body(ctx, sx, bot - 4.4, hw * 0.3, 1.9, GlitterCfg.snow, {
                highlight: false, lineWidth: lw * 0.55, rot: (i - 1) * 0.12,
            });
        }
    },

    // ── Ganze Figur: Tannenbaum mit Armen von vorn, Fusspunkt (0, 0) ──
    // Ein Satz Einheiten = kleiner Baum; der Boss zeichnet dieselbe Figur groesser.
    // p = { c, lw, t, bob, walk, sway, mood, look, tiers (3|4), star (0..1), chains (Anzahl),
    //       seed, hold (Kugel in der Wurfhand 0..1), big, red }
    figure(ctx, p) {
        const c = p.c, lw = p.lw, t = p.t;
        const mood = p.mood || 'calm';
        const tiers = p.tiers || 3;
        const bob = p.bob || 0;
        const sway = p.sway || 0;                     // -1..1: zur Seite gebeugt (Ausholen)
        const lean = sway * 0.07;
        const step = p.walk || 0;
        const seed = p.seed || 0;
        const S = sway;

        ctx.save();
        ctx.rotate(lean);

        // ── Wurzel-Fuesse ──
        for (const s of [-1, 1]) {
            const lift = Math.max(0, s * step) * 2.2;
            const fx = s * 6.2;
            Art.limb(ctx, s * 1.8, -3.4, fx, -1.1 - lift, 3.1, GlitterCfg.bark, { lineWidth: lw * 0.8 });
            Art.limb(ctx, fx, -1.1 - lift, fx + s * 4.2, -0.5 - lift * 0.4, 2.1, GlitterCfg.barkDeep, { lineWidth: lw * 0.6 });
            Art.limb(ctx, fx, -1.4 - lift, fx + s * 1.4, -3.6 - lift, 1.5, GlitterCfg.barkDeep, { lineWidth: lw * 0.5 });
        }

        // ── Stamm mit Gesicht ──
        Art.shape(ctx, g => {
            g.moveTo(-6.6, 0);
            g.quadraticCurveTo(-5.2, -8, -5, -16.4);
            g.lineTo(5, -16.4);
            g.quadraticCurveTo(5.2, -8, 6.6, 0);
            g.closePath();
        }, { x: -6.6, y: -16.4, w: 13.2, h: 16.4 }, GlitterCfg.bark, { lineWidth: lw, glossy: true });
        ctx.strokeStyle = Art.alpha(GlitterCfg.barkDeep, 0.75);
        ctx.lineWidth = Math.max(0.7, lw * 0.75);
        ctx.beginPath();
        ctx.moveTo(-2.8, -15);
        ctx.lineTo(-2.2, -2);
        ctx.moveTo(3.1, -15.4);
        ctx.lineTo(2.6, -2.4);
        ctx.stroke();

        // ── Astarme: einer holt aus, einer haelt dagegen ──
        const shoulder = -19.4;
        const throwSide = S >= 0 ? 1 : -1;
        for (const s of [-1, 1]) {
            const thrown = s === throwSide;
            const raise = thrown ? clamp(S, 0, 1) : clamp(-S, 0, 1);
            const hx = s * (12.5 + raise * 4.4) + step * s * 1.1;
            const hy = shoulder + 1.6 - raise * (thrown ? 12.5 : 4.2);
            Art.limb(ctx, s * 5.4, shoulder - 0.6, hx, hy, 3.1, GlitterCfg.bark, { lineWidth: lw * 0.85 });
            // Hand: drei Zweige
            for (let i = -1; i <= 1; i++) {
                Art.limb(ctx, hx, hy, hx + s * 3.4 + i * 0.8, hy - 2.4 + i * 2.6, 1.5, c.mid, { lineWidth: lw * 0.45 });
            }
            if (thrown && p.hold > 0) {
                const col = GlitterCfg.baubles[Math.floor(seed) % GlitterCfg.baubles.length];
                Art.glow(ctx, hx + s * 2.4, hy - 2.4, 6 + p.hold * 10, col, 0.3 + p.hold * 0.45);
                this.bauble(ctx, hx + s * 2.4, hy - 3.4, 3.4 + p.hold * 1.1, col, S * 0.4, { lw: lw * 0.6 });
            }
        }

        // ── Tannenetagen (unten breit, oben spitz) ──
        const lay = [
            { hw: 15.2, bot: -14.6, top: -27.4 },
            { hw: 12.1, bot: -23.4, top: -34.6 },
            { hw: 8.6, bot: -31.4, top: -41.4 },
            { hw: 5.4, bot: -38.6, top: -47.6 },
        ];
        const n = Math.min(lay.length, tiers);
        for (let i = 0; i < n; i++) {
            const L = lay[i];
            const wob = Math.sin(t * 1.9 + i * 1.3) * 0.5 + S * (1.4 + i * 0.9);
            this.firTier(ctx, L.hw, L.bot, L.top, i % 2 ? c.mid : c.pine, lw, mood !== 'dead');
            // Weihnachtskugeln als Schmuck (feste Plaetze, damit der Baum nicht flackert)
            for (let b = 0; b < 3; b++) {
                const side = (b % 2 ? 1 : -1) * (0.34 + 0.3 * ((b + i) % 3));
                const bx = L.hw * side + wob * 0.6;
                const by = L.bot - 5.4 - (b * 2.7) - i * 0.2;
                const col = GlitterCfg.baubles[(Math.floor(seed) + i + b) % GlitterCfg.baubles.length];
                this.bauble(ctx, bx, by, 2.5 - b * 0.2, col, 0.2 + b * 0.4, { lw: lw * 0.5 });
            }
            // Lichterketten (Schluesseltraeger): ganz viele ueber den Etagen
            for (let ch = 0; ch < (p.chains || 0); ch++) {
                if (ch !== i % Math.max(1, p.chains)) continue;
                this.chainArc(ctx, -L.hw * 0.86, L.bot - 6.4, L.hw * 0.86, L.bot - 5.2, 4.6 + ch, Math.floor(seed) + ch, 1);
            }
        }
        const crownTop = lay[n - 1].top;

        // ── Gesicht im Stamm ──
        const fx = 0, fy = -11.2;
        if (mood === 'dead') {
            LateWorldArt.xEyes(ctx, fx, fy, 1.8, 2.9);
        } else if (mood === 'dizzy') {
            LateWorldArt.dizzy(ctx, fx, fy - 5.4, 5.6, 2.2);
            for (const s of [-1, 1]) {
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = lw * 0.7;
                ctx.beginPath();
                for (let i = 0; i <= 12; i++) {
                    const a = i * 0.72 + t * 6 * s, r = 0.2 + i * 0.09;
                    const xx = fx + s * 2.9 + Math.cos(a) * r, yy = fy + Math.sin(a) * r;
                    if (i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy);
                }
                ctx.stroke();
            }
        } else {
            for (const s of [-1, 1]) {
                Art.eye(ctx, fx + s * 2.9, fy, 2.2, { x: p.look ? p.look.x : 0, y: p.look ? p.look.y : 0.2 }, {
                    angry: mood === 'attack', side: s < 0 ? 'left' : 'right',
                    iris: p.red ? '#ff3b3b' : GlitterCfg.iris, sclera: GlitterCfg.eye,
                    open: mood === 'tired' ? 0.5 : 1,
                });
            }
        }
        if (p.red && mood !== 'dead' && mood !== 'dizzy') Art.glow(ctx, fx, fy, 11, '#ff3b3b', 0.22);
        Art.mouth(ctx, fx, fy + 5.6, 5, mood === 'attack' ? 'open' : (mood === 'dizzy' || mood === 'tired' || mood === 'dead') ? 'o' : 'smile',
            { color: GlitterCfg.barkDeep });
        Art.blush(ctx, fx, fy + 3.6, 1.6, 5.2, '#ff8a9a');

        // ── Stern an der Spitze (nur beim Boss) ──
        if (p.star > 0) {
            const sy = crownTop - 5.4;
            const pulse = 0.72 + 0.28 * Math.sin(t * 3.4);
            Art.glow(ctx, fx, sy, 12 + 9 * p.star, GlitterCfg.star, 0.4 * p.star * pulse);
            Art.star(ctx, fx, sy, 5.6 * p.star + 1.6, GlitterCfg.star, { lineWidth: lw * 0.8, rot: -Math.PI / 2 + Math.sin(t * 0.7) * 0.08 });
            for (let i = 0; i < 2; i++) {
                const a = t * 1.6 + i * 2.4;
                Art.sparkle(ctx, fx + Math.cos(a) * 7.4, sy + Math.sin(a) * 5.2, 1.9, '#ffffff', 0.5 + 0.4 * Math.sin(t * 5 + i));
            }
        }
        ctx.restore();
        return { crownTop, fy };
    },
};

// ══════════════════════════════════════════
// ── fliegende Weihnachtskugel (kleiner Baum und Kugel-Salve des Bosses) ──
// ══════════════════════════════════════════

// Fliegt geradeaus genau die angesagte Wurfbahn entlang und endet mit ihr: die Kugel zerplatzt
// spaetestens am Ende der angesagten Bahn, die Gefahr hoert also genau da auf, wo die Ansage aufhoert.
// Mark trifft die Engine selbst (owner 'enemy', js/main.js:2082) und loescht die Kugel beim ersten
// Treffer; die Freunde rechnet die Kugel selbst ab (sie stehen zusaetzlich in der Bahn), denn die
// Engine kennt fuer 'enemy' nur Marks Treffer.
class BaubleShot extends Projectile {
    constructor(x, y, angle, speed, damage, col, reach) {
        const sp = speed || 192;
        super(x, y, Math.cos(angle) * sp, Math.sin(angle) * sp, damage || 1, 'enemy', 110);
        this.radius = BAUBLE_R;
        this.lifetime = 2.4;
        this.ox = x;
        this.oy = y;
        this.reach = reach || 320;
        this.spin = randRange(-7, 7);
        this.wob = Math.random() * 10;
        this.col = col || GlitterCfg.baubles[randInt(0, GlitterCfg.baubles.length - 1)];
        this.grace = 0.1;                 // direkt am Zweig darf kein Freund getroffen werden
    }

    update(dt, world) {
        super.update(dt, world);
        if (this.dead) {
            GlitterArt.glassFx(this.x, this.y, this.col, 5);
            return;
        }
        if (Math.hypot(this.x - this.ox, this.y - this.oy) >= this.reach) {
            GlitterArt.glassFx(this.x, this.y, this.col, 6);     // am Ende der angesagten Bahn
            this.dead = true;
            return;
        }
        if (this.age < this.grace) return;
        for (const c of GlitterArt.companions()) {
            const w = c.w || 20, h = c.h || 20;
            if (Math.hypot(this.x - (c.x + w / 2), this.y - (c.y + h / 2)) >= this.radius + Math.max(w, h) / 2) continue;
            GlitterArt.hitCompanion(c, this.damage);
            GlitterArt.glassFx(this.x, this.y, this.col, 8);
            this.dead = true;
            return;
        }
    }

    draw(ctx, camera) {
        const p = camera.worldToScreen(this.x, this.y);
        const r = this.radius;
        const sp = Math.hypot(this.vx, this.vy) || 1;
        const dx = this.vx / sp, dy = this.vy / sp;
        const prev = ctx.globalAlpha;
        for (let i = 3; i >= 1; i--) {           // Glitzer-Spur hinterher
            ctx.globalAlpha = prev * (0.24 - i * 0.055);
            ctx.fillStyle = GlitterCfg.snow;
            ctx.beginPath();
            ctx.arc(p.x - dx * i * r * 0.85, p.y - dy * i * r * 0.85, r * (1 - i * 0.24), 0, TAU);
            ctx.fill();
        }
        ctx.globalAlpha = prev;
        Art.glow(ctx, p.x, p.y, r * 2.3, this.col, 0.3);
        GlitterArt.bauble(ctx, p.x, p.y, r, this.col, this.spin * this.age, { lw: 1.3 });
        Art.sparkle(ctx, p.x + r * 0.9, p.y - r * 0.9, 2.1, '#ffffff', 0.45 + 0.45 * Math.sin(Art.time * 9 + this.wob));
    }
}

// ══════════════════════════════════════════
// ── der Tannenbaum (Gegner und Schluesseltraeger, eine Klasse) ──
// ══════════════════════════════════════════

// main.js setzt pro Welt eine Gegnerklasse ein (js/main.js:1353 `add(GlitterTree, 22)`) und macht
// einen davon zum Schluesseltraeger (`isKeyGhost`). Der Schluesseltraeger traegt ganz viele
// Lichterketten und wirft drei Kugeln auf drei angesagten Bahnen.
class GlitterTree extends Enemy {
    constructor(x, y) {
        super(x, y, 26, 38);
        this.hp = this.maxHp = 8;
        this.speed = randRange(42, 52);
        this.damage = 1;
        this.contactDamage = true;
        this.phasesThroughWalls = false;
        this.flying = false;
        this.fxColor = GlitterCfg.pine;
        this.seed = Math.random() * 10;
        this.detectionRange = 300;
        this.face = Math.random() < 0.5 ? 1 : -1;
        this.aimFace = this.face;
        this.look = { x: 0, y: 0.2 };
        this.state = 'idle';
        this.stateT = 0;
        this.stateDur = 0;
        this.cool = randRange(1.0, 2.2);
        this.step = 0;
        this.moving = false;
        this.hold = 0;
        this.lanes = [];              // fest angesagte Wurfbahnen {x, y, a, len}
        this.glitter = false;         // Schluesseltraeger: Lichterketten an
        this._keyInit = false;
    }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    _colors() { return this.glitter ? C_GLAENZ : C_GLITZ; }

    _muzzle() { return { x: this.centerX() + this.face * 13, y: this.centerY() - 6 }; }

    // nicht mehr als `cap` eigene Kugeln gleichzeitig unterwegs
    _unterCap(list) {
        let n = 0;
        for (const p of list) if (!p.dead && p instanceof BaubleShot) n++;
        return n < BAUBLE_CAP;
    }

    update(dt, world, player, enemies, projectiles) {
        this.baseUpdate(dt, world);
        if (this.dead) return;
        if (this.isKeyGhost && !this._keyInit) {
            // Schluesseltraeger (Flag setzt main.js): Lichterketten, drei Bahnen, fliker und zaeh
            this._keyInit = true;
            this.glitter = true;
            this.hp = this.maxHp = 11;
            this.speed = randRange(52, 60);
        }
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        this.moving = false;
        const still = this.state === 'aimWind';
        if (!still) {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 7);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 7);
            if (Math.abs(dx) > 6) this.face = dx > 0 ? 1 : -1;
        }
        this.stateT -= dt;
        switch (this.state) {
            case 'aimWind': {
                const k = this._k();
                this.hold = k;
                if (this.face !== this.aimFace && this.lanes.length) this.face = this.aimFace;
                if (this.stateT <= 0) this._shoot(projectiles);
                break;
            }
            case 'shoot':
                this.hold = 1 - this._k();
                if (this.stateT <= 0) {
                    this.hold = 0;
                    this.lanes = [];
                    this.cool = this.glitter ? randRange(1.4, 1.9) : randRange(1.9, 2.6);
                    this._set('walk', 0);
                }
                break;
            default: this._walk(dt, world, player, dist, dx, dy);
        }
    }

    // ── Abstand halten, dann die eigene Wurfbahn ansagen ──
    _walk(dt, world, player, dist, dx, dy) {
        if (player.dead) {
            this.step += dt * 2.1;
            Kit915.rush(this, Math.sin(this.step) * this.speed * 0.22 * dt, Math.cos(this.step * 0.7) * this.speed * 0.22 * dt, world);
            return;
        }
        this.cool -= dt;
        let vx = 0, vy = 0;
        if (dist > 196) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 96) { vx = -dx / dist; vy = -dy / dist; }
        if (vx || vy) {
            Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
            this.moving = true;
            this.step += dt * 8.2;
        } else this.step += dt * 1.8;
        const near = GlitterArt.nearTarget(player, this.centerX(), this.centerY(), this.detectionRange);
        if (this.cool > 0 || !near) return;
        const ziel = { x: near.t.x, y: near.t.y };
        const m = this._muzzle();
        const basis = Math.atan2(ziel.y - m.y, ziel.x - m.x);
        const n = this.glitter ? 3 : 1;
        const step = 0.23;
        this.lanes = [];
        for (let i = 0; i < n; i++) {
            const a = basis + (i - (n - 1) / 2) * step;
            this.lanes.push({
                x: m.x, y: m.y, a,
                len: Math.max(52, Kit915.laneLength(this, Math.cos(a), Math.sin(a), world, 320)),
            });
        }
        this.aimFace = Math.cos(basis) >= 0 ? 1 : -1;
        this.face = this.aimFace;
        this._set('aimWind', this.glitter ? 0.68 : 0.6);
    }

    // Die Kugeln fliegen genau die Bahnen entlang, die die ganze Zeit angesagt waren.
    _shoot(projectiles) {
        const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
        if (list && this._unterCap(list)) {
            for (const lane of this.lanes) {
                list.push(new BaubleShot(lane.x + Math.cos(lane.a) * 6, lane.y + Math.sin(lane.a) * 6,
                    lane.a, this.glitter ? 206 : 192, 1, null, Math.max(24, lane.len - 6)));
            }
            GlitterArt.burst(this._muzzle().x, this._muzzle().y,
                [GlitterCfg.snow, GlitterCfg.warnTornado], 6, 90, 0.36, { kind: 'spark' });
        }
        this._set('shoot', 0.24);
    }

    // Ansage am Boden: die Wurfbahn, genau so breit wie die Kugel trifft (unter allen Figuren)
    drawUnder(ctx, camera) {
        if (this.dead || this.state !== 'aimWind') return;
        const k = this._k();
        for (const lane of this.lanes) {
            const p = camera.worldToScreen(lane.x, lane.y);
            LateWorldArt.lane(ctx, p.x, p.y, lane.a, lane.len, BAUBLE_LANE_W, k, GlitterCfg.warn);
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
        if (this.isKeyGhost) LateWorldArt.keyBadge(ctx, cx, pos.y - 18 + Math.sin(Art.time * 3 + this.seed) * 2);
    }

    _body(ctx, dead) {
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const k = this._k();
        const wind = st === 'aimWind' ? k : 0;
        const shooting = st === 'shoot';
        const tired = !dead && this.hp <= this.maxHp / 3;
        const walk = this.moving && !dead ? Math.sin(this.step * 2) : 0;
        const bob = dead ? -1 : (this.moving ? Math.abs(walk) * 1.1 : Math.sin(t * 2.0) * 0.8)
            + wind * 2.4 - (shooting ? 1.4 : 0);
        const squ = dead ? 0 : (this.moving ? Math.abs(walk) * 0.026 : Math.sin(t * 2.0) * 0.013) + wind * 0.022;
        ctx.save();
        Kit915.scaleAt(ctx, 0, 0, 1 + squ, 1 - squ);
        ctx.scale(this.face, 1);
        if (this.glitter && !dead) Art.glow(ctx, 0, -24, 30, GlitterCfg.gold, 0.24 + 0.09 * Math.sin(t * 3));
        const mood = dead ? 'dead' : (wind > 0 || shooting) ? 'attack' : tired ? 'tired' : 'calm';
        GlitterArt.figure(ctx, {
            c: this._colors(), lw: 1.25, t, bob, walk, mood, seed: Math.floor(this.seed),
            tiers: 3, star: 0, chains: this.glitter ? 3 : 0,
            sway: wind * (shooting ? 0.3 : 1) + (shooting ? -0.6 : 0),
            hold: dead ? 0 : this.hold,
            look: { x: this.look.x * this.face, y: this.look.y },
        });
        ctx.restore();
    }
}

// ══════════════════════════════════════════
// ── Boss: OBERSTERN-TANNE (Endgegner Welt 67) ──
// ══════════════════════════════════════════

class BossTopStarTree extends Enemy {
    constructor(x, y) {
        super(x, y, 70, 84);
        this.hp = this.maxHp = 148;
        this.speed = 30;
        this.damage = 2;
        this.isBoss = true;
        this.contactDamage = false;
        this.phasesThroughWalls = false;
        this.shadow = { rx: 34, ry: 12, dy: 41, alpha: 0.3 };
        this.fxColor = GlitterCfg.pine;
        this.seed = Math.random() * 10;
        this.face = 1;
        this.look = { x: 0, y: 0.2 };
        this.phase = 1;
        this.state = 'intro';
        this.stateT = 1.7;
        this.stateDur = 1.7;
        this.seq = 0;
        this.cool = 0.7;
        this.step = 0;
        this.moving = false;
        this.angry = 0;
        this.bigHits = 0;
        this.hitOnce = [];
        // Kugel-Salve
        this.lanes = [];
        this.salvoLeft = 0;
        this.salvoT = 0;
        // Kugeltornado
        this.torC = null;
        this.torDir = 1;
        this.orbit = [];
        this.torBand = null;
        // Kugelhagel
        this.hailSpots = [];
        this.drops = [];
    }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    // Innenraum des Kampfs: im echten Bosskampf der Boss-Raum, sonst eine Flaeche um den Startpunkt
    _arena(world) {
        const r = GlitterArt.room(world);
        if (r) return r;
        const hx = this.centerX(), hy = this.centerY();
        return { x: hx - 176, y: hy - 140, w: 352, h: 280 };
    }

    _muzzle() { return { x: this.centerX() + this.face * 22, y: this.centerY() - 26 }; }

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
            this.speed = 42;
            this.bigHits = 0;
            GlitterArt.sparkleFx(mx, my - 30, 26);
            GlitterArt.ring(mx, my - 10, GlitterCfg.star, 112, 0.6, 6);
            GlitterArt.shake(8, 0.45);
        }
        const still = this.state === 'intro' || this.state === 'dizzy' || /Wind$/.test(this.state);
        if (!still) {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 6);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 6);
            if (Math.abs(dx) > 14) this.face = dx > 0 ? 1 : -1;
        }
        this.stateT -= dt;
        switch (this.state) {
            case 'intro':
                if (this.stateT <= 0) this._set('walk', 0);
                break;
            case 'walk': this._walk(dt, world, player, dist, dx, dy); break;
            case 'salvoWind':
                if (this.stateT <= 0) {
                    this.salvoLeft = this.lanes.length;
                    this.salvoT = 0;
                    this._set('salvoRun', 0.3 + this.lanes.length * 0.26);
                }
                break;
            case 'salvoRun': this._runSalvo(dt, projectiles); break;
            case 'tornadoWind':
                if (this.stateT <= 0) this._startTornado(projectiles);
                break;
            case 'tornadoRun': this._runTornado(dt); break;
            case 'hailWind':
                if (this.stateT <= 0) this._dropHail(projectiles);
                break;
            case 'hailRun': this._runHail(dt); break;
            case 'dizzy':
                if (this.stateT <= 0) {
                    this.cool = this.phase === 2 ? 0.4 : 0.75;
                    this._set('walk', 0);
                }
                break;
            default:                // pant
                if (this.stateT <= 0) this._set('walk', 0);
        }
        GlitterArt.clampToRoom(this, world);
    }

    // ── im Raum bleiben, dann der naechste grosse Angriff ──
    _walk(dt, world, player, dist, dx, dy) {
        this.moving = !player.dead;
        if (player.dead) { this.step += dt * 1.8; return; }
        this.step += dt * 4.6;
        let vx = 0, vy = 0;
        if (dist > 150) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 92) { vx = -dx / dist; vy = -dy / dist; }
        else { vx = (-dy / dist) * (this.seed > 5 ? 1 : -1); vy = (dx / dist) * (this.seed > 5 ? 1 : -1); }
        Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
        if (this.moving && Math.random() < dt * 5) {
            GlitterArt.burst(this.centerX() - vx * 24, this.y + this.h - 4, [GlitterCfg.snow, GlitterCfg.pineMid], 3, 60, 0.5, { gravity: 90 });
        }
        this.cool -= dt;
        if (this.cool > 0) return;
        const cyc = this.phase === 2 ? BossTopStarTree.CYCLE2 : BossTopStarTree.CYCLE1;
        const what = cyc[this.seq % cyc.length];
        this.seq++;
        if (what === 'salvo') this._startSalvo(world, player);
        else if (what === 'tornado') this._startTornadoWind();
        else if (what === 'hail') this._startHail(world, player);
        else this.cool = this.phase === 2 ? 0.4 : 0.8;        // bewusste Verschnaufpause
    }

    // ── a) Kugel-Salve: fuenf (Phase 2 sieben) Kugeln auf angesagten Wurfbahnen ──
    _startSalvo(world, player) {
        const m = this._muzzle();
        const n = this.phase === 2 ? 7 : 5;
        const pts = GlitterArt.targets(player)
            .map(t => ({ t, d: Math.hypot(t.x - m.x, t.y - m.y) }))
            .sort((a, b) => a.d - b.d)
            .slice(0, n)
            .map(o => ({ x: o.t.x, y: o.t.y }));
        // Fehlende Ziele: die uebrigen Bahnen faechern um das erste Ziel herum
        const basis = pts.length ? Math.atan2(pts[0].y - m.y, pts[0].x - m.x) : Math.atan2(this.look.y, this.look.x);
        let i = 0;
        while (pts.length < n) {
            const a = basis + (i + 1) * (i % 2 ? -0.34 : 0.34);
            pts.push({ x: m.x + Math.cos(a) * 170, y: m.y + Math.sin(a) * 170 });
            i++;
        }
        this.lanes = pts.map(p => {
            const a = Math.atan2(p.y - m.y, p.x - m.x);
            return { x: m.x, y: m.y, a, len: Math.max(60, Kit915.laneLength(this, Math.cos(a), Math.sin(a), world, 340)) };
        });
        if (Math.abs(Math.cos(this.lanes[0].a)) > 0.2) this.face = Math.cos(this.lanes[0].a) > 0 ? 1 : -1;
        this._set('salvoWind', this.phase === 2 ? 1.25 : 1.5);
    }

    // Die Kugeln fliegen genau die Bahnen, die die ganze Zeit angesagt waren - eine nach der anderen.
    _runSalvo(dt, projectiles) {
        this.salvoT -= dt;
        const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
        while (this.salvoLeft > 0 && this.salvoT <= 0) {
            const lane = this.lanes[this.lanes.length - this.salvoLeft];
            this.salvoLeft--;
            this.salvoT = 0.26;
            if (!list || !this._unterCap(list)) continue;
            const ox = lane.x + Math.cos(lane.a) * 14, oy = lane.y + Math.sin(lane.a) * 14;
            list.push(new BaubleShot(ox, oy, lane.a, this.phase === 2 ? 228 : 206, 1, null, lane.len - 14));
            GlitterArt.burst(ox, oy, [GlitterCfg.snow, GlitterCfg.gold], 5, 80, 0.32, { kind: 'spark' });
            GlitterArt.shake(2.2, 0.09);
        }
        if (this.stateT <= 0 || (this.salvoLeft <= 0 && this.salvoT <= 0)) this._afterBig();
    }

    // ── b) Kugeltornado: Kugeln kreisen um ihn und fliegen nach aussen ──
    _startTornadoWind() {
        this.torC = { x: this.centerX(), y: this.centerY() + 6 };    // der angesagte Kreis bleibt stehen
        this.torDir = this.seed > 5 ? 1 : -1;
        this.orbit = [];
        this.torBand = null;
        this.hitOnce = [];
        this._set('tornadoWind', this.phase === 2 ? 2.1 : 2.6);
    }

    _startTornado(projectiles) {
        const c = this.torC;
        const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
        this.orbit = [];
        this.torBand = null;
        if (list && c) {
            for (let i = 0; i < TORNADO_N; i++) {
                const b = new TornadoBauble(c.x, c.y, (TAU * i) / TORNADO_N + Math.random() * 0.2,
                    TORNADO_R0 + (i % 3) * 4, this.torDir);
                list.push(b);
                this.orbit.push(b);
            }
            GlitterArt.ring(c.x, c.y, GlitterCfg.warnTornado, TORNADO_R, 0.5, 5);
            GlitterArt.sparkleFx(c.x, c.y, 16);
            GlitterArt.shake(5.5, 0.3);
        }
        // Die Wellen laufen in echter Zeit nach aussen (gut 0,9 s); der Zustand laeuft in Boss-Zeit
        // und endet mit der letzten Kugel spaetestens.
        this._set('tornadoRun', 9.5);
    }

    // Die Welle folgt den tatsaechlich fliegenden Kugeln: getroffen wird nur, wer in dem Ring steht,
    // den die Kugeln gerade bilden - und der Ring hoert am angesagten Kreis auf.
    _runTornado(dt) {
        const c = this.torC;
        let lo = Infinity, hi = -Infinity, lebt = false;
        for (const b of this.orbit) {
            if (!b || b.dead) continue;
            lebt = true;
            lo = Math.min(lo, b.r);
            hi = Math.max(hi, b.r);
        }
        const band = lebt ? { lo: Math.max(0, lo - TORNADO_BAND), hi: Math.min(TORNADO_R, hi + TORNADO_BAND) } : null;
        this.torBand = band;
        if (c && band) GlitterArt.bandHit(c.x, c.y, band.lo, band.hi, 1, this.hitOnce);
        if (this.stateT <= 0 || (!lebt && this.stateDur - this.stateT > 0.35)) {
            this.orbit = [];
            this.torC = null;
            this.torBand = null;
            this._afterBig();
        }
    }

    // ── c) Kugelhagel: Kugeln stuerzen auf angesagte Kreise herab ──
    _startHail(world, player) {
        const r = this._arena(world);
        const want = this.phase === 2 ? 6 : 4;
        const targets = GlitterArt.targets(player);
        this.hailSpots = [];
        for (let tries = 0; tries < 80 && this.hailSpots.length < want; tries++) {
            const ziel = targets.length ? targets[tries % targets.length] : { x: this.centerX(), y: this.centerY() };
            const a = Math.random() * TAU, d = randRange(26, 118);
            const x = clamp(ziel.x + Math.cos(a) * d, r.x + HAIL_R + 4, r.x + r.w - HAIL_R - 4);
            const y = clamp(ziel.y + Math.sin(a) * d, r.y + HAIL_R + 4, r.y + r.h - HAIL_R - 4);
            if (!GlitterArt.free(world, x, y, HAIL_R)) continue;
            let nah = false;
            for (const s of this.hailSpots) if (Math.hypot(s.x - x, s.y - y) < HAIL_R * 1.8) nah = true;
            if (nah) continue;
            this.hailSpots.push({ x, y });
        }
        this.hitOnce = [];
        this._set('hailWind', this.phase === 2 ? 1.6 : 1.9);
    }

    _dropHail(projectiles) {
        const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
        this.drops = [];
        if (list) {
            for (let i = 0; i < this.hailSpots.length; i++) {
                const s = this.hailSpots[i];
                const d = new BaubleDrop(s.x, s.y, i * 0.1, 2, this.hitOnce);
                list.push(d);
                this.drops.push(d);
            }
        }
        GlitterArt.shake(4, 0.18);
        this._set('hailRun', 7.5);
    }

    _runHail(dt) {
        let lebt = false;
        for (const d of this.drops) if (d && !d.dead) lebt = true;
        if (this.stateT <= 0 || !lebt) {
            this.drops = [];
            this.hailSpots = [];
            this._afterBig();
        }
    }

    // Nach grossen Angriffen: Verschnaufpause - und bei wenig Leben wird er schwindelig.
    _afterBig() {
        this.bigHits++;
        this.hitOnce = [];
        const low = this.hp <= this.maxHp * 0.35;
        if (low) {
            this._set('dizzy', this.hp <= this.maxHp * 0.2 ? 2.2 : 1.7);
            GlitterArt.burst(this.centerX(), this.y + 6, [GlitterCfg.star, '#ffffff'], 14, 105, 0.55, { kind: 'star' });
            return;
        }
        if (this.phase === 2 && this.bigHits % 2 === 0) {
            this._set('dizzy', 1.3);
            GlitterArt.burst(this.centerX(), this.y + 6, [GlitterCfg.star, '#ffffff'], 10, 95, 0.45, { kind: 'star' });
            return;
        }
        this.cool = this.phase === 2 ? 0.45 : 0.8;
        this._set('pant', this.cool + 0.4);
    }

    _unterCap(list) {
        let n = 0;
        for (const p of list) if (!p.dead && p instanceof BaubleShot) n++;
        return n < BAUBLE_CAP;
    }

    // Ansagen am Boden: Wurfbahnen, Tornado-Kreis, Hagel-Kreise - immer unter allen Figuren
    drawUnder(ctx, camera) {
        if (this.dead) return;
        const st = this.state;
        const k = this._k();
        if (st === 'salvoWind' || st === 'salvoRun') {
            for (let i = 0; i < this.lanes.length; i++) {
                const lane = this.lanes[i];
                const p = camera.worldToScreen(lane.x, lane.y);
                const schon = st === 'salvoRun' && i < this.lanes.length - this.salvoLeft;
                LateWorldArt.lane(ctx, p.x, p.y, lane.a, lane.len, BAUBLE_LANE_W, schon ? 1 : k,
                    schon ? GlitterCfg.baubles[i % GlitterCfg.baubles.length] : GlitterCfg.warn);
                if (!schon) Art.text(ctx, String(i + 1), p.x + Math.cos(lane.a) * 30, p.y + Math.sin(lane.a) * 30,
                    { size: 13, color: '#ffffff', outline: 'rgba(20,50,34,0.85)' });
            }
            return;
        }
        if (st === 'tornadoWind' || st === 'tornadoRun') {
            const c = this.torC;
            if (!c) return;
            const p = camera.worldToScreen(c.x, c.y);
            LateWorldArt.warn(ctx, p.x, p.y, TORNADO_R, st === 'tornadoRun' ? 1 : k, GlitterCfg.warnTornado);
            if (st === 'tornadoRun' && this.torBand) {
                // der Ring, der gerade trifft, wird genau so breit gezeichnet, wie bandHit rechnet
                const b = this.torBand, m = (b.lo + b.hi) / 2;
                Art.ring(ctx, p.x, p.y, m, GlitterCfg.warnTornado, Math.max(3, b.hi - b.lo), 0.3);
            }
            if (st === 'tornadoWind') {
                LateWorldArt.rays(ctx, p.x, p.y, 10, Art.time * 1.4, 16, TORNADO_R * (0.3 + 0.7 * k), k, GlitterCfg.warnTornado);
                Art.ring(ctx, p.x, p.y, TORNADO_R * (0.2 + 0.8 * k), GlitterCfg.snow, 2.4, 0.45);
            }
            return;
        }
        if (st === 'hailWind' || st === 'hailRun') {
            const spots = st === 'hailWind' ? this.hailSpots : [];
            const kreise = spots.length ? spots : this.drops.filter(d => d && !d.dead).map(d => ({ x: d.x, y: d.y }));
            for (let i = 0; i < kreise.length; i++) {
                const s = kreise[i];
                const p = camera.worldToScreen(s.x, s.y);
                LateWorldArt.warn(ctx, p.x, p.y, HAIL_R, st === 'hailWind' ? k : 1, GlitterCfg.warnHail);
                if (st === 'hailWind') Art.ring(ctx, p.x, p.y, HAIL_R * (0.3 + 0.65 * k), GlitterCfg.snow, 2.2, 0.4);
            }
            return;
        }
    }

    draw(ctx, camera) {
        const pos = camera.worldToScreen(this.x, this.y);
        const cx = pos.x + this.w / 2;
        const foot = pos.y + this.h;
        ctx.save();
        if (this.dead) {
            LateWorldArt.bossDeath(ctx, this, cx, foot - 40);
            ctx.translate(cx, foot);
            this._body(ctx, true);
            ctx.restore();
            return;
        }
        ctx.translate(cx, foot);
        this._body(ctx, false);
        ctx.restore();
    }

    // Riesen-Tanne: dieselbe Figur wie die kleinen Baeume, 1,9-mal so gross, vier Etagen,
    // vier Lichterketten und der leuchtende Stern an der Spitze. Phase 2 mit roten Augen.
    _body(ctx, dead) {
        const S = 1.9;
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const p2 = this.phase === 2;
        const k = this._k();
        const dizzy = st === 'dizzy';
        const rest = st === 'pant';
        const intro = st === 'intro';
        const salvoWind = st === 'salvoWind' ? k : 0;
        const tornadoWind = st === 'tornadoWind' ? k : 0;
        const hailWind = st === 'hailWind' ? k : 0;
        const wind = Math.max(salvoWind, tornadoWind, hailWind);
        const spin = st === 'tornadoRun' ? 1 : 0;
        const walk = this.moving && !dizzy && !dead ? Math.sin(this.step * 2) : 0;
        const bob = dead ? -1 : (this.moving ? Math.abs(walk) * 1.3 : Math.sin(t * 1.6) * 1.1)
            + wind * 3.6 - (rest ? 1.8 : 0) - (dizzy ? 1 : 0);
        const squ = dead ? 0 : (this.moving ? Math.abs(walk) * 0.028 : Math.sin(t * 1.6) * 0.013) + wind * 0.024;
        ctx.save();
        Kit915.scaleAt(ctx, 0, 0, 1 + squ, 1 - squ);
        ctx.scale(this.face * S, S);
        if (p2 && !dead) Art.glow(ctx, 0, -30, 38, GlitterCfg.pine, 0.16 * this.angry + 0.06 * Math.sin(t * 6));
        const mood = dead ? 'dead' : dizzy ? 'dizzy'
            : (wind > 0 || st === 'salvoRun' || st === 'hailRun' || spin || intro) ? 'attack'
                : rest ? 'tired' : 'calm';
        const f = GlitterArt.figure(ctx, {
            c: p2 ? C_GLITZ_ZWO : C_GLITZ, lw: 0.8, t, bob, walk, mood,
            seed: Math.floor(this.seed), tiers: 4, star: dizzy ? 0.4 : 1, chains: 4, red: p2,
            sway: (salvoWind || hailWind) * 1 + (st === 'salvoRun' ? -0.7 : 0) + spin * Math.sin(t * 9) * 0.5,
            hold: st === 'salvoRun' ? 1 : salvoWind,
            look: { x: this.look.x * this.face, y: this.look.y },
        });
        ctx.restore();
        if (dizzy && !dead) LateWorldArt.dizzy(ctx, 0, -56 * S, 32, 5);
    }
}

BossTopStarTree.CYCLE1 = ['salvo', 'tornado', 'walk'];
BossTopStarTree.CYCLE2 = ['tornado', 'salvo', 'hail', 'tornado', 'walk'];

// ══════════════════════════════════════════
// ── kreisende Kugel des Kugeltornados ──
// ══════════════════════════════════════════

// Kreist um den Boss und driftet dabei nach aussen. Eigener Besitzer ('lobber'): die Engine
// prueft solche Geschosse nicht selbst - die Welle rechnet der Boss ab, und zwar nur innerhalb
// des vorher angesagten Kreises. Am angesagten Kreis platzt die Kugel, sie fliegt nie hinaus.
class TornadoBauble extends Projectile {
    constructor(cx, cy, angle, r, dir) {
        super(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r, 0, 0, 0, 'lobber', 0);
        this.cx = cx;
        this.cy = cy;
        this.a = angle;
        this.r = r;
        this.dir = dir || 1;
        this.radius = TORNADO_BAND;
        this.lifetime = 4;
        this.spin = randRange(-9, 9);
        this.col = GlitterCfg.baubles[randInt(0, GlitterCfg.baubles.length - 1)];
    }

    update(dt, world) {
        this.age += dt;
        this.lifetime -= dt;
        if (this.lifetime <= 0) { this.dead = true; return; }
        this.r += TORNADO_SPEED * dt;
        this.a += this.dir * TORNADO_SPIN * dt;
        if (this.r >= TORNADO_R) {                      // am angesagten Kreis ist Schluss
            GlitterArt.glassFx(this.x, this.y, this.col, 6);
            this.dead = true;
            return;
        }
        const x = this.cx + Math.cos(this.a) * this.r, y = this.cy + Math.sin(this.a) * this.r;
        this.vx = (x - this.x) / Math.max(1e-4, dt);
        this.vy = (y - this.y) / Math.max(1e-4, dt);
        this.x = x;
        this.y = y;
        if (world && world.isWall && world.isWall(x, y)) {
            GlitterArt.glassFx(this.x, this.y, this.col, 4);
            this.dead = true;
        }
    }

    draw(ctx, camera) {
        const p = camera.worldToScreen(this.x, this.y);
        Art.glow(ctx, p.x, p.y, this.radius * 1.5, this.col, 0.26);
        GlitterArt.bauble(ctx, p.x, p.y, BAUBLE_R + 2, this.col, this.spin * this.age, { lw: 1.3 });
        const q = camera.worldToScreen(this.cx, this.cy);
        ctx.strokeStyle = Art.alpha(GlitterCfg.warnTornado, 0.22);
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(q.x + (p.x - q.x) * 0.35, q.y + (p.y - q.y) * 0.35);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
    }
}

// ══════════════════════════════════════════
// ── herabstuerzende Kugel des Kugelhagels ──
// ══════════════════════════════════════════

// Faellt senkrecht auf den angesagten Kreis herab und platzt genau darin. Der Schatten zeigt die
// Landestelle, waehrend der Ansagekreis dieselbe Groesse hat: radius HAIL_R = Ansagekreis.
class BaubleDrop extends Projectile {
    constructor(x, y, delay, damage, hit) {
        super(x, y, 0, 0, damage || 2, 'lobber', 0);
        this.h = HAIL_DROP + (delay || 0) * 260;        // wer spaeter faellt, startet hoeher
        this.delay = delay || 0;
        this.v = 0;
        this.radius = HAIL_R;
        this.lifetime = 5;
        this.hit = hit || [];
        this.col = GlitterCfg.baubles[randInt(0, GlitterCfg.baubles.length - 1)];
        this.spin = randRange(-6, 6);
    }

    update(dt, world) {
        this.age += dt;
        this.lifetime -= dt;
        if (this.lifetime <= 0) { this.dead = true; return; }
        if (this.delay > 0) { this.delay -= dt; return; }
        this.v += 1500 * dt;
        this.h -= this.v * dt;
        if (this.h > 0) return;
        // Aufschlag: genau der angesagte Kreis
        GlitterArt.areaHit(this.x, this.y, HAIL_R, this.damage, this.hit);
        GlitterArt.glassFx(this.x, this.y, this.col, 16);
        GlitterArt.ring(this.x, this.y, GlitterCfg.warnHail, HAIL_R, 0.32, 5);
        GlitterArt.burst(this.x, this.y, [GlitterCfg.snow, GlitterCfg.pineMid, this.col], 10, 150, 0.5, { kind: 'spark' });
        GlitterArt.shake(4.5, 0.16);
        this.dead = true;
    }

    draw(ctx, camera) {
        if (this.delay > 0) return;
        const p = camera.worldToScreen(this.x, this.y);
        const nah = clamp(1 - this.h / HAIL_DROP, 0, 1);
        // Schatten an der Landestelle: je naeher, desto deutlicher
        ctx.save();
        ctx.globalAlpha = (ctx.globalAlpha || 1) * (0.16 + 0.3 * nah);
        ctx.fillStyle = '#08281a';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, 5 + 9 * nah, (5 + 9 * nah) * 0.4, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
        const y = p.y - this.h;
        const r = BAUBLE_R + 3 + 2 * nah;
        ctx.strokeStyle = Art.alpha(this.col, 0.2);
        ctx.lineWidth = r * 1.2;
        ctx.beginPath();
        ctx.moveTo(p.x, y - 34);
        ctx.lineTo(p.x, y);
        ctx.stroke();
        Art.glow(ctx, p.x, y, r * 2.4, this.col, 0.3);
        GlitterArt.bauble(ctx, p.x, y, r, this.col, this.spin * this.age, { lw: 1.3 });
    }
}
