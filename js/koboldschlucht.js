// ── Welt 68: Koboldschlucht (Idee von Leander, 02.12.2026) ──
// Schattenkobolde: kleine dunkle Kobolde mit Spitzohren und gelben Augen. Sie werfen Schattenpuder
//   auf Mark. Vor jedem Wurf steht 0,45 s ein violettschimmernder Kreis am Boden, und die Wolke
//   platzt genau dort (Ansage = Treffer). Die Wolke bleibt etwa zwei Sekunden liegen und macht
//   langsam, wer darin steht – sie zieht kein Leben ab und macht nichts weiter (Berichtigung in
//   WELTEN-SPEZ Abschnitt 3).
//   Der Schluesseltraeger traegt die goldene Zipfueltze und haelt eine kleine leuchtende Laterne
//   (Bild welt-68.png, Code welten-entwurf.html `kobold(..., gold)`). Er holt aus, wirft zwei
//   Puderbeutel kurz hintereinander und laeuft etwas schneller als die anderen Kobolde.
// Boss: RIESEN-SCHATTENKOBOLD mit Schattenkeule – Endgegner von Welt 68, bleibt im Boss-Raum (der
//   Schatzhoehle), 146 LP vor der zentralen Hochrechnung, zwei Phasen, genau die zwei Angriffe aus
//   Leanders Wunsch:
//   Schattenschlag: die Keule faehrt auf den Boden, ein dunkler Ring laeuft nach aussen. Vorher
//     steht der angesagte Kreis am Boden; der Ring trifft nur darin – ausgewichen ist, wer bis zum
//     Durchlauf ausserhalb des Kreises steht.
//   Schattenstrahl: aus der Keule schwenkt ein Strahl ueber das Feld. Vorher zeigt eine Warnlinie
//     (sieben Bahnen) genau den Bereich, durch den der Strahl spaeter faehrt.
//   Phase 2 (halbe LP): schneller, der Ring laeuft schneller, der Strahl schwenkt ueber einen
//     breiteren Bogen und schneller. KEINE weiteren Angriffe, KEINE zusaetzlichen Zustaende.
//   Freunde verschwinden nie: ein Treffer, der Juri, das Krokodil oder den Panda besiegen wuerde,
//   haut sie nur um.
// Aussehen der Welt: theme 'koboldschlucht' in js/world.js, Gegend 72 in js/weltkarte.js.
// Keine der verbotenen Zeichen-Helfer (Weichzeichnung, Bildfilter, Matrix-Kommandos).

const KbsCfg = {
    haut: '#4a3a6a',            // kleiner Schattenkobold
    hautRiese: '#3a2a5a',       // der Riese ist dunkler
    mantel: '#24183a',
    mantelRiese: '#1a1028',
    ink: '#05020a',
    auge: '#ffe14d',            // gelb leuchtende Augen
    pupille: '#1a0a00',
    zahn: '#ffffff',
    puder: '#965adc',           // Schattenpuder
    puderHell: '#c9a8ff',
    puderWolke: '#7a3ad8',
    puderStern: '#e8c8ff',
    beutel: '#6a4a8a',
    gold: '#ffd23f',            // Zipfueltze des Schluesseltraegers
    goldInk: '#8a6a00',
    goldPom: '#fff3a8',
    laterne: '#c98af5',
    laterneKern: '#fff8c2',
    riemen: '#4a2a1a',
    schnalle: '#e8e0d0',
    keule: '#5a3a8a',
    keuleDeep: '#1a0e2a',
    keuleDorn: '#c9a8ff',
    warn: '#b06aff',            // lila Ansagen passen zur Schlucht
    warnHell: '#e8c8ff',
};

// ── Schattenpuder ──
const POWDER_LIFE = 2.0;        // die Wolke bleibt etwa zwei Sekunden liegen
const POWDER_R = 27;            // Radius der Wolke = Radius des angesagten Wurfkreises
const POWDER_SLOW = 0.55;       // Tempo in der Wolke (wie die Pfuetzen in Welt 51)
const POWDER_CAP = 14;          // hoechstens so viele Wolken gleichzeitig
// ── Schattenschlag (Ring) ──
// Der angesagte Kreis ist die aeusserte Grenze der Welle, die Mitte (der Krater unter der Keule)
// bleibt sicher. So deckt der Trefferbereich die Ansage exakt – nicht mehr und nicht weniger.
const RING_R = 88;              // bis hierhin laeuft der Ring – genau der angesagte Kreis
const RING_BAND = 11;           // halbe Dicke des dunklen Rings
const RING_SPEED = 110;         // Einheiten pro echter Sekunde
const RING_R0 = 26;             // Krater in der Mitte: von hier laeuft der Ring nach aussen
// ── Schattenstrahl ──
const BEAM_LEN = 208;           // Laenge = Laenge der angesagten Bahnen
const BEAM_HALF = 15;           // halbe Breite = halbe Breite der angesagten Bahn
const BEAM_LANES = 7;           // so viele Bahnen zeigen den Bogen an
const BEAM_SWEEP1 = 1.45;       // Bogen in Phase 1 (rad)
const BEAM_SWEEP2 = 1.7;        // Bogen in Phase 2
const BEAM_TIME1 = 0.95;        // echte Sekunden fuer den Schwenk
const BEAM_TIME2 = 0.8;
const PROPS_CAP = 26;           // Wolken, Ringe und Strahlen zusammen

