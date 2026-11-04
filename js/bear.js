// ── Welt 61: Baerenhoehle (Idee von Leander, 03.11.2026) ──
// Honigbaeren mit hellem Bauch und breiter Schnauze – der mit dem Schluessel hat GOLDENES Fell und
//   einen Honigtopf als Hut.
//   Sie holen Schwung, richten sich kurz auf und werfen einen Honigtopf auf Mark ODER einen seiner
//   Freunde: am Aufschlag platzt der Topf und eine Honigpfuetze bleibt liegen – wer darin steht,
//   laeuft nur noch langsam (der vorhandene Schleim-Zustand, keine neue Wirkung).
//   Von nah holen sie mit der Tatze aus (roter Zielkreis vorher) und schlagen zu.
//   Hinter den Baeren tapsen Bärenkinder her: klein, tapsig, tun nichts – sie laufen
//   einfach hinterher und hinken davon, wenn ihr Bär besiegt ist.
// Boss: GRIZZLY-KOLOSS – Endgegner von Welt 61, bleibt im Boss-Raum (Hoehle mit Honigthron),
//   148 LP, zwei Phasen.
//     1) Bruellen: stellt sich auf die Hinterbeine (0,95 s Ansage), dann laeuft eine Bruellwelle
//        ueber den Boden und SCHIEBT Mark und die Freunde weg – kein Schaden, nur Platzverweis.
//     2) Tatzenhieb: die Pranke faehrt ueber einen roten Zielkreis, der Kreis steht vorher da.
//     3) Felsbrocken: er wirft zwei (Phase 2: drei) Brocken; jeder hat vorher einen Schatten am Boden.
//     4) Winterschlaf: zwischendurch legt er sich kurz hin und schnarcht – gut treffbar.
//     5) Phase 2 (halbe LP): schneller, mehr Brocken. Bei wenig Leben wird er SCHWINDELIG (Sterne
//        um den Kopf, kurz wehrlos) – das ist Marks Zeit zum Zurueckhauen.
//   Freunde verschwinden nie: ein toedlicher Treffer haut Juri, das Krokodil und den Panda nur um.

const BearCfg = {
    fur: '#8f6136',           // braunes Fell (hell genug für den braunen Hoehlenboden)
    furMid: '#74491f',
    furDark: '#513214',
    belly: '#d9b483',         // heller Bauchfleck
    muzzle: '#e9cfa6',        // breite helle Schnauze
    ear: '#c79a6a',           // Innenohr
    paw: '#cfa272',           // Tatzenballen
    claw: '#f7efdc',          // Klauen
    cubFur: '#a5763f',        // Kinder sind etwas heller
    cubBelly: '#e6c79a',
    honey: '#ffb03a',
    honeyMid: '#e08a1c',
    honeyDark: '#a5600c',
    honeyLight: '#ffd97a',
    pot: '#c2683a',           // Honigtopf aus Ton
    potMid: '#a9522c',
    potDark: '#7a3819',
    gold: '#e9b83a',          // Schluesseltraeger: goldenes Fell
    goldMid: '#c9942a',
    goldDark: '#9d7118',
    goldBelly: '#fbe6a8',
    rock: '#8d8598',          // Felsbrocken
    rockDark: '#5d5570',
    warn: '#ff7a2f',
};

const C_BEAR = { fur: BearCfg.fur, furMid: BearCfg.furMid, furDark: BearCfg.furDark, belly: BearCfg.belly, muzzle: BearCfg.muzzle, ear: BearCfg.ear };
const C_BEAR_GOLD = { fur: BearCfg.gold, furMid: BearCfg.goldMid, furDark: BearCfg.goldDark, belly: BearCfg.goldBelly, muzzle: '#fdf0c8', ear: '#f3d79a' };
const C_CUB = { fur: BearCfg.cubFur, furMid: '#8d6234', furDark: '#6a4620', belly: BearCfg.cubBelly, muzzle: '#f2dbb6', ear: '#d8ab7a' };

const BEAR_POT_WIND = 0.6;        // Topf ueber dem Kopf ausholen
const BEAR_POT_FLIGHT = 0.68;     // Flugzeit des Topfes
const BEAR_POT_R = 26;            // Radius der Honigpfuetze
const BEAR_SLOW = 2.4;            // Sekunden langsam in der Pfuetze
const BEAR_SWIPE_WIND = 0.46;     // Tatze ausholen
const BEAR_SWIPE_R = 30;
const BEAR_POT_CAP = 24;          // höchstens so viele fliegende Toepfe und Brocken zusammen
const BEAR_CUB_MAX = 9;           // höchstens so viele Bärenkinder gleichzeitig in der Welt
const BEAR_POOL_MAX = 9;          // höchstens so viele Honigpfuetzen liegen im Raum

const GR_ROAR_WIND = 0.95;        // sich aufstellen und Anlauf zum Bruellen holen
const GR_ROAR_HOLD = 0.42;        // das Bruellen selbst (Welle laeuft los)
const GR_SWIPE_WIND = 0.62;       // Pranke ausholen
const GR_ROCK_WIND = 0.72;        // Brocken hochheben
const GR_ROCK_FLIGHT = 0.8;
const GR_ROCK_R = 30;
const GR_ROCK_GAP = 0.26;
const GR_NAP = 2.9;               // Winterschlaf (gut treffbar)
const GR_DIZZY = 2.2;

