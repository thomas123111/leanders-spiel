// ── Welt 66 (Advent): Lebkuchendorf (Idee von Leander, ADVENT-SPEZ.md Abschnitt 5) ──
// Die Platzhalterfigur des Geruests ist durch echte Lebkuchenmaennchen ersetzt (Auftrag 1128,
// Qwen, 28.11.2026). Ein Kind erkennt die Figur auf den ersten Blick: brauner Teig, weisser
// Zuckerguss an Haarenden und Handgelenken, Smarties als Knoepfe, Streusel obendrauf.
//
// LEBKUCHENMAENNCHEN - wirft ganz viele Streusel auf Mark und sein Team. Vor jedem Wurf liegen
//   die Wurfstraehnen am Boden; die Streusel fliegen genau dort lang und vergehen am Ende der
//   angesagten Bahn (Ansage = Treffer). Weicht Mark zu weit aus, bleibt die Bahn stehen - sie
//   wird nicht umgeworfen. Einen Schlag hat der Werfer nicht, nur den Wurf.
// SCHLUESSELTRAETER - dasselbe Maennchen mit ganz vielen bunten Streuseln: haelt mehr aus und
//   wirft die breitere Salve in allen Zuckerfarben.
//
// Boss KRUEMELKOENIG (147 LP vor der zentralen Hochrechnung in js/main.js, zwei Phasen): grosser
//   Lebkuchenmann mit Zuckerguss-Krone.
//   Streusel-Salve - enger Faecher voller Streusel, jede Bahn einzeln angesagt.
//   Streusel-Ring  - Salve rundum; die angesagten Strahlen sind genau die Flugrichtungen.
//   Zuckerguss-Pfuetzen - auf Mark und die Freunde liegt je ein Warnkreis, dorthin fliegt ein
//     Klecks Zuckerguss und wird zur Pfuetze. Wer darin steht, klebt drei Sekunden ein (Zustand
//     „eingeschleimt“ aus Welt 51, js/player.js) und laeuft nur noch mit 20 % Tempo. Die Pfuetze
//     zieht kein Leben ab und trocknet nach kurzer Zeit von selbst zu Kruemeln.
//   Phase 2 (halbe LP): schneller, mehr Streusel, mehr Pfuetzen.
//   Bei wenig Leben wird er nach jedem grossen Angriff schwindelig (Sterne, kurz wehrlos) -
//   Marks Zeit zum Zurueckschlagen.
//
// Nur die Wirkungen, die Leander genannt hat: ein Streusel zieht 1 Leben ab, Zuckerguss klebt ein.
// Kein Gift, kein Schlaf, keine Betaeubung, kein neuer Zustand. Die zentrale Mindestdauer fuer
// Ansagen (BOSS_TELL_MIN in js/main.js) gilt: jede Vorwarnung traegt einen Namen aus
// BOSS_TELL_STATE (`...Wind`), die Schwindel-Pause heisst `dizzy`.
// Schaden macht am Boss nur das, was angesagt ist (contactDamage = false).
// Freunde verschwinden nie: ein toedlicher Treffer haut Juri und das Krokodil nur um (knockOut).

const LbkCfg = {
    dough: '#c47a3a', doughMid: '#a8632c', doughDark: '#7a4620',
    kingDough: '#b06a30', kingMid: '#8f5122', kingDark: '#65360f',
    icing: '#fff6ea', icingMid: '#f0dcc4', icingDeep: '#cbb394',
    iris: '#5a2c10', eye: '#fff6e2',
    button: ['#ff5a6e', '#7fdc6a', '#6fd6ff'],
    sprinkle: ['#ff5a6e', '#ffd23f', '#7fdc6a', '#6fd6ff', '#c58aff', '#ff9f4a'],
    crown: '#ffffff', crownShade: '#d8e8f6', crownGem: '#ff5a6e',
    crumb: '#d9a468', crumbDark: '#9a6a34',
    warn: '#ff5a3d',              // rot = gleich fliegen Streusel
    warnGo: '#ff9f4a',            // orange = die Salve fliegt gerade
    warnIcing: '#bfe8ff',         // hellblau-weiss = gleich platscht Zuckerguss
    icingBody: '#f7f1e6',
    gold: '#ffd23f',
};

// Hoechstens so viele eigenen Dinge gleichzeitig unterwegs (wie die Gummibaelle in Welt 51)
const SPRINKLE_CAP = 120;
const POOL_CAP = 6;

// Eine Zahl pro Angriff: Zeichnen und Trefferrechnung lesen dieselbe Konstante (Hausregel Welt 62).
const SPRINKLE_R = 4.6;              // Radius eines Streusels
const SPRINKLE_LANE = 208;           // Werfer: angesagte Wurfweite = Strecke bis der Streusel vergeht
const SPRINKLE_LANE_BOSS = 288;      // Boss: dieselbe Regel, nur weiter
const SPRINKLE_RING = 152;           // Boss: Radius des Streusel-Rings (Ansage = Treffer)
const POOL_R = 30;                   // Radius einer Zuckerguss-Pfuetze (Ansage = Treffer)
const POOL_LIFE = 6.4;               // so lang klebt eine Pfuetze, dann trocknet sie ein
const STICK_SECONDS = 3;             // „wer darin steht, klebt ein paar Sekunden fest“

// Punkte auf Teig und Kopf, an denen immer dieselben Streusel liegen (fest, damit nichts flackert)
const SPRINKLE_SPOTS = [
    [-6.2, -3.4, 0], [4.6, -5.2, 1], [7.4, 0.6, 2], [-8.4, 2.2, 3], [1.2, 3.4, 4],
    [-2.6, -6.4, 5], [8.6, -3.0, 0], [-9.2, -1.4, 1], [5.2, 5.2, 2], [-0.4, -1.2, 3],
    [-6.8, 6.2, 4], [9.4, 4.4, 5],
];