const KbsArt = {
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

    // Trifft die Welle diesen Punkt? Genau der angesagte Kreis (maxR) ist die aeusserte Grenze,
    // der Krater in der Mitte (r0) bleibt sicher, dazwischen liegt das dunkle Band.
    trifftRing(ring, x, y) {
        const d = Math.hypot(x - ring.x, y - ring.y);
        if (d > ring.maxR || d < ring.r0 - RING_BAND) return false;
        return d >= ring.r - RING_BAND && d <= ring.r + RING_BAND;
    },

    // Trifft der Strahl diesen Punkt? Laenge und Breite der angesagten Bahn, nicht mehr.
    trifftStrahl(pr, x, y) {
        const ca = Math.cos(pr.a), sa = Math.sin(pr.a);
        const dx = x - pr.ox, dy = y - pr.oy;
        const along = dx * ca + dy * sa;
        if (along < 0 || along > pr.len) return false;
        return Math.abs(-dx * sa + dy * ca) <= pr.half;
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
            [KbsCfg.puderStern, c.fxColor || KbsCfg.puder], 9, 130, 0.42, { kind: 'star' });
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

    // Naechstes Ziel von (x, y) aus, hoechstens maxD weit – Mark oder ein Freund.
    nearTarget(player, x, y, maxD) {
        let best = null;
        for (const t of this.targets(player)) {
            const d = Math.hypot(t.x - x, t.y - y);
            if (d > maxD) continue;
            if (!best || d < best.d) best = { t, d };
        }
        return best;
    },

    // Schaden fuer Mark und die Freunde im Kreis, jeder Ziel höchstens einmal (hit-Liste).
    areaHit(x, y, R, amount, hit) {
        const player = typeof Game !== 'undefined' ? Game.player : null;
        for (const t of this.targets(player)) {
            if (hit && hit.indexOf(t.ref) >= 0) continue;
            if (t.ref.dead || t.ref.koTimer > 0) continue;
            if (Math.hypot(t.x - x, t.y - y) > R) continue;
            if (hit) hit.push(t.ref);
            if (t.isPlayer) this.hurt(t.ref, amount, Math.atan2(t.y - y, t.x - x), 170);
            else this.hitCompanion(t.ref, amount);
        }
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
        const r = this.room(world);
        if (!r) return;
        e.x = clamp(e.x, r.x + 2, r.x + r.w - e.w - 2);
        e.y = clamp(e.y, r.y + 2, r.y + r.h - e.h - 2);
    },

    freierPunkt(world, x, y, r) {
        if (!world || !world.collideRect) return true;
        return world.collideRect({ x: x - r, y: y - r, w: r * 2, h: r * 2 }).length === 0;
    },

    // Platz fuer eine neue Wolke / ein neues Prop in Game.props (raeumt nie jemand auf).
    addProp(p) {
        if (typeof Game === 'undefined' || !Game.props) return null;
        if (Game.props.length >= PROPS_CAP) return null;
        Game.props.push(p);
        return p;
    },

    removeProp(p) {
        if (typeof Game === 'undefined' || !Game.props) return;
        const i = Game.props.indexOf(p);
        if (i >= 0) Game.props.splice(i, 1);
    },

    puderFx(x, y, n, speed) {
        this.burst(x, y, [KbsCfg.puder, KbsCfg.puderHell, KbsCfg.puderStern], n, speed || 90, 0.5, { kind: 'smoke', size: 4 });
    },

    // ── Der kleine Schattenkobold von vorn, Fusspunkt (0, 0), eine Einheit = ein Pudel-Strich des
    // Entwurfs (welten-entwurf.html `kobold`). p = { lw, t, bob, lean, mood ('ruhig'|'angewinkt'|
    // 'wutend'|'muede'|'tot'), look, gold (Schluesseltraeger), sack (Puderbeutel in der Vorderhand),
    // armB/armF (Handpunkte), step (Schrittphase), laterne }
    kobold(ctx, p) {
        const lw = p.lw, t = p.t || 0;
        const y0 = -p.bob;
        const lean = p.lean || 0;
        const haut = KbsCfg.haut, mantel = KbsCfg.mantel, ink = KbsCfg.ink;
        const step = p.step || 0;
        const swing = Math.sin(step) * 3;
        const coat = (g) => {
            g.moveTo(-17, y0 - 15);
            g.quadraticCurveTo(-19, y0 - 44, 0, y0 - 47);
            g.quadraticCurveTo(19, y0 - 44, 17, y0 - 15);
            g.quadraticCurveTo(0, y0 - 11, -17, y0 - 15);
            g.closePath();
        };
        // ── Beine ──
        for (const s of [-1, 1]) {
            const off = s > 0 ? swing : -swing;
            Art.box(ctx, s * 8 - 4.5, y0 - 11 + Math.max(0, off * 0.4), 9, 11 - Math.max(0, off * 0.4), 4, haut,
                { lineWidth: lw, highlight: false });
            Art.body(ctx, s * 8 + off * 0.7, y0 - 1, 5.6, 2.6, '#120a1e', { lineWidth: lw * 0.8, highlight: false });
        }
        // ── Hinterer Arm ──
        Art.limb(ctx, -9, y0 - 38, p.armB.x, p.armB.y, 4.4, mantel, { lineWidth: lw * 0.8 });
        Art.body(ctx, p.armB.x, p.armB.y, 3, 2.9, haut, { lineWidth: lw * 0.8 });
        // ── Mantel ──
        Art.shape(ctx, coat, { x: -19, y: y0 - 48, w: 38, h: 38 }, mantel, { lineWidth: lw, glossy: true });
        Art.ring(ctx, 0, y0 - 29, 14, Art.light(mantel, 0.22), lw * 0.8, 0.35);
        // Guertel mit kleiner Schnalle
        Art.box(ctx, -15, y0 - 22, 30, 4.4, 2, KbsCfg.riemen, { lineWidth: lw * 0.7, highlight: false });
        Art.body(ctx, 0, y0 - 19.8, 2.6, 2.4, KbsCfg.schnalle, { lineWidth: lw * 0.6 });
        // ── Kopf mit Spitzohren ──
        const hx = lean * 0.9, hy = y0 - 55;
        for (const s of [-1, 1]) {
            const ear = (g) => {
                g.moveTo(hx + s * 11, hy - 3);
                g.lineTo(hx + s * 29, hy - 11);
                g.lineTo(hx + s * 15, hy + 4);
                g.closePath();
            };
            Art.shape(ctx, ear, { x: hx - 30, y: hy - 12, w: 60, h: 17 }, haut, { lineWidth: lw * 0.85 });
        }
        Art.body(ctx, hx, hy, 14, 13.4, haut, { lineWidth: lw, glossy: true });
        // ── Gesicht: gelbe Augen, Grinsen mit Zaehnen ──
        const mood = p.mood || 'ruhig';
        const look = p.look || { x: 0, y: 0 };
        const ex = 5.4;
        if (mood === 'tot') {
            LateWorldArt.xEyes(ctx, hx, hy - 1, 2.4, ex);
        } else {
            for (const s of [-1, 1]) {
                const px = hx + s * ex + look.x * 1.1, py = hy - 1.6 + look.y * 0.9;
                ctx.fillStyle = KbsCfg.auge;
                ctx.beginPath();
                ctx.ellipse(px, py, 4.3, 3.2, s * -0.3, 0, TAU);
                ctx.fill();
                ctx.strokeStyle = ink;
                ctx.lineWidth = lw * 0.7;
                ctx.stroke();
                ctx.fillStyle = KbsCfg.pupille;
                ctx.beginPath();
                ctx.arc(px + look.x * 1.2, py + look.y * 0.7, 1.3, 0, TAU);
                ctx.fill();
                ctx.fillStyle = 'rgba(255,255,255,0.55)';
                ctx.beginPath();
                ctx.arc(px - 1.1, py - 1.2, 0.6, 0, TAU);
                ctx.fill();
            }
            if (mood === 'wutend' || mood === 'angewinkt') {
                ctx.strokeStyle = ink;
                ctx.lineWidth = Math.max(0.9, lw * 0.9);
                ctx.lineCap = 'round';
                ctx.beginPath();
                for (const s of [-1, 1]) {
                    ctx.moveTo(hx + s * (ex + 3.4), hy - 6.6);
                    ctx.lineTo(hx + s * (ex - 1.4), hy - 4.8);
                }
                ctx.stroke();
            }
            if (mood === 'muede') {
                ctx.strokeStyle = ink;
                ctx.lineWidth = Math.max(0.9, lw * 0.85);
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.arc(hx, hy + 8.6, 4.4, 0.15, Math.PI - 0.15);
                ctx.stroke();
            }
        }
        if (mood !== 'tot' && mood !== 'muede') {
            ctx.strokeStyle = ink;
            ctx.lineWidth = Math.max(1, lw * 0.85);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(hx - 6.4, hy + 5.6);
            ctx.quadraticCurveTo(hx, hy + 9.6, hx + 6.4, hy + 5.6);
            ctx.stroke();
            ctx.fillStyle = KbsCfg.zahn;
            ctx.beginPath();
            ctx.moveTo(hx - 2.8, hy + 6.4);
            ctx.lineTo(hx - 1.4, hy + 8.6);
            ctx.lineTo(hx, hy + 6.6);
            ctx.lineTo(hx + 1.4, hy + 8.6);
            ctx.lineTo(hx + 2.8, hy + 6.4);
            ctx.closePath();
            ctx.fill();
        }
        // ── Goldmueze und Laterne (Schluesseltraeger) oder Puderbeutel und Wolke ──
        if (p.gold) {
            const cap = (g) => {
                g.moveTo(hx - 12, hy - 9);
                g.quadraticCurveTo(hx - 1, hy - 31, hx + 16, hy - 26);
                g.quadraticCurveTo(hx + 5, hy - 23, hx + 11, hy - 8);
                g.closePath();
            };
            Art.shape(ctx, cap, { x: hx - 13, y: hy - 32, w: 30, h: 25 }, KbsCfg.gold,
                { outline: KbsCfg.goldInk, lineWidth: lw * 0.9, glossy: true });
            Art.body(ctx, hx + 16, hy - 26, 3.2, 3.2, KbsCfg.goldPom,
                { outline: KbsCfg.goldInk, lineWidth: lw * 0.8 });
            // Laterne an kurzem Griff
            const lx = p.armF.x + 3.6, ly = p.armF.y + 5;
            ctx.strokeStyle = KbsCfg.goldInk;
            ctx.lineWidth = lw * 0.8;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(p.armF.x, p.armF.y);
            ctx.lineTo(lx - 2, ly - 6);
            ctx.stroke();
            Art.glow(ctx, lx, ly, 15, KbsCfg.laterne, 0.45 + 0.12 * Math.sin(t * 3));
            Art.body(ctx, lx, ly, 5.6, 6.2, KbsCfg.laterne, { lineWidth: lw * 0.85 });
            Art.body(ctx, lx, ly - 0.6, 3, 3.6, KbsCfg.laterneKern, { outline: false, highlight: false });
            Art.box(ctx, lx - 4.4, ly - 7.8, 8.8, 2.6, 1.3, KbsCfg.gold,
                { outline: KbsCfg.goldInk, lineWidth: lw * 0.6, highlight: false });
        } else {
            // Puderbeutel am Guertel, daneben eine kleine Puderwolke mit Funkeln
            Art.body(ctx, -14, y0 - 22, 5, 4.8, KbsCfg.beutel, { lineWidth: lw * 0.8 });
            const puff = 1 + 0.12 * Math.sin(t * 4);
            ctx.fillStyle = Art.alpha(KbsCfg.puderWolke, 0.5);
            for (const [dx, dy, r] of [[-22, -30, 6.6], [-29, -35, 4.8], [-19, -37, 4.2]]) {
                ctx.beginPath();
                ctx.arc(dx, y0 + dy, Math.max(1, r * puff), 0, TAU);
                ctx.fill();
            }
            Art.sparkle(ctx, -24, y0 - 34, 2, KbsCfg.puderStern, 0.5 + 0.4 * Math.sin(t * 5));
        }
        // ── Vorderer Arm (wirft) ──
        Art.limb(ctx, 9, y0 - 38, p.armF.x, p.armF.y, 4.4, mantel, { lineWidth: lw * 0.8 });
        Art.body(ctx, p.armF.x, p.armF.y, 3, 2.9, haut, { lineWidth: lw * 0.8 });
        if (p.sack) {
            Art.body(ctx, p.armF.x + 2.4, p.armF.y + 1.6, 3.6, 3.4, KbsCfg.beutel,
                { lineWidth: lw * 0.85, glossy: true });
        }
        return { hx, hy };
    },

    // ── Die Schattenkeule (Stiel aus Holz, Kopf ein dunkler Kristall mit Dornen).
    // (x, y) = unteres Ende des Stiels, a = Winkel des Stiels, s = Groesse in Einheiten.
    club(ctx, x, y, a, s, glow) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        const L = 92 * s;
        Art.limb(ctx, 0, 0, 0, -L, 11 * s, KbsCfg.riemen, { lineWidth: 2 * s });
        const head = (g) => {
            g.moveTo(-17 * s, -L - 26 * s);
            g.quadraticCurveTo(-21 * s, -L + 12 * s, 0, -L + 20 * s);
            g.quadraticCurveTo(21 * s, -L + 12 * s, 17 * s, -L - 26 * s);
            g.quadraticCurveTo(0, -L - 40 * s, -17 * s, -L - 26 * s);
            g.closePath();
        };
        if (glow > 0.01) Art.glow(ctx, 0, -L - 8 * s, 34 * s, KbsCfg.keuleDorn, 0.3 * glow);
        Art.shape(ctx, head, { x: -22 * s, y: -L - 42 * s, w: 44 * s, h: 64 * s }, KbsCfg.keule,
            { outline: '#000000', lineWidth: 2.4 * s, glossy: true });
        ctx.fillStyle = KbsCfg.keuleDorn;
        for (const [dx, dy] of [[-7, -16], [5, 4], [-2, 22], [10, -24]]) {
            ctx.beginPath();
            ctx.moveTo(dx * s - 3.4 * s, (-L + dy * s));
            ctx.lineTo(dx * s, (-L + dy * s) - 8 * s);
            ctx.lineTo(dx * s + 3.4 * s, (-L + dy * s));
            ctx.closePath();
            ctx.fill();
        }
        Art.shine(ctx, -6 * s, -L - 22 * s, 4.4 * s, 8 * s, -0.4, 0.4);
        ctx.restore();
    },

    // ── Der Riesen-Schattenkobold von vorn, Fusspunkt (0, 0).asselbe Muster wie im Entwurf
    // (welten-entwurf.html `riesenkobold`), nur auf Spielfigurhohe gebracht.
    // p = { lw, t, bob, lean, mood, look, step, clubA (Winkel der Keule), clubGlow, angry }
    giant(ctx, p) {
        const lw = p.lw, t = p.t || 0;
        const y0 = -p.bob;
        const lean = p.lean || 0;
        const haut = KbsCfg.hautRiese, mantel = KbsCfg.mantelRiese, ink = KbsCfg.ink;
        const step = p.step || 0;
        const swing = Math.sin(step) * 6;
        // ── Beine ──
        for (const s of [-1, 1]) {
            const off = s > 0 ? swing : -swing;
            Art.box(ctx, s * 20 - 10, y0 - 26 + Math.max(0, off * 0.35), 20, 26 - Math.max(0, off * 0.35), 8,
                '#2a1e44', { lineWidth: lw, highlight: false });
            Art.body(ctx, s * 20 + off * 0.6, y0 - 2, 14, 6, '#0a0514', { lineWidth: lw, highlight: false });
        }
        // ── Mantel (SchattenUmhang) ──
        const coat = (g) => {
            g.moveTo(-45, y0 - 22);
            g.quadraticCurveTo(-50, y0 - 72, 0, y0 - 76);
            g.quadraticCurveTo(50, y0 - 72, 45, y0 - 22);
            g.quadraticCurveTo(0, y0 - 14, -45, y0 - 22);
            g.closePath();
        };
        Art.shape(ctx, coat, { x: -51, y: y0 - 78, w: 102, h: 66 }, mantel, { outline: '#000000', lineWidth: lw, linear: true });
        // Guertel mit Schaedelschnalle
        Art.box(ctx, -45, y0 - 38, 90, 9, 3, KbsCfg.riemen, { lineWidth: lw * 0.8, highlight: false });
        Art.body(ctx, 0, y0 - 33.5, 6.4, 6, KbsCfg.schnalle, { lineWidth: lw * 0.8 });
        ctx.fillStyle = Art.ink(KbsCfg.schnalle);
        for (const s of [-1, 1]) {
            ctx.beginPath();
            ctx.arc(s * 2.2, y0 - 34.5, 1.2, 0, TAU);
            ctx.fill();
        }
        // ── Vorderer Arm (haelt die Keule) ──
        Art.box(ctx, 30, y0 - 52, 15, 34, 7, haut, { lineWidth: lw, highlight: false });
        // ── Kopf ──
        const hx = lean * 1.4, hy = y0 - 92;
        for (const s of [-1, 1]) {
            const ear = (g) => {
                g.moveTo(hx + s * 22, hy - 12);
                g.lineTo(hx + s * 62, hy - 30);
                g.lineTo(hx + s * 30, hy + 6);
                g.closePath();
            };
            Art.shape(ctx, ear, { x: hx - 64, y: hy - 32, w: 128, h: 40 }, haut, { lineWidth: lw });
        }
        Art.body(ctx, hx, hy, 30, 29, haut, { outline: '#000000', lineWidth: lw, glossy: true });
        // Hoerner
        for (const s of [-1, 1]) {
            const horn = (g) => {
                g.moveTo(hx + s * 11, hy - 26);
                g.quadraticCurveTo(hx + s * 19, hy - 44, hx + s * 9, hy - 48);
                g.quadraticCurveTo(hx + s * 24, hy - 43, hx + s * 21, hy - 24);
                g.closePath();
            };
            Art.shape(ctx, horn, { x: hx - 26, y: hy - 50, w: 52, h: 27 }, mantel, { lineWidth: lw * 0.9 });
        }
        // ── Gesicht ──
        const mood = p.mood || 'ruhig';
        const look = p.look || { x: 0, y: 0 };
        const ex = 11;
        if (mood === 'tot') {
            LateWorldArt.xEyes(ctx, hx, hy - 4, 5.4, ex);
        } else {
            for (const s of [-1, 1]) {
                const px = hx + s * ex + look.x * 2.2, py = hy - 4 + look.y * 1.6;
                ctx.fillStyle = KbsCfg.auge;
                ctx.beginPath();
                ctx.ellipse(px, py, 8, 5.6, s * -0.32, 0, TAU);
                ctx.fill();
                ctx.strokeStyle = ink;
                ctx.lineWidth = lw * 0.8;
                ctx.stroke();
                ctx.fillStyle = KbsCfg.pupille;
                ctx.beginPath();
                ctx.arc(px + look.x * 2, py + look.y * 1.2, 2.6, 0, TAU);
                ctx.fill();
            }
            ctx.strokeStyle = ink;
            ctx.lineWidth = Math.max(1.4, lw);
            ctx.lineCap = 'round';
            ctx.beginPath();
            for (const s of [-1, 1]) {
                ctx.moveTo(hx + s * 3, hy - 15);
                ctx.lineTo(hx + s * 21, hy - 18.5);
            }
            ctx.stroke();
        }
        if (mood !== 'tot') {
            const open = mood === 'wutend' || mood === 'offen';
            ctx.beginPath();
            ctx.moveTo(hx - 18, hy + 15);
            ctx.quadraticCurveTo(hx, hy + open ? 30 : 24, hx + 18, hy + 15);
            ctx.quadraticCurveTo(hx, hy + 20, hx - 18, hy + 15);
            ctx.closePath();
            ctx.fillStyle = '#120a1e';
            ctx.fill();
            ctx.strokeStyle = ink;
            ctx.lineWidth = lw * 0.8;
            ctx.stroke();
            ctx.fillStyle = KbsCfg.zahn;
            for (let i = 0; i < 4; i++) {
                ctx.beginPath();
                ctx.moveTo(hx - 13 + i * 8, hy + 16);
                ctx.lineTo(hx - 10 + i * 8, hy + 23);
                ctx.lineTo(hx - 7 + i * 8, hy + 16);
                ctx.closePath();
                ctx.fill();
            }
        }
        // ── Schatten um die Schultern ──
        ctx.fillStyle = Art.alpha(KbsCfg.puderWolke, 0.16 + 0.05 * Math.sin(t * 2.4));
        ctx.beginPath();
        ctx.ellipse(hx, hy + 6, 46, 40, 0, 0, TAU);
        ctx.fill();
        // ── Keule ──
        KbsArt.club(ctx, 34, y0 - 30, p.clubA || 0.34, 0.85, p.clubGlow || 0);
        return { hx, hy };
    },

    // ── Schattenpuder-Wolke am Boden ──
    powderCloud(ctx, x, y, r, age, life, seed) {
        const a = clamp(1 - age / life, 0, 1);
        const swell = 0.75 + 0.25 * clamp(age / 0.25, 0, 1);
        const prev = ctx.globalAlpha;
        Art.glow(ctx, x, y, r * 1.5 * swell, KbsCfg.puderWolke, 0.2 * a);
        for (let i = 0; i < 5; i++) {
            const ang = seed + i * 1.26;
            const d = i === 0 ? 0 : r * 0.46;
            const rr = (i === 0 ? r * 0.62 : r * 0.38) * swell;
            ctx.globalAlpha = prev * (0.42 * a);
            ctx.fillStyle = i % 2 ? KbsCfg.puderWolke : KbsCfg.puder;
            ctx.beginPath();
            ctx.ellipse(x + Math.cos(ang) * d, y + Math.sin(ang) * d * 0.5,
                Math.max(1, rr), Math.max(1, rr * 0.62), 0, 0, TAU);
            ctx.fill();
        }
        ctx.globalAlpha = prev * (0.5 * a);
        ctx.strokeStyle = KbsCfg.puderHell;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(x, y, Math.max(1, r * swell), Math.max(1, r * 0.55 * swell), 0, 0, TAU);
        ctx.stroke();
        for (let i = 0; i < 3; i++) {
            const ang = Art.time * 1.6 + seed + i * 2.1;
            Art.sparkle(ctx, x + Math.cos(ang) * r * 0.55, y + Math.sin(ang) * r * 0.3,
                2, KbsCfg.puderStern, 0.35 + 0.35 * Math.sin(Art.time * 5 + i));
        }
        ctx.globalAlpha = prev;
    },
};

