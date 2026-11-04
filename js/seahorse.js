// ── Welt 62: Seepferdchen-Garten (Idee von Leander, 03.11.2026) ──
// Kleine Fische reiten auf Seepferdchen und stoßen mit Muschel-Lanzen zu: erst legt der Reiter die
//   Lanze an (Pfeilspitzen und eine Warnbahn in Stoßrichtung), dann stößt das Seepferdchen nach vorn.
// Seepferdchen OHNE Reiter schießen Blasen: an der Schnauze wächst sichtbar eine Blase, dann treibt
//   sie langsam zu Mark oder einem seiner Freunde und platscht auf.
// Schlüsselträger: ein GOLDENES Seepferdchen ohne Reiter mit einer PERLE im eingerollten Schwanz.
// Boss: SEEDRACHE – langer, blattgrüner Seedrache mit Blattflossen, 148 LP vor der zentralen
//   Hochrechnung (bossStarke in js/main.js), zwei Phasen.
//     1) Blasen-Strudel: Wirbel um den Drachen (Ansage: kreisende Blasen, Strahlen, wachsender Ring).
//        Er zieht Mark langsam an – nur ziehen, kein Schaden, kein neuer Zustand.
//     2) Schwanzpeitsche: die Schwanzspitze hebt sich, über dem Bogen liegen Warnkreise, dann peitscht
//        der Schwanz durch den Bogen. Schaden bei Mark, Juri und dem Schattenkrokodil.
//     3) Seegras: der Drache verschwindet kurz im Seegras. Aufsteigende Blasen und ein wachsender
//        Warnkreis verraten, wo er wieder auftaucht.
//     4) Phase 2 bei halben LP: schneller, weiterer Schwung, stärkerer Sog. Bei wenig Leben wird er
//        SCHWINDELIG (kreisende Sterne, kurz wehrlos) – das ist Marks Zeit zum Zurückhauen.
// Nur die genannten Wirkungen. Freunde verschwinden nie: ein tödlicher Treffer haut sie um (knockOut).

const SeahorseCfg = {
    body: '#4fd8c0',           // Seepferdchen: Türkis wie der Weltakzent
    bodyMid: '#2fb4a2',
    bodyDark: '#15766f',
    belly: '#e6fff4',
    fin: '#9ff0ff',
    finEdge: '#59c8e8',
    fish: '#ffb35a',           // der kleine Reiter-Fisch
    fishMid: '#e8913a',
    fishBelly: '#ffe8bd',
    shell: '#ffd7e6',          // Muschel-Lanze
    shellMid: '#f0a0c4',
    shellDark: '#a84b74',
    gold: '#ffd23f',           // Schlüsselträger
    goldMid: '#e0a92a',
    goldDark: '#9d7118',
    goldBelly: '#fff5cf',
    pearl: '#fdf4ff',
    pearlMid: '#ded0ee',
    bubble: '#cdf2ff',
    bubbleEdge: '#6ec8e8',
    leaf: '#8ed24f',           // Seedrache: blattgrün
    leafMid: '#63a937',
    leafDark: '#3b7424',
    leafFrill: '#c6f090',
    leafBelly: '#eefcc8',
    eye: '#2a3d4a',
    weed: '#3fb88a',
    warn: '#ff7a2f',
};

const C_SEAHORSE = { body: SeahorseCfg.body, mid: SeahorseCfg.bodyMid, dark: SeahorseCfg.bodyDark, belly: SeahorseCfg.belly };
const C_SEAHORSE_GOLD = { body: SeahorseCfg.gold, mid: SeahorseCfg.goldMid, dark: SeahorseCfg.goldDark, belly: SeahorseCfg.goldBelly };

// Gegner-Timings (Vorwarnungen gut über der zentralen Untergrenze von 0,35 s)
const SEA_LEVEL = 0.55;       // Lanze anlegen
const SEA_LUNGE = 0.5;        // Stoß selbst
const SEA_RECOVER = 0.42;     // Auslaufen nach dem Stoß
const SEA_PUFF = 0.55;        // Blase wächst an der Schnauze
const SEA_BLOW = 0.2;         // Ausblasen
const SEA_LUNGE_SPEED = 300;  // reicht aus 60 bis 125 Einheiten bis an Mark heran
const SEA_LUNGE_DMG = 1;
const SEA_BUBBLE_DMG = 1;
const SEA_SHOT_CAP = 26;      // höchstens so viele Blasen dieser Welt unterwegs
const SEA_BUBBLE_TURN = 0.9;  // rad/s: wie scharf eine Blase nachlenkt

// Boss-Timings (Boss-Zeit läuft mit BOSS_TEMPO – die Ansagen bleiben dank BOSS_TELL_MIN sichtbar)
const SD_SWIRL_WIND = 1.3;
const SD_SWIRL = 7.0;
const SD_WHIP_WIND = 1.35;
const SD_WHIP = 0.85;
const SD_WHIP_R = 42;         // Welt-Einheiten: Schwungradius um die Schwanzwurzel
const SD_WHIP_ZONE = 17;      // Trefferkreis um die Schwanzspitze
const SD_WHIP_HIT = SD_WHIP_ZONE + 6;   // so groß wird auch angesagt
const SD_SPOT_FREE = 40;      // freier Raum um den Auftauchpunkt (der Drache ist 104 × 84)
const SD_SPOT_WALL = 58;      // Abstand zur Raumwand, damit der Körper nicht verschoben wird
const SD_SPOT_WARN = 52;      // Warnkreis = halbe Drachenbreite
const SD_WHIP_DMG = 2;
const SD_HIDE = 0.6;
const SD_GONE = 1.5;
const SD_RISE = 0.8;
const SD_LAND = 0.4;
const SD_PULL = 66;           // Einheiten pro ECHTER Sekunde – langsam genug zum Gegengehen
const SD_SWIRL_R = 118;       // Kreis des sichtbaren Wirbels – so weit reicht auch der Sog
const SD_PULL_STOP = 62;      // näher kommt der Sog nicht heran: die Drachenbreite ist 104
const SD_SCALE = 0.95;

