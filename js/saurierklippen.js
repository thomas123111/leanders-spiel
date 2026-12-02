// ── Welt 71: Saurierklippen (Idee von Leander, 02.12.2026) ──
// Echte Figuren statt des Geruests (Auftrag 1202, Qwen, 02.12.2026). Aussehen nach dem Entwurf
// welten-entwurf.html (Funktionen `flugsaurier` und `stachel`), Masse auf die Spielfigur umgerechnet.
//
// KLNG (SkfSaurier)   - kleiner Flugsaurier: schwebt ueber den Klippen und schiesst einen Stachel
//                       auf Mark oder einen Freund. Die Bahn des Stachels ist als Band angesagt,
//                       ehe der Stachel losfliegt; der Stachel fliegt genau in diesem Band.
// SCHLUESSELTRAEEGER   - SkfGoldflug: goldene Fluegel, roter Kamm, kleine Krone (Leanders Wunsch).
// BOSS (SkfRiesensaurier, 145 LP vor der zentralen Hochrechnung), zwei Angriffe:
//   Windstoss   - breites Band vor dem Boss, darin werden Mark und die Freunde ein Stueck
//                 zurueck geschoben - ohne Schaden. Vorher steht das Band als Ansage am Boden.
//   Stachelhagel - mehrere Stacheln regnen von oben; wo sie landen, liegt vorher ein roter
//                 Schatten (Landekreis) am Boden.
//
// Ansage = Treffer: jedes Band und jeder Kreis wird genau so gezeichnet, wie später getroffen
// wird (getestet wird die Mitte der Figur in genau diesem Bereich). Jede Vorwarnung traegt einen
// Namen aus BOSS_TELL_STATE (`...Wind`), die zentrale Mindestdauer BOSS_TELL_MIN in js/main.js gilt.
// Der Windstoss macht keinen Schaden (Leanders Wunsch) und klemmt niemanden gegen eine Wand ein:
// geschoben wird pro Angriff hoechstens einmal und nur mit _moveWithCollision.
// Freunde verschwinden nie: ein toedlicher Treffer haut Juri und das Krokodil nur um (knockOut).
// Schaden macht beim Boss nur, was angesagt ist (contactDamage = false).
//
// Abgegrenzt von Dino-Welt (Welt 17) und Adlerhorst (Welt 42).
// Aussehen der Welt: theme 'saurierklippen' in js/world.js, Gegend 75 in js/weltkarte.js.

const SkfCfg = {
    skin: '#4fa88a', skinMid: '#3f8f74', skinDark: '#2f7a62', ink: '#143a2c',
    wing: '#e8a050', wingMid: '#c87f3a', wingSpot: '#c86a2a',
    belly: '#c8ecd8', bellyMid: '#9fd4ba',
    spine: '#ffd23f', crest: '#ff7a3c', beak: '#e8d8a8', beakMid: '#cbaf78',
    eye: '#ffffff', iris: '#5a1a00',
    goldSkin: '#f2c23a', goldMid: '#d9a624', goldDark: '#c8961a', goldInk: '#6a4a00',
    goldWing: '#ffe07a', goldWingMid: '#e9c04c', goldBelly: '#fff3c2', goldCrest: '#e0262f',
    crown: '#ffd23f', crownInk: '#8a6a00',
    spike: '#ffd23f', spikeMid: '#e8b62c', spikeInk: '#6a4a00',
    warn: '#ff3d5a', warnPush: '#7fd8e8', wind: '#d8f4ff', windMid: '#8fd0e8',
};

// Eine Zahl pro Wirkung: Zeichnen und Trefferrechnung lesen dieselbe Konstante (Hausregel Welt 62)
const SKF_FIG_S = 0.44;                  // kleine Flugsaurier (Entwurf-Einheiten -> Spielpixel)
const SKF_BOSS_S = 1.22;                 // Riesen-Flugsaurier
const SKF_SPIKE_R = 9;                       // halbe Breite der Stachel-Bahn
const SKF_SPIKE_LANE_W = 2 * (SKF_SPIKE_R + 14); // angesagte Bahnbreite = Stachel + Marks halbe Breite
const SKF_SPIKE_MAX = 240;                   // groesste angesagte Bahn eines kleinen Sauriers
const SKF_SPIKE_CAP = 26;                    // hoechstens so viele Stacheln gleichzeitig unterwegs
const SKF_HAIL_R = 34;                       // Landekreis eines Stachelhagel-Stachels (Ansage = Treffer)
const SKF_HAIL_DROP = 190;                   // Hoehe, aus der die Stacheln fallen
const SKF_HAIL_N = 7;                        // so viele Stacheln regnen herunter
const SKF_GUST_W = 112;                      // Breite des Windstoss-Bandes
const SKF_GUST_MAX = 320;                    // groesste Weite des Windstosses
const SKF_GUST_PUSH = 92;                    // Strecke, die der Windstoss zurueck schiebt (kein Schaden)