// ══════════════════════════════════════════
// ── Schattenpuder-Wolke (Prop in Game.props) ──
// ══════════════════════════════════════════

// Liegt etwa zwei Sekunden auf dem Boden und macht langsam, wer darin steht – genau in dem Kreis,
// der vor dem Wurf angesagt war. Sie zieht KEIN Leben ab und kann nichts weiter. main.js raeumt
// props nie selbst weg (js/main.js:2199 und 3039) – die Wolke entfernt sich selbst, auch beim Sieg.
class KbsPuderWolke {
    constructor(x, y) {
        this.kbsWolke = true;
        this.x = x;
        this.y = y;
        this.r = POWDER_R;
        this.w = this.r * 2;
        this.h = this.r * 2;
        this.life = POWDER_LIFE;
        this.age = 0;
        this.gone = false;
        this.onlyUnder = true;          // Nebel am Boden, unter allen Figuren
        this.seed = Math.random() * 10;
    }

    update(dt, world, player) {
        if (this.gone) { KbsArt.removeProp(this); return; }
        this.age += dt;
        if (this.age >= this.life || (typeof Game !== 'undefined' && Game.bossDefeated && this.age > 0.3)) {
            this._pop();
            return;
        }
        if (Math.random() < dt * 7) {
            KbsArt.burst(this.x + randRange(-this.r, this.r) * 0.6, this.y + randRange(-6, 6),
                [KbsCfg.puder, KbsCfg.puderHell], 1, 22, 0.6, { kind: 'smoke', size: 3 });
        }
        // Nur langsamer – kein Schaden, kein weiterer Zustand. Mark ist das Ziel, die Freunde gehen
        // durch die Wolke durch (Leander will genau das: "macht darin langsamer, sonst nichts").
        const p = player || (typeof Game !== 'undefined' ? Game.player : null);
        if (p && !p.dead && typeof p.applySlow === 'function') {
            const d = Math.hypot(p.x + p.w / 2 - this.x, p.y + p.h / 2 - this.y);
            if (d <= this.r) p.applySlow(0.2, POWDER_SLOW);
        }
    }

