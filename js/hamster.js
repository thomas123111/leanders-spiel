// ── Welt 60: Hamsterlabyrinth (Idee von Leander, 03.11.2026) ──
// Zwei Arten Hamster in dem grossen Kaefig von innen:
//   1) Hamster in durchsichtigen Hamsterkugeln: die Kugel rollt durch die Gaenge, prallt an den
//      Waenden ab und lenkt auf Mark zu. Gefaehrlich ist die rollende Kugel selbst – Beruehrung
//      tut weh, die Ansage ist die Kugel, die auf einen zurollt.
//   2) Hamster mit dicken Backen: halten 110-230 Abstand, fuellen vorher sichtbar die Backen auf
//      (am Boden liegt eine rote Zielbahn in Wurfrichtung), dann spucken sie drei Sonnenblumenkerne
//      auf Mark ODER einen seiner Freunde. Der Kern trifft, wohin die Bahn zeigt (Ansage = Treffer).
//   Schluesseltraeger: GOLDENER Hamster mit prall gefuellten Backen – goldenes Fell, vier Koerner,
//   etwas zaeher. Das Flag `isKeyGhost` setzt js/main.js nach dem Erzeugen.
// Boss: RIESENHAMSTER PAUSBACK – Endgegner von Welt 60, bleibt im Boss-Raum (Kaefigmitte mit
//   Riesenrad), 148 LP, zwei Phasen.
//     1) Riesenrad-Sprint: er rennt in seinem Riesenrad, bis sich das Rad losreisst (das Rad
//        rattert, Bolzen fliegen) und durch die Arena rollt. Die Rollbahn liegt vorher als
//        Warnbahn am Boden. Treffer: Schaden und betaeubt (3 s, Leanders neuer Zustand).
//     2) Koerner-Salve: die Backen blaht sich auf, dann fliegen sechs (Phase 2: neun) Sonnen-
//        blumenkerne rundheraus – die Strahlen zeigen vorher jede Flugrichtung. Trifft Mark
//        UND die Freunde; Freunde verschwinden nie, ein toedlicher Treffer haut sie nur um.
//     3) Er schlaeft zwischendurch kurz ein (Zzz, steht still) – das ist Marks Zeit zum Zuschlagen.
//     4) Phase 2 (halbe LP): schneller, mehr Koerner, kuerzerer Schlaf. Bei wenig Leben wird er
//        nach einem Sprint SCHWINDELIG (Sterne, kurz wehrlos).
// Nur die Wirkungen, die Leander genannt hat: Schaden und Betaeubung. Kein Gift, kein Schlaf fuer
// Mark, kein Schleim.

const HamsterCfg = {
    fur: '#d9954a',             // goldbraunes Fell (lesbar auf hellem Holzspaene-Boden)
    furMid: '#b8793a',
    furDark: '#8a551f',
    belly: '#fdf0d2',           // heller Bauch
    face: '#fbe2b4',            // heller Gesichtsfleck
    cheek: '#f3d79a',           // Backenbeutel
    cheekFull: '#fdeec9',
    cheekLine: '#b98a44',
    ear: '#f0b28e',             // Innenohr
    nose: '#8a4a3a',
    tooth: '#fffdf2',
    gold: '#eab63c',            // Schluesseltraeger: goldenes Fell
    goldMid: '#c9942a',
    goldDark: '#9d7118',
    goldBelly: '#fdf3c8',
    seed: '#3a3340',            // Sonnenblumenkern
    seedMid: '#5b5168',
    seedPale: '#e6e0ea',
    seedDark: '#211c28',
    glass: '#cfeeff',           // Hamsterkugel
    glassRim: '#eaf7ff',
    glassDark: '#7fb6d8',
    wood: '#8ea6bd',            // Riesenrad: kuehles Metall, damit es sich vom goldenen Fell abhebt
    woodMid: '#5d7590',
    woodDark: '#33465c',
    brass: '#c8a05a',           // Achse und Stand (passt zu den Messingwaenden der Welt)
    accent: '#ffb84a',          // Weltaccent aus js/data.js
    warn: '#ff5a3d',
    warnSeed: '#ffb84a',
    zzz: '#dfe9ff',
};

const C_HAMSTER = { fur: HamsterCfg.fur, furMid: HamsterCfg.furMid, furDark: HamsterCfg.furDark, belly: HamsterCfg.belly };
const C_HAMSTER_GOLD = { fur: HamsterCfg.gold, furMid: HamsterCfg.goldMid, furDark: HamsterCfg.goldDark, belly: HamsterCfg.goldBelly };

// Normaler Hamster
const HAM_WIND = 0.55;          // Backen fuellen (Ansage)
const HAM_SPIT = 0.26;          // Spucken selbst
const HAM_SEED_SPEED = 236;
const HAM_SEED_R = 6;
const HAM_SEED_DMG = 1;
const HAM_SEED_CAP = 46;        // Leistungsdeckel: höchstens so viele Koerner dieser Welt
const HAM_BALL_R = 15;          // Rollradius der Hamsterkugel ( fuer die Drehung)

// Boss (Zeiten in der schnellen Boss-Zeit; Ansagen und Schwindel behalten dank js/main.js ihre
// echte Laenge, der Schlaf haelt gut zwei echte Sekunden)
const HB_BREAK = 1.15;          // Rad rattert sich los
const HB_AIM = 0.9;             // Rollbahn ansagen
const HB_ROLL = 1.6;            // das Rad rollt durch die Arena
const HB_ROLL_SPEED = 150;
const HB_SEED_WIND = 1.15;      // Backen blaen sich auf
const HB_SEED_FIRE = 0.5;
const HB_SLEEP_WIND = 0.9;      // gaehnen
const HB_SLEEP = 6.5;           // einschlafen (~1,9 s echte Zeit zum Zuschlagen)
const HB_DIZZY = 2.2;
const HB_SEED_SPEED = 168;
const HB_SEED_R = 8;
const HB_SEED_DMG = 2;