const SkfArt = {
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
        this.burst(c.x + (c.w || 20) / 2, c.y + (c.h || 20) / 2, [SkfCfg.skinDark, '#ffffff'], 9, 130, 0.42, { kind: 'star' });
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

    // Naechstes Ziel (Mark oder ein Freund)
    nearTarget(player, x, y, maxD) {
        let best = null;
        for (const t of this.targets(player)) {
            const d = Math.hypot(t.x - x, t.y - y);
            if (d > maxD) continue;
            if (!best || d < best.d) best = { t, d };
        }
        return best;
    },

    // Schiebt eine Figur ein Stueck weit in Richtung (dx, dy). Ueber _moveWithCollision, damit
    // niemand durch eine Wand fliegt oder in einer Wand stecken bleibt (Leanders Wunsch beim Windstoss).
    shove(t, dx, dy, dist, world) {
        if (!t || !t.ref || t.ref.dead) return 0;
        const len = Math.hypot(dx, dy) || 1;
        const nx = (dx / len) * dist, ny = (dy / len) * dist;
        const bx = t.ref.x, by = t.ref.y;
        // Der zentrale Helfer (js/world.js) braucht nur x/y/w/h - er schiebt Mark UND die Freunde
        // durch dieselbe Kollision (Juri und das Krokodil haben keine eigene _moveWithCollision).
        if (typeof moveWithCollision === 'function') moveWithCollision(t.ref, nx, ny, world);
        else if (t.ref._moveWithCollision) t.ref._moveWithCollision(nx, ny, world);
        else return 0;
        return Math.hypot(t.ref.x - bx, t.ref.y - by);
    },

    // ── Bereichstests: genau die Bereiche, die `warnBand` und `warnCircle` zeichnen ──

    // Liegt die Mitte einer Figur im (Teil-)Band? band = {x, y, a, len, w}, bis = wie weit der
    // Angriff in dem Band schon vorgedrungen ist (Bandlaenge = angesagter Bereich).
    inBand(band, x, y, bis) {
        const ca = Math.cos(band.a), sa = Math.sin(band.a);
        const dx = x - band.x, dy = y - band.y;
        const lx = dx * ca + dy * sa;
        const ly = -dx * sa + dy * ca;
        return lx >= 0 && lx <= (bis === undefined ? band.len : bis) && Math.abs(ly) <= band.w / 2;
    },

    // Windstoss: schiebt alles aus dem angesagten Band ein Stueck zurueck, ohne jeden Schaden.
    // Jeder wird hoechstens einmal geschoben (hit-Liste) - niemand wird gegen eine Wand gedrueckt.
    bandPush(band, pushDist, hit, world) {
        const player = typeof Game !== 'undefined' ? Game.player : null;
        const dx = Math.cos(band.a), dy = Math.sin(band.a);
        let n = 0;
        for (const t of this.targets(player)) {
            if (t.ref.dead || t.ref.koTimer > 0) continue;
            if (hit && hit.indexOf(t.ref) >= 0) continue;
            if (!this.inBand(band, t.x, t.y)) continue;
            if (hit) hit.push(t.ref);
            n++;
            this.shove(t, dx, dy, pushDist, world);
        }
        return n;
    },

    // Kreis: trifft jede Figur, deren MITTE innerhalb des angesagten Kreises steht (Hausregel
    // Welt 67: der angesagte Kreis ist die hoechste gefaehrliche Grenze).
    areaHit(x, y, R, amount, hit) {
        const player = typeof Game !== 'undefined' ? Game.player : null;
        let getroffen = 0;
        for (const t of this.targets(player)) {
            if (hit && hit.indexOf(t.ref) >= 0) continue;
            if (t.ref.dead || t.ref.koTimer > 0) continue;
            if (Math.hypot(t.x - x, t.y - y) > R) continue;
            if (hit) hit.push(t.ref);
            getroffen++;
            if (t.isPlayer) this.hurt(t.ref, amount, Math.atan2(t.y - y, t.x - x), 120);
            else this.hitCompanion(t.ref, amount);
        }
        return getroffen;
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

    // Freier Punkt in der Welt?
    free(world, x, y, r) {
        if (!world || !world.collideRect) return true;
        return world.collideRect({ x: x - r, y: y - r, w: r * 2, h: r * 2 }).length === 0;
    },

    // Laenge eines Bandes: von seinem eigenen Ursprung aus gemessen, mit demselben Punkte-Test der
    // Welt, den der Stachel spaeter selbst macht. Die Haus-Hilfsfunktion Kit915.laneLength misst von
    // der Ecke der Figur - von hier aus waere die angesagte Bahn bis zu einer halben Figur zu lang.
    bandLength(world, x, y, ux, uy, gewollt, boden) {
        if (!world || !world.isWall) return gewollt;
        for (let d = 8; d <= gewollt; d += 8) {
            if (world.isWall(x + ux * d, y + uy * d)) return Math.max(boden, d - 8);
        }
        return gewollt;
    },

    // nicht mehr als `cap` eigene Geschosse dieser Art gleichzeitig unterwegs
    unterCap(list, cap, K) {
        let n = 0;
        for (const p of list) if (!p.dead && p instanceof K) n++;
        return n < cap;
    },

    // ── Ansage-Band am Boden: exakt das Rechteck, das spaeter trifft (keine abgerundeten Enden) ──
    warnBand(ctx, x, y, a, len, w, k, color, schon) {
        const prev = ctx.globalAlpha;
        const pulse = 0.5 + 0.5 * Math.sin(Art.time * 12);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        ctx.fillStyle = color;
        ctx.strokeStyle = color;
        ctx.globalAlpha = prev * (0.13 + 0.1 * k);
        ctx.beginPath();
        ctx.rect(0, -w / 2, len, w);
        ctx.fill();
        ctx.globalAlpha = prev * (0.55 + 0.4 * pulse);
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.rect(0, -w / 2, len, w);
        ctx.stroke();
        if (schon) {
            // laufender Angriff: der Bereich leuchtet voll
            ctx.globalAlpha = prev * (0.2 + 0.16 * pulse);
            ctx.beginPath();
            ctx.rect(0, -w / 2, len, w);
            ctx.fill();
        } else {
            // wandernde Pfeilspitzen in Stossrichtung (bleiben innerhalb des Bandes)
            const s = Math.min(12, w * 0.26);
            const gap = 30;
            ctx.lineWidth = 3;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.globalAlpha = prev * (0.4 + 0.45 * k);
            ctx.beginPath();
            for (let d = (Art.time * 80) % gap + 6; d < len - s - 2; d += gap) {
                ctx.moveTo(d, -s);
                ctx.lineTo(d + s, 0);
                ctx.lineTo(d, s);
            }
            ctx.stroke();
        }
        ctx.globalAlpha = prev;
        ctx.restore();
    },

    // Roter Landeschatten am Boden (Stachelhagel) - genau der Kreis, der spaeter trifft.
    warnCircle(ctx, x, y, R, k, color) {
        const prev = ctx.globalAlpha;
        const pulse = 0.5 + 0.5 * Math.sin(Art.time * 14);
        ctx.save();
        ctx.fillStyle = color;
        ctx.strokeStyle = color;
        ctx.globalAlpha = prev * (0.14 + 0.14 * k);
        ctx.beginPath();
        ctx.arc(x, y, R, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = prev * (0.2 + 0.4 * k);
        ctx.beginPath();
        ctx.arc(x, y, Math.max(0.5, R * clamp(k, 0, 1)), 0, TAU);
        ctx.fill();
        ctx.globalAlpha = prev * (0.55 + 0.45 * pulse);
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(x, y, R, 0, TAU);
        ctx.stroke();
        ctx.globalAlpha = prev;
        ctx.restore();
    },

    // ── Stachel (Entwurf-Funktion `stachel`): nach rechts zeigend, rotierbar ──
    spike(ctx, x, y, r, rot, col) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        Art.shape(ctx, c => {
            c.moveTo(-r, -r * 0.35);
            c.lineTo(r * 1.4, 0);
            c.lineTo(-r, r * 0.35);
            c.closePath();
        }, { x: -r, y: -r * 0.35, w: r * 2.4, h: r * 0.7 }, col || SkfCfg.spike, { lineWidth: 1.3, outline: SkfCfg.spikeInk });
        ctx.strokeStyle = Art.alpha(SkfCfg.spikeInk, 0.55);
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-r * 0.7, 0);
        ctx.lineTo(r * 1.15, 0);
        ctx.stroke();
        ctx.restore();
    },

    // ── Flugsaurier (Entwurf-Funktion `flugsaurier`), Ursprung = Koerpermitte ──
    // p = { gold, riese, t, flap (-1 Fluegel oben .. 1 unten), mood, look, lw, crown, push }
    figure(ctx, p) {
        const t = p.t || 0;
        const gold = !!p.gold;
        const riese = !!p.riese;
        const lw = p.lw || 1.2;
        const haut = gold ? SkfCfg.goldSkin : SkfCfg.skin;
        const dunkel = gold ? SkfCfg.goldDark : SkfCfg.skinDark;
        const tusche = gold ? SkfCfg.goldInk : SkfCfg.ink;
        const fluegel = gold ? SkfCfg.goldWing : SkfCfg.wing;
        const fluegelMid = gold ? SkfCfg.goldWingMid : SkfCfg.wingMid;
        const bauch = gold ? SkfCfg.goldBelly : SkfCfg.belly;
        const mood = p.mood || 'calm';
        const flap = clamp(p.flap || 0, -1, 1);
        const kurz = 1 - 0.16 * Math.abs(flap);
        // Punkt des Entwurfs (fx > 0 = nach aussen) auf die Fluegellage umrechnen
        const px = (sg, fx) => sg * fx * kurz;
        const py = (fx, fy) => fy - flap * (4 + fx * 0.16);

        // ── Fluegel (Haut zwischen den Fingern), hinter dem Koerper ──
        for (const sg of [-1, 1]) {
            const bx = sg > 0 ? 0 : -92 * kurz;
            Art.shape(ctx, c => {
                c.moveTo(px(sg, 0), py(0, -6));
                c.lineTo(px(sg, 30), py(30, -40));
                c.lineTo(px(sg, 92), py(92, -30));
                c.quadraticCurveTo(px(sg, 70), py(70, -10), px(sg, 76), py(76, 8));
                c.quadraticCurveTo(px(sg, 50), py(50, 0), px(sg, 50), py(50, 18));
                c.quadraticCurveTo(px(sg, 24), py(24, 6), px(sg, 0), py(0, 12));
                c.closePath();
            }, { x: bx, y: -52 - 20 * Math.abs(flap), w: 92 * kurz, h: 78 }, fluegel, { lineWidth: lw, outline: tusche });
            // Fingerknochen
            ctx.strokeStyle = Art.alpha(fluegelMid, 0.95);
            ctx.lineWidth = Math.max(0.7, lw * 0.9);
            ctx.beginPath();
            ctx.moveTo(px(sg, 30), py(30, -40));
            ctx.lineTo(px(sg, 76), py(76, 8));
            ctx.moveTo(px(sg, 30), py(30, -40));
            ctx.lineTo(px(sg, 50), py(50, 18));
            ctx.stroke();
            // kleine Flecken auf den Fluegeln (nur die kleinen normalen Saurier)
            if (!gold && !riese) {
                ctx.fillStyle = SkfCfg.wingSpot;
                for (let i = 0; i < 3; i++) {
                    ctx.beginPath();
                    ctx.arc(px(sg, 52 + i * 10), py(52 + i * 10, -20 + i * 4), 2.6, 0, TAU);
                    ctx.fill();
                }
            }
        }

        // ── Fuesse ──
        ctx.strokeStyle = tusche;
        ctx.lineWidth = Math.max(0.8, lw * 1.3);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-6, 24); ctx.lineTo(-10, 34);
        ctx.moveTo(6, 24); ctx.lineTo(10, 34);
        ctx.stroke();

        // ── Stacheln auf dem Ruecken ──
        ctx.fillStyle = gold ? SkfCfg.goldCrest : SkfCfg.spine;
        for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(-5, -14 + i * 10);
            ctx.lineTo(-18, -10 + i * 10);
            ctx.lineTo(-5, -6 + i * 10);
            ctx.closePath();
            ctx.fill();
        }

        // ── Koerper ──
        Art.body(ctx, 0, 0, 20, 26, haut, { lineWidth: lw, outline: tusche, glossy: true });
        Art.body(ctx, 0, 6, 11, 16, bauch, { highlight: false, lineWidth: lw * 0.7, outline: tusche });

        // ── langer Kamm hinter dem Kopf ──
        Art.shape(ctx, c => {
            c.moveTo(-4, -30);
            c.lineTo(-40, -56);
            c.lineTo(2, -40);
            c.closePath();
        }, { x: -40, y: -56, w: 42, h: 27 }, gold ? SkfCfg.goldCrest : SkfCfg.crest, { lineWidth: lw * 0.9, outline: tusche });

        // ── Kopf, Schnabel, Zaehne ──
        Art.body(ctx, 4, -34, 14, 14, haut, { lineWidth: lw, outline: tusche, glossy: true });
        Art.shape(ctx, c => {
            c.moveTo(12, -40);
            c.lineTo(52, -32);
            c.lineTo(12, -26);
            c.closePath();
        }, { x: 12, y: -40, w: 40, h: 14 }, gold ? '#fff0b0' : SkfCfg.beak, { lineWidth: lw * 0.9, outline: tusche });
        ctx.fillStyle = SkfCfg.eye;
        for (let i = 0; i < 4; i++) {
            ctx.beginPath();
            ctx.moveTo(16 + i * 8, -30);
            ctx.lineTo(19 + i * 8, -25);
            ctx.lineTo(22 + i * 8, -30);
            ctx.closePath();
            ctx.fill();
        }

        // ── Auge (Kopf ist ein Profil, wie im Entwurf) ──
        const look = p.look || { x: 0, y: 0 };
        if (mood === 'dead') {
            ctx.strokeStyle = tusche;
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(2, -42); ctx.lineTo(10, -34);
            ctx.moveTo(10, -42); ctx.lineTo(2, -34);
            ctx.stroke();
        } else {
            Art.eye(ctx, 6, -38, 5, { x: look.x, y: look.y }, {
                angry: mood === 'attack',
                iris: mood === 'angry' ? '#ff3b3b' : SkfCfg.iris,
                sclera: SkfCfg.eye,
                lid: tusche,
                open: mood === 'tired' ? 0.5 : 1,
            });
        }

        // ── kleine Krone (nur der Schluesseltraeger) ──
        if (p.crown) {
            Art.shape(ctx, c => {
                c.moveTo(-6, -46);
                c.lineTo(-4, -58);
                c.lineTo(2, -51);
                c.lineTo(8, -60);
                c.lineTo(12, -48);
                c.closePath();
            }, { x: -6, y: -60, w: 18, h: 14 }, SkfCfg.crown, { lineWidth: lw * 0.8, outline: SkfCfg.crownInk });
        }
        return { headY: -38 };
    },
};

