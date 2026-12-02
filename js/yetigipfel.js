// ── Welt 70: Yetigipfel (Idee von Leander, 02.12.2026) ──
// Die Geruestfigur ist durch echte Eis-Yetis ersetzt (Auftrag w70, Qwen, 02.12.2026): Eis-Yetis,
// die ganz viele Eisbloecke auf Mark und seine Freunde schiessen, der Yeti mit blau leuchtendem
// Fell und Eiszapfen-Krone als Schluesseltraeger und der Riesen-Eis-Yeti mit Eishammer.
//
// EIS-YETI          - haelt Abstand und schleudert in Saetzen ganze Garben Eisbloecke. Die Arme
//                     gehen sichtbar hoch, ehe die Bloecke fliegen; gezielt werden Mark und die
//                     Freunde, weil Leander das so gesagt hat.
// Schluesseltraeger - blau leuchtendes Fell und eine Krone aus Eiszapfen (Leanders/Claudes Wunsch),
//                     etwas zaeher und schneller als die anderen Yetis.
//
// Boss RIESEN-EIS-YETI mit Eishammer (Holzstiel, Kopf ein Eisblock), 149 LP, zwei Phasen:
//   Hammerschlag     - der Hammer faehrt auf den Boden, Eisstacheln schiessen aus der Erde. Vorher
//                      steht die Warnflaeche genau so gross wie spaeter die Stacheln treffen.
//   Eis-Tornado      - der Hammer schlaegt einen wirbelnden Eistornado los, der ueber das Feld
//                      zieht. Vorher liegt die Warnbahn auf genau der Strasse, die er nimmt.
//   Bei halbe Leben Phase 2: kuerzere Pausen, zwei Stachel-Felder, schnellerer Tornado. Nach grossen
//   Angriffen wird er bei wenig Leben schwindelig (Eiskristalle, kurz wehrlos).
//
// Nur die Wirkungen, die da stehen: Schaden. Kein Einfrieren von Mark, kein Schleim, kein Schlaf,
// keine neuen Zustaende. Die zentrale Mindestdauer fuer Ansagen (BOSS_TELL_MIN in js/main.js) gilt:
// beide Ansagen enden im Zustandsnamen auf `Wind` und passen damit zu BOSS_TELL_STATE.
// Freunde verschwinden nie: ein toedlicher Treffer haut Juri und das Krokodil nur um (knockOut).
//
// Abgegrenzt von Antarktis (Welt 7, flach mit Pinguinen) und Schneemann-Tal (Welt 51).
// Aussehen der Welt: theme 'yetigipfel' in js/world.js, Gegend 74 in js/weltkarte.js.
// Vorbilder fuer den Bau: js/gorilla.js (Figur von vorn), js/beaver.js und js/scorpion.js
// (Ansagen, Phase 2, Schaden an Freunden), js/bee.js (Schluesseltraeger als Farbvariante).

const YtgCfg = {
    // weisses Fell des normalen Eis-Yetis (auf weissem Schnee nur mit blauem Umriss zu sehen)
    fur: '#f2fbff', mid: '#d3e7f5', dark: '#a8c6dd',
    ink: '#3a5a86',
    // blau leuchtendes Fell des Schluesseltraegers
    blue: '#8fdcff', blueMid: '#5fc0f5', blueDark: '#2f8ac8',
    blueInk: '#14507e',
    face: '#6f9fce', faceDark: '#41709e',
    tooth: '#ffffff', nose: '#2a3a6a',
    iris: '#14307a', eye: '#f6fdff',
    ice: '#cdeeff', iceMid: '#8fd6fa', iceDark: '#4fa8e0', iceInk: '#1f4f8a', iceShine: '#ffffff',
    wood: '#8a5a26', woodMid: '#6a4118', woodDark: '#4a2a0a',
    frost: '#e8fbff', frostGlow: '#7fd8ff',
    warn: '#ff5a3d', warnIce: '#2fa4d8',
};

// Eine Zahl pro Mass: Zeichnen und Trefferrechnung lesen dieselbe Konstante (Hausregel Welt 62).
const ICE_R = 8;                 // halbe Breite eines Eisblocks
const ICE_CAP = 26;              // hoechstens so viele Eisbloecke gleichzeitig unterwegs
const SPIKE_R = 88;              // Hammerschlag: angesagter Kreis = Trefferkreis
const TORN_HALF = 30;            // Eis-Tornado: halbe Breite der angesagten Strasse = Trefferabstand
const TORN_R = 26;               // sichtbarer Radius des Wirbels (bleibt innerhalb der Strasse)
const TORN_SPD = 108;            // echte px pro Sekunde, mit denen der Wirbel ueber das Feld zieht
const TORN_MAX = 320;            // laengste angesagte Strasse

// Der Wirbel zieht in echter Zeit, sein Zustand laeuft in Boss-Zeit (BOSS_TEMPO in js/main.js
// laesst nur den Boss schneller laufen, nicht seine Geschosse).
function ytgBossTakt(boss) {
    return boss && boss.tempo > 1 ? boss.tempo : 3.45;
}