    _pop() {
        this.gone = true;
        KbsArt.puderFx(this.x, this.y, 8, 60);
        KbsArt.removeProp(this);
    }

    drawUnder(ctx, camera) {
        if (this.gone) return;
        const p = camera.worldToScreen(this.x, this.y);
        KbsArt.powderCloud(ctx, p.x, p.y, this.r, this.age, this.life, this.seed);
    }
}

// ══════════════════════════════════════════
// ── Puderbeutel (Wurf des Schattenkobolds) ──
// ══════════════════════════════════════════

// Fliegt auf den vorher angesagten Punkt und platzt dort zu einer Wolke – genau in dem Kreis, der
// am Boden stand. owner 'lobber' (Muster js/candy.js:439): die Engine prueft fuer ihn keinen Treffer,
// denn er macht keinen Schaden – er legt nur die Wolke hin.
class KbsPuderSack extends Projectile {
    constructor(x, y, tx, ty) {
        const ang = Math.atan2(ty - y, tx - x);
        const d = Math.hypot(tx - x, ty - y);
        const sp = 232;
        super(x, y, Math.cos(ang) * sp, Math.sin(ang) * sp, 0, 'lobber', 0);
        this.radius = 6;
        this.flight = Math.max(0.1, d / sp);
        this.lifetime = this.flight + 0.4;
        this.zielX = tx;
        this.zielY = ty;
        this.seed = Math.random() * 10;
    }

    update(dt, world) {
        super.update(dt, world);
        this._platzen();
    }

    // Platzt mit Ablauf der Flugzeit oder wenn eine Mauer dem Sack den Weg nimmt. Die Wolke liegt
    // hinterher IMMER auf dem angesagten Punkt: was am Boden kreiste, ist auch die Wolke.
    _platzen() {
        if (this._gelegt) return;
        if (!this.dead && this.age < this.flight) return;
        this._gelegt = true;
        this.dead = true;
        const x = this.zielX, y = this.zielY;
        const wolke = new KbsPuderWolke(x, y);
        if (!KbsArt.addProp(wolke)) wolke.gone = true;
        KbsArt.puderFx(x, y, 12, 110);
        KbsArt.ring(x, y, KbsCfg.puder, POWDER_R, 0.32, 3);
    }

