// ── Welt 59: Fledermausgrotte (Idee von Leander, 03.11.2026) ──
// Kleine, SCHNELLE Echo-Fledermäuse, die KOPFÜBER AN DER DECKE hängen und sich in Schwärmen auf Mark
//   stürzen: Ein Wecker ruft die Nachbarn, alle hängen auf, dann kommen sie zusammen. Jeder Stoß ist
//   angesagt – der Sturz fliegt genau über die vorher gezeigte Bahn, der Schallruf lässt sichtbar einen
//   Ring anwachsen, ehe die Schallwelle fliegt.
//   Der Schlüsselträger ist WEISS mit leuchtend LILA Flügeln.
// Boss: FLEDERMAUS-MUTTER – riesig, 148 LP (die zentrale Rechnung in js/main.js macht daraus den
//   Endstand), zwei Phasen, bleibt im Boss-Raum (Tropfsteinhalle).
//   Echo-Schrei: grosse Schallwellen-Ringe, die kreisend nach aussen wandern – angesagt mit dem
//     warnenden Fuellkreis, der genau ihre Reichweite zeigt; ausgewichen wird durch die Luecke.
//   Flügelsturm: die Schwingen drücken einen Luftstoß nach aussen – der Sturm SCHIEBT Mark weit weg.
//   Baby-Ruf: sie ruft Baby-Fledermäuse (klein, schnell, höchstens vier gleichzeitig).
//   Bei wenig Leben wird sie nach einem grossen Angriff SCHWINDELIG (Sterne, kurz wehrlos).
// Nur die Wirkungen, die Leander genannt hat: Schaden, Wegschieben, Schwärme, Schwindel. Kein Gift,
//   kein Schlaf, kein Schleim, keine Betäubung.
// Die kleinen Fledermäuse haben KEINEN Berührungsschaden: bei ihnen macht nur das Schaden, was vorher
//   angesagt wurde (Sturzbahn, Schallwelle) – wie beim Boss.

const EchoCfg = {
    fur: '#8a7fb8',             // Fell einer normalen Echo-Fledermaus (hell genug über dem Grottenboden)
    furMid: '#6f649e',
    furDark: '#4a4172',
    belly: '#ded4f2',
    wing: '#5a4d8c',
    wingMid: '#7a6ab0',
    rib: '#c9bcdf',
    claw: '#f4ecd8',
    ear: '#7a6ab0',
    earIn: '#c8a0d8',
    eye: '#ffe9b0',
    iris: '#6a1030',
    ring: '#7fe0ff',            // Schallwelle: helles Blau (Grotten-Akzent aus js/world.js)
    ringCore: '#ffffff',
    keyFur: '#f6f2ff',          // Schlüsselträger: WEISS
    keyMid: '#e4dbf7',
    keyDark: '#b9a9da',
    keyBelly: '#ffffff',
    keyWing: '#b07aff',         // … mit leuchtend LILA Flügeln
    keyWingMid: '#cf9dff',
    keyRib: '#f4e8ff',
    keyEar: '#c9a8f0',
    babyFur: '#c3b8e6',
    babyWing: '#9c88d4',
    motherFur: '#72639f',
    motherMid: '#5b4d88',
    motherBelly: '#efe6ff',
    motherWing: '#443870',
    motherWingMid: '#5f4f90',
    warn: '#ff5a3d',
    warnStorm: '#ff9f3c',
    gust: '#bfeaff',
};

// Paletten: normal, Schlüsselträger (weiß/lila), Baby, Mutter
const C_BAT = {
    fur: EchoCfg.fur, furMid: EchoCfg.furMid, furDark: EchoCfg.furDark, belly: EchoCfg.belly,
    wing: EchoCfg.wing, wingMid: EchoCfg.wingMid, rib: EchoCfg.rib, ear: EchoCfg.ear, earIn: EchoCfg.earIn,
};
const C_ECHO_KEY = {
    fur: EchoCfg.keyFur, furMid: EchoCfg.keyMid, furDark: EchoCfg.keyDark, belly: EchoCfg.keyBelly,
    wing: EchoCfg.keyWing, wingMid: EchoCfg.keyWingMid, rib: EchoCfg.keyRib, ear: EchoCfg.keyEar,
    earIn: '#f0d8ff', flatWing: true,   // leuchtend lila, ohne Schimmer darüber

};
const C_BABY = {
    fur: EchoCfg.babyFur, furMid: EchoCfg.fur, furDark: EchoCfg.furMid, belly: '#f2ecff',
    wing: EchoCfg.babyWing, wingMid: EchoCfg.keyWing, rib: EchoCfg.rib, ear: EchoCfg.babyWing,
    earIn: '#e0c8f4',
};
const C_MOTHER = {
    fur: EchoCfg.motherFur, furMid: EchoCfg.motherMid, furDark: EchoCfg.furDark, belly: EchoCfg.motherBelly,
    wing: EchoCfg.motherWing, wingMid: EchoCfg.motherWingMid, rib: '#b6a6d8', ear: EchoCfg.motherMid,
    earIn: '#d8b0e8',
};

// Höchstens so viele Schallwellen gleichzeitig unterwegs (wie die Gifttropfen in Welt 53)
const WAVE_CAP = 34;

