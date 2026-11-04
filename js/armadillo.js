// ── Welt 58: Gürteltier-Canyon (Idee von Leander, 03.11.2026) ──
// Sandbraune Gürteltiere mit Panzerringen und kleinen blauen Boxhandschuhen.
//   Aus der Nähe boxen sie: die Handschuhe gehen weit zurück, dann schlägt der Hieb auf eine
//   angesagte Kreisfläche (Ansage = Treffer, der Hieb reicht genau bis an den Kreis heran).
//   Von weitem rollen sie sich zur Kugel ein – Vorwarnung ist das kurze Zittern und die rote
//   Bahn am Boden – und rasen geradeaus los. Sie prallen von den Wänden ab; erwischt die Kugel
//   jemanden, tut das weh.
//   Der Schlüsselträger trägt GOLDENEN, glitzernden Panzer, ist flinker und boxt härter.
// Boss: PANZERKÖNIG – Riesengürteltier mit dicken roten Boxhandschuhen und einer Krone aus
//   Sandstein, bleibt im Boss-Raum (Sandstein-Arena), 148 LP, zwei Phasen.
//   Riesenboxer: holt sichtbar aus (Körper lehnt zurück, Handschuh glüht, Kreis am Boden), der
//     Hieb trifft den angesagten Kreis. Getroffene stehen drei Sekunden mit Sternchen still –
//     `player.daze(3)`, bei Freunden `c.daze(3)` – ausdrücklich nicht k.o.
//   Riesenrolle: zittert, kugelt sich ein, rast durch die Arena und prallt dreimal von den
//     Wänden ab. Nach jedem Abprallen kann die Kugel wieder treffen.
//   Phase 2 (halbe LP): schneller, die Rolle kommt öfter. Bei wenig Leben wird er nach großen
//     Angriffen schwindelig (Sterne, kurz wehrlos) – Marks Zeit zum Zurückhauen.
// Nur die Wirkungen, die Leander genannt hat: Schaden, beim Riesenboxer zusätzlich Betäubung.
//   Kein Gift, kein Schlaf, kein Schleim, kein neuer Zustand.
// Freunde verschwinden nie: ein tödlicher Treffer haut Juri, das Krokodil und den Panda nur um.

const ArmadilloCfg = {
    shell: '#b07c42',           // sandbrauner Panzer (hellster Ton, damit er auf dem hellen Sandboden lesbar bleibt)
    shellMid: '#90602e',
    shellDark: '#6b421c',
    plate: '#8c5a2a',           // fester Kopf- und Hinterschild
    band: '#c8955c',            // Panzerringe (heller)
    belly: '#ecd0a4',
    face: '#d9b184',
    snout: '#f0d6ae',
    nose: '#5c3517',
    glove: '#3f7ad8',           // kleine blaue Boxhandschuhe (der Panzerkönig trägt rote)
    gloveDark: '#2a5199',
    keyShell: '#ffc93c',        // Schlüsselträger: GOLDEN
    keyMid: '#e3a51c',
    keyDark: '#b87f08',
    keyPlate: '#e8ae26',
    keyBand: '#ffe066',
    keyBelly: '#fff0c8',
    keyFace: '#ffe3ab',
    keySnout: '#fff5dc',
    redGlove: '#e0322c',        // dicke rote Boxhandschuhe des Panzerkönigs
    redGloveDark: '#a51f1c',
    crown: '#e8b06a',           // Krone aus Sandstein
    crownMid: '#c98a4a',
    crownDark: '#8a5a2a',
    dust: '#e8cd9a',
    warn: '#ff5a3d',
    warnRoll: '#ff8c1e',
};

// Zwei Panzerpaletten: sandbraun (alle) und golden (Schlüsselträger); der Boss boxt in Rot
const C_SAND = {
    shell: ArmadilloCfg.shell, shellMid: ArmadilloCfg.shellMid, shellDark: ArmadilloCfg.shellDark,
    plate: ArmadilloCfg.plate, band: ArmadilloCfg.band, belly: ArmadilloCfg.belly,
    face: ArmadilloCfg.face, snout: ArmadilloCfg.snout,
    glove: ArmadilloCfg.glove, gloveDark: ArmadilloCfg.gloveDark,
};
const C_GLANZ = {
    shell: ArmadilloCfg.keyShell, shellMid: ArmadilloCfg.keyMid, shellDark: ArmadilloCfg.keyDark,
    plate: ArmadilloCfg.keyPlate, band: ArmadilloCfg.keyBand, belly: ArmadilloCfg.keyBelly,
    face: ArmadilloCfg.keyFace, snout: ArmadilloCfg.keySnout,
    glove: ArmadilloCfg.glove, gloveDark: ArmadilloCfg.gloveDark,
};
const C_KING = { ...C_SAND, glove: ArmadilloCfg.redGlove, gloveDark: ArmadilloCfg.redGloveDark };

