// ── Welt 73: Piratenbucht (ausgedacht von Claude, 02.12.2026) ──
// Die Platzhalter des Geruests sind durch echte Figuren ersetzt (Auftrag w73, Qwen, 02.12.2026).
// Aussehen nach welt-73.png, Zeichencode aus welten-entwurf.html (?w=73: skelettpirat, kokosnuss,
// kapitaenkrake), Masse auf die Figurgroessen im Spiel umgerechnet. Ein Kind erkennt alle drei auf
// den ersten Blick: Skelettpirat mit gestreiftem Hemd, blauem Kopftuch und Saebel - der
// Schluesseltraeger mit goldenem Dreispitz und Papagei - und Kapitaeln Krake als lila Krake mit
// Piratenhut und Augenklappe.
//
// SKELETPIRAT  - aus der Naehe ein Saebelhieb (der rote Kreis am Ziel ist genau die Hiebflaeche),
//                aus der Ferne wirft er eine Kokosnuss im Bogen: die Landestelle liegt als Schatten
//                am Boden, ehe die Nuss dort aufschlaegt, und steht danach genau in diesem Kreis.
// SCHLUESSELTRAETER - derselbe Pirat mit goldenem Dreispitz und gruendem Papagei auf der Schulter:
//                haelt mehr aus und laeuft schneller (Farbvariante wie die goldene Biene in Welt 56).
//
// Boss KAPITAEN KRAKE (148 LP vor der zentralen Hochrechnung in js/main.js, zwei Phasen):
//   Tentakelschlag - an mehreren angesagten Stellen schiesst ein Tentakel aus dem Boden; der rote
//     Warnkreis ist genau der Kreis, in dem er Schaden macht.
//   Tintenpfuetze  - auf Mark und die Freunde liegt je ein Warnkreis, dorthin fliegt ein Tintenkleks
//     und wird zur dunklen Pfuetze. Wer darin steht, wird langsamer (derselbe Weg wie der Honig in
//     Welt 56: player.applySlow). Die Pfuetze zieht KEIN Leben ab und bleibt in Normalzeit gut
//     zwei Sekunden (PBU_INK_LIFE in Boss-Zeit; Extra-Modi mit hoeherem Boss-Tempo trocknen sie frueher).
//   Phase 2 (halbe LP): schneller, mehr Tentakel, mehr Pfuetzen.
//
// Nur die Wirkungen, die in der Beschreibung stehen: Schaden und Langsamkeit. Kein Gift, kein
// Schlaf, keine Betaeubung, kein neuer Zustand, kein Wegschubsen. Die zentrale Mindestdauer fuer
// Ansagen (BOSS_TELL_MIN in js/main.js) gilt: jede Vorwarnung des Bosses traegt einen Namen aus
// BOSS_TELL_STATE (`...Wind`). Schaden macht am Boss nur, was angesagt ist (contactDamage = false).
// Freunde verschwinden nie: ein toedlicher Treffer haut Juri und das Krokodil nur um (knockOut).
//
// Angriff mit echter Laufzeit (die Tinte fliegt durch den Raum) laeuft in echter Zeit als Geschoss -
// BOSS_TEMPO in js/main.js beschleunigt nur den Boss selbst, nicht seine Geschosse.

const PbuCfg = {
    bone: '#f4ecd8', boneMid: '#ddd0b4', boneInk: '#5a4a3a',
    shirt: '#ffffff', stripe: '#e0262f',
    bandana: '#2f6bff', bandanaDark: '#14307a',
    boots: '#2a1a10', bootsMid: '#41291a',
    sabre: '#d8e0ea', sabreMid: '#aab6c6', sabreInk: '#4a5468',
    coco: '#7a4a1a', cocoDark: '#3a200a', cocoLight: '#a86a2c',
    gold: '#ffd23f', goldDark: '#8a6a00',
    parrot: '#2fbf5f', parrotDark: '#155a20', parrotRed: '#e0262f',
    eyeGlow: '#7fffd0',
    krake: '#c07aff', krakeMid: '#a85ae0', krakeDeep: '#7a2ab8', krakeInk: '#3a0a5a',
    krakeSucker: '#f0c8ff',
    hat: '#2b1a12', hatDark: '#0a0503', hatBand: '#ffd23f',
    patch: '#14100f',
    ink: '#240a34', inkMid: '#3c1450', inkShine: '#7a4a9a',
    warn: '#ff5a3d',            // rot = gleich haut es zu oder schlägt eine Nuss auf
    warnInk: '#a86aff',         // lila = gleich platscht Tinte
    eye: '#fff6e2', iris: '#ffd23f',
};

// Leben des Schluesseltraegers: eigener Wert im Klassenbau, main.js:_harteGegner (js/main.js:1666)
// rechnet darauf die zentrale Zahl (FOE_HP) - wie beim einfachen Skelett, nur von einem hoeheren
// Wert aus. Der Schlussel faellt beim Tod (js/main.js:2443), weil main.js `isKeyGhost` setzt.
const PBU_KEY_HP = 11;

// Hoechstens so viele eigene Dinge gleichzeitig unterwegs (wie die Gifttropfen in Welt 53)
const PBU_COCO_CAP = 12;
const PBU_TENT_CAP = 8;
const PBU_INK_CAP = 5;
const PBU_POOL_CAP = 6;

// Eine Zahl pro Angriff: Zeichnen und Trefferrechnung lesen dieselbe Konstante (Hausregel Welt 62).
const PBU_SLASH_R = 34;          // Kreis des Saebelhiebs (Ansage = Treffer)
const PBU_SLASH_NEAR = 92;       // ab hier versucht der Pirat den Hieb statt den Wurf
const PBU_COCO_R = 24;           // Landekreis der Kokosnuss (Ansage = Treffer)
const PBU_COCO_SPEED = 215;      // echte Fluggeschwindigkeit der Kokosnuss (px/s)
const PBU_TENT_R = 46;           // Kreis des Tentakelschlags (Ansage = Treffer)
const PBU_INK_R = 34;            // Radius einer Tintenpfuetze (Ansage = Treffer)
// Die Pfuetze liegt in der Zeit des Bosses (sein update laeuft mit BOSS_TEMPO), Mark sieht sie gut
// zwei Sekunden: 7,0 geteilt durch 3,45 sind 2,0 echte Sekunden.
const PBU_INK_LIFE = 7.0;
const PBU_INK_SLOW = 0.55;       // wer darin steht, laeuft mit 55 % Tempo
const PBU_INK_STEP = 0.4;        // so oft am Tag wird das Langsamsein aufgefrischt

// Zeichenmasze: der Entwurf ist in seinen eigenen Einheiten gezeichnet (Fusspunkt 0,0) und wird auf
// die Groesse im Spiel herunterskaliert - kleine Figur 47 px, Boss gut 110 px ueber dem Fusspunkt.
const PBU_SMALL_S = 0.4;
const PBU_BOSS_S = 0.28;

