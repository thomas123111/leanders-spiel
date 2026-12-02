// ── Welt 72: Geisterturnier (Idee von Leander, 02.12.2026) ──
// Das Geruest ist durch echte Rittergeister ersetzt (Qwen, 02.12.2026). Aussehen nach welt-72.png
// und der Funktion rittergeist() aus welten-entwurf.html - ein Kind muss sie auf den ersten Blick
// wiedererkennen: Geist in Metallruestung, Helm mit Sehschlitz, Federbusch, Schwert.
//
// RITTERGEIST (GtrRitter) - schleicht auf Mark zu, hebt das Schwert (Vorwarnung: breite Bahn am
//                Boden) und stuernt dann genau diese Bahn entlang. Ansagebahn = Trefferbahn:
//                beide lesen dieselben Groessen (GTR_HIT_R, Kit915.laneLength).
// SCHLUESSELTRAETER (GtrSchwarzritter) - Rittergeist in schwarzer Ruestung mit Goldrand, lila
//                Federbusch und leuchtendem Schwert; zaeher, schneller, stuernt weiter aus.
//                Nicht golden: Welt 52 hat schon eine goldene Ruestung als Schluesseltraeger.
// BOSS RIESEN-RITTERGEIST (GtrRiesenritter) - 150 LP vor der zentralen Hochrechnung, zwei Phasen:
//   Drehangriff - er dreht sich mit ausgestrecktem Schwert im Kreis. Der angesagte Kreis ist genau
//                 der Trefferkreis (GTR_SPIN_R); die Schwertspur reicht bis an seinen Rand.
//   Teleport    - er loest sich in gruenem Geisternebel auf, und die Stelle, an der er wieder
//                 auftaucht, funkelt vorher (Leanders Wunsch: "vorher funkelt die Stelle").
//
// Nur die Wirkungen, die Leander genannt hat: Schaden. Kein Gift, kein Schlaf, kein Schleim, kein
// Betaeuben, keine neuen Zustaende, keine eigenen Geschosse. Die zentrale Mindestdauer fuer
// Ansagen (BOSS_TELL_MIN in js/main.js) gilt: jede Vorwarnung des Bosses traegt einen Namen mit
// "Wind", damit js/main.js sie erkennt und notfalls anhaelt.
// Freunde verschwinden nie: ein toedlicher Treffer haut Juri und das Krokodil nur um (knockOut).
// Abgegrenzt von Geisterschloss (Welt 1), Schatten-Burg (4) und Vampirschloss (50).
// Aussehen der Welt: theme 'geisterturnier' in js/world.js, Gegend 76 in js/weltkarte.js.

const GtrCfg = {
    // Geisterleib: schimmerndes Weissblau mit blauem Rand (wie im Bild)
    ghost: '#dcf0ff', ghostMid: '#b8d8ff',
    ghostLine: 'rgba(120,170,230,0.9)',
    // Helle Metallruestung des Rittergeists
    steel: '#e8eef8', steelMid: '#b9c6d8', steelDark: '#8a96aa', steelEdge: '#4a5468', steelInk: '#2a3040',
    // Schwarze Ruestung mit Goldrand (Schluesseltraeger)
    black: '#3a3a4a', blackMid: '#2a2a36', blackDark: '#1a1a24', gold: '#ffd23f', goldInk: '#8a6a00',
    // Federbusche: rot (Rittergeist), lila (Schluesseltraeger und Boss)
    busch: '#e0262f', buschDark: '#a81a22', buschGold: '#a877ff', buschGoldDark: '#7a4ad0',
    // Leuchtende Augen im Sehschlitz
    eyeSteel: '#7fffd0', eyeBlack: '#c98aff',
    // Klingen:stahl, normale und leuchtende
    blade: '#c9d1de', bladeLight: '#ffffff', bladeMagic: '#c98aff', hilt: '#7a4a1a',
    wappen: '#a877ff',
    accent: '#3aff9a',            // gruene Geisterfackeln dieser Welt
    mist: '#bfe4ff',             // Geisternebel
    warn: '#ff8c1e',             // Ansagebahn des Ansturms
    warnSpin: '#ff3d5a',         // Ansagekreis des Drehangriffs
};

// Zwei Ruestungs-Saetze: dieselbe Figur, sofort auseinanderzuhalten
const C_GTR_STEEL = {
    steel: GtrCfg.steel, steelMid: GtrCfg.steelMid, steelDark: GtrCfg.steelDark,
    edge: GtrCfg.steelEdge, ink: GtrCfg.steelInk, blade: GtrCfg.blade,
    busch: GtrCfg.busch, buschDark: GtrCfg.buschDark, eye: GtrCfg.eyeSteel, wappen: null,
    trim: GtrCfg.steelEdge,
};
const C_GTR_BLACK = {
    steel: GtrCfg.black, steelMid: GtrCfg.blackMid, steelDark: GtrCfg.blackDark,
    edge: GtrCfg.gold, ink: GtrCfg.goldInk, blade: GtrCfg.bladeMagic,
    busch: GtrCfg.buschGold, buschDark: GtrCfg.buschGoldDark, eye: GtrCfg.eyeBlack, wappen: GtrCfg.wappen,
    trim: GtrCfg.gold,
};

// Einheiten der Figur: die Ruestung ist 138 Einheiten hoch (Fuss-/Schwebepunkt 0,0), der Busch
// reicht bis -157. Kleine Figuren zeichnen sie in GTR_S, der Boss grosser.
const GTR_S = 0.31;
const GTR_BOSS_S = 0.72;                    // im Bild der Galerie (Zelle 150 x 130) passt der Busch noch ganz hinein