const ArmadilloArt = {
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
        this.burst(c.x + (c.w || 20) / 2, c.y + (c.h || 20) / 2, [ArmadilloCfg.shellDark, '#ffffff'], 9, 130, 0.42, { kind: 'star' });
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

    // Freier Punkt in der Welt (für Rollbahnen und Ziele)?
    free(world, x, y, r) {
        if (!world || !world.collideRect) return true;
        return world.collideRect({ x: x - r, y: y - r, w: r * 2, h: r * 2 }).length === 0;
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

    // Hieb auf eine angesagte Kreisfläche: trifft Mark und die Freunde in R, jeder höchstens einmal.
    // dazeSec > 0 legt zusätzlich `daze(dazeSec)` drauf – beim Riesenboxer 3 Sekunden Stillstand.
    boxHit(x, y, R, amount, force, hit, dazeSec) {
        const player = typeof Game !== 'undefined' ? Game.player : null;
        let getroffen = 0;
        for (const t of this.targets(player)) {
            if (hit && hit.indexOf(t.ref) >= 0) continue;
            if (t.ref.dead || t.ref.koTimer > 0) continue;
            if (Math.hypot(t.x - x, t.y - y) > R + Math.max(t.w, t.h) / 2) continue;
            if (hit) hit.push(t.ref);
            getroffen++;
            const weg = Math.atan2(t.y - y, t.x - x);
            if (t.isPlayer) {
                this.hurt(t.ref, amount, weg, force);
                if (dazeSec && typeof t.ref.daze === 'function') t.ref.daze(dazeSec);
            } else {
                this.hitCompanion(t.ref, amount);
                if (dazeSec && typeof t.ref.daze === 'function') t.ref.daze(dazeSec);
            }
        }
        return getroffen;
    },

    // Die rollende Kugel trifft, wer sie berührt (Trefferliste leeren = nach dem Abprallen erneut möglich)
    rollTouch(e, player, R, amount, force, hit) {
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
            this.burst(t.x, t.y, [ArmadilloCfg.dust, '#ffffff', Art.light(e.fxColor, 0.4)], 10, 165, 0.42, { kind: 'star' });
        }
        return n;
    },

    // Berührt die Kugel gerade eine Wand? (zwei Pixel Luft, weil die Kollision sie davor stehen lässt)
    touchingWall(e, world) {
        if (!world || !world.collideRect) return true;
        return world.collideRect({ x: e.x - 2, y: e.y - 2, w: e.w + 4, h: e.h + 4 }).length > 0;
    },

    // Wandabprall: Richtung spiegeln, kurz Schonzeit gegen Doppelzählen, Staub und Sterne.
    // Gezählt wird nur ein echter Wandkontakt – beim Boss sind es genau drei Abpraller.
    bounce(e, blockX, blockY, world) {
        const wand = blockX || blockY || this.touchingWall(e, world);
        if (blockX || !blockY) e.dir.x = -e.dir.x;
        if (blockY || !blockX) e.dir.y = -e.dir.y;
        // kleine Wendung, damit die Kugel nicht in einer Ecke hängen bleibt
        const a = Math.atan2(e.dir.y, e.dir.x) + randRange(-0.32, 0.32);
        e.dir.x = Math.cos(a);
        e.dir.y = Math.sin(a);
        e.bounceCool = e.isBoss ? 0.2 : 0.16;
        if (e.rollHit) e.rollHit.length = 0;
        e._moveWithCollision(e.dir.x * 5, e.dir.y * 5, world);
        if (!wand) return e.bounces;                             // ohne Wandkontakt: nur wenden, nicht zählen
        e.bounces++;
        const cx = e.centerX(), cy = e.centerY();
        this.shake(e.isBoss ? 7 : 3.4, e.isBoss ? 0.24 : 0.14);
        this.burst(cx, cy, [ArmadilloCfg.dust, '#f8e4b8', '#ffffff'], e.isBoss ? 14 : 8, e.isBoss ? 195 : 130, 0.46,
            { kind: 'smoke', size: e.isBoss ? 6 : 4 });
        this.burst(cx, cy, ['#ffe35a', '#ffffff'], e.isBoss ? 9 : 5, 135, 0.4, { kind: 'star' });
        this.ring(cx, cy, ArmadilloCfg.dust, e.isBoss ? 52 : 26, 0.24, e.isBoss ? 4.6 : 3);
        return e.bounces;
    },

    // Sandwolke unter den Krallen
    dustFx(x, y) {
        this.burst(x, y, [ArmadilloCfg.dust, '#f8e4b8', '#ffffff'], 6, 105, 0.34, { kind: 'smoke', size: 4 });
    },

    // Panzergeometrie in Abhängigkeit vom Einrollgrad (Footpunkt der Figur ist 0, 0)
    geom(ball, bob) {
        const ry = 10.6 + 4.7 * ball;
        return { rx: 16.4 - 1.2 * ball, ry, by: -ry - (bob || 0) };
    },

    // ── Ganze Figur: Gürteltier von der Seite, Kopf vorn rechts, Fußpunkt (0, 0) ──
    // Kuppel mit vier Panzerringen zwischen festem Kopf- und Hinterschild, Spitzschwanz, vier
    // Krallenfüße, Rüsselschnauze mit Ohr und – vorn – zwei kleine Boxhandschuhe.
    // ball = 0..1: zieht Schwanz, Füße, Kopf und Handschuhe in die Kugel zurück; spin dreht die Kugel.
    // p = { c, lw, t, bob, ball, spin, gloves: { b:{x,y,s}, f:{x,y,s} }, feet:[4 Hebungen],
    //       mood, look, glow }
    figure(ctx, p) {
        const c = p.c, lw = p.lw;
        const ball = clamp(p.ball || 0, 0, 1);
        const out = 1 - ball;
        const g = this.geom(ball, p.bob);
        const rx = g.rx, ry = g.ry, by = g.by;
        const mood = p.mood, look = p.look || { x: 0, y: 0 };
        if (p.spin) {
            ctx.translate(0, by);
            ctx.rotate(p.spin);
            ctx.translate(0, -by);
        }

        // ── Spitzschwanz hinten (zieht sich beim Einrollen in die Kugel zurück) ──
        if (out > 0.03) {
            const ax = -rx + 4.2, ay = by + 3.4;
            for (let i = 1; i <= 5; i++) {
                const u = (i / 5) * out;
                const x = ax + (-14.2 - ax) * u, y = ay + (-1.6 - ay) * u;
                const r = (3.2 - i * 0.44) * (0.55 + 0.45 * out);
                LateWorldArt.blob(ctx, x, y, r * 1.22, r, i % 2 ? c.shellMid : c.plate, lw * 0.8);
            }
        }

        // ── vier Krallenfüße ──
        const feet = p.feet || [0, 0, 0, 0];
        for (let i = 0; i < 4; i++) {
            const fx = ([-9.2, -3.8, 4.2, 9.6][i]) * (1 - 0.3 * ball);
            const lift = (feet[i] || 0) * out;
            const s = 0.3 + 0.7 * out;
            LateWorldArt.blob(ctx, fx, -1.7 - lift, 2.9 * s, 1.9 * s, c.face, lw * 0.7);
            ctx.fillStyle = ArmadilloCfg.nose;
            ctx.beginPath();
            ctx.arc(fx + 1.7 * s, -1.5 - lift, 0.75 * s, 0, TAU);
            ctx.fill();
        }

        // ── Kopf mit Rüsselschnauze (vor dem Panzer; beim Einrollen verschwindet er darin) ──
        if (out > 0.03) {
            const hw = 6.3 * (0.3 + 0.7 * out);
            const hx = rx * 0.86 + 1.4 * out, hy = by + ry * 0.1;
            Art.body(ctx, hx - hw * 0.2, hy - hw * 0.1, hw * 0.95, hw * 0.95, c.plate, { glossy: true, lineWidth: lw });
            const nx = hx + hw * 1.6, ny = hy + hw * 0.3;
            Art.shape(ctx, gg => {
                gg.moveTo(hx, hy - hw * 0.82);
                gg.quadraticCurveTo(hx + hw * 1.05, hy - hw * 0.66, nx, ny - hw * 0.3);
                gg.quadraticCurveTo(hx + hw * 1.12, hy + hw * 0.72, hx, hy + hw * 0.86);
                gg.closePath();
            }, { x: hx - 1, y: hy - hw, w: nx - hx + 2, h: hw * 2 }, c.snout, { lineWidth: lw });
            const es = 0.4 + 0.6 * out;
            Art.body(ctx, hx - hw * 0.55, hy - hw * 1.0, 1.9 * es, 2.3 * es, c.face, { lineWidth: lw * 0.8 });
            ctx.fillStyle = ArmadilloCfg.nose;
            ctx.beginPath();
            ctx.arc(nx - hw * 0.18, ny - hw * 0.12, 1.1 * es, 0, TAU);
            ctx.fill();
            const ex = hx + hw * 0.12, ey = hy - hw * 0.22;
            if (mood === 'dead') {
                LateWorldArt.xEyes(ctx, ex, ey, 1.5, 2.3);
            } else if (mood === 'dizzy') {
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = lw * 0.8;
                ctx.beginPath();
                for (let i = 0; i <= 14; i++) {
                    const a = i * 0.75 + p.t * 6, r = 0.2 + i * 0.1;
                    const x = ex + Math.cos(a) * r, y = ey + Math.sin(a) * r;
                    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
                }
                ctx.stroke();
            } else {
                Art.eye(ctx, ex, ey, 1.8, { x: look.x, y: look.y }, {
                    angry: mood !== 'tired', side: 'left',
                    iris: p.red ? '#ff3b3b' : '#5c3110', open: mood === 'tired' ? 0.5 : 1,
                });
            }
            Art.mouth(ctx, hx + hw * 0.82, hy + hw * 0.6, 3.2, mood === 'open' ? 'teeth'
                : (mood === 'dizzy' || mood === 'tired') ? 'o' : 'angry', { color: ArmadilloCfg.nose });
        }

        // ── hinterer Handschuh (halb hinter dem Panzer) ──
        const gb = p.gloves ? p.gloves.b : null;
        if (gb) this._glove(ctx, -1, { x: -rx * 0.35, y: by + ry * 0.2 }, gb, c, lw, null);

        // ── heller Bauchsaum, Panzerkuppel, Schilde, Panzerringe ──
        Art.body(ctx, 0, by + ry * 0.6, rx * 0.84, ry * 0.46, c.belly, { highlight: false, lineWidth: lw * 0.75 });
        Art.body(ctx, 0, by, rx, ry, c.shell, { glossy: true, lineWidth: lw });
        Art.body(ctx, -rx * 0.56, by - ry * 0.14, rx * 0.44, ry * 0.66, c.plate, { highlight: false, lineWidth: lw * 0.75, rot: -0.22 });
        if (out > 0.03) {
            Art.body(ctx, rx * 0.5, by - ry * 0.16, rx * 0.4, ry * 0.62, c.plate, { highlight: false, lineWidth: lw * 0.75, rot: 0.22 });
        }
        // Panzerringe: vier Bogen quer über den Rumpf (Leanders "Panzerringe")
        ctx.strokeStyle = Art.dark(c.shell, 0.34);
        ctx.lineWidth = lw * 0.8;
        for (let i = 0; i < 4; i++) {
            const x = -5.8 + i * 3.9;
            const h = Math.sqrt(Math.max(0, 1 - (x * x) / (rx * rx))) * ry;
            ctx.beginPath();
            ctx.moveTo(x, by - h * 0.94);
            ctx.quadraticCurveTo(x - 1.9, by, x, by + h * 0.94);
            ctx.stroke();
        }
        // helle Ringkanten und Glanz oben links
        ctx.strokeStyle = Art.alpha(c.band, 0.75);
        ctx.lineWidth = lw * 0.6;
        ctx.beginPath();
        ctx.moveTo(-6.4, by - ry * 0.72);
        ctx.quadraticCurveTo(0, by - ry * 0.95, 6.4, by - ry * 0.72);
        ctx.stroke();
        Art.shine(ctx, -rx * 0.3, by - ry * 0.52, rx * 0.36, ry * 0.18, -0.3, 0.4);

        // ── vorderer Handschuh (obenauf, das ist die Boxhand) ──
        const gf = p.gloves ? p.gloves.f : null;
        if (gf) this._glove(ctx, 1, { x: rx * 0.45, y: by + ry * 0.05 }, gf, c, lw, p.glow);

        return { by, ry, rx };
    },

    // Ein Boxhandschuh mit Stulpe und Daumen (s = Blickseite, sh = Schulter)
    _glove(ctx, s, sh, h, c, lw, glow) {
        const sc = h.s === undefined ? 1 : h.s;
        if (sc < 0.05) return;
        const r = 4.4 * sc;
        Art.limb(ctx, sh.x, sh.y, (sh.x + h.x) / 2 + s * 1.5, (sh.y + h.y) / 2 + 1, 3.3 * sc + 0.8, c.face, { lineWidth: lw * 0.85 });
        if (glow) Art.glow(ctx, h.x, h.y, 15 * sc, glow, 0.5);
        Art.body(ctx, h.x - s * r * 0.8, h.y + r * 0.2, r * 0.62, r * 0.52, c.gloveDark, { highlight: false, lineWidth: lw * 0.8 });
        Art.body(ctx, h.x, h.y, r, r * 0.94, c.glove, { glossy: true, lineWidth: lw });
        Art.body(ctx, h.x + s * r * 0.62, h.y + r * 0.5, r * 0.44, r * 0.38, c.gloveDark, { lineWidth: lw * 0.8 });
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = lw * 0.7;
        ctx.beginPath();
        ctx.arc(h.x, h.y - r * 0.1, r * 0.58, Math.PI * 1.05, Math.PI * 1.75);
        ctx.stroke();
    },

    // Krone aus Sandstein (bleibt auch auf der gerollten Kugel sichtbar aufrecht sitzen)
    crown(ctx, x, y, s, leuchten) {
        const c = ArmadilloCfg;
        if (leuchten) Art.glow(ctx, x, y, 20 * s, '#ffd6a0', leuchten);
        Art.shape(ctx, g => {
            g.moveTo(x - 9 * s, y + 1.8 * s);
            g.lineTo(x - 9 * s, y - 3.2 * s);
            g.lineTo(x - 4.5 * s, y - 0.2 * s);
            g.lineTo(x, y - 6.4 * s);
            g.lineTo(x + 4.5 * s, y - 0.2 * s);
            g.lineTo(x + 9 * s, y - 3.2 * s);
            g.lineTo(x + 9 * s, y + 1.8 * s);
            g.closePath();
        }, { x: x - 9 * s, y: y - 6.4 * s, w: 18 * s, h: 8.4 * s }, c.crown, { glossy: true, lineWidth: 1.2 });
        Art.body(ctx, x, y + 2.6 * s, 9.6 * s, 2.4 * s, c.crownMid, { highlight: false, lineWidth: 1.2 });
        ctx.strokeStyle = Art.dark(c.crownMid, 0.4);
        ctx.lineWidth = 0.9;
        for (const d of [-4.5, 0, 4.5]) {
            ctx.beginPath();
            ctx.moveTo(x + d * s, y + 1.4 * s);
            ctx.lineTo(x + d * s, y + 3.6 * s);
            ctx.stroke();
        }
        Art.gem(ctx, x, y + 2.5 * s, 1.5 * s, '#e8763a');
    },
};