// Gemeinsame Helfer der Welt 61
const BearKit = {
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

    // Freund treffen: Schaden, aber nie verschwinden – statt besiegt nur umgehauen.
    hitFriend(c, dmg) {
        if (!c || c.dead || c.koTimer > 0 || c.iFrames > 0) return false;
        if (c.hp - dmg <= 0) c.knockOut(7);
        else c.takeDamage(dmg);
        BearKit.burst(c.x + (c.w || 20) / 2, c.y + (c.h || 20) / 2,
            [BearCfg.furMid, '#ffffff', BearCfg.honey], 9, 125, 0.42, { kind: 'star' });
        return true;
    },

    // Alle treffbaren Ziele (Mark zuerst, dann die Freunde)
    targets(player) {
        const out = [];
        if (player && !player.dead) {
            out.push({ ref: player, x: player.x + player.w / 2, y: player.y + player.h / 2,
                w: player.w, h: player.h, isPlayer: true });
        }
        for (const c of BearKit.friends()) {
            out.push({ ref: c, x: c.x + (c.w || 20) / 2, y: c.y + (c.h || 20) / 2,
                w: c.w || 20, h: c.h || 20 });
        }
        return out;
    },

    // Schaden im Kreis fuer Mark und die Freunde, jeder hoechstens einmal (hit-Liste)
    areaHit(x, y, R, amount, force, hit) {
        const player = typeof Game !== 'undefined' ? Game.player : null;
        for (const t of BearKit.targets(player)) {
            if (hit && hit.indexOf(t.ref) >= 0) continue;
            if (t.ref.dead || (t.ref.koTimer || 0) > 0) continue;
            if (Math.hypot(t.x - x, t.y - y) > R + Math.max(t.w, t.h) / 2) continue;
            if (hit) hit.push(t.ref);
            if (t.isPlayer) BearKit.hurt(t.ref, amount, Math.atan2(t.y - y, t.x - x), force);
            else BearKit.hitFriend(t.ref, amount);
        }
    },

    // Haendler-Wurfziel: naechstes Ziel, moeglichst ein anderes als beim letzten Wurf.
    pickTarget(e, player, last) {
        const list = BearKit.targets(player);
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

    // Langsam machen: der vorhandene Schleim-Zustand (Mark und die Freunde), keine neue Wirkung.
    stickAround(x, y, R, seconds) {
        const player = typeof Game !== 'undefined' ? Game.player : null;
        let traf = false;
        if (player && !player.dead && typeof player.slime === 'function' &&
            Math.hypot(player.x + player.w / 2 - x, player.y + player.h / 2 - y) <= R + player.w / 2) {
            if (player.slime(seconds)) traf = true;
        }
        for (const c of BearKit.friends()) {
            if (typeof c.slime !== 'function') continue;
            const w = c.w || 20, h = c.h || 20;
            if (Math.hypot(c.x + w / 2 - x, c.y + h / 2 - y) > R + Math.max(w, h) / 2) continue;
            if (c.slime(seconds)) traf = true;
        }
        return traf;
    },

    // Wegschieben (Bruellwelle): kein Schaden, die Figur rutscht ein Stueck zurueck.
    shove(ref, angle, speed, seconds) {
        if (!ref || ref.dead) return null;
        return { ref, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, t: seconds };
    },

    // Innenraum des Boss-Raums (nur im echten Bosskampf), sonst null.
    room(world) {
        if (typeof Game === 'undefined' || !Game.bossActive || Game.bossDefeated ||
            typeof Game._bossRoomRect !== 'function') return null;
        if (world && Game.world !== world) return null;
        return Game._bossRoomRect();
    },

    // Figur in den Boss-Raum zwingen (Bosse verlassen den Raum nie).
    clampToRoom(e, world) {
        const r = BearKit.room(world);
        if (!r) return;
        e.x = clamp(e.x, r.x + 2, Math.max(r.x + 2, r.x + r.w - e.w - 2));
        e.y = clamp(e.y, r.y + 2, Math.max(r.y + 2, r.y + r.h - e.h - 2));
    },

    free(world, x, y, r) {
        if (!world || !world.collideRect) return true;
        return world.collideRect({ x: x - r, y: y - r, w: r * 2, h: r * 2 }).length === 0;
    },

    // Freier Punkt im Raum (oder um den Werfer herum) fuer Brocken-Wurfe.
    spotNear(e, world, minD, maxD) {
        const cx = e.centerX(), cy = e.centerY();
        const room = BearKit.room(world);
        for (let i = 0; i < 14; i++) {
            const a = Math.random() * TAU;
            const d = randRange(minD, maxD);
            let x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
            if (room) {
                x = clamp(x, room.x + 18, room.x + room.w - 18);
                y = clamp(y, room.y + 18, room.y + room.h - 18);
            }
            if (BearKit.free(world, x, y, 12)) return { x, y };
        }
        return { x: cx, y: cy + Math.min(e.h, 26) };
    },

    // Leistungsdeckel: alle fliegenden Toepfe und Brocken dieser Welt
    shots() {
        if (typeof Game === 'undefined' || !Game.projectiles) return 0;
        let n = 0;
        for (const p of Game.projectiles) if (!p.dead && p.bearWorld) n++;
        return n;
    },

    lob(cls, sx, sy, tx, ty, flight, r, dmg) {
        if (typeof Game === 'undefined' || !Game.projectiles) return null;
        if (BearKit.shots() >= BEAR_POT_CAP) return null;
        const o = new cls(sx, sy, tx, ty, flight, r, dmg);
        Game.projectiles.push(o);
        return o;
    },

    // Ansagen am Boden: Schatten und Warnkreis jeder fliegenden Beute (Topf wie Brocken).
    // Laeuft ueber die Geschosse selbst – der Schatten pausiert nie frueher als sein Wurf.
    // `me` malt nur die eigenen Wuerfe: zwanzig Baeren wuerden dieselbe Scheibe zwanzigmal
    // uebereinander setzen. Fiel der Werfer, uebernimmt der erste Baer, der weiterzeichnet.
    announce(ctx, camera, me) {
        if (typeof Game === 'undefined' || !Game.projectiles) return;
        for (const p of Game.projectiles) {
            if (!p.bearWorld || p.dead || !p.warnPlate) continue;
            if (!p.painter || p.painter.dead) p.painter = me;
            if (p.painter !== me) continue;
            const q = camera.worldToScreen(p.tx, p.ty);
            BearKit.groundMark(ctx, q.x, q.y, p.zone, clamp(p.age / p.flight, 0, 1), p.big);
        }
    },

    // Schatten am Boden unter einer fliegenden Beute: dunkle Scheibe + Warnring, wachsend mit k.
    groundMark(ctx, x, y, r, k, big) {
        const prev = ctx.globalAlpha;
        const sr = r * (0.62 + k * (big ? 1.15 : 0.9));
        ctx.fillStyle = 'rgba(26,16,6,0.34)';
        ctx.beginPath();
        ctx.ellipse(x, y, sr, sr * 0.44, 0, 0, TAU);
        ctx.fill();
        LateWorldArt.warn(ctx, x, y, r, clamp(k * 1.2, 0, 1), BearCfg.warn);
        ctx.globalAlpha = prev;
    },

    // ── Honigtopf (Ton-Bauch mit rand, goldener Honig obendrauf, ein Tropfen laeuft aus) ──
    pot(ctx, x, y, r, rot, lw = 1.2) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot || 0);
        Art.body(ctx, 0, r * 0.18, r * 0.94, r * 0.86, BearCfg.pot, { glossy: true, lineWidth: lw });
        Art.body(ctx, 0, -r * 0.34, r * 0.7, r * 0.3, BearCfg.potMid, { highlight: false, lineWidth: lw * 0.8 });
        // Honig im Topf
        Art.body(ctx, 0, -r * 0.42, r * 0.52, r * 0.2, BearCfg.honey, { glossy: true, lineWidth: lw * 0.7 });
        // ein Tropfen Honig an der Wand herunter
        Art.shape(ctx, g => {
            g.moveTo(-r * 0.34, -r * 0.28);
            g.quadraticCurveTo(-r * 0.5, r * 0.2, -r * 0.22, r * 0.42);
            g.quadraticCurveTo(-r * 0.02, r * 0.2, -r * 0.06, -r * 0.28);
            g.closePath();
        }, { x: -r * 0.5, y: -r * 0.3, w: r * 0.5, h: r * 0.8 }, BearCfg.honeyMid, { lineWidth: lw * 0.6 });
        Art.shine(ctx, -r * 0.34, -r * 0.1, r * 0.24, r * 0.34, -0.4, 0.4);
        ctx.restore();
    },

    // ── Felsbrocken (unregelmaessiges Eck mit heller Kante) ──
    rock(ctx, x, y, r, rot, lw = 1.2) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot || 0);
        Art.shape(ctx, g => {
            LateWorldArt.poly(g, 0, 0, r, 7, 0.3);
        }, { x: -r, y: -r, w: r * 2, h: r * 2 }, BearCfg.rock, { glossy: true, lineWidth: lw });
        ctx.fillStyle = 'rgba(255,255,255,0.26)';
        ctx.beginPath();
        ctx.moveTo(-r * 0.5, -r * 0.34);
        ctx.lineTo(r * 0.12, -r * 0.62);
        ctx.lineTo(r * 0.34, -r * 0.1);
        ctx.lineTo(-r * 0.3, r * 0.06);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = BearCfg.rockDark;
        ctx.lineWidth = Math.max(0.7, lw * 0.6);
        ctx.beginPath();
        ctx.moveTo(-r * 0.2, r * 0.2);
        ctx.lineTo(r * 0.2, r * 0.5);
        ctx.stroke();
        ctx.restore();
    },

    // Zzz ueber einem schlafenden Baeren
    zzz(ctx, x, y, t) {
        const prev = ctx.globalAlpha;
        for (let i = 0; i < 3; i++) {
            const q = (t * 0.55 + i / 3) % 1;
            ctx.globalAlpha = prev * (1 - q);
            Art.text(ctx, i === 2 ? 'Z' : 'z', x + q * 12 + i * 3, y - q * 20,
                { size: 9 + i * 2, color: '#fff3d2', outline: 'rgba(30,18,6,0.75)', lineWidth: 2.4 });
        }
        ctx.globalAlpha = prev;
    },

    // ── Ganze Figur: Baer von vorn, Fußpunkt (0, 0). Eine Einheit = normaler Baer; der Koloss
    // zeichnet dieselbe Figur groesser (ctx.scale vorher), das Kind kleiner und kopflastiger.
    // p = { c, lw, t, bob, walk, hands: { b, f }, legLift, mood, look, cub, pot, hat, stand,
    //       headDy, red }
    figure(ctx, p) {
        const c = p.c, lw = p.lw, t = p.t || 0;
        const cub = !!p.cub;
        const rise = (p.stand || 0) * 9;            // stellt sich auf die Hinterbeine
        const hip = -8 - p.bob - rise;
        const bh = cub ? 0.86 : 1;
        const top = hip - 24 * bh;
        const claws = (x, y, s) => {
            ctx.strokeStyle = BearCfg.claw;
            ctx.lineWidth = Math.max(0.6, lw * 0.55);
            ctx.lineCap = 'round';
            ctx.beginPath();
            for (let i = -1; i <= 1; i++) {
                ctx.moveTo(x + i * 1.5 * s, y - 1.1);
                ctx.lineTo(x + i * 1.7 * s, y + 0.4);
            }
            ctx.stroke();
        };
        // Beine und Pfoten (kurz, breit Stand)
        for (const s of [-1, 1]) {
            const lift = ((p.legLift && p.legLift[s > 0 ? 1 : 0]) || 0) + Math.max(0, s * (p.walk || 0)) * 2.2;
            const fx = s * 6.6;
            Art.limb(ctx, s * 4.6, hip + 1, fx, -3.2 - lift, 7.2, c.furMid, { lineWidth: lw });
            Art.body(ctx, fx + s * 0.8, -2.1 - lift, 4.6, 2.8, c.furDark, { lineWidth: lw });
            Art.body(ctx, fx + s * 1.5, -1.3 - lift, 2.9, 1.2, BearCfg.paw, { highlight: false, outline: false });
            claws(fx + s * 1.5, -1.6 - lift, s);
        }
        // Rumpf: schmale Schultern, breiter Po – ein Baeren-Kropf
        Art.shape(ctx, g => {
            g.moveTo(-9, hip + 2);
            g.bezierCurveTo(-13, hip - 6, -13.6, hip - 14, -11.4, top + 3);
            g.bezierCurveTo(-9.4, top - 2.6, 9.4, top - 2.6, 11.4, top + 3);
            g.bezierCurveTo(13.6, hip - 14, 13, hip - 6, 9, hip + 2);
            g.quadraticCurveTo(0, hip + 5.2, -9, hip + 2);
            g.closePath();
        }, { x: -13.6, y: top - 3, w: 27.2, h: hip + 5.5 - top }, c.fur, { glossy: true, lineWidth: lw });
        Art.body(ctx, 0, hip - 7.6 * bh, 6.4, 7.2 * bh, c.belly, { highlight: false, lineWidth: lw * 0.7 });
        // Arme: Schulter -> Ellenbogen -> Tatze (lange Kraulen-Arme)
        const arm = (s, h, col) => {
            const sx = s * 10.4, sy = top + 4;
            const mx = (sx + h.x) / 2 + s * 3.8, my = (sy + h.y) / 2 + 1.8;
            Art.limb(ctx, sx, sy, mx, my, 7, col, { lineWidth: lw });
            Art.limb(ctx, mx, my, h.x, h.y, 6.2, col, { lineWidth: lw });
            Art.body(ctx, h.x, h.y, 4.3, 4, BearCfg.paw, { lineWidth: lw });
            claws(h.x, h.y + 2.6, s);
        };
        arm(-1, p.hands.b, c.furMid);
        arm(1, p.hands.f, c.fur);
        if (p.pot > 0) {
            const px = (p.hands.b.x + p.hands.f.x) / 2, py = (p.hands.b.y + p.hands.f.y) / 2;
            BearKit.pot(ctx, px, py - 1.4, 3.9 * p.pot, Math.sin(t * 1.6) * 0.06, lw);
        }
        // Kopf mit zwei runden Ohren
        const hs = cub ? 1.16 : 1;
        const hx = 1.2, hy = top - 7.6 * hs + (p.headDy || 0);
        for (const s of [-1, 1]) {
            Art.body(ctx, hx + s * 7.5 * hs, hy - 6 * hs, 3.5 * hs, 3.4 * hs, c.fur, { lineWidth: lw });
            Art.body(ctx, hx + s * 7.7 * hs, hy - 5.9 * hs, 1.8 * hs, 1.7 * hs, c.ear, { highlight: false, lineWidth: lw * 0.6 });
        }
        Art.body(ctx, hx, hy, 9.2 * hs, 8.5 * hs, c.fur, { glossy: true, lineWidth: lw });
        // breite helle Schnauze mit grosser Nase
        Art.body(ctx, hx, hy + 3.7 * hs, 5.6 * hs, 4.1 * hs, c.muzzle, { highlight: false, lineWidth: lw * 0.7 });
        Art.body(ctx, hx, hy + 1.7 * hs, 2.3 * hs, 1.7 * hs, '#2b1a10', { highlight: false, lineWidth: lw * 0.7 });
        Art.shine(ctx, hx - 0.9 * hs, hy + 1.1 * hs, 0.7 * hs, 0.45 * hs, -0.5, 0.55);
        const mood = p.mood, look = p.look || { x: 0, y: 0 };
        if (mood === 'dead') LateWorldArt.xEyes(ctx, hx, hy - 1.1 * hs, 1.7, 2.9);
        else if (mood === 'dizzy') {
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = lw * 0.8;
            for (const s of [-1, 1]) {
                ctx.beginPath();
                for (let i = 0; i <= 14; i++) {
                    const a = i * 0.75 + t * 6 * s, r = 0.2 + i * 0.11;
                    const x = hx + s * 2.9 * hs + Math.cos(a) * r, y = hy - 1.1 * hs + Math.sin(a) * r;
                    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
                }
                ctx.stroke();
            }
        } else if (mood === 'sleep') {
            ctx.strokeStyle = '#2b1a10';
            ctx.lineWidth = Math.max(1, lw * 0.9);
            ctx.lineCap = 'round';
            for (const s of [-1, 1]) {
                ctx.beginPath();
                ctx.moveTo(hx + s * 4.4, hy - 1.6 * hs);
                ctx.quadraticCurveTo(hx + s * 2.9 * hs, hy - 0.1 * hs, hx + s * 1.5, hy - 1.6 * hs);
                ctx.stroke();
            }
        } else {
            for (const s of [-1, 1]) {
                Art.eye(ctx, hx + s * 2.9 * hs, hy - 1.2 * hs, 1.9 * hs, { x: look.x, y: look.y },
                    { angry: mood !== 'tired' && mood !== 'sleep' && mood !== 'calm', side: s < 0 ? 'left' : 'right',
                      iris: p.red ? '#ff3b3b' : '#3a220f', open: mood === 'tired' ? 0.55 : 1 });
            }
        }
        if (mood === 'sleep') Art.mouth(ctx, hx, hy + 5.6 * hs, 3, 'o');
        else if (mood === 'calm') Art.mouth(ctx, hx, hy + 5.9 * hs, 4, 'smile');
        else Art.mouth(ctx, hx, hy + 6 * hs, 4.4, mood === 'open' ? 'teeth' : mood === 'tired' ? 'o' : 'angry');
        if (p.blush) Art.blush(ctx, hx, hy + 3.4 * hs, 1.9, 5.4 * hs);
        // Schluesseltraeger: ein umgestuelpter Honigtopf als Hut
        if (p.hat) {
            ctx.save();
            ctx.translate(hx + 0.4, hy - 8.4 * hs);
            ctx.rotate(-0.16);
            BearKit.pot(ctx, 0, 0, 5.4 * hs, 0, lw * 0.9);
            Art.body(ctx, 0, 4.4 * hs, 3.4 * hs, 1.2 * hs, BearCfg.honey, { highlight: false, lineWidth: lw * 0.6 });
            ctx.restore();
        }
        return { hx, hy };
    },
};