const EchoArt = {
    // Innenraum des Boss-Raums (nur im echten Bosskampf), sonst null
    room(world) {
        if (typeof Game === 'undefined' || !Game.bossActive || typeof Game._bossRoomRect !== 'function') return null;
        return Game._bossRoomRect();
    },

    // Figur im Boss-Raum halten (Bosse verlassen den Raum nie)
    clampToRoom(e, world) {
        const r = this.room(world);
        if (!r) return;
        e.x = clamp(e.x, r.x + 2, r.x + r.w - e.w - 2);
        e.y = clamp(e.y, r.y + 2, r.y + r.h - e.h - 2);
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

    // Begleiter treffen: nie verschwinden lassen, ein tödlicher Treffer haut nur um
    // (wie js/scorpion.js:96). Geschoben wird hier niemand: Mark ignoriert den Rückstoß in
    // js/player.js:103, und Juri und das Krokodil haben kein knockbackVx - sichtbar drückt der
    // Sturm nur durch Ringe, Staub und Kamera-Wackeln.
    hitCompanion(c, amount) {
        if (c.hp - amount <= 0) c.knockOut(7);
        else c.takeDamage(amount);
        Kit915.burst(c.x + (c.w || 20) / 2, c.y + (c.h || 20) / 2,
            [EchoCfg.furDark, '#ffffff'], 9, 130, 0.42, { kind: 'star' });
    },

    // Alle treffbaren Ziele (Mark zuerst, dann die Freunde)
    targets(player) {
        const out = [];
        if (player && !player.dead) {
            out.push({
                ref: player, x: player.x + player.w / 2, y: player.y + player.h / 2,
                w: player.w, h: player.h, isPlayer: true,
            });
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

    // Flächenschaden: trifft Mark und die Freunde in KRing-Bandbreite der Wellenfront.
    // `from` = Mittelpunkt der Welle (für die Richtung des Stoßes), `band` = Trefferbreite.
    ringHit(from, R, band, amount, force, hit) {
        const player = typeof Game !== 'undefined' ? Game.player : null;
        let getroffen = 0;
        for (const t of this.targets(player)) {
            if (hit && hit.indexOf(t.ref) >= 0) continue;
            if (t.ref.dead || t.ref.koTimer > 0) continue;
            const d = Math.hypot(t.x - from.x, t.y - from.y);
            if (Math.abs(d - R) > band + Math.max(t.w, t.h) / 2) continue;
            if (hit) hit.push(t.ref);
            getroffen++;
            const a = Math.atan2(t.y - from.y, t.x - from.x);
            if (t.isPlayer) Kit915.hurt(t.ref, amount, a, force);
            else this.hitCompanion(t.ref, amount);
        }
        return getroffen;
    },

    // Naher Treffer eines Sturzes oder Flügelschlags (Kreis um einen Punkt)
    areaHit(x, y, R, amount, force, hit, awayFrom) {
        const player = typeof Game !== 'undefined' ? Game.player : null;
        let getroffen = 0;
        for (const t of this.targets(player)) {
            if (hit && hit.indexOf(t.ref) >= 0) continue;
            if (t.ref.dead || t.ref.koTimer > 0) continue;
            if (Math.hypot(t.x - x, t.y - y) > R + Math.max(t.w, t.h) / 2) continue;
            if (hit) hit.push(t.ref);
            getroffen++;
            const a = awayFrom
                ? Math.atan2(t.y - awayFrom.y, t.x - awayFrom.x)
                : Math.atan2(t.y - y, t.x - x);
            if (t.isPlayer) Kit915.hurt(t.ref, amount, a, force);
            else this.hitCompanion(t.ref, amount);
        }
        return getroffen;
    },

    // Schall-Klangbild: kleiner Ring und Funken an der Schnauze
    squeakFx(x, y, R) {
        Kit915.ring(x, y, EchoCfg.ring, R, 0.24, 2.6);
        Kit915.burst(x, y, [EchoCfg.ring, EchoCfg.ringCore, '#ffffff'], 7, 110, 0.36, { kind: 'spark' });
    },

    // Luftstoß (Flügelsturm): Staub und Windstriche
    gustFx(x, y, a, d) {
        Kit915.burst(x + Math.cos(a) * d, y + Math.sin(a) * d,
            [EchoCfg.gust, '#ffffff', EchoCfg.motherBelly], 5, 150, 0.4, { kind: 'smoke', size: 4 });
    },

    // Staubwolke aus der Grotte (aufgewachte Fledermäuse)
    dustFx(x, y) {
        Kit915.burst(x, y, ['rgba(200,176,240,0.85)', '#ffffff', 'rgba(127,224,255,0.7)'], 5, 70, 0.45,
            { kind: 'smoke', size: 3 });
    },

    // ── Ein Schwingen-Flügel: in lokal +x gerichtet, gespiegelt für die andere Seite ──
    // spread 0 = eng am Körper (hängend), 1 = ganz gespannt; flap = Schwungphase (-1..1)
    wing(ctx, c, lw, spread, flap, notch) {
        const L = 8 + spread * 21;
        const arc = 0.3 + spread * 0.5;
        const a0 = -0.85 - flap * 0.22;
        const tips = [];
        for (let i = 0; i < 4; i++) {
            const a = a0 + i * arc;
            const r = L * (1 - i * 0.07);
            tips.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
        }
        const hip = { x: -3.4, y: 8.5 + spread * 2.4 };
        Art.shape(ctx, g => {
            g.moveTo(hip.x, hip.y);
            for (let i = tips.length - 1; i >= 0; i--) {
                const t = tips[i];
                if (i === tips.length - 1) g.quadraticCurveTo(t.x * 0.5, t.y * 0.7 + 4, t.x, t.y);
                else {
                    const p = tips[i + 1];
                    g.quadraticCurveTo((p.x + t.x) * 0.31, (p.y + t.y) * 0.31 + 1.5, t.x, t.y);
                }
            }
            g.quadraticCurveTo(tips[0].x * 0.5, tips[0].y * 0.8 - 3.4, 0, -1.2);
            g.closePath();
        }, { x: -4, y: -L, w: L + 9, h: L * 2.1 }, c.wing, { lineWidth: lw, flat: !!c.flatWing });
        // Flughaut-Hell über dem oberen Drittel
        Art.shape(ctx, g => {
            g.moveTo(0, -1);
            g.quadraticCurveTo(tips[0].x * 0.5, tips[0].y * 0.8 - 2, tips[0].x, tips[0].y);
            g.quadraticCurveTo(tips[1].x * 0.55, tips[1].y * 0.6, tips[2].x * 0.82, tips[2].y * 0.82);
            g.closePath();
        }, { x: 0, y: -L, w: L, h: L }, c.wingMid, { outline: false, highlight: false });
        // Fingerknochen und Krallen
        for (let i = 0; i < tips.length; i++) {
            Art.limb(ctx, 0, -1 + i * 1.1, tips[i].x * 0.92, tips[i].y * 0.92,
                Math.max(0.7, 1.6 - i * 0.18), c.rib, { lineWidth: lw * 0.55, highlight: false });
            Art.body(ctx, tips[i].x, tips[i].y, 1.15, 1.0, EchoCfg.claw, { lineWidth: lw * 0.6, highlight: false });
        }
        // Ausgefranste Löcher im Flügel (nur bei der Mutter – sie hat schon viele Nächte hinter sich)
        if (notch) {
            ctx.fillStyle = Art.dark(c.wing, 0.5);
            for (const o of [{ x: L * 0.5, y: L * 0.1, r: 2.1 }, { x: L * 0.66, y: L * 0.42, r: 1.5 }]) {
                ctx.beginPath();
                ctx.ellipse(o.x, o.y, o.r, o.r * 0.7, 0.4, 0, TAU);
                ctx.fill();
            }
        }
    },

    // ── Ganze Fledermaus von vorn, Kopf oben (für die Hängepose dreht der Aufrufer um 180°) ──
    // Fußpunkt der Figur ist (0, 0); p = { c, lw, t, spread, flap, look, mood, hang, baby, mother,
    //                                       earUp, mouth }
    figure(ctx, p) {
        const c = p.c, lw = p.lw, t = p.t;
        const S = p.baby ? 0.78 : (p.mother ? 1.16 : 1);
        const sh = 5.2 * S;                          // Schulter
        const sy = -5 * S;
        // Flügel (hintere zuerst, dann die vorderen – wirkt wie zwei Schwingenpaare)
        for (const s of [-1, 1]) {
            ctx.save();
            ctx.translate(s * sh, sy - 1.4 * S);
            ctx.scale(s * 0.86, 0.9);
            ctx.globalAlpha *= 0.8;
            EchoArt.wing(ctx, c, lw, Math.max(0, p.spread - 0.16), -p.flap, p.mother);
            ctx.restore();
        }
        for (const s of [-1, 1]) {
            ctx.save();
            ctx.translate(s * sh, sy);
            ctx.scale(s, 1);
            EchoArt.wing(ctx, c, lw, p.spread, p.flap, p.mother);
            ctx.restore();
        }

        // ── Körper mit hellem Bauch ──
        Art.body(ctx, 0, 1.6 * S, 7.4 * S, 8.4 * S, c.fur, { glossy: true, lineWidth: lw });
        Art.body(ctx, 0, 3.4 * S, 4.9 * S, 5.6 * S, c.belly, { highlight: false, lineWidth: lw * 0.7 });
        // Fellspitzen an den Schultern
        ctx.strokeStyle = Art.light(c.fur, 0.35);
        ctx.lineWidth = lw * 0.7;
        ctx.lineCap = 'round';
        for (const s of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(s * 3.4 * S, -4.6 * S);
            ctx.lineTo(s * 5.4 * S, -7 * S);
            ctx.stroke();
        }
        // Baby-Bäuche: zwei Junge hängen bei der Mutter vorn dran (darum „Mutter“)
        if (p.mother) {
            for (const s of [-1, 1]) {
                const bx = s * 3.6 * S, by = 4.6 * S;
                Art.body(ctx, bx, by, 3.2 * S, 3 * S, C_BABY.fur, { lineWidth: lw });
                Art.body(ctx, bx, by + 1.8 * S, 2.1 * S, 1.7 * S, C_BABY.belly, { highlight: false, outline: false });
                ctx.fillStyle = Art.INK;
                for (const e of [-1, 1]) {
                    ctx.beginPath();
                    ctx.arc(bx + e * 1.2 * S, by - 0.6 * S, 0.6 * S, 0, TAU);
                    ctx.fill();
                }
            }
        }

        // ── Kopf (oben) mit großen spitzen Ohren ──
        const hy = -10.6 * S;
        const earUp = p.earUp || 0;
        for (const s of [-1, 1]) {
            const tilt = 0.34 + earUp * 0.2;
            Art.shape(ctx, g => {
                g.moveTo(s * 2.4 * S, hy - 2.6 * S);
                g.quadraticCurveTo(s * 8.4 * S, hy - 9.4 * S - tilt * 4, s * 8.1 * S, hy - 2.2 * S);
                g.quadraticCurveTo(s * 6.6 * S, hy + 0.4 * S, s * 3.4 * S, hy + 0.8 * S);
                g.closePath();
            }, { x: s > 0 ? 2.4 * S : -8.4 * S, y: hy - 13 * S, w: 6 * S, h: 13 * S }, c.ear, { lineWidth: lw });
            Art.shape(ctx, g => {
                g.moveTo(s * 3.4 * S, hy - 2.4 * S);
                g.quadraticCurveTo(s * 6.9 * S, hy - 7.4 * S - tilt * 3, s * 6.6 * S, hy - 2.4 * S);
                g.quadraticCurveTo(s * 5.4 * S, hy - 0.6 * S, s * 3.9 * S, hy - 0.4 * S);
                g.closePath();
            }, { x: s > 0 ? 3.4 * S : -6.9 * S, y: hy - 10 * S, w: 3.5 * S, h: 10 * S }, c.earIn,
                { outline: false, highlight: false });
        }
        Art.body(ctx, 0, hy, 6.6 * S, 6.1 * S, c.fur, { glossy: true, lineWidth: lw });

        // Gesicht
        const mood = p.mood;
        if (mood === 'dead') {
            LateWorldArt.xEyes(ctx, 0, hy, 1.8 * S, 3.1 * S);
        } else if (mood === 'dizzy') {
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = lw * 0.85;
            for (const s of [-1, 1]) {
                ctx.beginPath();
                for (let i = 0; i <= 14; i++) {
                    const a = i * 0.75 + t * 6 * s, r = 0.2 + i * 0.1;
                    const x = s * 3 * S + Math.cos(a) * r, y = hy + Math.sin(a) * r;
                    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
                }
                ctx.stroke();
            }
        } else {
            Art.eyes(ctx, 0, hy, (p.baby ? 2.5 : 2) * S, {
                gap: (p.baby ? 3.1 : 2.9) * S, look: p.look, seed: p.seed || 0,
                angry: mood === 'angry', iris: p.baby ? '#5a3a9a' : EchoCfg.iris,
                sclera: EchoCfg.eye, irisSize: p.baby ? 0.86 : 0.66,
                open: mood === 'tired' ? 0.45 : 1,
            });
        }
        // Nasenblatt (typisch Fledermaus) und Mund mit zwei kleinen Zähnen
        ctx.strokeStyle = Art.dark(c.furDark, 0.25);
        ctx.lineWidth = Math.max(0.7, lw * 0.75);
        ctx.beginPath();
        ctx.moveTo(0, hy + 2.2 * S);
        ctx.quadraticCurveTo(0, hy + 4 * S, 0, hy + 4.4 * S);
        ctx.moveTo(-1.5 * S, hy + 3.4 * S);
        ctx.quadraticCurveTo(0, hy + 2.4 * S, 1.5 * S, hy + 3.4 * S);
        ctx.stroke();
        Art.mouth(ctx, 0, hy + 5.6 * S, (p.mother ? 5.4 : 4) * S, p.mouth || (mood === 'open' ? 'open' : 'angry'),
            { color: EchoCfg.furDark });
        if (mood === 'open' || p.mouth === 'grin') {
            ctx.fillStyle = '#ffffff';
            for (const s of [-1, 1]) {
                ctx.beginPath();
                ctx.moveTo(s * 1.7 * S, hy + 4.9 * S);
                ctx.lineTo(s * 2.5 * S, hy + 4.9 * S);
                ctx.lineTo(s * 2, hy + 6.7 * S);
                ctx.closePath();
                ctx.fill();
            }
        }

        // ── Beine mit Klauen (unten; im Hang greifen sie nach oben in die Decke) ──
        for (const s of [-1, 1]) {
            Art.limb(ctx, s * 2.6 * S, 8.2 * S, s * 3.6 * S, 11.6 * S, 1.6 * S, c.furMid, { lineWidth: lw * 0.75 });
            for (const d of [-0.5, 0.1, 0.7]) {
                Art.limb(ctx, s * 3.6 * S, 11.6 * S, s * (3.6 + Math.cos(d * 2.2) * 2.2) * S,
                    (11.6 + Math.sin(d * 2.2) * 1.6 + 1.4) * S, 0.85 * S, EchoCfg.claw, { lineWidth: lw * 0.5 });
            }
        }
        // Schwanzhäutchen
        Art.shape(ctx, g => {
            g.moveTo(-3.4 * S, 8 * S);
            g.quadraticCurveTo(0, 13.4 * S, 3.4 * S, 8 * S);
            g.closePath();
        }, { x: -3.4 * S, y: 8 * S, w: 6.8 * S, h: 5.6 * S }, c.wingMid, { lineWidth: lw * 0.7 });
    },
};

// ══════════════════════════════════════════
// ── Schallwelle (Geschoß der Echo-Fledermäuse) ──
// ══════════════════════════════════════════

// Fliegt langsam geradeaus und ist als kleiner Schall-Ringbogen sichtbar. Trifft Mark, Juri,
// das Schattenkrokodil und den Panda – jeder höchstens einmal. Macht nur Schaden, kein Gift.
class SoundWave extends Projectile {
    constructor(x, y, angle, o) {
        const opt = o || {};
        const sp = opt.speed || 118;
        super(x, y, Math.cos(angle) * sp, Math.sin(angle) * sp, opt.damage || 1, 'enemy', opt.knock || 110);
        this.radius = 9;                  // trifft, wonach der sichtbare Bogen zielt
        this.lifetime = opt.life || 1.5;
        this.seed = Math.random() * 10;
        this.angle = angle;
        this.big = !!opt.big;
        this.hit = [];                    // schon getroffene Figuren
    }

    update(dt, world) {
        this.age += dt;
        this.lifetime -= dt;
        if (this.lifetime <= 0) { this.dead = true; return; }
        const nx = this.x + this.vx * dt, ny = this.y + this.vy * dt;
        if (world && world.isWall && world.isWall(nx, ny)) {
            // Echo: an der Wand platzt die Welle – sie fliegt nicht durch die Grottenwand
            this._pop();
            this.dead = true;
            return;
        }
        this.x = nx;
        this.y = ny;
        const player = typeof Game !== 'undefined' ? Game.player : null;
        if (player && !player.dead && !player.dodging && this.hit.indexOf(player) < 0) {
            const cx = player.x + player.w / 2, cy = player.y + player.h / 2;
            if (Math.hypot(this.x - cx, this.y - cy) < this.radius + player.w / 2) {
                this.hit.push(player);
                Kit915.hurt(player, this.damage, Math.atan2(this.vy, this.vx), this.knockback);
                this._pop();
                this.dead = true;
                return;
            }
        }
        for (const c of EchoArt.companions()) {
            const w = c.w || 20, h = c.h || 20;
            if (this.hit.indexOf(c) >= 0) continue;
            if (Math.hypot(this.x - (c.x + w / 2), this.y - (c.y + h / 2)) >= this.radius + Math.max(w, h) / 2) continue;
            this.hit.push(c);
            EchoArt.hitCompanion(c, this.damage);
            this._pop();
            this.dead = true;
            return;
        }
        if (Math.random() < dt * 12) {
            Kit915.burst(this.x, this.y, [EchoCfg.ring], 1, 14, 0.4, { kind: 'spark' });
        }
    }

    _pop() {
        Kit915.ring(this.x, this.y, EchoCfg.ring, this.big ? 26 : 15, 0.22, this.big ? 4 : 2.4);
        Kit915.burst(this.x, this.y, [EchoCfg.ring, EchoCfg.ringCore, '#ffffff'], 7, 105, 0.34, { kind: 'spark' });
    }

    draw(ctx, camera) {
        const p = camera.worldToScreen(this.x, this.y);
        const t = Art.time + this.seed;
        const r = this.radius * (this.big ? 1.7 : 1.15);
        const a = this.angle;
        Art.glow(ctx, p.x, p.y, r * 2.1, EchoCfg.ring, 0.45);
        // drei Ringe hintereinander = eine Welle, die läuft
        for (let i = 0; i < 3; i++) {
            const rr = r * (1 - i * 0.26) * (1 + 0.05 * Math.sin(t * 14 - i));
            Art.ring(ctx, p.x - Math.cos(a) * i * 4, p.y - Math.sin(a) * i * 4, rr,
                i === 0 ? EchoCfg.ringCore : EchoCfg.ring, this.big ? 3.4 : 2.2, 0.85 - i * 0.22);
        }
    }
}

// ══════════════════════════════════════════
// ── Normale Echo-Fledermaus ──
// ══════════════════════════════════════════

// Hängt kopfüber, wacht einen Schwarm auf, stürzt über eine angesagte Bahn her oder ruft eine
//   Schallwelle (angesagter Ring an der Schnauze). Schlüsselträger: weiß mit leuchtend lila Flügeln.
class EchoBat extends Enemy {
    constructor(x, y) {
        super(x, y, 26, 24);
        this.hp = 6;
        this.maxHp = 6;
        this.speed = randRange(88, 100);      // klein und schnell
        this.damage = 1;
        this.contactDamage = false;           // Schaden macht nur, was angesagt ist
        this.phasesThroughWalls = false;
        this.flying = true;
        this.shadow = { rx: 8, ry: 3.4, dy: 13, alpha: 0.24 };
        this.fxColor = EchoCfg.ring;
        this.seed = Math.random() * 10;
        this.face = Math.random() < 0.5 ? 1 : -1;
        this.look = { x: 0, y: 0.3 };
        this.state = 'hang';
        this.stateT = 0;
        this.stateDur = 0;
        this.cool = randRange(0.5, 1.6);
        this.flap = 0;
        this.step = 0;
        this.hangT = 0;
        this.white = false;                   // weiße Schlüsselträger-Fledermaus
        this.baby = false;
        this.aim = null;
        this.diveLen = 0;
        this.diveHit = [];
        this._keyInit = false;
    }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    _colors() { return this.white ? C_ECHO_KEY : (this.baby ? C_BABY : C_BAT); }

    // Maß der Sturzbahn: die Bahn ist genau so lang wie der Sturz
    _lane(world, dx, dy, dist) {
        let len = Math.min(150, Math.max(46, dist + 22));
        if (world && typeof Kit915.laneLength === 'function') {
            len = Math.min(len, Math.max(30, Kit915.laneLength(this, dx, dy, world, len)));
        }
        return len;
    }

    update(dt, world, player, enemies, projectiles) {
        this.baseUpdate(dt, world);
        if (this.dead) return;
        if (this.isKeyGhost && !this._keyInit) {
            // Schlüsselträger (Flag setzt main.js nach dem Erzeugen): weiß, lila Flügel, etwas zäher
            this._keyInit = true;
            this.white = true;
            this.hp = this.maxHp = 10;
            this.speed = randRange(100, 112);
        }
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;

        if (this.state === 'hang') {
            this.hangT += dt;
            this.flap = Math.sin(this.hangT * 1.4 + this.seed) * 0.08;
            if (!player.dead && dist < (this.white ? 215 : 185)) this._wake(enemies);
            return;
        }
        if (this.state !== 'dive' && this.state !== 'diveWind') {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 8);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 8);
            if (Math.abs(dx) > 5) this.face = dx > 0 ? 1 : -1;
        }
        this.stateT -= dt;
        switch (this.state) {
            case 'wake':
                this.flap = Math.sin(this.step * 2.2);
                this.step += dt * 12;
                if (this.stateT <= 0) this._set('hover', 0);
                break;
            case 'hover': this._hover(dt, world, player, dist, dx, dy); break;
            case 'screechWind':
                if (this.stateT <= 0) {
                    this._fireWave(projectiles);
                    this._set('screech', 0.18);
                }
                break;
            case 'screech':
                if (this.stateT <= 0) {
                    this.cool = this.white ? randRange(0.9, 1.4) : randRange(1.3, 1.9);
                    this._set('hover', 0);
                }
                break;
            case 'diveWind':
                if (this.stateT <= 0) {
                    this.diveHit = [];
                    this._set('dive', 0.3);
                }
                break;
            case 'dive': {
                const stuck = Kit915.rush(this, Math.cos(this.aimA) * this.speed * 3.1 * dt,
                    Math.sin(this.aimA) * this.speed * 3.1 * dt, world);
                this.flap = 0.12;
                this._diveHitCheck();
                if (stuck || this.stateT <= 0) this._set('lift', 0.24);
                break;
            }
            case 'lift':
                if (this.stateT <= 0) this._set('hover', 0);
                break;
            default: this._set('hover', 0);
        }
    }

    // Aufwachen: einer ruft – alle hängenden Nachbarn im Umkreis kommen mit
    _wake(enemies) {
        this._set('wake', this.baby ? 0.24 : 0.38);
        EchoArt.dustFx(this.centerX(), this.centerY());
        Kit915.ring(this.centerX(), this.centerY(), EchoCfg.ring, 22, 0.3, 2);
        if (this.baby) return;
        for (const e of enemies || []) {
            if (e === this || !(e instanceof EchoBat) || e.baby || e.dead || e.state !== 'hang') continue;
            if (Math.hypot(e.centerX() - this.centerX(), e.centerY() - this.centerY()) > 175) continue;
            e._set('wake', 0.26 + Math.random() * 0.2);
            EchoArt.dustFx(e.centerX(), e.centerY());
        }
    }

    // Schweben: Abstand halten, schwärmen, dann neu angreifen
    _hover(dt, world, player, dist, dx, dy) {
        if (player.dead) {
            this.step += dt * 2.4;
            Kit915.rush(this, Math.sin(this.step) * this.speed * 0.3 * dt,
                Math.cos(this.step * 0.7) * this.speed * 0.3 * dt, world);
            this.flap = Math.sin(this.step * 3);
            return;
        }
        this.step += dt * 9;
        this.flap = Math.sin(this.step * 1.5);
        let vx = 0, vy = 0;
        const side = this.seed > 5 ? 1 : -1;
        if (dist > 74) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 34) { vx = -dx / dist; vy = -dy / dist; }
        else { vx = (-dy / dist) * side; vy = (dx / dist) * side; }
        // wellenförmiger Flug (Fledermäuse fliegen nie gerade)
        const wob = Math.sin(this.step * 1.2) * 0.45;
        const cs = Math.cos(wob), sn = Math.sin(wob);
        Kit915.rush(this, (vx * cs - vy * sn) * this.speed * dt, (vx * sn + vy * cs) * this.speed * dt, world);
        this.cool -= dt;
        if (this.cool > 0 || dist > 168) return;
        const near = EchoArt.nearTarget(player, this.centerX(), this.centerY(), dist < 104 ? 118 : 150);
        const t = near ? near.t : { x: this.centerX() + dx, y: this.centerY() + dy };
        if (dist < 104) {
            this.aimA = Math.atan2(t.y - this.centerY(), t.x - this.centerX());
            this.aim = { x: t.x, y: t.y };
            this.diveLen = this._lane(world, Math.cos(this.aimA), Math.sin(this.aimA), dist);
            this._set('diveWind', this.white ? 0.36 : 0.44);
        } else {
            this.aimA = Math.atan2(t.y - (this.y + 6), t.x - this.centerX());
            this.aim = { x: t.x, y: t.y };
            this._set('screechWind', this.white ? 0.4 : 0.5);
        }
    }

    // Die Schallwelle fliegt genau dorthin, wohin der angesagte Ring gezielt hat
    _fireWave(projectiles) {
        const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
        const mx = this.centerX(), my = this.y + 7;
        EchoArt.squeakFx(mx + Math.cos(this.aimA || 0) * 8, my + Math.sin(this.aimA || 0) * 8, 16);
        Kit915.shake(1.4, 0.07);
        if (!list || list.length > WAVE_CAP) return;
        list.push(new SoundWave(mx + Math.cos(this.aimA || 0) * 10, my + Math.sin(this.aimA || 0) * 10,
            this.aimA || 0, { damage: 1, knock: this.white ? 140 : 110, speed: this.white ? 138 : 122 }));
    }

    // Der Sturz trifft, was in seiner Bahn hängt – jeder höchstens einmal
    _diveHitCheck() {
        const R = 15;
        if (this.diveHit.length > 4) return;
        EchoArt.areaHit(this.centerX(), this.centerY(), R, this.damage, 190, this.diveHit);
        if (Math.random() < 0.4) EchoArt.dustFx(this.centerX(), this.centerY() + 6);
    }

    // Ansagen am Boden: Sturzbahn und anwachsender Schallring (unter allen Figuren)
    drawUnder(ctx, camera) {
        if (this.dead) return;
        const st = this.state;
        if (st === 'diveWind' && this.aim) {
            const p = camera.worldToScreen(this.x + this.w / 2, this.y + this.h / 2);
            LateWorldArt.lane(ctx, p.x, p.y, this.aimA, this.diveLen, 22, this._k(), EchoCfg.warn);
        } else if (st === 'screechWind') {
            const p = camera.worldToScreen(this.centerX(), this.y + 7);
            const k = this._k();
            // der Ring an der Schnauze wächst genau auf die Größe der Welle, die gleich fliegt
            Art.ring(ctx, p.x, p.y, 4 + 9 * k, EchoCfg.ring, 2.2, 0.35 + 0.45 * k);
            LateWorldArt.chevrons(ctx, p.x, p.y, this.aimA || 0, k, EchoCfg.warn);
        }
    }

    draw(ctx, camera) {
        const pos = camera.worldToScreen(this.x, this.y);
        const cx = pos.x + this.w / 2;
        ctx.save();
        if (this.dead) {
            if (LateWorldArt.deathPop(ctx, this, cx, pos.y + this.h / 2)) {
                ctx.translate(cx, pos.y + this.h / 2 - 2);
                this._body(ctx, true);
            }
            ctx.restore();
            return;
        }
        ctx.translate(cx, pos.y + this.h / 2 - 2);
        this._body(ctx, false);
        ctx.restore();
        if (this.isKeyGhost) LateWorldArt.keyBadge(ctx, cx, pos.y - 15 + Math.sin(Art.time * 3 + this.seed) * 2);
    }

    // Figur: im Hang auf dem Kopf (180°), im Flug aufrecht; die Hängepose dreht weich zurück
    _body(ctx, dead) {
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const c = this._colors();
        const k = this._k();
        const hang = dead ? 0 : (st === 'hang' ? 1 : clamp(this.stateDur > 0 && st === 'wake' ? 1 - k : 0, 0, 1));
        const wind = st === 'screechWind' ? k : 0;
        const diveWind = st === 'diveWind' ? k : 0;
        const diving = st === 'dive';
        const tired = !dead && !this.baby && this.hp <= this.maxHp / 2;
        // Auf dem Kopf hängend: Figur um 180° drehen, im Flug zurück aufrecht
        const turn = hang * Math.PI;
        ctx.save();
        if (Math.abs(turn) > 0.001) ctx.rotate(turn);
        const lift = diveWind * 3.4 + wind * 1.6 - (diving ? 2.6 : 0);
        ctx.translate(0, -lift * (1 - hang));
        if (this.white && !dead) Art.glow(ctx, 0, 0, 30, EchoCfg.keyWing, 0.34 + 0.12 * Math.sin(t * 3));
        if (this.isKeyGhost && !dead) Art.glow(ctx, 0, 0, 20, EchoCfg.ring, 0.16);
        const spread = dead ? 0.25
            : (hang ? 0.1 : clamp(0.62 + this.flap * 0.22 + diveWind * 0.3 + (diving ? 0.42 : 0) + wind * 0.2, 0.15, 1.1));
        const mood = dead ? 'dead' : (wind || st === 'screech') ? 'open' : (tired && !diveWind) ? 'tired' : 'angry';
        EchoArt.figure(ctx, {
            c, lw: 1.2, t, seed: this.seed,
            spread, flap: dead ? 0 : this.flap * (hang ? 0.25 : 1),
            look: { x: this.look.x * this.face, y: this.look.y },
            mood, mouth: mood === 'open' ? 'open' : (this.baby ? 'grin' : null),
            earUp: wind + diveWind, baby: this.baby, mother: false,
        });
        ctx.restore();
    }
}

