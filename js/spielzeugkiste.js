// ── Welt 74: Spielzeugkiste (ausgedacht von Claude, 02.12.2026) ──
// Ein riesiges Kinderzimmer: Holzboden, Waende aus bunten Bauklötzen, Murmeln, Fenster
// (Aussehen: theme 'spielzeugkiste' in js/world.js, Gegend 78 in js/weltkarte.js).
//
// Gegner, zwei Arten:
//   SzkMaus   – Aufziehmaus aus grauem Blech mit Aufziehschluessel auf dem Ruecken. Sieht sie Mark,
//               spannt sie sich an (zwei Pfeilspitzen zeigen die Richtung), dann flitzt sie genau dort-
//               hin los; an einer Wand bleibt sie stehen und schuettelt sich kurz.
//   SzkSoldat – Zinnsoldat mit Korkengewehr. Er sagt die Bahn als roten Streifen an, dann schießt er
//               einen Korken genau diese Bahn lang.
// Schluesseltraeger: SzkGoldmaus – goldene Aufziehmaus mit roter Schleife, zaeher und flinker.
// Boss „Springteufel Boing“ (SzkBoing, 146 LP vor der zentralen Hochrechnung in js/main.js): Clownskopf
// mit Narrenkappe und Kragen auf einer Feder in einer blauen Sternenkiste.
//   Riesensprung – Landestelle wird als Schattenkreis angesagt, dann springt er hin und die kleine
//                  Stosswelle zieht genau in diesem Kreis ein halbes Herz ab.
//   Kreiselwurf  – drei Richtungsstrahlen ab der Kiste werden angesagt, dann sausen drei Kreisel genau
//                  dort los, prallen an den Waenden ab und hoeren nach einigen Sekunden von selbst auf.
// Phase 2 (halbe LP): schneller, kuerzere Ansagen (dank BOSS_TELL_MIN in js/main.js nie unter 0,35 s
// echte Sichtbarkeit), kuerzere Pausen, die Kreisel laufen laenger.
//
// Schaden und Zustaende: Gegnerberuehrung 1, Korken 1, Stosswelle 2, Kreisel 1 (1 = ein Viertel Herz).
// Den Springteufel macht die Beruehrung selbst nicht weh (contactDamage false) – gefaehrlich sind nur
// sein Sprung und seine Kreisel, genau wie angesagt.
// Kein Gift, kein Schlaf, kein Schleim, keine Betaeubung, kein neuer Zustand.
// Ansage = Treffer: Der Ansagekreis hat exakt den Radius der Stosswelle (Abstand vom Mittelpunkt), die
// angesagte Bahn ist genau so breit wie der Trefferstreifen eines Korkens (Korkenradius + Marks halbe
// Breite) und endet, wo die Bahn endet.
//
// Aussehen uebernommen aus welten-entwurf.html (?w=74: aufziehmaus, zinnsoldat, springteufel, kreisel),
// Maße auf die Figurgroessen im Spiel umgerechnet. Bodenschatten zeichnet die Engine (js/main.js).

const SzkCfg = {
    tin: '#c9d1de', tinDark: '#8a96aa', tinInk: '#4a5468',
    gold: '#ffd23f', goldLight: '#fff1a8', goldDark: '#e0a010', goldInk: '#8a6a00',
    red: '#e0262f', redInk: '#6e0a14',
    green: '#2fbf5f',
    blue: '#3aa7ff', blueInk: '#14307a',
    pink: '#ff5aa0', violet: '#a877ff', violetInk: '#3a1a6a',
    wood: '#7a4a1a', cork: '#d8a860',
    skin: '#ffcfa0', face: '#ffe6cc', ink: '#1d1433',
    eye: '#2f6bff', keyMetal: '#c98a3a',
    warn: '#ff3d5a',
};

const SZK_MARK_HALF = 14;             // Marks halbe Breite (28/2) – dieselbe Zahl wie in js/beaver.js
const SZK_CORK_R = 6;                 // Radius eines Korkens
const SZK_CORK_LANE_W = 2 * (SZK_CORK_R + SZK_MARK_HALF);   // angesagte Bahnbreite = Trefferstreifen
const SZK_CORK_SP = 250;              // Korken-Tempo (Welt-Einheiten pro Sekunde)
const SZK_CORK_REACH = 215;           // weiter zielt kein Soldat
const SZK_CORK_MAX = 190;             // laengste angesagte Bahn
const SZK_CORK_CAP = 26;              // hoechstens so viele Korken zugleich
const SZK_JUMP_R = 56;                // Radius des Ansagekreises = Radius der Stosswelle
const SZK_TOP_R = 11;                 // Radius eines Kreisels (Zeichnung = Treffer)
const SZK_TOP_CAP = 9;                // hoechstens so viele Kreisel zugleich
const SZK_TOP_LIFE = 3.0;             // „einige Sekunden durch den Raum“ (Phase 2: 3,8 s)

// ══════════════════════════════════════════
// ── Helfer dieser Welt (Zielen, Treffen, Zeichnen) ──
// ══════════════════════════════════════════