// ══════════════════════════════════════════
// ── Fliegender Honigtopf ──
// ══════════════════════════════════════════

// Eigener Flugeigner (owner 'lobber' wie in js/monkey.js): die Engine prueft fuer ihn keine Treffer,
// so haut der Topf auch Juri und das Krokodil um, ohne sie zu betaeuben. Getroffen wird erst beim
// Aufschlag – dann platzt der Topf und die Honigpfuetze bleibt liegen.
class HoneyPot extends Projectile {
    constructor(sx, sy, tx, ty, flight, r, dmg) {
        super(sx, sy, 0, 0, dmg, 'lobber', 130);
        this.sx = sx;
        this.sy = sy;
        this.tx = tx;
        this.ty = ty;
        this.flight = flight;
        this.zone = r;
        this.bearWorld = true;
        this.warnPlate = true;
        this.big = false;
        this.radius = 7;
        this.lifetime = flight + 0.2;
        const span = Math.hypot(tx - sx, ty - sy);
        this.height = 34 + span * 0.2;
        this.lift = 0;
        this.spin = randRange(-7, 7);
    }

    update(dt) {
        this.age += dt;
        this.lifetime -= dt;
        const k = clamp(this.age / this.flight, 0, 1);
        this.x = lerp(this.sx, this.tx, k);
        this.y = lerp(this.sy, this.ty, k);
        this.lift = Math.sin(Math.PI * k) * this.height;
        if (k >= 1) {
            this._splat();
            this.dead = true;
        } else if (this.lifetime <= 0) this.dead = true;
    }

    // Aufschlag: der Topf platzt, ein Klecks trifft, eine Honigpfuetze bleibt liegen.
    _splat() {
        BearKit.areaHit(this.tx, this.ty, this.zone * 0.62, this.damage, 150, null);
        HoneyFloors.add(this.tx, this.ty, this.zone, BEAR_SLOW);
        BearKit.burst(this.tx, this.ty, [BearCfg.honey, BearCfg.honeyMid, BearCfg.pot, '#ffffff'],
            13, 160, 0.5, { gravity: 260, size: 3.4 });
        BearKit.ring(this.tx, this.ty + 2, BearCfg.honey, this.zone, 0.3, 3.6);
        BearKit.shake(2.4, 0.1);
    }

    draw(ctx, camera) {
        const g = camera.worldToScreen(this.x, this.y);
        const y = g.y - this.lift;
        const prev = ctx.globalAlpha;
        ctx.globalAlpha = prev * clamp(this.lifetime / 0.18, 0, 1);
        Art.glow(ctx, g.x, y, this.radius * 2, BearCfg.honey, 0.22);
        BearKit.pot(ctx, g.x, y, this.radius, this.age * this.spin, 1.2);
        ctx.globalAlpha = prev;
    }
}

// ══════════════════════════════════════════
// ── Geworfener Felsbrocken (nur der Koloss) ──
// ══════════════════════════════════════════