// ── gemeinsame Helfer der Welt 60 ──
const HamsterKit = {
    // Schaden an Mark ueber die Engine (Wackeln, Ton, roter Rand); ohne Engine direkt.
    hurt(player, amount, angle, force) {
        if (typeof Game !== 'undefined' && istMarkZiel(player) && typeof Game._hurtPlayer === 'function') {
            Game._hurtPlayer(amount, angle, force);
        } else if (player && player.takeDamage) {
            player.takeDamage(amount, angle, force);
        }
    },

    // Treffbare Begleiter (Juri, Krokodil, Panda – nicht die Schlange auf Marks Schulter)
    friends() {
        const out = [];
        const list = typeof Game !== 'undefined' && Game.companions ? Game.companions : [];
        for (const c of list) {
            if (!c || c.dead || typeof c.knockOut !== 'function' || c.koTimer > 0) continue;
            out.push(c);
        }
        return out;
    },

    // Freund treffen: Schaden und (beim Boss) Betaeubung, aber nie verschwinden.
    hitFriend(c, dmg, daze) {
        if (!c || c.dead || c.koTimer > 0 || c.iFrames > 0) return false;
        if (c.hp - dmg <= 0) c.knockOut(6);
        else c.takeDamage(dmg);
        if (daze && typeof c.daze === 'function') c.daze(daze);
        HamsterKit.burst(c.x + (c.w || 20) / 2, c.y + (c.h || 20) / 2,
            [HamsterCfg.seedMid, '#ffffff', HamsterCfg.furMid], 8, 120, 0.4, { kind: 'star' });
        return true;
    },

    // Alle treffbaren Ziele (Mark zuerst, dann die Freunde)
    targets(player) {
        const out = [];
        if (player && !player.dead) {
            out.push({ ref: player, x: player.x + player.w / 2, y: player.y + player.h / 2, isPlayer: true });
        }
        for (const c of HamsterKit.friends()) {
            out.push({ ref: c, x: c.x + (c.w || 20) / 2, y: c.y + (c.h || 20) / 2 });
        }
        return out;
    },

    // Naechstes Wurfziel, moeglichst ein anderes als beim letzten Wurf.
    pickTarget(e, player, last) {
        const list = HamsterKit.targets(player);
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
        const r = HamsterKit.room();
        if (!r) return;
        e.x = clamp(e.x, r.x + 2, Math.max(r.x + 2, r.x + r.w - e.w - 2));
        e.y = clamp(e.y, r.y + 2, Math.max(r.y + 2, r.y + r.h - e.h - 2));
    },

    free(world, x, y, w, h) {
        return !world || !world.collideRect || world.collideRect({ x, y, w, h }).length === 0;
    },

    // Ist die Stelle acht Einheiten weiter in Richtung (dx, dy) frei? (Prueft die rollende Kugel)
    ahead(e, world, dx, dy, d) {
        return HamsterKit.free(world, e.x + dx * d, e.y + dy * d, e.w, e.h);
    },

    // Koernerbisher in der Luft (Leistungsdeckel)
    seeds() {
        if (typeof Game === 'undefined' || !Game.projectiles) return 0;
        let n = 0;
        for (const p of Game.projectiles) if (!p.dead && p.hamsterWorld) n++;
        return n;
    },

    // Ein Sonnenblumenkern auf den Weg (eigener Flugeigner: trifft Mark UND die Freunde)
    spit(x, y, a, speed, r, dmg, big) {
        if (typeof Game === 'undefined' || !Game.projectiles) return null;
        if (HamsterKit.seeds() >= HAM_SEED_CAP) return null;
        const s = new HamsterSeed(x, y, Math.cos(a) * speed, Math.sin(a) * speed, dmg, r, big);
        Game.projectiles.push(s);
        return s;
    },

    // ── Sonnenblumenkern (laenglich, dunkel, heller Laengsstreifen) ──
    seed(ctx, x, y, r, rot, lw = 1.1) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot || 0);
        Art.body(ctx, 0, 0, r * 0.72, r, HamsterCfg.seed, { glossy: true, lineWidth: lw });
        ctx.strokeStyle = HamsterCfg.seedPale;
        ctx.lineWidth = Math.max(0.6, lw * 0.55);
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.62);
        ctx.lineTo(0, r * 0.62);
        ctx.stroke();
        Art.shine(ctx, -r * 0.2, -r * 0.34, r * 0.22, r * 0.16, -0.4, 0.5);
        ctx.restore();
    },

    // ── Hamster von vorn, Fußpunkt (0, 0). Eine Einheit = normaler Hamster; der Riese zeichnet
    // dieselbe Figur groesser (ctx.scale vorher).
    // p = { c, lw, t, bob, walk, cheeks, paws: {b, f}, seed, mood, look, red, earFlat }
    figure(ctx, p) {
        const c = p.c, lw = p.lw, t = p.t || 0;
        const hip = -6 - p.bob;
        const full = p.cheeks || 1;                        // Fuellung der Backen (1 = normal)
        const twitch = Math.sin(t * 3.1) * 0.5;
        // kleiner Stummelschwanz (hinter dem Koerper)
        Art.body(ctx, -7.4, hip - 4 + twitch * 0.4, 2, 1.7, c.furDark, { highlight: false, lineWidth: lw * 0.6, rot: 0.5 });
        // Fuesse (kurz, breit gestellt)
        for (const s of [-1, 1]) {
            const lift = Math.max(0, s * (p.walk || 0)) * 1.8;
            const fx = s * 4.4;
            Art.limb(ctx, s * 3, hip - 1.5, fx, -2.4 - lift, 4.2, c.furMid, { lineWidth: lw });
            Art.body(ctx, fx + s * 0.7, -1.6 - lift, 3.2, 1.9, c.furDark, { lineWidth: lw * 0.85 });
        }
        // Rumpf: birnig, dicker Bauch
        const top = hip - 16;
        Art.shape(ctx, g => {
            g.moveTo(-6.2, hip + 1.5);
            g.bezierCurveTo(-10.4, hip - 2.5, -10.2, hip - 9.5, -8.2, top + 1.5);
            g.bezierCurveTo(-6.6, top - 1.2, 6.6, top - 1.2, 8.2, top + 1.5);
            g.bezierCurveTo(10.2, hip - 9.5, 10.4, hip - 2.5, 6.2, hip + 1.5);
            g.quadraticCurveTo(0, hip + 4, -6.2, hip + 1.5);
            g.closePath();
        }, { x: -10.4, y: top - 2, w: 20.8, h: hip + 4 - top }, c.fur, { glossy: true, lineWidth: lw });
        Art.body(ctx, 0, hip - 5.4, 5.2, 5.2, c.belly, { highlight: false, lineWidth: lw * 0.7 });
        // Pfoten
        const paw = (s, h) => {
            const sx = s * 6.6, sy = top + 3;
            Art.limb(ctx, sx, sy, (sx + h.x) / 2 + s * 1.4, (sy + h.y) / 2 + 0.8, 3.4, s < 0 ? c.furMid : c.fur, { lineWidth: lw });
            Art.body(ctx, h.x, h.y, 2.2, 2, HamsterCfg.face, { lineWidth: lw * 0.8 });
        };
        paw(-1, p.paws.b);
        paw(1, p.paws.f);
        if (p.seed > 0) HamsterKit.seed(ctx, (p.paws.b.x + p.paws.f.x) / 2, (p.paws.b.y + p.paws.f.y) / 2 - 1.4, 2.8 * p.seed, t * 1.6, lw);
        // Kopf mit zwei runden Ohren
        const hx = 0.9, hy = top - 7.4 + (p.headDy || 0);
        for (const s of [-1, 1]) {
            const ey = hy - 6.2 + (p.earFlat ? 2.4 : 0);
            Art.body(ctx, hx + s * 5.9, ey, 2.9, p.earFlat ? 2.2 : 2.9, c.fur, { lineWidth: lw });
            Art.body(ctx, hx + s * 5.9, ey + 0.2, 1.5, p.earFlat ? 1.1 : 1.5, HamsterCfg.ear, { highlight: false, lineWidth: lw * 0.55 });
        }
        Art.body(ctx, hx, hy, 7.9, 7.5, c.fur, { glossy: true, lineWidth: lw });
        // Die Backen – Leanders Kennzeichen: zwei pralle Beutel an den Kopfseiten
        for (const s of [-1, 1]) {
            const cr = 3.5 * full;
            Art.body(ctx, hx + s * (5.2 + (full - 1) * 1.6), hy + 2.6, cr, cr * 0.92,
                full > 1.25 ? HamsterCfg.cheekFull : HamsterCfg.cheek,
                { outline: HamsterCfg.cheekLine, lineWidth: lw * 0.75, glossy: true });
            if (full > 1.25) HamsterKit.seed(ctx, hx + s * (5.6 + (full - 1) * 1.6), hy + 2.2, 1.5, s * 0.5, lw * 0.5);
        }
        // heller Gesichtsfleck, Nase, Nagezaehne, Schnurrhaare
        Art.shape(ctx, g => {
            g.moveTo(hx, hy - 2.6);
            g.bezierCurveTo(hx + 4.6, hy - 4, hx + 5.2, hy + 1.4, hx + 3.4, hy + 4.6);
            g.bezierCurveTo(hx + 1.8, hy + 7, hx - 1.8, hy + 7, hx - 3.4, hy + 4.6);
            g.bezierCurveTo(hx - 5.2, hy + 1.4, hx - 4.6, hy - 4, hx, hy - 2.6);
            g.closePath();
        }, { x: hx - 5.2, y: hy - 4, w: 10.4, h: 11 }, HamsterCfg.face, { highlight: false, lineWidth: lw * 0.6 });
        const mood = p.mood, look = p.look || { x: 0, y: 0 };
        if (mood === 'dead') LateWorldArt.xEyes(ctx, hx, hy - 0.8, 1.5, 2.6);
        else if (mood === 'dizzy') {
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = lw * 0.8;
            for (const s of [-1, 1]) {
                ctx.beginPath();
                for (let i = 0; i <= 14; i++) {
                    const a = i * 0.75 + t * 6 * s, r = 0.2 + i * 0.1;
                    const x = hx + s * 2.6 + Math.cos(a) * r, y = hy - 0.8 + Math.sin(a) * r;
                    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
                }
                ctx.stroke();
            }
        } else {
            const open = mood === 'sleep' ? 0 : mood === 'tired' ? 0.5 : 1;
            for (const s of [-1, 1]) {
                Art.eye(ctx, hx + s * 2.6, hy - 0.8, 1.9, { x: look.x, y: look.y },
                    { angry: mood === 'angry', side: s < 0 ? 'left' : 'right',
                      iris: p.red ? '#ff3b3b' : '#5a3212', open });
            }
        }
        if (mood !== 'sleep') {
            ctx.fillStyle = HamsterCfg.nose;
            ctx.beginPath();
            ctx.ellipse(hx, hy + 2.4, 1.15, 0.85, 0, 0, TAU);
            ctx.fill();
            Art.mouth(ctx, hx, hy + 5.2, 3.6,
                mood === 'open' ? 'teeth' : mood === 'dizzy' || mood === 'tired' ? 'o' : 'angry');
            ctx.strokeStyle = HamsterCfg.cheekLine;
            ctx.lineWidth = Math.max(0.5, lw * 0.5);
            ctx.beginPath();
            for (const s of [-1, 1]) {
                for (let i = 0; i < 2; i++) {
                    const y0 = hy + 2.2 + i * 1.5;
                    ctx.moveTo(hx + s * 3.2, y0);
                    ctx.lineTo(hx + s * (7.4 + i * 0.8), y0 - 0.9 + i * 1.5);
                }
            }
            ctx.stroke();
        } else {
            Art.mouth(ctx, hx, hy + 4.6, 3, 'o');
        }
        return { hx, hy };
    },

    // ── durchsichtige Hamsterkugel mit laufendem Hamster darin (Mittelpunkt 0, 0) ──
    // p = { r, rot, t, c, lw, walk, mood, look, cheeks }
    ball(ctx, p) {
        const r = p.r, lw = p.lw, t = p.t || 0;
        // Hamster darin (klein, laeuft – die Kugel dreht sich um ihn)
        ctx.save();
        ctx.scale(0.62, 0.62);
        ctx.translate(0, 13);
        HamsterKit.figure(ctx, {
            c: p.c, lw: lw * 2, t, bob: Math.abs(Math.sin(p.walk || 0)) * 1.2, walk: p.walk,
            cheeks: p.cheeks || 1, paws: { b: { x: -5, y: -3 - Math.max(0, -(p.walk || 0)) * 1.6 }, f: { x: 5, y: -3 + Math.max(0, p.walk || 0) * 1.6 } },
            mood: p.mood, look: p.look,
        });
        ctx.restore();
        // Glas darueber: dunster Hauch, damit der Hamster darin zu sehen bleibt
        const a0 = ctx.globalAlpha;
        ctx.globalAlpha = a0 * 0.22;
        Art.body(ctx, 0, 0, r, r, HamsterCfg.glass, { flat: true, highlight: false, outline: false });
        ctx.globalAlpha = a0;
        ctx.beginPath();
        ctx.ellipse(0, 0, r, r, 0, 0, TAU);
        ctx.strokeStyle = HamsterCfg.glassDark;
        ctx.lineWidth = lw * 1.15;
        ctx.stroke();
        // rollende Oeffnungen am Rand (daran sieht Kinder die Drehung)
        for (let i = 0; i < 6; i++) {
            const a = p.rot + (i * TAU) / 6;
            Art.body(ctx, Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82, r * 0.11, r * 0.11,
                HamsterCfg.glassDark, { highlight: false, lineWidth: lw * 0.45 });
        }
        Art.ring(ctx, 0, 0, r * 0.82, HamsterCfg.glassRim, Math.max(0.7, r * 0.06), 0.4);
        Art.shine(ctx, -r * 0.34, -r * 0.42, r * 0.26, r * 0.16, -0.6, 0.7);
        Art.shine(ctx, r * 0.3, r * 0.4, r * 0.12, r * 0.08, -0.6, 0.4);
    },

    // ── Riesenrad (Mittelpunkt 0, cy, Radius r) ──
    wheelStand(ctx, cy, r) {
        for (const s of [-1, 1]) Art.limb(ctx, s * r * 0.66, 0, 0, cy, Math.max(2.4, r * 0.13), HamsterCfg.brass, { lineWidth: 1.5 });
        Art.box(ctx, -r * 0.86, -4.5, r * 1.72, 4.5, 2, HamsterCfg.brass, { lineWidth: 1.4 });
    },

    wheelBack(ctx, cy, r, rot, wob, lw = 1.6) {
        ctx.save();
        ctx.translate(wob || 0, 0);
        Art.ring(ctx, 0, cy, r, HamsterCfg.woodDark, Math.max(2, r * 0.17), 1);
        Art.ring(ctx, 0, cy, r, HamsterCfg.wood, Math.max(1.2, r * 0.1), 1);
        // Spreizen (Laufflaechen-Latten)
        ctx.lineCap = 'round';
        ctx.strokeStyle = HamsterCfg.woodMid;
        ctx.lineWidth = Math.max(1.4, r * 0.06);
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
            const a = rot + (i * TAU) / 8;
            ctx.moveTo(Math.cos(a) * r * 0.22, cy + Math.sin(a) * r * 0.22);
            ctx.lineTo(Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9);
        }
        ctx.stroke();
        Art.ring(ctx, 0, cy, r * 0.56, HamsterCfg.woodMid, Math.max(1, r * 0.04), 1);
        ctx.restore();
    },

    wheelHub(ctx, cy, r, lw = 1.6) {
        Art.body(ctx, 0, cy, r * 0.2, r * 0.2, HamsterCfg.brass, { lineWidth: lw, glossy: true });
    },

    // vorderer Felgenbogen – liegt vor dem Hamster und zeigt die Tiefe des Rads
    wheelFront(ctx, cy, r, rot, wob, lw = 1.6) {
        ctx.save();
        ctx.translate(wob || 0, 0);
        ctx.lineCap = 'round';
        ctx.strokeStyle = HamsterCfg.wood;
        ctx.lineWidth = Math.max(1.6, r * 0.13);
        ctx.beginPath();
        ctx.arc(0, cy, r * 0.94, 0.16 * Math.PI, 0.84 * Math.PI);
        ctx.stroke();
        ctx.strokeStyle = HamsterCfg.glassRim;
        ctx.globalAlpha = ctx.globalAlpha * 0.35;
        ctx.lineWidth = Math.max(0.8, r * 0.05);
        ctx.beginPath();
        ctx.arc(0, cy, r * 0.86, 1.08 * Math.PI, 1.72 * Math.PI);
        ctx.stroke();
        ctx.restore();
    },

    // Risse im Rad (loesendes Rad) und fliegende Bolzen
    cracks(ctx, cy, r, k, seed) {
        const a0 = ctx.globalAlpha;
        ctx.globalAlpha = a0 * (0.35 + 0.55 * k);
        ctx.strokeStyle = '#3a2412';
        ctx.lineWidth = 1.6;
        for (let i = 0; i < 3; i++) {
            const a = seed + i * 2.1;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * r * 0.96, cy + Math.sin(a) * r * 0.96);
            ctx.lineTo(Math.cos(a + 0.16) * r * 0.7, cy + Math.sin(a + 0.16) * r * 0.7);
            ctx.lineTo(Math.cos(a + 0.02) * r * 0.48, cy + Math.sin(a + 0.02) * r * 0.48);
            ctx.stroke();
        }
        ctx.globalAlpha = a0;
        for (let i = 0; i < 4; i++) {
            const a = seed + i * 1.7;
            const d = 6 + k * (26 + i * 6);
            Art.body(ctx, Math.cos(a) * d, cy + Math.sin(a) * d - k * 6, 1.9, 1.9, HamsterCfg.brass,
                { highlight: false, lineWidth: 1 });
        }
    },
};