// ── Gemeinsame Helfer der Welt 62 ──
const SeahorseKit = {
    // Schaden an Mark über die Engine (Wackeln, Ton, roter Rand); ohne Engine direkt.
    hurt(player, amount, angle, force) {
        if (typeof Game !== 'undefined' && istMarkZiel(player) && typeof Game._hurtPlayer === 'function') {
            Game._hurtPlayer(amount, angle, force);
        } else if (player && player.takeDamage) {
            player.takeDamage(amount, angle, force);
        }
    },

    // Treffbare Begleiter (Juri, das Krokodil und der Panda – nicht die Schlange auf Marks Schulter)
    friends() {
        const out = [];
        const list = typeof Game !== 'undefined' && Game.companions ? Game.companions : [];
        for (const c of list) {
            if (!c || c.dead || typeof c.knockOut !== 'function' || c.koTimer > 0) continue;
            out.push(c);
        }
        return out;
    },

    // Freund treffen: Schaden, aber nie verschwinden – statt besiegt nur umgehauen.
    hitFriend(c, dmg) {
        if (!c || c.dead || c.koTimer > 0 || c.iFrames > 0) return false;
        if (c.hp - dmg <= 0) c.knockOut(6);
        else c.takeDamage(dmg);
        SeahorseKit.burst(c.x + (c.w || 20) / 2, c.y + (c.h || 20) / 2,
            [SeahorseCfg.bubble, '#ffffff', SeahorseCfg.fin], 8, 110, 0.4, { kind: 'bubble' });
        return true;
    },

    // Alle treffbaren Ziele (Mark zuerst, dann die Freunde)
    targets(player) {
        const out = [];
        if (player && !player.dead) {
            out.push({ ref: player, x: player.x + player.w / 2, y: player.y + player.h / 2, isPlayer: true });
        }
        for (const c of SeahorseKit.friends()) {
            out.push({ ref: c, x: c.x + (c.w || 20) / 2, y: c.y + (c.h || 20) / 2 });
        }
        return out;
    },

    // Nächstes Ziel, dabei möglichst ein anderes als beim letzten Wurf.
    pickTarget(e, player, last) {
        const list = SeahorseKit.targets(player);
        if (!list.length) return null;
        let best = null, alt = null;
        for (const t of list) {
            const d = Math.hypot(t.x - e.centerX(), t.y - e.centerY()) || 1;
            const cand = { ...t, d };
            if (!best || d < best.d) best = cand;
            if (t.ref !== last && (!alt || d < alt.d)) alt = cand;
        }
        return alt || best;
    },

    // Blasen-Strudel: zieht Mark langsam zur Mitte (nur Bewegung, kein Schaden, kein Zustand).
    // Die Bildzeit des Bosses läuft mit BOSS_TEMPO – der Sog rechnet in echten Sekunden.
    pull(player, cx, cy, rate, realDt, world, range) {
        if (!player || player.dead || player.dodging || !(realDt > 0)) return false;
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = cx - px, dy = cy - py;
        const d = Math.hypot(dx, dy) || 1;
        if (d > (range || SD_SWIRL_R) || d < SD_PULL_STOP) return false;   // nur im sichtbaren Wirbel
        const step = Math.min(rate * realDt, d - SD_PULL_STOP);
        if (step <= 0.01) return false;
        const ux = dx / d, uy = dy / d;
        if (typeof player._moveWithCollision === 'function') player._moveWithCollision(ux * step, uy * step, world);
        else { player.x += ux * step; player.y += uy * step; }
        return true;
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

    // Innenraum des Boss-Raums (nur im echten Bosskampf), sonst null.
    room() {
        if (typeof Game === 'undefined' || !Game.bossActive || typeof Game._bossRoomRect !== 'function') return null;
        return Game._bossRoomRect();
    },

    // Figur in den Boss-Raum zwingen (Bosse verlassen den Raum nie).
    clampToRoom(e) {
        const r = SeahorseKit.room();
        if (!r) return;
        e.x = clamp(e.x, r.x + 2, Math.max(r.x + 2, r.x + r.w - e.w - 2));
        e.y = clamp(e.y, r.y + 2, Math.max(r.y + 2, r.y + r.h - e.h - 2));
    },

    free(world, x, y, r) {
        if (!world || !world.collideRect) return true;
        return world.collideRect({ x: x - r, y: y - r, w: r * 2, h: r * 2 }).length === 0;
    },

    // Punkt im Raum (oder um den Werfer herum), an dem nichts im Weg ist.
    spotNear(e, world, minD, maxD) {
        const cx = e.centerX(), cy = e.centerY();
        const room = SeahorseKit.room();
        for (let i = 0; i < 14; i++) {
            const a = Math.random() * TAU;
            const d = randRange(minD, maxD);
            let x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
            if (room) {
                x = clamp(x, room.x + SD_SPOT_WALL, room.x + room.w - SD_SPOT_WALL);
                y = clamp(y, room.y + SD_SPOT_WALL, room.y + room.h - SD_SPOT_WALL);
            }
            if (SeahorseKit.free(world, x, y, SD_SPOT_FREE)) return { x, y };
        }
        return { x: cx, y: cy };
    },

    // Unterwegs befindliche Blasen dieser Welt (Leistungsdeckel fürs Handy).
    shots() {
        if (typeof Game === 'undefined' || !Game.projectiles) return 0;
        let n = 0;
        for (const p of Game.projectiles) if (!p.dead && p.seaWorld) n++;
        return n;
    },

    // Eine Blase auf ein Ziel zu (langsam, leicht wabernd).
    bubble(x, y, ang, speed, big) {
        if (typeof Game === 'undefined' || !Game.projectiles) return null;
        if (SeahorseKit.shots() >= SEA_SHOT_CAP) return null;
        const b = new SeaBubble(x, y, Math.cos(ang) * speed, Math.sin(ang) * speed, big);
        Game.projectiles.push(b);
        return b;
    },

    // Geschlossener Umriss um eine Punktfolge: links und rechts je `radii` Einheiten abgetragen.
    // Gibt dem Seepferdchen wie dem Seedrachen eine glatte, klare Silhouette (eine Linie, kein
    // Nebeneinander vieler kleiner Umrisse).
    lobedPath(ctx, pts, radii) {
        const L = [], R = [];
        for (let i = 0; i < pts.length; i++) {
            const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
            let nx = -(b.y - a.y), ny = (b.x - a.x);
            const len = Math.hypot(nx, ny) || 1;
            nx /= len; ny /= len;
            L.push({ x: pts[i].x + nx * radii[i], y: pts[i].y + ny * radii[i] });
            R.push({ x: pts[i].x - nx * radii[i], y: pts[i].y - ny * radii[i] });
        }
        ctx.moveTo(L[0].x, L[0].y);
        for (let i = 1; i < L.length; i++) ctx.lineTo(L[i].x, L[i].y);
        const tip = pts[pts.length - 1];
        ctx.lineTo(tip.x, tip.y);
        for (let i = R.length - 1; i >= 0; i--) ctx.lineTo(R[i].x, R[i].y);
        ctx.closePath();
    },

    // ── Muschel-Lanze: Schaft mit aufgesetztem Schneckengehäuse ──
    lance(ctx, x, y, a, len, s) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        Art.limb(ctx, -1.2 * s, 0, len * s, 0, Math.max(1, 1.5 * s), SeahorseCfg.shell, { lineWidth: 0.8 * s });
        // Gehäuse: kegelförmig mit drei Rippen und Spiralansatz
        const bx = len * s, r = 3.4 * s;
        Art.shape(ctx, c => {
            c.moveTo(bx + r * 2.1, 0);
            c.quadraticCurveTo(bx + r * 0.4, -r, bx - r * 0.7, -r * 0.8);
            c.quadraticCurveTo(bx - r * 1.3, 0, bx - r * 0.7, r * 0.8);
            c.quadraticCurveTo(bx + r * 0.4, r, bx + r * 2.1, 0);
            c.closePath();
        }, { x: bx - r * 1.4, y: -r, w: r * 3.6, h: r * 2 }, SeahorseCfg.shell, { lineWidth: 0.85 * s, glossy: true });
        ctx.strokeStyle = SeahorseCfg.shellMid;
        ctx.lineWidth = Math.max(0.6, 0.7 * s);
        for (const k of [-0.45, 0, 0.45]) {
            ctx.beginPath();
            ctx.moveTo(bx + r * 1.9 * (1 - Math.abs(k)), k * r * 0.7);
            ctx.quadraticCurveTo(bx, k * r * 1.15, bx - r * 0.6, k * r * 0.6);
            ctx.stroke();
        }
        ctx.restore();
    },

    // ── Kleiner Reiter-Fisch auf dem Seepferdchen (sitzt bei (0,0) auf der Schulter) ──
    // p = { lw, t, look, mood, arm (Winkel des Lanzenarms), gold }
    rider(ctx, p) {
        const t = p.t, lw = p.lw;
        const flut = Math.sin(t * 9);
        // Schwanzflosse (hinten)
        Art.shape(ctx, c => {
            c.moveTo(-4.2, 0);
            c.quadraticCurveTo(-8.6, -3.4 - flut, -9.4, -0.6);
            c.quadraticCurveTo(-8.6, 2.6 + flut, -4.2, 1.2);
            c.closePath();
        }, { x: -9.4, y: -4, w: 5.6, h: 7 }, SeahorseCfg.fishMid, { lineWidth: lw * 0.8 });
        // Körper
        Art.body(ctx, 0, 0, 5.4, 4.2, SeahorseCfg.fish, { glossy: true, lineWidth: lw, rot: -0.18 });
        Art.body(ctx, 0.6, 1.6, 3.6, 1.9, SeahorseCfg.fishBelly, { highlight: false, lineWidth: lw * 0.6 });
        // Rückenflosse
        Art.shape(ctx, c => {
            c.moveTo(-2.4, -3.4);
            c.quadraticCurveTo(0.2, -7 - flut * 0.8, 2.8, -3.2);
            c.closePath();
        }, { x: -2.6, y: -8, w: 5.6, h: 5 }, SeahorseCfg.fin, { lineWidth: lw * 0.7 });
        // Auge und Mund
        Art.eye(ctx, 2.6, -1.1, 1.7, { x: p.look.x, y: p.look.y }, { angry: p.mood !== 'calm', iris: '#3a2a12' });
        Art.mouth(ctx, 4.6, 1.2, 2.6, p.mood === 'angry' ? 'angry' : 'smile');
        // Arm zur Lanze
        const ax = Math.cos(p.arm) * 6.4, ay = Math.sin(p.arm) * 6.4;
        Art.limb(ctx, 2.4, 0.6, 3 + ax, -0.6 + ay, 1.7, SeahorseCfg.fishMid, { lineWidth: lw * 0.8 });
        return { x: 3 + ax, y: -0.6 + ay };
    },

    // ── Seepferdchen von der Seite, Mittelpunkt (0,0), Schnauze nach rechts ──
    // p = { c, lw, t, mood, look, fin (Flossenschlag), arch (Aufrichten 0..1), puff (0..1 Blase),
    //       gold, pearl, lean }
    seahorse(ctx, p) {
        const c = p.c, lw = p.lw, t = p.t;
        const arch = p.arch || 0;
        const P = [
            { x: 3.4, y: -12.6 - arch * 1.2, r: 5.1 },
            { x: 5.4, y: -6.2, r: 5.8 },
            { x: 1.4, y: -0.4, r: 6.3 },
            { x: -2.2, y: 5.2, r: 4.7 },
            { x: -1.6, y: 9.6, r: 3.0 },
        ];
        const flut = Math.sin(t * 7 + (p.fin || 0));
        // Rückenflosse am Rücken (hinter dem Körper)
        Art.shape(ctx, g => {
            g.moveTo(P[1].x - P[1].r * 0.8, P[1].y);
            for (let i = 0; i <= 4; i++) {
                const k = i / 4;
                g.lineTo(lerp(P[1].x - 5, P[3].x - 3.4, k) - 3.4 - flut * 1.5, lerp(P[1].y, P[3].y, k));
            }
            g.lineTo(P[3].x - P[3].r * 0.7, P[3].y);
            g.closePath();
        }, { x: -11, y: -7, w: 12, h: 14 }, SeahorseCfg.fin, { lineWidth: lw * 0.8 });
        // Körper: eine klare Silhouette aus der Punktfolge
        Art.shape(ctx, g => SeahorseKit.lobedPath(g, P, P.map(q => q.r)),
            { x: -9, y: -18, w: 15, h: 29 }, c.body, { glossy: true, lineWidth: lw });
        // heller Bauch mit Beutellinien
        Art.body(ctx, 2.6, -1.4, 3.1, 4.6, c.belly, { highlight: false, lineWidth: lw * 0.6, rot: 0.25 });
        ctx.strokeStyle = Art.alpha(c.mid, 0.75);
        ctx.lineWidth = Math.max(0.7, lw * 0.6);
        for (const k of [-0.2, 0.5, 1.2]) {
            ctx.beginPath();
            ctx.moveTo(0.4, -4.6 + k * 2.4);
            ctx.quadraticCurveTo(3.2, -3.9 + k * 2.4, 4.9, -4.8 + k * 2.4);
            ctx.stroke();
        }
        // eingerollte Schwanzrute
        const C = { x: 1.9, y: 12.4 };
        const a0 = Math.atan2(P[4].y - C.y, P[4].x - C.x);
        let px = P[4].x, py = P[4].y;
        for (let i = 1; i <= 7; i++) {
            const k = i / 7;
            const a = a0 - k * 4.7;
            const rr = 4.9 * (1 - 0.85 * k);
            const x = C.x + Math.cos(a) * rr, y = C.y + Math.sin(a) * rr;
            Art.limb(ctx, px, py, x, y, Math.max(1.0, 3.1 - k * 2.1), k < 0.5 ? c.body : c.mid, { lineWidth: lw * 0.7 });
            px = x; py = y;
        }
        LateWorldArt.blob(ctx, px, py, 1.3, 1.2, c.mid, lw * 0.7);
        // Perle im Schwanz (Schlüsselträger)
        if (p.pearl) {
            Art.glow(ctx, C.x, C.y, 12, '#fff3c8', 0.5);
            Art.body(ctx, C.x, C.y, 3, 3, SeahorseCfg.pearl, { glossy: true, lineWidth: lw * 0.8 });
            Art.sparkle(ctx, C.x + 1.6, C.y - 1.8, 1.6 + Math.sin(t * 4) * 0.5, '#ffffff', 0.8);
        }
        // Kopf: lange Röhrenschnauze, Scheitelkamm, ein Auge
        Art.limb(ctx, 6.6, -12.4, 14.6, -9.4 - arch * 0.6, 3.6, c.body, { lineWidth: lw });
        Art.body(ctx, 14.9, -9.3 - arch * 0.6, 2, 1.8, c.mid, { highlight: false, lineWidth: lw * 0.8 });
        for (const s of [-1, 0, 1]) {
            Art.body(ctx, 2.2 + s * 2.1, -17.4 + Math.abs(s) * 0.9, 1.2, 1.9, c.dark,
                { highlight: false, lineWidth: lw * 0.6, rot: s * 0.35 });
        }
        // Brustflosse
        Art.shape(ctx, g => {
            g.moveTo(6.4, -8.6);
            g.quadraticCurveTo(9.6 + flut, -6.4, 6.6, -4.2);
            g.closePath();
        }, { x: 6.2, y: -9, w: 4, h: 5 }, SeahorseCfg.fin, { lineWidth: lw * 0.7 });
        const look = p.look || { x: 0, y: 0 };
        if (p.mood === 'dead') LateWorldArt.xEyes(ctx, 4.6, -13.2, 1.5, 0);
        else if (p.mood === 'dizzy') {
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = lw * 0.8;
            ctx.beginPath();
            for (let i = 0; i <= 12; i++) {
                const a = i * 0.8 + t * 6, r = 0.2 + i * 0.12;
                const x = 4.6 + Math.cos(a) * r, y = -13.2 + Math.sin(a) * r;
                if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
            }
            ctx.stroke();
        } else {
            Art.eye(ctx, 4.6, -13.2, 1.9, look, { angry: p.mood === 'angry', iris: SeahorseCfg.eye });
        }
        // Blase an der Schnauze (sichtbare Ansage des Blasenschusses)
        if (p.puff > 0) {
            const r = 1.1 + p.puff * 4.2;
            SeahorseKit.bubbleShape(ctx, 17.6 + p.puff * 1.6, -9.0, r, t);
        }
    },

    // Blase als Kreis mit Glanz und Rand (wird von Figur und Geschoss benutzt)
    bubbleShape(ctx, x, y, r, t) {
        const prev = ctx.globalAlpha;
        ctx.globalAlpha = prev * 0.42;
        ctx.fillStyle = SeahorseCfg.bubble;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(0.6, r), 0, TAU);
        ctx.fill();
        ctx.globalAlpha = prev * 0.9;
        ctx.strokeStyle = SeahorseCfg.bubbleEdge;
        ctx.lineWidth = Math.max(0.8, r * 0.22);
        ctx.stroke();
        ctx.globalAlpha = prev;
        Art.shine(ctx, x - r * 0.34, y - r * 0.4, r * 0.3, r * 0.2, -0.6, 0.8);
        Art.sparkle(ctx, x + r * 0.35, y + r * 0.3, r * 0.28, '#ffffff', 0.5 + 0.3 * Math.sin((t || 0) * 5));
    },

    // Seegras-Büschel, das an einer Stelle wühlt (wo der Drache verschwindet oder auftaucht)
    weed(ctx, x, y, k, n, t) {
        const hgt = 16 + k * 12;
        for (const s of [-1, 0, 1]) {
            const sway = Math.sin(t * (5 + n) + s) * (2.4 + k * 4);
            Art.limb(ctx, x + s * 5, y, x + s * 6 + sway, y - hgt * (0.7 + Math.abs(s) * 0.16),
                3.4 - Math.abs(s) * 0.6, SeahorseCfg.weed, { lineWidth: 1.1 });
        }
    },

    // ── Seedrache: langer blattgrüner Körper, Mitte (0,0), Kopf nach rechts ──
    // p = { lw, t, mood, look, tail: {x,y}|null (Ziel der Schwanzspitze), p2 (Phase 2), squash }
    dragon(ctx, p) {
        const lw = p.lw, t = p.t;
        const N = 8;
        const sp = [];
        for (let i = 0; i < N; i++) {
            const k = i / (N - 1);
            sp.push({
                x: 27 - k * 62,
                y: -3 + Math.sin(k * 3.0 + t * 1.9) * 5.2 * (0.18 + k),
                r: 10.4 - k * 6.0,
            });
        }
        // Schwanz: von der letzten Stützstelle zur Spitze (Vorgabe oder natürlicher Ausschlag)
        const B = sp[N - 1];
        const T = p.tail || { x: B.x - 30, y: B.y + 4 + Math.sin(t * 1.9 + 3.1) * 7 };
        const mid = { x: (B.x + T.x) / 2 - 3, y: (B.y + T.y) / 2 + Math.sin(t * 2.3) * 4 - 4 };
        const tail = [];
        for (let i = 1; i <= 5; i++) {
            const k = i / 5, q = 1 - k;
            tail.push({
                x: q * q * B.x + 2 * q * k * mid.x + k * k * T.x,
                y: q * q * B.y + 2 * q * k * mid.y + k * k * T.y,
                r: B.r * (1 - 0.86 * k),
            });
        }
        const pts = sp.concat(tail);
        const radii = pts.map(q => q.r);
        const sway = Math.sin(t * 2.6);
        // Blattflossen hinter dem Körper (das Erkennungszeichen des Seedrachen)
        for (let i = 1; i < pts.length - 1; i++) {
            const q = pts[i], k = i / pts.length;
            const s = 1 + 0.45 * Math.sin(t * 3.1 + i);
            for (const d of [-1, 1]) {
                const a = (d < 0 ? -1.9 : 1.9) + sway * 0.16 + k * 0.5;
                const L = (7.5 + 5.5 * (1 - k)) * s;
                ctx.save();
                ctx.translate(q.x + Math.cos(a) * q.r * 0.7, q.y + Math.sin(a) * q.r * 0.7);
                ctx.rotate(a);
                Art.shape(ctx, c => {
                    c.moveTo(0, 0);
                    c.quadraticCurveTo(L * 0.5, -L * 0.42, L, 0);
                    c.quadraticCurveTo(L * 0.5, L * 0.36, 0, 0);
                    c.closePath();
                }, { x: 0, y: -L * 0.45, w: L, h: L * 0.85 }, i % 2 ? SeahorseCfg.leafFrill : SeahorseCfg.leaf,
                    { lineWidth: lw * 0.7, highlight: false });
                ctx.restore();
            }
        }
        // Rumpf als eine glatte Silhouette
        Art.shape(ctx, g => SeahorseKit.lobedPath(g, pts, radii),
            { x: -78, y: -22, w: 112, h: 42 }, SeahorseCfg.leaf, { glossy: true, lineWidth: lw });
        // heller Bauch entlang der Unterseite
        ctx.strokeStyle = Art.alpha(SeahorseCfg.leafBelly, 0.85);
        ctx.lineWidth = 3.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let i = 0; i < pts.length; i++) {
            const q = pts[i];
            const x = q.x, y = q.y + q.r * 0.52;
            if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.stroke();
        // Rückenstreifen
        ctx.strokeStyle = Art.alpha(SeahorseCfg.leafDark, 0.5);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i < sp.length; i++) {
            const q = sp[i];
            const x = q.x, y = q.y - q.r * 0.66;
            if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.stroke();
        // Kopf mit langer Röhrenschnauze und Blattkrone
        const hx = sp[0].x, hy = sp[0].y;
        for (const s of [-1, 0, 1]) {
            const a = -1.5 + s * 0.5;
            ctx.save();
            ctx.translate(hx - 3, hy - 6);
            ctx.rotate(a);
            Art.shape(ctx, c => {
                c.moveTo(0, 0);
                c.quadraticCurveTo(5, -3.4, 10.5, 0);
                c.quadraticCurveTo(5, 2.6, 0, 0);
                c.closePath();
            }, { x: 0, y: -3.6, w: 11, h: 7 }, SeahorseCfg.leafFrill, { lineWidth: lw * 0.7, highlight: false });
            ctx.restore();
        }
        Art.body(ctx, hx, hy, 10.8, 8.8, SeahorseCfg.leaf, { glossy: true, lineWidth: lw });
        Art.limb(ctx, hx + 6, hy + 1.5, hx + 21, hy + 7.5, 5.2, SeahorseCfg.leafMid, { lineWidth: lw });
        Art.body(ctx, hx + 21.6, hy + 7.8, 2.6, 2.3, SeahorseCfg.leaf, { highlight: false, lineWidth: lw * 0.8 });
        ctx.strokeStyle = SeahorseCfg.leafDark;
        ctx.lineWidth = Math.max(0.8, lw * 0.7);
        ctx.beginPath();
        ctx.moveTo(hx + 18.5, hy + 8.6);
        ctx.lineTo(hx + 23.4, hy + 8.2);
        ctx.stroke();
        const look = p.look || { x: 0, y: 0 };
        if (p.mood === 'dead') LateWorldArt.xEyes(ctx, hx + 2.4, hy - 2.2, 2, 0);
        else if (p.mood === 'dizzy') {
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = lw;
            ctx.beginPath();
            for (let i = 0; i <= 14; i++) {
                const a = i * 0.75 + t * 6, r = 0.3 + i * 0.16;
                const x = hx + 2.4 + Math.cos(a) * r, y = hy - 2.2 + Math.sin(a) * r;
                if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
            }
            ctx.stroke();
        } else {
            Art.eye(ctx, hx + 2.4, hy - 2.2, 2.6, look,
                { angry: p.mood !== 'calm', iris: p.p2 ? '#ff3b3b' : '#ffd23f' });
        }
        if (p.mood === 'open') Art.mouth(ctx, hx + 15, hy + 4, 7, 'open');
        // Kiemenstriche
        ctx.strokeStyle = Art.alpha(SeahorseCfg.leafDark, 0.55);
        ctx.lineWidth = Math.max(0.7, lw * 0.6);
        for (const s of [0, 1, 2]) {
            ctx.beginPath();
            ctx.moveTo(hx - 4 + s * 2.2, hy - 3.6 + s * 0.5);
            ctx.lineTo(hx - 5.4 + s * 2.2, hy + 3.4 + s * 0.4);
            ctx.stroke();
        }
        return { hx, hy, tip: T };
    },
};

