// ── Welt 63: Perlenpalast (Idee von Leander, 03.11.2026) ──
// Meerjungfrauen mit BUNTEN Flossen (rot, blau, gruen, gelb, pink). Sie schwimmen auf Mark zu,
//   halten mittleren Abstand und haben zwei Angriffe:
//   Schwanzschlag aus der Naehe – die Schwanzflosse holt aus und schlaegt auf eine angesagte
//     Kreisflaeche (Ansage = Treffer), das Wasser spritzt.
//   Blubberblase aus der Ferne – eine Blase fliegt her, umschliesst Mark kurz und laesst ihn
//     langsam treiben (player.slime, wie in Welt 51; keine neue Wirkung).
//   Schluesseltraeger: Meerjungfrau mit SCHWARZER, glaenzender Flosse – etwas zaeher und flinker.
// Boss: MEERESKOENIGIN PERLA – Riesen-Meerjungfrau mit Krone und goldenem Dreizack, 148 LP
//   (die zentrale Hochrechnung in js/main.js macht daraus den Lebensbalken), bleibt im Thronsaal.
//   Dreizack-Wurf: drei goldene Spitzen fliegen faecherfoermig auf Mark und die Freunde; jede Bahn
//     ist als Warnbahn angesagt, ehe die erste fliegt.
//   Mega-Strudel: Wasserwirbel in der Mitte des Saals, zieht Mark und die Freunde an und dreht sie
//     um sich herum – am ausseren Rand ist der Sog schwach, dort entkommt man.
//   Mega-Schwanzschlag: weiter Bogen ueber die ganze Breite, drei Wellen fliegen nach aussen;
//     der Bogen steht als Warnung in der Landschaft, ehe die Schwanzflosse niederrauscht.
//   Phase 2 (halbe LP): schneller, fuenf Dreizackspitzen, groesserer Strudel, fuenf Wellen.
//   Bei wenig Leben wird sie nach den grossen Angriffen schwindelig (Sterne, kurz wehrlos).
// Nur die Wirkungen, die Leander genannt hat: Schaden und die Blase, die langsam macht. Kein Gift,
//   kein Schlaf, keine Betaeubung. Freunde verschwinden nie – ein tödlicher Treffer haut Juri und
//   das Krokodil nur um (knockOut).

const MermaidCfg = {
    skin: '#ffe0cf',           // helles Haut, Perlmutt-Stich
    skinMid: '#f0bda4',
    skinDark: '#c2846c',
    belly: '#fff4e6',
    pearl: '#fdf6ea',          // Perlen an Haar und Krone
    pearlShade: '#cfc0ae',
    gold: '#ffd23f',
    goldMid: '#e0a92a',
    goldDark: '#8a5a00',
    hair: ['#ff6f91', '#ffd23f', '#3fd0c0', '#8a5aff', '#ff8a3d'],
    water: '#3f9af0',          // Wasser der Welt (Passt zum Perlmutt-Blau des Geruests)
    waterLight: '#a8dcff',
    waterDeep: '#1a5ac0',
    foam: '#eaf8ff',
    black: '#2c2140',          // Schluesseltraeger: schwarze, glaenzende Flosse
    blackMid: '#1b1230',
    blackSheen: '#a08fd0',
    warn: '#ff5a3d',
    warnBubble: '#7fdcff',
    warnWhirl: '#3f9af0',
};

// Die fuenf bunten Flossen, die Leander genannt hat
const MERMAID_FINS = [
    { fin: '#ff5a5a', mid: '#d93a44', light: '#ffb6b2' },      // rot
    { fin: '#4aa8ff', mid: '#2a72cc', light: '#bce2ff' },      // blau
    { fin: '#3fd08a', mid: '#1f9c63', light: '#b8f6d6' },      // gruen
    { fin: '#ffd23f', mid: '#d99f10', light: '#fff2b4' },      // gelb
    { fin: '#ff7ad0', mid: '#cf439c', light: '#ffd4f0' },      // pink
];
// Schluesseltraeger: schwarz und glaenzend
const MERMAID_KEY_FIN = { fin: MermaidCfg.black, mid: MermaidCfg.blackMid, light: MermaidCfg.blackSheen };

// Hoechstens so viele Blasen und Spitzen gleichzeitig unterwegs
const BUBBLE_CAP = 34;
const TRIDENT_CAP = 26;

// Punkt auf einer quadratischen Bezier-Kurve (eigener Name, damit keine andere Weltdatei gemeint ist)
function mermaidQp(a, b, c, t) {
    const u = 1 - t;
    return u * u * a + 2 * u * t * b + t * t * c;
}