const SzkArt = {
    // ── Engine-Rueckmeldung ──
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

    text(x, y, str, color, size, life) {
        if (typeof FX !== 'undefined') FX.text(x, y, str, color, size || 11, { life: life || 1.2 });
    },

    // ── Ziele ──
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
        this.burst(c.x + (c.w || 20) / 2, c.y + (c.h || 20) / 2, [SzkCfg.gold, '#ffffff'], 9, 130, 0.42, { kind: 'star' });
    },

    targets(player) {
        const out = [];
        if (player && !player.dead) {
            out.push({ ref: player, x: player.x + player.w / 2, y: player.y + player.h / 2, isPlayer: true });
        }
        for (const c of this.companions()) {
            out.push({ ref: c, x: c.x + (c.w || 20) / 2, y: c.y + (c.h || 20) / 2 });
        }
        return out;
    },

    nearTarget(player, x, y, maxD) {
        let best = null;
        for (const t of this.targets(player)) {
            const d = Math.hypot(t.x - x, t.y - y);
            if (d > maxD) continue;
            if (!best || d < best.d) best = { t, d };
        }
        return best;
    },

    // Flächenschaden im Kreis: jeder höchstens einmal (hit-Liste). Getroffen wird, wessen Mittelpunkt
    // innerhalb des angesagten Kreises liegt – Trefferbereich = Ansagebereich.
    circleHit(x, y, R, amount, force, hit) {
        const player = typeof Game !== 'undefined' ? Game.player : null;
        let getroffen = 0;
        for (const t of this.targets(player)) {
            if (hit && hit.indexOf(t.ref) >= 0) continue;
            if (t.ref.dead || t.ref.koTimer > 0) continue;
            if (Math.hypot(t.x - x, t.y - y) > R) continue;
            if (hit) hit.push(t.ref);
            getroffen++;
            if (t.isPlayer) this.hurt(t.ref, amount, Math.atan2(t.y - y, t.x - x), force);
            else this.hitCompanion(t.ref, amount);
        }
        return getroffen;
    },

    // Streifenschaden entlang der angesagten Bahn: von (x, y) in Richtung a ueber `len` Einheiten,
    // `reach` ist genau die halbe Breite des rot angesagten Streifens.
    laneHit(x, y, a, len, reach, amount, force, hit) {
        const player = typeof Game !== 'undefined' ? Game.player : null;
        const ca = Math.cos(a), sa = Math.sin(a);
        let getroffen = 0;
        for (const t of this.targets(player)) {
            if (hit && hit.indexOf(t.ref) >= 0) continue;
            if (t.ref.dead || t.ref.koTimer > 0) continue;
            const px = t.x - x, py = t.y - y;
            const along = px * ca + py * sa;
            if (along < -reach || along > len + reach) continue;
            if (Math.abs(-px * sa + py * ca) > reach) continue;
            if (hit) hit.push(t.ref);
            getroffen++;
            if (t.isPlayer) this.hurt(t.ref, amount, Math.atan2(py, px), force);
            else this.hitCompanion(t.ref, amount);
        }
        return getroffen;
    },

    // ── Raum und Wände ──
    room(world) {
        if (typeof Game === 'undefined' || !Game.bossActive || Game.world !== world ||
            typeof Game._bossRoomRect !== 'function') return null;
        return Game._bossRoomRect();
    },

    clampToRoom(e, world) {
        const r = this.room(world);
        if (!r) return;
        e.x = clamp(e.x, r.x + 2, r.x + r.w - e.w - 2);
        e.y = clamp(e.y, r.y + 2, r.y + r.h - e.h - 2);
    },

    free(world, x, y, r) {
        if (!world || !world.collideRect) return true;
        return world.collideRect({ x: x - r, y: y - r, w: r * 2, h: r * 2 }).length === 0;
    },

    // Wie weit ist es bis zur Wand? (Länge der angesagten Bahn)
    laneLength(world, x, y, a, max) {
        if (!world || !world.collideRect) return max;
        const ca = Math.cos(a), sa = Math.sin(a);
        for (let d = 10; d <= max; d += 6) {
            if (!this.free(world, x + ca * d, y + sa * d, 8)) return Math.max(0, d - 6);
        }
        return max;
    },

    // Zielpunkt so ins Boss-Raum-Innere schieben, dass die Figur vollstaendig hineinpasst
    roomPoint(e, world, x, y) {
        const r = this.room(world);
        if (!r) return { x, y };
        return {
            x: clamp(x, r.x + e.w / 2 + 4, r.x + r.w - e.w / 2 - 4),
            y: clamp(y, r.y + e.h / 2 + 4, r.y + r.h - e.h / 2 - 4),
        };
    },

    // ── kleine Zeichenhelfer (arbeiten im Maßstab der Figur) ──
    disc(ctx, x, y, r, color, lw, ink) {
        ctx.beginPath();
        ctx.arc(x, y, Math.max(0.1, r), 0, TAU);
        ctx.fillStyle = color;
        ctx.fill();
        if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = ink || Art.ink(color); ctx.stroke(); }
    },

    oval(ctx, x, y, rx, ry, rot, color, lw, ink) {
        ctx.beginPath();
        ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU);
        ctx.fillStyle = color;
        ctx.fill();
        if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = ink || Art.ink(color); ctx.stroke(); }
    },

    stick(ctx, x1, y1, x2, y2, width, color, lw, ink) {
        Art.limb(ctx, x1, y1, x2, y2, width, color, { lineWidth: lw || 1.6, outline: ink || Art.ink(color) });
    },

    // ── Aufziehmaus von der Seite, Fußpunkt (0, 0), Blick nach +x ──
    // Blechbody, zwei Pfoten, großes Ohr, Aufziehschluessel auf dem Ruecken, dünner Blechwanz.
    // p = { t, face, gold, key (Drehwinkel), coil (0..1 Anspannung), dash (0..1), look, dead }
    mouse(ctx, p) {
        const k = 0.34, lw = 1.6 / k;
        const t = p.t, gold = !!p.gold;
        const fell = gold ? SzkCfg.gold : SzkCfg.tin;
        const ink = gold ? SzkCfg.goldInk : SzkCfg.tinInk;
        const coil = p.coil || 0, dash = p.dash || 0;
        ctx.save();
        ctx.scale((p.face || 1) * k, k);
        Kit915.scaleAt(ctx, 0, 0, 1 + coil * 0.16 + dash * 0.1, 1 - coil * 0.14);
        // Pfoten (hinter dem Blech)
        const run = Math.sin(t * (dash ? 26 : 7)) * (dash ? 5 : 2);
        for (const [dx, ph] of [[-16, 1], [14, -1]]) {
            this.disc(ctx, dx + run * ph, -6, 7, '#2a2a36', lw * 0.6, '#141020');
        }
        // Schwanz (duenner Blechdraht)
        const sw = Math.sin(t * 4) * 4;
        this.stick(ctx, -34, -10, -50, -20 - sw, 4.2, SzkCfg.tinDark, lw, SzkCfg.tinInk);
        this.stick(ctx, -50, -20 - sw, -56, -34 - sw, 3.4, SzkCfg.tinDark, lw, SzkCfg.tinInk);
        // Blechbody
        Art.shape(ctx, c => {
            c.moveTo(-34, -6);
            c.quadraticCurveTo(-30, -52, 10, -46);
            c.quadraticCurveTo(40, -40, 42, -16);
            c.quadraticCurveTo(10, -4, -34, -6);
            c.closePath();
        }, { x: -34, y: -52, w: 76, h: 48 }, fell, { lineWidth: lw, outline: ink, glossy: true });
        Art.shine(ctx, -6, -40, 13, 5, -0.3, 0.38);
        // Aufziehschluessel auf dem Ruecken (dreht sich beim Spannen und Ablaufen)
        ctx.save();
        ctx.translate(-8, -48);
        ctx.rotate(p.key || 0);
        this.stick(ctx, 0, 2, 0, -15, 4.6, SzkCfg.keyMetal, lw, '#5a3a10');
        this.oval(ctx, -8, -19, 8, 5, 0, SzkCfg.gold, lw, SzkCfg.goldInk);
        this.oval(ctx, 8, -19, 8, 5, 0, SzkCfg.gold, lw, SzkCfg.goldInk);
        ctx.restore();
        // Ohr, Auge, Nase
        this.disc(ctx, 30, -46, 10, gold ? SzkCfg.goldLight : '#ffb3d1', lw, ink);
        this.disc(ctx, 30, -46, 4.4, Art.dark(gold ? SzkCfg.goldDark : '#e0799a', 0.2), 0);
        Art.eye(ctx, 33, -28, 5.4, p.look || { x: 0.6, y: 0 }, {
            lid: ink, iris: gold ? '#8a5a00' : '#3a2a4a', open: p.dead ? 0.1 : 1,
            angry: dash > 0 || coil > 0.4, brow: ink,
        });
        this.disc(ctx, 46, -20, 4.4, SzkCfg.pink, lw * 0.7, ink);
        Art.blush(ctx, 28, -18, 3.4, 7, gold ? '#ff9a3f' : '#ff7aa8');
        Art.mouth(ctx, 40, -11, 7, dash ? 'open' : 'smile', { color: ink });
        // Rote Schleife (nur die goldene Schluesseltraegerin)
        if (gold) {
            for (const d of [-1, 1]) {
                Art.shape(ctx, c => {
                    c.moveTo(16, -52);
                    c.lineTo(16 + d * 12, -64);
                    c.lineTo(16 + d * 12, -46);
                    c.closePath();
                }, { x: 4, y: -64, w: 24, h: 18 }, SzkCfg.red, { lineWidth: lw * 0.8, outline: SzkCfg.redInk });
            }
            this.disc(ctx, 16, -53, 3.6, Art.light(SzkCfg.red, 0.25), lw * 0.7, SzkCfg.redInk);
        }
        ctx.restore();
    },

    // ── Zinnsoldat von vorn, Fußpunkt (0, 0) ──
    // Gruener Sockel, schwarze Stiefel, roter Rock mit gelader Schaerpe, Pfirsichkopf mit hoher
    // Muetze, Korkengewehr nach vorn. p = { t, face, aim (0..1 Anlegen), shot (0..1 Rueckstoss), dead }
    soldier(ctx, p) {
        const k = 0.33, lw = 1.6 / k;
        const t = p.t;
        ctx.save();
        ctx.scale((p.face || 1) * k, k);
        const kick = p.shot ? p.shot * 9 : 0;
        ctx.translate(p.aim ? -p.aim * 4 : 0, 0);
        // Sockel und Stiefel
        this.oval(ctx, 0, -4, 20, 6.5, 0, SzkCfg.green, lw, '#0f6a30');
        ctx.fillStyle = '#1d1d28';
        for (const dx of [-7, 7]) {
            ctx.beginPath();
            ctx.roundRect(dx - 5, -36, 10, 30, 3);
            ctx.fill();
        }
        // Rock mit Schaerpe
        Art.shape(ctx, c => { c.roundRect(-16, -72, 32, 38, 6); },
            { x: -16, y: -72, w: 32, h: 38 }, SzkCfg.red, { lineWidth: lw, outline: SzkCfg.redInk, linear: true });
        this.stick(ctx, -16, -60, 16, -48, 4.5, SzkCfg.gold, lw, SzkCfg.goldInk);
        for (const dy of [-64, -55, -46]) this.disc(ctx, 0, dy, 2.4, SzkCfg.gold, lw * 0.5, SzkCfg.goldInk);
        // Kopf mit Muetze
        this.disc(ctx, 0, -84, 13, SzkCfg.skin, lw, '#8a4a2a');
        Art.blush(ctx, 0, -81, 3.2, 6.4, '#ff7aa8');
        for (const side of ['left', 'right']) {
            const dx = side === 'left' ? -4.6 : 4.6;
            Art.eye(ctx, dx, -87, 3, { x: 0.6, y: 0 }, {
                lid: '#2a1a10', open: p.dead ? 0.1 : (p.aim ? 1 : Art.blink(t + dx)), side,
            });
        }
        Art.mouth(ctx, 0, -76, 6, p.aim || p.shot ? 'o' : 'smile', { color: '#8a4a2a' });
        Art.shape(ctx, c => { c.roundRect(-12, -124, 24, 36, 8); },
            { x: -12, y: -124, w: 24, h: 36 }, '#1d1d28', { lineWidth: lw, outline: '#08060f', linear: true });
        this.oval(ctx, 0, -90, 14, 4, 0, SzkCfg.gold, lw * 0.7, SzkCfg.goldInk);
        this.disc(ctx, 0, -116, 3.4, SzkCfg.red, lw * 0.6, SzkCfg.redInk);
        // Korkengewehr (Lauf nach vorn, rutscht beim Schuss zurueck)
        const bx = 10 - kick, by = -56;
        this.stick(ctx, bx, by, bx + 36, by - 8, 6, SzkCfg.wood, lw, '#3a200a');
        this.stick(ctx, bx + 6, by + 7, bx + 15, by - 2, 4, Art.dark(SzkCfg.wood, 0.25), lw, '#3a200a');
        this.oval(ctx, bx + 41, by - 9, 5.4, 4.4, -0.22, SzkCfg.cork, lw * 0.8, SzkCfg.wood);
        if (p.shot) Art.sparkle(ctx, bx + 50, by - 10, 7 * p.shot, '#ffffff', p.shot);
        ctx.restore();
    },

    // ── Springteufel „Boing“: Clownskopf auf einer Feder in einer blauen Sternenkiste ──
    // Fußpunkt (0, 0) = Unterkante der Kiste.
    // p = { t, face, phase, crouch (0..1), lift (0..1 in der Luft), land (0..1), throw (0..1), look, dead }
    boing(ctx, p) {
        const k = 0.24, lw = 1.6 / k;
        const t = p.t;
        const crouch = p.crouch || 0, lift = p.lift || 0, land = p.land || 0, throwK = p.throw || 0;
        ctx.save();
        ctx.scale((p.face || 1) * k, k);
        const stretch = 1 + lift * 0.34 - crouch * 0.2;
        ctx.save();
        Kit915.scaleAt(ctx, 0, 0, 1 + crouch * 0.1 + land * 0.13, 1 - crouch * 0.1 - land * 0.13);
        // ── Kiste (blaue Sternenkiste) ──
        Art.shape(ctx, c => { c.rect(-120, -150, 240, 150); },
            { x: -120, y: -150, w: 240, h: 150 }, SzkCfg.blue,
            { lineWidth: lw * 1.15, outline: SzkCfg.blueInk, linear: true });
        ctx.fillStyle = SzkCfg.gold;
        for (let i = 0; i < 3; i++) ctx.fillRect(-120, -140 + i * 50, 240, 10);
        Art.star(ctx, -60, -74, 22, SzkCfg.pink, { lineWidth: lw * 0.8 });
        Art.star(ctx, 60, -74, 22, '#5fe04a', { lineWidth: lw * 0.8, rot: 0.5 });
        // halb aufgeklappter Deckel
        Art.shape(ctx, c => {
            c.moveTo(-130, -150);
            c.lineTo(-176, -236);
            c.lineTo(-36, -150);
            c.closePath();
        }, { x: -176, y: -236, w: 140, h: 86 }, SzkCfg.blue, { lineWidth: lw, outline: SzkCfg.blueInk });
        // ── Feder (Zickzack), streckt und staucht sich ──
        ctx.save();
        ctx.translate(0, -150);
        ctx.scale(1, stretch);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (let i = 0; i <= 8; i++) ctx.lineTo((i % 2 ? 26 : -26), -i * 20);
        ctx.strokeStyle = SzkCfg.blueInk;
        ctx.lineWidth = 10 + lw * 2;
        ctx.stroke();
        ctx.strokeStyle = SzkCfg.tin;
        ctx.lineWidth = 10;
        ctx.stroke();
        ctx.restore();
        // ── Koerper und Clownskopf oben auf der Feder ──
        ctx.save();
        ctx.translate(0, -(stretch - 1) * 150);
        Art.shape(ctx, c => {
            c.moveTo(-50, -310);
            c.quadraticCurveTo(0, -340, 50, -310);
            c.lineTo(36, -250);
            c.quadraticCurveTo(0, -236, -36, -250);
            c.closePath();
        }, { x: -50, y: -340, w: 100, h: 104 }, SzkCfg.violet, { lineWidth: lw * 1.1, outline: SzkCfg.violetInk });
        // Kragen aus abwechselnden Bommeln
        for (let i = 0; i < 8; i++) {
            const a = Math.PI * (0.1 + i * 0.1);
            this.disc(ctx, Math.cos(a) * 70, -318 + Math.sin(a) * 6 + Math.sin(t * 3 + i) * 2.4, 18,
                i % 2 ? SzkCfg.pink : SzkCfg.gold, lw, i % 2 ? '#6a1a4a' : SzkCfg.goldInk);
        }
        this.disc(ctx, 0, -380, 70, SzkCfg.face, lw * 1.25, '#8a4a2a');
        Art.shine(ctx, -24, -412, 20, 11, -0.5, 0.32);
        // Narrenkappe mit zwei Zipfeln und Gloeckchen
        for (const d of [-1, 1]) {
            const col = d < 0 ? SzkCfg.red : SzkCfg.green;
            const sway = Math.sin(t * 2.2 + d) * 6 - throwK * d * 16;
            Art.shape(ctx, c => {
                c.moveTo(d * 8, -440);
                c.quadraticCurveTo(d * 60, -500 + sway, d * 112, -452 + sway);
                c.quadraticCurveTo(d * 60, -462 + sway, d * 50, -420);
                c.closePath();
            }, { x: -112, y: -500, w: 224, h: 86 }, col, { lineWidth: lw, outline: '#3a1010' });
            this.disc(ctx, d * 114, -450 + sway, 12, SzkCfg.gold, lw, SzkCfg.goldInk);
        }
        for (const dx of [-26, 26]) {
            Art.eye(ctx, dx, -392, 15, p.look || { x: 0, y: 0 }, {
                lid: SzkCfg.ink, iris: SzkCfg.eye, irisSize: 0.52,
                angry: p.phase === 2 || throwK > 0.4,
                side: dx < 0 ? 'left' : 'right',
            });
        }
        this.disc(ctx, 0, -370, 12, SzkCfg.red, lw, SzkCfg.redInk);
        Art.shine(ctx, -4, -374, 4, 3, -0.5, 0.6);
        Art.mouth(ctx, 0, -344, 56, (crouch || lift || throwK) ? 'open' : 'grin', { color: SzkCfg.redInk });
        ctx.restore();
        ctx.restore();
        ctx.restore();
    },

    // ── Kreisel (Wurfgeschoss des Bosses), Mittelpunkt (x, y) in Bildschirmkoordinaten ──
    top(ctx, x, y, r, col, spin) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.sin(spin) * 0.26);
        Art.shape(ctx, c => {
            c.moveTo(-r, -r * 0.3);
            c.lineTo(r, -r * 0.3);
            c.lineTo(0, r);
            c.closePath();
        }, { x: -r, y: -r * 0.3, w: r * 2, h: r * 1.3 }, col, { lineWidth: 1.3, outline: '#2a1a4a', glossy: true });
        Art.body(ctx, 0, -r * 0.3, r, r * 0.35, '#ffffff', { lineWidth: 1.2, outline: '#2a1a4a', highlight: false });
        Art.limb(ctx, 0, -r * 0.6, 0, -r * 1.15, 2.6, SzkCfg.gold, { lineWidth: 1.1, outline: SzkCfg.goldInk });
        ctx.restore();
    },

    // ── Effekte ──
    dustFx(x, y, n) {
        this.burst(x, y, ['#e8d8c0', '#c9b493', '#ffffff'], n, 120, 0.5, { kind: 'dot', gravity: 260 });
    },

    springFx(x, y) {
        this.burst(x, y, [SzkCfg.tin, '#ffffff', SzkCfg.blue], 8, 95, 0.4, { kind: 'spark' });
    },
};