// ══════════════════════════════════════════
// ── Stachel des kleinen Flugsauriers ──
// ══════════════════════════════════════════

// Fliegt geradeaus durch das vorher angesagte Band und trifft genau darin. main.js rechnet
// gegnerische Geschosse selbst - dieser nicht (owner 'lobber', Muster js/unicorn.js:423), weil er
// nur innerhalb der angesagten Bahn trifft und am Ende der Bahn verschwindet.
class SkfStachel extends Projectile {
    constructor(band, speed, damage) {
        super(band.x, band.y, Math.cos(band.a) * speed, Math.sin(band.a) * speed, damage, 'lobber', 90);
        this.band = band;                  // {x, y, a, len, w} - der angesagte Bereich
        this.travelled = 0;
        this.radius = SKF_SPIKE_R;
        this.lifetime = 3.4;
        this.rot = band.a;
        this.hit = [];
        this.seed = Math.random() * 10;
    }

    update(dt, world) {
        this.age += dt;
        this.lifetime -= dt;
        if (this.lifetime <= 0) { this.dead = true; return; }
        const x0 = this.x, y0 = this.y;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.travelled += Math.hypot(this.x - x0, this.y - y0);
        if (this.travelled >= this.band.len) {
            SkfArt.burst(this.x, this.y, [SkfCfg.spike, SkfCfg.spikeMid], 4, 60, 0.3, { kind: 'spark' });
            this.dead = true;
            return;
        }
        if (world && world.isWall && world.isWall(this.x, this.y)) {
            SkfArt.burst(this.x, this.y, [SkfCfg.spike, '#ffffff'], 5, 70, 0.3, { kind: 'spark' });
            this.dead = true;
            return;
        }
        // Treffer nur in dem Stueck des Bandes, das der Stachel schon durchflogen hat
        const player = typeof Game !== 'undefined' ? Game.player : null;
        for (const t of SkfArt.targets(player)) {
            if (this.hit.indexOf(t.ref) >= 0) continue;
            if (t.ref.dead || t.ref.koTimer > 0) continue;
            if (!SkfArt.inBand(this.band, t.x, t.y, this.travelled)) continue;
            this.hit.push(t.ref);
            if (t.isPlayer) SkfArt.hurt(t.ref, this.damage, Math.atan2(this.vy, this.vx), 120);
            else SkfArt.hitCompanion(t.ref, this.damage);
            SkfArt.burst(t.x, t.y, [SkfCfg.spike, '#ffffff'], 8, 120, 0.36, { kind: 'spark' });
            this.dead = true;
            return;
        }
    }