    draw(ctx, camera) {
        const p = camera.worldToScreen(this.x, this.y);
        const prev = ctx.globalAlpha;
        Art.glow(ctx, p.x, p.y, 12, KbsCfg.puder, 0.35);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.atan2(this.vy, this.vx) + this.age * 7);
        Art.body(ctx, 0, 0, 5.4, 4.8, KbsCfg.beutel, { lineWidth: 1.3, glossy: true });
        ctx.globalAlpha = prev * 0.6;
        ctx.fillStyle = KbsCfg.puderHell;
        ctx.beginPath();
        ctx.arc(-2, -1.4, 1.2, 0, TAU);
        ctx.arc(2.2, 1.2, 1, 0, TAU);
        ctx.fill();
        ctx.restore();
        ctx.globalAlpha = prev;
    }
}

// ══════════════════════════════════════════
// ── Schattenschlag: der dunkle Ring (Prop in Game.props) ──
// ══════════════════════════════════════════

// Laeuft nach dem Keulenschlag von der Einschlagstelle nach aussen und trifft, wer mit seiner Mitte
// im dunklen Band steht – und zwar niemals ueber den angesagten Kreis hinaus (maxR). Eigener Treffer
// wie bei einem 'lobber'-Geschoess: Ringe und Strahlen rechnet die Welt selbst ab, die Engine kennt
// sie nicht. Trifft Mark und die Freunde, jeder höchstens einmal.
class KbsSchattenring {
    constructor(x, y, maxR, speed, damage) {
        this.kbsRing = true;
        this.x = x;
        this.y = y;
        this.r = RING_R0;
        this.r0 = RING_R0;              // sicherer Krater in der Mitte
        this.maxR = maxR;
        this.speed = speed;
        this.damage = damage;
        this.hit = [];
        this.dead = false;
        this.gone = false;
        this.age = 0;
        this.onlyUnder = true;          // Welle am Boden
        this.seed = Math.random() * 10;
        this.w = maxR * 2;
        this.h = maxR * 2;
    }

    update(dt, world, player) {
        if (this.gone) { KbsArt.removeProp(this); return; }
        this.age += dt;
        // Der Sieg ueber den Riesen laesst die Welle verpuffen (Props raeumt niemand sonst auf).
        if (this.age > 4 || (typeof Game !== 'undefined' && Game.bossDefeated)) { this._ende(false); return; }
        this.r += this.speed * dt;
        if (Math.random() < dt * 30) {
            const a = Math.random() * TAU;
            KbsArt.burst(this.x + Math.cos(a) * this.r, this.y + Math.sin(a) * this.r,
                [KbsCfg.puderWolke, KbsCfg.puder], 1, 30, 0.4, { kind: 'smoke', size: 4 });
        }
        for (const t of KbsArt.targets(player)) {
            if (this.hit.indexOf(t.ref) >= 0) continue;
            if (t.ref.dead || t.ref.koTimer > 0) continue;
            if (!KbsArt.trifftRing(this, t.x, t.y)) continue;
            this.hit.push(t.ref);
            if (t.isPlayer) KbsArt.hurt(t.ref, this.damage, Math.atan2(t.y - this.y, t.x - this.x), 200);
            else KbsArt.hitCompanion(t.ref, this.damage);
            KbsArt.puderFx(t.x, t.y, 10, 130);
        }
        // Die Welle laeuft genau bis an den angesagten Kreis und ist dann weg.
        if (this.r >= this.maxR) this._ende(true);
    }

    _ende(arrived) {
        this.gone = true;
        this.dead = true;
        if (arrived) {
            KbsArt.ring(this.x, this.y, KbsCfg.puderHell, this.maxR, 0.3, 4);
            KbsArt.puderFx(this.x, this.y, 10, 120);
        }
        KbsArt.removeProp(this);
    }

    drawUnder(ctx, camera) {
        if (this.gone) return;
        const c = camera.worldToScreen(this.x, this.y);
        const r = clamp(this.r, 2, this.maxR);       // bleibt innerhalb des angesagten Kreises
        const prev = ctx.globalAlpha;
        const a = clamp(1 - (this.r - RING_R0) / Math.max(1, this.maxR - RING_R0), 0.15, 1);
        ctx.save();
        ctx.translate(c.x, c.y);
        // dunkles Band mit welliger Aussenkante
        for (const [f, alpha, col, w] of [[1, 0.5, KbsCfg.puderWolke, RING_BAND * 2],
            [1.02, 0.8, KbsCfg.puder, 3.2], [0.96, 0.45, KbsCfg.puderHell, 1.6]]) {
            ctx.globalAlpha = prev * alpha * a;
            ctx.strokeStyle = col;
            ctx.lineWidth = w;
            ctx.beginPath();
            for (let i = 0; i <= 40; i++) {
                const ang = (i / 40) * TAU;
                const wob = 1 + Math.sin(ang * 7 + this.seed + Art.time * 6) * 0.035;
                const rr = Math.max(1, r * wob * f);
                const x = Math.cos(ang) * rr, y = Math.sin(ang) * rr * 0.62;
                if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
            }
            ctx.closePath();
            ctx.stroke();
        }
        ctx.restore();
        ctx.globalAlpha = prev;
    }
}

// ══════════════════════════════════════════
// ── Schattenstrahl (Prop in Game.props) ──
// ══════════════════════════════════════════

// Schwenkt in echten Sekunden (Prop-Zeit, nicht Boss-Zeit) ueber den vorher angesagten Bogen.
// Getroffen wird nur, wer innerhalb der angesagten Bahnen liegt: Laenge = BEAM_LEN, halbe Breite =
// BEAM_HALF – genau die Masse der Warnlinien aus der Vorwarnung. Jeder Ziel höchstens einmal.
class KbsSchattenstrahl {
    constructor(ox, oy, a0, a1, seconds, damage) {
        this.kbsStrahl = true;
        this.ox = ox;
        this.oy = oy;
        this.a0 = a0;
        this.a1 = a1;
        this.a = a0;
        this.len = BEAM_LEN;
        this.half = BEAM_HALF;
        this.sec = Math.max(0.2, seconds);
        this.damage = damage;
        this.hit = [];
        this.age = 0;
        this.dead = false;
        this.gone = false;
        this.onlyUnder = true;          // der Strahl liegt am Boden
        this.seed = Math.random() * 10;
        this.w = BEAM_LEN * 2;
        this.h = BEAM_LEN * 2;
        this.x = ox;
        this.y = oy;
    }

    update(dt, world, player) {
        if (this.gone) { KbsArt.removeProp(this); return; }
        this.age += dt;
        const k = clamp(this.age / this.sec, 0, 1);
        this.a = this.a0 + (this.a1 - this.a0) * k;
        if (this.age > this.sec + 0.35 || (typeof Game !== 'undefined' && Game.bossDefeated)) { this._ende(); return; }
        const ca = Math.cos(this.a), sa = Math.sin(this.a);
        // Getroffen wird nur waehrend des Schwenks. Der Schein, der danach kurz nachleuchtet, ist
        // nur Restlicht – die angesagte Bahn wirkt genau so lange, wie ueber sie geschwenkt wird.
        if (this.age <= this.sec) {
            for (const t of KbsArt.targets(player)) {
                if (this.hit.indexOf(t.ref) >= 0) continue;
                if (t.ref.dead || t.ref.koTimer > 0) continue;
                if (!KbsArt.trifftStrahl(this, t.x, t.y)) continue;
                this.hit.push(t.ref);
                if (t.isPlayer) KbsArt.hurt(t.ref, this.damage, this.a, 180);
                else KbsArt.hitCompanion(t.ref, this.damage);
                KbsArt.puderFx(t.x, t.y, 10, 120);
            }
        }
        if (Math.random() < dt * 26) {
            const d = randRange(10, this.len);
            KbsArt.burst(this.ox + ca * d, this.oy + sa * d, [KbsCfg.puderHell, KbsCfg.puderWolke],
                1, 34, 0.4, { kind: 'spark', size: 3 });
        }
    }

    _ende() {
        this.gone = true;
        this.dead = true;
        KbsArt.removeProp(this);
    }