const YtgArt = {
    // Schaden an Mark ueber die Engine (Wackeln, Ton, roter Rand); ohne Engine direkt.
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

    // Begleiter treffen: nie verschwinden lassen, ein toedlicher Treffer haut nur um.
    hitCompanion(c, amount) {
        if (c.hp - amount <= 0) c.knockOut(7);
        else c.takeDamage(amount);
        this.burst(c.x + (c.w || 20) / 2, c.y + (c.h || 20) / 2, [YtgCfg.frost, '#ffffff'], 9, 130, 0.42, { kind: 'spark' });
    },

    // Alle treffbaren Ziele (Mark zuerst, dann die Freunde)
    targets(player) {
        const out = [];
        if (player && !player.dead && istMarkZiel(player)) {
            out.push({ ref: player, x: player.x + player.w / 2, y: player.y + player.h / 2, isPlayer: true });
        }
        for (const c of this.companions()) {
            out.push({ ref: c, x: c.x + (c.w || 20) / 2, y: c.y + (c.h || 20) / 2 });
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

    // Flaeche: trifft Mark und die Freunde, deren Mittelpunkt innerhalb von R liegt - und nur die.
    // Ohne Zuschlag fuer die halbe Breite von Mark: der angesagte Kreis ist genau der Trefferkreis.
    areaHit(x, y, R, amount, hit) {
        const player = typeof Game !== 'undefined' ? Game.player : null;
        let getroffen = 0;
        for (const t of this.targets(player)) {
            if (hit && hit.indexOf(t.ref) >= 0) continue;
            if (Math.hypot(t.x - x, t.y - y) > R) continue;
            if (hit) hit.push(t.ref);
            getroffen++;
            if (t.isPlayer) this.hurt(t.ref, amount, Math.atan2(t.y - y, t.x - x), 150);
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

    // Splitter und Reif an der Einschlagstelle
    frostFx(x, y, n) {
        this.burst(x, y, [YtgCfg.iceShine, YtgCfg.frost, YtgCfg.iceMid], n || 8, 125, 0.4, { kind: 'spark' });
    },

    // Schwall Schneestaub (Fuesse, Hammerschlag, Wirbelboden)
    snowFx(x, y, n) {
        this.burst(x, y, ['#ffffff', YtgCfg.frost, YtgCfg.mid], n || 10, 95, 0.5, { kind: 'spark' });
    },

    // ── Eisblock: wuerfeliger Eisbrocken mit Facetten und Glanzkante ──
    iceBlock(ctx, x, y, r, rot, lw) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot || 0);
        const w = lw === undefined ? 2.2 : lw;
        Art.shape(ctx, c => {
            c.moveTo(-r, -r * 0.86);
            c.lineTo(r * 0.86, -r);
            c.lineTo(r, r * 0.9);
            c.lineTo(-r * 0.88, r);
            c.closePath();
        }, { x: -r, y: -r, w: r * 2, h: r * 2 }, YtgCfg.ice, { lineWidth: w, glossy: true });
        // Facetten und Bruchkante
        ctx.strokeStyle = Art.alpha(YtgCfg.iceShine, 0.85);
        ctx.lineWidth = Math.max(0.9, w * 0.7);
        ctx.beginPath();
        ctx.moveTo(-r * 0.55, -r * 0.35);
        ctx.lineTo(-r * 0.05, -r * 0.7);
        ctx.moveTo(r * 0.15, r * 0.55);
        ctx.lineTo(r * 0.6, r * 0.2);
        ctx.stroke();
        ctx.strokeStyle = Art.alpha(YtgCfg.iceDark, 0.7);
        ctx.beginPath();
        ctx.moveTo(-r * 0.2, -r * 0.75);
        ctx.lineTo(r * 0.1, -r * 0.05);
        ctx.lineTo(-r * 0.35, r * 0.55);
        ctx.stroke();
        ctx.restore();
    },

    // ── Eisstachel: aus dem Boden gewachsen, Spitze nach oben ──
    spike(ctx, x, y, h, w, k) {
        const hh = h * clamp(k, 0, 1);
        Art.shape(ctx, c => {
            c.moveTo(x - w, y);
            c.lineTo(x - w * 0.3, y - hh * 0.62);
            c.lineTo(x, y - hh);
            c.lineTo(x + w * 0.34, y - hh * 0.58);
            c.lineTo(x + w, y);
            c.closePath();
        }, { x: x - w, y: y - hh, w: w * 2, h: Math.max(1, hh) }, YtgCfg.ice, { lineWidth: 1.6, glossy: true, linear: true });
        ctx.strokeStyle = Art.alpha(YtgCfg.iceShine, 0.8);
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(x - w * 0.32, y - hh * 0.12);
        ctx.lineTo(x - w * 0.05, y - hh * 0.78);
        ctx.stroke();
    },

    // ── Eistornado: Wirbel aus Eisscheiben, unten schmal, oben breit ──
    tornado(ctx, x, y, h, half, t, seed) {
        Art.glow(ctx, x, y - h * 0.45, half * 2.1, YtgCfg.frostGlow, 0.4);
        for (let i = 0; i < 7; i++) {
            const k = i / 6;
            const yy = y - h * k;
            const ww = half * (0.3 + k * 0.7);
            const dx = Math.sin(k * 5 + t * 6 + seed) * half * 0.22;
            const col = i % 2 ? YtgCfg.ice : YtgCfg.frost;
            Art.body(ctx, x + dx, yy, ww, ww * 0.26, col, { lineWidth: 1.5, glossy: true, highlight: i % 3 === 0 });
        }
        // Splitter, die im Wirbel kreisen
        for (let i = 0; i < 5; i++) {
            const a = t * 7 + seed + (i * TAU) / 5;
            const k = (t * 0.6 + i / 5) % 1;
            this.iceBlock(ctx, x + Math.cos(a) * half * (0.4 + k * 0.7), y - h * k, 4 + k * 2.5, a * 1.6, 1.1);
        }
        Art.ring(ctx, x, y, half * (0.85 + 0.15 * Math.sin(t * 8)), YtgCfg.frostGlow, 2.2, 0.5);
    },

    // ── Eishammer: Holzstiel, Kopf ist ein Eisblock ──
    hammer(ctx, hx, hy, swing, t) {
        const a = -2.35 + swing * 2.25 + Math.sin(t * 2.2) * 0.03;
        const len = 78;
        const ex = hx + Math.cos(a) * len, ey = hy + Math.sin(a) * len;
        Art.limb(ctx, hx, hy, ex, ey, 11, YtgCfg.wood, { lineWidth: 2.2 });
        // Umwickelung am Griff
        ctx.strokeStyle = YtgCfg.woodDark;
        ctx.lineWidth = 2;
        for (const f of [0.22, 0.34]) {
            const gx = hx + Math.cos(a) * len * f, gy = hy + Math.sin(a) * len * f;
            ctx.beginPath();
            ctx.moveTo(gx - Math.sin(a) * 6, gy + Math.cos(a) * 6);
            ctx.lineTo(gx + Math.sin(a) * 6, gy - Math.cos(a) * 6);
            ctx.stroke();
        }
        // Kopf: grober Eisblock quer zum Stiel
        ctx.save();
        ctx.translate(ex + Math.cos(a) * 16, ey + Math.sin(a) * 16);
        ctx.rotate(a + Math.PI / 2);
        Art.shape(ctx, c => {
            c.moveTo(-26, -15);
            c.lineTo(25, -17);
            c.lineTo(28, 14);
            c.lineTo(-24, 17);
            c.closePath();
        }, { x: -26, y: -17, w: 54, h: 34 }, YtgCfg.iceMid, { lineWidth: 2.6, glossy: true, linear: true, outline: YtgCfg.iceInk });
        ctx.strokeStyle = Art.alpha(YtgCfg.iceShine, 0.9);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-19, -8);
        ctx.lineTo(-5, -12);
        ctx.moveTo(7, 9);
        ctx.lineTo(19, 5);
        ctx.stroke();
        ctx.strokeStyle = Art.alpha(YtgCfg.iceInk, 0.7);
        ctx.beginPath();
        ctx.moveTo(-3, -14);
        ctx.lineTo(2, 0);
        ctx.lineTo(-6, 12);
        ctx.stroke();
        Art.glow(ctx, 0, 0, 34, YtgCfg.frostGlow, 0.3);
        ctx.restore();
        return { x: ex, y: ey, a };
    },

    // ── Ganze Figur: Eis-Yeti von vorn, Fusspunkt (0, 0), in Einheiten des Entwurfs ──
    // Ein Satz Einheiten = der kleine Yeti; der Boss zeichnet dieselbe Figur groesser.
    // p = { c, lw, t, bob, walk, mood, look, blue, crown, block, arm (0..1 Arme hoch),
    //       swing (0..1 Hammerschwung), hammer, big }
    figure(ctx, p) {
        const c = p.c, lw = p.lw, t = p.t;
        const bob = p.bob || 0;
        const mood = p.mood || 'calm';
        const ink = c.ink;
        const by = -50 - bob;                       // Mitte des zottigen Rumpfes
        const arm = clamp(p.arm || 0, 0, 1);

        // ── Fuesse ──
        const step = p.walk || 0;
        for (const s of [-1, 1]) {
            const lift = Math.max(0, s * step) * 7;
            const fx = s * 16;
            Art.box(ctx, fx - 11, -26 - lift, 22, 26 + lift, 9, YtgCfg.frost, { lineWidth: lw, outline: ink });
            Art.body(ctx, fx, -3 - lift, 14, 6, c.mid, { lineWidth: lw, outline: ink, highlight: false });
            for (let i = -1; i <= 1; i++) {
                ctx.strokeStyle = Art.alpha(ink, 0.55);
                ctx.lineWidth = lw * 0.45;
                ctx.beginPath();
                ctx.moveTo(fx + i * 6, -6 - lift);
                ctx.lineTo(fx + i * 6, -1 - lift);
                ctx.stroke();
            }
        }

        // ── Zottelrumpf: Umriss mit wechselnden Zacken ──
        const fur = YtgCfg.fur;
        Art.shape(ctx, g => {
            for (let i = 0; i <= 26; i++) {
                const a = (i / 26) * TAU;
                const rr = (i % 2 ? 29 : 34);
                const xx = Math.cos(a) * rr;
                const yy = by + Math.sin(a) * rr * 1.12;
                if (i) g.lineTo(xx, yy); else g.moveTo(xx, yy);
            }
            g.closePath();
        }, { x: -34, y: by - 39, w: 68, h: 78 }, p.blue ? YtgCfg.blue : fur, { lineWidth: lw, outline: ink, glossy: true });
        // bauchige Fellseite dunkler (Licht von oben links)
        ctx.fillStyle = Art.alpha(c.dark, 0.32);
        ctx.beginPath();
        ctx.ellipse(11, by + 14, 15, 21, 0.3, 0, TAU);
        ctx.fill();

        // ── Arme (hoch, wenn er wirft oder den Hammer hebt) ──
        const hand = {};
        for (const s of [-1, 1]) {
            const shx = s * 28, shy = by - 6;
            const reach = s > 0 ? arm : arm * 0.7;
            const a = s * (0.45 - reach * 1.95);
            const hx = shx + Math.sin(a) * 30 * s * -1;
            const hy = shy - Math.abs(Math.sin(a)) * 30 - reach * 6;
            Art.shape(ctx, g => {
                g.ellipse((shx + hx) / 2, (shy + hy) / 2, 9.5, 17, a * s, 0, TAU);
            }, { x: Math.min(shx, hx) - 11, y: Math.min(shy, hy) - 18, w: Math.abs(hx - shx) + 22, h: Math.abs(hy - shy) + 36 },
                p.blue ? YtgCfg.blueMid : c.mid, { lineWidth: lw, outline: ink });
            Art.body(ctx, hx, hy, 9.5, 8.5, p.blue ? YtgCfg.blue : c.fur, { lineWidth: lw, outline: ink });
            hand[s > 0 ? 'r' : 'l'] = { x: hx, y: hy };
        }

        // ── Kopf-Fleck, Augen, Mund mit den zwei Faengen ──
        Art.body(ctx, 0, by - 13, 16, 13, YtgCfg.face, { lineWidth: lw, outline: ink, glossy: true });
        const look = p.look || { x: 0, y: 0 };
        if (mood === 'dead') {
            LateWorldArt.xEyes(ctx, 0, by - 16, 3.4, 5.6);
        } else {
            for (const s of [-1, 1]) {
                Art.eye(ctx, s * 5.6, by - 16, 4.1, { x: look.x, y: look.y }, {
                    angry: mood === 'attack' || mood === 'angry',
                    side: s < 0 ? 'left' : 'right',
                    iris: YtgCfg.iris, sclera: YtgCfg.eye,
                    open: mood === 'tired' ? 0.5 : 1,
                });
            }
        }
        const my = by - 3;
        Art.mouth(ctx, 0, my, 11, mood === 'attack' ? 'open' : (mood === 'tired' || mood === 'dizzy') ? 'o' : 'grin',
            { color: YtgCfg.nose });
        ctx.fillStyle = YtgCfg.tooth;
        for (const s of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(s * 4.6, my - 1.6);
            ctx.lineTo(s * 2.9, my + 4.2);
            ctx.lineTo(s * 1.4, my - 1.6);
            ctx.closePath();
            ctx.fill();
        }
        if (p.blue && mood !== 'dead') Art.glow(ctx, 0, by - 12, 26, YtgCfg.frostGlow, 0.3);

        // ── Eiszapfen-Krone (nur Schluesseltraeger und Boss) ──
        if (p.crown) {
            for (let i = 0; i < 5; i++) {
                const xx = -20 + i * 10;
                const hh = 20 + (i % 2) * 9;
                Art.shape(ctx, g => {
                    g.moveTo(xx - 5, by - 24);
                    g.lineTo(xx, by - 24 - hh);
                    g.lineTo(xx + 5, by - 24);
                    g.closePath();
                }, { x: xx - 5, y: by - 24 - hh, w: 10, h: hh }, YtgCfg.frost, { lineWidth: lw * 0.8, outline: YtgCfg.blueInk, glossy: true });
            }
            Art.glow(ctx, 0, by - 34, 30, YtgCfg.frostGlow, 0.34 + 0.12 * Math.sin(t * 3));
        }

        // ── Eisblock in der Hand (normaler Yeti) ──
        if (p.block && mood !== 'dead') {
            this.iceBlock(ctx, hand.r.x + 6, hand.r.y - 6, ICE_R * 1.5, -0.2 + Math.sin(t * 2.4) * 0.06, 2);
        }

        // ── Eishammer (nur der Boss), in der Rechten ──
        if (p.hammer) this.hammer(ctx, hand.r.x, hand.r.y, clamp(p.swing || 0, 0, 1), t);

        return { by, my, hand };
    },
};

// ══════════════════════════════════════════
// ── Eisblock (Geschoss der Eis-Yetis) ──
// ══════════════════════════════════════════

// Fliegt geradeaus und trifft genau einen: Mark oder einen Freund. Die Trefferrechnung fuehrt
// diese Datei selbst (wie der Gifttropfen in js/scorpion.js), weil auch die Freunde Eisbloecke
// abkriegen sollen - die Engine wuerde einen Freund nur betauben, nicht verletzen.
class YtgIceBlock extends Projectile {
    constructor(x, y, angle, speed, damage) {
        const sp = speed || 178;
        super(x, y, Math.cos(angle) * sp, Math.sin(angle) * sp, damage || 1, 'enemy', 90);
        this.radius = ICE_R;
        this.lifetime = 2.4;
        this.rot = Math.random() * TAU;
        this.spin = (Math.random() < 0.5 ? -1 : 1) * 3.4;
        this.seed = Math.random() * 10;
    }

    update(dt, world) {
        this.rot += this.spin * dt;
        super.update(dt, world);
        if (this.dead) {
            YtgArt.frostFx(this.x, this.y, 7);
            return;
        }
        const player = typeof Game !== 'undefined' ? Game.player : null;
        if (player && !player.dead && istMarkZiel(player) && !player.dodging) {
            const cx = player.x + player.w / 2, cy = player.y + player.h / 2;
            if (Math.hypot(this.x - cx, this.y - cy) < this.radius + player.w / 2) {
                YtgArt.hurt(player, this.damage, Math.atan2(this.vy, this.vx), 110);
                YtgArt.frostFx(this.x, this.y, 10);
                this.dead = true;
                return;
            }
        }
        for (const c of YtgArt.companions()) {
            const w = c.w || 20, h = c.h || 20;
            if (Math.hypot(this.x - (c.x + w / 2), this.y - (c.y + h / 2)) >= this.radius + Math.max(w, h) / 2) continue;
            YtgArt.hitCompanion(c, this.damage);
            YtgArt.frostFx(this.x, this.y, 10);
            this.dead = true;
            return;
        }
        if (typeof FX !== 'undefined' && Math.random() < dt * 11) {
            FX.burst(this.x, this.y, [YtgCfg.frost, YtgCfg.iceShine], 1, 26, 0.35, { kind: 'spark' });
        }
    }

    draw(ctx, camera) {
        const p = camera.worldToScreen(this.x, this.y);
        Art.glow(ctx, p.x, p.y, 15, YtgCfg.frostGlow, 0.34);
        YtgArt.iceBlock(ctx, p.x, p.y, ICE_R + 1, this.rot, 2);
    }
}

// ══════════════════════════════════════════
// ── Eisstachel-Feld nach dem Hammerschlag (liegt in Game.props) ──
// ══════════════════════════════════════════

// Waechst in dem Kreis aus dem Boden, der vorher angesagt war, zieht einmal Leben ab und schmilzt
// wieder weg. main.js zeichnet und aktualisiert `Game.props` (js/main.js:2199 und 3051), entfernt
// sie aber nie - das Feld raeumt sich selbst, auch nach dem Sieg ueber den Yeti.
class YtgSpikeField {
    constructor(x, y, R, damage, life) {
        this.ytgSpikes = true;
        this.cx = x;
        this.cy = y;
        this.R = R;
        this.damage = damage || 2;
        this.life = life || 1.9;
        this.age = 0;
        this.rise = 0;
        this.hitDone = false;
        this.hitOnce = [];
        this.gone = false;
        this.seed = Math.random() * 10;
        // nur fuer die Sortierfolge der Zeichenliste (Figuren nach Fusspunkt)
        this.x = x - R;
        this.y = y - R;
        this.w = R * 2;
        this.h = R * 2;
        const pts = [];
        const ringe = [[0, 1], [R * 0.32, 5], [R * 0.62, 9], [R * 0.88, 13]];
        for (const [rad, n] of ringe) {
            for (let i = 0; i < n; i++) {
                const a = (i * TAU) / n + rad * 0.05 + this.seed;
                // dieselbe Rundung wie der angesagte Kreis - nur ganz leicht gepresst, damit die
                // Stacheln genau die Flaeche fuellen, die spaeter trifft
                pts.push({ dx: Math.cos(a) * rad, dy: Math.sin(a) * rad * 0.9, h: 34 - rad * 0.12, w: 11 });
            }
        }
        this.spikes = pts;
    }

    update(dt, world, player) {
        if (this.gone) {
            if (typeof Game !== 'undefined' && Game.props) {
                const i = Game.props.indexOf(this);
                if (i >= 0) Game.props.splice(i, 1);
            }
            return;
        }
        this.age += dt;
        this.rise = clamp(this.age / 0.26, 0, 1);
        if (this.rise >= 0.6 && !this.hitDone) {
            this.hitDone = true;
            YtgArt.areaHit(this.cx, this.cy, this.R, this.damage, this.hitOnce);
            YtgArt.snowFx(this.cx, this.cy, 20);
            YtgArt.ring(this.cx, this.cy, YtgCfg.frost, this.R, 0.34, 5);
            YtgArt.shake(6.0, 0.22);
        }
        // Der Sieg laesst den Frost zerbroeseln: kein Stachel bleibt stehen.
        if (this.age >= this.life || (typeof Game !== 'undefined' && Game.bossDefeated)) {
            this.gone = true;
            YtgArt.frostFx(this.cx, this.cy, 14);
        }
    }

    drawUnder(ctx, camera) {
        if (this.gone) return;
        const p = camera.worldToScreen(this.cx, this.cy);
        const q = clamp(1 - (this.age - (this.life - 0.4)) / 0.4, 0, 1);
        const prev = ctx.globalAlpha;
        ctx.fillStyle = Art.alpha(YtgCfg.frostGlow, 0.18 * q);
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, this.R, this.R * 0.9, 0, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = prev;
    }

    draw(ctx, camera) {
        if (this.gone) return;
        const p = camera.worldToScreen(this.cx, this.cy);
        const old = clamp((this.life - this.age) / 0.45, 0, 1);
        const k = this.rise * (0.35 + 0.65 * old);
        for (const s of this.spikes) YtgArt.spike(ctx, p.x + s.dx, p.y + s.dy, s.h * (0.5 + 0.5 * old), s.w, k);
    }
}

// ══════════════════════════════════════════
// ── Eistornado (Eis-Tornado-Schlag des Bosses) ──
// ══════════════════════════════════════════

// Wirbelt ueber die angesagte Strasse und macht Schaden, wenn jemand hineinlaeuft.
// owner 'lobber' (Muster js/beaver.js): die Engine prueft fuer diesen Wirbel keine Treffer und
// loescht ihn nicht am Spieler - er zieht auch durch Mark hindurch weiter und kann jeden
// mehrfach treffen (hoestens alle 0,7 s). Getroffen wird, wessen Mittelpunkt naeher als
// TORN_HALF am Wirbel liegt - genau die Breite der angesagten Strasse.
class YtgTornado extends Projectile {
    constructor(x, y, angle, speed, damage, range) {
        const sp = speed || TORN_SPD;
        super(x, y, Math.cos(angle) * sp, Math.sin(angle) * sp, damage || 1, 'lobber', 0);
        this.radius = TORN_R;
        this.half = TORN_HALF;
        this.x0 = x;
        this.y0 = y;
        this.maxRange = range || TORN_MAX;
        this.lifetime = (this.maxRange / sp) + 1.2;
        this.t = 0;
        this.seed = Math.random() * 10;
        this.cd = [];
    }

    update(dt, world) {
        this.t += dt;
        for (const e of this.cd) e.t -= dt;
        super.update(dt, world);
        if (this.dead) return;
        if (Math.hypot(this.x - this.x0, this.y - this.y0) >= this.maxRange) {
            YtgArt.frostFx(this.x, this.y, 16);
            this.dead = true;
            return;
        }
        const player = typeof Game !== 'undefined' ? Game.player : null;
        const ziel = [];
        if (player && !player.dead && istMarkZiel(player)) {
            ziel.push({ ref: player, x: player.x + player.w / 2, y: player.y + player.h / 2, isPlayer: true });
        }
        for (const c of YtgArt.companions()) ziel.push({ ref: c, x: c.x + (c.w || 20) / 2, y: c.y + (c.h || 20) / 2 });
        for (const z of ziel) {
            if (Math.hypot(z.x - this.x, z.y - this.y) > this.half) continue;
            let e = null;
            for (const o of this.cd) if (o.ref === z.ref) e = o;
            if (!e) {
                e = { ref: z.ref, t: 0 };
                this.cd.push(e);
            }
            if (e.t > 0) continue;
            e.t = 0.7;
            if (z.isPlayer) YtgArt.hurt(z.ref, this.damage, Math.atan2(this.vy, this.vx), 130);
            else YtgArt.hitCompanion(z.ref, this.damage);
            YtgArt.frostFx(z.x, z.y, 9);
        }
        if (typeof FX !== 'undefined' && Math.random() < dt * 26) {
            FX.burst(this.x + randRange(-14, 14), this.y - randRange(0, 40),
                [YtgCfg.frost, YtgCfg.iceShine, YtgCfg.iceMid], 1, 55, 0.5, { kind: 'spark' });
        }
    }

    draw(ctx, camera) {
        const p = camera.worldToScreen(this.x, this.y);
        Art.groundShadow(ctx, p.x, p.y + 6, TORN_R * 0.9, 6, 0.3);
        YtgArt.tornado(ctx, p.x, p.y, 92, TORN_R, this.t, this.seed);
    }
}

// ══════════════════════════════════════════
// ── der Eis-Yeti (Schluesseltraeger ist eine Farbvariante von ihm) ──
// ══════════════════════════════════════════

// Haelt Abstand und schleudert Garben aus Eisbloecken, gezielt auf Mark und die Freunde.
// main.js setzt pro Welt eine Gegnerklasse ein (js/main.js:1552 `add(YtgYeti, 21)`) und bestimmt
// den Schluesseltraeger ueber die zweite Klasse.
class YtgYeti extends Enemy {
    constructor(x, y) {
        super(x, y, 30, 30);
        this.hp = this.maxHp = 8;
        this.speed = 46;
        this.damage = 1;
        this.contactDamage = true;
        this.phasesThroughWalls = false;
        this.flying = false;
        this.blue = false;                    // der Schluesseltraeger (YtgEiszapfenyeti) dreht das um
        this.crown = false;
        this.scale = 0.49;
        this.color = YtgCfg.fur;
        this.fxColor = YtgCfg.ice;
        this.glowColor = null;
        this.seed = Math.random() * 10;
        this.detectionRange = 280;
        this.face = Math.random() < 0.5 ? 1 : -1;
        this.look = { x: 0, y: 0.2 };
        this.state = 'idle';
        this.stateT = 0;
        this.stateDur = 0;
        this.cool = randRange(1.0, 2.0);
        this.step = 0;
        this.moving = false;
        this.dir = { x: 1, y: 0 };
        this._keyInit = false;
    }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    _garbe() { return this.blue ? 4 : 3; }

    update(dt, world, player, enemies, projectiles) {
        this.baseUpdate(dt, world);
        if (this.dead) return;
        if (this.isKeyGhost && !this._keyInit) {
            // Schluesseltraeger (Flag setzt main.js): blau leuchtendes Fell, Eiszapfen-Krone,
            // zaeher und schneller als die anderen Yetis.
            this._keyInit = true;
            this.blue = true;
            this.crown = true;
            this.scale = 0.53;
            this.color = YtgCfg.blue;
            this.glowColor = YtgCfg.frostGlow;
            this.hp = this.maxHp = 11;
            this.speed = 56;
        }
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        this.moving = false;
        const still = this.state === 'throwWind' || this.state === 'throw';
        if (!still) {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 7);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 7);
            if (Math.abs(dx) > 6) this.face = dx > 0 ? 1 : -1;
        }
        this.stateT -= dt;
        switch (this.state) {
            case 'throwWind':
                if (this.stateT <= 0) {
                    this._fire(projectiles, mx, my, world);
                    this._set('throw', 0.22);
                }
                break;
            case 'throw':
                if (this.stateT <= 0) {
                    this.cool = this.blue ? randRange(1.3, 1.9) : randRange(1.8, 2.6);
                    this._set('walk', 0);
                }
                break;
            default: this._walk(dt, world, player, dist, dx, dy);
        }
    }

    // Garbe: einer pro Freund dazu, der Rest faechert um das naechste Ziel herum
    _fire(projectiles, mx, my, world) {
        const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
        if (!list) return;
        let live = 0;
        for (const p of list) if (!p.dead && p instanceof YtgIceBlock) live++;
        if (live >= ICE_CAP) return;
        const player = typeof Game !== 'undefined' ? Game.player : null;
        const na = YtgArt.nearTarget(player, mx, my, this.detectionRange);
        const basis = na ? Math.atan2(na.t.y - my, na.t.x - mx) : Math.atan2(this.dir.y, this.dir.x);
        const pts = [];
        for (const t of YtgArt.targets(player)) {
            if (Math.hypot(t.x - mx, t.y - my) <= this.detectionRange) pts.push(Math.atan2(t.y - my, t.x - mx));
        }
        while (pts.length < this._garbe()) {
            const i = pts.length + 1;
            pts.push(basis + (i % 2 ? -0.3 : 0.3) * Math.ceil(i / 2));
        }
        const h = this._hand();
        let sx = mx + h.dx, sy = my + h.dy;
        // Direkt in der Wand duerfen die Eisbloecke nicht entstehen: ein Geschoss in einem
        // Wandbild stirbt im ersten Bild (js/weapons.js:440), die ganze Garbe waere weg.
        // Dann wirft er aus der Korpermitte - die steht immer auf festem Boden.
        if (!YtgArt.free(world, sx, sy, 4)) { sx = mx; sy = my; }
        let n = 0;
        for (const a of pts) {
            if (n >= this._garbe() || live >= ICE_CAP) break;
            list.push(new YtgIceBlock(sx, sy, a, this.blue ? 196 : 178, 1));
            live++;
            n++;
        }
        YtgArt.frostFx(sx, sy, 8);
    }

    // ── Abstand halten, dann schleudern ──
    _walk(dt, world, player, dist, dx, dy) {
        if (player.dead) {
            this.step += dt * 2.2;
            Kit915.rush(this, Math.sin(this.step) * this.speed * 0.22 * dt, Math.cos(this.step * 0.7) * this.speed * 0.22 * dt, world);
            return;
        }
        this.cool -= dt;
        let vx = 0, vy = 0;
        if (dist > 210) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 120) { vx = -dx / dist; vy = -dy / dist; }
        else { vx = (-dy / dist) * (this.seed > 5 ? 1 : -1); vy = (dx / dist) * (this.seed > 5 ? 1 : -1); }
        Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
        this.moving = true;
        this.step += dt * 7.2;
        if (this.moving && Math.random() < dt * 4) YtgArt.snowFx(this.centerX() - vx * 16, this.y + this.h - 2, 3);
        if (this.cool > 0 || dist > this.detectionRange) return;
        const near = YtgArt.nearTarget(player, this.centerX(), this.centerY(), this.detectionRange);
        if (!near) return;
        this.dir = { x: near.t.x - this.centerX(), y: near.t.y - this.centerY() };
        const len = Math.hypot(this.dir.x, this.dir.y) || 1;
        this.dir.x /= len;
        this.dir.y /= len;
        if (Math.abs(this.dir.x) > 0.25) this.face = this.dir.x > 0 ? 1 : -1;
        this._set('throwWind', this.blue ? 0.44 : 0.56);
    }


    // Wurfsand: der Punkt, an dem die Eisbloecke entstehen und den Ansagering zeigen -
    // waechst mit der Groesse der Figur und bleibt in der Hitbox (30 x 30). Draussen waere
    // gefaehrlich: haengt die Hand in einem Wandbild, stirbt jeder Block im ersten Bild
    // (js/weapons.js:440) und die ganze Garbe verpufft.
    _hand() {
        const f = this.scale / 0.4;
        return { dx: this.face * Math.min(11, 12 * f), dy: -Math.min(11, 10 * f), r: 8 * f };
    }

    // Ansage: Pfeilspitzen in Wurfrichtung, ehe die Garbe fliegt
    drawUnder(ctx, camera) {
        if (this.dead || this.state !== 'throwWind') return;
        const s = camera.worldToScreen(this.centerX(), this.centerY());
        const h = this._hand();
        LateWorldArt.chevrons(ctx, s.x, s.y, Math.atan2(this.dir.y, this.dir.x), this._k(), YtgCfg.warnIce);
        Art.ring(ctx, s.x + h.dx, s.y + h.dy, h.r * (1 + 0.75 * this._k()), YtgCfg.frostGlow, 2, 0.45);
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
        if (this.isKeyGhost) LateWorldArt.keyBadge(ctx, cx, pos.y - 46 + Math.sin(Art.time * 3 + this.seed) * 2);
    }

    _body(ctx, dead) {
        const S = this.scale;
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const k = this._k();
        const tired = !dead && this.hp <= this.maxHp / 3;
        const wind = st === 'throwWind' ? k : 0;
        const doing = st === 'throw';
        const walk = this.moving && !dead ? Math.sin(this.step * 2) : 0;
        const bob = dead ? -8 : (this.moving ? Math.abs(walk) * 3.5 : Math.sin(t * 1.9) * 2.2)
            + wind * 9 - (doing ? 6 : 0);
        const squ = dead ? 0 : (this.moving ? Math.abs(walk) * 0.028 : Math.sin(t * 1.9) * 0.013) + wind * 0.02;
        ctx.save();
        Kit915.scaleAt(ctx, 0, 0, 1 + squ, 1 - squ);
        ctx.scale(this.face * S, S);
        if (this.blue && !dead) Art.glow(ctx, 0, -50, 60, YtgCfg.frostGlow, 0.2 + 0.07 * Math.sin(t * 3));
        const mood = dead ? 'dead' : (wind > 0 || doing) ? 'attack' : tired ? 'tired' : 'calm';
        YtgArt.figure(ctx, {
            c: this.blue
                ? { fur: YtgCfg.blue, mid: YtgCfg.blueMid, dark: YtgCfg.blueDark, ink: YtgCfg.blueInk }
                : { fur: YtgCfg.fur, mid: YtgCfg.mid, dark: YtgCfg.dark, ink: YtgCfg.ink },
            lw: 2.6, t, bob, walk, mood,
            blue: this.blue,
            crown: this.crown,
            block: !this.crown && !dead,
            arm: wind,
            look: { x: this.look.x * this.face, y: this.look.y },
        });
        ctx.restore();
    }
}