// ══════════════════════════════════════════
// ── Baby-Fledermaus (ruft die Mutter) ──
// ══════════════════════════════════════════

// Klein, schnell, hält sich eng bei der Mutter und umkreist Mark. Macht nur Schaden, wenn es
//   angesagt hat (Sturz oder Schallwelle) – wie die großen Echo-Fledermäuse.
class BabyBat extends EchoBat {
    constructor(x, y) {
        super(x, y);
        this.baby = true;
        this.w = 18;
        this.h = 17;
        this.hp = 3;
        this.maxHp = 3;
        this.speed = randRange(104, 118);
        this.shadow = { rx: 6, ry: 2.6, dy: 10, alpha: 0.22 };
        this.cool = randRange(0.8, 1.6);
        this.state = 'hover';               // gerufen, nicht hängend
        this.stateT = 0;
        this.stateDur = 0;
    }
}

// ══════════════════════════════════════════
// ── Boss: FLEDERMAUS-MUTTER (Endgegner Welt 59) ──
// ══════════════════════════════════════════

// Riesige Fledermaus mit zwei Jungen am Bauch, 148 LP, zwei Phasen, bleibt im Boss-Raum.
//   Echo-Schrei: grosse Schallwellen-Ringe, die von ihr nach aussen wandern (angesagt als Fuellkreis
//     bis genau zur Reichweite der Welle) – ausweichen in die Lücke, nachdem der Ring durch ist.
//   Flügelsturm: die Schwingen drücken einen Luftstoß rundherum – er SCHIEBT Mark und die Freunde weit
//     weg (und zwickt einmal), angesagt mit Strahlen und Warnkreis.
//   Baby-Ruf: ruft Baby-Fledermäuse (höchstens vier gleichzeitig, in Phase 2 vier auf einmal).
//   Phase 2 (halbe LP): schneller, die Ringe werden grösser, der Sturm kommt öfter.
//   Bei wenig Leben wird sie nach einem grossen Angriff schwindelig (Sterne, kurz wehrlos).
class BossBatMother extends Enemy {
    constructor(x, y) {
        super(x, y, 96, 78);
        this.hp = 148;
        this.maxHp = 148;
        this.speed = 33;
        this.damage = 2;
        this.isBoss = true;
        this.contactDamage = false;          // Schaden macht nur, was angesagt ist
        this.phasesThroughWalls = false;
        this.flying = true;
        this.shadow = { rx: 40, ry: 13, dy: 40, alpha: 0.3 };
        this.fxColor = EchoCfg.ring;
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
        this.flap = 0;
        this.moving = false;
        this.waves = [];                     // wandernde Schallwellen-Ringe {x,y,r,vr,R,band,hit}
        this.stormHit = [];
        this.angry = 0;
    }