// Eine Zahl pro Wirkung: Zeichnen und Trefferrechnung lesen dieselbe Konstante (Hausregel Welt 62)
const GTR_HIT_R = 15;                        // halbe Breite der Ansturmbahn = Trefferadius
const GTR_LANE_W = 2 * (GTR_HIT_R + 14);     // angesagte Bahnbreite = Bahn + Marks halbe Breite
const GTR_RUSH_SPEED = 340;                  // Tempo des Ansturms
const GTR_RUSH_MIN = 88;                       // kuerzeste Ansturmbahn = 0,26 s bei GTR_RUSH_SPEED
const GTR_SPIN_R = 80;                       // Boss: Radius des Drehangriffs (Ansage = Treffer)
const GTR_BLADE = 71;                        // Klingenlaenge der kleinen Ritter (Einheiten)

const GtrArt = {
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
        this.burst(c.x + (c.w || 20) / 2, c.y + (c.h || 20) / 2, [GtrCfg.mist, '#ffffff'], 9, 130, 0.42, { kind: 'star' });
    },

    // Alle treffbaren Ziele (Mark zuerst, dann die Freunde). Trefferfaehige sind wach und unverletzt.
    targets(player) {
        const out = [];
        if (player && !player.dead && player.iFrames <= 0 && !player.dodging) {
            out.push({ ref: player, x: player.x + player.w / 2, y: player.y + player.h / 2, w: player.w, h: player.h, isPlayer: true });
        }
        for (const c of this.companions()) {
            if (c.iFrames > 0) continue;
            out.push({ ref: c, x: c.x + (c.w || 20) / 2, y: c.y + (c.h || 20) / 2, w: c.w || 20, h: c.h || 20 });
        }
        return out;
    },

    // Naechster Ziel-Punkt (Mark oder ein Freund), auch ohne Trefferfaehigkeit zum Anvisieren
    nearTarget(player, x, y, maxD) {
        const alle = [];
        if (player && !player.dead) {
            alle.push({ ref: player, x: player.x + player.w / 2, y: player.y + player.h / 2, w: player.w, h: player.h, isPlayer: true });
        }
        for (const c of this.companions()) {
            alle.push({ ref: c, x: c.x + (c.w || 20) / 2, y: c.y + (c.h || 20) / 2, w: c.w || 20, h: c.h || 20 });
        }
        let best = null;
        for (const t of alle) {
            const d = Math.hypot(t.x - x, t.y - y);
            if (d > maxD) continue;
            if (!best || d < best.d) best = { t, d };
        }
        return best ? { t: best.t } : null;
    },

    // Flaeche: trifft Mark und die Freunde innerhalb von R, jeder hoechstens einmal (hit-Liste).
    // Der angesagte Kreis ist der Trefferkreis; ein Getroffener wird wie ueblich einen Stoss weit weggestossen.
    areaHit(x, y, R, amount, hit) {
        const player = typeof Game !== 'undefined' ? Game.player : null;
        let getroffen = 0;
        for (const t of this.targets(player)) {
            if (hit && hit.indexOf(t.ref) >= 0) continue;
            if (Math.hypot(t.x - x, t.y - y) > R + Math.max(t.w, t.h) / 2) continue;
            if (hit) hit.push(t.ref);
            getroffen++;
            const dirX = t.x - x, dirY = t.y - y;
            if (t.isPlayer) this.hurt(t.ref, amount, Math.atan2(dirY, dirX), 170);
            else this.hitCompanion(t.ref, amount);
            this.burst(t.x, t.y, [GtrCfg.mist, '#ffffff', GtrCfg.accent], 8, 140, 0.4, { kind: 'spark' });
        }
        return getroffen;
    },

    // Innenraum des Boss-Raums (nur im echten Bosskampf), sonst null.
    room(world) {
        if (typeof Game === 'undefined' || !Game.bossActive || typeof Game._bossRoomRect !== 'function') return null;
        return Game._bossRoomRect();
    },

    // Freier Punkt in der Welt (fuer den Ankunftspunkt des Teleports)?
    free(world, x, y, r) { return Kit915.free(world, x - r, y - r, r * 2, r * 2); },

    // Geisternebel an einer Stelle (aufloesen, auftauchen, Ansturm)
    mistFx(x, y, n) {
        this.burst(x, y, [GtrCfg.mist, '#ffffff', GtrCfg.accent], n || 8, 105, 0.5, { kind: 'smoke', size: 6 });
    },

    // Funkeln (ankommende Stelle des Teleports, Treffer)
    sparkFx(x, y, n) {
        this.burst(x, y, [GtrCfg.accent, '#d8fff0', '#ffffff'], n || 10, 150, 0.5, { kind: 'star' });
    },

    // Schwertspur (Klinge als leuchtender Bogen um den Drehenden)
    trailArc(ctx, x, y, r, a0, spread, color, width, alpha) {
        const prev = ctx.globalAlpha;
        ctx.globalAlpha = prev * alpha;
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(x, y, Math.max(0.5, r), a0, a0 + spread);
        ctx.stroke();
        ctx.globalAlpha = prev;
    },

    // ── Schwert: Griff, Parierstange, Klinge der Laenge len in Richtung a (Einheiten) ──
    sword(ctx, o) {
        const lw = o.lw, len = o.len;
        ctx.save();
        ctx.translate(o.x, o.y);
        ctx.rotate(o.a);
        if (o.glow) Art.glow(ctx, len * 0.55, 0, len * 0.55, GtrCfg.bladeMagic, 0.3 + 0.18 * Math.sin(o.t * 5));
        Art.limb(ctx, -11, 0, -1, 0, 5, GtrCfg.hilt, { lineWidth: lw * 0.45 });
        Art.body(ctx, -11.5, 0, 2.6, 2.6, o.col.trim, { lineWidth: lw * 0.45 });
        Art.limb(ctx, -2, -9, -2, 9, 4.4, o.col.edge, { lineWidth: lw * 0.45 });
        Art.shape(ctx, c => {
            c.moveTo(-1, -4.8);
            c.lineTo(len - 12, -3.8);
            c.lineTo(len, 0);
            c.lineTo(len - 12, 3.8);
            c.lineTo(-1, 4.8);
            c.closePath();
        }, { x: -1, y: -5, w: len + 1, h: 10 }, o.col.blade,
            { linear: true, lineWidth: lw * 0.65, outline: o.col.ink, glossy: true });
        ctx.strokeStyle = Art.alpha(GtrCfg.bladeLight, 0.7);
        ctx.lineWidth = Math.max(0.4, lw * 0.4);
        ctx.beginPath();
        ctx.moveTo(4, -1.5);
        ctx.lineTo(len - 13, -1.2);
        ctx.stroke();
        ctx.restore();
    },

    // ── Ganze Figur: Rittergeist von vorn, Schwebepunkt (0, 0), Blick nach rechts ──
    // p = { c, lw, t, bob, mood, look, arm: {x, y, a, len, glow}, dreh (0..1), geist }
    figure(ctx, p) {
        const c = p.c, lw = p.lw, t = p.t;
        const mood = p.mood || 'calm';
        const look = p.look || { x: 0, y: 0 };
        const wob = Math.sin(t * 3.2) * 2.4;
        ctx.save();
        ctx.translate(0, p.bob || 0);

        // ── Geisterschweif statt Beine (wackelt, weil der Geist schwebt) ──
        Art.shape(ctx, g => {
            g.moveTo(-28, -40);
            g.quadraticCurveTo(-31, -12, -16, 1 + wob * 0.4);
            g.quadraticCurveTo(-6, -12, 0, 4 + wob);
            g.quadraticCurveTo(8, -10, 18, 2 - wob * 0.5);
            g.quadraticCurveTo(31, -14, 28, -40);
            g.closePath();
        }, { x: -30, y: -42, w: 60, h: 48 }, GtrCfg.ghost,
            { linear: true, lineWidth: lw, outline: GtrCfg.ghostLine, glossy: false });

        // ── Brustpanzer mit Mittelgrat ──
        Art.shape(ctx, g => {
            g.moveTo(-30, -84);
            g.lineTo(30, -84);
            g.lineTo(26, -42);
            g.quadraticCurveTo(0, -30, -26, -42);
            g.closePath();
        }, { x: -30, y: -84, w: 60, h: 54 }, c.steel, { lineWidth: lw, outline: c.ink, glossy: true });
        Art.limb(ctx, 0, -82, 0, -40, 4, c.edge, { lineWidth: lw * 0.4 });
        Art.shine(ctx, -12, -70, 7, 11, -0.35, 0.3);
        // Wappen des Schluesseltraegers (lila Schild mit Goldrand)
        if (c.wappen) {
            Art.shape(ctx, g => {
                g.moveTo(-10, -74);
                g.lineTo(10, -74);
                g.lineTo(10, -63);
                g.quadraticCurveTo(0, -53, -10, -63);
                g.closePath();
            }, { x: -10, y: -74, w: 20, h: 21 }, c.wappen, { lineWidth: lw * 0.65, outline: GtrCfg.gold });
        }

        // ── Schulterplatten ──
        for (const s of [-1, 1]) {
            Art.body(ctx, s * 32, -82, 14, 9.5, c.steelMid, { rot: s * 0.3, lineWidth: lw, outline: c.ink });
        }

        // ── Geisterarm mit Schwert (Haltung kommt von aussen) ──
        const arm = p.arm || { x: 40, y: -62, a: -1.05, len: GTR_BLADE };
        Art.limb(ctx, 24, -78, arm.x, arm.y, 13, GtrCfg.ghostMid, { lineWidth: lw * 0.75, outline: GtrCfg.ghostLine });
        this.sword(ctx, { x: arm.x, y: arm.y, a: arm.a, len: arm.len, col: c, lw, t, glow: arm.glow });
        Art.body(ctx, arm.x, arm.y, 6.6, 6, GtrCfg.ghost, { lineWidth: lw * 0.7, outline: GtrCfg.ghostLine });

        // ── Helm mit Sehschlitz ──
        Art.shape(ctx, g => {
            g.moveTo(-24, -92);
            g.quadraticCurveTo(-26, -136, 0, -138);
            g.quadraticCurveTo(26, -136, 24, -92);
            g.closePath();
        }, { x: -26, y: -138, w: 52, h: 46 }, c.steel, { lineWidth: lw, outline: c.ink, glossy: true });
        Art.shine(ctx, -11, -124, 5.5, 8, -0.4, 0.32);
        ctx.fillStyle = '#0a0a14';
        ctx.beginPath();
        ctx.roundRect(-16, -121, 34, 9, 3);
        ctx.fill();
        // Augen im Sehschlitz: leuchtende Punkte, kein Gesicht - trotzdem sofort als Geist lesbar
        const ex = 1 + look.x * 3.2, ey = -116.5 + look.y * 1.6;
        if (mood === 'dead') {
            LateWorldArt.xEyes(ctx, ex + 1, ey, 4.2, 7);
        } else {
            const offen = mood === 'tired' ? 1.9 : 3.6;
            for (const dx of [-6, 8]) {
                ctx.fillStyle = c.eye;
                ctx.beginPath();
                ctx.ellipse(ex + dx, ey, 3.5, offen, 0, 0, TAU);
                ctx.fill();
            }
            Art.glow(ctx, ex + 1, ey, 17, c.eye, mood === 'tired' ? 0.2 : 0.42);
        }
        // Atemstoesse unter dem Sehschlitz
        ctx.strokeStyle = Art.alpha(c.ink, 0.6);
        ctx.lineWidth = Math.max(0.5, lw * 0.4);
        for (let i = 0; i < 3; i++) {
            const a = -108 + Math.sin(t * 2.4 + i) * 1.1;
            ctx.beginPath();
            ctx.moveTo(-8 + i * 8, a);
            ctx.lineTo(-8 + i * 8, a + 10);
            ctx.stroke();
        }

        // ── Federbusch (zuletzt: liegt ueber dem Helm) ──
        for (let i = 0; i < 4; i++) {
            Art.body(ctx, -6 - i * 8, -142 + i * 4 + Math.sin(t * 2.6 + i * 0.9) * 1.8, 7, 15,
                i % 2 ? c.buschDark : c.busch,
                { rot: -0.7 - i * 0.2, lineWidth: lw * 0.5, highlight: false });
        }
        ctx.restore();
    },
};