// ══════════════════════════════════════════
// ── Sonnenblumenkern (fliegt gerade, trifft Mark und die Freunde) ──
// ══════════════════════════════════════════

// Eigener Flugeigner (owner 'lobber' wie in js/monkey.js): die Engine prueft fuer ihn keine Treffer,
// deshalb trifft ein Kern auch Juri und das Krokodil, ohne sie verschwinden zu lassen.
class HamsterSeed extends Projectile {
    constructor(sx, sy, vx, vy, dmg, r, big) {
        super(sx, sy, vx, vy, dmg, 'lobber', 110);
        this.radius = r;
        this.big = !!big;
        this.hamsterWorld = true;
        this.lifetime = 2.2;
        this.spin = randRange(-11, 11);
    }

    update(dt, world) {
        this.age += dt;
        this.lifetime -= dt;
        const nx = this.x + this.vx * dt, ny = this.y + this.vy * dt;
        if (world && world.isWall && world.isWall(nx, ny)) {
            this._puff();
            this.dead = true;
            return;
        }
        this.x = nx;
        this.y = ny;
        this._touch();
        if (this.lifetime <= 0) this._puff();
    }

    _touch() {
        const p = typeof Game !== 'undefined' ? Game.player : null;
        if (p && !p.dead) {
            const px = p.x + p.w / 2, py = p.y + p.h / 2;
            if (Math.hypot(px - this.x, py - this.y) < this.radius + p.w * 0.4) {
                HamsterKit.hurt(p, this.damage, Math.atan2(this.vy, this.vx), 120);
                this._puff();
                return;
            }
        }
        for (const c of HamsterKit.friends()) {
            const w = c.w || 20, h = c.h || 20;
            const cx = c.x + w / 2, cy = c.y + h / 2;
            if (Math.hypot(cx - this.x, cy - this.y) < this.radius + Math.max(w, h) * 0.42) {
                HamsterKit.hitFriend(c, this.damage, this.big ? 3 : 0);
                this._puff();
                return;
            }
        }
    }