    static room(world) { return EchoArt.room(world); }

    static get CYCLE1() { return ['screech', 'storm', 'pant', 'call']; }
    static get CYCLE2() { return ['screech', 'storm', 'call', 'storm', 'pant']; }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    // Reichweite des Echo-Schreis – der Ansage-Kreis zeigt genau diese Größe
    _waveR() { return this.phase === 2 ? 232 : 194; }

    // Sturm-Reichweite (Flügelspannweite)
    _stormR() { return this.phase === 2 ? 142 : 122; }

    update(dt, world, player, enemies, projectiles) {
        this.baseUpdate(dt, world);
        if (this.dead) { this._waves(dt); return; }
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        if (this.phase === 1 && this.hp <= this.maxHp * 0.5) {
            this.phase = 2;
            this.speed = 46;
            Kit915.burst(mx, my - 20, [EchoCfg.ring, EchoCfg.keyWing, '#ffffff'], 26, 210, 0.7, { kind: 'star' });
            Kit915.ring(mx, my, EchoCfg.ring, 120, 0.6, 6);
            Kit915.shake(8, 0.45);
        }
        this._waves(dt);
        const still = this.state === 'intro' || this.state === 'dizzy';
        if (!still) {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 6);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 6);
            if (this.state !== 'screechWind' && this.state !== 'screech' && Math.abs(dx) > 14) {
                this.face = dx > 0 ? 1 : -1;
            }
        }
        this.stateT -= dt;
        switch (this.state) {
            case 'intro':
                this.flap = Math.sin(this.step * 1.6);
                this.step += dt * 5;
                if (this.stateT <= 0) this._set('walk', 0);
                break;
            case 'walk': this._walk(dt, world, player, dist, dx, dy); break;
            case 'screechWind':
                if (this.stateT <= 0) {
                    this._pulse();
                    this._set('screech', 0.5);
                }
                break;
            case 'screech':
                if (this.stateT <= 0) this._afterBig();
                break;
            case 'stormWind':
                if (this.stateT <= 0) {
                    this.stormHit = [];
                    this._stormHit();
                    this._set('storm', 0.34);
                }
                break;
            case 'storm':
                this.flap = Math.sin(this.step * 9);
                this.step += dt * 12;
                if (Math.random() < dt * 26) {
                    const a = Math.random() * TAU;
                    EchoArt.gustFx(this.centerX(), this.centerY(), a, this._stormR() * (0.3 + Math.random() * 0.7));
                }
                if (this.stateT <= 0) this._afterBig();
                break;
            case 'callWind':
                if (this.stateT <= 0) {
                    this._callBabies(enemies, world);
                    this._set('call', 0.26);
                }
                break;
            case 'call':
                if (this.stateT <= 0) this._afterBig();
                break;
            case 'dizzy':
                if (this.stateT <= 0) {
                    this.cool = this.phase === 2 ? 0.5 : 0.85;
                    this._set('walk', 0);
                }
                break;
            default:                 // pant
                if (this.stateT <= 0) this._set('walk', 0);
        }
        EchoArt.clampToRoom(this, world);
    }

    // ── Bewegung im Raum, dann nächster grosser Angriff ──
    _walk(dt, world, player, dist, dx, dy) {
        this.moving = !player.dead;
        this.flap = Math.sin(this.step * 1.9);
        this.step += dt * 6.4;
        if (player.dead) return;
        let vx = 0, vy = 0;
        const side = this.seed > 5 ? 1 : -1;
        if (dist > 140) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 74) { vx = -dx / dist; vy = -dy / dist; }
        else { vx = (-dy / dist) * side; vy = (dx / dist) * side; }
        Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
        this.cool -= dt;
        if (this.cool > 0) return;
        const cyc = this.phase === 2 ? BossBatMother.CYCLE2 : BossBatMother.CYCLE1;
        let what = cyc[this.seq % cyc.length];
        this.seq++;
        if (what === 'storm' && dist > this._stormR() + 40) what = 'screech';
        if (what === 'screech') this._startScreech();
        else if (what === 'storm') this._startStorm();
        else if (what === 'call') this._startCall();
        else this.cool = this.phase === 2 ? 0.5 : 0.9;          // bewusste Verschnaufpause
    }

    // ── a) Echo-Schrei: grosse Schallwellen-Ringe ──
    _startScreech() {
        this._set('screechWind', this.phase === 2 ? 0.62 : 0.8);
    }

    // Ein Puls = ein Ring, der von ihr nach aussen wandert. Der Schrei sind drei Ringe.
    _pulse() {
        const n = this.phase === 2 ? 3 : 3;
        const R = this._waveR();
        const vr = R / (this.phase === 2 ? 0.62 : 0.78);
        for (let i = 0; i < n; i++) {
            this.waves.push({
                x: this.centerX(), y: this.centerY(), r: 12 - i * 4, vr, R,
                band: this.phase === 2 ? 20 : 17, life: 2.4, hit: [], delay: i * 0.2,
            });
        }
        Kit915.shake(6, 0.3);
        Kit915.burst(this.centerX(), this.y + 12, [EchoCfg.ring, EchoCfg.ringCore, '#ffffff'], 16, 190, 0.5,
            { kind: 'spark' });
    }

    // Ringe wachsen lassen und treffen (jeder in jedem Ring höchstens einmal)
    _waves(dt) {
        if (!this.waves.length) return;
        for (let i = this.waves.length - 1; i >= 0; i--) {
            const w = this.waves[i];
            if (w.delay > 0) { w.delay -= dt; continue; }
            w.r += w.vr * dt;
            w.life -= dt;
            EchoArt.ringHit(w, w.r, w.band, this.phase === 2 ? 2 : 1, 210, w.hit);
            if (w.r >= w.R + w.band || w.life <= 0) {
                Kit915.ring(w.x, w.y, EchoCfg.ring, w.R, 0.24, 3);
                this.waves.splice(i, 1);
            }
        }
    }

    // ── b) Flügelsturm: schiebt Mark und die Freunde weg ──
    _startStorm() {
        this.stormHit = [];
        this._set('stormWind', this.phase === 2 ? 0.56 : 0.72);
    }

    _stormHit() {
        const c = { x: this.centerX(), y: this.centerY() };
        const R = this._stormR();
        // Der Sturm drückt sichtbar weg (Ringe, Staub, Wackeln); die Wirkung selbst ist
        // der kleine Schaden - geschoben wird in diesem Spiel niemand (js/player.js:103).
        EchoArt.areaHit(c.x, c.y, R, 1, 380, this.stormHit, c);
        for (let i = 0; i < 10; i++) {
            const a = (i / 10) * TAU;
            EchoArt.gustFx(c.x, c.y, a, R * 0.75);
        }
        Kit915.ring(c.x, c.y, EchoCfg.gust, R, 0.4, 7);
        Kit915.shake(5.6, 0.26);
    }

    // ── c) Baby-Ruf ──
    _startCall() {
        this._set('callWind', this.phase === 2 ? 0.5 : 0.64);
    }

    _callBabies(enemies, world) {
        const max = this.phase === 2 ? 4 : 3;
        const n = this.phase === 2 ? 2 : 1;
        for (let i = 0; i < n; i++) {
            const a = (i / n) * TAU + Art.time;
            Kit915.summon(this, BabyBat, enemies, world, a, 52, max);
        }
        Kit915.ring(this.centerX(), this.centerY(), EchoCfg.keyWing, 90, 0.45, 4);
        Kit915.shake(3, 0.16);
    }

    // Nach grossen Angriffen: Verschnaufpause – und bei wenig Leben wird sie schwindelig.
    _afterBig() {
        const low = this.hp <= this.maxHp * 0.35;
        if (low) {
            this._set('dizzy', this.hp <= this.maxHp * 0.2 ? 2.2 : 1.7);
            Kit915.burst(this.centerX(), this.y + 10, ['#ffe35a', '#ffffff'], 13, 105, 0.5, { kind: 'star' });
            return;
        }
        this.cool = this.phase === 2 ? 0.5 : 0.9;
        this._set('pant', this.cool + 0.4);
    }

    // Ansagen am Boden: Fuellkreis des Schreis, Strahlen und Kreis des Sturms, Ringe des Rufes
    drawUnder(ctx, camera) {
        if (this.dead) return;
        const st = this.state;
        const k = this._k();
        const c = camera.worldToScreen(this.centerX(), this.centerY());
        if (st === 'screechWind') {
            // der Fuellkreis zeigt genau, wie weit der Ring gleich wandert
            LateWorldArt.warn(ctx, c.x, c.y, this._waveR(), k, EchoCfg.warn);
            for (let i = 1; i <= 3; i++) {
                Art.ring(ctx, c.x, c.y, 16 + (this._waveR() - 16) * clamp(k * 1.15 - i * 0.22, 0, 1),
                    EchoCfg.ring, 2.4, 0.22 + 0.2 * k);
            }
            return;
        }
        if (st === 'stormWind' || st === 'storm') {
            const R = this._stormR();
            LateWorldArt.warn(ctx, c.x, c.y, R, st === 'storm' ? 1 : k, EchoCfg.warnStorm);
            if (st === 'stormWind') {
                LateWorldArt.rays(ctx, c.x, c.y, 8, Art.time * 0.6, 26, R, k, EchoCfg.warnStorm);
            } else {
                LateWorldArt.rays(ctx, c.x, c.y, 8, Art.time * 2.2, 26, R, 1, EchoCfg.gust);
            }
            return;
        }
        if (st === 'callWind' || st === 'call') {
            Art.ring(ctx, c.x, c.y, 24 + 70 * k, EchoCfg.keyWing, 3, 0.3 + 0.3 * k);
            Art.ring(ctx, c.x, c.y, 18 + 40 * k, EchoCfg.ring, 2.2, 0.3 + 0.3 * k);
        }
    }

    draw(ctx, camera) {
        const pos = camera.worldToScreen(this.x, this.y);
        const cx = pos.x + this.w / 2;
        const foot = pos.y + this.h;
        ctx.save();
        if (this.dead) {
            LateWorldArt.bossDeath(ctx, this, cx, foot - 34);
            ctx.translate(cx, foot - 30);
            this._body(ctx, true);
            ctx.restore();
            return;
        }
        // wandernde Schallwellen-Ringe über dem Boden, unter den Figuren (drawUnder) – hier nur die
        // helle Wellenfront, damit sie vor der Mutter gut zu sehen ist
        for (const w of this.waves) {
            if (w.delay > 0) continue;
            const p = camera.worldToScreen(w.x, w.y);
            Art.glow(ctx, p.x, p.y, w.r * 0.5, EchoCfg.ring, 0.16);
            Art.ring(ctx, p.x, p.y, w.r, EchoCfg.ringCore, 3, 0.5);
            Art.ring(ctx, p.x, p.y, Math.max(1, w.r - w.band * 0.6), EchoCfg.ring, 6, 0.4);
        }
        ctx.translate(cx, foot - 30);
        this._body(ctx, false);
        ctx.restore();
    }

    // Mutter: dieselbe Figur wie die kleinen, 2,45-mal so groß, mit weiter gespannten Schwingen,
    // abgenutzten Flügeln und zwei Jungen am Bauch. Phase 2 mit blauen Panzerschatten und rotem Blick.
    _body(ctx, dead) {
        const S = 2.45;
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const k = this._k();
        const dizzy = st === 'dizzy';
        const rest = st === 'pant';
        const intro = st === 'intro';
        const screechWind = st === 'screechWind' ? k : 0;
        const screech = st === 'screech';
        const stormWind = st === 'stormWind' ? k : 0;
        const storm = st === 'storm';
        const callWind = st === 'callWind' ? k : 0;
        ctx.save();
        ctx.scale(S, S);
        const bob = dead ? 0 : Math.sin(t * 1.6) * 0.9 + screechWind * 2.2 + stormWind * 2.6 - (rest ? 1.3 : 0);
        ctx.translate(0, bob * 0.4);
        if (this.phase === 2 && !dead) Art.glow(ctx, 0, 0, 40, EchoCfg.ring, 0.22 + 0.08 * Math.sin(t * 2.4));
        if ((screechWind || screech) && !dead) Art.glow(ctx, 0, -22, 26, EchoCfg.ring, 0.35 + 0.4 * screechWind);
        const spread = dead ? 0.3
            : clamp(0.68 + this.flap * 0.2 + stormWind * 0.4 + (storm ? 0.5 : 0) + screechWind * 0.16
                + callWind * 0.3 + (intro ? 0.2 : 0), 0.2, 1.25);
        const mood = dead ? 'dead' : dizzy ? 'dizzy'
            : (screechWind || screech) ? 'open' : (rest || intro) ? 'tired' : 'angry';
        EchoArt.figure(ctx, {
            c: C_MOTHER, lw: 1.15, t, seed: this.seed, mother: true,
            spread, flap: dead ? 0 : this.flap * (dizzy ? 0.2 : 1),
            look: { x: this.look.x * this.face, y: this.look.y },
            mood, mouth: mood === 'open' ? 'open' : null,
            earUp: screechWind + callWind * 0.6,
        });
        if (dizzy) LateWorldArt.dizzy(ctx, 0, -30, 13, 3.4);
        ctx.restore();
    }
}