// ══════════════════════════════════════════
// ── Korken (Geschoß der Zinnsoldaten) ──
// ══════════════════════════════════════════

// Fliegt genau die angesagte Bahn lang und zieht auf ihr ein Viertel Herz ab. Eigener Besitzer
// 'lobber' (Muster js/bee.js): die Engine prueft fuer ihn keine Treffer – gerechnet wird hier,
// Mark und die Freunde, ohne jeden Zustand.
class SzkKorken extends Projectile {
    // flug = Strecke, die er wirklich saust; ox/oy = Muendung und bis = Ende der angesagten Bahn.
    // Beides zusammen macht den Flug genau so lang wie die Ansage – kein Korken fliegt ueber den
    // rot angesagten Streifen hinaus.
    constructor(x, y, angle, flug, ox, oy, bis) {
        super(x, y, Math.cos(angle) * SZK_CORK_SP, Math.sin(angle) * SZK_CORK_SP, 0, 'lobber', 110);
        this.radius = SZK_CORK_R;
        this.lifetime = Math.max(0.12, flug / SZK_CORK_SP);
        this.angle = angle;
        this.ox = ox;
        this.oy = oy;
        this.lane = bis;
        this.spin = Math.random() * 10;
        this.hit = [];
        this.dmg = 1;
    }