    draw(ctx, camera) {
        const p = camera.worldToScreen(this.x, this.y);
        Art.glow(ctx, p.x, p.y, 11, SkfCfg.spike, 0.22);
        SkfArt.spike(ctx, p.x, p.y, SKF_SPIKE_R * 0.9, this.rot + Math.sin(Art.time * 22 + this.seed) * 0.12, SkfCfg.spike);
    }
}

// ══════════════════════════════════════════
// ── herabfallender Stachel des Riesen-Stachelhagels ──
// ══════════════════════════════════════════

// Faellt senkrecht in den vorher gezeigten roten Landschatten und trifft genau darin
// (radius SKF_HAIL_R = Ansagekreis). Eigener Treffer (owner 'lobber'): die Engine kennt keinen
// Hagel-Treffer, dieser Stachel rechnet selbst - und nur im angesagten Kreis.
class SkfHagelStachel extends Projectile {
    constructor(x, y, delay, damage, hit) {
        super(x, y, 0, 0, damage || 2, 'lobber', 0);
        this.h = SKF_HAIL_DROP + (delay || 0) * 300;
        this.delay = delay || 0;
        this.v = 0;
        this.radius = SKF_HAIL_R;
        this.lifetime = 6;
        this.hit = hit || [];
        this.rot = Math.PI / 2 + randRange(-0.18, 0.18);
        this.seed = Math.random() * 10;
    }

