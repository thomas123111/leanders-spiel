// ── Welt 75: Riesengarten (ausgedacht von Claude, 02.12.2026) ──
// Mark ist winzig: riesige Grashalme, Gänseblümchen hoch wie Bäume, Tautropfen, Kiesel, Erdboden.
//   Gegner, zwei Arten: Marienkäfer, die sich zur Kugel einrollen und auf Mark zurollen (Vorwarnung:
//   kurzes Zittern und die rote Bahn am Boden), und Ameisen, die beißen (Vorwarnung: aufgerissene
//   Kiefer und ein roter Kreis genau da, wo die Kiefer zubeißen).
//   Der Schlüsselträger trägt ein GOLDENES Flügeldeckpaar mit BLAUEN Punkten, ist flinker und rollt
//   weiter und schneller.
// Boss: ZANGENKÖNIG – Riesen-Hirschkäfer mit großen Zangen und kleiner Krone, bleibt im Boss-Raum
//   (die Blumenwiese), 149 Leben vor der zentralen Hochrechnung in js/main.js, zwei Phasen.
//   Zangenschnapp: holt aus, senkt Kopf und Zangen und schnappt in den angesagten Bereich direkt vor
//     seinem Kopf – der angesagte Kreis ist genau der Trefferbereich.
//   Sturmlauf: prallt sich auf, dann zeigt die Warnlinie die Bahn; er rast quer durch den Raum,
//     prallt an der Wand ab und ist danach kurz benommen (Sterne, Marks Zeit zum Zuschlagen).
//   Phase 2 (halbe Leben): schneller, der Sturmlauf kommt öfter.
// Schaden macht nur, was angesagt ist (Bosse contactDamage = false). Keine zusätzlichen Zustände:
//   kein Gift, kein Schlaf, kein Schleim – nur Schaden, Schieben und die kurze Benommenheit des Bosses.
// Freunde verschwinden nie: ein tödlicher Treffer haut Juri, das Krokodil und den Panda nur um.
// Aussehen der Welt: theme 'riesengarten' in js/world.js, Gegend 79 in js/weltkarte.js.

const RgtCfg = {
    // Marienkäfer
    shell: '#ff5a4a',           // rotes Flügeldeckpaar
    shellMid: '#e03028',
    shellDark: '#a01612',
    spot: '#1a1010',            // die schwarzen Punkte
    seam: '#8f120e',            // Naht der Flügeldecken
    head: '#1c1218',            // Kopf, Punkte, Fühler
    leg: '#241016',
    iris: '#221a24',
    // Schlüsselträger: goldenes Flügeldeckpaar, blaue Punkte
    gold: '#ffd23f',
    goldMid: '#e0a010',
    goldDark: '#a06a06',
    goldSpot: '#2f6bff',
    goldSeam: '#b8800a',
    goldShine: '#fff1a8',
    // Ameise
    antBody: '#5a2a1a',
    antMid: '#743a20',
    antDark: '#2a1a10',
    antHead: '#4c2314',
    antJaw: '#8a4a2a',
    antShine: '#9a5c32',
    // Zangenkönig (Riesen-Hirschkäfer)
    bark: '#8a4a2a',            // Flügeldecken
    barkMid: '#6a3418',
    barkDark: '#3a1a0a',
    barkInk: '#1a0805',
    plate: '#5c3016',           // Halsschild
    beetleHead: '#4a2a14',      // Kopf
    jaw: '#7a3a1a',             // die großen Zangen
    jawDark: '#4a1f0c',
    legBrown: '#3d2010',
    legFar: '#2c1608',
    crown: '#ffd23f',           // die kleine Krone
    crownMid: '#e0a010',
    crownInk: '#8a6a00',
    amber: '#ffd23f',           // die Augen
    // Boden und Ansagen
    crumb: '#c9a878',
    dew: '#cfeeff',
    warn: '#ff5a3d',
    warnBite: '#ff3d5a',
    warnSnap: '#ff5a3d',
    warnRun: '#ff8c1e',
};

// Drei Farbpaletten: Marienkäfer, goldener Schlüsselträger, Ameise; der König ist braun
const C_RGT_KAEFER = {
    shell: RgtCfg.shell, shellMid: RgtCfg.shellMid, shellDark: RgtCfg.shellDark,
    spot: RgtCfg.spot, seam: RgtCfg.seam, head: RgtCfg.head, leg: RgtCfg.leg, iris: RgtCfg.iris,
    shine: '#ffd8d0',
};
const C_RGT_GOLD = {
    shell: RgtCfg.gold, shellMid: RgtCfg.goldMid, shellDark: RgtCfg.goldDark,
    spot: RgtCfg.goldSpot, seam: RgtCfg.goldSeam, head: RgtCfg.head, leg: RgtCfg.leg, iris: RgtCfg.iris,
    shine: RgtCfg.goldShine,
};
const C_RGT_ANT = {
    shell: RgtCfg.antBody, shellMid: RgtCfg.antMid, shellDark: RgtCfg.antDark,
    spot: RgtCfg.antDark, seam: RgtCfg.antDark, head: RgtCfg.antHead, leg: RgtCfg.antDark,
    iris: '#efe4d2', shine: RgtCfg.antShine, jaw: RgtCfg.antJaw,
};
const C_RGT_BOSS = {
    shell: RgtCfg.bark, shellMid: RgtCfg.barkMid, shellDark: RgtCfg.barkDark,
    seam: RgtCfg.barkInk, head: RgtCfg.beetleHead, leg: RgtCfg.legBrown, legFar: RgtCfg.legFar,
    plate: RgtCfg.plate, jaw: RgtCfg.jaw, jawDark: RgtCfg.jawDark, iris: RgtCfg.amber,
    shine: '#d8a068', ink: RgtCfg.barkInk,
};