const MermaidArt = {
    // Schaden an Mark ueber die Engine (Wackeln, Ton, roter Rand); ohne Engine (Galerie) direkt.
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

    // Begleiter treffen: nie verschwinden lassen, ein tödlicher Treffer haut nur um.
    hitCompanion(c, amount) {
        if (c.hp - amount <= 0) c.knockOut(7);
        else c.takeDamage(amount);
        this.burst(c.x + (c.w || 20) / 2, c.y + (c.h || 20) / 2, [MermaidCfg.waterDeep, '#ffffff'], 9, 130, 0.42, { kind: 'star' });
    },

    // Innenraum des Boss-Raums (nur im echten Bosskampf), sonst null.
    room(world) {
        if (typeof Game === 'undefined' || !Game.bossActive || typeof Game._bossRoomRect !== 'function') return null;
        return Game._bossRoomRect();
    },

    // Figur in den Boss-Raum zwingen (Bosse verlassen den Thronsaal nie).
    clampToRoom(e, world) {
        const r = this.room(world);
        if (!r) return;
        e.x = clamp(e.x, r.x + 2, r.x + r.w - e.w - 2);
        e.y = clamp(e.y, r.y + 2, r.y + r.h - e.h - 2);
    },

    // Freier Punkt in der Welt (fuers Ziel einer Blase oder des Strudels)?
    free(world, x, y, r) {
        if (!world || !world.collideRect) return true;
        return world.collideRect({ x: x - r, y: y - r, w: r * 2, h: r * 2 }).length === 0;
    },

    // Alle treffbaren Ziele (Mark zuerst, dann die Freunde)
    targets(player) {
        const out = [];
        const p = player || (typeof Game !== 'undefined' ? Game.player : null);
        if (p && !p.dead) {
            out.push({ ref: p, x: p.x + p.w / 2, y: p.y + p.h / 2, w: p.w, h: p.h, isPlayer: true });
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

    // Flächenschaden: trifft Mark und die Freunde innerhalb von R, jeder hoechstens einmal (hit-Liste).
    // foam = Sekunden Blasen-Schleim fuer jeden Getroffenen (0 = nur Schaden, wie beim Schwanzschlag).
    areaHit(x, y, R, amount, force, hit, foam) {
        const player = typeof Game !== 'undefined' ? Game.player : null;
        let getroffen = 0;
        for (const t of this.targets(player)) {
            if (hit && hit.indexOf(t.ref) >= 0) continue;
            if (t.ref.dead || t.ref.koTimer > 0) continue;
            if (Math.hypot(t.x - x, t.y - y) > R + Math.max(t.w, t.h) / 2) continue;
            if (hit) hit.push(t.ref);
            getroffen++;
            if (t.isPlayer) {
                this.hurt(t.ref, amount, Math.atan2(t.y - y, t.x - x), force);
                if (foam && typeof t.ref.slime === 'function') t.ref.slime(foam);
            } else {
                if (foam && typeof t.ref.slime === 'function') t.ref.slime(foam);
                this.hitCompanion(t.ref, amount);
            }
        }
        return getroffen;
    },

    // Wasser-Spritzer dort, wo die Schwanzflosse einschlaegt
    splashFx(x, y, R) {
        this.burst(x, y, [MermaidCfg.waterLight, MermaidCfg.foam, '#ffffff'], 12, 165, 0.42, { kind: 'spark' });
        this.burst(x, y, 'rgba(120,200,255,0.8)', 6, 70, 0.6, { kind: 'bubble', size: 4 });
        this.ring(x, y, MermaidCfg.waterLight, R, 0.26, 3.4);
    },

    // Blase platzt
    bubbleFx(x, y) {
        this.burst(x, y, [MermaidCfg.foam, MermaidCfg.waterLight, '#ffffff'], 8, 105, 0.4, { kind: 'bubble', size: 3.4 });
        this.ring(x, y, MermaidCfg.warnBubble, 14, 0.22, 2.2);
    },

    // ── Ganze Figur: von vorn, klar erkennbar ──
    // Fusspunkt ist (0, 0), die Figur wachst nach oben ueber den Kasten hinaus (wie beim Skorpion).
    // p = { c, lw, t, bob, seed, sway, mood, look, arm, hair: {flow}, crown, trident: {ang, held},
    //       fins: {fin, mid, light}, tailLift, slap }
    figure(ctx, p) {
        const c = p.c, lw = p.lw, t = p.t, f = p.fins;
        const seed = p.seed || 0;
        const bob = p.bob || 0;
        const hip = -17 + bob, chest = -27 + bob, head = -35.5 + bob;
        const sway = p.sway || 0;
        const lift = p.tailLift || 0;              // 0..1: Schwanz hebt sich (Ausholen)
        const mood = p.mood, look = p.look || { x: 0, y: 0 };

        // ── Schwanzflosse (hinten, gross und bunt – daran erkennt das Kind die Farbe) ──
        this._tailFin(ctx, f, lw, hip, sway, lift, t, seed);

        // ── Schwanz: vier Segmente auf einem Bogen von der Huefte zur Flossenspitze ──
        const tipX = sway * 2.2 - lift * 5.5;
        const tipY = -2.4 - lift * 9;
        for (let i = 1; i <= 4; i++) {
            const u = i / 4.4;
            const x = mermaidQp(0, sway * 1.6 - lift * 4, tipX, u);
            const y = mermaidQp(hip, hip + 7 - lift * 2, tipY, u);
            const r = 6.3 - i * 1.05;
            Art.body(ctx, x, y, r, r * 0.95, i % 2 ? f.fin : f.mid, { lineWidth: lw, glossy: i < 3 });
            if (i <= 2) {
                // helle Schuppenboegen
                ctx.strokeStyle = Art.alpha(f.light, 0.5);
                ctx.lineWidth = lw * 0.75;
                ctx.beginPath();
                ctx.arc(x, y - r * 0.2, r * 0.72, 0.25 * Math.PI, 0.8 * Math.PI);
                ctx.stroke();
            }
        }

        // ── Oberkoerper ──
        Art.shape(ctx, g => {
            g.moveTo(-6.2, hip + 1.4);
            g.bezierCurveTo(-7.6, chest + 4.6, -7, chest - 1.2, -4.6, chest - 3.4);
            g.bezierCurveTo(-1.6, chest - 5.4, 1.6, chest - 5.4, 4.6, chest - 3.4);
            g.bezierCurveTo(7, chest - 1.2, 7.6, chest + 4.6, 6.2, hip + 1.4);
            g.bezierCurveTo(3.4, hip + 4.2, -3.4, hip + 4.2, -6.2, hip + 1.4);
            g.closePath();
        }, { x: -7.6, y: chest - 5.4, w: 15.2, h: hip - chest + 9.6 }, c.skin, { glossy: true, lineWidth: lw });
        // heller Bauch
        ctx.fillStyle = Art.alpha(c.belly, 0.6);
        ctx.beginPath();
        ctx.ellipse(0, hip - 3.4, 4.2, 3.4, 0, 0, TAU);
        ctx.fill();
        // Perlen-Kettchen an der Huefte
        ctx.fillStyle = c.pearl;
        for (let i = -2; i <= 2; i++) {
            ctx.beginPath();
            ctx.arc(i * 2.5, hip + 0.6 - Math.abs(i) * 0.5, 1.05, 0, TAU);
            ctx.fill();
        }

        // ── Muschel-Oberteil (zwei kleine Muscheln) ──
        for (const s of [-1, 1]) {
            const bx = s * 3.1, by = chest - 0.4;
            Art.shape(ctx, g => {
                g.moveTo(bx, by + 2.4);
                g.bezierCurveTo(bx + s * 3.2, by + 0.6, bx + s * 2.4, by - 2.6, bx, by - 1.9);
                g.bezierCurveTo(bx - s * 2.4, by - 2.6, bx - s * 3.2, by + 0.6, bx, by + 2.4);
                g.closePath();
            }, { x: bx - 3.2, y: by - 2.6, w: 6.4, h: 5 }, f.light, { glossy: true, lineWidth: lw * 0.9 });
            ctx.strokeStyle = Art.alpha(f.mid, 0.65);
            ctx.lineWidth = lw * 0.55;
            for (const k of [-1, 0, 1]) {
                ctx.beginPath();
                ctx.moveTo(bx, by + 2.1);
                ctx.lineTo(bx + k * 1.5, by - 1.6);
                ctx.stroke();
            }
        }

        // ── Arme ──
        const arm = p.arm || 'swim';
        for (const s of [-1, 1]) {
            const sh = { x: s * 5.8, y: chest - 1.6 };
            let hand, elbow;
            if (arm === 'raise') {                    // Ausholen / Dreizack heben
                elbow = { x: s * 9.4, y: chest - 5.6 };
                hand = { x: s * 11.2, y: chest - 12 - lift * 3 };
            } else if (arm === 'slam') {              // Schwanzschlag: Arme weit von sich
                elbow = { x: s * 10.6, y: chest - 3.4 };
                hand = { x: s * 15, y: chest + 1.4 };
            } else if (arm === 'bubble') {            // Haende vor der Brust: Blase_formen
                elbow = { x: s * 7.4, y: chest + 1.4 };
                hand = { x: s * 2.4, y: chest + 4.2 };
            } else if (arm === 'dizzy') {
                elbow = { x: s * 9, y: chest + 2.2 };
                hand = { x: s * 11.4 + Math.sin(t * 5 + s) * 1.4, y: chest - 3.2 };
            } else {                                  // schwimmen
                const w = Math.sin(t * 2.4 + seed + (s > 0 ? 0 : 1.6)) * 1.8;
                elbow = { x: s * 8.8, y: chest + 1.6 + w * 0.5 };
                hand = { x: s * 10.6, y: chest + 6.4 + w };
            }
            Art.limb(ctx, sh.x, sh.y, elbow.x, elbow.y, 2.5, c.skin, { lineWidth: lw });
            Art.limb(ctx, elbow.x, elbow.y, hand.x, hand.y, 2.2, c.skin, { lineWidth: lw });
            Art.body(ctx, hand.x, hand.y, 1.7, 1.6, c.skinMid, { lineWidth: lw * 0.8, highlight: false });
            if (arm === 'bubble' && p.bubbleCharge > 0) {
                Art.glow(ctx, 0, chest + 4.4, 13 * p.bubbleCharge, MermaidCfg.warnBubble, 0.35 + 0.4 * p.bubbleCharge);
            }
        }

        // ── Kopf ──
        // Haar hinten (vor dem Kopf, faellt bis auf die Schultern)
        const hf = p.hair ? p.hair.flow : 0;
        const hairCol = c.hair;
        Art.shape(ctx, g => {
            g.moveTo(-8.4, head - 1.2);
            g.bezierCurveTo(-9.6 - hf * 2, head - 9, 9.6 + hf * 2, head - 9, 8.4, head - 1.2);
            g.bezierCurveTo(11 + hf * 2.4, head + 6 + hf * 2, 9.4, chest + 3.4, 5.6, chest + 4.6);
            g.bezierCurveTo(7, chest - 1.6, 6.4, chest - 4.4, 4.2, chest - 5.4);
            g.lineTo(-4.2, chest - 5.4);
            g.bezierCurveTo(-6.4, chest - 4.4, -7, chest - 1.6, -5.6, chest + 4.6);
            g.bezierCurveTo(-9.4, chest + 3.4, -11 - hf * 2.4, head + 6 + hf * 2, -8.4, head - 1.2);
            g.closePath();
        }, { x: -11.4 - hf * 2.4, y: head - 9, w: 22.8 + hf * 4.8, h: chest - head + 14 }, hairCol, { lineWidth: lw });
        // Kopf
        Art.body(ctx, 0, head, 6.4, 6.2, c.skin, { glossy: true, lineWidth: lw });
        // Pony
        Art.shape(ctx, g => {
            g.moveTo(-6.3, head - 1.6);
            g.bezierCurveTo(-7, head - 7.2, 7, head - 7.2, 6.3, head - 1.6);
            g.bezierCurveTo(4.6, head - 3.8, 2.6, head - 2.2, 0.4, head - 3.4);
            g.bezierCurveTo(-1.8, head - 4.6, -4, head - 2.6, -6.3, head - 1.6);
            g.closePath();
        }, { x: -7, y: head - 7.2, w: 14, h: 6 }, Art.dark(hairCol, 0.12), { lineWidth: lw * 0.9 });
        // Perlenband im Haar
        ctx.fillStyle = c.pearl;
        for (let i = -1; i <= 1; i++) {
            ctx.beginPath();
            ctx.arc(i * 3.1 - 0.6, head - 5.4 + Math.abs(i) * 0.5, 1.15, 0, TAU);
            ctx.fill();
        }

        // ── Gesicht ──
        const ey = head + 0.9;
        if (mood === 'dead') {
            LateWorldArt.xEyes(ctx, 0, ey, 1.7, 2.7);
        } else {
            for (const s of [-1, 1]) {
                Art.eye(ctx, s * 2.7, ey, 1.95, { x: look.x, y: look.y }, {
                    angry: mood === 'angry' || mood === 'open',
                    side: s < 0 ? 'left' : 'right',
                    iris: MermaidCfg.waterDeep,
                    open: mood === 'tired' || mood === 'dizzy' ? 0.45 : 1,
                });
            }
        }
        if (mood === 'dizzy') LateWorldArt.dizzy(ctx, 0, head - 8.4, 9, 2.6);
        Art.mouth(ctx, 0, head + 4.1, 3.4,
            mood === 'open' ? 'open' : mood === 'tired' || mood === 'dizzy' ? 'o' : mood === 'angry' ? 'angry' : 'smile',
            { color: MermaidCfg.skinDark });
        if (mood !== 'dead') Art.blush(ctx, 0, head + 3.1, 1.5, 4.2, '#ff8fae');

        // ── Krone (nur die Koenigin) ──
        if (p.crown) this._crown(ctx, c, lw, head);

        // ── Dreizack (nur die Koenigin, in der rechten Hand) ──
        if (p.trident) this._trident(ctx, c, lw, chest, arm, p.trident);

        return { head, chest, hip, tipX, tipY, handY: chest - 12 };
    },

    // Die grosse Schwanzflosse: drei Lappen, die bei jedem Bild leicht wedeln.
    _tailFin(ctx, f, lw, hip, sway, lift, t, seed) {
        const bx = sway * 2.2 - lift * 5.5;
        const by = -2.4 - lift * 9;
        const spread = 1 + lift * 0.35;
        const flap = Math.sin(t * 3.2 + seed) * 0.16;
        const lobes = [
            { a: Math.PI * 0.5 + 0.62 + flap, len: 15.5 * spread, w: 6.6 },
            { a: Math.PI * 0.5 - flap * 0.6, len: 18.5 * spread, w: 5.6 },
            { a: Math.PI * 0.5 - 0.62 - flap, len: 15.5 * spread, w: 6.6 },
        ];
        for (let i = 0; i < lobes.length; i++) {
            const o = lobes[i];
            const ex = bx + Math.cos(o.a) * o.len, ey = by + Math.sin(o.a) * o.len;
            const mx = bx + Math.cos(o.a) * o.len * 0.55, my = by + Math.sin(o.a) * o.len * 0.55;
            const nx = -Math.sin(o.a), ny = Math.cos(o.a);
            Art.shape(ctx, g => {
                g.moveTo(bx - nx * 2.6, by - ny * 2.6);
                g.quadraticCurveTo(mx + nx * o.w, my + ny * o.w, ex, ey);
                g.quadraticCurveTo(mx - nx * o.w * 0.5, my - ny * o.w * 0.5, bx + nx * 2.6, by + ny * 2.6);
                g.closePath();
            }, { x: Math.min(bx, ex) - o.w, y: Math.min(by, ey) - o.w, w: Math.abs(ex - bx) + o.w * 2, h: Math.abs(ey - by) + o.w * 2 },
                i === 1 ? f.light : f.fin, { lineWidth: lw, glossy: i === 1 });
            // Streifen in der Flosse
            ctx.strokeStyle = Art.alpha(f.mid, 0.55);
            ctx.lineWidth = lw * 0.6;
            for (const k of [-1, 0, 1]) {
                ctx.beginPath();
                ctx.moveTo(bx, by);
                ctx.lineTo(mx + nx * o.w * 0.6 * k, my + ny * o.w * 0.6 * k);
                ctx.stroke();
            }
        }
    },

    // Goldene Krone mit Perlen
    _crown(ctx, c, lw, head) {
        const y = head - 6.6;
        Art.shape(ctx, g => {
            g.moveTo(-6, y + 2.4);
            g.lineTo(-6.6, y - 3.4);
            g.lineTo(-3, y - 0.4);
            g.lineTo(0, y - 5);
            g.lineTo(3, y - 0.4);
            g.lineTo(6.6, y - 3.4);
            g.lineTo(6, y + 2.4);
            g.closePath();
        }, { x: -6.6, y: y - 5, w: 13.2, h: 7.4 }, c.gold, { glossy: true, lineWidth: lw });
        ctx.fillStyle = c.pearl;
        for (const s of [-1, 0, 1]) {
            ctx.beginPath();
            ctx.arc(s * 3.4, y - 4.2 + Math.abs(s) * 1.2, 1.3, 0, TAU);
            ctx.fill();
        }
        Art.glow(ctx, 0, y - 1.6, 16, c.gold, 0.3);
    },

    // Goldener Dreizack: Schaft mit drei Zinken. ang = Neigung, held = false nach dem Wurf.
    _trident(ctx, c, lw, chest, arm, o) {
        const hx = 11.2, hy = chest - 12;
        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(o.ang || 0);
        const L = 26;
        Art.limb(ctx, 0, 6, 0, -L, 2.6, c.goldMid, { lineWidth: lw });
        for (const s of [-1, 0, 1]) {
            const px = s * 4.4;
            Art.shape(ctx, g => {
                g.moveTo(px - 1.5, -L + 3.6);
                g.lineTo(px, -L - (s === 0 ? 9.4 : 7.4));
                g.lineTo(px + 1.5, -L + 3.6);
                g.closePath();
            }, { x: px - 1.6, y: -L - 9.4, w: 3.2, h: 13 }, c.gold, { lineWidth: lw * 0.9 });
        }
        Art.shape(ctx, g => {
            g.moveTo(-5.6, -L + 4.6);
            g.quadraticCurveTo(0, -L + 0.6, 5.6, -L + 4.6);
            g.quadraticCurveTo(0, -L + 7.4, -5.6, -L + 4.6);
            g.closePath();
        }, { x: -5.6, y: -L + 0.6, w: 11.2, h: 6.8 }, c.gold, { lineWidth: lw });
        if (o.glow) Art.glow(ctx, 0, -L - 5, 20, c.gold, 0.35 + 0.45 * o.glow);
        ctx.restore();
    },

    // Blubberblase (Geschoß und Sammel-Optik): durchscheinende Kugel mit Glanz und kleinem Wirbel.
    bubble(ctx, x, y, r, t, seed) {
        Art.glow(ctx, x, y, r * 2.5, MermaidCfg.warnBubble, 0.45);
        ctx.fillStyle = Art.alpha(MermaidCfg.waterLight, 0.3);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = Art.alpha(MermaidCfg.foam, 0.9);
        ctx.lineWidth = 1.5;
        ctx.stroke();
        Art.shine(ctx, x - r * 0.34, y - r * 0.4, r * 0.3, r * 0.2, -0.6, 0.8);
        ctx.strokeStyle = Art.alpha('#ffffff', 0.55);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let i = 0; i <= 12; i++) {
            const a = t * 4 + (seed || 0) + i * 0.5;
            const rr = r * (0.2 + i * 0.05);
            const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.8;
            if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
        }
        ctx.stroke();
    },

    // Goldene Dreizackspitze (fliegend)
    spike(ctx, x, y, ang, r, t, glow) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);
        Art.shape(ctx, g => {
            g.moveTo(r * 1.9, 0);
            g.quadraticCurveTo(r * 0.2, -r * 0.55, -r * 1.2, -r * 0.32);
            g.lineTo(-r * 0.7, 0);
            g.lineTo(-r * 1.2, r * 0.32);
            g.quadraticCurveTo(r * 0.2, r * 0.55, r * 1.9, 0);
            g.closePath();
        }, { x: -r * 1.2, y: -r * 0.6, w: r * 3.1, h: r * 1.2 }, MermaidCfg.gold, { glossy: true, lineWidth: 1.3 });
        Art.shine(ctx, r * 0.2, -r * 0.22, r * 0.5, r * 0.16, -0.2, 0.7);
        ctx.restore();
        if (glow) Art.glow(ctx, x, y, r * 3, MermaidCfg.gold, 0.35 + 0.25 * Math.sin(t * 12));
    },

    // Wasserwelle der Mega-Schwanzschlags (fliegt nach aussen)
    wave(ctx, x, y, ang, r, k, t) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);
        const prev = ctx.globalAlpha;
        // Kamm: halbmondförmige Wassermasse
        ctx.fillStyle = Art.alpha(MermaidCfg.water, 0.85);
        ctx.beginPath();
        ctx.moveTo(-r * 0.5, -r * 1.5);
        ctx.quadraticCurveTo(r * 1.15, -r * 0.2, r * 0.2, r * 1.5);
        ctx.quadraticCurveTo(-r * 0.9, r * 0.2, -r * 0.5, -r * 1.5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = Art.alpha(MermaidCfg.foam, 0.95);
        ctx.lineWidth = 2.2;
        ctx.stroke();
        // weisser Schaum vorn
        ctx.globalAlpha = prev * (0.6 + 0.3 * Math.sin(t * 14));
        ctx.fillStyle = MermaidCfg.foam;
        for (const s of [-1, 0, 1]) {
            ctx.beginPath();
            ctx.arc(r * 0.55, s * r * 0.85, r * 0.3 * (1 - Math.abs(s) * 0.22), 0, TAU);
            ctx.fill();
        }
        ctx.globalAlpha = prev;
        ctx.restore();
        Art.glow(ctx, x, y, r * 2.4, MermaidCfg.waterLight, 0.3 * k);
    },

    // Der Wirbel: drehende Wasserbögen um einen Mittelpunkt
    whirl(ctx, x, y, R, k, t, grab) {
        const prev = ctx.globalAlpha;
        Art.glow(ctx, x, y, R * 1.1, MermaidCfg.waterDeep, 0.35 * k);
        ctx.globalAlpha = prev * 0.5;
        ctx.fillStyle = Art.alpha(MermaidCfg.waterDeep, 0.55);
        ctx.beginPath();
        ctx.arc(x, y, R * 0.92, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = prev;
        for (let ring = 0; ring < 4; ring++) {
            const rr = R * (0.28 + ring * 0.22);
            const a0 = t * (5.5 - ring) + ring * 1.3;
            ctx.strokeStyle = ring % 2 ? MermaidCfg.foam : MermaidCfg.waterLight;
            ctx.lineWidth = 3.4 - ring * 0.5;
            ctx.lineCap = 'round';
            ctx.globalAlpha = prev * (0.8 - ring * 0.13) * k;
            for (let i = 0; i < 3; i++) {
                const s = a0 + (i * TAU) / 3;
                ctx.beginPath();
                ctx.arc(x, y, rr, s, s + 1.5);
                ctx.stroke();
            }
        }
        ctx.globalAlpha = prev;
        // dunkler Kern
        ctx.fillStyle = Art.alpha('#062438', 0.6);
        ctx.beginPath();
        ctx.arc(x, y, R * 0.2, 0, TAU);
        ctx.fill();
        if (grab) {
            // gedreht wird hier: Pfeilbogen um das gefangene Ziel
            ctx.strokeStyle = MermaidCfg.foam;
            ctx.lineWidth = 2.4;
            ctx.globalAlpha = prev * 0.9;
            for (let i = 0; i < 3; i++) {
                const s = t * 7 + (i * TAU) / 3;
                ctx.beginPath();
                ctx.arc(x, y, 16, s, s + 1.1);
                ctx.stroke();
            }
            ctx.globalAlpha = prev;
        }
    },
};