class GrizzlyRock extends Projectile {
    constructor(sx, sy, tx, ty, flight, r, dmg) {
        super(sx, sy, 0, 0, dmg, 'lobber', 190);
        this.sx = sx;
        this.sy = sy;
        this.tx = tx;
        this.ty = ty;
        this.flight = flight;
        this.zone = r;
        this.bearWorld = true;
        this.warnPlate = true;
        this.big = true;
        this.radius = 10;
        this.lifetime = flight + 0.2;
        const span = Math.hypot(tx - sx, ty - sy);
        this.height = 44 + span * 0.24;
        this.lift = 0;
        this.spin = randRange(-4, 4);
    }

    update(dt) {
        this.age += dt;
        this.lifetime -= dt;
        const k = clamp(this.age / this.flight, 0, 1);
        this.x = lerp(this.sx, this.tx, k);
        this.y = lerp(this.sy, this.ty, k);
        this.lift = Math.sin(Math.PI * k) * this.height;
        if (k >= 1) {
            this._smash();
            this.dead = true;
        } else if (this.lifetime <= 0) this.dead = true;
    }

    _smash() {
        BearKit.areaHit(this.tx, this.ty, this.zone, 2, 220, null);
        BearKit.burst(this.tx, this.ty, [BearCfg.rock, BearCfg.rockDark, '#ffffff'], 14, 190, 0.5,
            { gravity: 300, size: 3.8 });
        BearKit.burst(this.tx, this.ty, 'rgba(206,196,178,0.8)', 5, 80, 0.55, { kind: 'smoke', size: 6 });
        BearKit.ring(this.tx, this.ty + 3, '#e8dcb8', this.zone, 0.3, 4.6);
        BearKit.shake(5.4, 0.18);
    }

    draw(ctx, camera) {
        const g = camera.worldToScreen(this.x, this.y);
        const y = g.y - this.lift;
        const prev = ctx.globalAlpha;
        ctx.globalAlpha = prev * clamp(this.lifetime / 0.18, 0, 1);
        BearKit.rock(ctx, g.x, y, this.radius, this.age * this.spin, 1.3);
        ctx.globalAlpha = prev;
    }
}

// ══════════════════════════════════════════
// ── Honigpfuetzen (liegen auf dem Boden und machen langsam) ──
// ══════════════════════════════════════════

// Liegt einmal in Game.props und traegt alle Pfuetzen dieser Welt: drawUnder malt sie unter allen
// Figuren, das Update klebt jeden fest, der drin steht (der vorhandene Schleim-Zustand).
class HoneyFloors {
    constructor() {
        this.x = 0;
        this.y = 0;
        this.w = 1;
        this.h = 1;
        this.onlyUnder = true;
        this.noShadow = true;
        this.pools = [];
    }

    static add(x, y, r, seconds) {
        if (typeof Game === 'undefined' || !Game.props) return null;
        let f = null;
        for (const p of Game.props) if (p instanceof HoneyFloors) { f = p; break; }
        if (!f) {
            f = new HoneyFloors();
            Game.props.push(f);
        }
        if (f.pools.length >= BEAR_POOL_MAX) f.pools.shift();
        const pool = { x, y, r, t: seconds, dur: seconds, seed: Math.random() * 10, drip: [] };
        for (let i = 0; i < 4; i++) {
            pool.drip.push({ a: Math.random() * TAU, d: randRange(0.62, 0.98), r: randRange(0.13, 0.24) });
        }
        f.pools.push(pool);
        return pool;
    }

    update(dt, world, player) {
        if (!this.pools.length) return;
        for (const q of this.pools) {
            q.t -= dt;
            // wer drin steht, klebt – der Schleim wird nuranhaengend aufgefrischt
            BearKit.stickAround(q.x, q.y, q.r * 0.9, 0.9);
            if (Math.random() < dt * 3) {
                const a = Math.random() * TAU, d = Math.random() * q.r * 0.7;
                BearKit.burst(q.x + Math.cos(a) * d, q.y + Math.sin(a) * d * 0.45,
                    [BearCfg.honey, BearCfg.honeyLight], 1, 8, 0.4, { kind: 'spark', size: 2 });
            }
        }
        this.pools = this.pools.filter(q => q.t > 0);
    }

    draw() {}

    drawUnder(ctx, camera) {
        if (!this.pools.length) return;
        const prev = ctx.globalAlpha;
        const t = Art.time;
        for (const q of this.pools) {
            const p = camera.worldToScreen(q.x, q.y);
            const fade = clamp(Math.min(q.t / 0.45, (q.dur - q.t) / 0.18), 0, 1);
            const wob = Math.sin(t * 2.2 + q.seed) * 0.035;
            // Pfuetze: Honig mit dunklem Rand, Glanz und ein paar Blaschen
            ctx.globalAlpha = prev * 0.92 * fade;
            Art.body(ctx, p.x, p.y, q.r, q.r * (0.5 + wob), BearCfg.honey, { glossy: true, lineWidth: 1.7 });
            ctx.globalAlpha = prev * 0.55 * fade;
            Art.ring(ctx, p.x, p.y, q.r - 0.6, BearCfg.honeyDark, 2.2);
            ctx.globalAlpha = prev * 0.7 * fade;
            for (const d of q.drip) {
                const dx = p.x + Math.cos(d.a) * q.r * d.d, dy = p.y + Math.sin(d.a) * q.r * d.d * 0.5;
                Art.body(ctx, dx, dy, q.r * d.r, q.r * d.r * 0.5, BearCfg.honeyMid,
                    { highlight: false, outline: false });
            }
            ctx.globalAlpha = prev * 0.8 * fade;
            for (let i = 0; i < 3; i++) {
                const b = (t * 0.9 + q.seed + i / 3) % 1;
                Art.body(ctx, p.x + (i - 1) * q.r * 0.4, p.y - b * 3, 1.3 + i * 0.3, 1.1 + i * 0.2,
                    BearCfg.honeyLight, { highlight: false, outline: false });
            }
            ctx.globalAlpha = prev * fade;
            Art.shine(ctx, p.x - q.r * 0.3, p.y - q.r * 0.18, q.r * 0.3, q.r * 0.12, -0.4, 0.5);
            // Gluehfaden am Rand: man sieht, dass es klebrig ist
            ctx.globalAlpha = prev * 0.35 * fade;
            Art.glow(ctx, p.x, p.y, q.r * 1.3, BearCfg.honey, 0.35);
            ctx.globalAlpha = prev;
        }
    }
}

// ══════════════════════════════════════════
// ── Normaler Honigbaer ──
// ══════════════════════════════════════════

// Honigbaer (Hitbox 30×28, 8 LP, Schluesseltraeger 10 LP mit Topf als Hut). Haelt 95-200 Abstand und
//   wirft einen Honigtopf auf Mark oder den naechsten Freund – am Boden waechst vorher der Warnkreis,
//   nach dem Aufschlag bleibt eine Honigpfuetze liegen. Von nah holt er mit der Tatze aus.
//   Ein Bärenkind tapst hinter ihm her (klein, tut nichts).
class HoneyBear extends Enemy {
    constructor(x, y) {
        super(x, y, 30, 28);
        this.hp = 8;
        this.maxHp = 8;
        this.speed = randRange(40, 50);
        this.damage = 1;
        this.contactDamage = true;
        this.phasesThroughWalls = false;
        this.flying = false;
        this.detectionRange = 265;
        this.fxColor = BearCfg.honey;
        this.seed = Math.random() * 10;
        this.face = Math.random() < 0.5 ? 1 : -1;
        this.look = { x: 0, y: 0.2 };
        this.state = 'walk';
        this.stateT = 0;
        this.stateDur = 0;
        this.cool = randRange(0.9, 2);
        this.step = 0;
        this.moving = false;
        this.gold = false;                  // goldenes Fell (Schluesseltraeger)
        this.aim = null;                    // {x, y} Wurf- oder Schlagpunkt
        this.carry = 0;                     // Topf in der Hand (0..1)
        this.lastTarget = null;
        this._keyInit = false;
        this._engaged = false;
        this._cubDone = false;
    }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    _colors() { return this.gold ? C_BEAR_GOLD : C_BEAR; }