    update(dt, world) {
        this.age += dt;
        this.lifetime -= dt;
        if (this.lifetime <= 0) { this.dead = true; return; }
        if (this.delay > 0) { this.delay -= dt; return; }
        this.v += 1500 * dt;
        this.h -= this.v * dt;
        if (this.h > 0) return;
        SkfArt.areaHit(this.x, this.y, SKF_HAIL_R, this.damage, this.hit);
        SkfArt.burst(this.x, this.y, [SkfCfg.spike, SkfCfg.spikeMid, '#ffffff'], 12, 150, 0.44, { kind: 'spark' });
        SkfArt.ring(this.x, this.y, SkfCfg.warn, SKF_HAIL_R, 0.3, 4.5);
        SkfArt.shake(3.4, 0.12);
        this.dead = true;
    }

    draw(ctx, camera) {
        if (this.delay > 0) return;
        const p = camera.worldToScreen(this.x, this.y);
        const nah = clamp(1 - this.h / SKF_HAIL_DROP, 0, 1);
        // Schatten an der Landestelle: je naeher, desto deutlicher
        ctx.save();
        ctx.globalAlpha = (ctx.globalAlpha || 1) * (0.18 + 0.32 * nah);
        ctx.fillStyle = '#5a0f12';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, 6 + SKF_HAIL_R * 0.55 * nah, (6 + SKF_HAIL_R * 0.55 * nah) * 0.42, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
        const y = p.y - this.h;
        Art.glow(ctx, p.x, y, 16, SkfCfg.spike, 0.24 + 0.16 * nah);
        SkfArt.spike(ctx, p.x, y, SKF_SPIKE_R * 1.25, this.rot, SkfCfg.spike);
    }
}

// ══════════════════════════════════════════
// ── der kleine Flugsaurier (Gegner Welt 71) ──
// ══════════════════════════════════════════

// Schwebt um sein Ziel herum und schiesst Stacheln. main.js setzt pro Welt eine Gegnerklasse ein
// (js/main.js:1553 `add(SkfSaurier, 23)`); der Schluesseltraeger ist dieselbe Figur in golden
// (eigene Klasse SkfGoldflug, Flag `isKeyGhost` setzt main.js).
class SkfSaurier extends Enemy {
    constructor(x, y) {
        super(x, y, 30, 26);
        this.hp = this.maxHp = 7;
        this.speed = randRange(54, 64);
        this.damage = 1;
        this.contactDamage = true;
        this.phasesThroughWalls = false;
        this.flying = true;
        this.detectionRange = 262;
        this.fxColor = SkfCfg.wing;
        this.glowColor = SkfCfg.wing;
        this.shadow = { rx: 12, ry: 4.4, dy: 20, alpha: 0.22 };
        this.seed = Math.random() * 10;
        this.face = Math.random() < 0.5 ? 1 : -1;
        this.look = { x: 0, y: 0.1 };
        this.state = 'idle';
        this.stateT = 0;
        this.stateDur = 0;
        this.tellEcht = 0;              // echte Sekunden der laufenden Ansage
        this.cool = randRange(0.9, 2.0);
        this.step = Math.random() * 6;
        this.golden = false;
        this.band = null;
        this._keyInit = false;
    }