const LbkArt = {
    shake(strength, time) {
        if (typeof Game !== 'undefined' && Game.camera && Game.camera.shake) Game.camera.shake(strength, time);
    },

    burst(x, y, colors, n, speed, life, o) {
        if (typeof FX !== 'undefined') FX.burst(x, y, colors, n, speed, life, o || {});
    },

    ring(x, y, color, radius, life, width) {
        if (typeof FX !== 'undefined') FX.ring(x, y, color, radius, life, width);
    },

    Zuckerfarbe(i) {
        const n = LbkCfg.sprinkle.length;
        return LbkCfg.sprinkle[((i | 0) % n + n) % n];
    },

    // Wache, treffbare Begleiter (nicht die Schlange auf Marks Schulter)
    companions() {
        const out = [];
        const list = typeof Game !== 'undefined' && Game.companions ? Game.companions : [];
        for (const c of list) {
            if (!c || c.dead || typeof c.knockOut !== 'function') continue;
            if (c.koTimer > 0 || c.iFrames > 0) continue;      // umgefallen oder in der Schonzeit
            out.push(c);
        }
        return out;
    },

    // Begleiter treffen: nie verschwinden lassen, ein toedlicher Treffer haut nur um.
    hitCompanion(c, amount) {
        if (c.hp - amount <= 0) c.knockOut(7);
        else c.takeDamage(amount);
        this.burst(c.x + (c.w || 20) / 2, c.y + (c.h || 20) / 2,
            [LbkCfg.icing, LbkCfg.crumb], 9, 130, 0.42, { kind: 'star' });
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

    // Ein Streusel trifft die Freunde (hier eigener Treffer, damit ein umfallen dabei herauskommt).
    // Mark uebernimmt die Engine in js/main.js - dort zaehlen Ausweichrolle und Schonzeit.
    companionHit(proj) {
        for (const c of this.companions()) {
            if (typeof c.takeDamage !== 'function') continue;
            const w = c.w || 20, h = c.h || 20;
            const cx = c.x + w / 2, cy = c.y + h / 2;
            if (Math.hypot(proj.x - cx, proj.y - cy) > proj.radius + Math.max(w, h) / 2) continue;
            proj.dead = true;
            this.hitCompanion(c, proj.damage);
            this.burst(proj.x, proj.y, [proj.color, LbkCfg.icing], 5, 90, 0.34, { kind: 'spark' });
            return true;
        }
        return false;
    },

    // Klebt ein Ziel mit seiner Mitte im Kreis um (x, y)? Genau der angesagte Kreis, ohne Zuschlag:
    // wer sichtbar ausserhalb steht, wird nicht eingerollt. Kein Schaden, nur der Zustand slime.
    stickAround(x, y, R, seconds) {
        const player = typeof Game !== 'undefined' ? Game.player : null;
        let traf = false;
        if (player && !player.dead && typeof player.slime === 'function' &&
            Math.hypot(player.x + player.w / 2 - x, player.y + player.h / 2 - y) <= R) {
            if (player.slime(seconds)) traf = true;
        }
        for (const c of this.companions()) {
            if (typeof c.slime !== 'function') continue;
            const w = c.w || 20, h = c.h || 20;
            if (Math.hypot(c.x + w / 2 - x, c.y + h / 2 - y) > R) continue;
            if (c.slime(seconds)) traf = true;
        }
        return traf;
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


    // Nicht mehr als `cap` eigene Geschosse dieser Art gleichzeitig unterwegs
    unterCap(cap, K) {
        const list = typeof Game !== 'undefined' ? Game.projectiles : null;
        if (!list) return 0;
        let n = 0;
        for (const p of list) if (!p.dead && p instanceof K) n++;
        return n;
    },

    // Kruemel und Zuckerreste (Treffer, aufplatzende Pfuetze, Schritte des Koenigs)
    crumbFx(x, y, n) {
        this.burst(x, y, [LbkCfg.crumb, LbkCfg.crumbDark, LbkCfg.icing], n || 7, 115, 0.42, { kind: 'spark' });
    },

    // Zuckerguss-Platscher: weisser Klecks mit Spritztropfen
    icingFx(x, y, R, traf) {
        this.burst(x, y, [LbkCfg.icing, LbkCfg.icingBody, LbkCfg.icingMid], traf ? 16 : 11, 125, 0.5,
            { kind: 'dot', gravity: 200 });
        this.ring(x, y, LbkCfg.icing, R, 0.34, 3.4);
        this.shake(1.8, 0.1);
    },

    // ── Zuckerguss-Pfuetze (liegt als Prop auf dem Boden, zeichnet sich unter allen Figuren) ──
    pool(ctx, x, y, r, k, seed) {
        const wob = 0.06 * Math.sin(Art.time * 2.4 + seed);
        Art.glow(ctx, x, y, r * 1.7, LbkCfg.icing, 0.24 * k);
        Art.shape(ctx, g => {
            const lappen = 8;
            for (let i = 0; i <= lappen; i++) {
                const a = (TAU * i) / lappen;
                const rr = r * (0.86 + 0.14 * Math.sin(a * 3 + seed)) * (1 + wob);
                const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.72;
                if (i) g.quadraticCurveTo(x + Math.cos(a - TAU / lappen / 2) * rr * 1.14,
                    y + Math.sin(a - TAU / lappen / 2) * rr * 0.8, px, py);
                else g.moveTo(px, py);
            }
            g.closePath();
        }, { x: x - r * 1.15, y: y - r, w: r * 2.3, h: r * 2 }, LbkCfg.icingBody, { lineWidth: 1.4, glossy: false });
        // Glatter Klecks in der Mitte und zwei laufende Tropfen am Rand
        Art.body(ctx, x - r * 0.1, y - r * 0.1, r * 0.5, r * 0.34, LbkCfg.icing, { highlight: false, outline: false });
        for (const s of [-1, 1]) {
            const dx = s * r * 0.62, dl = r * (0.28 + 0.1 * Math.sin(Art.time * 2 + s + seed));
            Art.body(ctx, x + dx, y + r * 0.34 + dl * 0.4, r * 0.16, dl, LbkCfg.icing,
                { highlight: false, outline: false });
        }
        Art.shine(ctx, x - r * 0.3, y - r * 0.3, r * 0.3, r * 0.14, -0.4, 0.5);
    },

    // ── Streusel (bunte Zuckerstroehne) ──
    stick(ctx, x, y, rot, color, s) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        Art.box(ctx, -2.6 * s, -1.1 * s, 5.2 * s, 2.2 * s, 1.05 * s, color, { lineWidth: 1.05, highlight: false });
        ctx.restore();
    },

    // ── Ganze Figur: Lebkuchenmann von vorn, klarer Umriss, Fusspunkt (0, 0) ──
    // p = { lw, t, bob, walk, mood, look, c, big, crown (0..1), smarties (Anzahl), sprinkles (Anzahl),
    //       hold (Streuselbueschel in der Hand), crumbs }
    figure(ctx, p) {
        const lw = p.lw, t = p.t;
        const c = p.c || { fur: LbkCfg.dough, mid: LbkCfg.doughMid, dark: LbkCfg.doughDark };
        const bob = p.bob || 0;
        const hip = -11 - bob;                     // Huefthoehe
        const sh = hip - 13;                       // Schultern
        const hx = 0.8, hy = sh - 8.4;             // Kopfmitte
        const mood = p.mood || 'calm';
        const step = p.walk || 0;

        // ── Beine (kurze Teigteile, weisses Zuckerguss-Baendchen) ──
        for (const s of [-1, 1]) {
            const lift = Math.max(0, s * step) * 2.2;
            const fx = s * 5.0 + (s > 0 ? 0.9 : -0.9);
            Art.limb(ctx, s * 3.8, hip + 1.4, fx, -2.4 - lift, 6.8, c.fur, { lineWidth: lw });
            Art.body(ctx, fx + s * 1.4, -1.8 - lift, 4.6, 2.5, c.mid, { highlight: false, lineWidth: lw * 0.85 });
            Art.box(ctx, fx - 3.5, -6.6 - lift, 7.0, 2.6, 1.3, LbkCfg.icing, { lineWidth: lw * 0.7, highlight: false });
        }

        // ── Arme (geradeaus, die typische Lebkuchen-Haltung) ──
        for (const s of [-1, 1]) {
            const wave = Math.sin(t * 2.6 + (s > 0 ? 0 : 1.8)) * 1.6 + (mood === 'attack' ? -2.4 * k(p) : 0);
            const hxp = s * 19.4, hyp = sh - 3.4 + wave;
            Art.limb(ctx, s * 7.4, sh - 1.4, hxp, hyp, 6.4, c.fur, { lineWidth: lw });
            Art.body(ctx, hxp + s * 1.2, hyp, 3.6, 3.4, c.mid, { highlight: false, lineWidth: lw * 0.85 });
            Art.box(ctx, hxp - s * 5.6 - 1.4, hyp - 3.4, 2.8, 6.8, 1.3, LbkCfg.icing, { lineWidth: lw * 0.7, highlight: false });
        }

        // ── Koerper: unten breiter Bauch, oben schmalere Schultern ──
        Art.shape(ctx, g => {
            g.moveTo(-6.6, hip + 2.0);
            g.bezierCurveTo(-12.0, hip + 0.6, -11.2, sh + 1.6, -9.4, sh - 1.6);
            g.bezierCurveTo(-6.2, sh - 4.6, 6.2, sh - 4.6, 9.4, sh - 1.6);
            g.bezierCurveTo(11.2, sh + 1.6, 12.0, hip + 0.6, 6.6, hip + 2.0);
            g.quadraticCurveTo(0, hip + 4.2, -6.6, hip + 2.0);
            g.closePath();
        }, { x: -12.0, y: sh - 4.6, w: 24.0, h: hip - sh + 8.8 }, c.fur, { glossy: true, lineWidth: lw });

        // ── Zuckerguss-Kraeusel am Bauch (die zwei Linien, die ein Lebkuchenmann hat) ──
        ctx.strokeStyle = LbkCfg.icing;
        ctx.lineWidth = Math.max(1, lw * 1.1);
        ctx.lineCap = 'round';
        for (let i = 0; i < 2; i++) {
            const yy = hip - 1.2 - i * 3.6;
            ctx.beginPath();
            for (let j = 0; j <= 6; j++) {
                const fx = -7.4 + j * 2.5;
                const fy = yy + (j % 2 ? -1.1 : 0.2);
                if (j) ctx.lineTo(fx, fy); else ctx.moveTo(fx, fy);
            }
            ctx.stroke();
        }

        // ── Smarties als Knoepfe ──
        const kn = p.smarties === undefined ? 2 : p.smarties;
        for (let i = 0; i < kn; i++) {
            const yy = sh + 1.2 + i * 3.9;
            Art.body(ctx, 0.4, yy, 1.9, 1.8, LbkArt.Zuckerfarbe(i + 1), { highlight: true, lineWidth: lw * 0.6 });
        }

        // ── Streusel auf Teig und Kopf ──
        const sn = p.sprinkles === undefined ? 3 : p.sprinkles;
        for (let i = 0; i < sn && i < SPRINKLE_SPOTS.length; i++) {
            const sp = SPRINKLE_SPOTS[i];
            const aufKopf = sp[1] < -5.0;
            LbkArt.stick(ctx, (aufKopf ? hx : 0.4) + sp[0] * (aufKopf ? 0.62 : 0.92),
                aufKopf ? hy + sp[1] * 0.6 : sp[1] + (hip + sh) / 2 - 1.0,
                i * 0.83 + Math.sin(t * 0.9 + i) * 0.06, LbkArt.Zuckerfarbe(sp[2]), p.big ? 1.15 : 0.9);
        }

        // ── Kopf (sitzt direkt auf dem Koerper, kein Hals) ──
        Art.body(ctx, hx, hy, 9.6, 9.1, c.fur, { glossy: true, lineWidth: lw });
        // Zuckerguss-Welle am Haaransatz
        ctx.strokeStyle = LbkCfg.icing;
        ctx.lineWidth = Math.max(1, lw * 1.15);
        ctx.beginPath();
        for (let j = 0; j <= 8; j++) {
            const a = Math.PI + (j / 8) * Math.PI;
            const rr = 7.9 + (j % 2 ? 1.5 : 0);
            const fx = hx + Math.cos(a) * rr, fyy = hy + Math.sin(a) * rr * 0.94;
            if (j) ctx.lineTo(fx, fyy); else ctx.moveTo(fx, fyy);
        }
        ctx.stroke();

        // ── Augen ──
        const look = p.look || { x: 0, y: 0 };
        const ey = hy - 1.4;
        if (mood === 'dead') {
            LateWorldArt.xEyes(ctx, hx, ey, 2.0, 3.6);
        } else if (mood === 'dizzy') {
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = lw * 0.85;
            for (const s of [-1, 1]) {
                ctx.beginPath();
                for (let i = 0; i <= 14; i++) {
                    const a = i * 0.75 + t * 6 * s, r = 0.2 + i * 0.1;
                    const xx = hx + s * 3.7 + Math.cos(a) * r, yy = ey + Math.sin(a) * r;
                    if (i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy);
                }
                ctx.stroke();
            }
        } else {
            for (const s of [-1, 1]) {
                Art.eye(ctx, hx + s * 3.7, ey, 2.4, { x: look.x, y: look.y }, {
                    angry: mood === 'attack',
                    side: s < 0 ? 'left' : 'right',
                    iris: p.red ? '#ff3b3b' : LbkCfg.iris, sclera: LbkCfg.eye,
                    open: mood === 'tired' ? 0.5 : 1,
                });
            }
        }
        if (p.red && mood !== 'dead' && mood !== 'dizzy') Art.glow(ctx, hx, ey, 12, '#ff3b3b', 0.22);

        // ── Mund und Baeckchen ──
        const my = hy + 4.2;
        Art.mouth(ctx, hx, my, 5.2, mood === 'attack' ? 'open' : (mood === 'dizzy' || mood === 'tired') ? 'o' : 'smile',
            { color: LbkCfg.doughDark });
        if (mood !== 'dead') Art.blush(ctx, hx, my - 1.6, 1.7, 6.4, Art.alpha('#ff7aa8', 0.55));

        // ── Streuselbueschel in der Hand (der Werfer haelt sichtbar, was er gleich wirft) ──
        if (p.hold > 0) {
            for (let i = 0; i < 3; i++) {
                LbkArt.stick(ctx, 21.6 + i * 1.5, sh - 7.6 + i * 2.0 - p.hold * 2.2,
                    -0.5 + i * 0.6 + Math.sin(t * 5 + i) * 0.1, LbkArt.Zuckerfarbe(i + 2), 1.05);
            }
        }

        // ── Zuckerguss-Krone (nur der Koenig) ──
        if (p.crown > 0) {
            const cy2 = hy - 8.4;
            Art.shape(ctx, g => {
                g.moveTo(hx - 9.6, cy2 + 1.6);
                g.lineTo(hx - 9.6, cy2 - 3.4 * p.crown);
                g.lineTo(hx - 5.6, cy2 - 0.6);
                g.lineTo(hx - 2.2, cy2 - 6.4 * p.crown);
                g.lineTo(hx + 1.0, cy2 - 0.6);
                g.lineTo(hx + 4.6, cy2 - 5.4 * p.crown);
                g.lineTo(hx + 7.6, cy2 - 0.6);
                g.lineTo(hx + 9.6, cy2 - 3.0 * p.crown);
                g.lineTo(hx + 9.6, cy2 + 1.6);
                g.closePath();
            }, { x: hx - 9.6, y: cy2 - 6.6 * p.crown, w: 19.2, h: 8.4 * p.crown + 2 }, LbkCfg.crown,
                { glossy: false, lineWidth: lw, outline: LbkCfg.icingDeep });
            ctx.strokeStyle = Art.alpha(LbkCfg.crownShade, 0.9);
            ctx.lineWidth = lw * 0.7;
            ctx.beginPath();
            ctx.moveTo(hx - 9.0, cy2 + 0.2);
            ctx.lineTo(hx + 9.0, cy2 + 0.2);
            ctx.stroke();
            for (const s of [-1, 0, 1]) {
                Art.body(ctx, hx + s * 4.4, cy2 - (s === 0 ? 5.4 : 3.4) * p.crown, 1.5, 1.5,
                    s === 0 ? LbkCfg.gold : LbkCfg.crownGem, { lineWidth: lw * 0.6 });
            }
            Art.shine(ctx, hx - 4.6, cy2 - 1.8, 2.0, 1.1, -0.4, 0.55);
        }

        // ── Kruemel am Koerper (Phase 2: dem Koenig bröckelt die Krume) ──
        if (p.crumbs) {
            for (let i = 0; i < 3; i++) {
                const a = t * 2.4 + i * 2.1;
                Art.body(ctx, 0.4 + Math.cos(a) * 7.6, (hip + sh) / 2 + Math.sin(a) * 5.4, 1.2, 1.0,
                    LbkCfg.crumb, { highlight: false, outline: false });
            }
        }
        return { hip, sh, hy, ey };
    },
};

// Fortschritt der aktuellen Ansage (0..1) - fuer die Handhaltung der Figur
function k(p) { return p.k || 0; }

// ══════════════════════════════════════════
// ── Streusel (Geschoß von Werfer und Koenig) ──
// ══════════════════════════════════════════

// Bunter Zuckerstreusel: klein, wirbelt sichtbar. Trifft Mark ueber die Engine und die Freunde ueber
// LbkArt.companionHit. Die Lebensdauer setzt der Werfer auf streuselReichweite(): der Streusel vergeht
// genau am Ende der angesagten Bahn, fliegt also nie weiter, als vorher zu sehen war.
class Sprinkle extends Projectile {
    constructor(x, y, angle, speed, color, lane) {
        const sp = speed || 208;
        super(x, y, Math.cos(angle) * sp, Math.sin(angle) * sp, 1, 'enemy', 90);
        this.radius = SPRINKLE_R;
        this.color = color || LbkArt.Zuckerfarbe(Math.floor(Math.random() * 6));
        this.spin = randRange(-11, 11);
        this.rot = Math.random() * TAU;
        this.grace = 0.1;                       // direkt an der Hand darf kein Freund getroffen werden
        this.lifetime = Math.max(0.1, (lane || SPRINKLE_LANE) / sp);
        this.big = false;
    }

    update(dt, world) {
        super.update(dt, world);
        if (this.dead) return;
        this.rot += this.spin * dt;
        if (this.age >= this.grace) LbkArt.companionHit(this);
    }

    draw(ctx, camera) {
        const p = camera.worldToScreen(this.x, this.y);
        if (this.big) Art.glow(ctx, p.x, p.y, this.radius * 2.6, this.color, 0.4);
        // kurze Kruemelspur: man sieht, woher der Streusel geflogen ist
        const sp = Math.hypot(this.vx, this.vy) || 1;
        const dx = this.vx / sp, dy = this.vy / sp;
        const prev = ctx.globalAlpha;
        for (let i = 3; i >= 1; i--) {
            ctx.globalAlpha = prev * (0.2 - i * 0.05);
            ctx.fillStyle = LbkCfg.crumb;
            ctx.beginPath();
            ctx.arc(p.x - dx * i * 4.2, p.y - dy * i * 4.2, 1.5 - i * 0.3, 0, TAU);
            ctx.fill();
        }
        ctx.globalAlpha = prev;
        LbkArt.stick(ctx, p.x, p.y, this.rot, this.color, this.big ? 1.7 : 1.35);
    }
}

// Ein Streusel lebt genau so lange, wie er fuer die angesagte Bahn braucht.
function streuselReichweite(b, len) {
    b.lifetime = Math.max(0.1, len / (Math.hypot(b.vx, b.vy) || 1));
    return b;
}

// ══════════════════════════════════════════
// ── Zuckerguss-Kleks (Wurf des Koenigs) und die Pfuetze, die er hinterlaesst ──
// ══════════════════════════════════════════

// Weisser Klecks Zuckerguss: fliegt auf den vorher angesagten Punkt, platzt dort und wird zur
// Pfuetze. Er zieht kein Leben ab - er klebt nur ein, und zwar nur, wer im angesagten Kreis steht.
// Eigener Treffer (owner 'lobber', wie der Gummiklex in js/candy.js): die Engine prueft fuer ihn
// keinen Treffer, sonst wuerde aus damage 0 ueber `proj.damage || 1` ein Schadenswurf.
class IcingGlop extends Projectile {
    constructor(x, y, tx, ty) {
        const ang = Math.atan2(ty - y, tx - x);
        const d = Math.hypot(tx - x, ty - y);
        const sp = 176;
        super(x, y, Math.cos(ang) * sp, Math.sin(ang) * sp, 0, 'lobber', 0);
        this.radius = 7.5;
        this.flight = Math.max(0.12, d / sp);
        this.lifetime = this.flight + 0.6;
        this.wob = Math.random() * 10;
    }

    update(dt, world) {
        super.update(dt, world);
        this._splat();
    }

    // Platzen: am Zielpunkt, an der Wand oder mit Ablauf der Flugzeit - immer derselbe Effekt.
    _splat() {
        if (this._splatted) return;
        if (!this.dead && this.age < this.flight) return;
        this._splatted = true;
        this.dead = true;
        LbkArt.newPool(this.x, this.y);
    }

    draw(ctx, camera) {
        const p = camera.worldToScreen(this.x, this.y);
        const r = this.radius;
        const prev = ctx.globalAlpha;
        Art.glow(ctx, p.x, p.y, r * 2.1, LbkCfg.icing, 0.34);
        const wob = Math.sin(Art.time * 11 + this.wob) * 0.16;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.atan2(this.vy, this.vx));
        ctx.scale(1 + wob, 1 - wob);
        ctx.globalAlpha = prev * 0.94;
        Art.body(ctx, 0, 0, r, r * 0.86, LbkCfg.icing, { glossy: true, lineWidth: 1.5 });
        ctx.globalAlpha = prev;
        // zwei ablaufende Tropfen: man sieht, dass es klebt
        ctx.fillStyle = LbkCfg.icingMid;
        for (let i = 0; i < 2; i++) {
            ctx.beginPath();
            ctx.ellipse(-r * 0.4 + i * r * 0.8, r * 0.6, r * 0.22, r * 0.36, 0, 0, TAU);
            ctx.fill();
        }
        Art.shine(ctx, -r * 0.3, -r * 0.4, r * 0.34, r * 0.2, -0.5, 0.6);
        ctx.restore();
    }
}