// ══════════════════════════════════════════
// ── Normales Gürteltier ──
// ══════════════════════════════════════════

// Sandbraunes Gürteltier (Schlüsselträger golden). Boxt aus der Nähe auf einen angesagten Kreis;
//   von weitem rollt es sich zur Kugel ein (kurzes Zittern als Vorwarnung), rast geradeaus los und
//   prallt von Wänden ab. Bei wenig Leben grimmige Schnauze.
class Armadillo extends Enemy {
    constructor(x, y) {
        super(x, y, 32, 28);
        this.hp = 8;
        this.maxHp = 8;
        this.speed = randRange(46, 56);
        this.damage = 1;
        this.contactDamage = true;
        this.phasesThroughWalls = false;
        this.flying = false;
        this.fxColor = ArmadilloCfg.shell;
        this.seed = Math.random() * 10;
        this.detectionRange = 240;
        this.face = Math.random() < 0.5 ? 1 : -1;
        this.look = { x: 0, y: 0.2 };
        this.state = 'idle';
        this.stateT = 0;
        this.stateDur = 0;
        this.cool = randRange(0.8, 1.9);
        this.step = Math.random() * 6;
        this.moving = false;
        this.gold = false;              // goldener Panzer (Schlüsselträger)
        this.aim = null;                // {x, y} Punkt des Hiebs
        this.dir = { x: 1, y: 0 };      // Rollrichtung
        this.spin = 0;
        this.rollLen = 120;
        this.bounces = 0;
        this.bounceCool = 0;
        this.rollHit = [];
        this.punchHit = [];
        this._keyInit = false;
        this._engaged = false;
    }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    _colors() { return this.gold ? C_GLANZ : C_SAND; }