    static keyLife() { return 10; }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    update(dt, world, player, enemies, projectiles) {
        this.baseUpdate(dt, world);
        if (this.dead) return;
        if (this.isKeyGhost && !this._keyInit) {
            // Schluesseltraeger (Flag setzt main.js): golden, etwas fliker und zaeher
            this._keyInit = true;
            this.golden = true;
            this.hp = this.maxHp = SkfSaurier.keyLife();
            this.speed = randRange(66, 74);
            this.detectionRange = 290;
        }
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        const still = this.state === 'spikeWind';
        if (!still) {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 6);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 6);
            if (Math.abs(dx) > 6) this.face = dx > 0 ? 1 : -1;
        }
        this.step += dt;
        this.stateT -= dt;
        switch (this.state) {
            case 'spikeWind': {
                // Echte Sekunden der Vorwarnung mitzaehlen: ein normaler Gegner laeuft in seinem
                // Takt, und der Takt kann sich mitten in der Ansage aendern (Partymodus, Verlangsamer).
                const echt = dt / Math.max(0.2, this._tempoEff || 1);
                const mindestzeit = (typeof BOSS_TELL_MIN === 'number' ? BOSS_TELL_MIN : 0.35) + 0.02;
                this.tellEcht += echt;
                if (this.stateT <= 0 && this.tellEcht < mindestzeit) {
                    this.stateT = dt;                       // Ansage haelt noch ein Bild lang
                    break;
                }
                if (this.stateT <= 0) {
                    const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
                    if (list && SkfArt.unterCap(list, SKF_SPIKE_CAP, SkfStachel) && this.band) {
                        list.push(new SkfStachel(this.band, this.golden ? 268 : 226, 1));
                        SkfArt.burst(this.band.x, this.band.y, [SkfCfg.spike, '#ffffff'], 5, 90, 0.3, { kind: 'spark' });
                    }
                    this.band = null;
                    this._set('spit', 0.22);
                }
                break;
            }
            case 'spit':
                if (this.stateT <= 0) {
                    this.cool = this.golden ? randRange(1.2, 1.8) : randRange(1.7, 2.5);
                    this._set('glide', 0);
                }
                break;
            default: this._glide(dt, world, player, dist, dx, dy);
        }
    }

    // ── Schweben und der naechste Stachel ──
    _glide(dt, world, player, dist, dx, dy) {
        this.cool -= dt;
        if (player.dead) {
            // kein Ziel: der Saurier kreist träge weiter
            Kit915.rush(this, Math.sin(this.step * 0.9) * this.speed * 0.3 * dt,
                Math.cos(this.step * 0.6) * this.speed * 0.3 * dt, world);
            return;
        }
        // Ziel kann auch einer der Freunde sein (Leander: "auf Mark und seine Freunde")
        const near = SkfArt.nearTarget(player, this.centerX(), this.centerY(), this.detectionRange);
        const ziel = near ? near.t : { x: player.x + player.w / 2, y: player.y + player.h / 2 };
        const zx = ziel.x - this.centerX(), zy = ziel.y - this.centerY();
        const zd = Math.hypot(zx, zy) || 1;
        let vx = 0, vy = 0;
        if (zd > 190) { vx = zx / zd; vy = zy / zd; }
        else if (zd < 104) { vx = -zx / zd; vy = -zy / zd; }
        else {                                   // seitlich um das Ziel herum schweben
            const seite = this.seed > 5 ? 1 : -1;
            vx = (-zy / zd) * seite + (zx / zd) * 0.18;
            vy = (zx / zd) * seite + (zy / zd) * 0.18;
        }
        Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
        if (Math.abs(vx) > 4) this.face = vx > 0 ? 1 : -1;
        if (this.cool > 0 || zd > this.detectionRange) return;

        // Ansatz: die Bahn steht fest und wird waehrend des Fluges nicht mehr umgeworfen
        const a = Math.atan2(zy, zx);
        const ux = Math.cos(a), uy = Math.sin(a);
        const ox = this.centerX() + ux * 18, oy = this.centerY() + uy * 18;
        const len = SkfArt.bandLength(world, ox, oy, ux, uy, SKF_SPIKE_MAX, 70);
        this.band = { x: ox, y: oy, a, len, w: SKF_SPIKE_LANE_W };
        if (Math.abs(ux) > 0.25) this.face = ux > 0 ? 1 : -1;
        this.look.x = ux;
        this.look.y = uy;
        // Ansage-Dauer: die zentrale Rueckhalt-Regel aus js/main.js gilt nur fuer Bosse, ein
        // normaler Gegner laeuft in seinem Schwierigkeits-Takt. Also hier selbst in echter Zeit
        // rechnen: die Vorwarnung sieht mindestens BOSS_TELL_MIN Sekunden lang aus (mit Spielraum).
        const takt = Math.max(1, this.tempo || 1, this._tempoEff || 1);
        const mindestzeit = (typeof BOSS_TELL_MIN === 'number' ? BOSS_TELL_MIN : 0.35) * 1.08;
        this.tellEcht = 0;
        this._set('spikeWind', Math.max(this.golden ? 0.44 : 0.56, mindestzeit * takt));
    }

    // Ansage: die Stachel-Bahn am Boden, genau der Bereich, durch den der Stachel fliegt
    drawUnder(ctx, camera) {
        if (this.dead || !this.band) return;
        const st = this.state;
        if (st !== 'spikeWind') return;
        const p = camera.worldToScreen(this.band.x, this.band.y);
        SkfArt.warnBand(ctx, p.x, p.y, this.band.a, this.band.len, this.band.w, this._k(), SkfCfg.warn, false);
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
        if (this.isKeyGhost) LateWorldArt.keyBadge(ctx, cx, pos.y - 14 + Math.sin(Art.time * 3 + this.seed) * 2);
    }

    _body(ctx, dead) {
        const S = SKF_FIG_S * (this.golden ? 1.06 : 1);
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const k = this._k();
        const wind = st === 'spikeWind';
        const flap = dead ? 0 : wind ? -0.75 - 0.25 * Math.sin(t * 6)
            : st === 'spit' ? 0.9 : Math.sin(t * 5.4);
        const hover = Math.sin(t * 2.6) * 2.2 + (wind ? -1.6 : 0);
        ctx.save();
        ctx.translate(0, -30 * S - 4 - hover);
        ctx.scale(this.face * S, S);
        if (this.isKeyGhost && !dead) Art.glow(ctx, 0, -10, 30, SkfCfg.crown, 0.26 + 0.1 * Math.sin(t * 3));
        const mood = dead ? 'dead' : wind || st === 'spit' ? 'attack' : 'calm';
        SkfArt.figure(ctx, {
            gold: this.golden, riese: false, t, flap, mood, lw: 1.2 / S,
            crown: this.golden,
            look: { x: this.look.x * this.face, y: this.look.y },
        });
        ctx.restore();
    }
}

// ══════════════════════════════════════════
// ── Schluesseltraeger: das goldene Flugsaurier ──
// ══════════════════════════════════════════

// Dieselbe Figur in gold: goldene Fluegel, roter Kamm, kleine Krone (Leanders Wunsch aus
// WELTEN-SPEZ 2, Welt 71) - Muster js/bee.js: Schluesseltraeger als Farbvariante.
class SkfGoldflug extends SkfSaurier {
    constructor(x, y) {
        super(x, y);
        this.golden = true;
        this.fxColor = SkfCfg.crown;
        this.glowColor = SkfCfg.crown;
    }
}

// ══════════════════════════════════════════
// ── Boss: RIESENSAURIER (Endgegner Welt 71) ──
// ══════════════════════════════════════════

// Riesiger Flugsaurier ueber dem Horstplateau, 145 LP vor der zentralen Hochrechnung.
// Ablauf: Windstoss -> Stachelhagel -> kurze Verschnaufpause, dann von vorn.
//   Windstoss   - gut ein Sekunde liegt das Band am Boden, dann blaest er alles darin ein Stueck
//                 zurueck. Kein Schaden (Leanders Wunsch).
//   Stachelhagel- die Landekreise liegen eine Weile als rote Schatten am Boden, dann fallen die
//                 Stacheln genau darin herunter.
// Schaden macht nur, was angesagt ist (contactDamage = false).
class SkfRiesensaurier extends Enemy {
    constructor(x, y) {
        super(x, y, 92, 78);
        this.hp = 145;
        this.maxHp = 145;
        this.speed = 44;
        this.damage = 2;
        this.isBoss = true;
        this.contactDamage = false;
        this.phasesThroughWalls = false;
        this.flying = true;
        this.fxColor = SkfCfg.wing;
        this.shadow = { rx: 40, ry: 12, dy: 52, alpha: 0.3 };
        this.seed = Math.random() * 10;
        this.face = 1;
        this.look = { x: 0, y: 0.15 };
        this.state = 'intro';
        this.stateT = 1.9;
        this.stateDur = 1.9;
        this.seq = 0;
        this.cool = 0.7;
        this.step = 0;
        this.moving = false;
        this.band = null;
        this.spots = [];
        this.drops = [];
        this.hitOnce = [];
        this.drops = [];
    }