const PbuArt = {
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
        this.burst(c.x + (c.w || 20) / 2, c.y + (c.h || 20) / 2, [PbuCfg.boneInk, '#ffffff'], 9, 130, 0.42, { kind: 'star' });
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

    // Flaeche: zieht Mark und den Freunden Leben ab, wer ausserhalb des Kreises steht, bleibt
    // verschont - der Kreis ist genau die angesagte Flaeche. Jeder wird hochstens einmal getroffen.
    areaHit(x, y, R, amount, hit) {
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

    // Langsamer in der Tinte: Mark ueber den vorhandenen Helfer player.applySlow (wie der Honig in
    // js/bee.js und der Eisball in js/main.js). Die Freunde bleiben unberuehrt - die Beschreibung
    // nennt nur "langsamer".
    slowAround(x, y, R) {
        const player = typeof Game !== 'undefined' ? Game.player : null;
        if (!player || player.dead || typeof player.applySlow !== 'function') return false;
        if (Math.hypot(player.x + player.w / 2 - x, player.y + player.h / 2 - y) > R) return false;
        player.applySlow(PBU_INK_STEP, PBU_INK_SLOW);
        return true;
    },

    // Innenraum des Boss-Raums (nur im echten Bosskampf), sonst null.
    room(world) {
        if (typeof Game === 'undefined' || !Game.bossActive || Game.bossDefeated ||
            typeof Game._bossRoomRect !== 'function') return null;
        // drawUnder bekommt keine Welt mit: ohne Argument bleibt die aktuelle massgeblich.
        if (world && Game.world !== world) return null;
        return Game._bossRoomRect();
    },

    // Figur in den Boss-Raum zwingen (Bosse verlassen den Raum nie).
    clampToRoom(e, world) {
        const r = this.room(world);
        if (!r) return;
        e.x = clamp(e.x, r.x + 2, r.x + r.w - e.w - 2);
        e.y = clamp(e.y, r.y + 2, r.y + r.h - e.h - 2);
    },

    // Freier Punkt in der Welt (fuer Tentakel- und Tintenpunkte)?
    free(world, x, y, r) {
        if (!world || !world.collideRect) return true;
        return world.collideRect({ x: x - r, y: y - r, w: r * 2, h: r * 2 }).length === 0;
    },

    // Nicht mehr als `cap` eigene Dinge dieser Art gleichzeitig unterwegs
    unterCap(list, cap, K) {
        if (!list) return false;
        let n = 0;
        for (const p of list) if (!p.dead && p instanceof K) n++;
        return n < cap;
    },

    // ── Kokosnuss (Wurf des Skelettpiraten) ──
    kokosnuss(ctx, x, y, r) {
        Art.body(ctx, x, y, r, r, PbuCfg.coco, { lineWidth: Math.max(1, r * 0.22) });
        ctx.fillStyle = PbuCfg.cocoDark;
        for (const s of [[-0.3, -0.2], [0.12, -0.36], [-0.05, 0.18]]) {
            ctx.beginPath();
            ctx.arc(x + r * s[0], y + r * s[1], r * 0.16, 0, TAU);
            ctx.fill();
        }
        // faserige Schale
        ctx.strokeStyle = Art.alpha(PbuCfg.cocoDark, 0.55);
        ctx.lineWidth = Math.max(0.7, r * 0.13);
        for (const s of [-1, 1]) {
            ctx.beginPath();
            ctx.arc(x + s * r * 0.55, y + r * 0.1, r * 0.7, -0.9, 0.9);
            ctx.stroke();
        }
        Art.shine(ctx, x - r * 0.34, y - r * 0.42, r * 0.3, r * 0.18, -0.5, 0.5);
    },

    // ── ein Tentakel: von (x0,y0) nach (x1,y1), unten dick, oben duenn, mit Saugnaepfen ──
    tentakel(ctx, x0, y0, x1, y1, bend, w0, color, lw, suckColor) {
        const mx = (x0 + x1) / 2 + bend, my = (y0 + y1) / 2;
        const w1 = w0 * 0.26;
        Art.shape(ctx, c => {
            c.moveTo(x0, y0 - w0);
            c.quadraticCurveTo(mx, my - w0 * 0.55, x1, y1 - w1);
            c.quadraticCurveTo(x1 + w1 * 1.4, y1, x1, y1 + w1);
            c.quadraticCurveTo(mx, my + w0 * 0.55, x0, y0 + w0);
            c.quadraticCurveTo(x0 - w0 * 0.7, y0, x0, y0 - w0);
            c.closePath();
        }, { x: Math.min(x0, x1, mx) - w0, y: Math.min(y0, y1) - w0, w: Math.abs(x1 - x0) + w0 * 3, h: Math.abs(y1 - y0) + w0 * 2 },
            color, { lineWidth: lw });
        if (!suckColor) return;
        ctx.fillStyle = suckColor;
        for (let i = 1; i <= 3; i++) {
            const k = i / 4;
            const px = (1 - k) * (1 - k) * x0 + 2 * (1 - k) * k * mx + k * k * x1;
            const py = (1 - k) * (1 - k) * y0 + 2 * (1 - k) * k * my + k * k * y1;
            ctx.beginPath();
            ctx.arc(px, py, w0 * (0.3 - k * 0.14), 0, TAU);
            ctx.fill();
        }
    },

    // ── Tintenpfuetze: dunkle Lache mit nassem Rand und zwei Blaeschen ──
    pfuetze(ctx, x, y, r, rest, seed) {
        const wob = Math.sin(Art.time * 2 + seed) * 0.05;
        Art.glow(ctx, x, y, r * 1.5, PbuCfg.inkMid, 0.35);
        ctx.fillStyle = PbuCfg.ink;
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * (0.34 + wob), 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = Art.alpha(PbuCfg.krakeMid, 0.55 + 0.3 * rest);
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = Art.alpha(PbuCfg.inkShine, 0.55);
        ctx.beginPath();
        ctx.ellipse(x - r * 0.3, y - r * 0.09, r * 0.3, r * 0.09, -0.2, 0, TAU);
        ctx.fill();
        for (let i = 0; i < 2; i++) {
            const a = Art.time * 1.6 + seed + i * 2.4;
            ctx.fillStyle = Art.alpha(PbuCfg.krakeMid, 0.4);
            ctx.beginPath();
            ctx.arc(x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.13, r * 0.08, 0, TAU);
            ctx.fill();
        }
    },

    // ── Skelettpirat von vorn, Fusspunkt (0, 0), in Entwurfs-Einheiten (Kopf nach oben negativ) ──
    // p = { lw, t, mood, look, gold, swing (0..1 Saebel), walk, bob, hat: 'bandana'|'dreispitz' }
    figur(ctx, p) {
        const lw = p.lw, t = p.t;
        const mood = p.mood || 'calm';
        const ink = PbuCfg.boneInk;
        const step = p.walk || 0;
        const bob = p.bob || 0;
        const hip = -30 + bob * 0.3;

        // ── Beine (Knochen) mit Stiefeln ──
        for (const s of [-1, 1]) {
            const lift = Math.max(0, s * step) * 4;
            const bx = s * 10;
            Art.limb(ctx, bx, hip, bx, -6 - lift, 5.4, PbuCfg.bone, { lineWidth: lw });
            Art.body(ctx, bx + 4, -4 - lift * 0.5, 9.5, 4.6, PbuCfg.boots, { lineWidth: lw * 0.85 });
        }

        // ── Hemd: weiss mit roten Streifen (das Piraten-Merkmal) ──
        const sy = -70 + bob * 0.2;
        Art.box(ctx, -20, sy, 40, 42, 12, PbuCfg.shirt, { lineWidth: lw });
        for (let i = 0; i < 4; i++) {
            const inset = (i === 0 || i === 3) ? 5 : 1;
            Art.box(ctx, -20 + inset, sy + 4 + i * 11, 40 - inset * 2, 5, 2.2, PbuCfg.stripe,
                { outline: false, highlight: false, flat: true });
        }
        // Umriss ueber den Streifen noch einmal, sonst wirkt das Hemd nach innen ausgeschnitten
        ctx.lineWidth = lw;
        ctx.strokeStyle = Art.ink(PbuCfg.shirt);
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.roundRect(-20, sy, 40, 42, 12);
        ctx.stroke();

        // ── Arme (Knochen), der rechte haelt den Saebel ──
        const swing = clamp(p.swing || 0, 0, 1);
        const handA = { x: -24, y: -46 + Math.sin(t * 2.4) * 1.2 };
        Art.limb(ctx, -16, -64, handA.x, handA.y, 5, PbuCfg.bone, { lineWidth: lw });
        Art.body(ctx, handA.x, handA.y, 3.4, 3.2, PbuCfg.bone, { lineWidth: lw * 0.8 });
        const armA = -2.3 + swing * 2.6;                  // Schulter aus: gehoben -> Geschwungen
        const handB = { x: 17 + Math.cos(armA) * 20, y: -60 + Math.sin(armA) * 20 };
        Art.limb(ctx, 16, -64, handB.x, handB.y, 5, PbuCfg.bone, { lineWidth: lw });
        Art.body(ctx, handB.x, handB.y, 3.4, 3.2, PbuCfg.bone, { lineWidth: lw * 0.8 });

        // ── Saebel in der Rechten: Griff, Parierstange, gekruemmte Klinge ──
        ctx.save();
        ctx.translate(handB.x, handB.y);
        ctx.rotate(armA * 0.75 - 0.25);
        Art.limb(ctx, -3, 0, 6, 0, 4.2, PbuCfg.boots, { lineWidth: lw * 0.7 });
        Art.limb(ctx, 5, -5, 5, 5, 3.4, PbuCfg.sabreMid, { lineWidth: lw * 0.7 });
        Art.shape(ctx, c => {
            c.moveTo(6, -3);
            c.quadraticCurveTo(34, -14, 33, -40);
            c.quadraticCurveTo(26, -16, 6, 4);
            c.closePath();
        }, { x: 6, y: -42, w: 30, h: 48 }, PbuCfg.sabre, { lineWidth: lw * 0.9 });
        ctx.strokeStyle = Art.alpha('#ffffff', 0.6);
        ctx.lineWidth = lw * 0.5;
        ctx.beginPath();
        ctx.moveTo(9, -2);
        ctx.quadraticCurveTo(28, -13, 30, -33);
        ctx.stroke();
        ctx.restore();

        // ── Schaedel ──
        const sky = -90 + bob * 0.35;
        Art.body(ctx, 0, sky, 20, 19, PbuCfg.bone, { glossy: true, lineWidth: lw });
        Art.body(ctx, 0, sky + 12, 12, 7.4, PbuCfg.bone, { lineWidth: lw * 0.9, highlight: false });
        for (const s of [-1, 1]) {
            Art.body(ctx, s * 7.4, sky - 2, 6, 7, '#1a1010', { highlight: false, outline: ink, lineWidth: lw * 0.5 });
            if (mood === 'dead') {
                LateWorldArt.xEyes(ctx, s * 7.4, sky - 2, 2.6, 0);
            } else {
                const glow = p.gold ? PbuCfg.gold : PbuCfg.eyeGlow;
                Art.body(ctx, s * 7.4 + 1, sky - 2, 2.2, 2.2, glow, { outline: false, highlight: false, flat: true });
                if (p.gold) Art.glow(ctx, s * 7.4 + 1, sky - 2, 7, glow, 0.5 + 0.15 * Math.sin(t * 3));
            }
        }
        // Nase und Zaehne
        ctx.fillStyle = '#1a1010';
        ctx.beginPath();
        ctx.moveTo(-3, sky + 8);
        ctx.lineTo(3, sky + 8);
        ctx.lineTo(0, sky + 4);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = ink;
        ctx.lineWidth = lw * 0.45;
        for (let i = -2; i <= 2; i++) {
            ctx.beginPath();
            ctx.moveTo(i * 4, sky + 10);
            ctx.lineTo(i * 4, sky + 15);
            ctx.stroke();
        }

        // ── Kopfbedeckung: blaues Kopftuch oder goldener Dreispitz mit Papagei ──
        if (p.hat === 'dreispitz') {
            Art.shape(ctx, c => {
                c.moveTo(-30, sky - 12);
                c.quadraticCurveTo(0, sky - 50, 32, sky - 12);
                c.quadraticCurveTo(0, sky - 22, -30, sky - 12);
                c.closePath();
            }, { x: -30, y: sky - 50, w: 62, h: 40 }, PbuCfg.gold, { glossy: true, lineWidth: lw * 0.9 });
            ctx.strokeStyle = PbuCfg.goldDark;
            ctx.lineWidth = lw * 0.8;
            ctx.beginPath();
            ctx.moveTo(-24, sky - 14);
            ctx.quadraticCurveTo(0, sky - 25, 26, sky - 14);
            ctx.stroke();
            // gruener Papagei auf der linken Schulter: Leib, Fluegel, langer Schwanz, roter Scheitel
            Art.limb(ctx, -32, -70, -42, -48, 4.4, PbuCfg.parrot, { lineWidth: lw * 0.6 });
            Art.body(ctx, -28, -78, 11, 15, PbuCfg.parrot, { lineWidth: lw * 0.85 });
            Art.body(ctx, -31, -75, 6, 9.5, PbuCfg.parrotDark, { lineWidth: lw * 0.5, highlight: false });
            Art.body(ctx, -28, -93, 8.4, 8.4, PbuCfg.parrotRed, { lineWidth: lw * 0.8 });
            Art.shape(ctx, c => {
                c.moveTo(-21, -95);
                c.lineTo(-11, -91);
                c.lineTo(-21, -87);
                c.closePath();
            }, { x: -21, y: -95, w: 10, h: 8 }, PbuCfg.gold, { lineWidth: lw * 0.55 });
            ctx.fillStyle = '#12080f';
            ctx.beginPath();
            ctx.arc(-30, -95, 2, 0, TAU);
            ctx.fill();
        } else {
            Art.shape(ctx, c => {
                c.moveTo(-21, sky - 6);
                c.quadraticCurveTo(0, sky - 32, 21, sky - 6);
                c.closePath();
            }, { x: -21, y: sky - 32, w: 42, h: 27 }, PbuCfg.bandana, { glossy: true, lineWidth: lw * 0.9 });
            Art.limb(ctx, -20, sky - 7, -30, sky + 4, 4, PbuCfg.bandanaDark, { lineWidth: lw * 0.6 });
            ctx.fillStyle = PbuCfg.shirt;
            for (const s of [[-6, -14], [6, -17]]) {
                ctx.beginPath();
                ctx.arc(s[0], sky + s[1], 2.4, 0, TAU);
                ctx.fill();
            }
        }
        return { sky, handB };
    },

    // ── Kapitaeln Krake von vorn, Fusspunkt (0, 0), in Entwurfs-Einheiten ──
    // p = { lw, t, mood, look, red, lift (Tentakel hoch), spit (Tinte spucken), bob }
    krake(ctx, p) {
        const lw = p.lw, t = p.t;
        const mood = p.mood || 'calm';
        const ink = PbuCfg.krakeInk;
        const bob = p.bob || 0;
        const lift = clamp(p.lift || 0, 0, 1);
        const spit = clamp(p.spit || 0, 0, 1);
        const hy = -206 + bob;

        // ── sechs Tentakel um den Fusspunkt: im Angriff heben sie sich ──
        for (let i = 0; i < 6; i++) {
            const s = i - 2.5;
            const bx = s * 34;
            const tx = bx + s * 34;
            const ty = -6 - lift * (26 + Math.abs(s) * 9) - Math.sin(t * 2 + i) * 3;
            PbuArt.tentakel(ctx, bx, -84 + bob, tx, ty, s * 16, 22 - Math.abs(s) * 2,
                i % 2 ? PbuCfg.krakeMid : PbuCfg.krake, lw, PbuCfg.krakeSucker);
        }

        // ── Kopf (Mantel) mit Saugnapf-Punkten und Glanz ──
        Art.body(ctx, -20, hy, 118, 124, PbuCfg.krake, { glossy: true, lineWidth: lw });
        ctx.fillStyle = Art.alpha(PbuCfg.krakeDeep, 0.5);
        for (const s of [[-92, -60, 15], [-70, 34, 11], [58, -74, 12], [76, 22, 9]]) {
            ctx.beginPath();
            ctx.ellipse(-20 + s[0], hy + s[1], s[2], s[2] * 0.8, 0, 0, TAU);
            ctx.fill();
        }
        Art.shine(ctx, -66, hy - 62, 30, 18, -0.5, 0.3);

        // ── Mund ──
        Art.mouth(ctx, -6, hy + 66, 46, mood === 'attack' ? 'angry' : 'smile', { color: ink });

        // ── Augenklappe (links) und das eine Auge (rechts) ──
        Art.limb(ctx, -126, hy - 44, 44, hy + 42, 6, PbuCfg.patch, { lineWidth: lw * 0.6, outline: false });
        Art.body(ctx, -54, hy + 1, 24, 21, PbuCfg.patch, { outline: ink, lineWidth: lw * 0.8, highlight: false });
        if (mood === 'dead') {
            // das eine Auge des Kraken: ein einziges X
            ctx.strokeStyle = PbuCfg.krakeInk;
            ctx.lineWidth = 5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(26 - 11, hy - 6);
            ctx.lineTo(26 + 11, hy + 16);
            ctx.moveTo(26 + 11, hy - 6);
            ctx.lineTo(26 - 11, hy + 16);
            ctx.stroke();
        } else {
            Art.eye(ctx, 26, hy + 5, 26, { x: p.look.x, y: p.look.y }, {
                iris: p.red ? '#ff3b3b' : PbuCfg.iris, sclera: PbuCfg.eye,
                angry: mood === 'attack', side: 'right',
                open: mood === 'tired' ? 0.5 : 1,
            });
        }
        if (p.red && mood !== 'dead') Art.glow(ctx, 26, hy + 5, 34, '#ff3b3b', 0.24);

        // ── Piratenhut mit Totenkopf und goldener Borte ──
        const chy = hy - 96 + bob * 0.4;
        Art.shape(ctx, c => {
            c.moveTo(-150, chy + 8);
            c.quadraticCurveTo(-20, chy - 108, 112, chy + 8);
            c.quadraticCurveTo(-20, chy - 32, -150, chy + 8);
            c.closePath();
        }, { x: -150, y: chy - 108, w: 262, h: 120 }, PbuCfg.hat, { glossy: true, lineWidth: lw });
        ctx.strokeStyle = PbuCfg.hatBand;
        ctx.lineWidth = lw * 1.1;
        ctx.beginPath();
        ctx.moveTo(-128, chy + 4);
        ctx.quadraticCurveTo(-20, chy - 28, 92, chy + 4);
        ctx.stroke();
        // Totenkopf mit gekreuzten Knochen auf der Hutkrempe
        Art.body(ctx, -20, chy - 50, 14, 13, '#ffffff', { lineWidth: lw * 0.7, highlight: false });
        ctx.fillStyle = PbuCfg.hatDark;
        for (const s of [-1, 1]) {
            ctx.beginPath();
            ctx.arc(-20 + s * 5.4, chy - 52, 3.2, 0, TAU);
            ctx.fill();
        }
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = lw * 0.9;
        for (const s of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(-20 + s * 4, chy - 38);
            ctx.lineTo(-20 - s * 20, chy - 30);
            ctx.stroke();
        }

        // ── hochgereckter Fangarm beim Tintenspucken ──
        if (spit > 0.01) {
            const ax = 74, ay = hy + 54 - spit * 30;
            PbuArt.tentakel(ctx, 60, hy + 96, ax + 26, ay, 26 * spit, 20, PbuCfg.krakeMid, lw, PbuCfg.krakeSucker);
            Art.glow(ctx, ax + 26, ay, 26, PbuCfg.inkMid, 0.4 * spit);
        }
        return { hy, chy };
    },
};

// ══════════════════════════════════════════
// ── Kokosnuss im Bogen (Wurf des Skelettpiraten) ──
// ══════════════════════════════════════════

// Fliegt im Bogen auf den vorher angesagten Punkt und schlaegt genau dort auf: der Schatten am
// Boden war der Trefferbereich. Eigener Treffer (owner 'lobber' wie der Gummiklex in js/candy.js):
// die Engine prueft fuer ihn keine Treffer, und Marks Spiegel-Schild (js/upgrades-mark.js) kann
// ihn nicht umdrehen. Er fliegt ueber Maueuer hinweg - darum rechnet er seine Bahn selbst und
// laesst main.js' Wandpruefung aus.
class PbuKokosnuss extends Projectile {
    constructor(x, y, tx, ty, damage) {
        const d = Math.hypot(tx - x, ty - y) || 1;
        super(x, y, ((tx - x) / d) * PBU_COCO_SPEED, ((ty - y) / d) * PBU_COCO_SPEED, damage || 1, 'lobber', 110);
        this.x0 = x; this.y0 = y;
        this.tx = tx; this.ty = ty;
        this.flight = Math.max(0.2, d / PBU_COCO_SPEED);
        this.lifetime = this.flight + 0.3;
        this.radius = 9;
        this.arc = 40 + d * 0.34;
        this.spin = Math.random() * TAU;
        this.gelandet = false;
    }

    update(dt) {
        this.age += dt;
        this.lifetime -= dt;
        this.spin += dt * 7.5;
        const k = clamp(this.age / this.flight, 0, 1);
        this.x = this.x0 + (this.tx - this.x0) * k;
        this.y = this.y0 + (this.ty - this.y0) * k;
        if (k >= 1 || this.lifetime <= 0) this._aufschlag();
    }

    // Aufschlag: immer am angesagten Punkt, nie frueher und nie woanders.
    _aufschlag() {
        if (this.gelandet) return;
        this.gelandet = true;
        this.dead = true;
        PbuArt.areaHit(this.tx, this.ty, PBU_COCO_R, this.damage, null);
        PbuArt.burst(this.tx, this.ty - 4, [PbuCfg.coco, PbuCfg.cocoLight, PbuCfg.bone], 12, 145, 0.45, { kind: 'spark' });
        PbuArt.ring(this.tx, this.ty, PbuCfg.cocoLight, PBU_COCO_R, 0.3, 3.4);
        PbuArt.shake(2.4, 0.1);
    }

    draw(ctx, camera) {
        const g = camera.worldToScreen(this.x, this.y);
        const k = clamp(this.age / this.flight, 0, 1);
        const hoehe = Math.sin(Math.PI * k) * this.arc;
        Art.groundShadow(ctx, g.x, g.y + 4, 11 * (1 - 0.25 * Math.sin(Math.PI * k)), 4, 0.3);
        const p = { x: g.x, y: g.y - hoehe };
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(this.spin);
        PbuArt.kokosnuss(ctx, 0, 0, 9, this.spin);
        ctx.restore();
    }
}

// ══════════════════════════════════════════
// ── Tentakel, das aus dem Boden schiesst (Tentakelschlag des Bosses) ──
// ══════════════════════════════════════════

// Nur die Bewegung: den Schaden hat der Boss im selben Bild gerechnet, in dem der Tentakel
// aus dem angesagten Kreis waechst (Ansage = Treffer). Zeichnung ueber den Figuren, weil der
// Tentakel alles ueberragt.
class PbuTentakel extends Projectile {
    constructor(x, y) {
        super(x, y, 0, 0, 0, 'lobber', 0);
        this.lifetime = 0.62;
        this.radius = PBU_TENT_R * 0.5;
        this.seed = Math.random() * 10;
        this.hoehe = 84 + Math.random() * 26;
    }

    update(dt) {
        this.age += dt;
        this.lifetime -= dt;
        if (this.lifetime <= 0) this.dead = true;
    }

    draw(ctx, camera) {
        const p = camera.worldToScreen(this.x, this.y);
        const k = clamp(this.age / 0.16, 0, 1);
        const geht = clamp(this.lifetime / 0.2, 0, 1);
        const h = this.hoehe * (0.25 + 0.75 * k) * (0.55 + 0.45 * geht);
        const vorher = ctx.globalAlpha;
        ctx.globalAlpha = vorher * clamp(geht * 1.4, 0, 1);
        Art.groundShadow(ctx, p.x, p.y + 3, PBU_TENT_R * 0.7, PBU_TENT_R * 0.24, 0.32);
        PbuArt.tentakel(ctx, p.x, p.y + 2, p.x + Math.sin(this.seed) * 16, p.y - h,
            Math.sin(Art.time * 4 + this.seed) * 22, 20, PbuCfg.krakeMid, 2.2, PbuCfg.krakeSucker);
        ctx.globalAlpha = vorher;
    }
}

// ══════════════════════════════════════════
// ── Tintenkleks (Wurf des Bosses) ──
// ══════════════════════════════════════════

// Fliegt auf den vorher angesagten Punkt, platscht dort und wird zur Pfuetze. Er zieht kein Leben
// ab - er macht nur langsamer, und zwar nur, wer im angesagten Kreis steht. Wie die Kokosnuss
// owner 'lobber' und eigener Trefferpfad.
class PbuTintenkleks extends Projectile {
    constructor(x, y, tx, ty) {
        const d = Math.hypot(tx - x, ty - y) || 1;
        const sp = 250;
        super(x, y, ((tx - x) / d) * sp, ((ty - y) / d) * sp, 0, 'lobber', 0);
        this.x0 = x; this.y0 = y;
        this.tx = tx; this.ty = ty;
        this.flight = Math.max(0.2, d / sp);
        this.lifetime = this.flight + 0.3;
        this.radius = 8;
        this.arc = 30 + d * 0.22;
        this.wob = Math.random() * 10;
        this.geplatzt = false;
    }

    update(dt) {
        this.age += dt;
        this.lifetime -= dt;
        const k = clamp(this.age / this.flight, 0, 1);
        this.x = this.x0 + (this.tx - this.x0) * k;
        this.y = this.y0 + (this.ty - this.y0) * k;
        if (k >= 1 || this.lifetime <= 0) this._platsch();
    }

    _platsch() {
        if (this.geplatzt) return;
        this.geplatzt = true;
        this.dead = true;
        PbuArt.burst(this.tx, this.ty - 3, [PbuCfg.ink, PbuCfg.inkMid, PbuCfg.krakeDeep], 13, 130, 0.5,
            { kind: 'dot', gravity: 260 });
        PbuArt.ring(this.tx, this.ty, PbuCfg.krakeMid, PBU_INK_R, 0.34, 4);
        PbuArt.shake(2.6, 0.12);
        if (typeof Game !== 'undefined' && Game.enemies) {
            // main.js fuehrt keine eigene Boss-Referenz: der Krake holt sich seinen Tintenvorrat
            // ueber die Gegnerliste (Muster js/modes-c.js:449).
            const boss = Game.enemies.find(e => e && e.isBoss && !e.dead && typeof e.addInkPool === 'function');
            if (boss) boss.addInkPool(this.tx, this.ty);
        }
    }

    draw(ctx, camera) {
        const g = camera.worldToScreen(this.x, this.y);
        const k = clamp(this.age / this.flight, 0, 1);
        Art.groundShadow(ctx, g.x, g.y + 3, 9 * (1 - 0.3 * Math.sin(Math.PI * k)), 3.4, 0.26);
        const r = this.radius * (1 + Math.sin(Art.time * 12 + this.wob) * 0.14);
        const p = g.y - Math.sin(Math.PI * k) * this.arc;
        const vorher = ctx.globalAlpha;
        Art.glow(ctx, g.x, p, r * 2.2, PbuCfg.krakeMid, 0.34);
        ctx.globalAlpha = vorher * 0.95;
        Art.body(ctx, g.x, p, r, r * 0.86, PbuCfg.ink, { glossy: true, lineWidth: 1.5 });
        ctx.globalAlpha = vorher;
        // zwei nachziehende Tropfen: man sieht, dass es Tinte ist
        ctx.fillStyle = PbuCfg.inkMid;
        for (let i = 0; i < 2; i++) {
            ctx.beginPath();
            ctx.ellipse(g.x - r * 0.5 + i * r, p + r * 0.7, r * 0.24, r * 0.4, 0, 0, TAU);
            ctx.fill();
        }
    }
}

// ══════════════════════════════════════════
// ── der Skelettpirat (Gegner der Welt 73) ──
// ══════════════════════════════════════════

// main.js setzt pro Welt eine Gegnerklasse ein (js/main.js:1560 `add(PbuSkelett, 22)`) und den
// Schluesseltraeger aus derselben Familie (dasselbe `keyCarrier(PbuDreispitz)`).
// Hitbox 30x34, 8 LP; der Schluesseltraeger haelt 11 aus.
class PbuSkelett extends Enemy {
    constructor(x, y) {
        super(x, y, 30, 34);
        this.hp = 8;
        this.maxHp = 8;
        this.speed = 54;
        this.damage = 1;
        this.contactDamage = true;
        this.phasesThroughWalls = false;
        this.flying = false;
        this.color = PbuCfg.bone;                 // Knochen, das Hemd ist weiss-rot gestreift
        this.fxColor = PbuCfg.stripe;
        this.glowColor = PbuCfg.bandana;           // das blaue Kopftuch
        this.detectionRange = 264;
        this.seed = Math.random() * 10;
        this.face = Math.random() < 0.5 ? 1 : -1;
        this.look = { x: 0, y: 0.2 };
        this.state = 'idle';
        this.stateT = 0;
        this.stateDur = 0;
        this.cool = randRange(1.0, 2.0);
        this.step = 0;
        this.moving = false;
        this.aim = null;
        this.land = null;
        this.gold = false;
        this.badge = false;
    }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    // Wo der Saebel steht (Schulter des rechten Arms, in Welt-Punkten)
    _slashSpot() {
        const a = this.aim || { x: this.centerX() + this.face * 26, y: this.centerY() };
        return a;
    }

    update(dt, world, player, enemies, projectiles) {
        this.baseUpdate(dt, world);
        if (this.dead) return;
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        this.moving = false;
        const still = this.state === 'slashWind' || this.state === 'slash' || this.state === 'throwWind';
        if (!still) {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 7);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 7);
            if (Math.abs(dx) > 6) this.face = dx > 0 ? 1 : -1;
        }
        this.stateT -= dt;
        switch (this.state) {
            case 'slashWind':
                if (this.stateT <= 0) {
                    const s = this._slashSpot();
                    PbuArt.areaHit(s.x, s.y, PBU_SLASH_R, this.damage, null);
                    PbuArt.burst(s.x, s.y, [PbuCfg.sabre, '#ffffff', PbuCfg.sabreMid], 11, 150, 0.4, { kind: 'spark' });
                    PbuArt.ring(s.x, s.y, PbuCfg.sabre, PBU_SLASH_R, 0.26, 3);
                    PbuArt.shake(2.8, 0.12);
                    this._set('slash', 0.24);
                }
                break;
            case 'slash':
                if (this.stateT <= 0) {
                    this.cool = this.gold ? randRange(1.0, 1.5) : randRange(1.4, 2.0);
                    this._set('walk', 0);
                }
                break;
            case 'throwWind':
                if (this.stateT <= 0) {
                    const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
                    const ab = this._wurfPunkt();
                    const ziel = this.land || { x: mx + this.face * 90, y: my };
                    if (list && PbuArt.unterCap(list, PBU_COCO_CAP, PbuKokosnuss)) {
                        list.push(new PbuKokosnuss(ab.x, ab.y, ziel.x, ziel.y, this.damage));
                        PbuArt.burst(ab.x, ab.y, [PbuCfg.coco, PbuCfg.cocoLight], 6, 90, 0.35, { kind: 'spark' });
                    }
                    this._set('throw', 0.26);
                }
                break;
            case 'throw':
                if (this.stateT <= 0) {
                    this.cool = this.gold ? randRange(1.3, 1.9) : randRange(1.9, 2.6);
                    this._set('walk', 0);
                }
                break;
            default: this._walk(dt, world, player, dist, dx, dy);
        }
    }

    // Wo die Kokosnuss losfliegt - dieselbe Stelle benutzen Ansage und Wurf (Knockback verschiebt
    // sonst den Abschuss, Lehre aus Welt 67).
    _wurfPunkt() {
        const sx = this.x + (this.face > 0 ? this.w - 4 : 4);
        return { x: sx, y: this.y + 6 };
    }

    // ── Verhalten bis zum Ansatz: in die Naehe gehen, dann Hieb oder Wurf ──
    _walk(dt, world, player, dist, dx, dy) {
        if (player.dead) {
            this.step += dt * 2.2;
            Kit915.rush(this, Math.sin(this.step) * this.speed * 0.22 * dt, Math.cos(this.step * 0.7) * this.speed * 0.22 * dt, world);
            return;
        }
        this.cool -= dt;
        let vx = 0, vy = 0;
        if (dist > PBU_SLASH_NEAR) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 44) { vx = -dx / dist; vy = -dy / dist; }
        if (vx || vy) {
            Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
            this.moving = true;
            this.step += dt * 8.4;
        } else this.step += dt * 1.8;
        if (this.cool > 0 || dist > this.detectionRange) return;
        const near = PbuArt.nearTarget(player, this.centerX(), this.centerY(), this.detectionRange);
        if (!near) return;
        if (dist <= PBU_SLASH_NEAR) {
            this.aim = { x: near.t.x, y: near.t.y };
            this._set('slashWind', this.gold ? 0.44 : 0.54);
        } else {
            // Die Landestelle wird festgeschrieben, ehe der Wurf beginnt - der Schatten am Boden
            // bleibt stehen, auch wenn Mark danach laeuft.
            this.land = { x: near.t.x, y: near.t.y };
            this.aim = { x: near.t.x, y: near.t.y };
            this._set('throwWind', this.gold ? 0.5 : 0.62);
        }
    }

    // Ansagen am Boden: Hieb-Kreis und Landestelle der Kokosnuss (unter allen Figuren)
    drawUnder(ctx, camera) {
        if (this.dead) return;
        const st = this.state;
        const k = this._k();
        if (st === 'slashWind' || st === 'slash') {
            const s = this._slashSpot();
            const p = camera.worldToScreen(s.x, s.y);
            LateWorldArt.warn(ctx, p.x, p.y, PBU_SLASH_R, st === 'slash' ? 1 : k, PbuCfg.warn);
            if (st === 'slashWind') {
                const c = camera.worldToScreen(this.centerX(), this.centerY());
                LateWorldArt.chevrons(ctx, c.x, c.y, Math.atan2(s.y - this.centerY(), s.x - this.centerX()), k, PbuCfg.sabre);
            }
            return;
        }
        if (st === 'throwWind' && this.land) {
            // der Schatten am Boden, ehe die Nuss faellt: genau der Kreis, in dem sie aufschlaegt
            const p = camera.worldToScreen(this.land.x, this.land.y);
            LateWorldArt.warn(ctx, p.x, p.y, PBU_COCO_R, k, PbuCfg.warn);
            Art.groundShadow(ctx, p.x, p.y + 2, PBU_COCO_R * 0.42, PBU_COCO_R * 0.16, 0.4);
            const ab = this._wurfPunkt();
            const c = camera.worldToScreen(ab.x, ab.y);
            ctx.strokeStyle = Art.alpha(PbuCfg.cocoDark, 0.35 + 0.3 * k);
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(c.x, c.y);
            ctx.quadraticCurveTo((c.x + p.x) / 2, Math.min(c.y, p.y) - 46, p.x, p.y);
            ctx.stroke();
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
        if (this.badge || this.isKeyGhost) LateWorldArt.keyBadge(ctx, cx, pos.y - 22 + Math.sin(Art.time * 3 + this.seed) * 2);
    }

    _body(ctx, dead) {
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const k = this._k();
        const wind = (st === 'slashWind' || st === 'throwWind') ? k : 0;
        const swing = st === 'slashWind' ? 0.15 * k : (st === 'slash' ? 1 : 0);
        const walk = this.moving && !dead ? Math.sin(this.step * 2) : 0;
        const bob = dead ? -2 : (this.moving ? Math.abs(walk) * 1.6 : Math.sin(t * 2.1) * 1.2) + wind * 2.4;
        const squ = dead ? 0 : (this.moving ? Math.abs(walk) * 0.026 : Math.sin(t * 2.1) * 0.012) + wind * 0.02;
        ctx.save();
        Kit915.scaleAt(ctx, 0, 0, 1 + squ, 1 - squ);
        ctx.scale(this.face * PBU_SMALL_S, PBU_SMALL_S);
        if (this.gold && !dead) Art.glow(ctx, 0, -80, 62, PbuCfg.gold, 0.2 + 0.08 * Math.sin(t * 3));
        const mood = dead ? 'dead' : (wind > 0 || st === 'slash' || st === 'throw') ? 'attack'
            : (!dead && this.hp <= this.maxHp / 3) ? 'tired' : 'calm';
        PbuArt.figur(ctx, {
            lw: 3.4, t, bob, walk, mood,
            gold: this.gold,
            hat: this.gold ? 'dreispitz' : 'bandana',
            swing,
            look: { x: this.look.x * this.face, y: this.look.y },
        });
        ctx.restore();
    }
}