    _puff() {
        if (this.dead) return;
        this.dead = true;
        HamsterKit.burst(this.x, this.y, [HamsterCfg.seedMid, HamsterCfg.seedPale, HamsterCfg.furMid],
            this.big ? 9 : 6, 110, 0.36, { gravity: 240, size: this.big ? 3.4 : 2.6 });
    }

    draw(ctx, camera) {
        const g = camera.worldToScreen(this.x, this.y);
        const a0 = ctx.globalAlpha;
        ctx.globalAlpha = a0 * clamp(this.lifetime / 0.2, 0, 1);
        if (this.big) Art.glow(ctx, g.x, g.y, this.radius * 2.2, HamsterCfg.warnSeed, 0.3);
        HamsterKit.seed(ctx, g.x, g.y, this.radius, this.age * this.spin, 1.2);
        ctx.globalAlpha = a0;
    }
}

// ══════════════════════════════════════════
// ── Hamster (normaler Gegner): Kugel-Roller oder Koernerwerfer ──
// ══════════════════════════════════════════

class Hamster extends Enemy {
    constructor(x, y) {
        const ball = Math.random() < 0.55;
        super(x, y, ball ? 30 : 26, ball ? 30 : 28);
        this.mode = ball ? 'ball' : 'spit';
        this.hp = 7;
        this.maxHp = 7;
        this.speed = ball ? randRange(78, 92) : randRange(44, 54);
        this.damage = 1;
        this.contactDamage = ball;             // die Kugel rollt auf einen zu; der Werfer beisst nicht
        this.phasesThroughWalls = false;
        this.flying = false;
        this.detectionRange = ball ? 250 : 300;
        this.fxColor = HamsterCfg.furMid;
        this.seed = Math.random() * 10;
        this.face = Math.random() < 0.5 ? 1 : -1;
        this.look = { x: 0, y: 0.15 };
        this.state = 'walk';
        this.stateT = 0;
        this.stateDur = 0;
        this.dir = { x: this.face, y: randRange(-0.6, 0.6) };
        this._normDir();
        this.roll = 0;
        this.step = Math.random() * 6;
        this.moving = false;
        this.stuck = 0;
        this.gold = false;                     // goldener Schluesseltraeger
        this.aim = null;
        this.lastTarget = null;
        this.cool = randRange(0.8, 1.9);
        this._keyInit = false;
    }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    _colors() { return this.gold ? C_HAMSTER_GOLD : C_HAMSTER; }