    static room(world) { return SkfArt.room(world); }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    // Innenraum des Kampfs: im echten Bosskampf der Boss-Raum, sonst eine Flaeche um den Startpunkt
    _arena(world) {
        const r = SkfArt.room(world);
        if (r) return r;
        const hx = this.homeX || this.centerX(), hy = this.homeY || this.centerY();
        return { x: hx - 180, y: hy - 140, w: 360, h: 280 };
    }

    update(dt, world, player, enemies, projectiles) {
        this.baseUpdate(dt, world);
        if (this.dead) return;
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        const still = this.state === 'intro' || this.state === 'gustWind' || this.state === 'hailWind';
        if (!still) {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 5);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 5);
            if (Math.abs(dx) > 14) this.face = dx > 0 ? 1 : -1;
        }
        this.stateT -= dt;
        switch (this.state) {
            case 'intro':
                if (this.stateT <= 0) this._set('glide', 0);
                break;
            case 'glide': this._glide(dt, world, player, dist, dx, dy); break;
            case 'gustWind':
                if (this.stateT <= 0) this._blow(world);
                break;
            case 'gustBlow':
                if (this.stateT <= 0) { this.band = null; this._afterBig(); }
                break;
            case 'hailWind':
                if (this.stateT <= 0) this._dropSpikes(projectiles);
                break;
            case 'hailFall': this._runHail(dt); break;
            default:                // 'pant'
                if (this.stateT <= 0) this._set('glide', 0);
        }
        SkfArt.clampToRoom(this, world);
    }

    // ── Bewegung ueber dem Plateau, dann der naechste grosse Angriff ──
    _glide(dt, world, player, dist, dx, dy) {
        this.moving = !player.dead;
        if (player.dead) { this.step += dt * 1.6; return; }
        this.step += dt * 4.4;
        let vx = 0, vy = 0;
        if (dist > 150) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 84) { vx = -dx / dist; vy = -dy / dist; }
        else { vx = (-dy / dist) * (this.seed > 5 ? 1 : -1); vy = (dx / dist) * (this.seed > 5 ? 1 : -1); }
        Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
        this.cool -= dt;
        if (this.cool > 0) return;
        const what = SkfRiesensaurier.CYCLE[this.seq % SkfRiesensaurier.CYCLE.length];
        this.seq++;
        if (what === 'gust') this._startGust(world, player);
        else if (what === 'hail') this._startHail(world, player);
        else this.cool = 0.85;                       // bewusste Verschnaufpause
    }

    // ── a) Windstoss: schiebt alles im angesagten Band zurueck, ohne Schaden ──
    _startGust(world, player) {
        const mx = this.centerX(), my = this.centerY() + 10;
        const near = SkfArt.nearTarget(player, mx, my, 1e9);
        let ax = this.face, ay = 0;
        if (near) { ax = near.t.x - mx; ay = near.t.y - my; }
        const al = Math.hypot(ax, ay) || 1;
        ax /= al; ay /= al;
        const len = SkfArt.bandLength(world, mx, my, ax, ay, SKF_GUST_MAX, 90);
        this.band = { x: mx, y: my, a: Math.atan2(ay, ax), len, w: SKF_GUST_W };
        if (Math.abs(ax) > 0.2) this.face = ax > 0 ? 1 : -1;
        this.look.x = ax;
        this.look.y = ay;
        this._set('gustWind', 0.95);
    }

    // Der Wind stoest genau in dem Band, das angesagt war - und schiebt nur, er macht keinen Schaden.
    _blow(world) {
        if (!this.band) { this._afterBig(); return; }
        this.hitOnce = [];
        const n = SkfArt.bandPush(this.band, SKF_GUST_PUSH, this.hitOnce, world);
        const ca = Math.cos(this.band.a), sa = Math.sin(this.band.a);
        for (let i = 0; i < 5; i++) {
            const d = 20 + i * (this.band.len - 20) / 4;
            const x = this.band.x + ca * d, y = this.band.y + sa * d;
            SkfArt.burst(x, y, [SkfCfg.wind, SkfCfg.windMid, '#ffffff'], 5, 210, 0.42, { kind: 'spark' });
        }
        SkfArt.shake(4.4, 0.22);
        if (n > 0) SkfArt.burst(this.band.x + ca * 40, this.band.y + sa * 40, [SkfCfg.wind], 8, 190, 0.4, { kind: 'spark' });
        this._set('gustBlow', 0.52);
    }

    // ── b) Riesen-Stachelhagel: rote Landschatten, dann fallen die Stacheln ──
    _startHail(world, player) {
        const r = this._arena(world);
        const spots = [];
        const push = (x, y) => {
            for (const s of spots) if (Math.hypot(s.x - x, s.y - y) < SKF_HAIL_R * 1.5) return false;
            spots.push({ x, y });
            return true;
        };
        // erst die Ziele (Mark und die Freunde), dann die uebrigen Plaetze rundherum
        for (const t of SkfArt.targets(player)) {
            if (spots.length >= SKF_HAIL_N) break;
            const x = clamp(t.x, r.x + SKF_HAIL_R + 4, r.x + r.w - SKF_HAIL_R - 4);
            const y = clamp(t.y, r.y + SKF_HAIL_R + 4, r.y + r.h - SKF_HAIL_R - 4);
            if (SkfArt.free(world, x, y, SKF_HAIL_R * 0.7)) push(x, y);
        }
        for (let tries = 0; tries < 80 && spots.length < SKF_HAIL_N; tries++) {
            const x = randRange(r.x + SKF_HAIL_R + 6, r.x + r.w - SKF_HAIL_R - 6);
            const y = randRange(r.y + SKF_HAIL_R + 6, r.y + r.h - SKF_HAIL_R - 6);
            if (Math.hypot(x - this.centerX(), y - this.centerY()) < 52) continue;
            if (!SkfArt.free(world, x, y, SKF_HAIL_R * 0.7)) continue;
            push(x, y);
        }
        this.spots = spots;
        this._set('hailWind', 1.15);
    }

    _dropSpikes(projectiles) {
        const list = projectiles || (typeof Game !== 'undefined' ? Game.projectiles : null);
        this.hitOnce = [];
        this.drops = [];
        if (list) {
            for (let i = 0; i < this.spots.length; i++) {
                if (!SkfArt.unterCap(list, SKF_SPIKE_CAP, SkfHagelStachel)) break;
                const d = new SkfHagelStachel(this.spots[i].x, this.spots[i].y, i * 0.08, 2, this.hitOnce);
                list.push(d);
                this.drops.push(d);
            }
        }
        SkfArt.shake(5.2, 0.24);
        // Die Zustandszeit laeuft in Boss-Zeit (BOSS_TEMPO): die Stacheln fallen in echter Zeit
        // gut 0,9 s durch die Luft - so lange muss der Zustand bleiben.
        this._set('hailFall', 4.6);
    }

    // Der Hagel ist vorbei, wenn der letzte Stachel aufgeschlagen ist.
    _runHail(dt) {
        let lebt = false;
        for (const d of this.drops) if (d && !d.dead) lebt = true;
        if (this.stateT <= 0 || (!lebt && this.stateDur - this.stateT > 0.4)) {
            this.spots = [];
            this.drops = [];
            this._afterBig();
        }
    }

    _afterBig() {
        this.cool = 0.85;
        this._set('pant', this.cool + 0.4);
    }

    // Ansagen am Boden: Windstoss-Band und rote Landekreise - immer unter allen Figuren
    drawUnder(ctx, camera) {
        if (this.dead) return;
        const st = this.state;
        const k = this._k();
        if ((st === 'gustWind' || st === 'gustBlow') && this.band) {
            const p = camera.worldToScreen(this.band.x, this.band.y);
            SkfArt.warnBand(ctx, p.x, p.y, this.band.a, this.band.len, this.band.w,
                st === 'gustBlow' ? 1 : k, SkfCfg.warnPush, st === 'gustBlow');
            if (st === 'gustBlow') {
                // sichtbarer Wind: Streifen, die durch das Band laufen
                const ca = Math.cos(this.band.a), sa = Math.sin(this.band.a);
                ctx.save();
                ctx.strokeStyle = Art.alpha(SkfCfg.wind, 0.7);
                ctx.lineWidth = 3;
                ctx.lineCap = 'round';
                const prog = 1 - clamp(this.stateT / (this.stateDur || 1), 0, 1);
                for (let i = 0; i < 7; i++) {
                    const off = (i - 3) * (this.band.w / 7);
                    const d0 = prog * this.band.len;
                    const d1 = Math.min(this.band.len, d0 + 34);
                    const bx = this.band.x + ca * d0 - sa * off, by = this.band.y + sa * d0 + ca * off;
                    const ex = this.band.x + ca * d1 - sa * off, ey = this.band.y + sa * d1 + ca * off;
                    ctx.globalAlpha = (ctx.globalAlpha || 1) * 0.8;
                    ctx.beginPath();
                    ctx.moveTo(bx, by);
                    ctx.lineTo(ex, ey);
                    ctx.stroke();
                }
                ctx.restore();
            }
            return;
        }
        if (st === 'hailWind' || st === 'hailFall') {
            // Die Kreise bleiben stehen, bis ihr Stachel aufgeschlagen ist: waehrend des Falls
            // schrumpft sonst die Ansage zu einem Punkt, getroffen wird aber der ganze Kreis.
            const fest = st === 'hailFall';
            for (let i = 0; i < this.spots.length; i++) {
                const tropfen = this.drops[i];
                if (tropfen && tropfen.dead) continue;
                const s = this.spots[i];
                const p = camera.worldToScreen(s.x, s.y);
                SkfArt.warnCircle(ctx, p.x, p.y, SKF_HAIL_R, fest ? 1 : k, SkfCfg.warn);
                SkfArt.spike(ctx, p.x, p.y - 2, 7, Math.PI / 2, Art.alpha(SkfCfg.spike, fest ? 0.85 : 0.45 + 0.4 * k));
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
        this._body(ctx, false);
        ctx.restore();
    }

    // Riesiger Flugsaurier: dieselbe Figur wie die kleinen, nur gross (Entwurf: 3,1-fache Galerie-Skala)
    _body(ctx, dead) {
        const S = SKF_BOSS_S;
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const k = this._k();
        const intro = st === 'intro';
        const gustWind = st === 'gustWind' ? k : 0;
        const gustBlow = st === 'gustBlow';
        const hailWind = st === 'hailWind' ? k : 0;
        const hailFall = st === 'hailFall';
        const rest = st === 'pant';
        const wind = Math.max(gustWind, hailWind);
        let flap;
        if (dead) flap = 0;
        else if (gustBlow) flap = 1 - 0.5 * clamp(this.stateT / (this.stateDur || 1), 0, 1) * 2;
        else if (wind > 0) flap = -0.8 - 0.2 * Math.sin(t * 4);
        else if (rest) flap = 0.45 + Math.sin(t * 2.2) * 0.2;
        else flap = Math.sin(t * 3.4);
        const hover = Math.sin(t * 1.9) * 3.4 + wind * 2.6 - (rest ? 2.4 : 0);
        ctx.save();
        ctx.translate(0, -46 * S - 6 - hover);
        ctx.scale(this.face * S, S);
        if (intro || gustWind > 0 || hailWind > 0) Art.glow(ctx, 0, -20, 60, SkfCfg.wing, 0.12 + 0.14 * wind);
        const mood = dead ? 'dead'
            : (wind > 0 || gustBlow || hailFall || intro) ? 'attack'
                : rest ? 'tired' : 'calm';
        SkfArt.figure(ctx, {
            gold: false, riese: true, t, flap, mood, lw: 0.95 / S, crown: false,
            look: { x: this.look.x * this.face, y: this.look.y },
        });
        ctx.restore();
    }
}

SkfRiesensaurier.CYCLE = ['gust', 'hail', 'walk'];