// ══════════════════════════════════════════
// ── Schluesseltraeger: Yeti mit blau leuchtendem Fell und Eiszapfen-Krone ──
// ══════════════════════════════════════════

// Farbvariante des Eis-Yetis (Muster js/bee.js): dasselbe Verhalten, eine Garbe mehr, zaeher und
// schneller. Das blau leuchtende Fell und die Krone sitzen am Konstruktor, damit die Galerie sie
// auch ohne das Schluessel-Flag von main.js zeigt.
class YtgEiszapfenyeti extends YtgYeti {
    constructor(x, y) {
        super(x, y);
        this.blue = true;
        this.crown = true;
        this.scale = 0.53;
        this.color = YtgCfg.blue;
        this.fxColor = YtgCfg.frost;
        this.glowColor = YtgCfg.frostGlow;
        this.hp = this.maxHp = 11;
        this.speed = 56;
    }
}

// ══════════════════════════════════════════
// ── Boss: RIESEN-EIS-YETI mit Eishammer ──
// ══════════════════════════════════════════

// Zwei Angriffe, beide mit sichtbarer Vorwarnung, deren Bereich genau der Trefferbereich ist:
//   Hammerschlag  - angesagter Kreis (SPIKE_R) = Kreis der Eisstacheln
//   Eis-Tornado   - angesagte Strasse (2 * TORN_HALF breit) = Strasse des Wirbels
// Phase 2 ab halbe Leben: kuerzere Pausen, zwei Stachel-Felder hintereinander, schnellerer Wirbel.
// Nach grossen Angriffen wird er bei wenig Leben schwindelig (Eiskristalle, kurz wehrlos).
// contactDamage = false: Schaden macht nur, was angesagt ist.
class YtgRiesenyeti extends Enemy {
    constructor(x, y) {
        super(x, y, 88, 80);
        this.hp = 149;
        this.maxHp = 149;
        this.speed = 36;
        this.damage = 2;
        this.isBoss = true;
        this.contactDamage = false;
        this.phasesThroughWalls = false;
        this.blue = true;
        this.shadow = { rx: 40, ry: 13, dy: 41, alpha: 0.32 };
        this.color = YtgCfg.blue;
        this.fxColor = YtgCfg.ice;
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
        // Hammerschlag
        this.spots = [];
        this.swing = 0;
        // Eis-Tornado
        this.lane = null;
        this.tornado = null;
    }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    // Innenraum des Kampfs: im echten Bosskampf der Boss-Raum, sonst eine Flaeche um den Startpunkt
    _arena(world) {
        const r = YtgArt.room(world);
        if (r) return r;
        const hx = this.homeX || this.centerX(), hy = this.homeY || this.centerY();
        return { x: hx - 180, y: hy - 144, w: 360, h: 288 };
    }