// ══════════════════════════════════════════
// ── Fliegende Blase ──
// ══════════════════════════════════════════

// Wie die anderen Sondergeschosse des Hauses (js/monkey.js, js/bee.js, js/candy.js) ist sie für die
// Engine unsichtbar: weder Marks Spiegel-Schild noch Juris Abwehr fassen sie, den Treffer prüft
// update() selbst.
class SeaBubble extends Projectile {
    constructor(x, y, vx, vy, big) {
        // Eigener Flugeigner (owner 'lobber' wie in js/monkey.js und js/bee.js): die Engine prüft für
        // ihn keinen Treffer, den prüft update() selbst. Sonst dreht Marks Spiegel-Schild
        // (js/upgrades-mark.js) die Blase auf 'player' um, und sie würde Mark selbst verfolgen.
        super(x, y, vx, vy, SEA_BUBBLE_DMG, 'lobber', 110);
        this.seaWorld = true;
        this.big = !!big;
        this.radius = this.big ? 9 : 7;
        this.lifetime = 2.7;
        this.wob = Math.random() * TAU;
    }

    update(dt, world) {
        this.age += dt;
        this.lifetime -= dt;
        this.wob += dt * 6.5;
        // Die Blase treibt langsam hinter Mark her (lenkt nur sanft nach – wer läuft, entkommt).
        // Dreht sie ein Upgrade doch auf 'player', fliegt sie geradeaus weiter und trifft Gegner.
        const p = typeof Game !== 'undefined' ? Game.player : null;
        if (p && !p.dead && this.owner !== 'player') {
            const want = Math.atan2(p.y + p.h / 2 - this.y, p.x + p.w / 2 - this.x);
            const cur = Math.atan2(this.vy, this.vx);
            let diff = want - cur;
            while (diff > Math.PI) diff -= TAU;
            while (diff < -Math.PI) diff += TAU;
            const sp = Math.hypot(this.vx, this.vy);
            const a = cur + clamp(diff, -SEA_BUBBLE_TURN * dt, SEA_BUBBLE_TURN * dt);
            this.vx = Math.cos(a) * sp;
            this.vy = Math.sin(a) * sp;
        }
        // seitliches Wabern, sonst geradeaus
        this.x += (this.vx + Math.sin(this.wob) * 20) * dt;
        this.y += (this.vy + Math.cos(this.wob * 0.8) * 8) * dt;
        if (world && typeof world.isWall === 'function' && world.isWall(this.x, this.y)) { this._pop(); return; }
        if (this._touch()) { this._pop(); return; }
        if (this.lifetime <= 0) this._pop();
    }