const RgtArt = {
    // Schaden an Mark über die Engine (Wackeln, Ton, roter Rand); ohne Engine direkt.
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

    // Begleiter treffen: nie verschwinden lassen, ein tödlicher Treffer haut nur um.
    hitCompanion(c, amount) {
        if (c.hp - amount <= 0) c.knockOut(7);
        else c.takeDamage(amount);
        this.burst(c.x + (c.w || 20) / 2, c.y + (c.h || 20) / 2, [RgtCfg.barkMid, '#ffffff'], 9, 130, 0.42, { kind: 'star' });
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

    // Nächster Ziel-Punkt (Mark oder ein Freund)
    nearTarget(player, x, y, maxD) {
        let best = null;
        for (const t of this.targets(player)) {
            const d = Math.hypot(t.x - x, t.y - y);
            if (d > maxD) continue;
            if (!best || d < best.d) best = { t, d };
        }
        return best;
    },

    // Angesagte Kreisfläche: trifft Mark und die Freunde innerhalb von R, jeder höchstens einmal.
    // Der Kreis ist genau der Trefferbereich – die Zangen und die Kiefer reichen bis an ihn heran.
    areaHit(x, y, R, amount, force, hit, world) {
        const player = typeof Game !== 'undefined' ? Game.player : null;
        let getroffen = 0;
        for (const t of this.targets(player)) {
            if (hit && hit.indexOf(t.ref) >= 0) continue;
            if (t.ref.dead || t.ref.koTimer > 0) continue;
            if (Math.hypot(t.x - x, t.y - y) > R + Math.max(t.w, t.h) / 2) continue;
            if (hit) hit.push(t.ref);
            getroffen++;
            const weg = Math.atan2(t.y - y, t.x - x);
            if (t.isPlayer) this.hurt(t.ref, amount, weg, force);
            else this.hitCompanion(t.ref, amount);
        }
        return getroffen;
    },

    // Die rollende Kugel bzw. der rennende König trifft, wer sie berührt
    // (Trefferliste leeren = nach dem Abprallen erneut möglich).
    bodyTouch(e, player, R, amount, force, hit) {
        const cx = e.centerX(), cy = e.centerY();
        let n = 0;
        for (const t of this.targets(player)) {
            if (hit && hit.indexOf(t.ref) >= 0) continue;
            if (t.ref.dead || t.ref.koTimer > 0) continue;
            if (Math.hypot(t.x - cx, t.y - cy) > R + Math.max(t.w, t.h) / 2) continue;
            if (hit) hit.push(t.ref);
            n++;
            const weg = Math.atan2(t.y - cy, t.x - cx);
            if (t.isPlayer) this.hurt(t.ref, amount, weg, force);
            else this.hitCompanion(t.ref, amount);
            this.burst(t.x, t.y, [RgtCfg.crumb, '#ffffff', Art.light(e.fxColor || RgtCfg.shell, 0.4)], 10, 160, 0.42, { kind: 'star' });
        }
        return n;
    },

    // Berührt die Figur gerade eine Wand? (zwei Pixel Luft, weil die Kollision sie davor stehen lässt)
    touchingWall(e, world) {
        if (!world || !world.collideRect) return true;
        return world.collideRect({ x: e.x - 2, y: e.y - 2, w: e.w + 4, h: e.h + 4 }).length > 0;
    },

    // Wandabprall: Richtung spiegeln, kurz Schonzeit gegen Doppelzählen, Erdkrümel und Sterne.
    bounce(e, blockX, blockY, world) {
        const wand = blockX || blockY || this.touchingWall(e, world);
        if (blockX || !blockY) e.dir.x = -e.dir.x;
        if (blockY || !blockX) e.dir.y = -e.dir.y;
        const a = Math.atan2(e.dir.y, e.dir.x) + randRange(-0.28, 0.28);
        e.dir.x = Math.cos(a);
        e.dir.y = Math.sin(a);
        e.bounceCool = e.isBoss ? 0.22 : 0.16;
        if (e.rollHit) e.rollHit.length = 0;
        if (e.runHit) e.runHit.length = 0;
        e._moveWithCollision(e.dir.x * 5, e.dir.y * 5, world);
        if (!wand) return false;
        const cx = e.centerX(), cy = e.centerY();
        this.shake(e.isBoss ? 8.5 : 3.4, e.isBoss ? 0.28 : 0.14);
        this.burst(cx, cy, [RgtCfg.crumb, '#e8d4b0', '#ffffff'], e.isBoss ? 16 : 8, e.isBoss ? 200 : 130, 0.46,
            { kind: 'smoke', size: e.isBoss ? 6 : 4 });
        this.burst(cx, cy, ['#ffe35a', '#ffffff'], e.isBoss ? 10 : 5, 135, 0.4, { kind: 'star' });
        this.ring(cx, cy, RgtCfg.crumb, e.isBoss ? 56 : 26, 0.24, e.isBoss ? 4.8 : 3);
        return true;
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

    // Erdkrümel und Grussplitter unter den Beinen
    crumbFx(x, y) {
        this.burst(x, y, [RgtCfg.crumb, '#e8d4b0', '#ffffff'], 5, 100, 0.32, { kind: 'smoke', size: 4 });
    },

    // Tautropfen spritzen (Schnapp, Biss, Abpraller)
    dewFx(x, y, n) {
        this.burst(x, y, [RgtCfg.dew, '#ffffff', '#9fe8ff'], n || 7, 140, 0.36, { kind: 'spark' });
    },

    // ── Marienkäfer-Geometrie: Fußpunkt (0, 0), Kuppel-Mittelpunkt (0, by) ──
    // ball = 0..1 rollt die Kuppel zur Kugel zusammen (die Kugel berührt den Boden).
    geomKaefer(ball, bob) {
        const ry = 10.4 + 2.4 * ball;
        return { rx: 13.2 - 0.8 * ball, ry, by: -11.6 - 1.6 * ball - (bob || 0) };
    },

    // Marienkäfer von der Seite, Kopf vorn rechts: rotes (goldenes) Flügeldeckpaar mit sechs Punkten,
    // schwarzer Kopf mit einer Schnauze, zwei Fühlern und einem Auge, sechs kurze Beine.
    // p = { c, lw, t, bob, ball, spin, mood('calm'|'angry'|'open'|'tired'|'dead'), look, feet:[3 Hebungen] }
    ladybug(ctx, p) {
        const c = p.c, t = p.t, lw = p.lw;
        const ball = clamp(p.ball || 0, 0, 1);
        const out = 1 - ball;
        const g = this.geomKaefer(ball, p.bob);
        const rx = g.rx, ry = g.ry, by = g.by;
        const mood = p.mood, look = p.look || { x: 0, y: 0 };
        const feet = p.feet || [0, 0, 0];
        ctx.save();
        if (p.spin) {
            ctx.translate(0, by);
            ctx.rotate(p.spin);
            ctx.translate(0, -by);
        }
        // sechs Beine – in der Kugel eingezogen
        if (out > 0.04) {
            for (let i = 0; i < 3; i++) {
                const ax = -8.5 + i * 8;
                const lift = (feet[i] || 0) * out;
                Art.limb(ctx, ax, by + ry * 0.45, ax - 3.6, -1.6 - lift, 1.9 * out + 0.5, c.leg, { lineWidth: lw * 0.7 });
                Art.limb(ctx, ax, by + ry * 0.45, ax + 2.6, -1.3 - lift * 0.7, 1.7 * out + 0.5, c.leg, { lineWidth: lw * 0.7 });
            }
        }
        // Kopf vorn rechts (unter den Flügeldecken)
        const hr = 5.4 * (0.3 + 0.7 * out);
        const hx = rx * 0.9, hy = by - ry * 0.05;
        if (out > 0.04) {
            const w = Math.sin(t * 3.4) * 0.7 * out;
            Art.limb(ctx, hx, hy - hr * 0.5, hx + 4.6 + w, hy - hr * 2.5, 1.3, c.head, { lineWidth: lw * 0.6 });
            Art.limb(ctx, hx - 1.4, hy - hr * 0.6, hx + 0.4 - w, hy - hr * 2.8, 1.3, c.head, { lineWidth: lw * 0.6 });
            Art.body(ctx, hx, hy, hr, hr * 0.94, c.head, { lineWidth: lw, highlight: false });
        }
        // Flügeldecken
        Art.body(ctx, 0, by, rx, ry, c.shell, { glossy: true, lineWidth: lw });
        // Naht der Flügeldecken
        if (out > 0.04) Art.limb(ctx, 0, by - ry * 0.9, 0, by + ry * 0.9, 1.4, c.seam, { lineWidth: lw * 0.5 });
        // sechs Punkte (beim Schlüsselträger blau)
        ctx.fillStyle = c.spot;
        for (const q of RgtSPOTS) {
            ctx.beginPath();
            ctx.ellipse(q[0] * rx, by + q[1] * ry, 2.5, 2.2, 0, 0, TAU);
            ctx.fill();
        }
        // Auge und Schnauze
        if (out > 0.04) {
            const ex = hx + hr * 0.34, ey = hy - hr * 0.2;
            if (mood === 'dead') {
                LateWorldArt.xEyes(ctx, ex, ey, hr * 0.44, 0);
            } else {
                Art.eye(ctx, ex, ey, hr * 0.46, look, {
                    iris: c.iris, angry: mood === 'angry' || mood === 'open' ? 1 : 0,
                    open: mood === 'tired' ? 0.55 : 1,
                });
            }
            Art.mouth(ctx, hx + hr * 0.75, hy + hr * 0.5, hr * 0.7, mood === 'open' ? 'open' : 'smile', { color: '#efe4d2' });
        }
        ctx.restore();
    },

    // Ameise von der Seite, Kopf vorn rechts: Stielchenbauch, Brust, Kopf mit zwei großen Kiefernzangen,
    // sechs Beine, zwei fühlende Fühler. jaws = 0..1: wie weit die Kiefer offen stehen.
    // p = { c, lw, t, bob, jaws, mood, look, feet:[3 Hebungen] }
    ant(ctx, p) {
        const c = p.c, t = p.t, lw = p.lw;
        const by = -12.4 - (p.bob || 0);
        const mood = p.mood, look = p.look || { x: 0, y: 0 };
        const jaws = clamp(p.jaws || 0, 0, 1);
        const feet = p.feet || [0, 0, 0];
        // sechs Beine an der Brust
        for (let i = 0; i < 3; i++) {
            const ax = -3.5 + i * 4.6;
            const lift = feet[i] || 0;
            Art.limb(ctx, ax, by, ax - 5.2, -1.6 - lift, 1.7, c.leg, { lineWidth: lw * 0.7 });
            Art.limb(ctx, ax, by, ax + 4.4, -1.3 - lift * 0.8, 1.7, c.leg, { lineWidth: lw * 0.7 });
        }
        // BAUCH (hinten, glänzend) – Ameisen heben ihn leicht
        const gy = by - 1.6 - Math.sin(t * 2.2) * 0.5;
        Art.body(ctx, -11.6, gy, 8.4, 6.9, c.shell, { glossy: true, lineWidth: lw, rot: -0.14 });
        Art.shine(ctx, -14.2, gy - 3.4, 2.6, 1.4, -0.5, 0.5);
        // Stielchen und Brust
        Art.limb(ctx, -4.6, gy + 0.6, -1.6, by - 1.2, 2.6, c.shellMid, { lineWidth: lw * 0.8 });
        Art.body(ctx, 1.4, by - 1.4, 5.2, 4.6, c.shell, { glossy: true, lineWidth: lw, rot: -0.18 });
        // KOPF vorn rechts
        const hx = 10.4, hy = by - 2.4;
        const w = Math.sin(t * 4.1) * 0.8;
        Art.limb(ctx, hx + 1, hy - 4.2, hx + 6.2 + w, hy - 10.4, 1.3, c.leg, { lineWidth: lw * 0.6 });
        Art.limb(ctx, hx - 1.2, hy - 4.4, hx + 2.4 - w, hy - 11.2, 1.3, c.leg, { lineWidth: lw * 0.6 });
        Art.body(ctx, hx, hy, 6.2, 5.6, c.head, { glossy: true, lineWidth: lw, rot: 0.16 });
        // zwei Kiefer: holen auf (jaws) und schnappen zu
        const open = 0.1 + 0.55 * jaws;
        for (const sg of [-1, 1]) {
            ctx.save();
            ctx.translate(hx + 4.6, hy + 1.2);
            ctx.rotate(sg * open);
            Art.shape(ctx, cc => {
                cc.moveTo(0, -1.3);
                cc.quadraticCurveTo(4.4, -1.8, 7.2, 0.9);
                cc.quadraticCurveTo(4.6, 0.5, 3.1, 1.9);
                cc.quadraticCurveTo(1.4, 1.9, 0, 1.3);
                cc.closePath();
            }, { x: 0, y: -1.8, w: 7.2, h: 3.7 }, c.jaw || RgtCfg.antJaw, { lineWidth: lw * 0.7 });
            ctx.restore();
        }
        // Auge
        if (mood === 'dead') LateWorldArt.xEyes(ctx, hx + 1.4, hy - 1.2, 2.3, 0);
        else Art.eye(ctx, hx + 1.4, hy - 1.2, 2.9, look, {
            iris: c.iris, irisSize: 0.7, angry: mood === 'angry' || mood === 'open' ? 1 : 0,
            open: mood === 'tired' ? 0.55 : 1,
        });
    },

    // Zangenkönig: Riesen-Hirschkäfer, Fußpunkt (0, 0), Kopf vorn rechts.
    // p = { c, lw, t, bob, jaws(0..1 offen), dip(0..1 Kopf gesenkt), mood, look, feet:[3 Hebungen], crown }
    stag(ctx, p) {
        const c = p.c, t = p.t, lw = p.lw;
        const by = -46 - (p.bob || 0);
        const mood = p.mood, look = p.look || { x: 0, y: 0 };
        const jaws = clamp(p.jaws || 0, 0, 1);
        const dip = clamp(p.dip || 0, 0, 1);
        const feet = p.feet || [0, 0, 0];
        // hintere Beine (liegen hinter dem Körper, etwas dunkler)
        for (let i = 0; i < 3; i++) {
            const ax = -26 + i * 18;
            this._stagLeg(ctx, ax + 4, by + 8, -3.5, (feet[i] || 0) * 0.5, c.legFar, lw);
        }
        // hintere Beine der nahen Seite
        for (let i = 0; i < 3; i++) {
            const ax = -30 + i * 18;
            this._stagLeg(ctx, ax, by + 12, 0, feet[i] || 0, c.leg, lw);
        }
        // Flügeldecken
        Art.body(ctx, -16, by, 34, 25, c.shell, { glossy: true, lineWidth: lw });
        // Naht der Flügeldecken (vom Hinterteil nach vorn) und Glanz
        Art.limb(ctx, -48, by + 2, 14, by - 4, 2.4, c.seam, { lineWidth: lw * 0.6 });
        Art.shine(ctx, -28, by - 13, 12, 4.6, -0.24, 0.36);
        // Halsschild
        Art.body(ctx, 12, by - 2 + dip * 5, 15, 13, c.plate, { glossy: true, lineWidth: lw });
        Art.shine(ctx, 6, by - 9 + dip * 5, 5.6, 2.4, -0.3, 0.32);
        // kleiner Höcker auf dem Halsschild (typisch Hirschkäfer)
        Art.body(ctx, 18, by - 9 + dip * 7, 5, 3.6, c.jaw, { glossy: true, lineWidth: lw * 0.8 });
        // ── Kopf mit den großen Zangen (senkt sich beim Schnappen) ──
        ctx.save();
        ctx.translate(26, by - 3 + dip * 16);
        ctx.rotate(dip * 0.34);
        const open = 0.1 + 0.52 * jaws;
        for (const sg of [-1, 1]) {
            ctx.save();
            ctx.rotate(sg * open);
            Art.shape(ctx, cc => {
                cc.moveTo(0, -3.4);
                cc.quadraticCurveTo(18, -5.2, 34, -0.6);
                cc.lineTo(28, 0.6);
                cc.quadraticCurveTo(16, -1.4, 2, 3.2);
                cc.closePath();
                // die inneren Zähnchen
                cc.moveTo(12, -2.6);
                cc.lineTo(14.5, 2.6);
                cc.lineTo(17, -2.4);
                cc.closePath();
                cc.moveTo(23, -2.4);
                cc.lineTo(25, 1.6);
                cc.lineTo(27, -2.2);
                cc.closePath();
            }, { x: 0, y: -5.2, w: 34, h: 8.4 }, c.jaw, { lineWidth: lw * 0.9 });
            ctx.restore();
        }
        Art.body(ctx, 0, 0, 12.6, 10.6, c.head, { glossy: true, lineWidth: lw });
        Art.shine(ctx, -4, -5.4, 4.4, 2, -0.4, 0.3);
        // Auge
        if (mood === 'dead') LateWorldArt.xEyes(ctx, 3.4, -2.4, 4, 0);
        else {
            Art.eye(ctx, 3.4, -2.4, 4.6, look, {
                iris: mood === 'rage' ? '#ff4a2a' : c.iris, angry: 1, brow: c.ink,
                open: mood === 'tired' ? 0.5 : 1,
            });
        }
        ctx.restore();
        // ── die kleine Krone (bleibt aufrecht stehen, auch wenn der Kopf senkt) ──
        if (p.crown !== false) this.crown(ctx, 8, by - 14 + dip * 4, 1, p.crownGlow || 0, t);
    },

    // Ein Käferbein: Hüfte -> Knie -> Fuß (Knie deutlich über dem Körperansatz)
    _stagLeg(ctx, x, y, footDx, lift, color, lw) {
        const kneeY = y + 9;
        const footY = -1.2 - lift;
        Art.limb(ctx, x, y, x - 6, kneeY, 4.4, color, { lineWidth: lw * 1.2 });
        Art.limb(ctx, x - 6, kneeY, x + footDx, footY, 3.2, color, { lineWidth: lw });
    },

    // Kleine goldene Krone mit drei Zacken und Funkeln
    crown(ctx, x, y, s, leuchten, t) {
        if (leuchten > 0) Art.glow(ctx, x, y - 6 * s, 18 * s, RgtCfg.crown, 0.3 * leuchten);
        Art.shape(ctx, cc => {
            cc.moveTo(x - 11 * s, y);
            cc.lineTo(x - 8.5 * s, y - 12 * s);
            cc.lineTo(x - 4 * s, y - 4 * s);
            cc.lineTo(x, y - 15 * s);
            cc.lineTo(x + 4 * s, y - 4 * s);
            cc.lineTo(x + 8.5 * s, y - 12 * s);
            cc.lineTo(x + 11 * s, y);
            cc.closePath();
        }, { x: x - 11 * s, y: y - 15 * s, w: 22 * s, h: 15 * s }, RgtCfg.crown, {
            lineWidth: Math.max(1, 2 * s), outline: RgtCfg.crownInk, linear: true,
        });
        ctx.fillStyle = RgtCfg.crownMid;
        ctx.beginPath();
        ctx.roundRect(x - 11 * s, y - 2 * s, 22 * s, 4.4 * s, 2 * s);
        ctx.fill();
        ctx.strokeStyle = RgtCfg.crownInk;
        ctx.lineWidth = Math.max(0.9, 1.6 * s);
        ctx.stroke();
        Art.sparkle(ctx, x + 9 * s, y - 13 * s, 2.6 + Math.sin(t * 4) * 0.8, '#fff6c8', 0.5 + 0.4 * Math.sin(t * 3.4));
    },
};

// Punkte auf den Flügeldecken (Anteile von rx/ry, Mittelpunkt der Kuppel ist (0, by))
const RgtSPOTS = [[-0.52, -0.42], [-0.44, 0.36], [0.44, -0.48], [0.38, 0.34], [-0.1, -0.78], [0.12, 0.72]];

// ══════════════════════════════════════════
// ── Marienkäfer (Schlüsselträger: goldene Flügeldecken, blaue Punkte) ──
// ══════════════════════════════════════════

// Rollt sich ein, sobald er Mark sieht: kurzes Zittern und die rote Bahn am Boden als Vorwarnung,
//   dann rast die Kugel geradeaus los und prallt von den Wänden ab. Erwischt sie jemanden, tut das weh.
class RgtKaefer extends Enemy {
    constructor(x, y) {
        super(x, y, 30, 26);
        this.hp = 8;
        this.maxHp = 8;
        this.speed = randRange(44, 54);
        this.damage = 1;
        this.contactDamage = true;
        this.phasesThroughWalls = false;        // rollt über den Erdboden
        this.flying = false;
        this.color = RgtCfg.shell;
        this.fxColor = RgtCfg.shellMid;
        this.glowColor = null;
        this.seed = Math.random() * 10;
        this.detectionRange = 230;
        this.face = Math.random() < 0.5 ? 1 : -1;
        this.look = { x: 0, y: 0.2 };
        this.state = 'idle';
        this.stateT = 0;
        this.stateDur = 0;
        this.cool = randRange(0.9, 2.0);
        this.step = Math.random() * 6;
        this.moving = false;
        this.gold = false;                      // goldenes Flügeldeckpaar (Schlüsselträger)
        this.dir = { x: 1, y: 0 };              // Rollrichtung
        this.spin = 0;
        this.rollLen = 120;
        this.bounceCool = 0;
        this.rollHit = [];
        this._engaged = false;
    }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    _colors() { return this.gold ? C_RGT_GOLD : C_RGT_KAEFER; }

    // Wie stark ist die Kugel schon? (einrollen im Ansatz, aufrollen danach)
    _ballK() {
        const st = this.state;
        if (st === 'roll') return 1;
        if (st === 'curlWind') return this._k();
        if (st === 'uncurl') return clamp(this.stateT / (this.stateDur || 0.3), 0, 1);
        return 0;
    }

    update(dt, world, player, enemies, projectiles) {
        this.baseUpdate(dt, world);
        if (this.dead) return;
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        this.moving = false;
        if (this.bounceCool > 0) this.bounceCool = Math.max(0, this.bounceCool - dt);
        // Die Kugel trifft selbst – als rollende Kugel berührt sie nicht zusätzlich
        this.contactDamage = this.state !== 'roll';
        if (this.state !== 'roll' && this.state !== 'curlWind') {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 7);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 7);
            if (Math.abs(dx) > 6) this.face = dx > 0 ? 1 : -1;
        }
        if (!this._engaged && !player.dead && dist < this.detectionRange && this.state === 'idle') {
            this._engaged = true;
            this._set('threat', 0.6);            // Drohgebärde: stellt die Fühler auf
            return;
        }
        this.stateT -= dt;
        switch (this.state) {
            case 'threat':
                if (this.stateT <= 0) this._set('walk', 0);
                break;
            case 'curlWind':
                if (this.stateT <= 0) {
                    this.rollHit = [];
                    this._set('roll', this.gold ? 2.5 : 2.1);
                }
                break;
            case 'roll': this._roll(dt, world, player); break;
            case 'uncurl':
                if (this.stateT <= 0) {
                    this.cool = this.gold ? randRange(0.8, 1.3) : randRange(1.1, 1.8);
                    this._set('walk', 0);
                }
                break;
            default: this._walk(dt, world, player, dist, dx, dy);
        }
    }

    // ── Ansatz: anlaufen, dann die Rolle zeigen ──
    _walk(dt, world, player, dist, dx, dy) {
        this.step += dt * 2.4;
        if (player.dead) {
            this._moveWithCollision(Math.sin(this.step) * this.speed * 0.25 * dt, Math.cos(this.step * 0.7) * this.speed * 0.25 * dt, world);
            return;
        }
        this.cool -= dt;
        let vx = 0, vy = 0;
        if (dist > 84) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 78) { vx = -dx / dist; vy = -dy / dist; }
        if (vx || vy) {
            Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
            this.moving = true;
            this.step = this.step * 0.4 + dt * 8.2;
            if (Math.random() < dt * 3) RgtArt.crumbFx(this.centerX() - vx * 12, this.y + this.h - 2);
        }
        if (this.cool > 0) return;
        if (dist > 74 && this._startRoll(world, dx, dy)) return;
        this.cool = 0.45;
    }

    // Einrollen: erst zittern und die Bahn zeigen, dann geradeaus und von den Wänden abprallen
    _startRoll(world, dx, dy) {
        const d = Math.hypot(dx, dy) || 1;
        const nx = dx / d, ny = dy / d;
        const bahn = Kit915.laneLength(this, nx, ny, world, 240);
        if (bahn < 90) return false;             // zu wenig Platz: die Rolle haette keine sichtbare Bahn
        this.dir.x = nx;
        this.dir.y = ny;
        if (Math.abs(this.dir.x) > 0.25) this.face = this.dir.x > 0 ? 1 : -1;
        this.rollLen = bahn;
        this.spin = 0;
        this.rollHit = [];
        this._set('curlWind', this.gold ? 0.46 : 0.56);
        return true;
    }

    _roll(dt, world, player) {
        this.moving = true;
        const sp = this.gold ? 246 : 208;
        const ddx = this.dir.x * sp * dt, ddy = this.dir.y * sp * dt;
        const x0 = this.x, y0 = this.y;
        this._moveWithCollision(ddx, 0, world);
        const blockX = Math.abs(this.x - x0) < Math.abs(ddx) * 0.5;
        const y1 = this.y;
        this._moveWithCollision(0, ddy, world);
        const blockY = Math.abs(this.y - y1) < Math.abs(ddy) * 0.5;
        const moved = Math.hypot(this.x - x0, this.y - y0);
        this.spin += (moved / 14) * (this.dir.x >= 0 ? 1 : -1);
        if (this.bounceCool <= 0 && moved < Math.hypot(ddx, ddy) * 0.55) RgtArt.bounce(this, blockX, blockY, world);
        RgtArt.bodyTouch(this, player, 17, this.damage, 210, this.rollHit);
        if (Math.random() < dt * 12) RgtArt.crumbFx(this.centerX() - this.dir.x * 14, this.y + this.h - 2);
        if (this.stateT <= 0) this._set('uncurl', 0.28);
    }

    // Ansagen am Boden (unter allen Figuren): die Rollbahn – sie ist der Weg der Kugel
    drawUnder(ctx, camera) {
        if (this.dead) return;
        const st = this.state, k = this._k();
        if (st !== 'curlWind' && st !== 'roll') return;
        const c = camera.worldToScreen(this.centerX(), this.centerY());
        const a = Math.atan2(this.dir.y, this.dir.x);
        if (st === 'curlWind') {
            LateWorldArt.lane(ctx, c.x, c.y, a, this.rollLen, 26, k, RgtCfg.warn);
            LateWorldArt.chevrons(ctx, c.x, c.y, a, k, RgtCfg.warn);
            return;
        }
        LateWorldArt.lane(ctx, c.x, c.y, a, Math.min(this.rollLen, 92), 26, 1, RgtCfg.warn);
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
        if (this.isKeyGhost) LateWorldArt.keyBadge(ctx, cx, pos.y - 14 + Math.sin(Art.time * 3 + this.seed) * 2);
    }

    _body(ctx, dead) {
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const c = this._colors();
        const k = this._k();
        const ball = dead ? 0 : this._ballK();
        const tired = !dead && this.hp <= this.maxHp / 2;
        const threat = st === 'threat' ? 1 : 0;
        const wind = st === 'curlWind' ? k : 0;
        const walk = this.moving && !dead && ball < 0.5 ? Math.sin(this.step * 2) : 0;
        const bob = dead ? -1 : (this.moving ? Math.abs(walk) * 1.0 : Math.sin(t * 2.1) * 0.5) + wind * 1.1;
        const squ = dead ? 0 : (this.moving ? Math.abs(walk) * 0.03 : Math.sin(t * 2.1) * 0.012) + wind * 0.02;
        const feet = [
            Math.max(0, Math.sin(this.step * 2)) * 1.9,
            Math.max(0, Math.sin(this.step * 2 + 2.1)) * 1.9,
            Math.max(0, Math.sin(this.step * 2 + 1.05)) * 1.9,
        ];
        ctx.save();
        Kit915.scaleAt(ctx, 0, 0, 1 + squ, 1 - squ);
        if (st === 'curlWind') ctx.translate(Math.sin(t * 54) * 1.4, 0);       // Vorwarnung: er zittert
        ctx.scale(this.face, 1);
        if (this.isKeyGhost && !dead) {
            Art.glow(ctx, 0, -13, 28, RgtCfg.gold, 0.3 + 0.12 * Math.sin(t * 3));
            for (let i = 0; i < 3; i++) {                                        // Glitzern auf dem goldenen Panzer
                const a = t * 1.7 + (i * TAU) / 3;
                Art.sparkle(ctx, Math.cos(a) * 10, -13 + Math.sin(a) * 8,
                    2.3 + Math.sin(t * 5 + i) * 0.9, '#fff6c8', 0.5 + 0.45 * Math.sin(t * 4.5 + i * 2));
            }
        }
        const mood = dead ? 'dead' : (threat || wind) ? 'open' : tired ? 'tired' : 'angry';
        RgtArt.ladybug(ctx, {
            c, lw: 1.25, t, bob, ball, mood, feet,
            spin: this.spin * ball,
            look: { x: this.look.x * this.face, y: this.look.y },
        });
        ctx.restore();
        if (threat && !dead) Art.text(ctx, '!', 0, RgtArt.geomKaefer(0, bob).by - 26, { size: 13, color: '#ffffff' });
    }
}