// ══════════════════════════════════════════
// ── Blubberblase (Geschoß der Meerjungfrauen) ──
// ══════════════════════════════════════════

// Fliegt geradeaus zur Zielperson und umschliesst sie kurz: Getroffene treiben eine Weile nur mit
// etwa 20 % Tempo weiter (player.slime / slime der Freunde, wie in Welt 51 – keine neue Wirkung).
// An der Wand oder nach Ablauf platzt die Blase folgenlos.
class BubbleShot extends Projectile {
    constructor(x, y, angle, speed, foamSec, damage) {
        const sp = speed || 126;
        super(x, y, Math.cos(angle) * sp, Math.sin(angle) * sp, damage || 1, 'enemy', 90);
        this.radius = 10;
        this.lifetime = 3.2;
        this.foamSec = foamSec || 3;
        this.seed = Math.random() * 10;
        this.angle = angle;
    }

    update(dt, world) {
        super.update(dt, world);
        if (this.dead) { this._pop(); return; }
        const player = typeof Game !== 'undefined' ? Game.player : null;
        if (player && !player.dead && !player.dodging) {
            const cx = player.x + player.w / 2, cy = player.y + player.h / 2;
            if (Math.hypot(this.x - cx, this.y - cy) < this.radius + player.w / 2) {
                MermaidArt.hurt(player, this.damage, Math.atan2(this.vy, this.vx), 70);
                if (typeof player.slime === 'function') player.slime(this.foamSec);
                this._pop();
                this.dead = true;
                return;
            }
        }
        for (const c of MermaidArt.companions()) {
            const w = c.w || 20, h = c.h || 20;
            if (Math.hypot(this.x - (c.x + w / 2), this.y - (c.y + h / 2)) >= this.radius + Math.max(w, h) / 2) continue;
            if (typeof c.slime === 'function') c.slime(this.foamSec);
            MermaidArt.hitCompanion(c, this.damage);
            this._pop();
            this.dead = true;
            return;
        }
        if (typeof FX !== 'undefined' && Math.random() < dt * 16) {
            FX.burst(this.x, this.y - 4, [MermaidCfg.foam], 1, 14, 0.5, { kind: 'bubble', size: 2.6 });
        }
    }