    // Platzen auf Mark oder einem Freund
    _touch() {
        if (this.owner === 'player') return false;     // umgelenkt: die Engine trifft damit die Gegner
        const p = typeof Game !== 'undefined' ? Game.player : null;
        if (p && !p.dead) {
            const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
            if (Math.abs(cx - this.x) < this.radius + p.w / 2 && Math.abs(cy - this.y) < this.radius + p.h / 2) {
                SeahorseKit.hurt(p, this.damage, Math.atan2(cy - this.y, cx - this.x), 120);
                return true;
            }
        }
        for (const c of SeahorseKit.friends()) {
            const cw = c.w || 20, ch = c.h || 20;
            const cx = c.x + cw / 2, cy = c.y + ch / 2;
            if (Math.hypot(cx - this.x, cy - this.y) < this.radius + Math.max(cw, ch) * 0.42) {
                SeahorseKit.hitFriend(c, this.damage);
                return true;
            }
        }
        return false;
    }

    _pop() {
        if (this.dead) return;
        this.dead = true;
        SeahorseKit.burst(this.x, this.y, [SeahorseCfg.bubble, '#ffffff', SeahorseCfg.bubbleEdge],
            this.big ? 11 : 7, this.big ? 130 : 95, 0.42, { kind: 'bubble' });
        SeahorseKit.ring(this.x, this.y, SeahorseCfg.bubble, this.radius * 2.1, 0.22, 2.4);
        if (typeof Sound !== 'undefined' && Sound.shoot) Sound.shoot();
    }