// Eine Zuckerguss-Pfuetze: liegt auf dem Boden, klebt alles ein, das darin steht, und trocknet nach
// POOL_LIFE Sekunden zu Kruemeln. main.js zeichnet und aktualisiert `Game.props` (js/main.js:1887
// und 2723), entfernt sie aber nie - die Pfuetze raeumt sich selbst ein, auch nach dem Sieg.
// `onlyUnder` legt sie auf die Bodenebene: Mark steht SICHTBAR darin, nicht dahinter.
class IcingPool {
    constructor(x, y) {
        this.icingPool = true;
        this.onlyUnder = true;
        this.x = x;
        this.y = y;
        this.r = POOL_R;                 // derselbe Radius wie der angesagte Warnkreis
        this.life = POOL_LIFE;
        this.age = 0;
        this.gone = false;
        this.seed = Math.random() * 10;
        this.retry = 0;                  // Klebe-Abstand, damit nicht jedes Bild neu gewuerfelt wird
    }

    update(dt, world, player) {
        if (this.gone) { this._einraeumen(); return; }
        this.age += dt;
        // Der Sieg ueber den Koenig laesst den Zuckerguss trocknen: keine Pfuetze klebt danach weiter.
        if (this.age >= this.life || (typeof Game !== 'undefined' && Game.bossDefeated)) {
            this.gone = true;
            LbkArt.crumbFx(this.x, this.y, 10);
            this._einraeumen();
            return;
        }
        this.retry -= dt;
        if (this.retry > 0) return;
        const traf = LbkArt.stickAround(this.x, this.y, this.klebeRadius(), STICK_SECONDS);
        this.retry = traf ? 0.6 : 0.12;
        if (traf && Math.random() < 0.5) {
            LbkArt.burst(this.x, this.y - 4, [LbkCfg.icing, LbkCfg.icingBody], 3, 55, 0.4, { kind: 'dot', gravity: 120 });
        }
    }