    update(dt, world) {
        super.update(dt, world);
        if (this.dead) {
            SzkArt.burst(this.x, this.y, [SzkCfg.cork, '#ffffff'], 4, 70, 0.3, { kind: 'dot' });
            return;
        }
        this.spin += dt * 16;
        const player = typeof Game !== 'undefined' ? Game.player : null;
        // Getroffen wird, wer im bereits geflogenen Stueck der angesagten Bahn steht
        const geflogen = Math.min(this.lane, Math.hypot(this.x - this.ox, this.y - this.oy));
        if (SzkArt.laneHit(this.ox, this.oy, this.angle, geflogen, SZK_CORK_R + SZK_MARK_HALF,
            this.dmg, 120, this.hit)) this.dead = true;
    }

    draw(ctx, camera) {
        const p = camera.worldToScreen(this.x, this.y);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(this.angle + Math.sin(this.spin) * 0.3);
        Art.body(ctx, 0, 0, SZK_CORK_R * 1.15, SZK_CORK_R * 0.85, SzkCfg.cork,
            { lineWidth: 1.2, outline: SzkCfg.wood, glossy: true });
        ctx.strokeStyle = Art.dark(SzkCfg.cork, 0.45);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-SZK_CORK_R * 0.35, -SZK_CORK_R * 0.6);
        ctx.lineTo(-SZK_CORK_R * 0.35, SZK_CORK_R * 0.6);
        ctx.stroke();
        ctx.restore();
    }
}

// ══════════════════════════════════════════
// ── Kreisel (wirft der Springteufel) ──
// ══════════════════════════════════════════

// Saust in der angesagten Richtung los, prallt an den Waenden ab und hoeren nach einigen Sekunden von
// selbst auf – auch dann, wenn der Boss vorher besiegt wird (die Engine wirft fremde Geschosse beim
// Sieg aus, zusaetzlich laeuft seine eigene Lebenszeit ab). owner 'lobber': die Engine rechnet ihn
// nicht, er trifft Mark und die Freunde hier selbst.
class SzkKreisel extends Projectile {
    constructor(x, y, angle, speed, life, col) {
        super(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, 0, 'lobber', 130);
        this.radius = SZK_TOP_R;
        this.bouncesLeft = 40;          // die Basis prallt ihn an Wände ab (js/weapons.js)
        this.lifetime = life;
        this.col = col;
        this.spin = Math.random() * 10;
        this.hitCool = 0;
        this.dmg = 1;
        this.pvx = this.vx;
        this.pvy = this.vy;
    }