    draw(ctx, camera) {
        const g = camera.worldToScreen(this.x, this.y);
        const r = this.radius * (1 + 0.07 * Math.sin(this.wob));
        const prev = ctx.globalAlpha;
        ctx.globalAlpha = prev * clamp(this.lifetime / 0.3, 0, 1);
        Art.glow(ctx, g.x, g.y, r * 2.1, SeahorseCfg.bubble, 0.22);
        SeahorseKit.bubbleShape(ctx, g.x, g.y, r, this.age);
        ctx.globalAlpha = prev;
    }
}

// ══════════════════════════════════════════
// ── Gegner: Seepferdchen-Reiter (und Seepferdchen ohne Reiter) ──
// ══════════════════════════════════════════

// Zwei Auftreten in einer Figur (main.js setzt pro Welt nur diese Klasse ein):
//   MIT Reiter  – der kleine Fisch stößt mit der Muschel-Lanze zu (Vorwarnung: Pfeilspitzen + Bahn).
//   OHNE Reiter – das Seepferdchen schießt Blasen (Vorwarnung: die Blase wächst an der Schnauze).
// Das goldene Schlüsselträger-Seepferdchen ist ohne Reiter und trägt die Perle im Schwanz.
class SeahorseRider extends Enemy {
    constructor(x, y) {
        super(x, y, 30, 34);
        this.hp = 6;
        this.maxHp = 6;
        this.speed = randRange(50, 62);
        this.damage = SEA_LUNGE_DMG;
        this.contactDamage = false;          // gefährlich sind Lanze und Blase, nicht die Berührung
        this.phasesThroughWalls = false;
        this.flying = true;                  // Seepferdchen schweben im Wasser
        this.detectionRange = 320;
        this.fxColor = SeahorseCfg.body;
        this.seed = Math.random() * 10;
        this.face = Math.random() < 0.5 ? 1 : -1;
        this.look = { x: 0, y: 0 };
        this.state = 'drift';
        this.stateT = 0;
        this.stateDur = 0;
        this.cool = randRange(0.8, 2.2);
        this.step = 0;
        this.moving = false;
        this.rider = Math.random() < 0.62;   // ohne Reiter = Blasenschütze
        this.gold = false;                   // goldenes Schlüsselträger-Seepferdchen
        this.aim = null;                     // {x, y, a} angesetzte Stoßrichtung
        this.puff = 0;                       // 0..1: Blase an der Schnauze
        this.lastTarget = null;
        this._keyInit = false;
        this._engaged = false;
    }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    _colors() { return this.gold ? C_SEAHORSE_GOLD : C_SEAHORSE; }