    _pop() {
        MermaidArt.bubbleFx(this.x, this.y);
    }

    draw(ctx, camera) {
        const p = camera.worldToScreen(this.x, this.y);
        const t = Art.time + this.seed;
        MermaidArt.bubble(ctx, p.x, p.y + Math.sin(t * 6) * 1.4, this.radius * (0.9 + 0.06 * Math.sin(t * 7)), t, this.seed);
    }
}

// ══════════════════════════════════════════
// ── Dreizackspitze (Geschoß der Meereskönigin) ──
// ══════════════════════════════════════════

// Fliegt genau die Bahn, die vorher als Warnbahn zu sehen war. Trifft Mark über die Engine
// (Besitzer 'enemy'), Freunde werden im eigenen update getroffen – ohne jeden Zusatz-Zustand.
class TridentSpike extends Projectile {
    constructor(x, y, angle, speed, damage, reach) {
        const sp = speed || 208;
        super(x, y, Math.cos(angle) * sp, Math.sin(angle) * sp, damage || 1, 'enemy', 130);
        this.radius = 8;
        this.reach = reach || 250;
        this.lifetime = Math.max(0.2, this.reach / sp);   // Flug endet auf der angesagten Bahn
        this.seed = Math.random() * 10;
        this.angle = angle;
    }

    update(dt, world) {
        super.update(dt, world);
        if (this.dead) return;
        for (const c of MermaidArt.companions()) {
            const w = c.w || 20, h = c.h || 20;
            if (Math.hypot(this.x - (c.x + w / 2), this.y - (c.y + h / 2)) >= this.radius + Math.max(w, h) / 2) continue;
            MermaidArt.hitCompanion(c, this.damage);
            this.dead = true;
            return;
        }
        if (typeof FX !== 'undefined' && Math.random() < dt * 20) {
            FX.burst(this.x, this.y, [MermaidCfg.gold, MermaidCfg.foam], 1, 20, 0.3, { kind: 'spark' });
        }
    }

    draw(ctx, camera) {
        const p = camera.worldToScreen(this.x, this.y);
        MermaidArt.spike(ctx, p.x, p.y, this.angle + Math.sin(Art.time * 9 + this.seed) * 0.12, this.radius * 0.95,
            Art.time + this.seed, true);
    }
}

// ══════════════════════════════════════════
// ── Wasserwelle des Mega-Schwanzschlags ──
// ══════════════════════════════════════════

// Wandert über die angesagte Bahn und trifft jeden genau einmal (gemeinsame hit-Liste der drei
// Wellen eines Schlags). Besitzer 'lobber': die Engine lässt sie Mark nicht von selbst treffen.
class WaterWave extends Projectile {
    constructor(x, y, angle, reach, hit, damage) {
        const sp = 250;
        super(x, y, Math.cos(angle) * sp, Math.sin(angle) * sp, damage || 2, 'lobber', 210);
        this.radius = 24;
        this.reach = reach || 210;
        this.travelled = 0;
        this.hit = hit || [];
        this.seed = Math.random() * 10;
        this.angle = angle;
        this.lifetime = this.reach / sp + 0.35;
    }

    update(dt, world) {
        this.age += dt;
        this.lifetime -= dt;
        this.travelled += Math.hypot(this.vx, this.vy) * dt;
        if (world && world.isWall && world.isWall(this.x, this.y)) { this._burst(); this.dead = true; return; }
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        if (this.travelled >= this.reach) { this._burst(); this.dead = true; return; }
        MermaidArt.areaHit(this.x, this.y, this.radius, this.damage, 240, this.hit, 0);
        if (typeof FX !== 'undefined' && Math.random() < dt * 26) {
            FX.burst(this.x, this.y, [MermaidCfg.foam, MermaidCfg.waterLight], 1, 40, 0.4, { kind: 'bubble', size: 3 });
        }
    }

    _burst() {
        MermaidArt.splashFx(this.x, this.y, 20);
    }

    draw(ctx, camera) {
        const p = camera.worldToScreen(this.x, this.y);
        const k = clamp(1 - this.travelled / this.reach, 0, 1);
        MermaidArt.wave(ctx, p.x, p.y, this.angle, this.radius * (0.8 + k * 0.35), k, Art.time + this.seed);
    }
}

// ══════════════════════════════════════════
// ── Mega-Strudel (Angriff der Meereskönigin) ──
// ══════════════════════════════════════════

// Steht still und saugt: innerhalb von R zieht er Mark und die Freunde zur Mitte und trägt sie
// seitlich um sich herum – weit aussen ist der Zug kaum zu spüren, dort entkommt man. Erreicht
// jemand den Kern, kostet das ein Herz (danach kurze Schonfrist für dieselbe Person).
// Besitzer 'lobber': die Engine rechnet ihn nicht als normales Gegnergeschoss.
class MegaWhirlpool extends Projectile {
    constructor(x, y, R, life, pull, damage) {
        super(x, y, 0, 0, damage || 1, 'lobber', 0);
        this.R = R || 132;
        this.radius = this.R;
        this.lifetime = life || 3.1;
        this.lifeFull = this.lifetime;
        this.pull = pull || 120;
        this.seed = Math.random() * 10;
        this.grabbed = [];               // [{ref, cool}] Schonfrist je Person
        this.coreR = 30;
        this.unterFiguren = false;       // die Koenigin zieht den Wirbel unter die Figuren
        this.ownerBoss = null;           // die Koenigin selbst – mit ihr ist der Wirbel weg
    }