    update(dt, world) {
        const pvx = this.pvx, pvy = this.pvy;
        super.update(dt, world);
        if (this.dead) return;
        this.spin += dt * 22;
        this.hitCool = Math.max(0, this.hitCool - dt);
        // Abpraller an der Wand sichtbar machen
        if (pvx * this.vx < 0 || pvy * this.vy < 0) {
            SzkArt.burst(this.x, this.y, [this.col, '#ffffff'], 7, 115, 0.34, { kind: 'spark' });
            SzkArt.springFx(this.x, this.y);
            SzkArt.shake(1.4, 0.06);
        }
        this.pvx = this.vx;
        this.pvy = this.vy;
        if (typeof FX !== 'undefined' && Math.random() < dt * 12) {
            SzkArt.burst(this.x, this.y, [this.col, '#ffffff'], 1, 40, 0.28, { kind: 'dot' });
        }
        if (this.hitCool > 0) return;
        const player = typeof Game !== 'undefined' ? Game.player : null;
        for (const t of SzkArt.targets(player)) {
            if (t.ref.dead || t.ref.koTimer > 0) continue;
            if (Math.hypot(t.x - this.x, t.y - this.y) > this.radius + SZK_MARK_HALF) continue;
            const a = Math.atan2(this.vy, this.vx);
            if (t.isPlayer) SzkArt.hurt(t.ref, this.dmg, a, 150);
            else SzkArt.hitCompanion(t.ref, this.dmg);
            this.hitCool = 0.55;        // wer im Kreisel steht, verliert nicht alles auf einmal
            SzkArt.shake(2.4, 0.1);
            break;
        }
    }

    draw(ctx, camera) {
        const p = camera.worldToScreen(this.x, this.y);
        SzkArt.top(ctx, p.x, p.y, this.radius, this.col, this.spin);
    }

    // Schleifspur auf dem Holzboden (unter allen Figuren)
    drawUnder(ctx, camera) {
        const p = camera.worldToScreen(this.x, this.y);
        Art.ring(ctx, p.x, p.y + this.radius * 0.6, this.radius * 0.9, Art.alpha(this.col, 0.45), 1.4);
    }
}

// ══════════════════════════════════════════
// ── Aufziehmaus (normaler Gegner) ──
// ══════════════════════════════════════════

// Graue Blechmaus mit Aufziehschluessel auf dem Ruecken. Sie steht und der Schluessel klickt, sobald
// sie Mark sieht; dann spannt sie sich an (0,5 s = gut 0,38 s echte Zeit, zwei Pfeilspitzen zeigen die
// Richtung an) und flitzt in genau dieser Richtung los. An einer Wand bleibt sie stehen und schuettelt sich kurz.
// Schaden: nur Beruehrung, ein Viertel Herz. Kein Zustand.
class SzkMaus extends Enemy {
    constructor(x, y) {
        super(x, y, 30, 22);
        this.hp = 6;
        this.maxHp = 6;
        this.speed = 74;
        this.damage = 1;
        this.contactDamage = true;
        this.phasesThroughWalls = false;
        this.flying = false;
        this.color = SzkCfg.tin;
        this.fxColor = SzkCfg.gold;
        this.glowColor = null;
        this.detectionRange = 215;
        this.seed = Math.random() * 10;
        this.face = Math.random() < 0.5 ? 1 : -1;
        this.look = { x: 0, y: 0 };
        this.state = 'idle';
        this.stateT = 0;
        this.stateDur = 0;
        this.cool = randRange(0.7, 1.9);
        this.key = 0;
        this.dir = null;
        this.gold = false;
        this._keyInit = false;
        this._engaged = false;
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
        if (this.isKeyGhost && !this._keyInit) {
            // Schluesseltraegerin (main.js setzt das Flag nach dem Erzeugen): golden, zaeher, flinker
            this._keyInit = true;
            this.gold = true;
            this.hp = this.maxHp = 10;
            this.speed = 84;
        }
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        // Der Schluessel laeuft immer ein Stueck mit (Aufzieh-Spielzeug)
        this.key += dt * (this.state === 'wind' ? 9 : this.state === 'dash' ? 13 : 1.8);
        if (this.state !== 'wind' && this.state !== 'dash') {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 7);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 7);
            if (Math.abs(dx) > 5) this.face = dx > 0 ? 1 : -1;
        }
        if (!this._engaged && !player.dead && dist < this.detectionRange) {
            this._engaged = true;
            this.cool = Math.max(this.cool, 0.5);    // erste Sichtung: Luft zum Ausweichen
        }
        this.stateT -= dt;
        switch (this.state) {
            case 'wind':
                if (this.stateT <= 0) {
                    if (!this.dir) { this.cool = 1; this._set('idle', 0); break; }
                    SzkArt.burst(this.centerX(), this.centerY() + 6, [SzkCfg.tin, '#ffffff'], 4, 60, 0.3, { kind: 'dot' });
                    this._set('dash', 0.52);
                }
                break;
            case 'dash': {
                const d = this.dir || { x: this.face, y: 0 };
                const gegenWand = Kit915.rush(this, d.x * this.speed * 3.4 * dt, d.y * this.speed * 3.4 * dt, world);
                if (typeof FX !== 'undefined' && Math.random() < dt * 16) SzkArt.dustFx(this.centerX() - d.x * 9, this.centerY() + 6, 1);
                if (gegenWand) {
                    SzkArt.dustFx(this.centerX(), this.centerY() + 6, 7);
                    SzkArt.shake(1.6, 0.08);
                    this._set('shake', 0.45);
                } else if (this.stateT <= 0) {
                    this.cool = randRange(1.0, 1.9);
                    this._set('idle', 0);
                }
                break;
            }
            case 'shake':
                if (this.stateT <= 0) { this.cool = randRange(0.8, 1.5); this._set('idle', 0); }
                break;
            default:
                this._idle(dt, world, player, dist, dx, dy);
        }
    }

    // Stehen, Schluesselschwingen, langsam weitertapsen – und irgendwann anspannen
    _idle(dt, world, player, dist, dx, dy) {
        let vx = Math.sin(Art.time * 0.9 + this.seed) * 0.5;
        let vy = Math.cos(Art.time * 0.7 + this.seed) * 0.4;
        if (!player.dead && dist > 150) { vx += dx / dist * 0.5; vy += dy / dist * 0.5; }
        else if (!player.dead && dist < 46) { vx -= dx / dist * 0.6; vy -= dy / dist * 0.6; }
        const n = Math.hypot(vx, vy) || 1;
        Kit915.rush(this, (vx / n) * this.speed * 0.34 * dt, (vy / n) * this.speed * 0.34 * dt, world);
        if (player.dead) return;
        this.cool -= dt;
        // Außerhalb ihrer Weite laeuft die Pause nicht ab: sonst wartet beim Wiedersehen
        // ein Sprint ohne jede Vorlaufzeit.
        if (dist > this.detectionRange && this.cool < 0.5) this.cool = 0.5;
        if (this.cool > 0 || dist > this.detectionRange) return;
        // Die Richtung wird in der Ansage festgelegt und danach nicht mehr umgeworfen
        const d = Math.hypot(dx, dy) || 1;
        this.dir = { x: dx / d, y: dy / d };
        if (Math.abs(dx) > 3) this.face = dx > 0 ? 1 : -1;
        // 0,5 s Ansatz – bei FOE_TEMPO 1,3 bleiben gut 0,38 s echte Ansagezeit zum Ausweichen
        this._set('wind', 0.5);
    }

    // Pfeilspitzen zeigen die Richtung des Sprints – genau dahin flitzt sie
    drawUnder(ctx, camera) {
        if (this.dead || this.state !== 'wind' || !this.dir) return;
        const s = camera.worldToScreen(this.centerX(), this.centerY());
        LateWorldArt.chevrons(ctx, s.x, s.y, Math.atan2(this.dir.y, this.dir.x), this._k(), SzkCfg.warn);
    }

    draw(ctx, camera) {
        const pos = camera.worldToScreen(this.x, this.y);
        const cx = pos.x + this.w / 2;
        const foot = pos.y + this.h;
        ctx.save();
        ctx.translate(cx, foot);
        if (this.dead) {
            if (LateWorldArt.deathPop(ctx, this, 0, -6)) {
                SzkArt.mouse(ctx, { t: Art.time + this.seed, face: this.face, gold: this.gold, key: this.key, dead: true });
            }
            ctx.restore();
            return;
        }
        if (this.gold) Art.glow(ctx, 0, -12, 22, SzkCfg.gold, 0.26 + 0.08 * Math.sin(Art.time * 3 + this.seed));
        SzkArt.mouse(ctx, {
            t: Art.time + this.seed,
            face: this.face,
            gold: this.gold,
            key: this.key,
            coil: this.state === 'wind' ? this._k() : 0,
            dash: this.state === 'dash' ? 1 : 0,
            look: { x: this.look.x * this.face, y: this.look.y },
        });
        if (this.state === 'shake') LateWorldArt.dizzy(ctx, 0, -30, 11, 3);
        ctx.restore();
        if (this.isKeyGhost) LateWorldArt.keyBadge(ctx, cx, pos.y - 20 + Math.sin(Art.time * 3 + this.seed) * 2);
    }
}