    update(dt, world, player) {
        this.baseUpdate(dt, world);
        if (this.dead) { this.contactDamage = false; return; }
        if (this.isKeyGhost && !this._keyInit) {
            // Schlüsselträger (Flag setzt main.js nach dem Erzeugen): golden, ohne Reiter, Perle im Schwanz
            this._keyInit = true;
            this.gold = true;
            this.rider = false;
            this.hp = this.maxHp = 10;
        }
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        this.moving = false;
        if (this.state !== 'level' && this.state !== 'lunge') {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 6);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 6);
            if (Math.abs(dx) > 6) this.face = dx > 0 ? 1 : -1;
        }
        if (!this._engaged && !player.dead && dist < this.detectionRange) {
            this._engaged = true;
            this._set('hover', 0.55);        // kurzes Aufrichten: Kinder sehen die Figur erst einmal
            return;
        }
        this.stateT -= dt;
        this.contactDamage = this.state === 'lunge';
        switch (this.state) {
            case 'hover':
                this.step += dt * 4;
                if (this.stateT <= 0) this._set('drift', 0);
                break;
            case 'level':
                this.puff = this.rider ? 0 : this._k();
                if (this.stateT <= 0) {
                    if (this.rider) this._startLunge();
                    else this._blow();
                }
                break;
            case 'lunge':
                this._lunge(dt, world);
                if (this.stateT <= 0) this._set('recover', SEA_RECOVER);
                break;
            case 'recover':
                if (this.stateT <= 0) this._set('drift', 0);
                break;
            case 'blow':
                if (this.stateT <= 0) {
                    this.puff = 0;
                    this.cool = this.gold ? randRange(0.9, 1.3) : randRange(1.3, 2.0);
                    this._set('drift', 0);
                }
                break;
            default: this._drift(dt, world, player, dist, dx, dy);
        }
    }

    // Abstand halten, dann Vorwarnung ansetzen
    _drift(dt, world, player, dist, dx, dy) {
        this.puff = 0;
        if (player.dead) {
            this.step += dt * 2;
            Kit915.rush(this, Math.sin(this.step) * this.speed * 0.3 * dt,
                Math.cos(this.step * 0.8) * this.speed * 0.3 * dt, world);
            return;
        }
        this.cool -= dt;
        let vx = 0, vy = 0;
        if (dist > 96) { vx = dx / dist; vy = dy / dist; }         // der Stoß reicht bis ~110 Einheiten
        else if (dist < 46) { vx = -dx / dist; vy = -dy / dist; }
        else { vx = (-dy / dist) * 0.5; vy = (dx / dist) * 0.5; }
        if (vx || vy) {
            Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
            this.moving = true;
            this.step += dt * 5.2;
        } else this.step += dt * 1.6;
        if (this.cool > 0 || dist > 104) return;
        const t = SeahorseKit.pickTarget(this, player, this.lastTarget);
        if (!t) { this.cool = 0.6; return; }
        this.lastTarget = t.ref;
        const a = Math.atan2(t.y - this.centerY(), t.x - this.centerX());
        this.aim = { x: t.x, y: t.y, a };
        if (Math.abs(t.x - this.centerX()) > 4) this.face = t.x > this.centerX() ? 1 : -1;
        this._set('level', this.rider ? SEA_LEVEL : SEA_PUFF);
    }

    // Lanze vorn anlegen und losstoßen
    _startLunge() {
        this._set('lunge', SEA_LUNGE);
        this.contactDamage = true;        // die Lanze liegt ab dem ersten Bild des Stoßes an
        if (typeof Sound !== 'undefined' && Sound.swing) Sound.swing();
    }

    _lunge(dt, world) {
        const a = this.aim ? this.aim.a : (this.face > 0 ? 0 : Math.PI);
        const k = this._k();
        const sp = SEA_LUNGE_SPEED * (1 - k * 0.55);
        Kit915.rush(this, Math.cos(a) * sp * dt, Math.sin(a) * sp * dt, world);
        this.moving = true;
        this.step += dt * 10;
        if (typeof FX !== 'undefined' && Math.random() < dt * 22) {
            FX.burst(this.centerX() - Math.cos(a) * 12, this.centerY() - Math.sin(a) * 12,
                [SeahorseCfg.bubble, '#ffffff'], 1, 30, 0.35, { kind: 'bubble' });
        }
    }

    // Blasen auspusten: eine, das goldene Seepferdchen zwei bis drei
    _blow() {
        const n = this.gold ? (Math.random() < 0.5 ? 3 : 2) : 1;
        const sx = this.centerX() + this.face * 15, sy = this.centerY() - 8;
        for (let i = 0; i < n; i++) {
            const spread = (i - (n - 1) / 2) * 0.24;
            const a = (this.aim ? Math.atan2(this.aim.y - sy, this.aim.x - sx) : (this.face > 0 ? 0 : Math.PI)) + spread;
            SeahorseKit.bubble(sx, sy, a, randRange(88, 104), this.gold && i === 0);
        }
        if (typeof Sound !== 'undefined' && Sound.shoot) Sound.shoot();
        this._set('blow', SEA_BLOW);
    }

    // Ansagen: Warnbahn und Pfeilspitzen vor dem Stoß, Zielkreis beim Zielen
    drawUnder(ctx, camera) {
        if (this.dead || !this.aim) return;
        if (this.state === 'level' && this.rider) {
            const p = camera.worldToScreen(this.centerX(), this.centerY());
            LateWorldArt.lane(ctx, p.x, p.y, this.aim.a, 110, 26, this._k(), SeahorseCfg.warn);
            LateWorldArt.chevrons(ctx, p.x, p.y, this.aim.a, this._k(), SeahorseCfg.warn);
        } else if (this.state === 'lunge') {
            const p = camera.worldToScreen(this.centerX(), this.centerY());
            LateWorldArt.warn(ctx, p.x, p.y, 17, this._k(), SeahorseCfg.warn);
        }
    }

    draw(ctx, camera) {
        const pos = camera.worldToScreen(this.x, this.y);
        const cx = pos.x + this.w / 2;
        const cy = pos.y + this.h / 2;
        ctx.save();
        if (this.dead) {
            if (LateWorldArt.deathPop(ctx, this, cx, cy)) {
                ctx.translate(cx, cy);
                this._body(ctx, true);
            }
            ctx.restore();
            return;
        }
        ctx.translate(cx, cy);
        this._body(ctx, false);
        ctx.restore();
        if (this.isKeyGhost) LateWorldArt.keyBadge(ctx, cx, pos.y - 10 + Math.sin(Art.time * 3 + this.seed) * 2);
    }

    // Seepferdchen (und falls vorhanden sein Reiter) um (0,0)
    _body(ctx, dead) {
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const c = this._colors();
        const k = this._k();
        const level = st === 'level' && this.rider;
        const lunge = st === 'lunge';
        const hover = st === 'hover';
        const puffing = st === 'level' && !this.rider;
        const walk = this.moving && !dead ? Math.sin(this.step * 2) : 0;
        const bob = dead ? 0 : Math.sin(t * 2.2) * 1.1 + (hover ? k * 1.6 : 0) - (lunge ? 1.2 : 0);
        const lean = lunge ? 0.42 : level ? -0.16 : Math.sin(t * 1.6) * 0.05;
        ctx.save();
        ctx.rotate(lean * this.face);        // Neigung in Bildschirmrichtung (vor dem Spiegeln)
        ctx.scale(this.face, 1);
        ctx.translate(0, bob);
        if (this.isKeyGhost && !dead) Art.glow(ctx, 0, -2, 26, SeahorseCfg.gold, 0.3 + 0.1 * Math.sin(t * 3));
        SeahorseKit.seahorse(ctx, {
            c, lw: 1.2, t, fin: this.seed, puff: dead ? 0 : (puffing ? this.puff : 0),
            arch: level ? k : (hover ? k : (lunge ? 1 : 0)),
            pearl: this.gold && !dead,
            mood: dead ? 'dead' : (level || lunge || hover) ? 'angry' : 'calm',
            look: { x: this.look.x * this.face, y: this.look.y },
        });
        if (this.rider && !dead) {
            ctx.save();
            ctx.translate(3.2, -8.4 + bob * 0.4);
            const arm = level ? lerp(-2.5, -0.2, k) : (lunge ? 0.05 : -1.5 + Math.sin(t * 2.4) * 0.2);
            const hand = SeahorseKit.rider(ctx, {
                lw: 1.0, t, arm, look: { x: this.look.x * this.face, y: this.look.y },
                mood: (level || lunge) ? 'angry' : 'calm',
            });
            const la = level ? lerp(-0.9, 0.05, k) : (lunge ? 0.02 : -0.5 + Math.sin(t * 2.4) * 0.15);
            SeahorseKit.lance(ctx, hand.x, hand.y, la, level ? 9 + k * 5 : (lunge ? 15 : 9), 1);
            ctx.restore();
        }
        ctx.restore();
        if (!dead && this.hp <= this.maxHp / 2) {
            // müde Flossen: wenig Leben ist auch im Getümmel zu sehen
            Art.sparkle(ctx, this.face * 12, -18 + Math.sin(t * 4) * 2, 1.8, '#ffffff', 0.5);
        }
    }
}

// ══════════════════════════════════════════
// ── Boss: SEEDRACHE (Endgegner Welt 62) ──
// ══════════════════════════════════════════

class BossSeaDragon extends Enemy {
    constructor(x, y) {
        super(x, y, 104, 84);
        this.hp = 148;                       // wie in den Welten 54 bis 57; bossStarke() rechnet hoch
        this.maxHp = 148;
        this.speed = 34;
        this.damage = 2;
        this.isBoss = true;
        this.contactDamage = true;           // ein sichtbarer Drache haut um – im Seegras nicht
        this.phasesThroughWalls = false;
        this.flying = true;
        this.shadow = { rx: 40, ry: 12, dy: 40, alpha: 0.3 };
        this.fxColor = SeahorseCfg.leaf;
        this.seed = Math.random() * 10;
        this.face = 1;
        this.look = { x: 0, y: 0.2 };
        this.phase = 1;
        this.state = 'intro';
        this.stateT = 1.9;
        this.stateDur = 1.9;
        this.seq = 0;
        this.cool = 0.9;
        this.step = 0;
        this.moving = false;
        this.fade = 1;                       // 1 = sichtbar, 0 = im Seegras
        this.spot = null;                    // Auftauchpunkt
        this.arc = null;                     // {bx, by, a0, a1} Schwungbahn der Schwanzspitze
        this.swirl = 0;                      // Drehung des Strudels
        this.angry = 0;
        this.bigHits = 0;
    }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    // Bildzeit des Bosses läuft mit BOSS_TEMPO – Bewegungen an Mark rechnen in echten Sekunden
    _real(dt) { return dt / (this._tempoEff || this.tempo || 1); }

    // Stützstelle der Körperkurve in lokalen Einheiten (u = 0 Kopf … 1 Schwanzwurzel).
    // Dieselbe Formel wie in SeahorseKit.dragon – Warnkreise und gemalter Schwanz passen zusammen.
    _spinePoint(u) {
        const k = clamp(u, 0, 1);
        const t = Art.time + this.seed;
        return {
            x: 27 - k * 62,
            y: -3 + Math.sin(k * 3.0 + t * 1.9) * 5.2 * (0.18 + k),
        };
    }

    // Weltkoordinaten der Schwanzwurzel (Drehpunkt der Schwanzpeitsche)
    _tailBase() {
        const B = this._spinePoint(1);
        return { x: this.centerX() + B.x * SD_SCALE * this.face, y: this.centerY() + B.y * SD_SCALE };
    }

    // Punkt der Schwungbahn (a = {bx, by, a0, a1}) im Winkel `ang` mit Radius r
    _arcPoint(a, ang, r) { return { x: a.bx + Math.cos(ang) * r, y: a.by + Math.sin(ang) * r }; }