    // So gross ist die Pfuetze gerade wirklich - Zeichnen und Kleben rechnen dieselbe Zahl.
    klebeRadius() {
        const rest = clamp((this.life - this.age) / this.life, 0, 1);
        return this.r * (0.55 + 0.45 * Math.min(1, rest * 1.6));
    }

    // main.js entfernt `props` nie selbst - die Pfuetze raeumt sich in demselben Bild weg, in dem
    // sie zu Kruemeln wird.
    _einraeumen() {
        if (typeof Game === 'undefined' || !Game.props) return;
        const i = Game.props.indexOf(this);
        if (i >= 0) Game.props.splice(i, 1);
    }

    // Unter allen Figuren: der Pfuetzenrand schrumpft sichtbar, wenn er eintrocknet.
    drawUnder(ctx, camera) {
        if (this.gone) return;
        const p = camera.worldToScreen(this.x, this.y);
        const rest = clamp((this.life - this.age) / this.life, 0, 1);
        const r = this.klebeRadius();
        const vorher = ctx.globalAlpha;
        ctx.globalAlpha = vorher * (0.55 + 0.45 * rest);
        LbkArt.pool(ctx, p.x, p.y, r, rest, this.seed);
        ctx.globalAlpha = vorher;
    }
}

// Pfuetze anlegen (hoechstens POOL_CAP gleichzeitig)
LbkArt.newPool = function (x, y) {
    if (typeof Game === 'undefined') return null;
    const props = Game.props || (Game.props = []);
    let lebt = 0;
    for (const p of props) if (!p.gone && p.icingPool) lebt++;
    const traf = lebt < POOL_CAP && LbkArt.stickAround(x, y, POOL_R, STICK_SECONDS);
    LbkArt.icingFx(x, y, POOL_R, traf);
    if (lebt >= POOL_CAP) return null;
    const pool = new IcingPool(x, y);
    props.push(pool);
    return pool;
};