// ══════════════════════════════════════════
// ── Zinnsoldat (normaler Gegner) ──
// ══════════════════════════════════════════

// Steht am Platz und zielt mit dem Korkengewehr: erst 0,5 s ein roter Bahnstreifen (Breite =
// Trefferstreifen), dann fliegt der Korken genau diese Bahn lang und zieht ein Viertel Herz ab.
// Er rueckt nur kleine Schritte zurueck, wenn Mark zu dicht heran kommt. Kein Zustand.
class SzkSoldat extends Enemy {
    constructor(x, y) {
        super(x, y, 24, 34);
        this.hp = 9;
        this.maxHp = 9;
        this.speed = 40;
        this.damage = 1;
        this.contactDamage = true;
        this.phasesThroughWalls = false;
        this.flying = false;
        this.color = SzkCfg.red;
        this.fxColor = SzkCfg.gold;
        this.glowColor = SzkCfg.green;
        this.detectionRange = 320;
        this.seed = Math.random() * 10;
        this.face = Math.random() < 0.5 ? 1 : -1;
        this.state = 'idle';
        this.stateT = 0;
        this.stateDur = 0;
        this.cool = randRange(0.9, 2.2);
        this.aim = null;              // { x, y, angle, len } – steht fest, ehe der Schuss faellt
    }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    // Muendung: Laufmuendung des Korkengewehrs
    _muzzle() { return { x: this.centerX() + this.face * 15, y: this.y + this.h * 0.42 }; }

    update(dt, world, player) {
        this.baseUpdate(dt, world);
        if (this.dead) return;
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        this.stateT -= dt;
        switch (this.state) {
            case 'aim':
                if (this.stateT <= 0) {
                    if (!this.aim) { this.cool = 1; this._set('idle', 0); break; }
                    this._shoot();
                    this._set('shot', 0.26);
                }
                break;
            case 'shot':
                if (this.stateT <= 0) { this.cool = randRange(1.4, 2.4); this._set('idle', 0); }
                break;
            default:
                this._idle(dt, world, player, dist, dx, dy);
        }
    }

    _idle(dt, world, player, dist, dx, dy) {
        if (!player.dead && dist < 74) {
            Kit915.rush(this, -(dx / dist) * this.speed * dt, -(dy / dist) * this.speed * dt, world);
        } else if (!player.dead) {
            Kit915.rush(this, Math.sin(Art.time * 0.6 + this.seed) * this.speed * 0.16 * dt, 0, world);
        }
        if (!player.dead && Math.abs(dx) > 6) this.face = dx > 0 ? 1 : -1;
        if (player.dead) return;
        this.cool -= dt;
        if (dist > this.detectionRange && this.cool < 0.6) this.cool = 0.6;
        if (this.cool > 0 || dist > this.detectionRange) return;
        const m = this._muzzle();
        const near = SzkArt.nearTarget(player, m.x, m.y, SZK_CORK_REACH);
        if (!near) return;
        const angle = Math.atan2(near.t.y - m.y, near.t.x - m.x);
        const len = SzkArt.laneLength(world, m.x, m.y, angle, Math.min(SZK_CORK_MAX, Math.max(40, near.d + 24)));
        if (len < 34) return;                       // zu dicht dran: keine Bahn, kein Schuss
        this.aim = { x: m.x, y: m.y, angle, len };
        if (Math.abs(Math.cos(angle)) > 0.25) this.face = Math.cos(angle) > 0 ? 1 : -1;
        this._set('aim', 0.5);
    }

    _shoot() {
        const a = this.aim;
        if (!a) return;
        SzkArt.burst(a.x + Math.cos(a.angle) * 22, a.y + Math.sin(a.angle) * 22,
            [SzkCfg.cork, '#ffffff'], 6, 95, 0.3, { kind: 'spark' });
        SzkArt.shake(1.4, 0.07);
        const list = typeof Game !== 'undefined' ? Game.projectiles : null;
        if (!list) return;
        let offen = 0;
        for (const p of list) if (!p.dead && p instanceof SzkKorken) offen++;
        if (offen >= SZK_CORK_CAP) return;
        const VOR = 8;                     // der Korken startet vor der Muendung – dort beginnt auch die Ansage
        list.push(new SzkKorken(a.x + Math.cos(a.angle) * VOR, a.y + Math.sin(a.angle) * VOR,
            a.angle, Math.max(10, a.len - VOR), a.x, a.y, a.len));
    }

    // Der angesagte Bahnstreifen: genau da fliegt der Korken danach lang
    drawUnder(ctx, camera) {
        if (this.dead || !this.aim || (this.state !== 'aim' && this.state !== 'shot')) return;
        const s = camera.worldToScreen(this.aim.x, this.aim.y);
        LateWorldArt.lane(ctx, s.x, s.y, this.aim.angle, this.aim.len, SZK_CORK_LANE_W, this._k(), SzkCfg.warn);
    }