    drawUnder(ctx, camera) {
        if (this.gone) return;
        const o = camera.worldToScreen(this.ox, this.oy);
        const prev = ctx.globalAlpha;
        const fade = clamp(1 - (this.age - this.sec) / 0.35, 0, 1);
        ctx.save();
        ctx.translate(o.x, o.y);
        // der bereits ueberstrichene Teil bleibt schwach stehen
        ctx.rotate(this.a0);
        ctx.globalAlpha = prev * 0.12 * fade;
        ctx.fillStyle = KbsCfg.puderWolke;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(this.len, -this.half);
        ctx.lineTo(this.len, this.half);
        ctx.closePath();
        ctx.fill();
        ctx.rotate(-(this.a - this.a0));
        // der eigentliche Strahl
        ctx.globalAlpha = prev * 0.3 * fade;
        ctx.fillStyle = KbsCfg.puderWolke;
        ctx.beginPath();
        ctx.moveTo(0, -this.half * 0.8);
        ctx.lineTo(this.len, -this.half);
        ctx.lineTo(this.len, this.half);
        ctx.lineTo(0, this.half * 0.8);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = prev * 0.85 * fade;
        ctx.strokeStyle = KbsCfg.puderHell;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(this.len, 0);
        ctx.stroke();
        ctx.restore();
        Art.glow(ctx, o.x, o.y, 26, KbsCfg.puderHell, 0.5 * fade);
        ctx.globalAlpha = prev;
    }
}

// ══════════════════════════════════════════
// ── Schattenkobold (normaler Gegner) ──
// ══════════════════════════════════════════

// Schattenkobold (Hitbox 26×26, 7 LP). Haelt Abstand und wirft Schattenpuder auf Mark oder einen
// Freund; der violette Kreis am Boden steht 0,45 s vorher und die Wolke platzt genau darin
// (Ansage = Treffer). Zu dicht an Mark weicht er zurueck – einen Schlag hat er nicht, nur den Wurf.
// Bei halben LP schaut er muede drein.
class KbsKobold extends Enemy {
    constructor(x, y) {
        super(x, y, 26, 26);
        this.hp = 7;
        this.maxHp = 7;
        this.speed = randRange(46, 54);
        this.damage = 1;
        this.contactDamage = true;
        this.phasesThroughWalls = false;
        this.color = KbsCfg.haut;
        this.fxColor = KbsCfg.puder;
        this.glowColor = KbsCfg.puderHell;
        this.seed = Math.random() * 10;
        this.detectionRange = 250;
        this.face = Math.random() < 0.5 ? 1 : -1;
        this.look = { x: 0, y: 0.15 };
        this.state = 'walk';
        this.stateT = 0;
        this.stateDur = 0;
        this.cool = randRange(0.9, 1.9);
        this.step = 0;
        this.moving = false;
        this.gold = false;              // Schluesseltraeger (goldene Zipfueltze + Laterne)
        this.slowStep = 1;              // wirft seltener als der Schluesseltraeger
        this.aimPt = null;
        this.throwLeft = 0;
        this._keyInit = false;
        this._engaged = false;
    }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    // Punkt, aus dem der Puderbeutel fliegt (vordere Hand)
    _hand() { return { x: this.centerX() + this.face * 9, y: this.centerY() - 2 }; }

    update(dt, world, player, enemies, projectiles) {
        this.baseUpdate(dt, world);
        if (this.dead) return;
        if (this.isKeyGhost && !this._keyInit) {
            // Schluesseltraeger (Flag setzt main.js nach dem Erzeugen): goldene Muetze, Laterne,
            // zaeher und zwei Wuerfe kurz hintereinander.
            this._keyInit = true;
            this.gold = true;
            this.speed = 66;
            this.hp = this.maxHp = 11;
        }
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        this.moving = false;
        if (this.state !== 'aim' && this.state !== 'throw') {
            // Blick und Ziel bleiben während Ansage und Wurf stehen: der Kreis am Boden gilt wirklich.
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 7);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 7);
            if (Math.abs(dx) > 6) this.face = dx > 0 ? 1 : -1;
        }
        if (!this._engaged && !player.dead && dist < this.detectionRange) {
            this._engaged = true;
            this._set('sneer', 0.6);
            KbsArt.puderFx(mx, my - 6, 6, 60);
            return;
        }
        this.stateT -= dt;
        switch (this.state) {
            case 'sneer':
                if (this.stateT <= 0) this._set('walk', 0);
                break;
            case 'aim':
                if (this.stateT <= 0) {
                    this._throw(projectiles);
                    this.throwLeft = this.gold ? 1 : 0;
                    this._set('throw', 0.22);
                }
                break;
            case 'throw':
                if (this.stateT <= 0) {
                    if (this.throwLeft > 0) {
                        this.throwLeft--;
                        this._aim(player, mx, my);
                        this._set('aim', 0.26);
                    } else {
                        this.cool = this.gold ? randRange(1.2, 1.7) : randRange(1.4, 2.2) * this.slowStep;
                        this._set('walk', 0);
                    }
                }
                break;
            case 'back':
                this._back(dt, world, dx, dy, dist);
                if (this.stateT <= 0) {
                    this.cool = randRange(0.6, 1.0);
                    this._set('walk', 0);
                }
                break;
            default: this._walk(dt, world, player, dist, dx, dy);
        }
    }

    // ── Ansatz: Abstand halten, dann werfen; zu dicht weicht er zurueck ──
    _walk(dt, world, player, dist, dx, dy) {
        if (player.dead) {
            this.step += dt * 2.2;
            this._moveWithCollision(Math.sin(this.step) * this.speed * 0.2 * dt,
                Math.cos(this.step * 0.7) * this.speed * 0.2 * dt, world);
            return;
        }
        this.cool -= dt;
        let vx = 0, vy = 0;
        if (dist > 170) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 78) { vx = -dx / dist; vy = -dy / dist; }
        if (vx || vy) {
            Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
            this.moving = true;
            this.step += dt * 8.2;
        } else this.step += dt * 1.8;
        if (this.cool > 0) return;
        if (dist < 62) { this._set('back', 0.36); return; }
        if (dist < 235 && this._aim(player, this.centerX(), this.centerY())) {
            this._set('aim', 0.45);
            return;
        }
        this.cool = 0.5;
    }

    // Ziel fuer den naechsten Wurf: Mark oder der naechste Freund (hoechstens 235 weit)
    _aim(player, mx, my) {
        const near = KbsArt.nearTarget(player, mx, my, 235);
        this.aimPt = near ? { x: near.t.x, y: near.t.y } : null;
        return !!this.aimPt;
    }

    // Zurueckweichen (kein Schlag, nur Abstand)
    _back(dt, world, dx, dy, dist) {
        const d = dist || 1;
        Kit915.rush(this, (-dx / d) * this.speed * 1.4 * dt, (-dy / d) * this.speed * 1.4 * dt, world);
        this.moving = true;
        this.step += dt * 10;
    }

    _throw(projectiles) {
        const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
        const h = this._hand();
        const pt = this.aimPt;
        if (!list || !pt) {
            KbsArt.puderFx(h.x, h.y, 5, 70);
            return;
        }
        list.push(new KbsPuderSack(h.x, h.y, pt.x, pt.y));
        KbsArt.puderFx(h.x, h.y, 6, 90);
    }

    // Ansage am Boden: der Wurfkreis – unter allen Figuren, damit nichts verdeckt wird
    drawUnder(ctx, camera) {
        if (this.dead || (this.state !== 'aim' && this.state !== 'throw')) return;
        if (!this.aimPt) return;
        const p = camera.worldToScreen(this.aimPt.x, this.aimPt.y);
        const prev = ctx.globalAlpha;
        ctx.globalAlpha = prev * (this.state === 'throw' ? 0.4 : 1);
        LateWorldArt.warn(ctx, p.x, p.y, POWDER_R, this._k(), KbsCfg.warn);
        ctx.globalAlpha = prev;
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
        if (this.isKeyGhost) LateWorldArt.keyBadge(ctx, cx, pos.y - 16 + Math.sin(Art.time * 3 + this.seed) * 2);
    }

    // Kobold mit Fusspunkt (0, 0); gezeichnet in KbsArt.kobold (Massen aus welten-entwurf.html)
    _body(ctx, dead) {
        const t = Art.time + this.seed;
        const st = dead ? 'tot' : this.state;
        const k = this._k();
        const muede = !dead && this.hp <= this.maxHp / 2;
        const aiming = st === 'aim';
        const throwing = st === 'throw';
        const back = st === 'back';
        const walk = this.moving && !dead && !back ? Math.abs(Math.sin(this.step)) : 0;
        const bob = dead ? -2 : (back ? Math.sin(k * Math.PI) * 5 : 0)
            + (this.moving ? walk * 2.4 : Math.sin(t * 2.5) * 1.2) + (throwing ? -1.6 : 0)
            + (aiming ? -k * 2.6 : 0);
        const lean = dead ? 0 : (aiming ? -k * 4.6 : 0) + (throwing ? 5 : 0);
        let armB = { x: -10, y: -24 + Math.max(0, walk - 0.5) * 1.4 };
        let armF = { x: 10, y: -24 - Math.max(0, walk - 0.5) * 1.4 };
        if (aiming) armF = { x: 2 - k * 6, y: -30 - k * 5 };
        else if (throwing) armF = { x: 12, y: -28 };
        else if (back) { armB = { x: -11, y: -30 }; armF = { x: 11, y: -30 }; }
        else if (st === 'sneer') { armB = { x: -9, y: -30 }; armF = { x: 9, y: -30 }; }
        ctx.save();
        ctx.scale(0.5, 0.5);                 // Einheiten des Entwurfs -> Spielfigur (Hitbox 26×26)
        ctx.scale(this.face, 1);
        if (this.gold && !dead) Art.glow(ctx, 0, -34, 22, KbsCfg.gold, 0.26 + 0.08 * Math.sin(t * 3));
        const mood = dead ? 'tot' : (aiming || throwing) ? 'wutend' : st === 'sneer' ? 'angewinkt'
            : muede ? 'muede' : 'ruhig';
        KbsArt.kobold(ctx, {
            lw: 3.2, t, bob, lean, mood, step: this.step, gold: this.gold,
            sack: (aiming || throwing) && !this.gold,
            armB, armF,
            look: { x: this.look.x * this.face, y: this.look.y },
        });
        if (throwing && !dead) Art.glow(ctx, armF.x, armF.y, 11, KbsCfg.puder, 0.45);
        ctx.restore();
    }
}