// ══════════════════════════════════════════
// ── das Lebkuchenmaennchen (Streusel-Werfer) ──
// ══════════════════════════════════════════

// main.js setzt pro Welt eine Gegnerklasse ein (js/main.js:1352 `add(GingerbreadMan, 22)`). Der
// Schluesseltraeger (Flag setzt main.js) traegt ganz viele bunte Streusel und wirft breiter.
// Hitbox 26x28, 7 LP (Schluesseltraeger 10), kein Schlag - nur der Wurf.
class GingerbreadMan extends Enemy {
    constructor(x, y) {
        super(x, y, 26, 28);
        this.hp = this.maxHp = 7;
        this.speed = randRange(44, 54);
        this.damage = 1;
        this.contactDamage = true;
        this.phasesThroughWalls = false;
        this.flying = false;
        this.color = LbkCfg.dough;
        this.fxColor = LbkCfg.sprinkle[0];
        this.seed = Math.random() * 10;
        this.detectionRange = 264;
        this.face = Math.random() < 0.5 ? 1 : -1;
        this.look = { x: 0, y: 0.2 };
        this.state = 'idle';
        this.stateT = 0;
        this.stateDur = 0;
        this.cool = randRange(1.2, 2.4);
        this.step = 0;
        this.moving = false;
        this.fanA = 0;
        this.fanN = 5;
        this.fanFrom = null;
        this.golden = false;
        this._keyInit = false;
    }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    // Woher die Streusel fliegen - dieselbe Stelle benutzen Ansage und Wurf.
    _muzzle() {
        return { x: this.centerX() + this.face * 16, y: this.centerY() - 4 };
    }