// ══════════════════════════════════════════
// ── der Schluesseltraeger: Skelettpirat mit goldenem Dreispitz und Papagei ──
// ══════════════════════════════════════════

// Dieselbe Figur in Gold (Farbvariante wie die weiss-goldene Biene in Welt 56): haelt mehr aus und
// laeuft schneller. Das Leben steht schon im Geruest (11) und bleibt so - main.js rechnet es wie
// bei allen Gegnern hoch (js/main.js:1661).
class PbuDreispitz extends PbuSkelett {
    constructor(x, y) {
        super(x, y);
        this.hp = PBU_KEY_HP;
        this.maxHp = PBU_KEY_HP;
        this.speed = 66;
        this.color = PbuCfg.gold;
        this.fxColor = PbuCfg.parrot;              // der gruene Papagei
        this.glowColor = '#ffe066';
        this.gold = true;
        this.badge = true;
    }
}

// ══════════════════════════════════════════
// ── Boss: KAPITAEN KRAKE ──
// ══════════════════════════════════════════

// Riesiger lila Krake mit Piratenhut und Augenklappe, 148 LP, bleibt im Boss-Raum.
//   Tentakelschlag - mehrere rote Warnkreise, dann schiesst aus jedem Kreis ein Tentakel aus dem
//     Boden. Schaden macht nur der angesagte Kreis.
//   Tintenpfuetze  - auf Mark und die Freunde liegt je ein lila Warnkreis, dorthin fliegt ein
//     Tintenkleks und wird zur Pfuetze: wer darin steht, wird langsamer, Leben zieht die Tinte
//     nicht ab. Die Pfuetze liegt gut zwei Sekunden (PBU_INK_LIFE in Boss-Zeit) und verschwindet
//     mit dem Sieg, weil ein toter Boss nicht mehr tickt (js/main.js:1848) und sein Tintenvorrat
//     im Todeszweig geleert wird.
//   Phase 2 (halbe LP): schneller, vier Tentakel statt drei, zwei Pfuetzen in jedem zweiten Umlauf.
// Schaden macht nur, was angesagt ist (contactDamage = false).
class PbuKapitaenKrake extends Enemy {
    constructor(x, y) {
        super(x, y, 96, 88);
        this.hp = 148;
        this.maxHp = 148;
        this.speed = 32;
        this.damage = 2;
        this.isBoss = true;
        this.contactDamage = false;
        this.phasesThroughWalls = false;
        this.shadow = { rx: 44, ry: 14, dy: 41, alpha: 0.32 };
        this.color = PbuCfg.krake;
        this.fxColor = PbuCfg.krakeMid;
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
        // Tentakelschlag
        this.spots = [];
        // Tintenspucken
        this.inkSpots = [];
        this.inkFrom = null;
        this.inkRounds = 0;
        // Tintenpfuetze am Boden (der Boss raeumt sie selbst: main.js kennt dafuer niemanden)
        this.inkPools = [];
    }