// ══════════════════════════════════════════
// ── Schluesseltraeger: Kobold mit goldener Zipfueltze und Laterne ──
// ══════════════════════════════════════════

// Derselbe Schattenkobold in goldener Zipfueltze, mit einer kleinen leuchtenden Laterne in der
// Hand (Bild welt-68.png). Er haelt mehr aus, laeuft schneller und wirft zwei Puderbeutel kurz
// hintereinander – beide platzen genau in ihrem angesagten Kreis.
class KbsLaternenkobold extends KbsKobold {
    constructor(x, y) {
        super(x, y);
        this.gold = true;
        this.hp = 11;
        this.maxHp = 11;
        this.speed = 66;
    }
}

// ══════════════════════════════════════════
// ── Boss: RIESEN-SCHATTENKOBOLD (Endgegner Welt 68) ──
// ══════════════════════════════════════════

// Riesen-Schattenkobold mit Schattenkeule, 146 LP vor der zentralen Hochrechnung, bleibt im
// Boss-Raum (der Schatzhoehle). Ablauf Phase 1:
//   Schattenschlag (Keule auf den Boden, dunkler Ring laeuft nach aussen) → kurz Verschnaufen →
//   Schattenstrahl (schwenkt ueber die angesagten Bahnen) → kurz Verschnaufen …
// Phase 2 (halbe LP): schneller, der Ring laeuft schneller, der Strahl schwenkt breiter und
// schneller, die Pause ist kuerzer. Es gibt keine dritten Angriffe und keine zusaetzlichen
// Zustaende: der Ring drueckt, der Strahl drueckt, die Puderwolke macht langsam – nicht mehr.
class KbsRiesenkobold extends Enemy {
    constructor(x, y) {
        super(x, y, 78, 88);
        this.hp = 146;
        this.maxHp = 146;
        this.speed = 36;
        this.damage = 2;
        this.isBoss = true;
        this.contactDamage = true;
        this.phasesThroughWalls = false;
        this.shadow = { rx: 40, ry: 12, dy: 42, alpha: 0.32 };
        this.color = KbsCfg.hautRiese;
        this.fxColor = KbsCfg.puderHell;
        this.glowColor = KbsCfg.puderHell;
        this.seed = Math.random() * 10;
        this.face = 1;
        this.look = { x: 0, y: 0.2 };
        this.phase = 1;
        this.state = 'intro';
        this.stateT = 1.9;
        this.stateDur = 1.9;
        this.seq = 0;
        this.cool = 0.8;
        this.step = 0;
        this.moving = false;
        this.bigHits = 0;
        // Schattenschlag
        this.slamPt = null;
        this.slamDone = false;
        // Schattenstrahl
        this.beamA0 = 0;
        this.beamA1 = 0;
        this.beamOrigin = null;
        this.beamLock = false;
    }

    static room(world) { return KbsArt.room(world); }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    // Wo der Riese den Strahl ins Feld schickt (Kopf der Schattenkeule, in Weltkoordinaten)
    _muzzle() { return { x: this.centerX() + this.face * 37, y: this.centerY() - 20 }; }

    _clubAngle() {
        switch (this.state) {
            case 'slamWind': return -1.5 - this._k() * 0.9;
            case 'slam': return 0.9;
            case 'beamWind': return 0.1 + this._k() * 0.25;
            case 'beamFire': return 0.34;
            default: return 0.34;
        }
    }