// ══════════════════════════════════════════
// ── der Rittergeist ( Gegner und Schluesseltraeger, eine Figur) ──
// ══════════════════════════════════════════

// main.js setzt GtrRitter als Gegner ein und GtrSchwarzritter als Schluesseltraeger
// (js/main.js:1554). Beide stuermen; der Schluesseltraeger traegt die schwarze Ruestung.
class GtrRitter extends Enemy {
    constructor(x, y) {
        super(x, y, 26, 30);
        this.hp = 8;
        this.maxHp = 8;
        this.speed = 58;
        this.damage = 1;
        this.contactDamage = true;         // die Ruestung selbst scheuert schon
        this.phasesThroughWalls = false;
        this.flying = true;                // schwebt: der Schweif haengt ueber dem Boden
        this.shadow = { rx: 11, ry: 4.2, dy: 17, alpha: 0.22 };
        this.color = GtrCfg.steelMid;
        this.fxColor = GtrCfg.mist;
        this.seed = Math.random() * 10;
        this.face = Math.random() < 0.5 ? 1 : -1;
        this.look = { x: 0, y: 0 };
        this.state = 'idle';
        this.stateT = 0;
        this.stateDur = 0;
        this.cool = randRange(0.8, 1.9);
        this.step = 0;
        this.moving = false;
        this.dir = { x: 1, y: 0 };
        this.laneLen = 90;
        this.hitOnce = [];
        this.schwarz = false;
        this._keyInit = false;         // main.js erkennt so den selbst gesetzten Leben-Wert (siehe update)
    }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    // Wie weit herum stuermt der Geist? (Schluesseltraeger zielt weiter)
    _reichweite() { return this.schwarz ? 250 : 215; }