    update(dt, world, player, enemies, projectiles) {
        this.baseUpdate(dt, world);
        if (this.dead) return;
        if (this.isKeyGhost && !this._keyInit) {
            // Schluesseltraeger (Flag setzt main.js): ganz viele bunte Streusel, fliker, zaeher
            this._keyInit = true;
            this.golden = true;
            this.hp = this.maxHp = 10;
            this.speed = randRange(54, 62);
        }
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        this.moving = false;
        if (this.state !== 'aim' && this.state !== 'throw') {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 7);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 7);
            if (Math.abs(dx) > 6) this.face = dx > 0 ? 1 : -1;
        }
        this.stateT -= dt;
        switch (this.state) {
            case 'aim':
                if (this.stateT <= 0) { this._throw(projectiles); this._set('throw', 0.26); }
                break;
            case 'throw':
                if (this.stateT <= 0) {
                    this.cool = this.golden ? randRange(1.5, 2.1) : randRange(2.0, 2.8);
                    this._set('walk', 0);
                }
                break;
            default: this._walk(dt, world, player, dist, dx, dy);
        }
    }

    // ── Abstand halten, dann eine Salve Streusel auf die angesagten Bahnen ──
    _walk(dt, world, player, dist, dx, dy) {
        if (player.dead) {
            this.step += dt * 2.2;
            Kit915.rush(this, Math.sin(this.step) * this.speed * 0.22 * dt, Math.cos(this.step * 0.7) * this.speed * 0.22 * dt, world);
            return;
        }
        this.cool -= dt;
        let vx = 0, vy = 0;
        if (dist > 168) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 96) { vx = -dx / dist; vy = -dy / dist; }
        if (vx || vy) {
            Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
            this.moving = true;
            this.step += dt * 8.6;
        } else this.step += dt * 1.8;
        if (this.cool > 0 || dist > this.detectionRange) return;
        const near = LbkArt.nearTarget(player, this.centerX(), this.centerY(), this.detectionRange);
        const ziel = near ? { x: near.t.x, y: near.t.y }
            : { x: this.centerX() + this.face * 60, y: this.centerY() };
        const m = this._muzzle();
        this.fanFrom = { x: m.x, y: m.y };
        this.fanA = Math.atan2(ziel.y - m.y, ziel.x - m.x);
        this.fanN = this.golden ? 7 : 5;
        if (Math.abs(Math.cos(this.fanA)) > 0.25) this.face = Math.cos(this.fanA) > 0 ? 1 : -1;
        this._set('aim', this.golden ? 0.6 : 0.68);
    }

    // Die Wurfweite ist dieselbe Zahl wie in der Ansage: die Streusel vergehen am Bahndende.
    _throw(projectiles) {
        const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
        if (!list) return;
        const m = this.fanFrom || this._muzzle();
        const step = this.golden ? 0.15 : 0.13;
        const n = this.fanN;
        for (let i = 0; i < n; i++) {
            if (LbkArt.unterCap(SPRINKLE_CAP, Sprinkle) >= SPRINKLE_CAP) break;
            const a = this.fanA + (i - (n - 1) / 2) * step;
            const b = new Sprinkle(m.x + Math.cos(a) * 6, m.y + Math.sin(a) * 6,
                a, this.golden ? 224 : 208,
                this.golden ? LbkArt.Zuckerfarbe(i) : null, SPRINKLE_LANE);
            // Der Start liegt 6 px auf der angesagten Bahn vor - also 6 px weniger Flug,
            // damit die Spitze eines Streusels genau mit dem Ende der Ansage zusammenfaellt.
            streuselReichweite(b, SPRINKLE_LANE - 6);
            list.push(b);
        }
        LbkArt.burst(m.x, m.y, [LbkCfg.crumb, LbkCfg.icing], 6, 90, 0.34, { kind: 'spark' });
        LbkArt.shake(1.4, 0.07);
    }

    // Ansage am Boden: jede Wurfstraehne einzeln, genau die Winkel, die gleich fliegen
    drawUnder(ctx, camera) {
        if (this.dead) return;
        const st = this.state;
        if (st !== 'aim' && st !== 'throw') return;
        const m = this.fanFrom || this._muzzle();
        const p = camera.worldToScreen(m.x, m.y);
        const k = this._k();
        const step = this.golden ? 0.15 : 0.13;
        const flog = st === 'throw';
        for (let i = 0; i < this.fanN; i++) {
            const a = this.fanA + (i - (this.fanN - 1) / 2) * step;
            LateWorldArt.lane(ctx, p.x, p.y, a, SPRINKLE_LANE, 12, flog ? 1 : k,
                flog ? LbkCfg.warnGo : LbkCfg.warn);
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
        const k = this._k();
        const aim = st === 'aim' ? k : 0;
        const throwing = st === 'throw';
        const tired = !dead && this.hp <= this.maxHp / 3;
        const walk = this.moving && !dead ? Math.sin(this.step * 2) : 0;
        const bob = dead ? -1 : (this.moving ? Math.abs(walk) * 1.1 : Math.sin(t * 2.1) * 0.7)
            + aim * 1.8 - (throwing ? 1.2 : 0);
        const squ = dead ? 0 : (this.moving ? Math.abs(walk) * 0.026 : Math.sin(t * 2.1) * 0.013) + aim * 0.02;
        ctx.save();
        Kit915.scaleAt(ctx, 0, 0, 1 + squ, 1 - squ);
        ctx.scale(this.face, 1);
        if (this.isKeyGhost && !dead) Art.glow(ctx, 0, -22, 26, LbkCfg.gold, 0.26 + 0.1 * Math.sin(t * 3));
        const mood = dead ? 'dead' : (aim > 0 || throwing) ? 'attack' : tired ? 'tired' : 'calm';
        LbkArt.figure(ctx, {
            c: { fur: LbkCfg.dough, mid: LbkCfg.doughMid, dark: LbkCfg.doughDark },
            lw: 1.25, t, bob, walk, mood, k: aim,
            sprinkles: this.golden ? 12 : 3,
            smarties: this.golden ? 3 : 2,
            hold: aim > 0 || throwing ? 1 : 0,
            look: { x: this.look.x * this.face, y: this.look.y },
        });
        ctx.restore();
    }
}

// ══════════════════════════════════════════
// ── Boss: KRUEMELKOENIG (Advents-Welt 66) ──
// ══════════════════════════════════════════