    _normDir() {
        const l = Math.hypot(this.dir.x, this.dir.y) || 1;
        this.dir.x /= l;
        this.dir.y /= l;
    }

    update(dt, world, player) {
        this.baseUpdate(dt, world);
        if (this.dead) return;
        if (this.isKeyGhost && !this._keyInit) {
            // Schluesseltraeger (Flag setzt main.js): goldenes Fell, prall gefuellte Backen
            this._keyInit = true;
            this.gold = true;
            this.mode = 'spit';
            this.w = 28;
            this.h = 30;
            this.hp = this.maxHp = 9;
            this.contactDamage = false;
        }
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        this.moving = false;
        if (this.state !== 'spitWind' && this.state !== 'spit') {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 7);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 7);
            if (Math.abs(dx) > 6) this.face = dx > 0 ? 1 : -1;
        }
        this.stateT -= dt;
        if (this.mode === 'ball') {
            this._rollAbout(dt, world, player, dist, dx, dy);
            return;
        }
        switch (this.state) {
            case 'spitWind':
                if (this.stateT <= 0) this._fire(world);
                break;
            case 'spit':
                if (this.stateT <= 0) {
                    this.cool = this.gold ? randRange(0.9, 1.4) : randRange(1.3, 1.9);
                    this._set('walk', 0);
                }
                break;
            default: this._walk(dt, world, player, dist, dx, dy);
        }
    }

    // ── Kugel: durch die Gaenge rollen, an Waenden abprallen ──
    _rollAbout(dt, world, player, dist, dx, dy) {
        if (!player.dead && dist < this.detectionRange) {
            const want = Math.atan2(dy, dx);
            const cur = Math.atan2(this.dir.y, this.dir.x);
            let d = want - cur;
            while (d > Math.PI) d -= TAU;
            while (d < -Math.PI) d += TAU;
            const a = cur + clamp(d, -2.2 * dt, 2.2 * dt);
            this.dir = { x: Math.cos(a), y: Math.sin(a) };
        }
        const spd = this.speed * (!player.dead && dist < this.detectionRange ? 1 : 0.55);
        const blocked = Kit915.rush(this, this.dir.x * spd * dt, this.dir.y * spd * dt, world);
        this.roll += (spd * dt / HAM_BALL_R) * (this.dir.x >= 0 ? 1 : -1);
        this.step += dt * 9;
        this.moving = true;
        if (Math.abs(dx) > 8) this.face = dx > 0 ? 1 : -1;
        if (blocked) {
            this.dir = this._bounce(world);
            this.stuck += dt;
            HamsterKit.burst(this.centerX(), this.y + this.h - 2, [HamsterCfg.belly, '#ffffff'], 4, 70, 0.3, { gravity: 160 });
        } else this.stuck = Math.max(0, this.stuck - dt);
        if (this.stuck > 0.7) {
            const a = Math.random() * TAU;
            this.dir = { x: Math.cos(a), y: Math.sin(a) };
            this.stuck = 0;
        }
    }

    // naechste freie Flugrichtung: erst x spiegeln, dann y, dann beides
    _bounce(world) {
        const cands = [
            { x: -this.dir.x, y: this.dir.y },
            { x: this.dir.x, y: -this.dir.y },
            { x: -this.dir.x, y: -this.dir.y },
        ];
        for (const d of cands) if (HamsterKit.ahead(this, world, d.x, d.y, 8)) return d;
        const a = Math.random() * TAU;
        return { x: Math.cos(a), y: Math.sin(a) };
    }

    // ── Werfer: Abstand halten, Backen fuellen, Koerner spucken ──
    _walk(dt, world, player, dist, dx, dy) {
        if (player.dead) {
            this.step += dt * 2;
            this._moveWithCollision(Math.sin(this.step) * this.speed * 0.25 * dt,
                Math.cos(this.step * 0.7) * this.speed * 0.25 * dt, world);
            return;
        }
        this.cool -= dt;
        let vx = 0, vy = 0;
        if (dist > 205) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 108) { vx = -dx / dist; vy = -dy / dist; }
        if (vx || vy) {
            Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
            this.moving = true;
            this.step += dt * 7.4;
        } else this.step += dt * 2;
        if (this.cool > 0 || dist > 320) return;
        const t = HamsterKit.pickTarget(this, player, this.lastTarget);
        if (!t) {
            this.cool = 0.6;
            return;
        }
        this.lastTarget = t.ref;
        this.aim = { x: t.x, y: t.y };
        if (Math.abs(t.x - this.centerX()) > 3) this.face = t.x > this.centerX() ? 1 : -1;
        this._set('spitWind', this.gold ? HAM_WIND * 0.85 : HAM_WIND);
    }

    // drei Koerner (goldene vier) in einem kleinen Facher auf die angesagte Stelle
    _fire(world) {
        const cx = this.centerX(), cy = this.centerY();
        const a = this.aim || { x: cx + this.face * 60, y: cy };
        const base = Math.atan2(a.y - cy, a.x - cx);
        const n = this.gold ? 4 : 3;
        let fired = 0;
        for (let i = 0; i < n; i++) {
            const off = (i - (n - 1) / 2) * 0.13;
            const sx = cx + Math.cos(base + off) * 9, sy = cy - 4 + Math.sin(base + off) * 9;
            if (HamsterKit.spit(sx, sy, base + off, HAM_SEED_SPEED, HAM_SEED_R, HAM_SEED_DMG, false)) fired++;
        }
        if (fired) {
            HamsterKit.burst(cx + Math.cos(base) * 10, cy - 4 + Math.sin(base) * 10,
                [HamsterCfg.seed, HamsterCfg.seedPale], 5, 90, 0.28, {});
            if (typeof Sound !== 'undefined' && Sound.shoot) Sound.shoot();
        }
        this._set('spit', HAM_SPIT);
    }

    // Ansage: Zielbahn am Boden, solange die Backen sich fuellen
    drawUnder(ctx, camera) {
        if (this.dead || this.mode !== 'spit' || this.state !== 'spitWind' || !this.aim) return;
        const cx = this.centerX(), cy = this.centerY();
        const a = Math.atan2(this.aim.y - cy, this.aim.x - cx);
        const len = clamp(Math.hypot(this.aim.x - cx, this.aim.y - cy), 20, 260);
        const p = camera.worldToScreen(cx, cy);
        LateWorldArt.lane(ctx, p.x, p.y, a, len, 15, this._k(), HamsterCfg.warn);
    }

    draw(ctx, camera) {
        const pos = camera.worldToScreen(this.x, this.y);
        const cx = pos.x + this.w / 2;
        const foot = pos.y + this.h;
        ctx.save();
        if (this.dead) {
            if (LateWorldArt.deathPop(ctx, this, cx, foot - 12)) {
                ctx.translate(cx, foot);
                this._body(ctx, true);
            }
            ctx.restore();
            return;
        }
        ctx.translate(cx, foot);
        this._body(ctx, false);
        ctx.restore();
        if (this.isKeyGhost) LateWorldArt.keyBadge(ctx, cx, pos.y - 13 + Math.sin(Art.time * 3 + this.seed) * 2);
    }

    _body(ctx, dead) {
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const c = this._colors();
        const walk = this.moving && !dead ? Math.sin(this.step) : 0;
        const wind = st === 'spitWind' ? this._k() : 0;
        const spitting = st === 'spit';
        const tired = !dead && this.hp <= this.maxHp / 2;
        const bob = dead ? -1 : (this.moving ? Math.abs(walk) * 0.9 : Math.sin(t * 2.8) * 0.5) + wind * 1.1;
        if (this.mode === 'ball') {
            const mood = dead ? 'dead' : 'angry';
            if (!dead) Art.glow(ctx, 0, -HAM_BALL_R, 26, HamsterCfg.glass, 0.22);
            if (this.isKeyGhost && !dead) Art.glow(ctx, 0, -HAM_BALL_R, 26, '#ffd23f', 0.28 + 0.1 * Math.sin(t * 3));
            ctx.translate(0, -HAM_BALL_R);
            HamsterKit.ball(ctx, {
                r: HAM_BALL_R, rot: this.roll, t, c, lw: 1.25,
                walk: this.moving ? this.step : 0, mood, look: { x: this.look.x * this.face, y: this.look.y },
            });
            return;
        }
        const full = 1 + (this.gold ? 0.55 : 0.12) + wind * (this.gold ? 0.7 : 0.85);
        let pb = { x: -5.4, y: -2.6 - Math.max(0, -walk) * 1.6 };
        let pf = { x: 5.4, y: -2.6 + Math.max(0, walk) * 1.6 };
        let hold = 0;
        if (wind) { pb = { x: -4.4, y: -6 - wind * 2 }; pf = { x: 6, y: -6 - wind * 2 }; hold = 0.9; }
        else if (spitting) { pb = { x: -6.6, y: -3.4 }; pf = { x: 8.6, y: -4.4 }; }
        ctx.save();
        Kit915.scaleAt(ctx, 0, 0, 1 + (this.moving ? Math.abs(walk) * 0.035 : 0), 1 - (this.moving ? Math.abs(walk) * 0.035 : 0));
        ctx.scale(this.face, 1);
        if (this.isKeyGhost && !dead) Art.glow(ctx, 0, -14, 24, '#ffd23f', 0.3 + 0.1 * Math.sin(t * 3));
        const mood = dead ? 'dead' : (wind > 0.15 || spitting) ? 'open' : tired ? 'tired' : 'angry';
        HamsterKit.figure(ctx, { c, lw: 1.2, t, bob, walk, cheeks: full, paws: { b: pb, f: pf }, seed: hold,
            mood, look: { x: this.look.x * this.face, y: this.look.y } });
        ctx.restore();
    }
}