    _coolFor(ref) {
        for (const o of this.grabbed) if (o.ref === ref) return o;
        const o = { ref, cool: 0 };
        this.grabbed.push(o);
        return o;
    }

    update(dt, world) {
        this.age += dt;
        this.lifetime -= dt;
        // Die Koenigin ist tot -> der Wirbel endet selbst, sonst saugt ein unsichtbarer Wirbel weiter
        if (this.ownerBoss && this.ownerBoss.dead) { this.unterFiguren = false; this.lifetime = 0; }
        if (this.lifetime <= 0) { this.unterFiguren = false; this._end(); this.dead = true; return; }
        const player = typeof Game !== 'undefined' ? Game.player : null;
        for (const t of MermaidArt.targets(player)) {
            for (const o of this.grabbed) if (o.ref === t.ref && o.cool > 0) o.cool -= dt;
            if (t.ref.dead || t.ref.koTimer > 0) continue;
            if (t.isPlayer && (t.ref.dodging || t.ref.sleepTimer > 0)) continue;
            const dx = this.x - t.x, dy = this.y - t.y;
            const d = Math.hypot(dx, dy);
            if (d > this.R || d < 0.001) continue;
            const grip = 1 - d / this.R;                  // am Rand kaum, in der Mitte voll
            const nx = dx / d, ny = dy / d;
            // zur Mitte und seitlich mitgenommen – das ist das Drehen im Wirbel
            const px = (nx * this.pull * grip - ny * this.pull * 0.75 * grip) * dt;
            const py = (ny * this.pull * grip + nx * this.pull * 0.75 * grip) * dt;
            if (typeof moveWithCollision === 'function') moveWithCollision(t.ref, px, py, world);
            else { t.ref.x += px; t.ref.y += py; }
            if (d < this.coreR) {
                const o = this._coolFor(t.ref);
                if (o.cool <= 0) {
                    o.cool = 1.4;
                    if (t.isPlayer) MermaidArt.hurt(t.ref, this.damage, Math.atan2(-dy, -dx), 0);
                    else MermaidArt.hitCompanion(t.ref, this.damage);
                    MermaidArt.splashFx(this.x, this.y, this.coreR);
                    MermaidArt.shake(3.2, 0.12);
                }
            }
            if (typeof FX !== 'undefined' && Math.random() < dt * 10 * grip) {
                FX.burst(t.x, t.y, [MermaidCfg.waterLight, MermaidCfg.foam], 1, 30, 0.5, { kind: 'bubble', size: 3 });
            }
        }
        if (typeof FX !== 'undefined' && Math.random() < dt * 14) {
            const a = Math.random() * TAU, rr = this.R * (0.5 + Math.random() * 0.5);
            FX.burst(this.x + Math.cos(a) * rr, this.y + Math.sin(a) * rr, [MermaidCfg.waterLight], 1, 26, 0.5, { kind: 'bubble', size: 3 });
        }
    }

    _end() {
        MermaidArt.splashFx(this.x, this.y, this.R * 0.6);
        MermaidArt.ring(this.x, this.y, MermaidCfg.foam, this.R * 0.8, 0.34, 5);
    }

    // main.js zeichnet Geschosse ueber den Figuren; die Koenigin ruft drawUnder() frueher auf,
    // damit der Wirbel hinter dem liegt, den er dreht (und Mark darin noch sieht).
    drawUnder(ctx, camera) { this.draw(ctx, camera); }

    draw(ctx, camera) {
        if (this.unterFiguren) return;
        const p = camera.worldToScreen(this.x, this.y);
        const k = clamp(1 - this.lifetime / this.lifeFull, 0, 1);
        let grabbed = false;
        for (const o of this.grabbed) {
            if (!o.ref || o.ref.dead) continue;
            const rx = o.ref.x + (o.ref.w || 20) / 2, ry = o.ref.y + (o.ref.h || 20) / 2;
            if (Math.hypot(rx - this.x, ry - this.y) < this.R * 0.72) grabbed = true;
        }
        MermaidArt.whirl(ctx, p.x, p.y, this.R, 0.45 + 0.55 * Math.min(1, k * 3), Art.time + this.seed, grabbed);
    }
}

// ══════════════════════════════════════════════
// ── Meerjungfrau (normaler Gegner) ──
// ══════════════════════════════════════════════

// Bunte Meerjungfrau: schwimmt auf mittlerem Abstand, schlaegt aus der Naehe mit der Schwanzflosse
// und blaesst aus der Ferne eine Blase auf. Schwarzflossig (Schluesseltraeger) ist zaeher, flinker
// und laesst die Blase laenger halten.
class Mermaid extends Enemy {
    constructor(x, y) {
        super(x, y, 26, 34);
        this.hp = 7;
        this.maxHp = 7;
        this.speed = randRange(48, 58);
        this.damage = 1;
        this.contactDamage = true;
        this.phasesThroughWalls = false;
        this.flying = true;                       // schwebt ueber dem Boden (Unterwasser-Schwimmen)
        this.shadow = { rx: 11, ry: 4.4, dy: 15, alpha: 0.26 };
        this.seed = Math.random() * 10;
        this.finSet = MERMAID_FINS[Math.floor(Math.random() * MERMAID_FINS.length)];
        this.hairCol = MermaidCfg.hair[Math.floor(Math.random() * MermaidCfg.hair.length)];
        this.fxColor = this.finSet.fin;
        this.detectionRange = 250;
        this.face = Math.random() < 0.5 ? 1 : -1;
        this.look = { x: 0, y: 0.1 };
        this.state = 'float';
        this.stateT = 0;
        this.stateDur = 0;
        this.slapCool = randRange(1.1, 2.2);
        this.bubbleCool = randRange(1.6, 3);
        this.step = 0;
        this.moving = false;
        this.aim = null;
        this.slapHit = [];
        this.blackFin = false;
        this._keyInit = false;
        this._engaged = false;
    }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    _colors() {
        return {
            skin: MermaidCfg.skin, skinMid: MermaidCfg.skinMid, skinDark: MermaidCfg.skinDark,
            belly: MermaidCfg.belly, pearl: MermaidCfg.pearl, hair: this.hairCol,
        };
    }

    _fins() { return this.blackFin ? MERMAID_KEY_FIN : this.finSet; }

    // Schlagflaeche – der angesagte Kreis ist genau so groß wie die getroffene Flaeche
    _R() { return this.blackFin ? 34 : 30; }