    // Wie stark ist die Kugel schon fertig? (Einrollen im Ansatz, Aufrollen danach)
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
        if (this.isKeyGhost && !this._keyInit) {
            // Schlüsselträger (Flag setzt main.js nach dem Erzeugen): golden, flinker, härter
            this._keyInit = true;
            this.gold = true;
            this.hp = this.maxHp = 10;
            this.speed = randRange(58, 66);
        }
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
            this._set('threat', 0.62);      // Drohgebärde: Handschuhe hoch, Panzer wackelt
            return;
        }
        this.stateT -= dt;
        switch (this.state) {
            case 'threat':
                if (this.stateT <= 0) this._set('walk', 0);
                break;
            case 'punchWind':
                if (this.stateT <= 0) {
                    this._punchHit();
                    this._set('punch', 0.18);
                }
                break;
            case 'punch':
                if (this.stateT <= 0) {
                    this.cool = this.gold ? randRange(1, 1.6) : randRange(1.4, 2.1);
                    this._set('walk', 0);
                }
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

    // ── Ansatz: Abstand halten, dann boxen oder die Rolle ansetzen ──
    _walk(dt, world, player, dist, dx, dy) {
        this.step += dt * 2.2;
        if (player.dead) {
            this._moveWithCollision(Math.sin(this.step) * this.speed * 0.25 * dt, Math.cos(this.step * 0.7) * this.speed * 0.25 * dt, world);
            return;
        }
        this.cool -= dt;
        let vx = 0, vy = 0;
        if (dist > 76) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 36) { vx = -dx / dist; vy = -dy / dist; }
        if (vx || vy) {
            Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
            this.moving = true;
            this.step = this.step * 0.4 + dt * 7.4;
        }
        if (this.cool > 0) return;
        if (dist < 72) { this._startPunch(player); return; }
        if (dist > 96) this._startRoll(world, dx, dy);
        else this.cool = 0.5;
    }

    // Boxhieb auf einen angesagten Kreis (Schlüsselträger weiter und härter)
    _startPunch(player) {
        const mx = this.centerX(), my = this.centerY();
        const near = ArmadilloArt.nearTarget(player, mx, my, this.gold ? 96 : 84);
        this.aim = near ? { x: near.t.x, y: near.t.y } : { x: mx + this.face * 30, y: my };
        if (Math.abs(this.aim.x - mx) > 3) this.face = this.aim.x > mx ? 1 : -1;
        this.punchHit = [];
        this._set('punchWind', this.gold ? 0.36 : 0.44);
    }

    // Der Hieb landet genau dort, wo der rote Kreis stand – er reicht also bis an den Kreis heran.
    _punchHit() {
        const a = this.aim || { x: this.centerX() + this.face * 26, y: this.centerY() };
        const R = this.gold ? 30 : 26;
        ArmadilloArt.boxHit(a.x, a.y, R, this.gold ? 2 : this.damage, 180, this.punchHit, 0);
        ArmadilloArt.shake(2.4, 0.11);
        ArmadilloArt.burst(a.x, a.y, [this._colors().glove, '#ffffff', ArmadilloCfg.dust], 8, 150, 0.34, { kind: 'spark' });
        ArmadilloArt.ring(a.x, a.y, ArmadilloCfg.dust, R, 0.22, 3.2);
        ArmadilloArt.dustFx(a.x, a.y + 5);
    }

    // ── Rolle: erst zittern und Bahn zeigen, dann geradeaus und von den Wänden abprallen ──
    _startRoll(world, dx, dy) {
        const d = Math.hypot(dx, dy) || 1;
        this.dir.x = dx / d;
        this.dir.y = dy / d;
        if (Math.abs(this.dir.x) > 0.25) this.face = this.dir.x > 0 ? 1 : -1;
        this.rollLen = Kit915.laneLength(this, this.dir.x, this.dir.y, world, 240);
        this.bounces = 0;
        this.spin = 0;
        this.rollHit = [];
        this._set('curlWind', this.gold ? 0.46 : 0.56);
    }

    _roll(dt, world, player) {
        this.moving = true;
        const sp = this.gold ? 240 : 208;
        const ddx = this.dir.x * sp * dt, ddy = this.dir.y * sp * dt;
        const x0 = this.x, y0 = this.y;
        this._moveWithCollision(ddx, 0, world);
        const blockX = Math.abs(this.x - x0) < Math.abs(ddx) * 0.5;
        const y1 = this.y;
        this._moveWithCollision(0, ddy, world);
        const blockY = Math.abs(this.y - y1) < Math.abs(ddy) * 0.5;
        const moved = Math.hypot(this.x - x0, this.y - y0);
        this.spin += (moved / 15) * (this.dir.x >= 0 ? 1 : -1);
        if (this.bounceCool <= 0 && moved < Math.hypot(ddx, ddy) * 0.55) ArmadilloArt.bounce(this, blockX, blockY, world);
        ArmadilloArt.rollTouch(this, player, 17, Math.max(2, this.damage), 210, this.rollHit);
        if (Math.random() < dt * 12) ArmadilloArt.dustFx(this.centerX() - this.dir.x * 14, this.y + this.h - 2);
        if (this.stateT <= 0) this._set('uncurl', 0.28);
    }

    // Ansagen am Boden (unter allen Figuren): Hiebkreis, Rollbahn, Ziel der Kugel
    drawUnder(ctx, camera) {
        if (this.dead) return;
        const st = this.state, k = this._k();
        if (st === 'punchWind' || st === 'punch') {
            if (!this.aim) return;
            const p = camera.worldToScreen(this.aim.x, this.aim.y);
            LateWorldArt.warn(ctx, p.x, p.y, this.gold ? 30 : 26, st === 'punch' ? 1 : k, ArmadilloCfg.warn);
            return;
        }
        if (st === 'curlWind') {
            const c = camera.worldToScreen(this.centerX(), this.centerY());
            const a = Math.atan2(this.dir.y, this.dir.x);
            LateWorldArt.lane(ctx, c.x, c.y, a, this.rollLen, 26, k, ArmadilloCfg.warnRoll);
            LateWorldArt.chevrons(ctx, c.x, c.y, a, k, ArmadilloCfg.warnRoll);
            return;
        }
        if (st === 'roll') {
            const c = camera.worldToScreen(this.centerX(), this.centerY());
            const a = Math.atan2(this.dir.y, this.dir.x);
            LateWorldArt.lane(ctx, c.x, c.y, a, Math.min(this.rollLen, 96), 26, 1, ArmadilloCfg.warnRoll);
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
        if (this.isKeyGhost) LateWorldArt.keyBadge(ctx, cx, pos.y - 16 + Math.sin(Art.time * 3 + this.seed) * 2);
    }

    // Gürteltier mit Fußpunkt (0, 0); gezeichnet in ArmadilloArt.figure
    _body(ctx, dead) {
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const c = this._colors();
        const k = this._k();
        const ball = dead ? 0 : this._ballK();
        const tired = !dead && this.hp <= this.maxHp / 2;
        const threat = st === 'threat' ? 1 : 0;
        const wind = st === 'punchWind' ? k : 0;
        const punch = st === 'punch';
        const walk = this.moving && !dead && ball < 0.5 ? Math.sin(this.step * 2) : 0;
        const bob = dead ? -1 : (this.moving ? Math.abs(walk) * 1.1 : Math.sin(t * 2.1) * 0.55) + wind * 1.3 - (punch ? 1 : 0);
        const squ = dead ? 0 : (this.moving ? Math.abs(walk) * 0.035 : Math.sin(t * 2.1) * 0.014) + wind * 0.02;
        const gg = ArmadilloArt.geom(ball, bob);
        const out = 1 - ball;
        // Handschuhe: Boxguard, weit zurück beim Ausholen, gestreckt beim Schlag; in die Kugel gezogen beim Rollen
        const gs = (0.42 + 0.58 * out) * (this.gold ? 1.08 : 1);
        let hb = { x: -2.5, y: gg.by + gg.ry * 0.35, s: gs };
        let hf = { x: gg.rx + 4.5, y: gg.by - gg.ry * 0.15, s: gs };
        if (threat) {
            hb = { x: 1.5, y: gg.by - gg.ry * 0.95 + Math.sin(t * 13) * 1.6, s: gs };
            hf = { x: gg.rx + 3.5, y: gg.by - gg.ry * 0.8 - Math.sin(t * 13) * 1.6, s: gs };
        }
        if (wind) {
            hb = { x: 0, y: gg.by - gg.ry * 0.55, s: gs };
            hf = { x: gg.rx - 4 - wind * 13, y: gg.by - gg.ry * 0.62 - wind * 5, s: gs };
        }
        if (punch) {
            hb = { x: -6.5, y: gg.by - gg.ry * 0.35, s: gs };
            hf = { x: gg.rx + 15, y: gg.by + gg.ry * 0.05, s: gs };
        }
        const feet = [
            Math.max(0, Math.sin(this.step * 2)) * 2.1,
            Math.max(0, Math.sin(this.step * 2 + 2.1)) * 2.1,
            Math.max(0, Math.sin(this.step * 2 + 1.05)) * 2.1,
            Math.max(0, Math.sin(this.step * 2 + 3.15)) * 2.1,
        ];
        ctx.save();
        Kit915.scaleAt(ctx, 0, 0, 1 + squ, 1 - squ);
        if (st === 'curlWind') ctx.translate(Math.sin(t * 52) * 1.4, 0);        // Vorwarnung: kurzes Zittern
        ctx.scale(this.face, 1);
        if (this.isKeyGhost && !dead) {
            Art.glow(ctx, 0, gg.by, 30, '#ffd23f', 0.3 + 0.12 * Math.sin(t * 3));
            for (let i = 0; i < 3; i++) {                                        // Glitzern auf dem goldenen Panzer
                const a = t * 1.7 + (i * TAU) / 3;
                Art.sparkle(ctx, Math.cos(a) * gg.rx * 0.8, gg.by + Math.sin(a) * gg.ry * 0.72,
                    2.3 + Math.sin(t * 5 + i) * 0.9, '#fff6c8', 0.5 + 0.45 * Math.sin(t * 4.5 + i * 2));
            }
        }
        const mood = dead ? 'dead' : (punch || wind || threat) ? 'open' : tired ? 'tired' : 'angry';
        ArmadilloArt.figure(ctx, {
            c, lw: 1.25, t, bob, ball, mood, feet,
            gloves: { b: hb, f: hf }, glow: punch && !dead ? Art.light(c.glove, 0.45) : null,
            look: { x: this.look.x * this.face, y: this.look.y },
            spin: this.spin * ball,
        });
        ctx.restore();
    }
}