    // Wo der Hammer ansetzt (vor seiner Tatze)
    _muzzle() { return { x: this.centerX() + this.face * 28, y: this.centerY() + 4 }; }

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
            this.speed = 48;
            this.bigHits = 0;
            YtgArt.burst(mx, my - 30, [YtgCfg.frost, '#ffffff', YtgCfg.iceMid], 26, 210, 0.7, { kind: 'spark' });
            YtgArt.ring(mx, my, YtgCfg.frostGlow, 112, 0.6, 6);
            YtgArt.shake(8, 0.45);
        }
        const still = this.state === 'intro' || this.state === 'dizzy';
        if (!still) {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 6);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 6);
            const zielstreu = this.state === 'hammerWind' || this.state === 'hammerHit'
                || this.state === 'tornadoWind' || this.state === 'tornadoRun';
            if (!zielstreu && Math.abs(dx) > 12) this.face = dx > 0 ? 1 : -1;
        }
        this.swing = (this.state === 'hammerWind' || this.state === 'hammerHit') ? this._hammerSwing() : 0;
        this.stateT -= dt;
        switch (this.state) {
            case 'intro':
                if (this.stateT <= 0) this._set('walk', 0);
                break;
            case 'walk': this._walk(dt, world, player, dist, dx, dy); break;
            case 'hammerWind':
                if (this.stateT <= 0) { this._slam(world); this._set('hammerHit', 0.34); }
                break;
            case 'hammerHit':
                if (this.stateT <= 0) this._afterBig();
                break;
            case 'tornadoWind':
                if (this.stateT <= 0) this._looseTornado(projectiles);
                break;
            case 'tornadoRun': this._runTornado(dt); break;
            case 'dizzy':
                if (this.stateT <= 0) {
                    this.cool = this.phase === 2 ? 0.45 : 0.8;
                    this._set('walk', 0);
                }
                break;
            default:                // pant
                if (this.stateT <= 0) this._set('walk', 0);
        }
        YtgArt.clampToRoom(this, world);
    }

    // Hammer steht waagerecht ab, solange angesagt wird, und faehrt in der Ausfuehrung nach unten
    _hammerSwing() {
        if (this.state === 'hammerWind') return clamp(this._k() * 0.35, 0, 0.35);
        return 0.35 + clamp(1 - this.stateT / 0.34, 0, 1) * 0.65;
    }

    // ── Bewegung im Raum, dann der naechste grosse Angriff ──
    _walk(dt, world, player, dist, dx, dy) {
        this.moving = !player.dead;
        if (player.dead) { this.step += dt * 1.8; return; }
        this.step += dt * 4.6;
        let vx = 0, vy = 0;
        if (dist > 150) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 86) { vx = -dx / dist; vy = -dy / dist; }
        else { vx = (-dy / dist) * (this.seed > 5 ? 1 : -1); vy = (dx / dist) * (this.seed > 5 ? 1 : -1); }
        Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
        if (this.moving && Math.random() < dt * 5) YtgArt.snowFx(this.centerX() - vx * 28, this.y + this.h - 3, 4);
        this.cool -= dt;
        if (this.cool > 0) return;
        const cyc = this.phase === 2 ? YtgRiesenyeti.CYCLE2 : YtgRiesenyeti.CYCLE1;
        const what = cyc[this.seq % cyc.length];
        this.seq++;
        if (what === 'spike') this._startSpike(world, player);
        else if (what === 'tornado') this._startTornado(world, player);
        else this.cool = this.phase === 2 ? 0.45 : 0.9;       // bewusste Verschnaufpause
    }

    // ── a) Hammerschlag: Eisstacheln aus dem Boden, vorher die Warnflaeche ──
    _startSpike(world, player) {
        const r = this._arena(world);
        const na = YtgArt.nearTarget(player, this.centerX(), this.centerY(), 460);
        const pkt = [];
        const ziel = na ? { x: na.t.x, y: na.t.y } : { x: this.centerX() + this.face * 90, y: this.centerY() };
        pkt.push(this._spikeSpot(r, ziel.x, ziel.y));
        if (this.phase === 2) {
            // zweiter Kreis daneben - und nicht auf dem ersten, sonst liegen zwei Felder
            // uebereinander, obwohl nur einer zu sehen ist
            const grund = Math.atan2(ziel.y - this.centerY(), ziel.x - this.centerX());
            for (const dreh of [0.9, 2.1, -0.9, -2.1, 3.1]) {
                const k = this._spikeSpot(r, pkt[0].x + Math.cos(grund + dreh) * SPIKE_R * 1.8,
                    pkt[0].y + Math.sin(grund + dreh) * SPIKE_R * 1.8);
                if (Math.hypot(k.x - pkt[0].x, k.y - pkt[0].y) >= SPIKE_R * 1.05) { pkt.push(k); break; }
            }
        }
        this.spots = pkt.filter(p => !!p);
        if (!this.spots.length) this.spots = [this._spikeSpot(r, this.centerX() + this.face * 120, this.centerY())];
        if (Math.abs(this.spots[0].x - this.centerX()) > 10) this.face = this.spots[0].x > this.centerX() ? 1 : -1;
        // In Boss-Zeit angesetzt; BOSS_TEMPO (3,45) macht daraus 0,55 s echte Ansage in Phase 1
        // und 0,45 s in Phase 2 - so viel Zeit braucht Mark, um den Kreis von 88 px zu verlassen.
        this._set('hammerWind', this.phase === 2 ? 1.55 : 1.9);
    }

    // Mittelpunkt eines Stachelfelds: ueber dem Ziel, aber so im Raum, dass der ganze
    // angesagte Kreis hineinpasst.
    _spikeSpot(r, x, y) {
        const rr = SPIKE_R;   // der ganze angesagte Kreis muss in den Raum passen
        const drin = (px, py) => ({
            x: clamp(px, r.x + rr, Math.max(r.x + rr, r.x + r.w - rr)),
            y: clamp(py, r.y + rr, Math.max(r.y + rr, r.y + r.h - rr))
        });
        const s = drin(x, y);
        const bx = this.centerX(), by = this.centerY();
        // Direct vor der Tatze des Yeti waere der Schlag nicht ausweichbar. In Randlagen des
        // Raums greift die erste Richtung nicht immer - also der Reihe nach probieren.
        if (Math.hypot(s.x - bx, s.y - by) >= 70) return s;
        for (const k of [[this.face * 120, 0], [-this.face * 120, 0], [0, -120], [0, 120],
                [this.face * 96, -96], [this.face * 96, 96]]) {
            const t = drin(bx + k[0], by + k[1]);
            if (Math.hypot(t.x - bx, t.y - by) >= 70) return t;
        }
        return s;
    }

    _slam(world) {
        YtgArt.shake(9, 0.3);
        for (const s of this.spots) {
            if (typeof Game === 'undefined' || !Game.props) break;
            Game.props.push(new YtgSpikeField(s.x, s.y, SPIKE_R, 2, this.phase === 2 ? 1.6 : 1.9));
            YtgArt.snowFx(s.x, s.y, 12);
        }
        this.spots = [];
    }

    // ── b) Eis-Tornado-Schlag: Wirbel auf einer vorher angesagten Strasse ──
    _startTornado(world, player) {
        const m = this._muzzle();
        const na = YtgArt.nearTarget(player, m.x, m.y, 520);
        const a = na ? Math.atan2(na.t.y - m.y, na.t.x - m.x) : Math.atan2(this.look.y, this.look.x);
        const len = clamp(Kit915.laneLength(this, Math.cos(a), Math.sin(a), world, TORN_MAX), 90, TORN_MAX);
        this.lane = { x: m.x, y: m.y, a, len };
        if (Math.cos(a) > 0.2) this.face = 1; else if (Math.cos(a) < -0.2) this.face = -1;
        this._set('tornadoWind', this.phase === 2 ? 0.66 : 0.88);
    }

    _looseTornado(projectiles) {
        const L = this.lane;
        if (!L) { this._afterBig(); return; }
        const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
        const spd = this.phase === 2 ? TORN_SPD * 1.3 : TORN_SPD;
        if (list) {
            this.tornado = new YtgTornado(L.x + Math.cos(L.a) * 24, L.y + Math.sin(L.a) * 24, L.a, spd, 1,
                Math.max(40, L.len - 24));
            list.push(this.tornado);
        } else this.tornado = null;
        YtgArt.burst(L.x, L.y, [YtgCfg.frost, '#ffffff', YtgCfg.iceMid], 18, 150, 0.6, { kind: 'spark' });
        YtgArt.ring(L.x, L.y, YtgCfg.frostGlow, 52, 0.4, 5);
        YtgArt.shake(6.5, 0.26);
        // Der Wirbel fliegt in echter Zeit, der Zustand in Boss-Zeit (BOSS_TEMPO in js/main.js
        // laesst nur den Boss schneller laufen): so bleibt der Zustand an, bis der Wirbel am
        // Ende der Strasse steht.
        this._set('tornadoRun', Math.max(1.4, ((L.len - 24) / spd) * ytgBossTakt(this) + 0.5));
    }

    // Laeuft, bis der Wirbel das Ende der Strasse erreicht hat (oder die Frist um ist)
    _runTornado(dt) {
        const t = this.tornado;
        if (this.stateT <= 0 || !t || t.dead) {
            this.tornado = null;
            this.lane = null;
            this._afterBig();
        }
    }

    // Nach grossen Angriffen: Verschnaufpause - und bei wenig Leben wird er schwindelig.
    _afterBig() {
        this.bigHits++;
        const low = this.hp <= this.maxHp * 0.35;
        if (low) {
            this._set('dizzy', this.hp <= this.maxHp * 0.2 ? 2.2 : 1.7);
            YtgArt.burst(this.centerX(), this.y + 10, [YtgCfg.frost, '#ffffff'], 12, 100, 0.5, { kind: 'spark' });
            return;
        }
        if (this.phase === 2 && this.bigHits % 2 === 0) {
            this._set('dizzy', 1.3);
            YtgArt.burst(this.centerX(), this.y + 10, [YtgCfg.frost, '#ffffff'], 9, 90, 0.45, { kind: 'spark' });
            return;
        }
        this.cool = this.phase === 2 ? 0.5 : 0.9;
        this._set('pant', this.cool + 0.4);
    }

    // Ansagen am Boden: Stachelkreis und Wirbel-Strasse - immer unter allen Figuren, und in
    // genau der Groesse, die spaeter trifft.
    drawUnder(ctx, camera) {
        if (this.dead) return;
        const st = this.state;
        const k = this._k();
        if (st === 'hammerWind') {
            for (const s of this.spots) {
                const p = camera.worldToScreen(s.x, s.y);
                LateWorldArt.warn(ctx, p.x, p.y, SPIKE_R, k, YtgCfg.warn);
                for (let i = 0; i < 3; i++) {
                    const a = Art.time * 2.2 + (i * TAU) / 3;
                    YtgArt.spike(ctx, p.x + Math.cos(a) * SPIKE_R * 0.55, p.y + Math.sin(a) * SPIKE_R * 0.3,
                        16, 6, 0.25 + 0.35 * k);
                }
            }
            return;
        }
        if (st === 'tornadoWind' || st === 'tornadoRun') {
            const L = this.lane;
            if (!L) return;
            const p = camera.worldToScreen(L.x, L.y);
            LateWorldArt.lane(ctx, p.x, p.y, L.a, L.len, TORN_HALF * 2, st === 'tornadoRun' ? 1 : k,
                st === 'tornadoRun' ? YtgCfg.frostGlow : YtgCfg.warnIce);
            if (st === 'tornadoWind') {
                Art.ring(ctx, p.x, p.y, TORN_HALF * (0.5 + 0.5 * k), YtgCfg.frostGlow, 2.6, 0.55);
                YtgArt.tornado(ctx, p.x, p.y, 26 * k + 8, TORN_R * (0.3 + 0.3 * k), Art.time, this.seed);
            }
        }
    }

    draw(ctx, camera) {
        const pos = camera.worldToScreen(this.x, this.y);
        const cx = pos.x + this.w / 2;
        const foot = pos.y + this.h;
        ctx.save();
        if (this.dead) {
            LateWorldArt.bossDeath(ctx, this, cx, foot - 34);
            ctx.translate(cx, foot);
            this._body(ctx, true);
            ctx.restore();
            return;
        }
        ctx.translate(cx, foot);
        this._body(ctx, false);
        ctx.restore();
    }

    // Riesiger Yeti: dieselbe Figur wie die kleinen, gut zweieinhalbfach, mit Eishammer und
    // Eiszapfen-Krone. Phase 2 mit roten Augen und mehr Reif im Fell.
    _body(ctx, dead) {
        const S = 0.93;
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const p2 = this.phase === 2;
        const k = this._k();
        const dizzy = st === 'dizzy';
        const rest = st === 'pant';
        const intro = st === 'intro';
        const wind = (st === 'hammerWind' || st === 'tornadoWind') ? k : 0;
        const doing = st === 'hammerHit' || st === 'tornadoRun';
        const walk = this.moving && !dizzy && !dead ? Math.sin(this.step * 2) : 0;
        const bob = dead ? -10 : (this.moving ? Math.abs(walk) * 4 : Math.sin(t * 1.6) * 2.4)
            + wind * 11 - (doing ? 7 : 0) - (rest ? 5 : 0);
        const squ = dead ? 0 : (this.moving ? Math.abs(walk) * 0.03 : Math.sin(t * 1.6) * 0.013) + wind * 0.022;
        ctx.save();
        Kit915.scaleAt(ctx, 0, 0, 1 + squ, 1 - squ);
        ctx.scale(this.face * S, S);
        if (p2 && !dead) Art.glow(ctx, 0, -52, 66, YtgCfg.frostGlow, 0.2 * this.angry + 0.07 * Math.sin(t * 6));
        const mood = dead ? 'dead' : dizzy ? 'dizzy'
            : (wind > 0 || doing || intro) ? 'attack'
                : rest ? 'tired' : 'calm';
        const f = YtgArt.figure(ctx, {
            c: { fur: YtgCfg.blue, mid: YtgCfg.blueMid, dark: YtgCfg.blueDark, ink: YtgCfg.blueInk },
            lw: 2.4, t, bob, walk, mood,
            blue: true, crown: true, big: true,
            hammer: true, swing: this.swing,
            arm: wind > 0 || doing ? 1 : 0.15,
            look: { x: this.look.x * this.face, y: this.look.y },
        });
        ctx.restore();
        if (dizzy && !dead) LateWorldArt.dizzy(ctx, 0, f.by * S - 20, 30, 4.8);
        // Phase 2: Reif und Frostbeulen am Fell
        if (p2 && !dead) {
            const prev = ctx.globalAlpha;
            for (let i = 0; i < 4; i++) {
                const q = (t * 0.7 + i / 4) % 1;
                ctx.globalAlpha = prev * (1 - q) * 0.5;
                Art.sparkle(ctx, (-16 + i * 11) * S, (f.by + 26 - q * 22) * S, 2.6 + q * 3, YtgCfg.frost, 0.6);
            }
            ctx.globalAlpha = prev;
        }
    }
}

YtgRiesenyeti.CYCLE1 = ['spike', 'walk', 'tornado', 'walk'];
YtgRiesenyeti.CYCLE2 = ['spike', 'tornado', 'walk', 'spike', 'tornado', 'walk'];