    // Weltpunkt -> lokale Einheiten der Zeichnung (Spiegelung durch face rückgängig machen)
    _toLocal(p) {
        return { x: (p.x - this.centerX()) / SD_SCALE * this.face, y: (p.y - this.centerY()) / SD_SCALE };
    }

    update(dt, world, player) {
        this.baseUpdate(dt, world);
        if (this.dead) { this.contactDamage = true; this.fade = 1; return; }
        this._world = world;
        this._player = player;
        const rt = this._real(dt);
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        if (this.phase === 1 && this.hp <= this.maxHp * 0.5) {
            this.phase = 2;
            this.speed = 46;
            SeahorseKit.burst(mx, my, [SeahorseCfg.leafFrill, '#ffffff', SeahorseCfg.leaf], 22, 190, 0.7, { kind: 'star' });
            SeahorseKit.ring(mx, my, SeahorseCfg.leafFrill, 104, 0.6, 6);
            SeahorseKit.shake(7, 0.4);
            if (typeof Sound !== 'undefined' && Sound.bossIntro) Sound.bossIntro();
        }
        this.angry += ((this.phase === 2 ? 1 : 0) - this.angry) * Math.min(1, dt * 3);
        if (this.state !== 'intro' && this.state !== 'swirlWind' && this.state !== 'whipWind') {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 6);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 6);
            if (Math.abs(dx) > 14 && this.state !== 'hide' && this.state !== 'submerged') {
                this.face = dx > 0 ? 1 : -1;
            }
        }
        this.swirl += dt * (this.state === 'swirl' ? 5.5 : 2.2);
        this.stateT -= dt;
        switch (this.state) {
            case 'intro':
                if (this.stateT <= 0) this._set('walk', 0);
                break;
            case 'walk': this._walk(dt, world, player, dist, dx, dy); break;
            case 'swirlWind':
                if (this.stateT <= 0) this._set('swirl', this.phase === 2 ? SD_SWIRL * 0.85 : SD_SWIRL);
                break;
            case 'swirl': this._swirl(dt, rt, player); break;
            case 'whipWind':
                if (this.stateT <= 0) this._set('whip', SD_WHIP);
                break;
            case 'whip': this._whip(dt, player); break;
            case 'hide':
                this.fade = 1 - this._k();
                if (Math.random() < dt * 26 && typeof FX !== 'undefined') {
                    FX.burst(mx + randRange(-22, 22), my + randRange(-10, 20),
                        [SeahorseCfg.bubble, '#ffffff'], 1, 40, 0.6, { kind: 'bubble' });
                }
                if (this.stateT <= 0) {
                    this.fade = 0;
                    this.contactDamage = false;
                    this.spot = SeahorseKit.spotNear(this, world, 52, 150);
                    this._set('submerged', SD_GONE);
                }
                break;
            case 'submerged':
                if (this.stateT <= 0) this._set('riseWarn', SD_RISE);
                break;
            case 'riseWarn':
                if (this.stateT <= 0) {
                    this.fade = 1;
                    this.contactDamage = true;
                    if (this.spot) {
                        this.x = this.spot.x - this.w / 2;
                        this.y = this.spot.y - this.h / 2;
                    }
                    SeahorseKit.clampToRoom(this);
                    SeahorseKit.burst(this.centerX(), this.centerY(),
                        [SeahorseCfg.bubble, '#ffffff', SeahorseCfg.fin], 18, 170, 0.6, { kind: 'bubble' });
                    SeahorseKit.ring(this.centerX(), this.centerY(), SeahorseCfg.bubble, 66, 0.4, 5);
                    SeahorseKit.shake(4.5, 0.2);
                    this.spot = null;
                    this._set('land', SD_LAND);
                }
                break;
            case 'land':
                if (this.stateT <= 0) this._afterBig();
                break;
            case 'dizzy':
                if (this.stateT <= 0) this._set('walk', 0);
                break;
            default:                        // pant
                if (this.stateT <= 0) this._set('walk', 0);
        }
        SeahorseKit.clampToRoom(this);
    }

    // ── Bewegung im Korallenrondell, dann nächster Angriff ──
    _walk(dt, world, player, dist, dx, dy) {
        this.moving = !player.dead;
        if (player.dead) { this.step += dt * 1.8; return; }
        this.step += dt * 4;
        let vx = 0, vy = 0;
        if (dist > 130) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 70) { vx = -dx / dist; vy = -dy / dist; }
        else { vx = (-dy / dist) * (this.seed > 5 ? 1 : -1); vy = (dx / dist) * (this.seed > 5 ? 1 : -1); }
        Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
        this.cool -= dt;
        if (this.cool <= 0) this._nextAttack(player);
    }

    _nextAttack(player) {
        const cyc = this.phase === 2 ? BossSeaDragon.CYCLE2 : BossSeaDragon.CYCLE1;
        const what = cyc[this.seq % cyc.length];
        this.seq++;
        if (what === 'swirl') this._startSwirl();
        else if (what === 'whip') this._startWhip(player);
        else if (what === 'hide') { this.fade = 1; this._set('hide', SD_HIDE); }
        else this.cool = this.phase === 2 ? 0.5 : 0.95;      // bewusste Verschnaufpause
    }

    // ── a) Blasen-Strudel: Wirbel, der Mark langsam anzieht ──
    _startSwirl() {
        this.swirl = 0;
        this._set('swirlWind', this.phase === 2 ? SD_SWIRL_WIND * 0.85 : SD_SWIRL_WIND);
        if (typeof Sound !== 'undefined' && Sound.powerUp) Sound.powerUp();
    }

    _swirl(dt, rt, player) {
        const cx = this.centerX(), cy = this.centerY();
        if (SeahorseKit.pull(player, cx, cy, this.phase === 2 ? SD_PULL * 1.35 : SD_PULL, rt, this._world)
            && Math.random() < rt * 9 && typeof FX !== 'undefined') {
            const a = Math.random() * TAU, r = randRange(60, SD_SWIRL_R - 8);
            FX.burst(cx + Math.cos(a) * r, cy + Math.sin(a) * r, [SeahorseCfg.bubble, '#ffffff'], 1, 20, 0.4, { kind: 'bubble' });
        }
        if (this.stateT <= 0) this._afterBig();
    }

    // ── b) Schwanzpeitsche: Schwanz hebt sich, Warnkreise, dann peitscht er durch den Bogen ──
    _startWhip(player) {
        const b = this._tailBase();
        const t = SeahorseKit.pickTarget(this, player, null) || { x: this.centerX(), y: this.centerY() };
        const a0 = Math.atan2(t.y - b.y, t.x - b.x) - (this.phase === 2 ? 1.25 : 0.95);
        const a1 = a0 + (this.phase === 2 ? 2.5 : 1.9);
        this.arc = { bx: b.x, by: b.y, a0, a1 };
        this._set('whipWind', this.phase === 2 ? SD_WHIP_WIND * 0.85 : SD_WHIP_WIND);
        if (typeof Sound !== 'undefined' && Sound.swing) Sound.swing();
    }

    // Ziel der Schwanzspitze im laufenden Schwung
    _whipTip(k) {
        const a = this.arc;
        if (!a) return null;
        return this._arcPoint(a, lerp(a.a0, a.a1, clamp(k, 0, 1)), SD_WHIP_R);
    }

    _whip(dt, player) {
        const k = this._k();
        const tip = this._whipTip(k);
        const prev = this._whipPrev || this._whipTip(0);
        if (tip && prev) {
            for (const q of SeahorseKit.targets(player)) {
                const d = BossSeaDragon._distToSeg(q.x, q.y, prev.x, prev.y, tip.x, tip.y);
                if (d > SD_WHIP_HIT) continue;
                const ang = Math.atan2(q.y - tip.y, q.x - tip.x);
                if (q.isPlayer) SeahorseKit.hurt(q.ref, SD_WHIP_DMG, ang, 220);
                else SeahorseKit.hitFriend(q.ref, SD_WHIP_DMG);
                SeahorseKit.burst(q.x, q.y, [SeahorseCfg.leafFrill, '#ffffff'], 9, 150, 0.45, { kind: 'star' });
            }
            if (Math.random() < dt * 30 && typeof FX !== 'undefined') {
                FX.burst(tip.x, tip.y, [SeahorseCfg.leaf, SeahorseCfg.leafFrill, '#ffffff'], 2, 90, 0.35, { kind: 'spark' });
            }
        }
        this._whipPrev = tip;
        if (this.stateT <= 0) {
            this._whipPrev = null;
            SeahorseKit.shake(3.4, 0.14);
            this._afterBig();
        }
    }

    // Abstand eines Punktes zu einer Strecke (der Schwanz peitscht, getroffen wird die Bahn)
    static _distToSeg(px, py, ax, ay, bx, by) {
        const vx = bx - ax, vy = by - ay;
        const len = vx * vx + vy * vy;
        const t = len > 0 ? clamp(((px - ax) * vx + (py - ay) * vy) / len, 0, 1) : 0;
        return Math.hypot(px - (ax + vx * t), py - (ay + vy * t));
    }

    // Nach großen Angriffen: Verschnaufpause – und bei wenig Leben wird er schwindelig.
    _afterBig() {
        this.bigHits++;
        if (this.hp <= this.maxHp * 0.4) {
            this._set('dizzy', 2.2);
            SeahorseKit.burst(this.centerX(), this.centerY() - 14, ['#ffe35a', '#ffffff'], 12, 100, 0.55, { kind: 'star' });
            return;
        }
        if (this.phase === 2 && this.bigHits % 3 === 0) {
            this._set('dizzy', 1.6);
            SeahorseKit.burst(this.centerX(), this.centerY() - 14, ['#ffe35a', '#ffffff'], 9, 90, 0.5, { kind: 'star' });
            return;
        }
        this.cool = this.phase === 2 ? 0.55 : 0.95;
        this._set('pant', this.cool + 0.3);
    }

    // Ansagen (unter allen Figuren, unbeschnitten): Strudel, Schwungbahn, Auftauch-Warnkreis
    drawUnder(ctx, camera) {
        if (this.dead) return;
        const st = this.state;
        const c = camera.worldToScreen(this.centerX(), this.centerY());
        if (st === 'swirlWind' || st === 'swirl') {
            const k = st === 'swirlWind' ? this._k() : 1;
            const R = SD_SWIRL_R;            // derselbe Kreis, bis dahin reicht der Sog
            LateWorldArt.rays(ctx, c.x, c.y, 10, this.swirl * 0.5, R * 0.32, R, st === 'swirl' ? 1 : k, SeahorseCfg.bubble);
            LateWorldArt.warn(ctx, c.x, c.y, R, k, SeahorseCfg.bubble);
            // kreisende Blasen: der Strudel ist als Strudel zu erkennen
            for (let i = 0; i < 9; i++) {
                const a = this.swirl + (i * TAU) / 9;
                const rr = R * (0.32 + 0.62 * (0.5 + 0.5 * Math.sin(this.swirl * 0.8 + i)));
                SeahorseKit.bubbleShape(ctx, c.x + Math.cos(a) * rr, c.y + Math.sin(a) * rr * 0.8,
                    3 + (i % 3), Art.time);
            }
        }
        if (st === 'whipWind' || st === 'whip') {
            const a = this.arc;
            if (!a) return;
            const k = this._k();
            const b = camera.worldToScreen(a.bx, a.by);
            for (let i = 0; i <= 6; i++) {
                const ang = lerp(a.a0, a.a1, i / 6);
                const p = camera.worldToScreen(a.bx + Math.cos(ang) * SD_WHIP_R, a.by + Math.sin(ang) * SD_WHIP_R);
                const done = st === 'whip' && i / 6 <= k;
                LateWorldArt.warn(ctx, p.x, p.y, SD_WHIP_HIT, st === 'whip' ? (done ? 1 : 0.25) : k, SeahorseCfg.warn);
            }
            LateWorldArt.chevrons(ctx, b.x, b.y, lerp(a.a0, a.a1, clamp(k, 0, 1)), k, SeahorseCfg.warn);
        }
        if ((st === 'submerged' || st === 'riseWarn') && this.spot) {
            const p = camera.worldToScreen(this.spot.x, this.spot.y);
            const k = st === 'submerged' ? this._k() * 0.55 : 0.55 + this._k() * 0.45;
            LateWorldArt.warn(ctx, p.x, p.y, SD_SPOT_WARN, k, SeahorseCfg.warn);
            SeahorseKit.weed(ctx, p.x, p.y + 16, st === 'riseWarn' ? 1 : 0.45, st === 'riseWarn' ? 3 : 1, Art.time);
            for (let i = 0; i < 4; i++) {
                const rise = ((Art.time * 0.9 + i * 0.27) % 1);
                SeahorseKit.bubbleShape(ctx, p.x + Math.sin(i * 2.1 + Art.time * 2) * 10,
                    p.y + 14 - rise * 40, 2.6 + (i % 2), Art.time);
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
            ctx.translate(cx, pos.y + this.h / 2);
            this._body(ctx, true);
            ctx.restore();
            return;
        }
        if (this.fade <= 0.02) {
            // im Seegras: nur die Blasen, die aufsteigen (der Warnkreis liegt in drawUnder)
            const t = Art.time + this.seed;
            for (let i = 0; i < 3; i++) {
                const rise = ((t * 0.8 + i * 0.33) % 1);
                SeahorseKit.bubbleShape(ctx, cx + Math.sin(i * 2.4 + t * 2) * 12,
                    pos.y + this.h / 2 + 18 - rise * 36, 2.8 + (i % 2), t);
            }
            ctx.restore();
            return;
        }
        ctx.globalAlpha *= clamp(this.fade, 0, 1);
        ctx.translate(cx, pos.y + this.h / 2);
        this._body(ctx, false);
        ctx.restore();
    }

    // Seedrache um (0,0): langer blattgrüner Körper, Blattflossen, Röhrenschnauze
    _body(ctx, dead) {
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const p2 = this.phase === 2;
        const k = this._k();
        const dizzy = st === 'dizzy';
        const rest = st === 'pant' || st === 'land';
        const swirl = st === 'swirlWind' || st === 'swirl';
        const whipWind = st === 'whipWind';
        const whip = st === 'whip';
        // Schwanzspitze: im Schwung der Bogen, beim Ausholen der Anfang des Bogens
        let tail = null;
        if (whipWind && this.arc) tail = this._toLocal(this._arcPoint(this.arc, this.arc.a0, SD_WHIP_R * 0.92));
        else if (whip && this.arc) tail = this._toLocal(this._whipTip(k) || { x: this.centerX(), y: this.centerY() });
        const lift = dizzy ? Math.sin(t * 5) * 3 : 0;
        ctx.save();
        ctx.rotate(dizzy ? Math.sin(t * 4) * 0.07 : (swirl ? Math.sin(t * 3) * 0.03 : 0));
        ctx.translate(0, lift + (rest ? 2 : 0) - (swirl ? k * 2 : 0));
        ctx.scale(this.face * SD_SCALE, SD_SCALE);
        if (p2 && !dead) Art.glow(ctx, 0, 0, 54, SeahorseCfg.leafFrill, 0.15 * this.angry + 0.05 * Math.sin(t * 6));
        if (swirl) Art.glow(ctx, 0, 0, 40 + 26 * k, SeahorseCfg.bubble, 0.14 + 0.2 * k);
        const mood = dead ? 'dead' : dizzy ? 'dizzy'
            : (whipWind || whip || swirl || st === 'intro' || st === 'hide' || st === 'land') ? 'open'
                : rest ? 'tired' : 'angry';
        const h = SeahorseKit.dragon(ctx, {
            lw: 1.3, t, tail, p2,
            mood: mood === 'tired' ? 'calm' : mood,
            look: { x: this.look.x * this.face, y: this.look.y },
        });
        ctx.restore();
        if (dizzy && !dead) LateWorldArt.dizzy(ctx, 1.6 * SD_SCALE * this.face, (-34) * SD_SCALE, 26, 5);
        if (!dead && p2 && !dizzy) {
            Art.sparkle(ctx, (h.hx + 4) * SD_SCALE * this.face, (h.hy - 9) * SD_SCALE,
                3 + Math.sin(t * 7) * 1.2, '#e8ffb0', 0.8);
        }
    }
}

BossSeaDragon.CYCLE1 = ['swirl', 'walk', 'whip', 'hide', 'walk'];
BossSeaDragon.CYCLE2 = ['swirl', 'whip', 'hide', 'whip'];