    draw(ctx, camera) {
        const pos = camera.worldToScreen(this.x, this.y);
        const cx = pos.x + this.w / 2;
        const foot = pos.y + this.h;
        ctx.save();
        ctx.translate(cx, foot);
        if (this.dead) {
            if (LateWorldArt.deathPop(ctx, this, 0, -10)) {
                SzkArt.soldier(ctx, { t: Art.time + this.seed, face: this.face, dead: true });
            }
            ctx.restore();
            return;
        }
        SzkArt.soldier(ctx, {
            t: Art.time + this.seed,
            face: this.face,
            aim: this.state === 'aim' ? this._k() : (this.state === 'shot' ? 1 : 0),
            shot: this.state === 'shot' ? clamp(this.stateT / 0.26, 0, 1) : 0,
        });
        ctx.restore();
    }
}

// ══════════════════════════════════════════
// ── Goldene Aufziehmaus (Schlüsselträgerin) ──
// ══════════════════════════════════════════

// Dieselbe Maus in goldenem Blech mit roter Schleife: mehr Leben, etwas schneller, sonst gleich.
class SzkGoldmaus extends SzkMaus {
    constructor(x, y) {
        super(x, y);
        this.gold = true;
        this.hp = 10;
        this.maxHp = 10;
        this.speed = 84;
        this.color = SzkCfg.gold;
        this.fxColor = SzkCfg.red;               // die rote Schleife
        this.glowColor = SzkCfg.goldLight;
    }
}

// ══════════════════════════════════════════
// ── Boss: Springteufel „Boing“ (Endgegner Welt 74) ──
// ══════════════════════════════════════════

// Clownskopf mit Narrenkappe und Kragen auf einer Feder in einer blauen Sternenkiste, 146 LP vor der
// zentralen Hochrechnung. Bleibt im Boss-Raum, kein Beruehrungsschaden – beide Angriffe sind angesagt:
//   Riesensprung – Schattenkreis am Boden (Landestelle), dann springt er hin; die kleine Stosswelle
//                  zieht genau in diesem Kreis ein halbes Herz ab.
//   Kreiselwurf  – drei Richtungsstrahlen ab der Kiste, dann sausen drei Kreisel genau dort los, prallen
//                  an den Waenden ab und hoeren nach einigen Sekunden von selbst auf (ein Viertel Herz
//                  pro Treffer, bei derselben Figur hoechstens alle 0,55 s).
// Phase 2 (halbe LP): schneller, kuerzere Ansagen und Pausen, die Kreisel laufen laenger.
// Die Ansage- und Flug-Zustaende enden auf 'Wind' bzw. 'Hold', damit js/main.js sie als Vorwarnung
// erkennt (BOSS_TELL_STATE) und mindestens BOSS_TELL_MIN Sekunden echt sichtbar haelt.
class SzkBoing extends Enemy {
    constructor(x, y) {
        super(x, y, 62, 104);
        this.hp = 146;
        this.maxHp = 146;
        this.speed = 44;
        this.isBoss = true;
        this.contactDamage = false;         // Schaden kommt nur aus den beiden angesagten Angriffen
        this.phasesThroughWalls = false;
        this.flying = true;
        this.shadow = { rx: 34, ry: 12, dy: 50, alpha: 0.26 };
        this.fxColor = SzkCfg.pink;
        this.seed = Math.random() * 10;
        this.face = 1;
        this.look = { x: 0, y: 0 };
        this.phase = 1;
        this.state = 'intro';
        this.stateT = 1.7;
        this.stateDur = 1.7;
        this.seq = 0;
        this.cool = 0.8;
        this.step = 0;
        // Riesensprung
        this.land = null;                   // { x, y } Landestelle = Mittelpunkt des Ansagekreises
        this.landR = SZK_JUMP_R;
        this.jumpFrom = null;
        this.jumpHits = [];
        // Kreiselwurf
        this.topDirs = null;                // drei Richtungen – stehen fest, ehe der erste Kreisel fliegt
    }

    static room(world) { return SzkArt.room(world); }

    _cycle() {
        return this.phase === 2 ? ['jump', 'tops', 'jump', 'tops'] : ['jump', 'tops', 'breath'];
    }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    _p2() { return this.phase === 2; }

    // Mündung: oben an der Kiste – dort starten die Kreisel und von dort gehen die Ansagestrahlen aus
    _muzzle() { return { x: this.centerX(), y: this.y + this.h * 0.5 }; }

    // 0..1: wie hoch er gerade ueber der Erde haengt
    _lift() {
        if (this.state !== 'jumpUpHold') return 0;
        return Math.sin(Math.PI * (1 - clamp(this.stateT / (this.stateDur || 0.4), 0, 1)));
    }