// ══════════════════════════════════════════
// ── Ameise – läuft schnell heran und beißt ──
// ══════════════════════════════════════════

// Läuft hurtig an und beißt: die Kiefer reißen sichtbar auf, der rote Kreis am Boden zeigt genau die
//   Stelle, in die sie hineinbeißt. Danach kurze Verschnaufpause.
class RgtAmeise extends Enemy {
    constructor(x, y) {
        super(x, y, 30, 24);
        this.hp = 6;
        this.maxHp = 6;
        this.speed = randRange(58, 70);
        this.damage = 1;
        this.contactDamage = true;
        this.phasesThroughWalls = false;        // läuft am Erdboden
        this.flying = false;
        this.color = RgtCfg.antBody;
        this.fxColor = RgtCfg.antMid;
        this.glowColor = null;
        this.seed = Math.random() * 10;
        this.detectionRange = 260;
        this.face = Math.random() < 0.5 ? 1 : -1;
        this.look = { x: 0, y: 0.2 };
        this.state = 'idle';
        this.stateT = 0;
        this.stateDur = 0;
        this.cool = randRange(0.7, 1.8);
        this.step = Math.random() * 6;
        this.moving = false;
        this.biteR = 19;
        this.aim = null;
        this.biteHit = [];
        this._engaged = false;
    }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    update(dt, world, player, enemies, projectiles) {
        this.baseUpdate(dt, world);
        if (this.dead) return;
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        this.moving = false;
        if (this.state !== 'bite' && this.state !== 'biteWind') {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 9);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 9);
            if (Math.abs(dx) > 5) this.face = dx > 0 ? 1 : -1;
        }
        if (!this._engaged && !player.dead && dist < this.detectionRange && this.state === 'idle') {
            this._engaged = true;
            this._set('threat', 0.5);            // Drohgebärde: Bauch hoch, Kiefer auf
            return;
        }
        this.stateT -= dt;
        switch (this.state) {
            case 'threat':
                if (this.stateT <= 0) this._set('walk', 0);
                break;
            case 'biteWind':
                if (this.stateT <= 0) {
                    this._bite(world);
                    this._set('bite', 0.16);
                }
                break;
            case 'bite':
                if (this.stateT <= 0) {
                    this.cool = randRange(0.9, 1.6);
                    this._set('walk', 0);
                }
                break;
            default: this._walk(dt, world, player, dist, dx, dy);
        }
    }

    _walk(dt, world, player, dist, dx, dy) {
        this.step += dt * 3.2;
        if (player.dead) {
            this._moveWithCollision(Math.sin(this.step * 0.8) * this.speed * 0.3 * dt, Math.cos(this.step * 0.6) * this.speed * 0.3 * dt, world);
            return;
        }
        this.cool -= dt;
        let vx = 0, vy = 0;
        if (dist > 44) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 20) { vx = -dx / dist; vy = -dy / dist; }
        if (vx || vy) {
            Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
            this.moving = true;
            this.step = this.step * 0.4 + dt * 11;
            if (Math.random() < dt * 3) RgtArt.crumbFx(this.centerX() - vx * 11, this.y + this.h - 2);
        }
        if (this.cool > 0) return;
        if (dist < 62) this._startBite(player);
        else this.cool = 0.4;
    }

    // Biss auf eine angesagte Kreisfläche – der Kreis ist genau der Trefferbereich der Kiefer
    _startBite(player) {
        const mx = this.centerX(), my = this.centerY();
        const near = RgtArt.nearTarget(player, mx, my, 74);
        this.aim = near ? { x: near.t.x, y: near.t.y } : { x: mx + this.face * 26, y: my };
        if (Math.abs(this.aim.x - mx) > 3) this.face = this.aim.x > mx ? 1 : -1;
        this.biteHit = [];
        this._set('biteWind', 0.42);
    }

    _bite(world) {
        const a = this.aim || { x: this.centerX() + this.face * 24, y: this.centerY() };
        RgtArt.areaHit(a.x, a.y, this.biteR, this.damage, 150, this.biteHit);
        RgtArt.shake(2.0, 0.09);
        RgtArt.dewFx(a.x, a.y, 6);
        RgtArt.ring(a.x, a.y, RgtCfg.antJaw, this.biteR, 0.2, 2.6);
        // kleiner Sprung in die angesagte Stelle hinein
        const dx = a.x - this.centerX(), dy = a.y - this.centerY();
        const d = Math.hypot(dx, dy) || 1;
        if (d > 12) Kit915.rush(this, (dx / d) * 9, (dy / d) * 9, world);
    }

    // Ansagen am Boden: der Bisskreis – er ist genau der Bereich, in den die Kiefer fahren
    drawUnder(ctx, camera) {
        if (this.dead) return;
        const st = this.state;
        if (st !== 'biteWind' && st !== 'bite') return;
        if (!this.aim) return;
        const p = camera.worldToScreen(this.aim.x, this.aim.y);
        LateWorldArt.warn(ctx, p.x, p.y, this.biteR, st === 'bite' ? 1 : this._k(), RgtCfg.warnBite);
    }

    draw(ctx, camera) {
        const pos = camera.worldToScreen(this.x, this.y);
        const cx = pos.x + this.w / 2;
        const foot = pos.y + this.h;
        ctx.save();
        if (this.dead) {
            if (LateWorldArt.deathPop(ctx, this, cx, foot - 11)) {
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

    _body(ctx, dead) {
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const k = this._k();
        const tired = !dead && this.hp <= this.maxHp / 2;
        const threat = st === 'threat' ? 1 : 0;
        const wind = st === 'biteWind' ? k : 0;
        const bite = st === 'bite';
        const walk = this.moving && !dead ? Math.sin(this.step * 2) : 0;
        const bob = dead ? -1 : (this.moving ? Math.abs(walk) * 1.1 : Math.sin(t * 2.6) * 0.5) + wind * 1.3 - (bite ? 0.8 : 0);
        const feet = [
            Math.max(0, Math.sin(this.step * 2)) * 2.2,
            Math.max(0, Math.sin(this.step * 2 + 2.1)) * 2.2,
            Math.max(0, Math.sin(this.step * 2 + 1.05)) * 2.2,
        ];
        ctx.save();
        Kit915.scaleAt(ctx, 0, 0, 1 + (dead ? 0 : Math.abs(walk) * 0.025), 1 - (dead ? 0 : Math.abs(walk) * 0.025));
        if (st === 'biteWind') ctx.translate(Math.sin(t * 44) * 1.1, 0);        // Vorwarnung: er zittert
        ctx.scale(this.face, 1);
        RgtArt.ant(ctx, {
            c: C_RGT_ANT, lw: 1.2, t, bob, feet,
            jaws: dead ? 0 : (bite ? 0 : Math.max(wind, threat * 0.7)),
            mood: dead ? 'dead' : (bite || wind || threat) ? 'open' : tired ? 'tired' : 'angry',
            look: { x: this.look.x * this.face, y: this.look.y },
        });
        ctx.restore();
    }
}

// ══════════════════════════════════════════
// ── Schlüsselträger: goldener Marienkäfer mit blauen Punkten ──
// ══════════════════════════════════════════

// Derselbe Käfer in Gold mit blauen Punkten: flinker, zäher, und die Rolle ist schneller und länger.
class RgtGoldkaefer extends RgtKaefer {
    constructor(x, y) {
        super(x, y);
        this.hp = 11;
        this.maxHp = 11;
        this.speed = randRange(62, 72);
        this.color = RgtCfg.gold;
        this.fxColor = RgtCfg.goldMid;
        this.gold = true;
        this.detectionRange = 260;
    }
}

// ══════════════════════════════════════════
// ── Boss: ZANGENKÖNIG (Endgegner Welt 75) ──
// ══════════════════════════════════════════

// Riesen-Hirschkäfer mit großen Zangen und kleiner Krone, 149 Leben vor der zentralen Hochrechnung,
//   bleibt im Boss-Raum (Blumenwiese). Ablauf Phase 1:
//   Drohen → Zangenschnapp (Kopf senkt sich, der angesagte Kreis vor dem Kopf ist der Trefferbereich) →
//   Sturmlauf (Warnlinie, rast quer durch den Raum, prallt an der Wand ab und ist kurz benommen) →
//   Verschnaufpause … Phase 2 (halbe Leben): schneller, der Sturmlauf kommt öfter.
// Schaden macht nur, was angesagt ist – contactDamage bleibt false.
class RgtZangenkoenig extends Enemy {
    constructor(x, y) {
        super(x, y, 96, 84);
        this.hp = 149;
        this.maxHp = 149;
        this.speed = 36;
        this.damage = 2;
        this.isBoss = true;
        this.contactDamage = false;              // Schaden macht nur, was angesagt ist
        this.phasesThroughWalls = false;
        this.shadow = { rx: 40, ry: 12.5, dy: 40, alpha: 0.32 };
        this.color = RgtCfg.bark;
        this.fxColor = RgtCfg.jaw;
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
        this.snapR = 36;                         // Radius des angesagten Schnappbereichs
        this.snapReach = 46;                     // wie weit vorn der Bereich mittig sitzt
        this.runR = 32;                          // Trefferabstand des Sturmlaufs
        this.aim = null;
        this.hitOnce = [];
        this.dir = { x: 1, y: 0 };
        this.runLen = 220;
        this.bounceCool = 0;
        this.runHit = [];
    }

    static room(world) { return RgtArt.room(world); }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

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
            RgtArt.burst(mx, my - 30, [RgtCfg.jaw, '#ffffff', RgtCfg.crown], 24, 205, 0.7, { kind: 'star' });
            RgtArt.ring(mx, my, RgtCfg.crown, 112, 0.6, 6);
            RgtArt.shake(8, 0.45);
        }
        if (this.bounceCool > 0) this.bounceCool = Math.max(0, this.bounceCool - dt);
        const still = this.state === 'intro' || this.state === 'dizzy';
        if (!still && this.state !== 'run' && this.state !== 'chargeWind' && this.state !== 'bounce') {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 6);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 6);
            if (Math.abs(dx) > 12) this.face = dx > 0 ? 1 : -1;
        }
        this.stateT -= dt;
        switch (this.state) {
            case 'intro':
                if (this.stateT <= 0) this._set('walk', 0);
                break;
            case 'walk': this._walk(dt, world, player, dist, dx, dy); break;
            case 'snapWind':
                if (this.stateT <= 0) {
                    this._snap(world);
                    this._set('snap', 0.24);
                }
                break;
            case 'snap':
                if (this.stateT <= 0) this._afterBig();
                break;
            case 'chargeWind':
                if (this.stateT <= 0) {
                    this.runHit = [];
                    this._set('run', 3.4);
                }
                break;
            case 'run': this._run(dt, world, player); break;
            case 'bounce':
                // er prallt ab und taumelt – gleich darauf ist er benommen
                if (this.stateT <= 0) {
                    this._set('dizzy', this.phase === 2 ? 1.5 : 1.9);
                    RgtArt.burst(this.centerX(), this.y + 10, ['#ffe35a', '#ffffff'], 12, 110, 0.5, { kind: 'star' });
                }
                break;
            case 'dizzy':
                if (this.stateT <= 0) {
                    this.cool = this.phase === 2 ? 0.45 : 0.8;
                    this._set('walk', 0);
                }
                break;
            default:                                        // pant
                if (this.stateT <= 0) this._set('walk', 0);
        }
        RgtArt.clampToRoom(this, world);
    }

    // ── Bewegung im Raum, dann der nächste große Angriff ──
    _walk(dt, world, player, dist, dx, dy) {
        this.moving = !player.dead;
        if (player.dead) { this.step += dt * 1.8; return; }
        this.step += dt * 4.6;
        let vx = 0, vy = 0;
        if (dist > 118) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 66) { vx = -dx / dist; vy = -dy / dist; }
        else { vx = (-dy / dist) * (this.seed > 5 ? 1 : -1); vy = (dx / dist) * (this.seed > 5 ? 1 : -1); }
        Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
        if (this.moving && Math.random() < dt * 5) RgtArt.crumbFx(this.centerX() - vx * 30, this.y + this.h - 3);
        this.cool -= dt;
        if (this.cool > 0) return;
        const cyc = this.phase === 2 ? RgtZangenkoenig.CYCLE2 : RgtZangenkoenig.CYCLE1;
        let what = cyc[this.seq % cyc.length];
        this.seq++;
        if (what === 'snap' && dist > 150) what = 'run';       // die Zangen reichen nur bis dorthin
        if (what === 'snap') this._startSnap(player);
        else if (what === 'run') this._startRun(world, player, dx, dy);
        else this.cool = this.phase === 2 ? 0.45 : 0.9;         // bewusste Verschnaufpause
    }

    // ── a) Zangenschnapp: der angesagte Bereich liegt genau vor seinem Kopf ──
    _startSnap(player) {
        const mx = this.centerX(), my = this.centerY();
        const near = RgtArt.nearTarget(player, mx, my, 150);
        let dx = this.face, dy = 0;
        if (near) {
            dx = near.t.x - mx;
            dy = near.t.y - my;
        }
        const d = Math.hypot(dx, dy) || 1;
        const reach = Math.min(this.snapReach, d);
        this.aim = { x: mx + (dx / d) * reach, y: my + (dy / d) * reach + 10 };
        if (Math.abs(this.aim.x - mx) > 4) this.face = this.aim.x > mx ? 1 : -1;
        this.hitOnce = [];
        this._set('snapWind', this.phase === 2 ? 0.56 : 0.74);
    }

    // Die Zangen fahren genau in den angesagten Kreis – Schritt für Schritt reicht er bis an ihn heran.
    _snap(world) {
        const a = this.aim;
        if (!a) return;
        RgtArt.areaHit(a.x, a.y, this.snapR, this.damage, 240, this.hitOnce, world);
        RgtArt.shake(6.6, 0.24);
        RgtArt.ring(a.x, a.y, RgtCfg.jaw, this.snapR, 0.3, 5.4);
        RgtArt.burst(a.x, a.y, [RgtCfg.jaw, '#ffffff', RgtCfg.crumb], 15, 185, 0.45, { kind: 'star' });
        RgtArt.dewFx(a.x, a.y, 9);
        RgtArt.crumbFx(a.x, a.y + 8);
    }

    // ── b) Sturmlauf: Warnlinie, dann quer durch den Raum, Wandabprall, kurze Benommenheit ──
    _startRun(world, player, dx, dy) {
        const mx = this.centerX(), my = this.centerY();
        const near = RgtArt.nearTarget(player, mx, my, 620);
        let tx = mx + this.face * 160, ty = my;
        if (near) { tx = near.t.x; ty = near.t.y; }
        if (Math.hypot(tx - mx, ty - my) < 8) { tx = mx + this.face * 160; ty = my; }
        const d = Math.hypot(tx - mx, ty - my) || 1;
        this.dir.x = (tx - mx) / d;
        this.dir.y = (ty - my) / d;
        if (Math.abs(this.dir.x) > 0.2) this.face = this.dir.x > 0 ? 1 : -1;
        this.runLen = Kit915.laneLength(this, this.dir.x, this.dir.y, world, 360);
        this.bounceCool = 0;
        this.runHit = [];
        this._set('chargeWind', this.phase === 2 ? 0.62 : 0.8);
    }

    _run(dt, world, player) {
        this.moving = true;
        const sp = this.phase === 2 ? 344 : 306;
        const ddx = this.dir.x * sp * dt, ddy = this.dir.y * sp * dt;
        const x0 = this.x, y0 = this.y;
        this._moveWithCollision(ddx, 0, world);
        const blockX = Math.abs(this.x - x0) < Math.abs(ddx) * 0.5;
        const y1 = this.y;
        this._moveWithCollision(0, ddy, world);
        const blockY = Math.abs(this.y - y1) < Math.abs(ddy) * 0.5;
        RgtArt.bodyTouch(this, player, this.runR, this.damage, 300, this.runHit);
        if (Math.random() < dt * 14) RgtArt.crumbFx(this.centerX() - this.dir.x * 32, this.y + this.h - 3);
        if ((blockX || blockY) && this.bounceCool <= 0) {
            RgtArt.bounce(this, blockX, blockY, world);
            this._set('bounce', 0.3);                       // abgeprallt – gleich wird er benommen
            return;
        }
        if (this.stateT <= 0) {
            // ohne Wandkontakt am Rand der Arena außer Atem
            this._set('dizzy', 1.4);
            RgtArt.burst(this.centerX(), this.y + 10, ['#ffe35a', '#ffffff'], 9, 100, 0.45, { kind: 'star' });
        }
    }

    // Nach dem Zangenschnapp: Verschnaufpause – und bei wenig Leben wird er schwindelig.
    _afterBig() {
        this.bigHits++;
        const low = this.hp <= this.maxHp * 0.35;
        if (low) {
            this._set('dizzy', this.hp <= this.maxHp * 0.2 ? 2.2 : 1.7);
            RgtArt.burst(this.centerX(), this.y + 10, ['#ffe35a', '#ffffff'], 13, 105, 0.5, { kind: 'star' });
            return;
        }
        if (this.phase === 2 && this.bigHits % 2 === 0) {
            this._set('dizzy', 1.3);
            RgtArt.burst(this.centerX(), this.y + 10, ['#ffe35a', '#ffffff'], 9, 95, 0.45, { kind: 'star' });
            return;
        }
        this.cool = this.phase === 2 ? 0.5 : 0.9;
        this._set('pant', this.cool + 0.4);
    }

    // Ansagen am Boden: der Schnappbereich vor dem Kopf und die Bahn des Sturmlaufs.
    // Beides ist genau der Bereich, der danach trifft.
    drawUnder(ctx, camera) {
        if (this.dead) return;
        const st = this.state, k = this._k();
        if (st === 'snapWind' || st === 'snap') {
            if (!this.aim) return;
            const p = camera.worldToScreen(this.aim.x, this.aim.y);
            LateWorldArt.warn(ctx, p.x, p.y, this.snapR, st === 'snap' ? 1 : k, RgtCfg.warnSnap);
            return;
        }
        const c = camera.worldToScreen(this.centerX(), this.centerY());
        const a = Math.atan2(this.dir.y, this.dir.x);
        if (st === 'chargeWind') {
            LateWorldArt.lane(ctx, c.x, c.y, a, this.runLen, this.w * 0.86, k, RgtCfg.warnRun);
            LateWorldArt.chevrons(ctx, c.x, c.y, a, k, RgtCfg.warnRun);
            Art.ring(ctx, c.x, c.y, 30 + 24 * k, RgtCfg.warnRun, 2.6, 0.28 + 0.3 * k);
            return;
        }
        if (st === 'run' || st === 'bounce') {
            LateWorldArt.lane(ctx, c.x, c.y, a, Math.min(this.runLen, 150), this.w * 0.86, 1, RgtCfg.warnRun);
        }
    }

    draw(ctx, camera) {
        const pos = camera.worldToScreen(this.x, this.y);
        const cx = pos.x + this.w / 2;
        const foot = pos.y + this.h;
        ctx.save();
        if (this.dead) {
            LateWorldArt.bossDeath(ctx, this, cx, foot - 36);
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
        const k = this._k();
        const p2 = this.phase === 2;
        const dizzy = st === 'dizzy';
        const rest = st === 'pant';
        const intro = st === 'intro';
        const wind = st === 'snapWind' ? k : 0;
        const snap = st === 'snap';
        const chargeWind = st === 'chargeWind' ? k : 0;
        const run = st === 'run';
        const bounce = st === 'bounce';
        const walk = this.moving && !dizzy && !dead && !run ? Math.sin(this.step * 2) : 0;
        const bob = dead ? -1 : (this.moving ? Math.abs(walk) * 1.4 : Math.sin(t * 1.7) * 0.9)
            + wind * 2.6 + chargeWind * 1.6 + (intro ? 1.6 : 0) - (snap ? 3.4 : 0) - (rest ? 1.4 : 0) - (bounce ? 2.2 : 0);
        const squ = dead ? 0 : (this.moving ? Math.abs(walk) * 0.026 : Math.sin(t * 1.7) * 0.011) + wind * 0.022;
        const feet = [
            Math.max(0, Math.sin(this.step * 2)) * (run ? 4.2 : 2.6),
            Math.max(0, Math.sin(this.step * 2 + 2.1)) * (run ? 4.2 : 2.6),
            Math.max(0, Math.sin(this.step * 2 + 1.05)) * (run ? 4.2 : 2.6),
        ];
        ctx.save();
        Kit915.scaleAt(ctx, 0, 0, 1 + squ, 1 - squ);
        if (st === 'snapWind') ctx.translate(Math.sin(t * 30) * 2.2, 0);         // Vorwarnung: er zittert
        if (st === 'chargeWind') ctx.translate(Math.sin(t * 46) * 2.8, 0);       // Vorwarnung: er prallt sich auf
        if (dizzy) ctx.translate(Math.sin(t * 5) * 2.6, 0);
        ctx.scale(this.face, 1);
        ctx.translate(-14, 0);                                  // Figur mittig über die Box stellen
        if (p2 && !dead) Art.glow(ctx, -6, -46, 44, RgtCfg.jaw, 0.15 * this.angry + 0.06 * Math.sin(t * 6));
        if (run) {                                              // Staubwolken hinter dem rennenden König
            for (let i = 0; i < 3; i++) {
                const q = (t * 2.4 + i / 3) % 1;
                Art.ring(ctx, -52 - q * 22, -6 - Math.sin(q * 4) * 4, 5 + q * 9, RgtCfg.crumb, 2.2, (1 - q) * 0.4);
            }
        }
        const mood = dead ? 'dead' : dizzy ? 'tired'
            : (p2 ? 'rage' : 'angry');
        RgtArt.stag(ctx, {
            c: C_RGT_BOSS, lw: 0.9, t, bob, feet, mood,
            jaws: dead ? 0.15 : snap ? 0 : Math.max(wind, chargeWind * 0.5, intro ? 0.55 + 0.2 * Math.sin(t * 5) : 0.12, run ? 0.3 : 0),
            dip: dead ? 0 : snap ? 1 : wind * 0.35,
            crownGlow: intro ? 0.5 + 0.3 * Math.sin(t * 5) : (p2 ? 0.3 : 0.12),
            look: { x: this.look.x * this.face, y: this.look.y },
        });
        ctx.restore();
        if (dizzy && !dead) LateWorldArt.dizzy(ctx, 0, -76, 30, 4.8);
    }
}

RgtZangenkoenig.CYCLE1 = ['snap', 'run', 'walk', 'snap'];
RgtZangenkoenig.CYCLE2 = ['run', 'snap', 'run', 'walk'];