    update(dt, world, player, enemies) {
        this.baseUpdate(dt, world);
        if (this.dead) return;
        if (this.isKeyGhost && !this._keyInit) {
            // Schluesseltraeger (Flag setzt main.js nach dem Erzeugen): goldenes Fell, etwas zaeh
            this._keyInit = true;
            this.gold = true;
            this.hp = this.maxHp = 10;
        }
        this._cub(world, enemies);
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        this.moving = false;
        if (this.state !== 'potWind' && this.state !== 'potThrow') {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 7);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 7);
            if (Math.abs(dx) > 6) this.face = dx > 0 ? 1 : -1;
        }
        if (!this._engaged && !player.dead && dist < this.detectionRange) {
            this._engaged = true;
            this._set('sniff', 0.75);       // Drohgebaerde: erst einmal aufstellen und wittern
            return;
        }
        this.stateT -= dt;
        switch (this.state) {
            case 'sniff':
                if (this.stateT <= 0) this._set('walk', 0);
                break;
            case 'potWind':
                this.carry = this._k();
                if (this.stateT <= 0) this._throwPot(world);
                break;
            case 'potThrow':
                this.carry = 1 - this._k();
                if (this.stateT <= 0) {
                    this.carry = 0;
                    this.cool = this.gold ? randRange(0.9, 1.4) : randRange(1.3, 1.9);
                    this._set('walk', 0);
                }
                break;
            case 'swipeWind':
                if (this.stateT <= 0) {
                    this._swipeHit();
                    this._set('swipe', 0.18);
                }
                break;
            case 'swipe':
                if (this.stateT <= 0) {
                    this.cool = this.gold ? randRange(0.9, 1.3) : randRange(1.2, 1.8);
                    this._set('walk', 0);
                }
                break;
            default: this._walk(dt, world, player, dist, dx, dy);
        }
    }

    // Ein Bärenkind tapst hinterher – hochstens eins je Baer und hoechstens BEAR_CUB_MAX in der Welt.
    _cub(world, enemies) {
        if (this._cubDone || !enemies || typeof enemies.push !== 'function') return;
        this._cubDone = true;
        if (Math.random() > 0.72) return;
        let n = 0;
        for (const e of enemies) if (!e.dead && e instanceof BearCub) n++;
        if (n >= BEAR_CUB_MAX) return;
        const cub = new BearCub(this.x, this.y + 6);
        cub.leader = this;
        enemies.push(cub);
    }

    // ── Ansatz: Abstand halten, Angriff aussuchen ──
    _walk(dt, world, player, dist, dx, dy) {
        if (player.dead) {
            this.step += dt * 2.1;
            this._moveWithCollision(Math.sin(this.step) * this.speed * 0.25 * dt,
                Math.cos(this.step * 0.7) * this.speed * 0.25 * dt, world);
            return;
        }
        this.cool -= dt;
        let vx = 0, vy = 0;
        if (dist > 190) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 74) { vx = -dx / dist; vy = -dy / dist; }
        if (vx || vy) {
            Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
            this.moving = true;
            this.step += dt * 6;
        } else this.step += dt * 1.7;
        if (this.cool > 0) return;
        if (dist < 84) { this._startSwipe(player); return; }
        if (dist < 270) { this._startPot(world, player); return; }
        this.cool = 0.5;
    }

    // Topf hochnehmen und Ziel aussuchen (Mark ODER der naechste Freund)
    _startPot(world, player) {
        const t = BearKit.pickTarget(this, player, this.lastTarget);
        if (!t) {
            this.cool = 0.6;
            this._set('walk', 0);
            return;
        }
        this.lastTarget = t.ref;
        const room = BearKit.room(world);
        let x = t.x + randRange(-8, 8), y = t.y + randRange(-6, 6);
        if (room) {
            x = clamp(x, room.x + 14, room.x + room.w - 14);
            y = clamp(y, room.y + 14, room.y + room.h - 14);
        }
        this.aim = { x, y };
        if (Math.abs(x - this.centerX()) > 4) this.face = x > this.centerX() ? 1 : -1;
        this._set('potWind', this.gold ? BEAR_POT_WIND * 0.85 : BEAR_POT_WIND);
    }

    _throwPot(world) {
        const a = this.aim || { x: this.centerX(), y: this.centerY() };
        const sx = this.centerX() + this.face * 4, sy = this.y + this.h - 40;
        BearKit.lob(HoneyPot, sx, sy, a.x, a.y, BEAR_POT_FLIGHT, BEAR_POT_R, this.damage);
        this._set('potThrow', 0.2);
    }

    _startSwipe(player) {
        const mx = this.centerX(), my = this.centerY();
        let best = null;
        for (const q of BearKit.targets(player)) {
            const d = Math.hypot(q.x - mx, q.y - my);
            if (d < 104 && (!best || d < best.d)) best = { q, d };
        }
        this.aim = best ? { x: best.q.x, y: best.q.y } : { x: mx + this.face * 34, y: my };
        if (Math.abs(this.aim.x - mx) > 3) this.face = this.aim.x > mx ? 1 : -1;
        this._set('swipeWind', this.gold ? BEAR_SWIPE_WIND * 0.85 : BEAR_SWIPE_WIND);
    }

    // Der Hieb landet genau da, wo der rote Kreis stand.
    _swipeHit() {
        const a = this.aim || { x: this.centerX() + this.face * 30, y: this.centerY() };
        BearKit.areaHit(a.x, a.y, BEAR_SWIPE_R, this.damage + 1, 180, null);
        BearKit.shake(2.6, 0.12);
        BearKit.burst(a.x, a.y, [BearCfg.furDark, '#ffffff', BearCfg.honey], 8, 145, 0.34, { kind: 'spark' });
        BearKit.ring(a.x, a.y, BearCfg.honey, BEAR_SWIPE_R, 0.22, 3.4);
    }

    // Ansagen am Boden: Warnkreis des Wurfs und des Hiebs, Schatten fliegender Toepfe
    drawUnder(ctx, camera) {
        if (this.dead) return;
        BearKit.announce(ctx, camera, this);
        const st = this.state;
        if ((st === 'potWind' || st === 'swipeWind') && this.aim) {
            const p = camera.worldToScreen(this.aim.x, this.aim.y);
            const R = st === 'potWind' ? BEAR_POT_R : BEAR_SWIPE_R;
            LateWorldArt.warn(ctx, p.x, p.y, R, this._k(), BearCfg.warn);
        }
    }

    draw(ctx, camera) {
        const pos = camera.worldToScreen(this.x, this.y);
        const cx = pos.x + this.w / 2;
        const foot = pos.y + this.h;
        ctx.save();
        if (this.dead) {
            if (LateWorldArt.deathPop(ctx, this, cx, foot - 13)) {
                ctx.translate(cx, foot);
                this._body(ctx, true);
            }
            ctx.restore();
            return;
        }
        ctx.translate(cx, foot);
        this._body(ctx, false);
        ctx.restore();
        if (this.isKeyGhost) LateWorldArt.keyBadge(ctx, cx + 14, pos.y - 12 + Math.sin(Art.time * 3 + this.seed) * 2);
    }

    // Baer mit Fußpunkt (0, 0); Figur steht in BearKit.figure
    _body(ctx, dead) {
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const c = this._colors();
        const f = this.face;
        const k = this._k();
        const tired = !dead && this.hp <= this.maxHp / 2;
        const sniff = st === 'sniff' ? Math.sin(t * 13) : 0;
        const wind = st === 'potWind' ? k : 0;
        const throwing = st === 'potThrow';
        const swipeWind = st === 'swipeWind' ? k : 0;
        const swipe = st === 'swipe';
        const walk = this.moving && !dead ? Math.sin(this.step * 2) : 0;
        const bob = dead ? -1 : (this.moving ? Math.abs(walk) * 1.1 : Math.sin(t * 2.2) * 0.7)
            - (throwing ? 1 : 0) + wind * 1.4;
        const squ = dead ? 0 : (this.moving ? Math.abs(walk) * 0.04 : Math.sin(t * 2.2) * 0.018) + (throwing ? 0.02 : 0);
        const hip = -8 - bob;
        // Tatzen: am Boden, beim Wittern vor der Nase, beim Ausholen ueber dem Kopf, beim Hieb weit vorn
        let hb = { x: -13, y: -2.6 - Math.max(0, -walk) * 2.4 };
        let hf = { x: 13, y: -2.6 - Math.max(0, walk) * 2.4 };
        let carry = 0;
        if (st === 'sniff') { hb = { x: -5, y: hip - 19 + sniff * 2 }; hf = { x: 6.5, y: hip - 19 - sniff * 2 }; }
        else if (wind) { hb = { x: -6, y: hip - 30 - wind * 4 }; hf = { x: 7.5, y: hip - 30 - wind * 4 }; carry = this.carry; }
        else if (throwing) { hb = { x: -8, y: hip - 20 }; hf = { x: 19, y: hip - 26 }; }
        else if (swipeWind) { hb = { x: -14, y: -3 }; hf = { x: 4 - swipeWind * 9, y: hip - 22 - swipeWind * 6 }; }
        else if (swipe) { hb = { x: -14, y: -3 }; hf = { x: 24, y: hip - 12 }; }
        ctx.save();
        Kit915.scaleAt(ctx, 0, 0, 1 + squ, 1 - squ);
        ctx.scale(f, 1);
        if (this.isKeyGhost && !dead) Art.glow(ctx, 0, hip - 12, 26, '#ffd23f', 0.3 + 0.1 * Math.sin(t * 3));
        const mood = dead ? 'dead' : (throwing || wind || swipeWind || swipe || st === 'sniff') ? 'open'
            : tired ? 'tired' : 'angry';
        BearKit.figure(ctx, { c, lw: 1.2, t, bob, walk, hands: { b: hb, f: hf }, carry, mood,
            hat: this.gold && !dead, look: { x: this.look.x * f, y: this.look.y } });
        if (swipe && !dead) Art.glow(ctx, hf.x, hf.y, 13, BearCfg.honey, 0.45);
        ctx.restore();
    }
}