    update(dt, world, player, enemies, projectiles) {
        this.baseUpdate(dt, world);
        if (this.dead) return;
        if (this.isKeyGhost && !this._keyInit) {
            // Schluesseltraeger (Flag setzt main.js nach dem Erzeugen): schwarze, glaenzende Flosse
            this._keyInit = true;
            this.blackFin = true;
            this.hp = this.maxHp = 9;
            this.speed = randRange(58, 66);
            this.fxColor = MermaidCfg.blackSheen;
        }
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        this.moving = false;
        const busy = this.state === 'slapWind' || this.state === 'slap' || this.state === 'bubbleWind';
        if (!busy) {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 7);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 7);
            if (Math.abs(dx) > 6) this.face = dx > 0 ? 1 : -1;
        }
        if (!this._engaged && !player.dead && dist < this.detectionRange) {
            this._engaged = true;
            this._set('threat', 0.55);        // Drohstellung: Flosse hebt sich, Mund auf
            return;
        }
        this.stateT -= dt;
        switch (this.state) {
            case 'threat':
                if (this.stateT <= 0) this._set('float', 0);
                break;
            case 'slapWind':
                if (this.stateT <= 0) {
                    this._slapHit();
                    this._set('slap', 0.2);
                }
                break;
            case 'slap':
                if (this.stateT <= 0) {
                    this.slapCool = this.blackFin ? randRange(1.2, 1.8) : randRange(1.7, 2.4);
                    this._set('float', 0);
                }
                break;
            case 'bubbleWind':
                if (this.stateT <= 0) {
                    this._shootBubble(projectiles);
                    this._set('bubble', 0.16);
                }
                break;
            case 'bubble':
                if (this.stateT <= 0) {
                    this.bubbleCool = this.blackFin ? randRange(1.5, 2.2) : randRange(2.2, 3.2);
                    this._set('float', 0);
                }
                break;
            default: this._float(dt, world, player, dist, dx, dy);
        }
    }

    // ── Schwimmen: mittleren Abstand halten, dann schlagen oder blasen ──
    _float(dt, world, player, dist, dx, dy) {
        this.step += dt * 2.6;
        if (player.dead) {
            this._glide(Math.sin(this.step) * this.speed * 0.25 * dt, Math.cos(this.step * 0.7) * this.speed * 0.25 * dt, world, dt);
            return;
        }
        this.slapCool -= dt;
        this.bubbleCool -= dt;
        let vx = 0, vy = 0;
        if (dist > 112) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 62) { vx = -dx / dist; vy = -dy / dist; }
        else { vx = (-dy / dist) * (this.seed > 5 ? 1 : -1); vy = (dx / dist) * (this.seed > 5 ? 1 : -1); }
        if (vx || vy) this._glide(vx * this.speed * dt, vy * this.speed * dt, world, dt);
        if (dist < 76 && this.slapCool <= 0) {
            const near = MermaidArt.nearTarget(player, this.centerX(), this.centerY(), 86);
            this.aim = near ? { x: near.t.x, y: near.t.y } : { x: this.centerX() + this.face * 26, y: this.centerY() + 6 };
            if (Math.abs(this.aim.x - this.centerX()) > 3) this.face = this.aim.x > this.centerX() ? 1 : -1;
            this.slapHit = [];
            this._set('slapWind', this.blackFin ? 0.46 : 0.56);
            return;
        }
        if (dist > 104 && dist < 330 && this.bubbleCool <= 0) {
            this.aim = null;
            this._set('bubbleWind', this.blackFin ? 0.4 : 0.5);
        }
    }

    // Schwimmen: eine Flosse vor, dabei die eigene Uhr weitertreten lassen
    _glide(dx, dy, world, dt) {
        if (!dx && !dy) return;
        if (typeof Kit915 !== 'undefined' && Kit915.rush) Kit915.rush(this, dx, dy, world);
        else this._moveWithCollision(dx, dy, world);
        this.moving = true;
        this.step += dt * 7.5;
    }

    // Der Schlag landet genau dort, wo der Kreis stand.
    _slapHit() {
        const a = this.aim || { x: this.centerX() + this.face * 24, y: this.centerY() + 4 };
        const R = this._R();
        MermaidArt.areaHit(a.x, a.y, R, this.damage, 180, this.slapHit, 0);
        MermaidArt.splashFx(a.x, a.y, R);
        MermaidArt.shake(2.4, 0.1);
    }

    _shootBubble(projectiles) {
        const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
        const player = typeof Game !== 'undefined' ? Game.player : null;
        const mx = this.centerX() + this.face * 6, my = this.y + 10;
        const near = MermaidArt.nearTarget(player, mx, my, 340);
        const a = near ? Math.atan2(near.t.y - my, near.t.x - mx) : Math.atan2(0, this.face);
        MermaidArt.burst(mx, my, [MermaidCfg.foam, MermaidCfg.waterLight, '#ffffff'], 7, 90, 0.36, { kind: 'bubble', size: 3 });
        if (!list) return;
        let unterwegs = 0;
        for (const q of list) if (q instanceof BubbleShot) unterwegs++;
        if (unterwegs >= BUBBLE_CAP) return;
        list.push(new BubbleShot(mx, my, a, this.blackFin ? 142 : 126, this.blackFin ? 3.4 : 3, 1));
    }

    // Ansagen am Boden: der Schlag-Kreis (unter allen Figuren, damit nichts verdeckt wird)
    drawUnder(ctx, camera) {
        if (this.dead) return;
        const st = this.state;
        if ((st === 'slapWind' || st === 'slap') && this.aim) {
            const p = camera.worldToScreen(this.aim.x, this.aim.y);
            LateWorldArt.warn(ctx, p.x, p.y, this._R(), st === 'slap' ? 1 : this._k(), MermaidCfg.warn);
            if (st === 'slapWind') {
                const s = camera.worldToScreen(this.centerX(), this.y + 16);
                LateWorldArt.chevrons(ctx, s.x, s.y,
                    Math.atan2(this.aim.y - (this.y + 16), this.aim.x - this.centerX()), this._k(), this._fins().light);
            }
        }
        if (st === 'bubbleWind') {
            const p = camera.worldToScreen(this.centerX() + this.face * 6, this.y + 10);
            Art.ring(ctx, p.x, p.y, 6 + 9 * this._k(), MermaidCfg.warnBubble, 2.2, 0.35 + 0.3 * this._k());
        }
    }

    draw(ctx, camera) {
        const pos = camera.worldToScreen(this.x, this.y);
        const cx = pos.x + this.w / 2;
        const foot = pos.y + this.h;
        ctx.save();
        if (this.dead) {
            if (LateWorldArt.deathPop(ctx, this, cx, foot - 16)) {
                ctx.translate(cx, foot);
                this._body(ctx, true);
            }
            ctx.restore();
            return;
        }
        ctx.translate(cx, foot);
        this._body(ctx, false);
        ctx.restore();
        if (this.isKeyGhost) LateWorldArt.keyBadge(ctx, cx, pos.y - 15 + Math.sin(Art.time * 3 + this.seed) * 2);
    }

    // Meerjungfrau mit Fusspunkt (0, 0); Zeichnung in MermaidArt.figure
    _body(ctx, dead) {
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const k = this._k();
        const tired = !dead && this.hp <= this.maxHp / 2;
        const wind = st === 'slapWind' ? k : 0;
        const slap = st === 'slap' ? 1 : 0;
        const bWind = st === 'bubbleWind' ? k : 0;
        const threat = st === 'threat' ? 1 : 0;
        const swim = this.moving ? Math.sin(this.step * 2) : 0;
        const lift = clamp(wind * 1.15 + threat * 0.5 - slap * 0.8, -0.5, 1.2);
        const bob = dead ? -1 : Math.sin(t * 2) * 1.1 + wind * 2.4 - slap * 1.6;
        const sway = Math.sin(t * 1.7 + this.seed) * 2 + swim * 1.6;
        ctx.save();
        ctx.scale(0.96, 0.96);
        ctx.scale(this.face, 1);
        if (this.blackFin && !dead) {
            // glaenzende schwarze Flosse: Schein und zwei helle Streifen
            Art.glow(ctx, sway * 1.4, -6, 22, MermaidCfg.blackSheen, 0.26 + 0.1 * Math.sin(t * 2.4));
            ctx.strokeStyle = Art.alpha(MermaidCfg.blackSheen, 0.7);
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(-4, -12); ctx.quadraticCurveTo(-9, -6, -12, -1);
            ctx.moveTo(4, -12); ctx.quadraticCurveTo(9, -6, 12, -1);
            ctx.stroke();
        }
        let arm = 'swim';
        if (wind || threat) arm = 'raise';
        else if (slap) arm = 'slam';
        else if (bWind) arm = 'bubble';
        if (tired) arm = 'swim';
        const mood = dead ? 'dead' : (wind || slap || threat || bWind) ? 'open' : tired ? 'tired' : 'calm';
        MermaidArt.figure(ctx, {
            c: this._colors(), fins: this._fins(), lw: 1.25, t, seed: this.seed, bob, sway, lift,
            mood, look: { x: this.look.x * this.face, y: this.look.y }, arm,
            hair: { flow: Math.abs(sway) * 0.35 + (this.moving ? 0.5 : 0) },
            bubbleCharge: bWind,
        });
        ctx.restore();
    }
}

// ══════════════════════════════════════════
// ── Boss: MEERESKOENIGIN PERLA (Endgegnerin Welt 63) ──
// ══════════════════════════════════════════════

// Riesen-Meerjungfrau mit Krone und goldenem Dreizack, 148 LP (vor der zentralen Hochrechnung),
// bleibt im Thronsaal. Ablauf Phase 1:
//   Drohen → Dreizack-Wurf (drei angesagte Bahnen) → Mega-Strudel (Mitte) → Mega-Schwanzschlag
//   (weiter Bogen, drei Wellen) → Verschnaufpause …
// Phase 2 (halbe LP): schneller, fuenf Spitzen, groesserer und laengerer Strudel, fuenf Wellen.
// Bei wenig Leben wird sie nach den grossen Angriffen schwindelig (Sterne, kurz wehrlos).
class BossMermaidQueen extends Enemy {
    constructor(x, y) {
        super(x, y, 78, 86);
        this.hp = 148;
        this.maxHp = 148;
        this.speed = 34;
        this.damage = 2;
        this.isBoss = true;
        this.contactDamage = false;          // Schaden macht nur, was angesagt ist
        this.phasesThroughWalls = false;
        this.flying = true;
        this.shadow = { rx: 34, ry: 12, dy: 46, alpha: 0.3 };
        this.seed = Math.random() * 10;
        this.face = 1;
        this.look = { x: 0, y: 0.1 };
        this.finSet = { fin: '#7fb6ff', mid: '#3f6ec0', light: '#e6f2ff' };   // Perlmutt-Flosse
        this.hairCol = '#3fd0c0';
        this.fxColor = this.finSet.fin;
        this.phase = 1;
        this.state = 'intro';
        this.stateT = 2.2;
        this.stateDur = 2.2;
        this.seq = 0;
        this.cool = 0.8;
        this.step = 0;
        this.moving = false;
        this.tridentInHand = true;
        // Dreizack-Wurf
        this.spikes = [];                    // [{a, len}] – stehen fest, ehe die erste Spitze fliegt
        this.tridentFriend = null;
        // Mega-Strudel
        this.whirlAt = null;                 // Mittelpunkt des Wirbels
        this.whirlR = 132;
        this.whirlObj = null;
        // Mega-Schwanzschlag
        this.arc = [];                       // [{a, len}]
        this.arcHit = [];
    }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    _colors() {
        return {
            skin: MermaidCfg.skin, skinMid: MermaidCfg.skinMid, skinDark: MermaidCfg.skinDark,
            belly: MermaidCfg.belly, pearl: MermaidCfg.pearl, hair: this.hairCol,
            gold: MermaidCfg.gold, goldMid: MermaidCfg.goldMid, goldDark: MermaidCfg.goldDark,
        };
    }