// ══════════════════════════════════════════
// ── Boss: RIESENHAMSTER PAUSBACK (Endgegner Welt 60) ──
// ══════════════════════════════════════════

class BossGiantHamster extends Enemy {
    constructor(x, y) {
        super(x, y, 96, 88);
        this.hp = 148;
        this.maxHp = 148;
        this.speed = 30;
        this.damage = 2;
        this.isBoss = true;
        this.contactDamage = false;            // gefaehrlich sind Rad, Koerner – und der Sprint
        this.phasesThroughWalls = false;
        this.shadow = { rx: 42, ry: 13, dy: 42, alpha: 0.32 };
        this.fxColor = HamsterCfg.accent;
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
        this.wheelRot = 0;
        this.loose = false;                    // Riesenrad ist losgerissen
        this.rollDir = null;
        this.rollLen = 0;
        this.rollHit = false;
        this.ringN = 6;
        this.ringOff = 0;
        this.angry = 0;
        this.bigHits = 0;
        this._rolled = 0;
        this._world = null;
    }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    update(dt, world, player) {
        this.baseUpdate(dt, world);
        if (this.dead) return;
        this._world = world;
        this.angry += ((this.phase === 2 ? 1 : 0) - this.angry) * Math.min(1, dt * 3);
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        if (this.phase === 1 && this.hp <= this.maxHp * 0.5) {
            this.phase = 2;
            this.speed = 42;
            HamsterKit.burst(mx, my - 16, [HamsterCfg.accent, '#ffffff', HamsterCfg.fur], 22, 200, 0.7, { kind: 'star' });
            HamsterKit.ring(mx, my, HamsterCfg.accent, 108, 0.6, 6);
            HamsterKit.shake(8, 0.45);
        }
        const still = this.state === 'rollAim' || this.state === 'seedWind' || this.state === 'sleep' ||
            this.state === 'sleepWind' || this.state === 'intro';
        if (!still) {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 6);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 6);
        }
        this.stateT -= dt;
        switch (this.state) {
            case 'intro':
                this.wheelRot += dt * 1.2;
                if (this.stateT <= 0) this._set('walk', 0);
                break;
            case 'walk': this._runInWheel(dt, world, player, dist, dx, dy); break;
            case 'wheelBreak':
                this.wheelRot += dt * (3 + this._k() * 7);
                if (this.stateT <= 0) this._aimRoll(world, player);
                break;
            case 'rollAim':
                if (this.stateT <= 0) this._startRoll();
                break;
            case 'roll': this._rollOn(dt, world); break;
            case 'seedWind':
                if (this.stateT <= 0) this._fireSeeds();
                break;
            case 'seedFire':
                if (this.stateT <= 0) this._afterBig();
                break;
            case 'sleepWind':
                if (this.stateT <= 0) this._set('sleep', this.phase === 2 ? 5 : HB_SLEEP);
                break;
            case 'sleep':
                if (this.stateT <= 0) {
                    this.cool = this.phase === 2 ? 0.5 : 0.85;
                    this._set('walk', 0);
                }
                break;
            case 'dizzy':
                if (this.stateT <= 0) this._set('walk', 0);
                break;
            default:                // pant
                if (this.stateT <= 0) this._set('walk', 0);
        }
        HamsterKit.clampToRoom(this);
    }

    // ── rennt im Riesenrad durch die Kaefigmitte ──
    _runInWheel(dt, world, player, dist, dx, dy) {
        this.moving = !player.dead;
        if (player.dead) { this.step += dt * 1.8; return; }
        this.step += dt * 6.5;
        let vx = 0, vy = 0;
        if (dist > 118) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 62) { vx = -dx / dist; vy = -dy / dist; }
        else { vx = (-dy / dist) * (this.seed > 5 ? 1 : -1); vy = (dx / dist) * (this.seed > 5 ? 1 : -1); }
        const bx = this.x, by = this.y;
        Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
        // das Rad dreht sich mit dem zurueckgelegten Weg
        this.wheelRot += Math.hypot(this.x - bx, this.y - by) / 20 + dt * 1.4;
        this.cool -= dt;
        if (this.cool <= 0) this._nextAttack(world, player);
    }

    _nextAttack(world, player) {
        const cyc = this.phase === 2 ? BossGiantHamster.CYCLE2 : BossGiantHamster.CYCLE1;
        const what = cyc[this.seq % cyc.length];
        this.seq++;
        if (what === 'smash') this._startBreak(world, player);
        else if (what === 'seeds') this._startSeeds(player);
        else this._startSleep();
    }

    // ── a) Das Riesenrad reisst sich los und rollt durch die Arena ──
    _startBreak() {
        this.loose = true;
        HamsterKit.burst(this.centerX(), this.centerY(), [HamsterCfg.brass, HamsterCfg.woodMid, '#ffffff'],
            12, 150, 0.5, { gravity: 260 });
        HamsterKit.shake(4, 0.2);
        if (typeof Sound !== 'undefined' && Sound.hit) Sound.hit();
        this._set('wheelBreak', HB_BREAK);
    }

    // Richtung waehlen (moeglichst langste freie Bahn) und sie ansagen
    _aimRoll(world, player) {
        const cx = this.centerX(), cy = this.centerY();
        let best = null;
        for (const t of HamsterKit.targets(player)) {
            const a = Math.atan2(t.y - cy, t.x - cx);
            const len = Kit915.laneLength(this, Math.cos(a), Math.sin(a), world, 340);
            if (!best || len > best.len) best = { a, len };
        }
        if (!best) {
            const a = Math.random() * TAU;
            best = { a, len: Kit915.laneLength(this, Math.cos(a), Math.sin(a), world, 340) };
        }
        if (Math.cos(best.a) > 0.25) this.face = 1;
        else if (Math.cos(best.a) < -0.25) this.face = -1;
        this.rollDir = { x: Math.cos(best.a), y: Math.sin(best.a) };
        this.rollLen = Math.max(40, best.len);
        this.rollHit = false;
        this._set('rollAim', HB_AIM);
    }

    _startRoll() {
        this._rolled = 0;
        if (typeof Sound !== 'undefined' && Sound.shoot) Sound.shoot();
        this._set('roll', HB_ROLL);
    }

    _rollOn(dt, world) {
        const d = this.rollDir || { x: this.face, y: 0 };
        const blocked = Kit915.rush(this, d.x * HB_ROLL_SPEED * dt, d.y * HB_ROLL_SPEED * dt, world);
        this._rolled = (this._rolled || 0) + HB_ROLL_SPEED * dt;
        this.wheelRot += HB_ROLL_SPEED * dt / 20;
        this.moving = true;
        if (Math.abs(d.x) > 0.3) this.face = d.x > 0 ? 1 : -1;
        HamsterKit.burst(this.centerX() - d.x * 26, this.centerY() + 20,
            [HamsterCfg.belly, HamsterCfg.woodMid, '#ffffff'], 2, 70, 0.3, { gravity: 180 });
        this._hitRoll(world);
        if (blocked || this._rolled >= this.rollLen || this.stateT <= 0) this._crash(world);
    }

    // Sprint trifft einmal: Schaden und betaeubt (Mark und die Freunde)
    _hitRoll() {
        if (this.rollHit) return;
        const p = typeof Game !== 'undefined' ? Game.player : null;
        const cx = this.centerX(), cy = this.centerY();
        const rr = 44;
        if (p && !p.dead) {
            const px = p.x + p.w / 2, py = p.y + p.h / 2;
            if (Math.hypot(px - cx, py - cy) < rr + p.w * 0.4) {
                HamsterKit.hurt(p, 2, Math.atan2(py - cy, px - cx), 230);
                if (typeof p.daze === 'function') p.daze(3);
                this.rollHit = true;
                HamsterKit.shake(6, 0.22);
                return;
            }
        }
        for (const c of HamsterKit.friends()) {
            const w = c.w || 20, h = c.h || 20;
            const fx = c.x + w / 2, fy = c.y + h / 2;
            if (Math.hypot(fx - cx, fy - cy) < rr + Math.max(w, h) * 0.4) {
                if (HamsterKit.hitFriend(c, 2, 3)) {
                    this.rollHit = true;
                    HamsterKit.shake(4.5, 0.18);
                    return;
                }
            }
        }
    }

    _crash(world) {
        HamsterKit.burst(this.centerX(), this.centerY() + 12,
            [HamsterCfg.woodMid, HamsterCfg.belly, '#ffffff'], 14, 165, 0.55, { gravity: 300 });
        HamsterKit.ring(this.centerX(), this.centerY() + 16, HamsterCfg.woodMid, 52, 0.34, 5);
        HamsterKit.shake(6.5, 0.26);
        this._afterBig();
    }

    // ── b) Koerner-Salve aus den Backen: Rundherum, jede Richtung vorher angesagt ──
    _startSeeds() {
        this.ringN = this.phase === 2 ? 9 : 6;
        this.ringOff = Math.random() * TAU;
        this._set('seedWind', HB_SEED_WIND);
    }

    _fireSeeds() {
        const cx = this.centerX(), cy = this.centerY() - 12;
        let fired = 0;
        for (let i = 0; i < this.ringN; i++) {
            const a = this.ringOff + (TAU * i) / this.ringN;
            if (HamsterKit.spit(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24, a, HB_SEED_SPEED, HB_SEED_R, HB_SEED_DMG, true)) fired++;
        }
        if (fired) {
            HamsterKit.burst(cx, cy, [HamsterCfg.seed, HamsterCfg.seedPale, HamsterCfg.cheekFull], 12, 140, 0.42, {});
            HamsterKit.ring(cx, cy, HamsterCfg.warnSeed, 34, 0.3, 4);
            if (typeof Sound !== 'undefined' && Sound.shoot) Sound.shoot();
        }
        this._set('seedFire', HB_SEED_FIRE);
    }

    // ── c) Er schlaeft kurz ein – Marks Zeit zum Zuschlagen ──
    _startSleep() {
        this._set('sleepWind', HB_SLEEP_WIND);
    }

    // Nach einem grossen Angriff: Pause, und bei wenig Leben wird er schwindelig.
    _afterBig() {
        this.bigHits++;
        if (this.hp <= this.maxHp * 0.35) {
            this._set('dizzy', HB_DIZZY);
            HamsterKit.burst(this.centerX(), this.y + 18, ['#ffe35a', '#ffffff'], 12, 100, 0.55, { kind: 'star' });
            return;
        }
        this.cool = this.phase === 2 ? 0.45 : 0.8;
        this._set('pant', this.cool + 0.35);
    }

    // Ansagen auf dem Boden: Rollbahn des losgerissenen Rads, Strahlen der Koerner-Salve
    drawUnder(ctx, camera) {
        const st = this.state;
        if (!this.dead && st === 'rollAim' && this.rollDir) {
            const p = camera.worldToScreen(this.centerX(), this.centerY());
            // Breite = Trefferzone des Rads (44 plus halbe Spielerbreite), damit die Bahn haelt, was sie verspricht
            LateWorldArt.lane(ctx, p.x, p.y, Math.atan2(this.rollDir.y, this.rollDir.x), this.rollLen, 104, this._k(), HamsterCfg.warn);
        }
        // Laedt er schon, ist die Bahn weg: das Rad selbst ist die Gefahr, kein neuer Zielbalken
        if (!this.dead && st === 'roll' && this.rollDir) {
            const p = camera.worldToScreen(this.centerX() - this.rollDir.x * 52, this.centerY() - this.rollDir.y * 52);
            LateWorldArt.lane(ctx, p.x, p.y, Math.atan2(this.rollDir.y, this.rollDir.x), 104, 92, 0.2, HamsterCfg.warn);
        }
        if (this.dead) return;
        if (st === 'seedWind') {
            const p = camera.worldToScreen(this.centerX(), this.centerY() - 12);
            LateWorldArt.rays(ctx, p.x, p.y, this.ringN, this.ringOff, 24, 136, this._k(), HamsterCfg.warnSeed);
        }
        if (st === 'sleepWind' || st === 'sleep') {
            const p = camera.worldToScreen(this.centerX(), this.centerY());
            Art.ring(ctx, p.x, p.y, 54, HamsterCfg.zzz, 2, 0.35);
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

    // Riesenhamster: dieselbe Figur wie die kleinen, 2,6-mal so groß, im Riesenrad.
    _body(ctx, dead) {
        const S = 2.6;
        const WR = 20 * S;                     // Radradius in Bildschirm-Einheiten
        const WCY = -17.6 * S;                 // Radmittelpunkt ueber dem Fußpunkt
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const p2 = this.phase === 2;
        const k = this._k();
        const rolling = st === 'roll';
        const loose = this.loose;
        const dizzy = st === 'dizzy';
        const asleep = st === 'sleep';
        const dozing = st === 'sleepWind';
        const breaking = st === 'wheelBreak';
        const aiming = st === 'rollAim';
        const seedWind = st === 'seedWind';
        const rest = st === 'pant';
        const intro = st === 'intro';
        const wob = breaking ? Math.sin(t * 34) * 3 : 0;
        const walk = this.moving && !dizzy && !dead ? Math.sin(this.step * 2) : 0;
        const bob = dead ? -1 : (rolling ? 1.5 : this.moving ? Math.abs(walk) * 1.1 : Math.sin(t * 1.8) * 0.9)
            - (rest ? 1.4 : 0) + (aiming ? k * 2 : 0) - (asleep ? 3 : 0);
        const squ = dead ? 0 : (this.moving ? Math.abs(walk) * 0.03 : 0);
        const sway = dizzy ? Math.sin(t * 5) * 2.5 : 0;
        // Stand nur, solange das Rad noch fest steht
        if (!dead && !loose && !rolling && (intro || rest || asleep || dozing || dizzy)) {
            HamsterKit.wheelStand(ctx, WCY, WR);
        }
        HamsterKit.wheelBack(ctx, WCY, WR, this.wheelRot, wob);
        if (breaking) HamsterKit.cracks(ctx, WCY, WR, k, this.seed);
        HamsterKit.wheelHub(ctx, WCY, WR);
        // der Hamster darin
        ctx.save();
        Kit915.scaleAt(ctx, 0, 0, 1 + squ, 1 - squ);
        ctx.scale(this.face * S, S);
        if (p2 && !dead) Art.glow(ctx, 0, -14, 30, HamsterCfg.accent, 0.18 * this.angry + 0.06 * Math.sin(t * 6));
        const full = 1 + (seedWind ? k * 1.15 : 0.15) + (st === 'seedFire' ? 0.5 : 0);
        let pb = { x: -6.4, y: -3 - Math.max(0, -walk) * 1.8 };
        let pf = { x: 6.4, y: -3 + Math.max(0, walk) * 1.8 };
        if (seedWind) { pb = { x: -5.4, y: -7 - k * 2.5 }; pf = { x: 7, y: -7 - k * 2.5 }; }
        else if (st === 'seedFire') { pb = { x: -8.4, y: -5 }; pf = { x: 9.6, y: -5.4 }; }
        else if (asleep || dozing) { pb = { x: -5 + sway, y: -2 }; pf = { x: 6 + sway, y: -2 }; }
        else if (rolling) { pb = { x: -7.4, y: -6 }; pf = { x: 8.4, y: -5.4 }; }
        else if (aiming) { pb = { x: -8 + k * 2, y: -5 }; pf = { x: 9 + k * 2, y: -4.4 }; }
        const mood = dead ? 'dead' : dizzy ? 'dizzy' : asleep ? 'sleep'
            : (dozing || rest) ? 'tired' : (seedWind || st === 'seedFire' || intro || breaking || rolling) ? 'open' : 'angry';
        const h = HamsterKit.figure(ctx, { c: C_HAMSTER, lw: 0.8, t, bob, walk, cheeks: full,
            paws: { b: pb, f: pf }, mood, look: { x: this.look.x * this.face, y: this.look.y },
            headDy: asleep ? 2 : 0, earFlat: asleep || dozing, red: p2 });
        if (p2 && !dead && !dizzy && !asleep) Art.glow(ctx, h.hx, h.hy - 0.8, 8.5, '#ff3b5c', 0.3 + 0.2 * Math.sin(t * 9));
        ctx.restore();
        HamsterKit.wheelFront(ctx, WCY, WR, this.wheelRot, wob);
        // Beim Sprint: Staub und Fahrtlinien
        if (rolling && !dead) {
            const d = this.rollDir || { x: this.face, y: 0 };
            const a = Math.atan2(d.y, d.x);
            LateWorldArt.speedLines(ctx, -Math.cos(a) * 26, WCY - Math.sin(a) * 26, a, 34, 26, '#ffffff');
            LateWorldArt.dust(ctx, -Math.cos(a) * 30, -4, 16, (t * 1.4) % 1);
        }
        if (dizzy && !dead) LateWorldArt.dizzy(ctx, 1.8 * S * this.face, WCY - WR * 0.55, 26, 5);
        if (asleep && !dead) {
            for (let i = 0; i < 3; i++) {
                const q = (t * 0.55 + i * 0.34) % 1;
                Art.text(ctx, 'z', h.hx * S * this.face + 14 + q * 16, WCY - 18 - q * 30, {
                    size: 11 + i * 3 - q * 2, color: HamsterCfg.zzz, outline: 'rgba(40,24,10,0.8)',
                });
            }
        }
        if (dozing && !dead) Art.text(ctx, '?', h.hx * S * this.face + 12, WCY - 20, { size: 12, color: HamsterCfg.zzz });
    }
}

BossGiantHamster.CYCLE1 = ['smash', 'seeds', 'sleep'];
BossGiantHamster.CYCLE2 = ['smash', 'seeds', 'smash', 'seeds', 'sleep'];