// ══════════════════════════════════════════
// ── Bärenkind (tapst hinterher, tut nichts) ──
// ══════════════════════════════════════════

// Kleines Bärenkind (Hitbox 18×17, 3 LP, kein Schaden). Tapsigt hinter seinem Bären her, setzt sich
//   zwischendurch hin und hinkt davon, wenn der Bär besiegt ist.
class BearCub extends Enemy {
    constructor(x, y) {
        super(x, y, 18, 17);
        this.hp = 3;
        this.maxHp = 3;
        this.speed = randRange(42, 54);
        this.damage = 0;
        this.contactDamage = false;
        this.phasesThroughWalls = false;
        this.flying = false;
        this.fxColor = BearCfg.cubFur;
        this.seed = Math.random() * 10;
        this.face = Math.random() < 0.5 ? 1 : -1;
        this.look = { x: 0, y: 0.2 };
        this.leader = null;
        this.state = 'tapp';
        this.stateT = randRange(0.5, 1.4);
        this.stateDur = this.stateT;
        this.step = Math.random() * 6;
        this.moving = false;
        this.wander = null;
    }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    update(dt, world, player) {
        this.baseUpdate(dt, world);
        if (this.dead) return;
        const mx = this.centerX(), my = this.centerY();
        this.stateT -= dt;
        let tx = null, ty = null;
        const lead = this.leader && !this.leader.dead ? this.leader : null;
        if (lead) {
            // hinter dem Bären her tapsen (auf seiner von Mark abgewandten Seite)
            tx = lead.centerX() - lead.face * 20 + Math.sin(Art.time * 1.3 + this.seed) * 6;
            ty = lead.centerY() + 12;
        } else {
            // Bär weg: davonhinken
            if (!this.wander || Math.hypot(this.wander.x - mx, this.wander.y - my) < 18 || this.stateT <= -3) {
                const away = player && !player.dead
                    ? Math.atan2(my - (player.y + player.h / 2), mx - (player.x + player.w / 2))
                    : Math.random() * TAU;
                this.wander = { x: mx + Math.cos(away) * 130, y: my + Math.sin(away) * 130 };
                this.stateT = 2.2;
            }
            tx = this.wander.x;
            ty = this.wander.y;
        }
        if (this.state === 'sit') {
            this.moving = false;
            if (this.stateT <= 0) this._set('tapp', randRange(0.9, 1.8));
            return;
        }
        if (this.stateT <= 0) {
            if (!lead && Math.random() < 0.3) this._set('sit', randRange(0.5, 0.9));
            else this._set('tapp', randRange(0.9, 1.8));
        }
        const dx = tx - mx, dy = ty - my;
        const d = Math.hypot(dx, dy) || 1;
        if (d > 12) {
            const sp = this.speed * (lead ? clamp(d / 70, 0.45, 1) : 0.85);
            Kit915.rush(this, (dx / d) * sp * dt, (dy / d) * sp * dt, world);
            this.moving = true;
            this.step += dt * 7.4;
            if (Math.abs(dx) > 5) this.face = dx > 0 ? 1 : -1;
            this.look.x += ((dx / d) - this.look.x) * Math.min(1, dt * 6);
            this.look.y += ((dy / d) - this.look.y) * Math.min(1, dt * 6);
        } else {
            this.moving = false;
            this.step += dt * 1.4;
            if (lead) {
                const lx = lead.centerX() - mx;
                if (Math.abs(lx) > 5) this.face = lx > 0 ? 1 : -1;
            }
        }
    }

    draw(ctx, camera) {
        const pos = camera.worldToScreen(this.x, this.y);
        const cx = pos.x + this.w / 2;
        const foot = pos.y + this.h;
        ctx.save();
        if (this.dead) {
            if (LateWorldArt.deathPop(ctx, this, cx, foot - 9)) {
                ctx.translate(cx, foot);
                this._body(ctx, true);
            }
            ctx.restore();
            return;
        }
        ctx.translate(cx, foot);
        this._body(ctx, false);
        ctx.restore();
    }

    drawUnder(ctx, camera) {
        if (this.dead) return;
        BearKit.announce(ctx, camera, this);
    }

    // Kind: dieselbe Figur wie der Bär, 0,62-mal so groß und kopflastiger
    _body(ctx, dead) {
        const S = 0.62;
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const walk = this.moving && !dead ? Math.sin(this.step * 2) : 0;
        const sit = st === 'sit' && !dead ? 1 : 0;
        const bob = dead ? -1 : (this.moving ? Math.abs(walk) * 1.3 : Math.sin(t * 3) * 0.8) - sit * 2.4;
        const squ = dead ? 0 : (this.moving ? Math.abs(walk) * 0.05 : Math.sin(t * 3) * 0.02) + sit * 0.06;
        const hip = -8 - bob;
        let hb = { x: -8, y: -2.2 - Math.max(0, -walk) * 2 };
        let hf = { x: 8, y: -2.2 - Math.max(0, walk) * 2 };
        if (sit) { hb = { x: -9, y: hip - 3 }; hf = { x: 9.5, y: hip - 3 }; }
        ctx.save();
        Kit915.scaleAt(ctx, 0, 0, 1 + squ, 1 - squ);
        ctx.scale(this.face * S, S);
        const mood = dead ? 'dead' : sit ? 'tired' : 'calm';
        BearKit.figure(ctx, { c: C_CUB, lw: 1.7, t, bob, walk, hands: { b: hb, f: hf }, cub: true,
            mood, blush: !dead, look: { x: this.look.x * this.face, y: this.look.y } });
        ctx.restore();
    }
}

// ══════════════════════════════════════════
// ── Boss: GRIZZLY-KOLOSS (Endgegner Welt 61) ──
// ══════════════════════════════════════════

class BossGrizzly extends Enemy {
    constructor(x, y) {
        super(x, y, 100, 92);
        this.hp = 148;
        this.maxHp = 148;
        this.speed = 30;
        this.damage = 2;
        this.isBoss = true;
        this.contactDamage = false;
        this.phasesThroughWalls = false;
        this.shadow = { rx: 44, ry: 14, dy: 42, alpha: 0.32 };
        this.fxColor = BearCfg.fur;
        this.seed = Math.random() * 10;
        this.face = 1;
        this.look = { x: 0, y: 0.2 };
        this.phase = 1;
        this.state = 'intro';
        this.stateT = 2.1;
        this.stateDur = 2.1;
        this.seq = 0;
        this.cool = 0.8;
        this.step = 0;
        this.moving = false;
        this.stand = 0;                 // 0..1: steht auf den Hinterbeinen
        this.napK = 0;                  // 0..1: liegt beim Winterschlaf
        this.aim = null;                // Ziel des Tatzenhiebs
        this.rocks = 0;                 // noch ausstehende Brocken
        this.rockClock = 0;
        this.waves = [];                // Bruellwellen
        this.shoves = [];               // aktive Wegschiebee
        this.bigHits = 0;
        this.angry = 0;
        this.lastTarget = null;
    }