    palette() { return this.schwarz ? C_GTR_BLACK : C_GTR_STEEL; }

    // Schwarze Ruestung mit Goldrand, lila Busch, leuchtendes Schwert (Schluesseltraeger)
    _schwarzMachen() {
        this.schwarz = true;
        this.color = GtrCfg.blackMid;
        this.fxColor = GtrCfg.bladeMagic;
    }

    update(dt, world, player, enemies, projectiles) {
        this.baseUpdate(dt, world);
        if (this.dead) return;
        if (this.isKeyGhost && !this._keyInit) {
            // Schluesseltraeger (main.js setzt das Flag nach dem Erzeugen): schwarze Ruestung,
            // zaeher, schneller. Das Leben wird erst JETZT gesetzt - so entgeht es der zentralen
            // Rechnung nicht, sondern bekommt sie genau einmal (main.js _schluesselTraegerLeben).
            this._keyInit = true;
            this._schwarzMachen();
            this.hp = this.maxHp = 11;
            this.speed = 68;
            this.cool = randRange(0.6, 1.4);
        }
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        this.moving = false;
        if (this.state !== 'wind') {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 6);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 6);
            if (this.state !== 'rush' && Math.abs(dx) > 5) this.face = dx > 0 ? 1 : -1;
        }
        this.stateT -= dt;
        switch (this.state) {
            case 'wind':
                if (this.stateT <= 0) {
                    this._set('rush', this.laneLen / GTR_RUSH_SPEED);
                    GtrArt.mistFx(mx - this.dir.x * 10, my + 8, 6);
                    GtrArt.shake(1.6, 0.08);
                }
                break;
            case 'rush': this._rush(dt, world); break;
            case 'rest':
                if (this.stateT <= 0) this._set('idle', 0);
                break;
            default: this._walk(dt, world, player, dist, dx, dy);
        }
    }

    // ── Annaeherung bis zum Ansatz: heranschleichen, dann das Schwert heben ──
    _walk(dt, world, player, dist, dx, dy) {
        if (player.dead) {
            this.step += dt * 2.1;
            Kit915.rush(this, Math.sin(this.step) * this.speed * 0.22 * dt, Math.cos(this.step * 0.7) * this.speed * 0.2 * dt, world);
            return;
        }
        this.cool -= dt;
        let vx = 0, vy = 0;
        if (dist > 42) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 24) { vx = -dx / dist; vy = -dy / dist; }
        if (vx || vy) {
            Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
            this.moving = true;
            this.step += dt * 6.4;
        } else this.step += dt * 1.7;
        if (this.cool > 0 || dist > this._reichweite()) return;
        const near = GtrArt.nearTarget(player, this.centerX(), this.centerY(), this._reichweite());
        const ziel = near ? { x: near.t.x, y: near.t.y } : { x: this.centerX() + this.face * 60, y: this.centerY() };
        let ax = ziel.x - this.centerX(), ay = ziel.y - this.centerY();
        const len = Math.hypot(ax, ay) || 1;
        ax /= len;
        ay /= len;
        if (Math.abs(ax) > 0.2) this.face = ax > 0 ? 1 : -1;
        this.dir = { x: ax, y: ay };
        // Die Bahn, die gleich angesagt wird, ist genau die Bahn, die er entlangstoemt.
        // Die Bahn wird mindestens so lang wie die kuerzeste moegliche Ansturm-Strecke - sonst ware die
        // Zeichnung kuerzer als der Lauf (die Dauer hat eine Untergrenze von 0,26 s).
        this.laneLen = Math.max(GTR_RUSH_MIN, Kit915.laneLength(this, ax, ay, world, this.schwarz ? 330 : 300));
        this.hitOnce = [];
        this._set('wind', this.schwarz ? 0.5 : 0.55);
    }

    // ── Der Ansturm: genau die angesagte Bahn entlang, Schwert voran ──
    _rush(dt, world) {
        const nx = this.dir.x, ny = this.dir.y;
        const gegenWand = Kit915.rush(this, nx * GTR_RUSH_SPEED * dt, ny * GTR_RUSH_SPEED * dt, world);
        this.moving = true;
        this.step += dt * 21;
        if (Math.random() < dt * 24) GtrArt.mistFx(this.centerX() - nx * 12, this.centerY() + 8, 2);
        GtrArt.areaHit(this.centerX(), this.centerY(), GTR_HIT_R, this.damage, this.hitOnce);
        if (this.stateT <= 0 || gegenWand) {
            this.cool = this.schwarz ? randRange(1.5, 2.2) : randRange(1.9, 2.9);
            this._set('rest', 0.34);
        }
    }

    // Ansage am Boden: die Ansturmbahn - unter allen Figuren, damit nichts verdeckt wird.
    // Dieselbe Laenge und Breite wie der Trefferbereich oben.
    drawUnder(ctx, camera) {
        if (this.dead) return;
        if (this.state !== 'wind' && this.state !== 'rush') return;
        const a = Math.atan2(this.dir.y, this.dir.x);
        const k = this.state === 'rush' ? 1 : this._k();
        const s = camera.worldToScreen(this.centerX(), this.centerY());
        LateWorldArt.lane(ctx, s.x, s.y, a, Math.max(40, this.laneLen), GTR_LANE_W, k,
            this.state === 'rush' ? GtrCfg.mist : GtrCfg.warn);
        if (this.state === 'wind') LateWorldArt.chevrons(ctx, s.x, s.y, a, k, GtrCfg.warn);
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
        if (this.isKeyGhost) LateWorldArt.keyBadge(ctx, cx, pos.y - 24 + Math.sin(Art.time * 3 + this.seed) * 2);
    }

    _body(ctx, dead) {
        const S = this.skala();
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const k = this._k();
        const wind = st === 'wind' ? k : 0;
        const rush = st === 'rush';
        const tired = !dead && this.hp <= this.maxHp / 3;
        const walk = this.moving && !dead ? Math.sin(this.step * 2) : 0;
        const bob = dead ? -6 : (this.moving ? Math.abs(walk) * 2.4 : Math.sin(t * 2.2) * 2.8)
            - wind * 9 - (rush ? 4 : 0);
        ctx.save();
        ctx.scale(this.face * S, S);
        if (this.schwarz && !dead) Art.glow(ctx, 0, -76, 78, GtrCfg.gold, 0.18 + 0.07 * Math.sin(t * 3));
        // Schwerthaltung: in der Ansage weit zurueck, im Ansturm geradeaus, sonst ueber der Schulter
        const arm = st === 'wind'
            ? { x: 20 - 14 * k, y: -92 - 10 * k, a: -2.45 - 0.25 * k, len: GTR_BLADE, glow: this.schwarz }
            : rush
                ? { x: 46, y: -68, a: 0.05, len: GTR_BLADE + 6, glow: this.schwarz }
                : { x: 40, y: -62, a: -1.05 + Math.sin(t * 1.8) * 0.09, len: GTR_BLADE, glow: this.schwarz };
        GtrArt.figure(ctx, {
            c: this.palette(), lw: 3.6, t, bob,
            mood: dead ? 'dead' : (wind > 0 || rush) ? 'attack' : tired ? 'tired' : 'calm',
            look: { x: this.look.x * this.face, y: this.look.y },
            arm,
        });
        if (rush && !dead) {
            LateWorldArt.speedLines(ctx, -14, -64, Math.atan2(this.dir.y, this.dir.x) * this.face,
                26, 11, Art.alpha(GtrCfg.mist, 0.9));
        }
        ctx.restore();
    }

    skala() { return this.schwarz ? GTR_S * 1.1 : GTR_S; }
}