// ══════════════════════════════════════════
// ── Boss: PANZERKÖNIG (Endgegner Welt 58) ──
// ══════════════════════════════════════════

// Riesengürteltier mit dicken roten Boxhandschuhen und einer Krone aus Sandstein, 148 LP, bleibt im
//   Boss-Raum (Sandstein-Arena). Ablauf Phase 1:
//   Drohen → Riesenboxer (angesagter Kreis, Getroffene stehen 3 s mit Sternchen still) →
//   Riesenrolle (zittern, Kugel, rast durch die Arena, prallt dreimal von den Wänden ab) → Verschnaufpause …
// Phase 2 (halbe LP): schneller, die Rolle kommt öfter. Bei wenig Leben wird er nach großen
//   Angriffen schwindelig (Sterne, kurz wehrlos) – Marks Zeit zum Zurückhauen.
class BossGiantArmadillo extends Enemy {
    constructor(x, y) {
        super(x, y, 96, 88);
        this.hp = 148;
        this.maxHp = 148;
        this.speed = 34;
        this.damage = 2;
        this.isBoss = true;
        this.contactDamage = false;          // Schaden macht nur, was angesagt ist
        this.phasesThroughWalls = false;
        this.shadow = { rx: 42, ry: 13, dy: 35, alpha: 0.32 };
        this.fxColor = ArmadilloCfg.redGlove;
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
        this.punchR = 50;
        this.rollR = 40;
        this.maxBounce = 3;
        this.aim = null;
        this.hitOnce = [];
        this.dir = { x: 1, y: 0 };
        this.spin = 0;
        this.rollLen = 200;
        this.bounces = 0;
        this.bounceCool = 0;
        this.rollHit = [];
    }