    static room(world) { return BearKit.room(world); }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    update(dt, world, player, enemies) {
        this.baseUpdate(dt, world);
        if (this.dead) return;
        this._world = world;
        this.angry += ((this.phase === 2 ? 1 : 0) - this.angry) * Math.min(1, dt * 3);
        this._updateWaves(dt, world, player);
        this._updateShoves(dt, world);
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        if (this.phase === 1 && this.hp <= this.maxHp * 0.5) {
            this.phase = 2;
            this.speed = 44;
            this.bigHits = 0;
            BearKit.burst(mx, my - 18, [BearCfg.honey, '#ffffff', BearCfg.fur], 22, 200, 0.7, { kind: 'star' });
            BearKit.ring(mx, my, BearCfg.honey, 108, 0.6, 6);
            BearKit.shake(8, 0.45);
        }
        const st = this.state;
        if (st !== 'intro' && st !== 'roarWind' && st !== 'rockWind' && st !== 'nap') {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 6);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 6);
            if (Math.abs(dx) > 12) this.face = dx > 0 ? 1 : -1;
        }
        // Auf- und Hinlegen laeuft weich mit (Anteile 0..1)
        const wantStand = (st === 'intro' || st === 'roarWind' || st === 'roar') ? 1 : 0;
        this.stand += (wantStand - this.stand) * Math.min(1, dt * 5.5);
        const wantNap = st === 'nap' ? 1 : 0;
        this.napK += (wantNap - this.napK) * Math.min(1, dt * 5);
        // Beruehrung tut nur weh, wenn er unterwegs ist – nicht beim Anholen, im Schlaf, beim Bruellen
        this.contactDamage = st === 'walk' || st === 'swipe';
        this.stateT -= dt;
        switch (st) {
            case 'intro':
                if (this.stateT <= 0) this._set('walk', 0);
                break;
            case 'walk': this._walk(dt, world, player, dist, dx, dy); break;
            case 'roarWind':
                if (this.stateT <= 0) this._roar(world, player);
                break;
            case 'roar':
                if (this.stateT <= 0) this._afterBig();
                break;
            case 'swipeWind':
                if (this.stateT <= 0) {
                    this._swipeHit();
                    this._set('swipe', 0.2);
                }
                break;
            case 'swipe':
                if (this.stateT <= 0) {
                    this.aim = null;
                    this.cool = this.phase === 2 ? 0.5 : 0.8;
                    this._set('pant', this.cool + 0.3);
                }
                break;
            case 'rockWind':
                if (this.stateT <= 0) {
                    this.rockClock = 0;
                    this._set('rock', this.rocks * GR_ROCK_GAP + GR_ROCK_FLIGHT + 0.2);
                }
                break;
            case 'rock': this._throwRocks(dt, world, player); break;
            case 'nap':
                if (this.stateT <= 0) {
                    BearKit.burst(mx, my - 24, [BearCfg.furMid, '#ffffff'], 8, 70, 0.5, { kind: 'star' });
                    this.cool = this.phase === 2 ? 0.5 : 0.8;
                    this._set('walk', 0);
                }
                break;
            case 'dizzy':
                if (this.stateT <= 0) this._set('walk', 0);
                break;
            default:                // pant
                if (this.stateT <= 0) this._set('walk', 0);
        }
        BearKit.clampToRoom(this, world);
    }

    // ── Bewegung in der Hoehle, dann naechster Angriff ──
    _walk(dt, world, player, dist, dx, dy) {
        this.moving = !player.dead;
        if (player.dead) { this.step += dt * 1.8; return; }
        this.step += dt * 4.2;
        let vx = 0, vy = 0;
        if (dist > 126) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 68) { vx = -dx / dist; vy = -dy / dist; }
        else { vx = (-dy / dist) * (this.seed > 5 ? 1 : -1); vy = (dx / dist) * (this.seed > 5 ? 1 : -1); }
        Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
        this.cool -= dt;
        if (this.cool <= 0) this._nextAttack(world, player, dist);
    }

    _nextAttack(world, player, dist) {
        const cyc = this.phase === 2 ? BossGrizzly.CYCLE2 : BossGrizzly.CYCLE1;
        let what = cyc[this.seq % cyc.length];
        this.seq++;
        if (what === 'swipe' && dist > 118) what = 'rock';        // die Pranke reicht nur von nah
        if (what === 'roar') this._startRoar();
        else if (what === 'swipe') this._startSwipe(player);
        else if (what === 'rock') this._startRocks();
        else this.cool = this.phase === 2 ? 0.45 : 0.85;          // bewusste Verschnaufpause
    }

    // ── a) Sich aufstellen und bruellen: die Welle schiebt alle weg ──
    _startRoar() {
        this._set('roarWind', this.phase === 2 ? GR_ROAR_WIND * 0.85 : GR_ROAR_WIND);
    }

    _roar(world, player) {
        const mx = this.centerX(), my = this.centerY();
        BearKit.shake(7, 0.3);
        BearKit.burst(mx, my - 34, [BearCfg.honey, '#fff3d2', '#ffffff'], 16, 190, 0.55, { kind: 'spark' });
        BearKit.ring(mx, my - 10, BearCfg.honey, 70, 0.45, 6);
        this.waves.push({ x: mx, y: my + 18, r: 34, max: this.phase === 2 ? 240 : 200, hit: [] });
        this._set('roar', GR_ROAR_HOLD);
    }

    // ── b) Tatzenhieb mit Vorwarnung ──
    _startSwipe(player) {
        const mx = this.centerX(), my = this.centerY();
        let best = null;
        for (const q of BearKit.targets(player)) {
            const d = Math.hypot(q.x - mx, q.y - my);
            if (d < 150 && (!best || d < best.d)) best = { q, d };
        }
        const a = best ? Math.atan2(best.q.y - my, best.q.x - mx) : Math.atan2(this.look.y, this.look.x || 1);
        this.aim = { x: mx + Math.cos(a) * 66, y: my + Math.sin(a) * 66 };
        const room = BearKit.room(this._world);
        if (room) {
            this.aim.x = clamp(this.aim.x, room.x + 20, room.x + room.w - 20);
            this.aim.y = clamp(this.aim.y, room.y + 20, room.y + room.h - 20);
        }
        if (Math.abs(Math.cos(a)) > 0.2) this.face = Math.cos(a) > 0 ? 1 : -1;
        this._set('swipeWind', this.phase === 2 ? GR_SWIPE_WIND * 0.85 : GR_SWIPE_WIND);
    }

    _swipeHit() {
        const p = this.aim;
        if (!p) return;
        BearKit.areaHit(p.x, p.y, 46, 2, 240, null);
        BearKit.shake(5.2, 0.18);
        BearKit.burst(p.x, p.y, [BearCfg.furDark, '#ffffff', BearCfg.honey], 12, 180, 0.4, { kind: 'spark' });
        BearKit.ring(p.x, p.y, BearCfg.honey, 48, 0.26, 5);
    }

    // ── c) Felsbrocken werfen: jeder mit Schatten am Boden vorher ──
    _startRocks() {
        this.rocks = this.phase === 2 ? 3 : 2;
        this._set('rockWind', this.phase === 2 ? GR_ROCK_WIND * 0.88 : GR_ROCK_WIND);
    }

    _throwRocks(dt, world, player) {
        if (this.rocks > 0) {
            this.rockClock -= dt;
            if (this.rockClock <= 0) {
                this.rockClock = GR_ROCK_GAP;
                this.rocks--;
                let s;
                const q = Math.random() < 0.65 ? BearKit.pickTarget(this, player, this.lastTarget) : null;
                if (q) {
                    this.lastTarget = q.ref;
                    s = { x: q.x + randRange(-24, 24), y: q.y + randRange(-20, 20) };
                } else s = BearKit.spotNear(this, world, 44, 190);
                const room = BearKit.room(world);
                if (room) {
                    s.x = clamp(s.x, room.x + 16, room.x + room.w - 16);
                    s.y = clamp(s.y, room.y + 16, room.y + room.h - 16);
                }
                const sx = this.centerX() + this.face * 26, sy = this.y + 8;
                BearKit.lob(GrizzlyRock, sx, sy, s.x, s.y, GR_ROCK_FLIGHT, GR_ROCK_R, 2);
                BearKit.shake(2.2, 0.1);
            }
        }
        if (this.stateT <= 0) this._afterBig();
    }

    // Nach großen Angriffen: kurz verschnaufen, dann Winterschlaf – und bei wenig Leben Schwindel.
    _afterBig() {
        this.bigHits++;
        if (this.hp <= this.maxHp * 0.35) {
            this._set('dizzy', GR_DIZZY);
            BearKit.burst(this.centerX(), this.y + 24, ['#ffe35a', '#ffffff'], 12, 100, 0.55, { kind: 'star' });
            return;
        }
        if (this.bigHits % 2 === 0) {
            this._set('nap', this.phase === 2 ? GR_NAP * 0.78 : GR_NAP);
            BearKit.burst(this.centerX(), this.y + this.h - 10, ['rgba(214,200,170,0.85)'], 4, 55, 0.6,
                { kind: 'smoke', size: 5 });
            return;
        }
        this.cool = this.phase === 2 ? 0.5 : 0.85;
        this._set('pant', this.cool + 0.35);
    }

    // Bruellwelle: wachst nach aussen und schiebt jeden genau einmal weg (kein Schaden).
    _updateWaves(dt, world, player) {
        if (!this.waves.length) return;
        for (const w of this.waves) {
            w.r += (this.phase === 2 ? 250 : 215) * dt;
            const band = 20;
            for (const t of BearKit.targets(player)) {
                if (t.ref.dead || (t.ref.koTimer || 0) > 0) continue;
                if (w.hit.indexOf(t.ref) >= 0) continue;
                if (Math.abs(Math.hypot(t.x - w.x, t.y - w.y) - w.r) > band + Math.max(t.w, t.h) / 2) continue;
                w.hit.push(t.ref);
                const s = BearKit.shove(t.ref, Math.atan2(t.y - w.y, t.x - w.x),
                    t.isPlayer ? (this.phase === 2 ? 300 : 240) : 210, 0.42);
                if (s) this.shoves.push(s);
                BearKit.burst(t.x, t.y, [BearCfg.honey, '#ffffff'], 5, 90, 0.3, { kind: 'spark' });
            }
        }
        this.waves = this.waves.filter(w => w.r < w.max);
    }

    _updateShoves(dt, world) {
        if (!this.shoves.length) return;
        const keep = [];
        for (const s of this.shoves) {
            s.t -= dt;
            if (s.ref.dead) continue;
            if (typeof moveWithCollision === 'function') moveWithCollision(s.ref, s.vx * dt, s.vy * dt, world);
            else {
                s.ref.x += s.vx * dt;
                s.ref.y += s.vy * dt;
            }
            if (s.t > 0) keep.push(s);
        }
        this.shoves = keep;
    }

    // Ansagen am Boden: Bruellwelle, Zielkreis der Pranke, Schatten der Brocken
    drawUnder(ctx, camera) {
        if (this.dead) return;
        BearKit.announce(ctx, camera, this);
        const st = this.state;
        const mx = this.centerX(), my = this.centerY();
        this._drawWaves(ctx, camera);
        if (st === 'roarWind') {
            const p = camera.worldToScreen(mx, my + 18);
            const R = this.phase === 2 ? 240 : 200;
            LateWorldArt.warn(ctx, p.x, p.y, R, this._k(), BearCfg.warn);
            Art.ring(ctx, p.x, p.y, 30 + this._k() * 26, BearCfg.honey, 3, 0.5 + 0.4 * this._k());
            return;
        }
        if (st === 'swipeWind' && this.aim) {
            const p = camera.worldToScreen(this.aim.x, this.aim.y);
            LateWorldArt.warn(ctx, p.x, p.y, 46, this._k(), BearCfg.warn);
            return;
        }
        if (st === 'rockWind') {
            const c = camera.worldToScreen(mx, my - 30);
            Art.glow(ctx, c.x, c.y - 26, 58 + 20 * this._k(), BearCfg.rock, 0.2 + 0.24 * this._k());
            return;
        }
        if (st === 'swipe' && this.aim) {
            const p = camera.worldToScreen(this.aim.x, this.aim.y);
            Art.ring(ctx, p.x, p.y, 26 + this._k() * 44, BearCfg.honey, 4, 0.7);
        }
    }

    // Die Bruellwelle liegt auf dem Boden und schiebt noch, waehrend der Koloss schon ausholt –
    // deshalb zeichnet er sie vor allen fruehen Ausstiegen.
    _drawWaves(ctx, camera) {
        if (!this.waves.length) return;
        const prev = ctx.globalAlpha;
        for (const w of this.waves) {
            const c = camera.worldToScreen(w.x, w.y);
            const a = clamp(1 - w.r / w.max, 0.15, 1);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(c.x, c.y, w.r, 0, TAU);
            ctx.strokeStyle = BearCfg.honeyMid;
            ctx.globalAlpha = prev * a * 0.28;
            ctx.lineWidth = 26;
            ctx.stroke();
            ctx.strokeStyle = BearCfg.honey;
            ctx.globalAlpha = prev * a;
            ctx.lineWidth = 5.5;
            ctx.stroke();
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

    // Grizzly-Koloss: dieselbe Figur wie die Honigbaeren, 2,9-mal so groß, mit Narbe und
    // Honigstirnenband; Phase 2 mit roten Augen und Bernsteinleuchten.
    _body(ctx, dead) {
        const S = 2.9;
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const p2 = this.phase === 2;
        const k = this._k();
        const dizzy = st === 'dizzy';
        const nap = st === 'nap';
        const rest = st === 'pant';
        const roarWind = st === 'intro' || st === 'roarWind';
        const roar = st === 'roar';
        const swipeWind = st === 'swipeWind' ? k : 0;
        const swipe = st === 'swipe';
        const rockWind = st === 'rockWind';
        const throwing = st === 'rock';
        const walk = this.moving && !dizzy && !nap && !dead ? Math.sin(this.step * 2) : 0;
        const rise = this.stand;
        const napK = this.napK;
        const sway = dizzy ? Math.sin(t * 5) * 2 : 0;
        const bob = dead ? -1 : (this.moving ? Math.abs(walk) * 1.1 : Math.sin(t * 1.7) * 1)
            - (rest ? 1.6 : 0) + (roarWind ? 1.4 : 0) - napK * 3.4;
        const squ = dead ? 0 : (this.moving ? Math.abs(walk) * 0.035 : Math.sin(t * 1.7) * 0.015) + napK * 0.08;
        // Tatzen: am Boden, ueber dem Kopf beim Bruellen und Werfen, weit vorn beim Hieb,
        // im Schlaf vor der Schnauze
        let hb = { x: -17, y: -2.8 - Math.max(0, -walk) * 2.6 };
        let hf = { x: 17, y: -2.8 - Math.max(0, walk) * 2.6 };
        const hip = -8 - bob - rise * 9;
        if (roarWind || roar) { hb = { x: -15 - rise * 3, y: hip - 30 - rise * 8 }; hf = { x: 16 + rise * 3, y: hip - 30 - rise * 8 }; }
        else if (rockWind) { hb = { x: -9, y: hip - 32 - k * 5 }; hf = { x: 10.5, y: hip - 32 - k * 5 }; }
        else if (throwing) { hb = { x: -18, y: hip - 24 }; hf = { x: 24, y: hip - 30 }; }
        else if (swipeWind) { hb = { x: -18, y: -3 }; hf = { x: 6 - swipeWind * 10, y: hip - 24 - swipeWind * 7 }; }
        else if (swipe) { hb = { x: -19, y: -3 }; hf = { x: 30, y: hip - 13 }; }
        else if (nap) { hb = { x: -8, y: hip - 6 + napK * 4 }; hf = { x: 9, y: hip - 6 + napK * 4 }; }
        else if (dizzy) { hb = { x: -16 + sway, y: -4 }; hf = { x: 17 + sway, y: -4 }; }
        ctx.save();
        Kit915.scaleAt(ctx, 0, 0, 1 + squ, 1 - squ);
        if (napK > 0) ctx.rotate(napK * 0.16 * this.face);        // legt sich zur Seite hin
        ctx.scale(this.face * S * (1 + napK * 0.06), S * (1 - napK * 0.22));
        if (p2 && !dead) Art.glow(ctx, 0, hip - 16, 34, BearCfg.honey, 0.2 * this.angry + 0.06 * Math.sin(t * 6));
        const mood = dead ? 'dead' : dizzy ? 'dizzy' : nap || napK > 0.5 ? 'sleep'
            : (roarWind || roar || rockWind || throwing || swipeWind || swipe) ? 'open'
                : rest ? 'tired' : 'angry';
        const h = BearKit.figure(ctx, { c: C_BEAR, lw: 0.75, t, bob, walk,
            hands: { b: hb, f: hf }, mood, stand: rise, pot: rockWind || throwing ? 1.6 : 0,
            look: { x: this.look.x * this.face, y: this.look.y }, headDy: dizzy ? 1.6 : 0, red: p2 });
        if (p2 && !dead && !dizzy && !nap) Art.glow(ctx, h.hx, h.hy - 0.5, 9, '#ff3b5c', 0.3 + 0.2 * Math.sin(t * 9));
        // Narbe ueber dem rechten Auge
        ctx.strokeStyle = '#e3cdac';
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.moveTo(h.hx + 4.8, h.hy - 4.6);
        ctx.lineTo(h.hx + 2.4, h.hy + 1.4);
        ctx.moveTo(h.hx + 4.6, h.hy - 2.2);
        ctx.lineTo(h.hx + 2.8, h.hy - 2.9);
        ctx.stroke();
        if (swipe && !dead) Art.glow(ctx, hf.x, hf.y, 16, BearCfg.honey, 0.45);
        ctx.restore();
        if (dizzy && !dead) LateWorldArt.dizzy(ctx, 1.7 * S * this.face, (hip - 42) * S, 24, 4.6);
        if (nap && !dead) BearKit.zzz(ctx, 22, (h.hy - 20) * S * 0.7, t);
        // Bruell-Dampf und Zorn-Dampf
        if (!dead && (roar || (p2 && !dizzy && !nap))) {
            const prev = ctx.globalAlpha;
            ctx.fillStyle = '#ffffff';
            for (let i = 0; i < 3; i++) {
                const q = (t * 0.85 + i / 3) % 1;
                ctx.globalAlpha = prev * (1 - q) * (roar ? 0.7 : 0.45);
                ctx.beginPath();
                ctx.arc((i - 1) * 24 + Math.sin(t * 3 + i) * 4, (hip - 48) * S - q * 24, 4 + q * 7, 0, TAU);
                ctx.fill();
            }
            ctx.globalAlpha = prev;
        }
    }
}

BossGrizzly.CYCLE1 = ['roar', 'walk', 'swipe', 'rock', 'walk'];
BossGrizzly.CYCLE2 = ['roar', 'rock', 'swipe', 'rock', 'walk'];