// ══════════════════════════════════════════
// ── Schluesseltraeger: schwarze Ruestung mit Goldrand ──
// ══════════════════════════════════════════

// Dieselbe Figur in schwarzer Ruestung: Goldrand, lila Federbusch, leuchtendes Schwert
// (Leanders/Claudes Wunsch, WELTEN-SPEZ Abschnitt 2 und 3). Etwas zaeher und schneller.
// main.js setzt nach dem Erzeugen isKeyGhost (js/main.js:1428) und zeichnet den Schluessel
// darueber. Das Leben steht auch hier schon im Baukasten - die Galerie ruft kein update auf,
// soll also trotzdem die schwarze Ruestung zeigen. Im Spiel setzt es der Block im update.
class GtrSchwarzritter extends GtrRitter {
    constructor(x, y) {
        super(x, y);
        this._schwarzMachen();
        this.hp = 11;
        this.maxHp = 11;
        this.speed = 68;
        this.cool = randRange(0.6, 1.4);
    }
}

// ══════════════════════════════════════════
// ── Boss: RIESEN-RITTERGEIST (Endgegner Welt 72) ──
// ══════════════════════════════════════════

// Grosser Rittergeist in Metallruestung mit Schwert, 150 LP vor der zentralen Hochrechnung,
// zwei Phasen, bleibt im Boss-Raum. Kein Beruehrungsschaden: gefaehrlich sind nur die beiden
// angesagten Angriffe - so kann man ihn in seiner Pause gefahrlos hauen.
//   Drehangriff - Schwert ausgestreckt, er dreht sich im Kreis; der Ansagekreis ist der Trefferkreis
//   Teleport    - loest sich in Nebel auf, die Ankunftstelle funkelt vorher, dann steht er dort
class GtrRiesenritter extends Enemy {
    constructor(x, y) {
        super(x, y, 88, 86);
        this.hp = 150;
        this.maxHp = 150;
        this.speed = 36;
        this.damage = 2;
        this.isBoss = true;
        this.contactDamage = false;
        this.phasesThroughWalls = false;
        this.flying = true;
        this.shadow = { rx: 40, ry: 12, dy: 40, alpha: 0.3 };
        this.color = GtrCfg.steelMid;
        this.fxColor = GtrCfg.mist;
        this.seed = Math.random() * 10;
        this.face = -1;
        this.look = { x: 0, y: 0.2 };
        this.phase = 1;
        this.state = 'intro';
        this.stateT = 1.9;
        this.stateDur = 1.9;
        this.seq = 0;
        this.cool = 0.8;
        this.step = 0;
        this.moving = false;
        this.spinAngle = 0;
        this.spinRate = 0;
        this.spinR = GTR_SPIN_R;
        this.warp = null;            // Ankunftstelle des Teleports (wird vorher angezeigt)
        this.alpha = 1;              // 1 = koerperlos sichtbar, klein = im Nebel
        this.hitNow = [];
    }