    // Wo die Spitzen abgehen (Spitze des erhobenen Dreizacks)
    _muzzle() { return { x: this.centerX() + this.face * 20, y: this.y + 14 }; }

    // ── Ansage: drei (Phase 2: fuenf) Bahnen, die genau so abgefeuert werden ──
    _planSpikes(player) {
        const m = this._muzzle();
        const list = MermaidArt.targets(player)
            .map(t => ({ t, d: Math.hypot(t.x - m.x, t.y - m.y) }))
            .sort((a, b) => a.d - b.d);
        const n = this.phase === 2 ? 5 : 3;
        const out = [];
        const base = list.length ? Math.atan2(list[0].t.y - m.y, list[0].t.x - m.x) : (this.face > 0 ? 0 : Math.PI);
        for (let i = 0; i < n; i++) {
            let a;
            if (i < list.length) a = Math.atan2(list[i].t.y - m.y, list[i].t.x - m.x);
            else a = base + (i - (n - 1) / 2) * 0.3;      // weniger Ziele als Spitzen: Faecher um Mark
            if (Math.abs(Math.cos(a)) > 0.15) this.face = Math.cos(a) > 0 ? 1 : -1;
            out.push({ a, len: 250 });
        }
        this.spikes = out;
    }

    // Der Wirbel kommt in die Mitte des Thronsaals (ausserhalb des Kampfs vor die Koenigin)
    _planWhirl(world) {
        const r = MermaidArt.room(world);
        if (r) {
            const x = r.x + r.w / 2, y = r.y + r.h / 2;
            this.whirlAt = MermaidArt.free(world, x, y, 24) ? { x, y }
                : { x: this.centerX() + this.face * 60, y: this.centerY() };
        } else {
            this.whirlAt = { x: this.centerX() + this.face * 60, y: this.centerY() };
        }
        this.whirlR = this.phase === 2 ? 156 : 132;
    }

    // Der Bogen des Schwanzschlags: drei (Phase 2: fuenf) Wellen, weit auseinander
    _planArc(player) {
        const mx = this.centerX(), my = this.centerY();
        const near = MermaidArt.nearTarget(player, mx, my, 460);
        const base = near ? Math.atan2(near.t.y - my, near.t.x - mx) : (this.face > 0 ? 0 : Math.PI);
        if (Math.abs(Math.cos(base)) > 0.15) this.face = Math.cos(base) > 0 ? 1 : -1;
        const n = this.phase === 2 ? 5 : 3;
        const reach = Math.min(300, Math.max(150, (near ? near.d : 170) + 60));
        this.arc = [];
        for (let i = 0; i < n; i++) {
            this.arc.push({ a: base + (i - (n - 1) / 2) * 0.34, len: reach });
        }
        this.arcHit = [];
    }