// Grosser Lebkuchenmann mit Zuckerguss-Krone, 147 LP vor der zentralen Hochrechnung (js/main.js
// bossStarke), zwei Phasen, bleibt im Boss-Raum.
//   Ablauf Phase 1: Streusel-Salve -> Zuckerguss-Pfuetzen -> Streusel-Ring -> Verschnaufpause.
//   Phase 2 (halbe LP): schneller, mehr Streusel, die Pfuetzen kommen zweimal pro Umlauf.
//   Bei wenig Leben wird er nach jedem grossen Angriff schwindelig (Sterne, kurz wehrlos).
// Schaden macht nur, was angesagt ist (contactDamage = false); die Pfuetzen kleben nur ein.
class BossCrumbKing extends Enemy {
    constructor(x, y) {
        super(x, y, 88, 78);
        this.hp = 147;
        this.maxHp = 147;
        this.speed = 34;
        this.damage = 1;
        this.isBoss = true;
        this.contactDamage = false;
        this.phasesThroughWalls = false;
        this.shadow = { rx: 40, ry: 13, dy: 36, alpha: 0.32 };
        this.fxColor = LbkCfg.dough;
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
        // Salve und Ring
        this.fanA = 0;
        this.fanN = 6;
        this.fanFrom = null;
        this.ringFrom = null;
        this.ringA = 0;
        this.ringN = 10;
        // Zuckerguss
        this.icingPts = [];
    }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    // Wo der Koenig streut und kleckst (vor seinen Händen)
    _muzzle() { return { x: this.centerX() + this.face * 24, y: this.centerY() - 2 }; }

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
            LbkArt.burst(mx, my - 26, [LbkCfg.crumb, LbkCfg.icing, LbkCfg.gold], 26, 205, 0.7, { kind: 'star' });
            LbkArt.ring(mx, my, LbkCfg.icing, 104, 0.6, 6);
            LbkArt.shake(8, 0.45);
        }
        const still = this.state === 'intro' || this.state === 'dizzy';
        if (!still) {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 6);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 6);
            const zielstreu = this.state === 'sprinkleWind' || this.state === 'sprinkleFire' || this.state === 'icingWind';
            if (!zielstreu && Math.abs(dx) > 12) this.face = dx > 0 ? 1 : -1;
        }
        this.stateT -= dt;
        switch (this.state) {
            case 'intro':
                if (this.stateT <= 0) this._set('walk', 0);
                break;
            case 'walk': this._walk(dt, world, player, dist, dx, dy); break;
            case 'sprinkleWind':
                if (this.stateT <= 0) { this._fireSalve(projectiles); this._set('sprinkleFire', 0.26); }
                break;
            case 'sprinkleFire':
                if (this.stateT <= 0) this._afterBig();
                break;
            case 'ringWind':
                if (this.stateT <= 0) { this._fireRing(projectiles); this._set('ringFire', 0.26); }
                break;
            case 'ringFire':
                if (this.stateT <= 0) this._afterBig();
                break;
            case 'icingWind':
                if (this.stateT <= 0) { this._throwIcing(projectiles); this._set('icingThrow', 0.34); }
                break;
            case 'icingThrow':
                if (this.stateT <= 0) this._afterBig();
                break;
            case 'dizzy':
                if (this.stateT <= 0) {
                    this.cool = this.phase === 2 ? 0.45 : 0.8;
                    this._set('walk', 0);
                }
                break;
            default:                // pant
                if (this.stateT <= 0) this._set('walk', 0);
        }
        LbkArt.clampToRoom(this, world);
    }

    // ── Bewegung im Raum, dann der naechste grosse Angriff ──
    _walk(dt, world, player, dist, dx, dy) {
        this.moving = !player.dead;
        if (player.dead) { this.step += dt * 1.8; return; }
        this.step += dt * 5.4;
        let vx = 0, vy = 0;
        if (dist > 150) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 84) { vx = -dx / dist; vy = -dy / dist; }
        else { vx = (-dy / dist) * (this.seed > 5 ? 1 : -1); vy = (dx / dist) * (this.seed > 5 ? 1 : -1); }
        Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
        if (this.moving && Math.random() < dt * 5) LbkArt.crumbFx(this.centerX() - vx * 24, this.y + this.h - 3, 4);
        this.cool -= dt;
        if (this.cool > 0) return;
        const cyc = this.phase === 2 ? BossCrumbKing.CYCLE2 : BossCrumbKing.CYCLE1;
        const what = cyc[this.seq % cyc.length];
        this.seq++;
        if (what === 'salve') this._startSalve(player);
        else if (what === 'ring') this._startRing();
        else if (what === 'icing') this._startIcing(player);
        else this.cool = this.phase === 2 ? 0.45 : 0.9;        // bewusste Verschnaufpause
    }

    // ── a) Streusel-Salve: enger Faecher, jede Bahn einzeln angesagt ──
    _startSalve(player) {
        const m = this._muzzle();
        const near = LbkArt.nearTarget(player, this.centerX(), this.centerY(), 460);
        const ziel = near ? { x: near.t.x, y: near.t.y } : { x: m.x + this.look.x * 120, y: m.y + this.look.y * 120 };
        this.fanFrom = { x: m.x, y: m.y };
        this.fanA = Math.atan2(ziel.y - m.y, ziel.x - m.x);
        this.fanN = this.phase === 2 ? 9 : 6;
        if (Math.abs(Math.cos(this.fanA)) > 0.2) this.face = Math.cos(this.fanA) > 0 ? 1 : -1;
        this._set('sprinkleWind', this.phase === 2 ? 0.8 : 1.0);
    }

    _fanStep() { return this.phase === 2 ? 0.13 : 0.115; }

    _fireSalve(projectiles) {
        const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
        if (!list) return;
        const m = this.fanFrom || this._muzzle();
        for (let i = 0; i < this.fanN; i++) {
            if (LbkArt.unterCap(SPRINKLE_CAP, Sprinkle) >= SPRINKLE_CAP) break;
            const a = this.fanA + (i - (this.fanN - 1) / 2) * this._fanStep();
            const b = new Sprinkle(m.x + Math.cos(a) * 10, m.y + Math.sin(a) * 10,
                a, this.phase === 2 ? 238 : 214, LbkArt.Zuckerfarbe(i + this.seq), SPRINKLE_LANE_BOSS);
            b.big = true;
            streuselReichweite(b, SPRINKLE_LANE_BOSS - 10);        // 10 px Vorstart abziehen
            list.push(b);
        }
        LbkArt.burst(m.x, m.y, [LbkCfg.crumb, LbkCfg.icing, LbkCfg.gold], 12, 140, 0.4, { kind: 'spark' });
        LbkArt.shake(3.2, 0.12);
    }

    // ── b) Streusel-Ring: Salve rundum, die Ansage-Strahlen sind die Flugrichtungen ──
    _startRing() {
        const m = this._muzzle();
        this.ringFrom = { x: this.centerX(), y: this.centerY() - 4 };
        this.ringA = Math.random() * TAU;
        this.ringN = this.phase === 2 ? 14 : 10;
        this._set('ringWind', this.phase === 2 ? 0.76 : 0.94);
        if (Math.abs(Math.cos(this.ringA)) > 0.2) this.face = Math.cos(this.ringA) > 0 ? 1 : -1;
    }

    _fireRing(projectiles) {
        const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
        const c = this.ringFrom || { x: this.centerX(), y: this.centerY() };
        LbkArt.burst(c.x, c.y, [LbkCfg.icing, LbkCfg.crumb], 14, 165, 0.45, { kind: 'spark' });
        LbkArt.ring(c.x, c.y, LbkCfg.icing, SPRINKLE_RING, 0.34, 5);
        LbkArt.shake(4.4, 0.16);
        if (!list) return;
        for (let i = 0; i < this.ringN; i++) {
            if (LbkArt.unterCap(SPRINKLE_CAP, Sprinkle) >= SPRINKLE_CAP) break;
            const a = this.ringA + (TAU * i) / this.ringN;
            const b = new Sprinkle(c.x + Math.cos(a) * 12, c.y + Math.sin(a) * 12,
                a, this.phase === 2 ? 214 : 192, LbkArt.Zuckerfarbe(i + this.seq), SPRINKLE_RING);
            b.big = true;
            streuselReichweite(b, SPRINKLE_RING - 12);             // 12 px Vorstart abziehen
            list.push(b);
        }
    }

    // ── c) Zuckerguss-Pfuetzen: Warnkreis auf Mark und die Freunde, dann fliegt je ein Klecks ──
    _startIcing(player) {
        const pts = [];
        if (player && !player.dead) pts.push({ x: player.x + player.w / 2, y: player.y + player.h / 2 });
        const freunde = LbkArt.companions();
        // Phase 2 klebt jeder Freund, Phase 1 zwei - aber wechselnde, damit nie derselbe
        // systematisch verschont bleibt (wer einmal dran war, ist beim naechsten Wurf zuerst dran).
        const max = this.phase === 2 ? freunde.length : Math.min(2, freunde.length);
        const start = this.bigHits % Math.max(1, freunde.length);
        for (let i = 0; i < max; i++) {
            const c = freunde[(start + i) % freunde.length];
            pts.push({ x: c.x + (c.w || 20) / 2, y: c.y + (c.h || 20) / 2 });
        }
        this.icingPts = pts;
        this._set('icingWind', this.phase === 2 ? 0.88 : 1.06);
    }

    _throwIcing(projectiles) {
        const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
        const m = this._muzzle();
        for (const p of this.icingPts) {
            if (!list || LbkArt.unterCap(24, IcingGlop) >= 24) break;
            list.push(new IcingGlop(m.x, m.y, p.x, p.y));
        }
        LbkArt.burst(m.x, m.y, [LbkCfg.icing, LbkCfg.icingBody], 10, 120, 0.4, { kind: 'spark' });
        LbkArt.shake(2.2, 0.12);
        this.icingPts = [];
    }

    // Nach grossen Angriffen: Verschnaufpause - und bei wenig Leben wird er schwindelig.
    _afterBig() {
        this.bigHits++;
        const low = this.hp <= this.maxHp * 0.35;
        if (low) {
            this._set('dizzy', this.hp <= this.maxHp * 0.2 ? 2.2 : 1.7);
            LbkArt.burst(this.centerX(), this.y + 8, ['#ffe35a', LbkCfg.icing], 12, 100, 0.5, { kind: 'star' });
            return;
        }
        if (this.phase === 2 && this.bigHits % 3 === 0) {
            this._set('dizzy', 1.3);
            LbkArt.burst(this.centerX(), this.y + 8, ['#ffe35a', LbkCfg.icing], 9, 90, 0.45, { kind: 'star' });
            return;
        }
        this.cool = this.phase === 2 ? 0.5 : 0.9;
        this._set('pant', this.cool + 0.4);
    }

    // Ansagen am Boden: Wurfstraehnen, Strahlen des Rings, Kleckskreise - immer unter allen Figuren
    drawUnder(ctx, camera) {
        if (this.dead) return;
        const st = this.state;
        const k = this._k();
        if (st === 'sprinkleWind' || st === 'sprinkleFire') {
            const m = this.fanFrom || this._muzzle();
            const p = camera.worldToScreen(m.x, m.y);
            const flog = st === 'sprinkleFire';
            for (let i = 0; i < this.fanN; i++) {
                const a = this.fanA + (i - (this.fanN - 1) / 2) * this._fanStep();
                LateWorldArt.lane(ctx, p.x, p.y, a, SPRINKLE_LANE_BOSS, 15, flog ? 1 : k,
                    flog ? LbkCfg.warnGo : LbkCfg.warn);
            }
            return;
        }
        if (st === 'ringWind' || st === 'ringFire') {
            const c = this.ringFrom || { x: this.centerX(), y: this.centerY() };
            const p = camera.worldToScreen(c.x, c.y);
            if (st === 'ringWind') {
                LateWorldArt.rays(ctx, p.x, p.y, this.ringN, this.ringA, 16, SPRINKLE_RING, k, LbkCfg.warn);
                Art.ring(ctx, p.x, p.y, SPRINKLE_RING * (0.3 + 0.7 * k), LbkCfg.warn, 2.6, 0.32 + 0.3 * k);
            } else {
                Art.ring(ctx, p.x, p.y, SPRINKLE_RING, LbkCfg.warnGo, 3, 0.45);
            }
            return;
        }
        if (st === 'icingWind') {
            for (const p0 of this.icingPts) {
                const p = camera.worldToScreen(p0.x, p0.y);
                LateWorldArt.warn(ctx, p.x, p.y, POOL_R, k, LbkCfg.warnIcing);
                Art.ring(ctx, p.x, p.y, POOL_R * (0.35 + 0.65 * k), LbkCfg.icing, 2.4, 0.35 + 0.3 * k);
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

    // Riesiger Lebkuchenmann: dieselbe Figur wie die kleinen, 2,3-fach grosser, mit Zuckerguss-Krone.
    // Phase 2 mit roten Augen und broeckelnder Krume.
    _body(ctx, dead) {
        const S = 2.3;
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const p2 = this.phase === 2;
        const k = this._k();
        const dizzy = st === 'dizzy';
        const rest = st === 'pant';
        const intro = st === 'intro';
        const wind = (st === 'sprinkleWind' || st === 'ringWind' || st === 'icingWind') ? k : 0;
        const doing = st === 'sprinkleFire' || st === 'ringFire' || st === 'icingThrow';
        const walk = this.moving && !dizzy && !dead ? Math.sin(this.step * 2) : 0;
        const bob = dead ? -1 : (this.moving ? Math.abs(walk) * 1.2 : Math.sin(t * 1.7) * 1.0)
            + wind * 3.2 - (doing ? 2.0 : 0) - (rest ? 1.6 : 0);
        const squ = dead ? 0 : (this.moving ? Math.abs(walk) * 0.03 : Math.sin(t * 1.7) * 0.014) + wind * 0.022;
        ctx.save();
        Kit915.scaleAt(ctx, 0, 0, 1 + squ, 1 - squ);
        ctx.scale(this.face * S, S);
        if (p2 && !dead) Art.glow(ctx, 0, -26, 34, LbkCfg.crumb, 0.16 * this.angry + 0.06 * Math.sin(t * 6));
        const mood = dead ? 'dead' : dizzy ? 'dizzy'
            : (wind > 0 || doing || intro) ? 'attack'
                : rest ? 'tired' : 'calm';
        const f = LbkArt.figure(ctx, {
            c: { fur: p2 ? LbkCfg.kingDough : LbkCfg.dough, mid: LbkCfg.kingMid, dark: LbkCfg.kingDark },
            lw: 0.8, t, bob, walk, mood, k: wind, big: true,
            crown: 1, sprinkles: 12, smarties: 3,
            hold: wind > 0 || doing ? 1 : 0,
            crumbs: p2 && !dead, red: p2,
            look: { x: this.look.x * this.face, y: this.look.y },
        });
        ctx.restore();
        if (dizzy && !dead) LateWorldArt.dizzy(ctx, 0, f.ey * S - 12, 30, 4.8);
        // Phase 2: Zuckerguss tropft von der Krone
        if (p2 && !dizzy && !dead) {
            const vorher = ctx.globalAlpha;
            ctx.fillStyle = LbkCfg.icing;
            for (let i = 0; i < 3; i++) {
                const q = (t * 0.9 + i / 3) % 1;
                ctx.globalAlpha = vorher * (1 - q) * 0.55;
                ctx.beginPath();
                ctx.arc((0.8 + i * 4.2) * S + Math.sin(t * 3 + i) * 3, (f.hy - 7) * S + q * 26, 2.2 + q * 3.2, 0, TAU);
                ctx.fill();
            }
            ctx.globalAlpha = vorher;
        }
    }
}

BossCrumbKing.CYCLE1 = ['salve', 'icing', 'ring', 'walk'];
BossCrumbKing.CYCLE2 = ['salve', 'icing', 'ring', 'icing', 'salve', 'walk'];