    static room(world) { return GtrArt.room(world); }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    // Ein riesiges Geruest laesst sich kaum wegschubsen.
    takeDamage(amount, knockbackAngle, knockbackForce) {
        super.takeDamage(amount, knockbackAngle, (knockbackForce || 0) * 0.2);
    }

    // Innenraum des Kampfs: im echten Bosskampf der Boss-Raum, sonst eine Flaeche um den Startpunkt
    _arena(world) {
        const r = GtrArt.room(world);
        if (r) return r;
        const hx = this.centerX(), hy = this.centerY();
        return { x: hx - 176, y: hy - 142, w: 352, h: 284 };
    }

    _p2() { return this.phase === 2; }

    update(dt, world, player, enemies, projectiles) {
        this.baseUpdate(dt, world);
        if (this.dead) return;
        const inWarp = this.state === 'warpWind' || this.state === 'warpIn';
        if (!inWarp) this.alpha = 1;
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        if (this.phase === 1 && this.hp <= this.maxHp * 0.5) {
            this.phase = 2;
            this.speed = 48;
            GtrArt.burst(mx, my - 40, [GtrCfg.accent, GtrCfg.mist, '#ffffff'], 26, 210, 0.7, { kind: 'star' });
            GtrArt.ring(mx, my, GtrCfg.accent, 112, 0.6, 6);
            GtrArt.shake(8, 0.45);
        }
        // Das Schwert dreht in Phase 2 schneller
        if (this.state === 'spin') this.spinRate = Math.min(this._p2() ? 18 : 13.5, this.spinRate + 46 * dt);
        else this.spinRate *= Math.exp(-5 * dt);
        this.spinAngle = (this.spinAngle + this.spinRate * dt) % TAU;

        this.moving = false;
        const ruhige = this.state === 'intro' || this.state === 'rest';
        if (!ruhige) {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 5);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 5);
            if (this.state !== 'spin' && this.state !== 'warpWind' && Math.abs(dx) > 14) this.face = dx > 0 ? 1 : -1;
        }
        this.stateT -= dt;
        switch (this.state) {
            case 'intro':
                if (this.stateT <= 0) this._set('idle', 0);
                break;
            case 'idle': this._walk(dt, world, player, dist, dx, dy); break;
            case 'spinWind':
                if (this.stateT <= 0) {
                    this.hitNow = [];
                    this._set('spin', this._p2() ? 3.1 : 2.6);      // echte Drehzeit in Boss-Zeit
                    GtrArt.ring(mx, my + 12, GtrCfg.mist, this.spinR, 0.3, 5);
                    GtrArt.shake(3.4, 0.14);
                }
                break;
            case 'spin':
                this._spinMove(dt, world, px, py);
                this._spinHit(world, player, dt);
                if (this.stateT <= 0) this._afterAttack();
                break;
            case 'warpWind':
                // Er loest sich am alten Ort auf, die Ankunftstelle funkelt schon (drawUnder)
                this.alpha = 1 - 0.86 * this._k();
                if (Math.random() < dt * 22) GtrArt.mistFx(mx + randRange(-26, 26), my + randRange(-46, 18), 2);
                if (this.stateT <= 0) {
                    GtrArt.mistFx(mx, my - 20, 24);
                    GtrArt.ring(mx, my, GtrCfg.accent, 66, 0.34, 5);
                    if (this.warp) {
                        this.x = this.warp.x - this.w / 2;
                        this.y = this.warp.y - this.h / 2;
                    }
                    this._set('warpIn', this._p2() ? 1.0 : 1.2);
                    GtrArt.sparkFx(this.centerX(), this.centerY() - 30, 16);
                    GtrArt.mistFx(this.centerX(), this.centerY() - 20, 16);
                    GtrArt.shake(4, 0.16);
                }
                break;
            case 'warpIn':
                this.alpha = 0.14 + 0.86 * this._k();
                if (this.stateT <= 0) {
                    this.alpha = 1;
                    this.warp = null;
                    this._afterAttack();
                }
                break;
            default:                // rest
                if (this.stateT <= 0) this._set('idle', 0);
        }
    }

    // ── Bewegung im Raum, dann der naechste der beiden Angriffe ──
    _walk(dt, world, player, dist, dx, dy) {
        if (player.dead) { this.step += dt * 1.8; return; }
        this.moving = true;
        this.step += dt * 4.4;
        let vx = 0, vy = 0;
        if (dist > 150) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 84) { vx = -dx / dist; vy = -dy / dist; }
        else { vx = (-dy / dist) * (this.seed > 5 ? 1 : -1); vy = (dx / dist) * (this.seed > 5 ? 1 : -1); }
        Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
        if (this.moving && Math.random() < dt * 5) GtrArt.mistFx(this.centerX() - vx * 30, this.y + this.h - 4, 3);
        this.cool -= dt;
        if (this.cool > 0) return;
        const cyc = this._p2() ? GtrRiesenritter.CYCLE2 : GtrRiesenritter.CYCLE1;
        const what = cyc[this.seq % cyc.length];
        this.seq++;
        if (what === 'spin') this._set('spinWind', this._p2() ? 1.45 : 1.85);
        else if (what === 'warp') this._startWarp(world, player);
        else this._afterAttack();
    }

    // ── a) Drehangriff: Kreis ansagen, dann mit ausgestrecktem Schwert im Kreis drehen ──
    _spinMove(dt, world, px, py) {
        const dx = px - this.centerX(), dy = py - this.centerY();
        const d = Math.hypot(dx, dy) || 1;
        if (d < 8) return;
        const sp = (this._p2() ? 74 : 58) * Math.min(1, (this.stateDur - this.stateT) / 0.4 + 0.25);
        Kit915.rush(this, (dx / d) * sp * dt, (dy / d) * sp * dt, world);
        this.moving = true;
    }

    // Wer im angesagten Kreis steht, wird getroffen. hitNow wird mit dem Angriff geleert (nicht
    // hier), damit im selben Drehen niemand zweimal getroffen wird; danach gilt die Schutzzeit.
    _spinHit(world, player, dt) {
        const cx = this.centerX(), cy = this.centerY();
        if (GtrArt.areaHit(cx, cy, this.spinR, this.damage, this.hitNow)) GtrArt.shake(2.2, 0.08);
        if (Math.random() < dt * 9) {
            const a = this.spinAngle;
            GtrArt.burst(cx + Math.cos(a) * this.spinR, cy + Math.sin(a) * this.spinR,
                [GtrCfg.mist, '#ffffff'], 2, 90, 0.35, { kind: 'spark' });
        }
    }

    // Nach jedem Angriff eine Pause, in der man ihn erwischen kann (in Boss-Sekunden angesetzt:
    // main.js laesst Bosse mit BOSS_TEMPO = 3,45 laufen, rest 2.8 = gut 0,8 s echte Zeit).
    _afterAttack() {
        this.cool = this._p2() ? 1.9 : 2.8;
        this._set('rest', this.cool);
    }

    // ── b) Teleport: nebelfrei hier, Ankunftstelle funkelt dort ──
    _startWarp(world, player) {
        const room = this._arena(world);
        const half = Math.max(this.w, this.h) / 2;
        const cx = this.centerX(), cy = this.centerY();
        const ziele = GtrArt.targets(player);
        let best = null;
        for (let i = 0; i < 16; i++) {
            const a = Math.random() * TAU;
            const d = randRange(96, 190);
            const von = ziele.length ? ziele[i % ziele.length] : { x: cx, y: cy };
            const x = clamp(von.x + Math.cos(a) * d, room.x + half + 4, room.x + room.w - half - 4);
            const y = clamp(von.y + Math.sin(a) * d * 0.8, room.y + half + 4, room.y + room.h - half - 4);
            if (!GtrArt.free(world, x, y, half)) continue;
            const nd = Math.hypot(x - cx, y - cy);
            if (nd < 120) continue;                 // nicht direkt neben sich selbst
            if (!best || nd > best.d) best = { x, y, d: nd };
        }
        if (!best) { this.cool = 0.5; return; }
        this.warp = { x: best.x, y: best.y };
        this._set('warpWind', this._p2() ? 1.35 : 1.75);
    }

    // Ansagen am Boden: Drehkreis und funkelnde Ankunftstelle - immer unter allen Figuren
    drawUnder(ctx, camera) {
        if (this.dead) return;
        const st = this.state;
        const k = this._k();
        // Genau auf Hoehe des Trefferkreises (areaHit nutzt centerY), sonst traefe es ausserhalb
        // des gezeichneten Rings.
        const s = camera.worldToScreen(this.centerX(), this.centerY());
        if (st === 'spinWind' || st === 'spin') {
            LateWorldArt.warn(ctx, s.x, s.y, this.spinR, st === 'spin' ? 1 : k, GtrCfg.warnSpin);
            if (st === 'spinWind') {
                // Die Schwertspur wandert schon in der Ansage einmal um den Kreis
                GtrArt.trailArc(ctx, s.x, s.y, this.spinR, Art.time * 3.4, 1.5, GtrCfg.mist, 3, 0.3 + 0.3 * k);
            } else {
                ctx.save();
                ctx.globalAlpha *= 0.16;
                ctx.fillStyle = GtrCfg.warnSpin;
                ctx.beginPath();
                ctx.arc(s.x, s.y, this.spinR, 0, TAU);
                ctx.fill();
                ctx.restore();
            }
            return;
        }
        if (st === 'warpWind' && this.warp) {
            const p = camera.worldToScreen(this.warp.x, this.warp.y + 12);
            const r = 46;
            Art.glow(ctx, p.x, p.y, r * (0.7 + 0.5 * k), GtrCfg.accent, 0.3 + 0.25 * k);
            Art.ring(ctx, p.x, p.y, r * (0.3 + 0.7 * k), GtrCfg.accent, 2.6, 0.45 + 0.4 * k);
            Art.ring(ctx, p.x, p.y, r, GtrCfg.mist, 1.6, 0.3 + 0.2 * Math.sin(Art.time * 9));
            for (let i = 0; i < 4; i++) {
                const a = Art.time * 2.2 + (i * TAU) / 4;
                const d = r * (0.42 + 0.34 * Math.sin(Art.time * 3 + i));
                Art.sparkle(ctx, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d * 0.6,
                    5 + 4 * k, i % 2 ? '#d8fff0' : GtrCfg.accent, 0.5 + 0.45 * k);
            }
            for (let i = 0; i < 3; i++) {
                const q = (Art.time * 0.8 + i / 3) % 1;
                Art.glow(ctx, p.x + Math.sin(Art.time * 2 + i * 2.1) * 18, p.y - q * 26, 7, GtrCfg.mist, 0.3 * (1 - q));
            }
        }
    }

    draw(ctx, camera) {
        const pos = camera.worldToScreen(this.x, this.y);
        const cx = pos.x + this.w / 2;
        const foot = pos.y + this.h;
        ctx.save();
        if (this.dead) {
            LateWorldArt.bossDeath(ctx, this, cx, foot - 46);
            ctx.translate(cx, foot);
            this._body(ctx, true);
            ctx.restore();
            return;
        }
        ctx.translate(cx, foot);
        if (this.alpha < 0.985) {
            // Mitten im Teleport: gruener Geisternebel statt Koerper
            GtrArt.smokeBody(ctx, 0, -74, 52, this.state === 'warpWind' ? this._k() : 1 - this._k());
            if (this.alpha > 0.12) {
                ctx.globalAlpha *= this.alpha;
                this._body(ctx, false);
            }
        } else this._body(ctx, false);
        ctx.restore();
    }

    // Riesiger Rittergeist: dieselbe Figur wie die kleinen, Phase 2 mit lila Busch und mehr Glut
    _body(ctx, dead) {
        const S = GTR_BOSS_S;
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const p2 = this._p2();
        const k = this._k();
        const spinWind = st === 'spinWind' ? k : 0;
        const warpWind = st === 'warpWind' ? k : 0;
        const wind = Math.max(spinWind, warpWind);
        const spin = st === 'spin';
        const muede = st === 'rest';
        const walk = this.moving && !dead ? Math.sin(this.step * 2) : 0;
        const bob = dead ? -10 : (this.moving ? Math.abs(walk) * 4 : Math.sin(t * 1.6) * 3.4) - wind * 12;
        const c = p2 ? C_GTR_BLACK : C_GTR_STEEL;
        ctx.save();
        ctx.scale(S, S);
        if (spin && !dead) {
            // Drehung: die Ruestung schrumpft in Blickrichtung und dreht sich durch (von vorn -> Seite)
            const dreh = Math.cos(this.spinAngle);
            ctx.scale(Math.max(0.2, Math.abs(dreh)) * (dreh < 0 ? -1 : 1), 1);
        } else ctx.scale(this.face, 1);
        if (!dead) Art.glow(ctx, 0, -76, 96, p2 ? GtrCfg.bladeMagic : GtrCfg.accent, 0.13 + 0.06 * Math.sin(t * 5));
        // Schwerthaltung: Ansage ueber den Kopf, Drehangriff seitlich ausgestreckt (der Kreis unten)
        const arm = st === 'spinWind'
            ? { x: 14 - 10 * k, y: -104 - 14 * k, a: -2.4 - 0.3 * k, len: 86, glow: p2 }
            : st === 'spin'
                ? { x: 34, y: -74, a: 0, len: this.spinR / S - 34, glow: p2 }
                : warpWind > 0
                    ? { x: 30 - 16 * warpWind, y: -96, a: -2.1, len: 86, glow: p2 }
                    : { x: 40, y: -60, a: -1.02 + Math.sin(t * 1.5) * 0.08, len: 86, glow: p2 };
        GtrArt.figure(ctx, {
            c: { ...c, busch: p2 ? GtrCfg.buschGold : c.busch, buschDark: p2 ? GtrCfg.buschGoldDark : c.buschDark },
            lw: 2.1, t, bob,
            mood: dead ? 'dead' : (wind > 0 || spin || st === 'intro') ? 'attack' : muede ? 'tired' : 'calm',
            look: { x: this.look.x * (spin ? 1 : this.face), y: this.look.y },
            arm,
        });
        ctx.restore();
        // Die Schwertspur des Drehangriffs: Kreis aus Schwertspuren bis an den Ansagerand
        if (spin && !dead) this._swordWheel(ctx, S, t);
    }

    // Schwert und Spuren im Drehen (ausserhalb der Kuerperskalierung, damit die Reichweite
    // genau bis an den angesagten Kreis reicht)
    _swordWheel(ctx, S, t) {
        ctx.save();
        ctx.scale(S, S);
        const cy = -74;
        const reach = this.spinR / S;
        // Die Spuren liegen wie im Entwurf als liegende Ellipsen um ihn herum (3/4-Ansicht),
        // das Schwert selbst bleibt unberuehrt gezeichnet.
        ctx.save();
        ctx.translate(0, cy);
        for (let i = 1; i <= 3; i++) {
            ctx.save();
            ctx.rotate(this.spinAngle);
            ctx.scale(1, 0.42);
            GtrArt.trailArc(ctx, 0, 0, reach - i * 4, -0.5 - i * 0.34, 0.5 + i * 0.3,
                i % 2 ? GtrCfg.mist : '#c9d1de', (7 - i * 1.6) / 0.42, 0.42 - i * 0.09);
            ctx.restore();
        }
        ctx.rotate(this.spinAngle);
        Art.limb(ctx, 0, 0, 34, 0, 13, GtrCfg.ghostMid, { lineWidth: 1.6, outline: GtrCfg.ghostLine });
        GtrArt.sword(ctx, {
            x: 34, y: 0, a: 0, len: reach - 34, col: this._p2() ? C_GTR_BLACK : C_GTR_STEEL,
            lw: 2.1, t, glow: this._p2(),
        });
        ctx.restore();
        ctx.restore();
    }
}