    static room(world) { return ArmadilloArt.room(world); }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    _ballK() {
        const st = this.state;
        if (st === 'roll') return 1;
        if (st === 'rollWind') return this._k();
        if (st === 'uncurl') return clamp(this.stateT / (this.stateDur || 0.34), 0, 1);
        return 0;
    }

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
            ArmadilloArt.burst(mx, my - 26, [ArmadilloCfg.redGlove, '#ffffff', ArmadilloCfg.crown], 24, 205, 0.7, { kind: 'star' });
            ArmadilloArt.ring(mx, my, ArmadilloCfg.crown, 104, 0.6, 6);
            ArmadilloArt.shake(8, 0.45);
        }
        if (this.bounceCool > 0) this.bounceCool = Math.max(0, this.bounceCool - dt);
        const still = this.state === 'intro' || this.state === 'dizzy';
        if (!still && this.state !== 'roll' && this.state !== 'rollWind') {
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
            case 'punchWind':
                if (this.stateT <= 0) {
                    this._punchHit();
                    this._set('punch', 0.24);
                }
                break;
            case 'punch':
                if (this.stateT <= 0) this._afterBig();
                break;
            case 'rollWind':
                if (this.stateT <= 0) {
                    this.rollHit = [];
                    this._set('roll', 3.6);
                }
                break;
            case 'roll': this._roll(dt, world, player); break;
            case 'uncurl':
                if (this.stateT <= 0) this._afterBig();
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
        ArmadilloArt.clampToRoom(this, world);
    }

    // ── Bewegung in der Arena, dann der nächste große Angriff ──
    _walk(dt, world, player, dist, dx, dy) {
        this.moving = !player.dead;
        if (player.dead) { this.step += dt * 1.8; return; }
        this.step += dt * 5.2;
        let vx = 0, vy = 0;
        if (dist > 128) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 72) { vx = -dx / dist; vy = -dy / dist; }
        else { vx = (-dy / dist) * (this.seed > 5 ? 1 : -1); vy = (dx / dist) * (this.seed > 5 ? 1 : -1); }
        Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
        if (this.moving && Math.random() < dt * 5) ArmadilloArt.dustFx(this.centerX() - vx * 28, this.y + this.h - 3);
        this.cool -= dt;
        if (this.cool > 0) return;
        const cyc = this.phase === 2 ? BossGiantArmadillo.CYCLE2 : BossGiantArmadillo.CYCLE1;
        let what = cyc[this.seq % cyc.length];
        this.seq++;
        if (what === 'punch' && dist > 190) what = 'roll';      // die Handschuhe reichen nur bis dorthin
        if (what === 'punch') this._startPunch(player);
        else if (what === 'roll') this._startRoll(world, player, dx, dy);
        else this.cool = this.phase === 2 ? 0.45 : 0.9;         // bewusste Verschnaufpause
    }

    // ── a) Riesenboxer: holt sichtbar aus, der Hieb betaubt 3 Sekunden ──
    _startPunch(player) {
        const mx = this.centerX(), my = this.centerY();
        const near = ArmadilloArt.nearTarget(player, mx, my, 196);
        this.aim = near ? { x: near.t.x, y: near.t.y } : { x: mx + this.face * 54, y: my + 8 };
        if (Math.abs(this.aim.x - mx) > 4) this.face = this.aim.x > mx ? 1 : -1;
        this.hitOnce = [];
        this._set('punchWind', this.phase === 2 ? 0.5 : 0.66);
    }

    _punchHit() {
        const a = this.aim;
        if (!a) return;
        // 3 Sekunden Stillstand mit Sternchen – für Mark und jeden Freund, ausdrücklich nicht k.o.
        ArmadilloArt.boxHit(a.x, a.y, this.punchR, this.damage, 240, this.hitOnce, 3);
        ArmadilloArt.shake(6.4, 0.24);
        ArmadilloArt.ring(a.x, a.y, ArmadilloCfg.redGlove, this.punchR, 0.3, 5.4);
        ArmadilloArt.burst(a.x, a.y, [ArmadilloCfg.redGlove, '#ffffff', '#ffe35a'], 14, 185, 0.45, { kind: 'star' });
        ArmadilloArt.dustFx(a.x, a.y + 6);
    }

    // ── b) Riesenrolle: drei Abpraller durch die Arena ──
    _startRoll(world, player, dx, dy) {
        const mx = this.centerX(), my = this.centerY();
        const near = ArmadilloArt.nearTarget(player, mx, my, 520);
        const tx = near ? near.t.x : mx + this.face * 140, ty = near ? near.t.y : my;
        const d = Math.hypot(tx - mx, ty - my) || 1;
        this.dir.x = (tx - mx) / d;
        this.dir.y = (ty - my) / d;
        if (Math.abs(this.dir.x) > 0.2) this.face = this.dir.x > 0 ? 1 : -1;
        this.rollLen = Kit915.laneLength(this, this.dir.x, this.dir.y, world, 340);
        this.bounces = 0;
        this.spin = 0;
        this.rollHit = [];
        this._set('rollWind', this.phase === 2 ? 0.66 : 0.84);
    }

    _roll(dt, world, player) {
        this.moving = true;
        const sp = this.phase === 2 ? 352 : 316;
        const ddx = this.dir.x * sp * dt, ddy = this.dir.y * sp * dt;
        const x0 = this.x, y0 = this.y;
        this._moveWithCollision(ddx, 0, world);
        const blockX = Math.abs(this.x - x0) < Math.abs(ddx) * 0.5;
        const y1 = this.y;
        this._moveWithCollision(0, ddy, world);
        const blockY = Math.abs(this.y - y1) < Math.abs(ddy) * 0.5;
        const moved = Math.hypot(this.x - x0, this.y - y0);
        this.spin += (moved / 16) * (this.dir.x >= 0 ? 1 : -1);
        if (this.bounceCool <= 0 && moved < Math.hypot(ddx, ddy) * 0.55) ArmadilloArt.bounce(this, blockX, blockY, world);
        ArmadilloArt.rollTouch(this, player, this.rollR, this.damage, 280, this.rollHit);
        if (Math.random() < dt * 14) ArmadilloArt.dustFx(this.centerX() - this.dir.x * 30, this.y + this.h - 3);
        if (this.bounces >= this.maxBounce || this.stateT <= 0) this._set('uncurl', 0.34);
    }

    // Nach großen Angriffen: Verschnaufpause – und bei wenig Leben wird er schwindelig.
    _afterBig() {
        this.bigHits++;
        const low = this.hp <= this.maxHp * 0.35;
        if (low) {
            this._set('dizzy', this.hp <= this.maxHp * 0.2 ? 2.2 : 1.7);
            ArmadilloArt.burst(this.centerX(), this.y + 8, ['#ffe35a', '#ffffff'], 13, 105, 0.5, { kind: 'star' });
            return;
        }
        if (this.phase === 2 && this.bigHits % 2 === 0) {
            this._set('dizzy', 1.3);
            ArmadilloArt.burst(this.centerX(), this.y + 8, ['#ffe35a', '#ffffff'], 9, 95, 0.45, { kind: 'star' });
            return;
        }
        this.cool = this.phase === 2 ? 0.5 : 0.9;
        this._set('pant', this.cool + 0.4);
    }

    // Ansagen am Boden: Hiebkreis des Riesenboxers, Rollbahn der Riesenrolle
    drawUnder(ctx, camera) {
        if (this.dead) return;
        const st = this.state, k = this._k();
        if (st === 'punchWind' || st === 'punch') {
            if (!this.aim) return;
            const p = camera.worldToScreen(this.aim.x, this.aim.y);
            LateWorldArt.warn(ctx, p.x, p.y, this.punchR, st === 'punch' ? 1 : k, ArmadilloCfg.warn);
            return;
        }
        const c = camera.worldToScreen(this.centerX(), this.centerY());
        const a = Math.atan2(this.dir.y, this.dir.x);
        if (st === 'rollWind') {
            LateWorldArt.lane(ctx, c.x, c.y, a, this.rollLen, this.w * 0.9, k, ArmadilloCfg.warnRoll);
            LateWorldArt.chevrons(ctx, c.x, c.y, a, k, ArmadilloCfg.warnRoll);
            Art.ring(ctx, c.x, c.y, 30 + 22 * k, ArmadilloCfg.warnRoll, 2.6, 0.28 + 0.3 * k);
            return;
        }
        if (st === 'roll') {
            LateWorldArt.lane(ctx, c.x, c.y, a, Math.min(this.rollLen, 150), this.w * 0.9, 1, ArmadilloCfg.warnRoll);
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

    // Panzerkönig: dieselbe Figur wie die kleinen Gürteltiere, 2,3-mal so groß, mit roten
    // Boxhandschuhen und Sandsteinkrone. Phase 2 mit roten Augen und Glühen.
    _body(ctx, dead) {
        const S = 2.3;
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const k = this._k();
        const p2 = this.phase === 2;
        const ball = dead ? 0 : this._ballK();
        const dizzy = st === 'dizzy';
        const rest = st === 'pant';
        const intro = st === 'intro';
        const threat = st === 'threat' ? 1 : 0;
        const wind = st === 'punchWind' ? k : 0;
        const punch = st === 'punch';
        const rollWind = st === 'rollWind' ? k : 0;
        const walk = this.moving && !dizzy && !dead && ball < 0.5 ? Math.sin(this.step * 2) : 0;
        const bob = dead ? -1 : (this.moving ? Math.abs(walk) * 1.1 : Math.sin(t * 1.7) * 0.85)
            + wind * 2 + rollWind * 1.5 + (intro ? 1.5 : 0) - (punch ? 1.6 : 0) - (rest ? 1.3 : 0);
        const squ = dead ? 0 : (this.moving ? Math.abs(walk) * 0.032 : Math.sin(t * 1.7) * 0.013) + wind * 0.025;
        const gg = ArmadilloArt.geom(ball, bob);
        const out = 1 - ball;
        // Rote Riesenhandschuhe: Wache unten, weit zurück beim Ausholen, ganz gestreckt beim Hieb
        const gs = (0.42 + 0.58 * out) * 1.5;
        let hb = { x: -4.5, y: gg.by + gg.ry * 0.3, s: gs };
        let hf = { x: gg.rx + 5.5, y: gg.by - gg.ry * 0.2, s: gs };
        if (intro || threat) {
            hb = { x: 1, y: gg.by - gg.ry * 1.05 + Math.sin(t * 9) * 2, s: gs };
            hf = { x: gg.rx + 3, y: gg.by - gg.ry * 0.95 - Math.sin(t * 9) * 2, s: gs };
        }
        if (wind) {
            hb = { x: -1, y: gg.by - gg.ry * 0.6, s: gs };
            hf = { x: gg.rx - 5 - wind * 15, y: gg.by - gg.ry * 0.7 - wind * 7, s: gs };
        }
        if (punch) {
            hb = { x: -8, y: gg.by - gg.ry * 0.4, s: gs };
            hf = { x: gg.rx + 17, y: gg.by + gg.ry * 0.05, s: gs };
        }
        if (rollWind) {
            hb = { x: -3, y: gg.by - gg.ry * 0.5, s: gs };
            hf = { x: gg.rx - 2, y: gg.by - gg.ry * 0.5, s: gs };
        }
        if (dizzy) {
            const sway = Math.sin(t * 5) * 2.6;
            hb = { x: -9 + sway, y: gg.by + gg.ry * 0.8, s: gs };
            hf = { x: gg.rx + 6 + sway, y: gg.by + gg.ry * 0.85, s: gs };
        }
        const feet = [
            Math.max(0, Math.sin(this.step * 2)) * 2.6,
            Math.max(0, Math.sin(this.step * 2 + 2.1)) * 2.6,
            Math.max(0, Math.sin(this.step * 2 + 1.05)) * 2.6,
            Math.max(0, Math.sin(this.step * 2 + 3.15)) * 2.6,
        ];
        ctx.save();
        Kit915.scaleAt(ctx, 0, 0, 1 + squ, 1 - squ);
        if (st === 'rollWind') ctx.translate(Math.sin(t * 46) * 2.6, 0);        // Vorwarnung: er zittert
        ctx.scale(this.face * S, S);
        if (p2 && !dead) Art.glow(ctx, 0, gg.by, 34, ArmadilloCfg.redGlove, 0.15 * this.angry + 0.06 * Math.sin(t * 6));
        const mood = dead ? 'dead' : dizzy ? 'dizzy'
            : (punch || wind || rollWind || intro || threat) ? 'open' : rest ? 'tired' : 'angry';
        ArmadilloArt.figure(ctx, {
            c: C_KING, lw: 0.8, t, bob, ball, mood, feet, red: p2,
            gloves: { b: hb, f: hf }, glow: (punch || wind > 0.55) && !dead ? ArmadilloCfg.redGlove : null,
            look: { x: this.look.x * this.face, y: this.look.y },
            spin: this.spin * ball,
        });
        ctx.restore();
        // Krone aus Sandstein: bleibt aufrecht stehen, auch wenn der König zur Kugel gerollt ist
        if (!dead) {
            const kx = gg.rx * (0.8 - 0.62 * ball) * S * this.face;
            const ky = (gg.by - gg.ry * (0.52 + 0.5 * ball)) * S;
            ArmadilloArt.crown(ctx, kx, ky, 1.1 * S, intro ? 0.5 + 0.3 * Math.sin(t * 5) : (p2 ? 0.24 : 0.12));
        }
        if (dizzy && !dead) LateWorldArt.dizzy(ctx, 0, (gg.by - gg.ry) * S - 20, 30, 4.8);
    }
}

BossGiantArmadillo.CYCLE1 = ['punch', 'roll', 'walk', 'punch'];
BossGiantArmadillo.CYCLE2 = ['roll', 'punch', 'roll', 'walk'];