    update(dt, world, player, enemies, projectiles) {
        this.baseUpdate(dt, world);
        if (this.dead) { this.slamPt = null; return; }
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        if (this.phase === 1 && this.hp <= this.maxHp * 0.5) {
            this.phase = 2;
            this.speed = 48;
            this.bigHits = 0;
            KbsArt.burst(mx, my - 30, [KbsCfg.puderWolke, KbsCfg.puderHell, '#ffffff'], 26, 210, 0.7, { kind: 'star' });
            KbsArt.ring(mx, my, KbsCfg.puderHell, 104, 0.6, 6);
            KbsArt.shake(8, 0.45);
        }
        const still = this.state === 'intro' || this.state === 'pant';
        if (!still) {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 6);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 6);
            const zielstreu = this.state === 'slamWind' || this.state === 'slam' ||
                this.state === 'beamWind' || this.state === 'beamFire';
            if (!zielstreu && Math.abs(dx) > 12) this.face = dx > 0 ? 1 : -1;
        }
        this.stateT -= dt;
        switch (this.state) {
            case 'intro':
                if (this.stateT <= 0) this._set('walk', 0);
                break;
            case 'walk': this._walk(dt, world, player, dist, dx, dy); break;
            case 'slamWind':
                if (this.stateT <= 0) { this._slam(world); this._set('slam', 0.3); }
                break;
            case 'slam':
                if (this.stateT <= 0) { this.slamPt = null; this._afterBig(); }
                break;
            case 'beamWind':
                if (!this.beamLock) {
                    const m = this._muzzle();
                    const near = KbsArt.nearTarget(player, mx, my, 420);
                    const a = near ? Math.atan2(near.t.y - m.y, near.t.x - m.x) : Math.atan2(dy, dx);
                    const span = this.phase === 2 ? BEAM_SWEEP2 : BEAM_SWEEP1;
                    this.beamOrigin = m;
                    this.beamA0 = a - span / 2;
                    this.beamA1 = a + span / 2;
                    if (Math.abs(Math.cos(a)) > 0.2) this.face = Math.cos(a) > 0 ? 1 : -1;
                    if (this.stateT <= this.stateDur * 0.3) this.beamLock = true;    // Bogen steht fest
                }
                if (this.stateT <= 0) { this._fireBeam(); this._set('beamFire', 0.24); }
                break;
            case 'beamFire':
                if (this.stateT <= 0) this._afterBig();
                break;
            default:                // pant (Verschnaufpause)
                if (this.stateT <= 0) this._set('walk', 0);
        }
        KbsArt.clampToRoom(this, world);
    }

    // ── Bewegung im Raum, dann der naechste grosse Angriff ──
    _walk(dt, world, player, dist, dx, dy) {
        this.moving = !player.dead;
        if (player.dead) { this.step += dt * 1.8; return; }
        this.step += dt * 4.4;
        let vx = 0, vy = 0;
        if (dist > 132) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 78) { vx = -dx / dist; vy = -dy / dist; }
        else { vx = (-dy / dist) * (this.seed > 5 ? 1 : -1); vy = (dx / dist) * (this.seed > 5 ? 1 : -1); }
        Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
        this.cool -= dt;
        if (this.cool > 0) return;
        const cyc = this.phase === 2 ? KbsRiesenkobold.CYCLE2 : KbsRiesenkobold.CYCLE1;
        const what = cyc[this.seq % cyc.length];
        this.seq++;
        if (what === 'slam') this._startSlam(player, world);
        else if (what === 'beam') { this.beamLock = false; this._set('beamWind', this.phase === 2 ? 0.74 : 0.9); }
        else this._pant();
    }

    _pant() {
        this.cool = this.phase === 2 ? 0.5 : 0.95;
        this._set('pant', this.cool + 0.35);
    }

    // Nach grossen Angriffen: kurz verschnaufen, damit Mark zurueckschlagen kann.
    _afterBig() {
        this.bigHits++;
        this._pant();
    }

    // ── a) Schattenschlag: Keule auf den Boden, dunkler Ring laeuft nach aussen ──
    _startSlam(player, world) {
        // Die Einschlagstelle liegt bei Mark (oder dem naechsten Freund), bleibt aber in Reichweite
        // des Riesen und auf freiem Boden – der Ring, der gleich laeuft, ist derselbe Kreis.
        const near = KbsArt.nearTarget(player, this.centerX(), this.centerY(), 150);
        const mx = near ? near.t : { x: this.centerX() + this.face * 60, y: this.centerY() };
        let pt = { x: mx.x, y: mx.y };
        for (let i = 0; i < 12; i++) {
            if (KbsArt.freierPunkt(world, pt.x, pt.y, 18)) break;
            const a = Math.random() * TAU, d = 20 + i * 7;
            pt = { x: mx.x + Math.cos(a) * d, y: mx.y + Math.sin(a) * d };
        }
        this.slamPt = pt;
        this.slamDone = false;
        this._set('slamWind', this.phase === 2 ? 0.72 : 0.95);
    }

    _slam(world) {
        const pt = this.slamPt || { x: this.centerX() + this.face * 50, y: this.centerY() };
        this.slamDone = true;
        const ring = new KbsSchattenring(pt.x, pt.y, RING_R,
            this.phase === 2 ? RING_SPEED * 1.3 : RING_SPEED, 2);
        if (!KbsArt.addProp(ring)) ring.gone = true;
        KbsArt.burst(pt.x, pt.y, [KbsCfg.puderWolke, KbsCfg.puder, KbsCfg.puderHell], 18, 180, 0.55,
            { kind: 'dot', gravity: 130 });
        KbsArt.ring(pt.x, pt.y, KbsCfg.puder, 46, 0.34, 5);
        KbsArt.shake(5.4, 0.22);
    }

    // ── b) Schattenstrahl: schwenkt ueber den vorher angesagten Bogen ──
    _fireBeam() {
        const o = this.beamOrigin || this._muzzle();
        const sec = this.phase === 2 ? BEAM_TIME2 : BEAM_TIME1;
        const strahl = new KbsSchattenstrahl(o.x, o.y, this.beamA0, this.beamA1, sec, 2);
        if (!KbsArt.addProp(strahl)) strahl.gone = true;
        KbsArt.burst(o.x, o.y, [KbsCfg.puderHell, KbsCfg.puderWolke], 12, 150, 0.45, { kind: 'spark' });
        KbsArt.shake(3.6, 0.18);
    }

    // Ansagen am Boden: der Kreis des Schattenschlags und die Bahnen des Schattenstrahls – immer
    // vor allen Figuren, damit das Kind genau sieht, wo gleich was passiert.
    drawUnder(ctx, camera) {
        if (this.dead) return;
        const st = this.state;
        const k = this._k();
        if (st === 'slamWind' || st === 'slam') {
            const pt = this.slamPt;
            if (!pt) return;
            const p = camera.worldToScreen(pt.x, pt.y);
            const prev = ctx.globalAlpha;
            ctx.globalAlpha = prev * (st === 'slam' ? clamp(this.stateT / 0.3, 0, 1) : 1);
            LateWorldArt.warn(ctx, p.x, p.y, RING_R, k, KbsCfg.warn);
            // Der Krater unter der Keule ist die sichere Mitte – deshalb hell umrandet, nicht rot.
            ctx.globalAlpha = prev * (0.5 + 0.35 * k);
            ctx.fillStyle = KbsCfg.keuleDeep;
            ctx.beginPath();
            ctx.arc(p.x, p.y, RING_R0, 0, TAU);
            ctx.fill();
            ctx.strokeStyle = KbsCfg.warnHell;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(p.x, p.y, RING_R0, 0, TAU);
            ctx.stroke();
            ctx.globalAlpha = prev;
            return;
        }
        if (st === 'beamWind' || st === 'beamFire') {
            const o = this.beamOrigin || this._muzzle();
            const p = camera.worldToScreen(o.x, o.y);
            const prev = ctx.globalAlpha;
            ctx.globalAlpha = prev * (st === 'beamFire' ? clamp(this.stateT / 0.24, 0, 1) : 1);
            // Der ganze Bogen, ueber den der Strahl gleich schwenkt, liegt als Flaeche auf dem Boden:
            // was hier leuchtet, ist spaeter gefaehrlich – auch zwischen den einzelnen Bahnen.
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(this.beamA0);
            ctx.fillStyle = KbsCfg.warn;
            ctx.globalAlpha = ctx.globalAlpha * (0.1 + 0.07 * k);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, BEAM_LEN + BEAM_HALF, 0, this.beamA1 - this.beamA0);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
            for (let i = 0; i < BEAM_LANES; i++) {
                const a = this.beamA0 + ((this.beamA1 - this.beamA0) * i) / (BEAM_LANES - 1);
                LateWorldArt.lane(ctx, p.x, p.y, a, BEAM_LEN, BEAM_HALF * 2, k, KbsCfg.warn);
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
            LateWorldArt.bossDeath(ctx, this, cx, foot - 30);
            ctx.translate(cx, foot);
            this._body(ctx, true);
            ctx.restore();
            return;
        }
        ctx.translate(cx, foot);
        this._body(ctx, false);
        ctx.restore();
    }

    // Riesen-Schattenkobold: dieselbe Figur wie im Entwurf, auf Boss-Hoehe gebracht (Hitbox 78×88).
    _body(ctx, dead) {
        const S = 0.62;
        const t = Art.time + this.seed;
        const st = dead ? 'tot' : this.state;
        const k = this._k();
        const walk = this.moving && !dead ? Math.abs(Math.sin(this.step * 2)) : 0;
        const slamWind = st === 'slamWind';
        const slam = st === 'slam';
        const beamWind = st === 'beamWind';
        const beamFire = st === 'beamFire';
        const pant = st === 'pant';
        const bob = dead ? -2 : (this.moving ? walk * 2.6 : Math.sin(t * 1.7) * 2)
            + (slamWind ? k * 5 : 0) + (slam ? -6 + k * 6 : 0) + (beamFire ? -2 : 0) - (pant ? 3 : 0);
        const lean = dead ? 0 : (slamWind ? -k * 7 : 0) + (slam ? 8 * (1 - k) : 0) + (beamWind ? k * 4 : 0);
        const mood = dead ? 'tot' : (slamWind || slam || beamWind || beamFire) ? 'offen'
            : this.phase === 2 ? 'wutend' : 'ruhig';
        ctx.save();
        ctx.scale(S, S);
        ctx.scale(this.face, 1);
        Art.groundShadow(ctx, 0, 2, 78, 20, 0.18);
        KbsArt.giant(ctx, {
            lw: 4.6, t, bob, lean, mood, step: this.step,
            look: { x: this.look.x * this.face, y: this.look.y },
            clubA: this._clubAngle(),
            clubGlow: (slamWind || beamWind || beamFire) ? k : (this.phase === 2 ? 0.5 : 0.15),
        });
        ctx.restore();
    }
}

KbsRiesenkobold.CYCLE1 = ['slam', 'pant', 'beam', 'pant'];
KbsRiesenkobold.CYCLE2 = ['slam', 'beam', 'slam', 'pant'];