// Nebelwolke beim Aufloesen/Auftauchen: mehrere weiche Kreise statt Bildfilter
GtrArt.smokeBody = function (ctx, x, y, r, k) {
    if (r <= 0.5) return;
    const prev = ctx.globalAlpha;
    const n = 7;
    for (let i = 0; i < n; i++) {
        const ang = (i * TAU) / n + i * 1.3;
        const d = r * (0.16 + 0.7 * ((i % 3) / 2)) * (0.4 + k * 0.6);
        const rr = Math.max(0.6, r * (0.6 - 0.2 * (i % 3)) * (0.45 + (1 - k) * 0.8));
        ctx.fillStyle = i % 2 ? GtrCfg.mist : GtrCfg.accent;
        ctx.globalAlpha = prev * (0.1 + 0.42 * k) * (i % 3 === 0 ? 1 : 0.6);
        ctx.beginPath();
        ctx.arc(x + Math.cos(ang) * d, y + Math.sin(ang) * d * 0.7 - k * r * 0.16, rr, 0, TAU);
        ctx.fill();
    }
    ctx.globalAlpha = prev;
};

// Umlauf der beiden Angriffe: danach eine kurze Pause, in Phase 2 die zweite Ankunft
GtrRiesenritter.CYCLE1 = ['spin', 'warp', 'idle'];
GtrRiesenritter.CYCLE2 = ['spin', 'warp', 'spin', 'warp', 'idle'];