    static room(world) { return PbuArt.room(world); }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    // Innenraum des Kampfs: im echten Bosskampf der Boss-Raum, sonst eine Flaeche um den Startpunkt
    _arena(world) {
        const r = PbuArt.room(world);
        if (r) return r;
        const hx = this.homeX || this.centerX(), hy = this.homeY || this.centerY();
        return { x: hx - 178, y: hy - 142, w: 356, h: 284 };
    }

    // Wo die Tinte losfliegt (Mund des Kraken) - dieselbe Stelle benutzen Ansage und Wurf.
    _muzzle() {
        return { x: this.centerX() + this.face * 14, y: this.y + this.h - 39 };
    }

    _tentN() { return this.phase === 2 ? 4 : 3; }
    _inkRunden() { return this.phase === 2 ? 2 : 1; }

    addInkPool(x, y) {
        this.inkPools.push({ x, y, r: PBU_INK_R, life: PBU_INK_LIFE, age: 0, seed: Math.random() * 10, retry: 0 });
        while (this.inkPools.length > PBU_POOL_CAP) this.inkPools.shift();
    }

    // So gross ist die Pfuetze gerade wirklich - Zeichnen und Langsamsein rechnen dieselbe Zahl.
    _poolR(p) {
        const rest = clamp((p.life - p.age) / p.life, 0, 1);
        return p.r * (0.62 + 0.38 * Math.min(1, rest * 1.8));
    }