    update(dt, world, player, enemies, projectiles) {
        this.baseUpdate(dt, world);
        if (this.dead) {
            // Der Wirbel endet im eigenen update, sobald die Koenigin tot ist (tote Bosse laufen hier nicht).
            return;
        }
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        if (this.phase === 1 && this.hp <= this.maxHp * 0.5) {
            this.phase = 2;
            this.speed = 46;
            MermaidArt.burst(mx, my - 26, [MermaidCfg.gold, '#ffffff', this.finSet.fin], 24, 200, 0.7, { kind: 'star' });
            MermaidArt.ring(mx, my, MermaidCfg.gold, 108, 0.6, 6);
            MermaidArt.shake(8, 0.45);
        }
        const still = this.state === 'intro' || this.state === 'dizzy'
            || this.state === 'tridentWind' || this.state === 'tridentThrow' || this.state === 'tailWind';
        if (!still) {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 6);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 6);
            if (this.state !== 'whirlWind' && this.state !== 'whirl' && Math.abs(dx) > 14) this.face = dx > 0 ? 1 : -1;
        }
        this.stateT -= dt;
        switch (this.state) {
            case 'intro':
                if (this.stateT <= 0) this._set('float', 0);
                break;
            case 'float': this._float(dt, world, player, dist, dx, dy); break;
            case 'tridentWind':
                if (!this.spikes.length) this._planSpikes(player);
                if (this.stateT <= 0) {
                    this._throwSpikes(projectiles);
                    this._set('tridentThrow', 0.34);
                }
                break;
            case 'tridentThrow':
                if (this.stateT <= 0) this._afterBig();
                break;
            case 'whirlWind':
                if (!this.whirlAt) this._planWhirl(world);
                if (this.stateT <= 0) {
                    this._raiseWhirl(projectiles);
                    this._set('whirl', 1.1);
                }
                break;
            case 'whirl':
                if (this.stateT <= 0) { this.whirlAt = null; this._afterBig(); }
                break;
            case 'tailWind':
                if (!this.arc.length) this._planArc(player);
                if (this.stateT <= 0) {
                    this._slamArc(projectiles);
                    this._set('tailSlam', 0.42);
                }
                break;
            case 'tailSlam':
                if (this.stateT <= 0) this._afterBig();
                break;
            case 'dizzy':
                if (this.stateT <= 0) {
                    this.cool = this.phase === 2 ? 0.45 : 0.8;
                    this._set('float', 0);
                }
                break;
            default:                        // pant (Verschnaufpause)
                if (this.stateT <= 0) this._set('float', 0);
        }
        MermaidArt.clampToRoom(this, world);
    }

    // ── Schwimmen im Thronsaal, dann der nächste grosse Angriff ──
    _float(dt, world, player, dist, dx, dy) {
        this.moving = !player.dead;
        if (player.dead) { this.step += dt * 1.6; return; }
        this.step += dt * 4.6;
        let vx = 0, vy = 0;
        if (dist > 150) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 78) { vx = -dx / dist; vy = -dy / dist; }
        else { vx = (-dy / dist) * (this.seed > 5 ? 1 : -1); vy = (dx / dist) * (this.seed > 5 ? 1 : -1); }
        if (typeof Kit915 !== 'undefined' && Kit915.rush) Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
        else this._moveWithCollision(vx * this.speed * dt, vy * this.speed * dt, world);
        if (this.moving && Math.random() < dt * 5) {
            MermaidArt.burst(this.centerX() - vx * 30, this.centerY() - vy * 30 + 20,
                [MermaidCfg.foam, MermaidCfg.waterLight], 1, 30, 0.5, { kind: 'bubble', size: 3 });
        }
        this.cool -= dt;
        if (this.cool > 0) return;
        const cyc = this.phase === 2 ? BossMermaidQueen.CYCLE2 : BossMermaidQueen.CYCLE1;
        const what = cyc[this.seq % cyc.length];
        this.seq++;
        if (what === 'trident') this._startSpikes();
        else if (what === 'whirl') this._startWhirl();
        else if (what === 'tail') this._startArc();
        else this.cool = this.phase === 2 ? 0.5 : 0.9;        // bewusste Verschnaufpause
    }

    // ── a) Dreizack-Wurf: drei Spitzen, faecherfoermig auf Mark und die Freunde ──
    _startSpikes() {
        this.spikes = [];
        this._set('tridentWind', this.phase === 2 ? 1.35 : 1.7);
    }

    _throwSpikes(projectiles) {
        const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
        const m = this._muzzle();
        MermaidArt.burst(m.x, m.y, [MermaidCfg.gold, '#ffffff'], 11, 150, 0.4, { kind: 'spark' });
        MermaidArt.shake(3.4, 0.16);
        this.tridentInHand = false;
        if (!list) return;
        let frei = TRIDENT_CAP;
        for (const q of list) if (q instanceof TridentSpike) frei--;
        for (const s of this.spikes) {
            if (frei <= 0) break;
            frei--;
            list.push(new TridentSpike(m.x + Math.cos(s.a) * 12, m.y + Math.sin(s.a) * 12, s.a,
                this.phase === 2 ? 224 : 206, 1, Math.max(60, s.len - 12)));
        }
    }

    // ── b) Mega-Strudel: Wirbel in der Mitte des Saals ──
    _startWhirl() {
        this.whirlAt = null;
        this._set('whirlWind', this.phase === 2 ? 1.55 : 1.9);
    }

    _raiseWhirl(projectiles) {
        const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
        const w = this.whirlAt || { x: this.centerX(), y: this.centerY() };
        MermaidArt.ring(w.x, w.y, MermaidCfg.waterLight, this.whirlR, 0.5, 6);
        MermaidArt.burst(w.x, w.y, [MermaidCfg.waterLight, MermaidCfg.foam, '#ffffff'], 18, 170, 0.6, { kind: 'bubble', size: 4 });
        MermaidArt.shake(5.5, 0.3);
        if (!list) return;
        this.whirlObj = new MegaWhirlpool(w.x, w.y, this.whirlR, this.phase === 2 ? 3.8 : 3.1,
            this.phase === 2 ? 140 : 118, 1);
        this.whirlObj.ownerBoss = this;
        list.push(this.whirlObj);
    }

    // ── c) Mega-Schwanzschlag: weiter Bogen, drei Wellen mit Vorwarnung ──
    _startArc() {
        this.arc = [];
        this._set('tailWind', this.phase === 2 ? 1.4 : 1.75);
    }

    _slamArc(projectiles) {
        const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
        const mx = this.centerX(), my = this.centerY() + 12;
        const R = 46;
        MermaidArt.shake(7, 0.26);
        for (const s of this.arc) {
            const x = mx + Math.cos(s.a) * R, y = my + Math.sin(s.a) * R;
            MermaidArt.splashFx(x, y, 34);
            if (!list) continue;
            list.push(new WaterWave(x, y, s.a, s.len, this.arcHit, this.damage));
        }
    }

    // Nach grossen Angriffen: Verschnaufpause – und bei wenig Leben wird sie schwindelig.
    _afterBig() {
        this.tridentInHand = true;
        this.spikes = [];
        this.arc = [];
        const low = this.hp <= this.maxHp * 0.35;
        if (low) {
            this._set('dizzy', this.hp <= this.maxHp * 0.2 ? 2.2 : 1.7);
            MermaidArt.burst(this.centerX(), this.y + 10, ['#ffe35a', '#ffffff'], 12, 100, 0.5, { kind: 'star' });
            return;
        }
        if (this.phase === 2 && this.seq % 3 === 0) {
            this._set('dizzy', 1.3);
            MermaidArt.burst(this.centerX(), this.y + 10, ['#ffe35a', '#ffffff'], 9, 90, 0.45, { kind: 'star' });
            return;
        }
        this.cool = this.phase === 2 ? 0.5 : 0.9;
        this._set('pant', this.cool + 0.4);
    }

    // Ansagen: Wurf-Bahnen, Wirbel-Kreis, Schwanzbogen – immer unter allen Figuren
    drawUnder(ctx, camera) {
        if (this.dead) return;
        const st = this.state;
        const k = this._k();
        if (this.whirlObj && !this.whirlObj.dead) {
            this.whirlObj.unterFiguren = true;
            this.whirlObj.drawUnder(ctx, camera);
        }
        if (st === 'tridentWind' || st === 'tridentThrow') {
            const m = this._muzzle();
            const p = camera.worldToScreen(m.x, m.y);
            for (const s of this.spikes) {
                LateWorldArt.lane(ctx, p.x, p.y, s.a, s.len, 17,
                    st === 'tridentThrow' ? 1 : k, MermaidCfg.warn);
            }
            if (st === 'tridentWind') Art.ring(ctx, p.x, p.y, 16 + 10 * k, MermaidCfg.gold, 2.6, 0.35 + 0.3 * k);
            return;
        }
        if (st === 'whirlWind' && this.whirlAt) {
            const p = camera.worldToScreen(this.whirlAt.x, this.whirlAt.y);
            LateWorldArt.warn(ctx, p.x, p.y, this.whirlR, k, MermaidCfg.warnWhirl);
            // Dreh-Pfeife: drei Boegen, die sich immer schneller drehen – so dreht es gleich
            const prev = ctx.globalAlpha;
            ctx.strokeStyle = MermaidCfg.warnWhirl;
            ctx.lineWidth = 3;
            ctx.lineCap = 'round';
            for (let i = 0; i < 3; i++) {
                const a = Art.time * (2 + k * 8) + (i * TAU) / 3;
                ctx.globalAlpha = prev * (0.35 + 0.45 * k);
                ctx.beginPath();
                ctx.arc(p.x, p.y, this.whirlR * (0.5 + i * 0.16), a, a + 1.2);
                ctx.stroke();
            }
            ctx.globalAlpha = prev;
            Art.text(ctx, 'Strudel', p.x, p.y - this.whirlR - 10, { size: 11, color: '#eaf8ff', outline: 'rgba(6,36,56,0.9)' });
            return;
        }
        if (st === 'tailWind' || st === 'tailSlam') {
            const mx = this.centerX(), my = this.centerY() + 12;
            const p = camera.worldToScreen(mx, my);
            for (const s of this.arc) {
                LateWorldArt.lane(ctx, p.x + Math.cos(s.a) * 46, p.y + Math.sin(s.a) * 46, s.a, s.len, 46,
                    st === 'tailSlam' ? 1 : k, MermaidCfg.warn);
            }
            // der Bogen, den die Flosse beschreibt
            const prev = ctx.globalAlpha;
            ctx.strokeStyle = MermaidCfg.warn;
            ctx.lineWidth = 4;
            ctx.lineCap = 'round';
            ctx.globalAlpha = prev * (0.4 + 0.4 * k);
            if (this.arc.length) {
                const a0 = this.arc[0].a, a1 = this.arc[this.arc.length - 1].a;
                ctx.beginPath();
                ctx.arc(p.x, p.y, 60, Math.min(a0, a1), Math.max(a0, a1));
                ctx.stroke();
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

    // Riesen-Meerjungfrau: dieselbe Figur wie die kleinen, 2,15-mal so groß, mit Krone, langem
    // Haar und goldenem Dreizack; Phase 2 mit goldenem Schimmer im Schwanz.
    _body(ctx, dead) {
        const S = 2.15;
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const p2 = this.phase === 2;
        const k = this._k();
        const dizzy = st === 'dizzy';
        const rest = st === 'pant';
        const intro = st === 'intro';
        const tWind = st === 'tridentWind' ? k : 0;
        const tThrow = st === 'tridentThrow';
        const wWind = st === 'whirlWind' ? k : 0;
        const wSpin = st === 'whirl';
        const aWind = st === 'tailWind' ? k : 0;
        const slam = st === 'tailSlam';
        const fins = p2 ? { fin: this.finSet.light, mid: this.finSet.fin, light: MermaidCfg.gold } : this.finSet;
        const swim = this.moving && !dizzy && !dead ? Math.sin(this.step * 2) : 0;
        const lift = clamp(tWind * 0.9 + wWind * 1.15 + aWind * 1.3 - (slam ? 1.1 : 0) + (intro ? 0.4 : 0), -1.1, 1.3);
        const bob = dead ? -1 : Math.sin(t * 1.6) * 1.6 + tWind * 3 + wWind * 4 - (slam ? 3 : 0) - (rest ? 1.6 : 0);
        const sway = Math.sin(t * 1.5 + this.seed) * 2.6 + swim * 2 + (wSpin ? Math.sin(t * 9) * 4 : 0);
        ctx.save();
        ctx.scale(S, S);
        ctx.scale(this.face, 1);
        if (p2 && !dead) Art.glow(ctx, 0, -30, 60, MermaidCfg.gold, 0.2 + 0.08 * Math.sin(t * 3));
        let arm = 'swim';
        if (tWind || wWind || intro) arm = 'raise';
        else if (tThrow) arm = 'raise';
        else if (aWind || slam || wSpin) arm = 'slam';
        else if (dizzy || rest) arm = 'dizzy';
        const low = !dead && this.hp <= this.maxHp * 0.35;
        const mood = dead ? 'dead' : dizzy ? 'dizzy' : (tWind || tThrow || wWind || wSpin || aWind || slam || intro) ? 'open'
            : rest || low ? 'tired' : 'angry';
        MermaidArt.figure(ctx, {
            c: this._colors(), fins, lw: 1.3, t, seed: this.seed, bob, sway, lift, mood, arm,
            look: { x: this.look.x * this.face, y: this.look.y },
            hair: { flow: Math.abs(sway) * 0.5 + (this.moving ? 0.7 : 0) + (wSpin ? 1.2 : 0) },
            crown: true,
            trident: this.tridentInHand || dead ? {
                ang: (tWind ? -0.5 - 0.7 * tWind : 0) + (wWind ? -1.1 * wWind : 0) + (aWind ? 1.1 * aWind : 0) + (slam ? 1.9 : 0)
                    + (dizzy ? Math.sin(t * 5) * 0.4 : 0),
                glow: Math.max(tWind, wWind, aWind),
            } : null,
        });
        ctx.restore();
    }
}

// Angriffsfolge: erst die Spitzen, dann der Wirbel in der Mitte, dann der Bogen – dazwischen Luft
BossMermaidQueen.CYCLE1 = ['trident', 'whirl', 'tail', 'rest'];
BossMermaidQueen.CYCLE2 = ['trident', 'tail', 'whirl', 'trident', 'rest'];