    update(dt, world, player) {
        this.baseUpdate(dt, world);
        if (this.dead) { this.land = null; this.topDirs = null; return; }
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        if (this.phase === 1 && this.hp <= this.maxHp * 0.5) {
            this.phase = 2;
            this.speed = 60;
            SzkArt.burst(mx, my - 26, [SzkCfg.pink, SzkCfg.gold, '#ffffff'], 26, 215, 0.7, { kind: 'star' });
            SzkArt.ring(mx, my, SzkCfg.pink, 110, 0.6, 6);
            SzkArt.shake(8, 0.45);
            SzkArt.text(mx, my - 96, 'Boing wird wild!', SzkCfg.gold, 13, 1.5);
        }
        const still = this.state === 'intro' || this.state === 'jumpWind' || this.state === 'jumpUpHold' ||
            this.state === 'jumpLandHold' || this.state === 'topWind';
        if (!still) {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 6);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 6);
            if (Math.abs(dx) > 12) this.face = dx > 0 ? 1 : -1;
        }
        this.stateT -= dt;
        switch (this.state) {
            case 'intro':
                if (this.stateT <= 0) this._set('walk', 0);
                break;
            case 'walk':
                this._walk(dt, world, player, dist, dx, dy);
                break;
            case 'jumpWind':
                // Er hockt sich in die Kiste; die Landestelle bleibt, wie sie angesagt wurde
                if (this.stateT <= 0) {
                    if (!this.land) { this.cool = this._p2() ? 0.4 : 0.7; this._set('walk', 0); break; }
                    this.jumpFrom = { x: this.x, y: this.y };
                    this.jumpHits = [];
                    SzkArt.springFx(this.centerX(), this.y + this.h - 6);
                    this._set('jumpUpHold', 0.4);
                }
                break;
            case 'jumpUpHold': {
                const k = 1 - clamp(this.stateT / (this.stateDur || 0.4), 0, 1);
                if (this.jumpFrom && this.land) {
                    this.x = this.jumpFrom.x + ((this.land.x - this.w / 2) - this.jumpFrom.x) * k;
                    this.y = this.jumpFrom.y + ((this.land.y - this.h / 2) - this.jumpFrom.y) * k;
                }
                if (this.stateT <= 0) this._land();
                break;
            }
            case 'jumpLandHold':
                if (this.stateT <= 0) this._afterBig();
                break;
            case 'topWind':
                if (this.stateT <= 0) {
                    if (!this.topDirs) { this.cool = this._p2() ? 0.4 : 0.7; this._set('walk', 0); break; }
                    this._throwTops();
                    this._set('topThrowHold', 0.45);
                }
                break;
            case 'topThrowHold':
                if (this.stateT <= 0) this._afterBig();
                break;
            default:                        // 'breath'
                if (this.stateT <= 0) this._set('walk', 0);
        }
        this._shadowShape();
        SzkArt.clampToRoom(this, world);
    }

    // Schatten kleiner, solange er in der Luft ist
    _shadowShape() {
        const luft = this._lift();
        this.shadow.rx = 34 - luft * 12;
        this.shadow.ry = 12 - luft * 5;
        this.shadow.alpha = 0.26 - luft * 0.1;
    }

    // ── Bewegung im Raum, dann der naechste große Angriff ──
    _walk(dt, world, player, dist, dx, dy) {
        if (player.dead) { this.step += dt * 1.6; return; }
        this.step += dt * 3;
        let vx = 0, vy = 0;
        if (dist > 150) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 84) { vx = -dx / dist; vy = -dy / dist; }
        else {
            const s = this.seed > 5 ? 1 : -1;
            vx = (-dy / dist) * s * 0.8;
            vy = (dx / dist) * s * 0.8;
        }
        vx += Math.sin(this.step * 1.7) * 0.22;
        vy += Math.cos(this.step * 2.2) * 0.22;
        Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
        this.cool -= dt;
        if (this.cool > 0) return;
        const cyc = this._cycle();
        const what = cyc[this.seq % cyc.length];
        this.seq++;
        if (what === 'jump') this._startJump(player, world);
        else if (what === 'tops') this._startTops(player);
        else this.cool = this._p2() ? 0.45 : 0.95;      // bewusste Verschnaufpause
    }

    // ── a) Riesensprung auf eine angesagte Schattenkreis-Stelle ──
    _startJump(player, world) {
        this.land = null;
        const near = SzkArt.nearTarget(player, this.centerX(), this.centerY(), 460);
        if (!near) { this.cool = this._p2() ? 0.4 : 0.8; return; }     // kein Ziel: Angriff bleibt aus
        this.land = SzkArt.roomPoint(this, world, near.t.x, near.t.y);
        this.landR = SZK_JUMP_R;
        this._set('jumpWind', this._p2() ? 0.6 : 0.88);
    }

    // Er landet genau in der Mitte des angesagten Kreises – die Stosswelle hat denselben Radius.
    _land() {
        const b = this.land;
        if (!b) { this._afterBig(); return; }
        this.x = b.x - this.w / 2;
        this.y = b.y - this.h / 2;
        SzkArt.circleHit(b.x, b.y, this.landR, 2, 210, this.jumpHits);
        SzkArt.ring(b.x, b.y, SzkCfg.pink, this.landR, 0.3, 4);
        SzkArt.ring(b.x, b.y, '#ffffff', this.landR * 0.6, 0.22, 3);
        SzkArt.dustFx(b.x, b.y + 6, 16);
        SzkArt.shake(7, 0.28);
        this._set('jumpLandHold', 0.5);
    }

    // ── b) Kreiselwurf: drei Richtungen werden angesagt, dann fliegen genau diese drei Kreisel ──
    _startTops(player) {
        this.topDirs = null;
        const m = this._muzzle();
        const near = SzkArt.nearTarget(player, m.x, m.y, 520);
        if (!near) { this.cool = this._p2() ? 0.4 : 0.8; return; }
        const a = Math.atan2(near.t.y - m.y, near.t.x - m.x);
        this.topDirs = [a - 0.36, a, a + 0.36];
        if (Math.abs(Math.cos(a)) > 0.2) this.face = Math.cos(a) > 0 ? 1 : -1;
        this._set('topWind', this._p2() ? 0.58 : 0.82);
    }

    _throwTops() {
        const m = this._muzzle();
        SzkArt.burst(m.x, m.y, [SzkCfg.pink, SzkCfg.gold, '#ffffff'], 12, 150, 0.4, { kind: 'spark' });
        SzkArt.shake(3, 0.16);
        const list = typeof Game !== 'undefined' ? Game.projectiles : null;
        if (!list || !this.topDirs) return;
        let offen = 0;
        for (const p of list) if (!p.dead && p instanceof SzkKreisel) offen++;
        const sp = this._p2() ? 252 : 214;
        const life = this._p2() ? SZK_TOP_LIFE + 0.8 : SZK_TOP_LIFE;
        const farben = [SzkCfg.pink, SzkCfg.blue, '#5fe04a'];
        for (let i = 0; i < this.topDirs.length; i++) {
            if (offen + i >= SZK_TOP_CAP) break;
            const a = this.topDirs[i];
            list.push(new SzkKreisel(m.x + Math.cos(a) * 14, m.y + Math.sin(a) * 14, a, sp, life, farben[i % 3]));
        }
    }

    _afterBig() {
        this.land = null;
        this.topDirs = null;
        this.cool = this._p2() ? 0.4 : 0.85;
        this._set('breath', this._p2() ? 0.3 : 0.55);
    }

    // Ansagen am Boden (unter allen Figuren): Landekreis und Wurfrichtungen
    drawUnder(ctx, camera) {
        if (this.dead) return;
        const st = this.state;
        if ((st === 'jumpWind' || st === 'jumpUpHold' || st === 'jumpLandHold') && this.land) {
            const p = camera.worldToScreen(this.land.x, this.land.y);
            LateWorldArt.warn(ctx, p.x, p.y, this.landR, st === 'jumpWind' ? this._k() : 1, SzkCfg.warn);
            if (st === 'jumpWind') {
                const s = camera.worldToScreen(this.centerX(), this.centerY());
                LateWorldArt.chevrons(ctx, s.x, s.y,
                    Math.atan2(this.land.y - this.centerY(), this.land.x - this.centerX()), this._k(), SzkCfg.pink);
            }
        }
        if (st === 'topWind' && this.topDirs) {
            const m = this._muzzle();
            const s = camera.worldToScreen(m.x, m.y);
            for (const a of this.topDirs) {
                LateWorldArt.rays(ctx, s.x, s.y, 1, a, 14, 130, this._k(), SzkCfg.warn);
            }
        }
    }

    draw(ctx, camera) {
        const pos = camera.worldToScreen(this.x, this.y);
        const cx = pos.x + this.w / 2;
        const foot = pos.y + this.h;
        const luft = this._lift();
        ctx.save();
        ctx.translate(cx, foot - luft * 56);
        if (this.dead) {
            LateWorldArt.bossDeath(ctx, this, 0, -12);
            SzkArt.boing(ctx, { t: Art.time + this.seed, face: this.face, phase: this.phase, dead: true });
            ctx.restore();
            return;
        }
        SzkArt.boing(ctx, {
            t: Art.time + this.seed,
            face: this.face,
            phase: this.phase,
            crouch: this.state === 'jumpWind' ? this._k() : 0,
            lift: luft,
            land: this.state === 'jumpLandHold' ? clamp(this.stateT / 0.5, 0, 1) : 0,
            throw: (this.state === 'topWind' || this.state === 'topThrowHold') ? this._k() : 0,
            look: { x: this.look.x * this.face, y: this.look.y },
        });
        ctx.restore();
    }
}