    // Tinte am Boden: macht langsamer und trocknet weg. Laeuft in Boss-Zeit (PBU_INK_LIFE ist
    // deshalb in Einheiten von BOSS_TEMPO gerechnet).
    _inkTick(dt) {
        for (let i = this.inkPools.length - 1; i >= 0; i--) {
            const p = this.inkPools[i];
            p.age += dt;
            if (p.age >= p.life) {
                PbuArt.burst(p.x, p.y - 2, [PbuCfg.inkMid, PbuCfg.krakeDeep], 7, 60, 0.4, { kind: 'dot', gravity: 180 });
                this.inkPools.splice(i, 1);
                continue;
            }
            p.retry -= dt;
            if (p.retry > 0) continue;
            const traf = PbuArt.slowAround(p.x, p.y, this._poolR(p));
            p.retry = traf ? 0.25 : 0.08;
            if (traf && Math.random() < 0.4) {
                PbuArt.burst(p.x, p.y - 3, [PbuCfg.ink, PbuCfg.krakeMid], 2, 40, 0.4, { kind: 'dot', gravity: 150 });
            }
        }
    }

    update(dt, world, player, enemies, projectiles) {
        this.baseUpdate(dt, world);
        if (this.dead) {
            // main.js laesst tote Gegner nicht mehr laufen (js/main.js:2229) - nach dem Sieg trocknet
            // die Tinte also von selbst aus und wird nicht mehr gezeichnet (drawUnder kehrt fuer Tote
            // zurueck). Dieser Zweig ist die Sicherung fuer aenderungen daran.
            if (this.inkPools.length) this.inkPools.length = 0;
            return;
        }
        this.angry += ((this.phase === 2 ? 1 : 0) - this.angry) * Math.min(1, dt * 3);
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        if (this.phase === 1 && this.hp <= this.maxHp * 0.5) {
            this.phase = 2;
            this.speed = 44;
            PbuArt.burst(mx, my - 26, [PbuCfg.krake, PbuCfg.krakeSucker, '#ffffff'], 26, 205, 0.7, { kind: 'star' });
            PbuArt.ring(mx, my, PbuCfg.krakeMid, 112, 0.6, 6);
            PbuArt.shake(8, 0.45);
        }
        this._inkTick(dt);
        const still = this.state === 'intro';
        if (!still) {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 6);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 6);
            const zielstreu = this.state === 'tentWind' || this.state === 'tentStrike' ||
                this.state === 'inkWind' || this.state === 'inkSpit';
            if (!zielstreu && Math.abs(dx) > 12) this.face = dx > 0 ? 1 : -1;
        }
        this.stateT -= dt;
        switch (this.state) {
            case 'intro':
                if (this.stateT <= 0) this._set('walk', 0);
                break;
            case 'walk': this._walk(dt, world, player, dist); break;
            case 'tentWind':
                if (this.stateT <= 0) this._strike(world, projectiles);
                break;
            case 'tentStrike':
                if (this.stateT <= 0) this._afterBig();
                break;
            case 'inkWind':
                if (this.stateT <= 0) this._spit(projectiles);
                break;
            case 'inkSpit':
                if (this.stateT <= 0) this._afterBig();
                break;
            default:                 // pant
                if (this.stateT <= 0) this._set('walk', 0);
        }
        PbuArt.clampToRoom(this, world);
    }

    // ── Bewegung im Raum, dann der naechste angesagte Angriff ──
    _walk(dt, world, player, dist) {
        this.moving = !player.dead;
        if (player.dead) { this.step += dt * 1.8; return; }
        this.step += dt * 4.6;
        const dx = player.x + player.w / 2 - this.centerX();
        const dy = player.y + player.h / 2 - this.centerY();
        let vx = 0, vy = 0;
        if (dist > 150) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 92) { vx = -dx / dist; vy = -dy / dist; }
        else { vx = (-dy / dist) * (this.seed > 5 ? 1 : -1); vy = (dx / dist) * (this.seed > 5 ? 1 : -1); }
        Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
        this.cool -= dt;
        if (this.cool > 0) return;
        const was = (this.seq % 2 === 0) ? 'tentacle' : 'ink';
        this.seq++;
        if (was === 'tentacle') this._startStrike(world, player);
        else this._startSpit(world, player);
    }

    // ── a) Tentakelschlag: rote Kreise, dann Tentakel aus jedem Kreis ──
    _startStrike(world, player) {
        this.spots = this._tentSpots(world, player);
        if (!this.spots.length) { this.cool = 0.6; return; }
        this._set('tentWind', this.phase === 2 ? 0.7 : 0.9);
    }

    // Zielpunkte: Mark und die Freunde, dazu Faelcherpunkte - immer frei und nie auf dem Kraken.
    _tentSpots(world, player) {
        const r = this._arena(world);
        const want = this._tentN();
        const out = [];
        const ziels = PbuArt.targets(player);
        for (let tries = 0; tries < 80 && out.length < want; tries++) {
            let x, y;
            if (ziels.length && tries % 2 === 0) {
                const z = ziels[tries % ziels.length];
                x = z.x + randRange(-30, 30);
                y = z.y + randRange(-30, 30);
            } else {
                x = randRange(r.x + PBU_TENT_R + 6, r.x + r.w - PBU_TENT_R - 6);
                y = randRange(r.y + PBU_TENT_R + 6, r.y + r.h - PBU_TENT_R - 6);
            }
            if (!PbuArt.free(world, x, y, PBU_TENT_R * 0.6)) continue;
            if (Math.hypot(x - this.centerX(), y - this.centerY()) < this.w * 0.6 + PBU_TENT_R * 0.5) continue;
            let nah = false;
            for (const s of out) if (Math.hypot(s.x - x, s.y - y) < PBU_TENT_R * 2.1) nah = true;
            if (nah) continue;
            out.push({ x, y });
        }
        return out;
    }

    _strike(world, projectiles) {
        const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
        for (const s of this.spots) {
            // Schaden genau in dem Kreis, der eben noch angesagt war
            PbuArt.areaHit(s.x, s.y, PBU_TENT_R, this.damage, null);
            if (list && PbuArt.unterCap(list, PBU_TENT_CAP, PbuTentakel)) list.push(new PbuTentakel(s.x, s.y));
            PbuArt.burst(s.x, s.y, [PbuCfg.krake, PbuCfg.krakeSucker, '#ffffff'], 12, 150, 0.45, { kind: 'spark' });
            PbuArt.ring(s.x, s.y, PbuCfg.krakeMid, PBU_TENT_R, 0.34, 5);
        }
        PbuArt.shake(6.5, 0.26);
        this._set('tentStrike', this.phase === 2 ? 1.5 : 1.9);
    }

    // ── b) Tintenpfuetze: Warnkreis auf den Zielen, dann fliegt die Tinte ──
    _startSpit(world, player) {
        const ziels = PbuArt.targets(player);
        if (!ziels.length) { this.cool = 0.6; return; }
        const n = Math.min(ziels.length, this._inkRunden() + 1);
        this.inkSpots = ziels.slice(0, n).map(z => ({ x: z.x, y: z.y }));
        this.inkFrom = this._muzzle();
        this.inkRounds = this._inkRunden();
        this._set('inkWind', this.phase === 2 ? 0.7 : 0.9);
    }

    // Alle Kleks fliegen von dem Punkt, der schon in der Ansage feststand.
    _spit(projectiles) {
        const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
        const von = this.inkFrom || this._muzzle();
        for (const s of this.inkSpots) {
            if (list && PbuArt.unterCap(list, PBU_INK_CAP, PbuTintenkleks)) {
                list.push(new PbuTintenkleks(von.x, von.y, s.x, s.y));
            }
        }
        PbuArt.burst(von.x, von.y, [PbuCfg.ink, PbuCfg.inkMid], 9, 110, 0.4, { kind: 'dot', gravity: 200 });
        PbuArt.shake(3.2, 0.14);
        this.inkRounds = 0;
        this._set('inkSpit', this.phase === 2 ? 2.2 : 2.6);
    }

    _afterBig() {
        this.inkSpots = [];
        this.cool = this.phase === 2 ? 0.75 : 1.25;
        this._set('pant', this.cool + 0.5);
    }

    // Ansagen am Boden: Tintenpfuetze, Tentakelkreise, Tintenkreise - immer unter allen Figuren
    drawUnder(ctx, camera) {
        if (this.dead) return;
        for (const p of this.inkPools) {
            const q = camera.worldToScreen(p.x, p.y);
            const rest = clamp((p.life - p.age) / p.life, 0, 1);
            PbuArt.pfuetze(ctx, q.x, q.y, this._poolR(p), rest, p.seed);
        }
        const st = this.state;
        const k = this._k();
        if (st === 'tentWind' || st === 'tentStrike') {
            for (const s of this.spots) {
                const p = camera.worldToScreen(s.x, s.y);
                LateWorldArt.warn(ctx, p.x, p.y, PBU_TENT_R, st === 'tentStrike' ? 1 : k, PbuCfg.warn);
                if (st === 'tentWind') {
                    Art.ring(ctx, p.x, p.y, PBU_TENT_R * (0.3 + 0.7 * k), PbuCfg.krakeMid, 3, 0.35 + 0.3 * k);
                }
            }
            return;
        }
        if (st === 'inkWind' || st === 'inkSpit') {
            for (const s of this.inkSpots) {
                const p = camera.worldToScreen(s.x, s.y);
                LateWorldArt.warn(ctx, p.x, p.y, PBU_INK_R, st === 'inkSpit' ? 1 : k, PbuCfg.warnInk);
            }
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

    _body(ctx, dead) {
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const p2 = this.phase === 2;
        const k = this._k();
        const rest = st === 'pant';
        const intro = st === 'intro';
        const tentWind = st === 'tentWind' ? k : 0;
        const tent = st === 'tentStrike' ? 1 : 0;
        const inkWind = st === 'inkWind' ? k : 0;
        const spit = st === 'inkSpit' ? 1 : 0;
        const wind = Math.max(tentWind, inkWind);
        const walk = this.moving && !dead ? Math.sin(this.step * 2) : 0;
        const bob = dead ? -4 : (this.moving ? Math.abs(walk) * 2.4 : Math.sin(t * 1.6) * 2.2)
            + wind * 5 - (rest ? 3 : 0);
        const squ = dead ? 0 : (this.moving ? Math.abs(walk) * 0.026 : Math.sin(t * 1.6) * 0.014) + wind * 0.02;
        ctx.save();
        Kit915.scaleAt(ctx, 0, 0, 1 + squ, 1 - squ);
        ctx.scale(this.face * PBU_BOSS_S, PBU_BOSS_S);
        if (p2 && !dead) Art.glow(ctx, -20, -206, 150, PbuCfg.krakeMid, 0.14 * this.angry + 0.05 * Math.sin(t * 6));
        const mood = dead ? 'dead' : (wind > 0 || tent || spit || intro) ? 'attack' : rest ? 'tired' : 'calm';
        PbuArt.krake(ctx, {
            lw: 7.1, t, bob, mood,
            look: { x: this.look.x * this.face, y: this.look.y },
            red: p2,
            lift: Math.max(wind * 0.7, tent),
            spit,
        });
        ctx.restore();
    }
}
