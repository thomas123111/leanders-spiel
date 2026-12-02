// ── Welt 69: Monsterstadt (Idee von Leander, 02.12.2026) ──
// Verschiedene bunte Monster: eins mit einem Auge, ein pinkes Fellmonster mit Hörnern und Boxhandschuhen,
// ein blaues Zahnmonster mit großem Maul (Aussehen nach welt-69.png / welten-entwurf.html). Sie beißen aus
// der Nähe oder boxen (stoßen Mark und seine Freunde zurück). Das Monster mit Regenbogenfell und drei Augen
// trägt den Schlüssel, das bunte Riesenmonster wirft kleine Monster, die mitkämpfen, und fängt Mark mit dem
// Magie-Lasso (höchstens 1,5 Sekunden, Ausweichen befreit sofort).
// Aussehen der Welt: theme 'monsterstadt' in js/world.js, Gegend 73 in js/weltkarte.js.
// Vorbilder: js/gorilla.js (Figur von vorn), js/zombie.js (Monster nachrufen), js/bee.js (Schlüsselträger
// als Variante), js/candy.js (Ansage = Trefferbereich), js/seahorse.js (ziehen in echten Sekunden).

// Reichweiten: der angesagte Kreis ist genau der Trefferbereich (beim Beißen, Boxen und Lasso).
const MST_BITE_R = 19;          // Biss
const MST_BOX_R = 25;           // Boxschlag (zurückstoßen, kein Schaden)
const MST_BOX_PUSH = 195;       // px pro echter Sekunde, solange der Schlag trifft
const MST_BOX_PUSH_T = 0.16;    // so lange wirkt der Schlag
const MST_LASSO_R = 27;         // Lasso-Kreis
const MST_LASSO_HOLD = 1.5;     // höchstens so lange hängt Mark drin (echte Sekunden)
const MST_LASSO_RATE = 132;     // Zug-Tempo in px pro echter Sekunde
const MST_LASSO_STOP = 58;      // näher lässt das Lasso Mark nicht an den Boss heran
const MST_MINION_CAP = 4;       // höchstens so viele kleine Monster kämpft der Boss zugleich
const MST_BOSS_S = 1.2;         // der Riese wird grösser gezeichnet als sein Kasten (Haushöhe: 120 bis 150 px)
const MST_KINDS = ['one', 'box', 'tooth'];
const MST_ALIVE = m => !m.dead;

const MstCfg = {
    one: '#7fe06b', oneDark: '#3f9c46',
    box: '#ff7ac8', boxDark: '#c04a9a', glove: '#e0262f', horn: '#fff3c2',
    tooth: '#4f8aff', toothDark: '#2a5aa8',
    bossInk: '#2a1a4a', lasso: '#ffe14d', warnBox: '#ff9f43',
    spots: ['#ffe14d', '#ff3b8a', '#2fc0d8', '#ffffff', '#a877ff'],
    rainbow: ['#ff3b3b', '#ff9a1f', '#ffe14d', '#5fe04a', '#3aa7ff', '#a877ff'],
};

const MstArt = {
    hurt(player, amount, angle, force) { LateWorldArt.hurt(player, amount, angle, force); },
    shake(s, t) { LateWorldArt.shake(s, t); },
    burst(x, y, colors, n, speed, life, o) {
        if (typeof FX !== 'undefined') FX.burst(x, y, colors, n, speed, life, o);
    },
    ring(x, y, color, r, life, w) {
        if (typeof FX !== 'undefined') FX.ring(x, y, color, r, life, w);
    },

    // Der Regenbogen-Verlauf für das Fell des Schlüsselträgers (diagonal über die Figur).
    rainbowGrad(ctx, x0, y0, x1, y1) {
        const g = ctx.createLinearGradient(x0, y0, x1, y1);
        const c = MstCfg.rainbow;
        for (let i = 0; i < c.length; i++) g.addColorStop(i / (c.length - 1), c[i]);
        return g;
    },

    // Zotteliger Fell-Körper (Zacken rundherum). o: { rainbow, lineWidth }
    fur(ctx, cx, cy, rx, ry, color, o = {}) {
        const n = o.spikes || 11;
        const build = g => {
            for (let i = 0; i < n * 2; i++) {
                const a = (i / (n * 2)) * TAU - Math.PI / 2;
                const f = i % 2 ? 0.85 : 1;
                const x = cx + Math.cos(a) * rx * f, y = cy + Math.sin(a) * ry * f;
                if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
            }
            g.closePath();
        };
        if (o.rainbow) {
            ctx.beginPath();
            build(ctx);
            ctx.fillStyle = MstArt.rainbowGrad(ctx, cx - rx, cy - ry, cx + rx, cy + ry);
            ctx.fill();
            ctx.lineJoin = 'round';
            ctx.lineWidth = o.lineWidth || Art.LINE + 0.4;
            ctx.strokeStyle = Art.ink('#a877ff');
            ctx.stroke();
            Art.shine(ctx, cx - rx * 0.32, cy - ry * 0.52, rx * 0.3, ry * 0.17, -0.5);
        } else {
            Art.shape(ctx, build, { x: cx - rx, y: cy - ry, w: rx * 2, h: ry * 2 }, color,
                { glossy: true, lineWidth: o.lineWidth });
        }
    },

    // Alle Ziele, die ein Monster ansteuert: Mark zuerst, dann die wachen Freunde.
    targets() {
        const out = [];
        if (typeof Game === 'undefined') return out;
        const p = Game.player;
        if (p && !p.dead) out.push(p);
        for (const c of (Game.companions || [])) {
            // Hausmuster (js/porcupine.js:55): ohne knockOut ist es die Schlange auf Marks Schulter,
            // mit koTimer > 0 liegt der Freund schon am Boden – beides bleibt verschont.
            if (!c || c.dead || typeof c.knockOut !== 'function' || c.koTimer > 0) continue;
            out.push(c);
        }
        return out;
    },

    // Wer mit seinem Mittelpunkt im angesagten Kreis liegt, ist getroffen.
    inCircle(o, x, y, r) {
        const w = o.w || 20, h = o.h || 20;
        return Math.hypot(o.x + w / 2 - x, o.y + h / 2 - y) <= r;
    },

    // Schlag auf einen Freund: nie verschwinden lassen, ein tödlicher Treffer haut ihn nur um.
    hitFriend(c, amount) {
        if (typeof c.knockOut === 'function' && c.hp - amount <= 0) c.knockOut(7);
        else c.takeDamage(amount);
    },

    // Ein Stück zurückschieben (Mark hat keinen Rückstoß über takeDamage, also über die Bewegung).
    shove(o, dx, dy, world) {
        if (!o || o.dead || o.dodging) return false;
        if (typeof o._moveWithCollision === 'function') { o._moveWithCollision(dx, dy, world); return true; }
        const w = o.w || 20, h = o.h || 20;
        const nx = o.x + dx, ny = o.y + dy;
        if (!world || !world.isWall || !world.isWall(nx + w / 2, ny + h / 2)) { o.x = nx; o.y = ny; }
        return true;
    },

    // ── Figuren (Fußpunkt auf 0,0, normale Monster ≈ 26 Einheiten hoch) ──
    // p: { face, look, seed, kind, walk, bob, wind, hit, dead, rainbow, angry }
    figure(ctx, p) {
        if (p.kind === 'box') MstArt.boxMonster(ctx, p);
        else if (p.kind === 'tooth') MstArt.toothMonster(ctx, p);
        else MstArt.oneEye(ctx, p);
    },

    oneEye(ctx, p) {
        const f = p.face, open = p.dead ? 0 : (p.hit ? 1 : Art.blink(p.seed));
        for (const dx of [-7, 0, 7]) {
            Art.body(ctx, dx, -2, dx === 0 ? 3.6 : 3.3, 2.3, MstCfg.oneDark, { highlight: false, lineWidth: 1.1 });
        }
        Art.shape(ctx, g => {
            g.moveTo(-11, -2);
            g.quadraticCurveTo(-13.5, -21, 0, -23.5);
            g.quadraticCurveTo(13.5, -21, 11, -2);
            g.quadraticCurveTo(0, -6.5, -11, -2);
        }, { x: -12, y: -24, w: 24, h: 22 }, MstCfg.one, { glossy: true });
        if (p.dead) LateWorldArt.xEyes(ctx, 0, -14, 3.4, 0);
        else Art.eye(ctx, 0, -14, 5.9, p.look, { iris: '#2a7a2a', open, angry: p.angry, seed: p.seed });
        Art.mouth(ctx, 0, -6.4, 7, p.dead ? 'angry' : (p.hit ? 'teeth' : 'grin'), { color: Art.ink(MstCfg.oneDark) });
        if (p.wind) {
            Art.glow(ctx, f * 4, -7, 7 * p.wind, MstCfg.warnBox, 0.5);
        }
    },

    boxMonster(ctx, p) {
        const f = p.face;
        Art.box(ctx, -8.2, -5.4, 6.8, 5.4, 2.6, MstCfg.boxDark);
        Art.box(ctx, 1.4, -5.4, 6.8, 5.4, 2.6, MstCfg.boxDark);
        MstArt.fur(ctx, 0, -14 + p.bob, 11, 11.4, MstCfg.box, { spikes: 11 });
        for (const s of [-1, 1]) {
            Art.shape(ctx, g => {
                g.moveTo(s * 3.4, -21);
                g.quadraticCurveTo(s * 6.5, -28, s * 9.5, -29.5);
                g.quadraticCurveTo(s * 8.5, -24, s * 7, -19.5);
                g.closePath();
            }, { x: s > 0 ? 3 : -10, y: -30, w: 7, h: 11 }, MstCfg.horn);
        }
        if (p.dead) LateWorldArt.xEyes(ctx, 0, -17, 2.4, 3.5);
        else Art.eyes(ctx, 0, -17, 2.9, { gap: 3.6, seed: p.seed, look: p.look, iris: '#4a1a6a', angry: p.angry });
        Art.mouth(ctx, 0, -8.6, 5, p.dead ? 'angry' : (p.wind ? 'o' : 'smile'), { color: Art.ink(MstCfg.boxDark) });
        // Fäuste: Grundhaltung vorn, beim Ausholen weit zurück, beim Schlag weit hinaus
        let bx = -f * 8, by = -11.5, fx = f * 9, fy = -13.5;
        if (p.wind) { fx = -f * (8 + 4 * p.wind); fy = -15.5 - p.wind * 2; }
        else if (p.hit) { fx = f * (10 + 10 * p.hit); fy = -13.5; }
        for (const [gx, gy, sw] of [[bx, by, 0.9], [fx, fy, 1]]) {
            Art.limb(ctx, f * 4 * sw, -16, gx, gy, 3, MstCfg.box, { lineWidth: 1 });
            Art.body(ctx, gx, gy, 4.7, 4.4, MstCfg.glove, { glossy: true, highlight: false, lineWidth: 1.4 });
            Art.shine(ctx, gx - 1.5, gy - 1.9, 1.6, 1, -0.5, 0.6);
        }
    },

    toothMonster(ctx, p) {
        const three = !!p.rainbow;
        for (const dx of [-5, 5]) {
            Art.body(ctx, dx, -2, 4, 2.6, p.rainbow ? '#8a5cd6' : MstCfg.toothDark, { highlight: false, lineWidth: 1.1 });
        }
        MstArt.fur(ctx, 0, -13.5 + p.bob, 11.2, 12.4, MstCfg.tooth, {
            rainbow: p.rainbow, spikes: three ? 12 : 3,
        });
        const look = p.look, open = p.dead ? 0 : Art.blink(p.seed);
        if (p.dead) {
            LateWorldArt.xEyes(ctx, 0, -18.5, 2.4, three ? 4.6 : 4);
            if (three) LateWorldArt.xEyes(ctx, 0, -22.4, 2, 0);
        } else if (three) {
            Art.eye(ctx, -5, -18, 2.8, look, { iris: '#222', open, seed: p.seed });
            Art.eye(ctx, 0, -22.2, 3, look, { iris: '#222', open, seed: p.seed + 1 });
            Art.eye(ctx, 5, -18, 2.8, look, { iris: '#222', open, seed: p.seed + 2 });
        } else {
            Art.eyes(ctx, 0, -18.5, 3.1, { gap: 4, seed: p.seed, look, iris: '#222', angry: p.angry });
        }
        if (three && !p.dead) {
            Art.shape(ctx, g => {
                g.moveTo(-5.6, -26);
                g.lineTo(-4, -30.4); g.lineTo(-1.8, -26.8); g.lineTo(0, -31.8);
                g.lineTo(1.8, -26.8); g.lineTo(4, -30.4); g.lineTo(5.6, -26);
                g.closePath();
            }, { x: -6, y: -32, w: 12, h: 6.4 }, '#ffd23f', { lineWidth: 1 });
        }
        // großes Maul: untere Hälfte eines Kreises, die Zähne hängen oben dran
        const my = -7.6, mr = 8.6, mry = 5.4 * (1 + (p.hit ? 0.55 : p.wind * 0.3));
        ctx.beginPath();
        ctx.ellipse(0, my, mr, mry, 0, 0, Math.PI);
        ctx.fillStyle = '#5a0a2a';
        ctx.fill();
        ctx.lineJoin = 'round';
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = Art.ink(p.rainbow ? '#a877ff' : MstCfg.toothDark);
        ctx.stroke();
        if (!p.dead) {
            ctx.fillStyle = '#ffffff';
            for (let i = 0; i < 4; i++) {
                const tx = -mr * 0.72 + i * (mr * 0.48);
                ctx.beginPath();
                ctx.moveTo(tx, my);
                ctx.lineTo(tx + 1.8, my + 3.2);
                ctx.lineTo(tx + 3.6, my);
                ctx.closePath();
                ctx.fill();
            }
        }
    },
};

// ── Gegner: bunte Straßenmonster ──
// Laufen auf Mark zu und wählen dann: Beißen aus der Nähe (ein Viertel Herz) oder Boxen
// (stößt alle im angesagten Kreis Zurück, ohne Schaden). Beides wird angesagt: Der Kreis am
// Boden steht, bevor der Schlag kommt, und der Schlag trifft genau den gleichen Kreis.
class MstMonster extends Enemy {
    constructor(x, y, minion = false, size = 26) {
        super(x, y, size, size);
        this.minion = minion;
        this.kind = MST_KINDS[Math.floor(Math.random() * MST_KINDS.length)];
        this.rainbow = false;
        this.hp = minion ? 5 : 6;
        this.maxHp = this.hp;
        this.speed = minion ? randRange(40, 48) : randRange(44, 54);
        this.damage = 1;
        this.contactDamage = true;
        this.phasesThroughWalls = false;
        this.flying = false;
        this.fxColor = this.rainbow ? '#a877ff' : MstCfg[this.kind] || MstCfg.one;
        this.glowColor = MstCfg.box;
        this.seed = Math.random() * 10;
        this.look = { x: 0, y: 0.15 };
        this.face = Math.random() < 0.5 ? 1 : -1;
        this.moving = false;
        this.step = 0;
        this.cool = randRange(0.6, 1.6);
        this.willBox = false;         // jede zweite Attacke ist ein Boxschlag
        this.atk = null;              // { kind, x, y, r } – angesagter = getroffener Bereich
        this.pushT = 0;
        this.state = 'idle';
        this.stateT = 0.5;
        this.stateDur = 0.5;
        this._keyInit = false;
        this._pz = {};
    }

    _set(state, dur) { this.state = state; this.stateT = dur; this.stateDur = dur; }
    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }
    _real(dt) { return dt / (this._tempoEff || this.tempo || 1); }
    _s() { return this.w / 26; }

    update(dt, world, player, enemies, projectiles) {
        this.baseUpdate(dt, world);
        this.__world = world;
        if (this.dead) return;
        const rt = this._real(dt);
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - this.centerX(), dy = py - this.centerY();
        const dist = Math.hypot(dx, dy) || 1;
        this.moving = false;
        this.stateT -= dt;
        if (this.state !== 'biteWind' && this.state !== 'bite'
            && this.state !== 'boxWind' && this.state !== 'box') {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 7);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 7);
            if (Math.abs(dx) > 5) this.face = dx > 0 ? 1 : -1;
        }

        switch (this.state) {
            case 'idle':
                if (this.stateT <= 0) this._set('walk', 0.6);
                break;
            case 'walk': {
                this.moving = true;
                this.step += dt * 7;
                if (dist > 26) this._moveWithCollision((dx / dist) * this.speed * dt, (dy / dist) * this.speed * dt, world);
                this.cool -= dt;
                if (this.cool <= 0 && this.stateT <= 0) this._pick(dist);
                break;
            }
            case 'biteWind':
            case 'boxWind':
                if (this.stateT <= 0) this._set(this.state === 'biteWind' ? 'bite' : 'box', 0.13);
                break;
            case 'bite':
                this._land(world);
                if (this.stateT <= 0) this._recover();
                break;
            case 'box':
                this.pushT -= rt;
                this._shoveAll(world, rt);
                if (this.stateT <= 0 && this.pushT <= 0) this._recover();
                break;
            default:                                    // recover
                if (this.stateT <= 0) this._set('walk', randRange(0.5, 0.9));
        }
    }

    // Angriff wählen – immer aus der Distanz, in der der angesagte Kreis auch erreichbar ist
    // Gewürfelt wird schon beim Abrollen, damit die Wahl nicht im selben Bild vom Zufall abhängt.
    // Angegriffen wird nur, wenn das Ziel wirklich im angesagten Kreis landen kann: der Kreis sitzt
    // 0,62 · r vor der Schnauze und reicht rweit, also insgesamt r · 1,62. Sonst geht das Monster
    // erst näher ran, statt einen Schlag zu zeigen, der sicher daneben geht.
    _pick(dist) {
        const reichweite = (r) => r * 1.62;
        if (this.willBox && dist <= reichweite(MST_BOX_R)) this._startBox();
        else if (!this.willBox && dist <= reichweite(MST_BITE_R)) this._startBite();
        else this._set('walk', randRange(0.3, 0.55));
    }

    // Punkt vor der Schnauze/Faust: bleibt während der ganzen Ansage stehen. Liegt er in einer Wand,
    // nimmt das Monster seinen eigenen Mittelpunkt – der angesagte Kreis zeigt nie in eine Wand.
    _frontPoint(r) {
        const x = this.centerX() + this.face * r * 0.62, y = this.centerY();
        const world = this.__world;
        if (world && world.isWall && world.isWall(x, y)) return { x: this.centerX(), y };
        return { x, y };
    }

    _startBite() {
        const p = this._frontPoint(MST_BITE_R);
        this.atk = { kind: 'bite', x: p.x, y: p.y, r: MST_BITE_R };
        this._set('biteWind', 0.44);
        if (typeof Sound !== 'undefined' && Sound.swing) Sound.swing();
    }

    _startBox() {
        const p = this._frontPoint(MST_BOX_R);
        this.atk = { kind: 'box', x: p.x, y: p.y, r: MST_BOX_R };
        this.pushT = MST_BOX_PUSH_T;
        this._set('boxWind', 0.48);
        if (typeof Sound !== 'undefined' && Sound.swing) Sound.swing();
    }

    // Biss: Schaden nur, wer im angesagten Kreis steht
    _land(world) {
        if (this._hitDone) return;
        this._hitDone = true;
        const a = this.atk;
        if (!a) { return; }
        for (const o of MstArt.targets()) {
            if (!MstArt.inCircle(o, a.x, a.y, a.r)) continue;
            const angle = Math.atan2(o.y + (o.h || 20) / 2 - a.y, o.x + (o.w || 20) / 2 - a.x);
            if (o === Game.player) MstArt.hurt(o, 1, angle, 120);
            else MstArt.hitFriend(o, 1);
        }
        MstArt.burst(a.x, a.y, ['#ffffff', MstCfg[this.kind] || MstCfg.one], 7, 110, 0.34, { kind: 'star' });
    }

    // Boxschlag: alle im angesagten Kreis ein Stück zurück, kein Schaden (rt = echte Sekunden)
    _shoveAll(world, rt) {
        const a = this.atk;
        if (!a || !(rt > 0)) return;
        const step = MST_BOX_PUSH * rt;
        for (const o of MstArt.targets()) {
            if (!MstArt.inCircle(o, a.x, a.y, a.r)) continue;
            const ox = o.x + (o.w || 20) / 2, oy = o.y + (o.h || 20) / 2;
            // Weg vom Schläger, nicht vom Kreismittelpunkt: sonst drückt ein Ziel zwischen
            // Monster und Kreis in den Schlag hinein und läuft dem Monster in den Berührungsschaden.
            let ux = ox - this.centerX(), uy = oy - this.centerY();
            const d = Math.hypot(ux, uy);
            if (d < 0.001) { ux = this.face; uy = 0; } else { ux /= d; uy /= d; }
            MstArt.shove(o, ux * step, uy * step, world);
        }
    }

    _recover() {
        this.willBox = Math.random() < 0.5;   // jedes zweite Mal boxen statt beißen
        this._hitDone = false;
        this.atk = null;
        this.cool = this.minion ? randRange(0.8, 1.5) : randRange(1.0, 1.9);
        this._set('recover', randRange(0.35, 0.6));
    }

    // Verpuffen, wenn das Riesenmonster besiegt wird (die gerufenen Monster kämpfen nicht weiter)
    vanish() {
        if (this.dead) return;
        this.hp = 0;
        this.dead = true;
        this.deathTimer = 0.4;
        this.atk = null;
    }

    // Ansage am Boden: genau der Kreis, der gleich trifft
    drawUnder(ctx, camera) {
        if (this.dead || !this.atk) return;
        const a = this.atk;
        const k = this.state === 'biteWind' || this.state === 'boxWind' ? this._k() : 1;
        const p = camera.worldToScreen(a.x, a.y);
        LateWorldArt.warn(ctx, p.x, p.y, a.r, k, a.kind === 'box' ? MstCfg.warnBox : '#ff3d5a');
        if (a.kind === 'box') {
            LateWorldArt.chevrons(ctx, p.x, p.y, Math.atan2(this.centerY() - a.y, this.centerX() - a.x) + Math.PI, k, MstCfg.warnBox);
        }
    }

    draw(ctx, camera) {
        const pos = camera.worldToScreen(this.x, this.y);
        const cx = pos.x + this.w / 2, foot = pos.y + this.h;
        const s = this._s();
        ctx.save();
        if (this.dead) {
            if (LateWorldArt.deathPop(ctx, this, cx, foot - 12 * s)) {
                ctx.translate(cx, foot);
                ctx.scale(s, s);
                MstArt.figure(ctx, this._pose(true));
            }
            ctx.restore();
            return;
        }
        ctx.translate(cx, foot);
        ctx.scale(s, s);
        MstArt.figure(ctx, this._pose(false));
        ctx.restore();
        if (this.isKeyGhost) LateWorldArt.keyBadge(ctx, cx, pos.y - 12 + Math.sin(Art.time * 3 + this.seed) * 2);
    }

    _pose(dead) {
        const p = this._pz;
        const t = Art.time + this.seed;
        p.dead = !!dead;
        p.kind = this.kind;
        p.rainbow = this.rainbow;
        p.face = this.face;
        p.look = this.look;
        p.seed = this.seed;
        const walk = this.moving && !dead ? Math.sin(this.step) : 0;
        p.bob = dead ? 0 : (this.moving ? -Math.abs(walk) * 1.1 : Math.sin(t * 2.1) * 0.7);
        const st = dead ? '' : this.state;
        p.wind = st === 'biteWind' || st === 'boxWind' ? this._k() : 0;
        p.hit = st === 'bite' || st === 'box' ? 1 : 0;
        p.angry = st === 'bite' || st === 'biteWind' || st === 'box' || st === 'boxWind';
        return p;
    }

}

// ── Schlüsselträger: Monster mit Regenbogenfell und drei Augen ──
// Dieselbe Figur wie das Zahnmonster, aber buntes Fell, drei Augen und eine kleine goldene Krone.
// Leben und Tempo stehen schon im Konstruktor, damit die zentrale Hochrechnung genau einmal greift.
class MstDreiauge extends MstMonster {
    constructor(x, y) {
        super(x, y, false, 30);
        this.kind = 'tooth';
        this.rainbow = true;
        this.hp = 9;
        this.maxHp = 9;
        this.speed = randRange(58, 66);
        this.fxColor = '#a877ff';
        this.glowColor = '#ffd23f';
    }

    draw(ctx, camera) {
        const pos = camera.worldToScreen(this.x, this.y);
        Art.glow(ctx, pos.x + this.w / 2, pos.y + this.h / 2, 22, '#ffd23f', 0.16);
        super.draw(ctx, camera);
    }
}

// ── Monsterwurf: ein kleines Monster fliegt in hohem Bogen auf einen vorher gezeigten Punkt ──
// owner 'lobber': die Engine prüft für dieses Geschoss keinen Treffer (sonst würde aus damage 0 über
// `proj.damage || 1` ein Schadenswurf). Es macht beim Aufprall auch keinen Schaden – es landet und
// kämpft als ganz normaler Gegner in Game.enemies weiter. Die Flugzeit läuft in echten Sekunden.
class MstThrownMonster extends Projectile {
    constructor(x, y, tx, ty, kind, onLand) {
        super(x, y, 0, 0, 0, 'lobber', 0);
        this.sx = x; this.sy = y;
        this.tx = tx; this.ty = ty;
        this.radius = 9;
        this.flight = clamp(Math.hypot(tx - x, ty - y) / 230, 0.3, 0.95);
        this.lifetime = this.flight + 0.5;
        this.arc = 40 + Math.min(70, Math.hypot(tx - x, ty - y) * 0.35);
        this.kind = kind;
        this.spin = randRange(-7, 7);
        this.age = 0;
        this.landed = false;
        this.onLand = onLand || null;
        this.seed = Math.random() * 10;
    }

    // Punkt auf dem Bogen (x/y bleiben auf dem Boden, damit die Engine richtig cullt)
    pos() {
        const k = clamp(this.age / this.flight, 0, 1);
        return {
            x: this.sx + (this.tx - this.sx) * k,
            y: this.sy + (this.ty - this.sy) * k,
            lift: Math.sin(k * Math.PI) * this.arc,
            k,
        };
    }

    update(dt, world) {
        this.age += dt;
        const p = this.pos();
        this.x = p.x;
        this.y = p.y;
        if (this.age < this.flight) return;
        this.dead = true;
        if (this.landed) return;
        this.landed = true;
        MstArt.burst(p.x, p.y, ['#c9a06a', '#6b4a2a', '#ffffff'], 9, 110, 0.42, { kind: 'dot', gravity: 220 });
        MstArt.ring(p.x, p.y, MstCfg.box, 15, 0.28, 3);
        if (typeof Game === 'undefined' || !Game.enemies) return;
        const m = new MstMonster(p.x, p.y, true, 21);
        m.kind = this.kind;
        m.fxColor = MstCfg[this.kind] || MstCfg.box;
        Game.enemies.push(m);
        if (this.onLand) this.onLand(m);
    }

    draw(ctx, camera) {
        const p = this.pos();
        const c = camera.worldToScreen(p.x, p.y - p.lift);
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(p.k * this.spin);
        ctx.scale(0.72, 0.72);
        MstArt.figure(ctx, {
            kind: this.kind, rainbow: false, face: 1, look: { x: 0, y: 0.2 }, seed: this.seed,
            bob: 0, wind: 0, hit: 0, angry: true, dead: false,
        });
        ctx.restore();
        Art.glow(ctx, c.x, c.y, 11, MstCfg[this.kind] || MstCfg.box, 0.25);
    }
}

// ── Boss „Riesenmonster“ (Leander): ganz bunt, wirft kleine Monster und fängt Mark mit dem Lasso ──
// Leben vor der zentralen Hochrechnung: 147.
class MstRiesenmonster extends Enemy {
    constructor(x, y) {
        super(x, y, 58, 58);
        this.hp = 147;
        this.maxHp = 147;
        this.speed = 34;
        this.damage = 1;
        this.contactDamage = true;
        this.isBoss = true;
        this.fxColor = MstCfg.box;
        this.glowColor = MstCfg.lasso;
        this.shadow = { rx: 33, ry: 11 };
        this.seed = Math.random() * 10;
        this.face = -1;
        this.look = { x: 0, y: 0.15 };
        this.phase = 1;
        this.t = 0;
        this.walkT = 0;
        this.moving = false;
        this.state = 'intro';
        this.stateT = 1.8;
        this.stateDur = 1.8;
        this.seq = 0;
        this.spots = [];              // Landeplätze des Monsterwurfs (stehen während der ganzen Ansage)
        this.thrown = [];             // fliegende Monster
        this.minions = [];            // kleine Monster, die jetzt mitkämpfen
        this.lasso = null;            // { x, y, r } angesagter Kreis, { hold, caught } während des Fangs
        this.hold = 0;                // echte Sekunden, die Mark schon hängt
        this._world = null;
        this._pz = {};
    }

    _set(state, dur) { this.state = state; this.stateT = dur; this.stateDur = dur; }
    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }
    _real(dt) { return dt / (this._tempoEff || this.tempo || 1); }

    // Ein Riese lässt sich kaum wegschubsen. Besiegt: Lasso fällt lassen, die Kleinen verpuffen.
    takeDamage(amount, angle, force) {
        const war = this.dead;
        super.takeDamage(amount, angle, (force || 0) * 0.25);
        if (this.dead && !war) {
            this.lasso = null;
            this.hold = 0;
            for (const m of this.minions) if (typeof m.vanish === 'function') m.vanish();
        }
    }

    update(dt, world, player, enemies, projectiles) {
        this.baseUpdate(dt, world);
        this._world = world;
        const rt = this._real(dt);
        if (this.dead) { this._endHold(); return; }
        this.t += dt;
        if (this.phase === 1 && this.hp <= this.maxHp / 2) {
            this.phase = 2;
            this.speed = 40;
            MstArt.burst(this.centerX(), this.centerY() - 20, [MstCfg.box, '#ffe14d', '#ffffff'], 20, 180, 0.6, { kind: 'star' });
            MstArt.ring(this.centerX(), this.centerY(), MstCfg.lasso, 96, 0.5, 5);
            MstArt.shake(6, 0.35);
        }
        if (this.minions.length) compactInPlace(this.minions, MST_ALIVE);
        if (this.thrown.length) compactInPlace(this.thrown, t => !t.dead);
        this.stateT -= dt;
        this.moving = false;
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        if (this.state !== 'lassoWind' && this.state !== 'lassoThrow' && this.state !== 'lassoGrab') {
            const dx = px - this.centerX(), dy = py - (this.centerY() - 20);
            const d = Math.hypot(dx, dy) || 1;
            this.look.x += (dx / d - this.look.x) * Math.min(1, dt * 5);
            this.look.y += (dy / d - this.look.y) * Math.min(1, dt * 5);
            if (Math.abs(dx) > 14) this.face = dx > 0 ? 1 : -1;
        }

        switch (this.state) {
            case 'intro':
                if (this.stateT <= 0) this._set('walk', randRange(1.0, 1.4));
                break;
            case 'walk':
                this._walk(dt, world, px, py);
                if (this.stateT <= 0) this._nextAttack(world, player);
                break;
            case 'throwWind':
                if (this.stateT <= 0) this._throw(enemies);
                break;
            case 'lassoWind':
                if (this.stateT <= 0) this._set('lassoThrow', 0.5);
                break;
            case 'lassoThrow':
                if (this.stateT <= 0) this._lassoSnap(player);
                break;
            case 'lassoGrab':
                this._hold(dt, rt, world, player);
                break;
            case 'lassoDrop':
                if (this.stateT <= 0) this._toWalk();
                break;
            default:                                    // throw, recover
                if (this.stateT <= 0) this._toWalk();
        }
    }

    _toWalk() { this._set('walk', this.phase === 2 ? randRange(0.85, 1.2) : randRange(1.35, 1.8)); }

    _walk(dt, world, px, py) {
        const dx = px - this.centerX(), dy = py - this.centerY();
        const d = Math.hypot(dx, dy) || 1;
        if (Math.abs(dx) > 16) this.face = dx > 0 ? 1 : -1;
        if (d < 96) return;
        this.moving = true;
        this.walkT += dt;
        const v = this.speed * (0.6 + 0.8 * Math.sin(this.walkT * 3.2) ** 2);
        this._moveWithCollision((dx / d) * v * dt, (dy / d) * v * dt, world);
    }

    _nextAttack(world, player) {
        let a = MstRiesenmonster.ORDER[this.seq % MstRiesenmonster.ORDER.length];
        this.seq++;
        if (a === 'throw' && !this._startThrow(world, player)) a = 'lasso';
        if (a === 'lasso') this._startLasso(player);
    }

    // ── a) Monsterwurf: zwei/drei kleine Monster fliegen aus der Hand und kämpfen danach mit ──
    _startThrow(world, player) {
        const frei = MST_MINION_CAP - this.minions.length - this.thrown.length;
        if (frei <= 0) return false;
        this.spots = this._pickSpots(world, player, Math.min(this.phase === 2 ? 3 : 2, frei));
        if (!this.spots.length) return false;
        const px = player.x + player.w / 2;
        if (Math.abs(px - this.centerX()) > 10) this.face = px > this.centerX() ? 1 : -1;
        this._set('throwWind', this.phase === 2 ? 1.3 : 1.55);
        if (typeof Sound !== 'undefined' && Sound.swing) Sound.swing();
        return true;
    }

    // Freie Stellen im Boss-Raum, nicht direkt neben Mark, in Sichtweite des Riesen
    _pickSpots(world, player, n) {
        const out = [];
        const room = typeof Game !== 'undefined' && Game.bossActive && typeof Game._bossRoomRect === 'function'
            ? Game._bossRoomRect() : null;
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        for (let i = 0; i < 40 && out.length < n; i++) {
            const a = Math.random() * TAU, d = randRange(52, 128);
            const x = mx + Math.cos(a) * d, y = my + Math.sin(a) * d;
            if (room && (x < room.x + 16 || x > room.x + room.w - 16 || y < room.y + 16 || y > room.y + room.h - 16)) continue;
            if (!LateWorldArt.free(world, x - 11, y - 11, 22, 22)) continue;
            if (Math.hypot(x - px, y - py) < 56) continue;
            if (out.some(s => Math.hypot(s.x - x, s.y - y) < 38)) continue;
            if (typeof Juri !== 'undefined' && !Juri.lineClear(world, mx, my, x, y)) continue;
            out.push({ x, y, kind: MST_KINDS[Math.floor(Math.random() * MST_KINDS.length)] });
        }
        return out;
    }

    _throw(enemies) {
        const hand = this._throwHand();
        const list = (typeof Game !== 'undefined' ? Game.projectiles : null) || [];
        for (const s of this.spots) {
            const t = new MstThrownMonster(hand.x, hand.y, s.x, s.y, s.kind, m => {
                this.minions.push(m);
            });
            list.push(t);
            this.thrown.push(t);
        }
        MstArt.burst(hand.x, hand.y, [MstCfg.box, '#ffe14d', '#ffffff'], 10, 130, 0.4, { kind: 'star' });
        MstArt.shake(3, 0.16);
        this.spots = [];
        this._set('throw', 0.4);
    }

    // ── b) Magie-Lasso: Kreis auf Mark, dann zieht es ihn höchstens 1,5 s ein Stück zum Boss ──
    _startLasso(player) {
        const p = typeof Game !== 'undefined' && Game.player ? Game.player : player;
        this.lasso = { x: p.x + p.w / 2, y: p.y + p.h / 2, r: MST_LASSO_R };
        this.hold = 0;
        this.caught = false;
        this._set('lassoWind', this.phase === 2 ? 1.4 : 1.7);
        if (typeof Sound !== 'undefined' && Sound.swing) Sound.swing();
    }

    // Das Lasso schnappt zu: getroffen ist nur, wer im angesagten Kreis steht und nicht ausweicht
    _lassoSnap(player) {
        const p = typeof Game !== 'undefined' && Game.player ? Game.player : player;
        const l = this.lasso;
        if (!l || !p || p.dead || p.dodging || !MstArt.inCircle(p, l.x, l.y, l.r)) {
            this.caught = false;
            this._set('lassoDrop', 0.35);
            return;
        }
        this.caught = true;
        this.hold = 0;
        this._set('lassoGrab', 99);
        MstArt.ring(p.x + p.w / 2, p.y + p.h / 2, MstCfg.lasso, MST_LASSO_R, 0.35, 4);
        MstArt.shake(3.5, 0.2);
        if (typeof Sound !== 'undefined' && Sound.powerUp) Sound.powerUp();
    }

    // Ziehen in echten Sekunden (Marks Bildzeit läuft mit dem Boss-Tempo), Wand stoppt ihn
    _hold(dt, rt, world, player) {
        const p = typeof Game !== 'undefined' && Game.player ? Game.player : player;
        this.hold += rt;
        if (!this.caught || !p || p.dead || p.dodging || this.hold >= MST_LASSO_HOLD) { this._endHold(); return; }
        const tx = this.centerX(), ty = this.centerY();
        const px = p.x + p.w / 2, py = p.y + p.h / 2;
        const dx = tx - px, dy = ty - py;
        const d = Math.hypot(dx, dy) || 1;
        if (d > MST_LASSO_STOP) {
            const step = Math.min((this.phase === 2 ? MST_LASSO_RATE * 1.25 : MST_LASSO_RATE) * rt, d - MST_LASSO_STOP);
            MstArt.shove(p, (dx / d) * step, (dy / d) * step, world);
        }
        if (Math.random() < rt * 8) {
            MstArt.burst(px, py, [MstCfg.lasso, '#fff8c2'], 1, 40, 0.35, { kind: 'spark' });
        }
        if (d <= MST_LASSO_STOP && this.hold > 0.35) this._endHold();
    }

    // Lasso Ende: kurz fallen lassen, dann weiter. `caught` aus, damit niemand hängen bleibt.
    _endHold() {
        this.caught = false;
        if (this.state === 'lassoGrab') this._set('lassoDrop', 0.3);
    }

    // Wurfarme (Weltkoordinaten) – Zeichnung und Geschossstart benutzen dieselben Punkte
    // Die Handpunkte folgen der Zeichnung, deshalb mit demselben Massstab wie der Riese
    _throwHand() { return { x: this.centerX() - this.face * 26 * MST_BOSS_S, y: this.y + this.h - 62 * MST_BOSS_S }; }
    _lassoHand() { return { x: this.centerX() + this.face * 25 * MST_BOSS_S, y: this.y + this.h - 64 * MST_BOSS_S }; }

    // Ansagen unter allen Figuren: Landekreise des Wurfs, Lasso-Kreis auf Mark
    drawUnder(ctx, camera) {
        if (this.dead) return;
        const k = this._k();
        if (this.state === 'throwWind') {
            for (const s of this.spots) {
                const c = camera.worldToScreen(s.x, s.y);
                LateWorldArt.warn(ctx, c.x, c.y, 15, k, MstCfg.box);
                const r = 6 + k * 4;
                ctx.globalAlpha = 0.4 + 0.5 * k;
                Art.eye(ctx, c.x, c.y - 2 - k * 2, r * 0.5, { x: 0, y: 1 }, { iris: '#2a7a2a' });
                ctx.globalAlpha = 1;
            }
        }
        if (this.lasso && (this.state === 'lassoWind' || this.state === 'lassoThrow')) {
            const c = camera.worldToScreen(this.lasso.x, this.lasso.y);
            LateWorldArt.warn(ctx, c.x, c.y, MST_LASSO_R, this.state === 'lassoThrow' ? 1 : k, MstCfg.lasso);
        }
    }

    draw(ctx, camera) {
        const pos = camera.worldToScreen(this.x, this.y);
        const cx = pos.x + this.w / 2, foot = pos.y + this.h;
        ctx.save();
        if (this.dead) {
            LateWorldArt.bossDeath(ctx, this, cx, foot - 30 * MST_BOSS_S);
            ctx.translate(cx, foot);
            ctx.scale(MST_BOSS_S, MST_BOSS_S);
            this._body(ctx, true);
            ctx.restore();
            return;
        }
        ctx.translate(cx, foot);
        ctx.scale(MST_BOSS_S, MST_BOSS_S);
        this._body(ctx, false);
        ctx.restore();
        this._drawLasso(ctx, camera);
    }

    // Seil und Lasche: vom Lasso-Arm zur getroffenen Stelle (über den Figuren)
    _drawLasso(ctx, camera) {
        if (this.dead || !this.lasso) return;
        const st = this.state;
        if (st !== 'lassoThrow' && st !== 'lassoGrab' && st !== 'lassoDrop') return;
        const hand = camera.worldToScreen(this._lassoHand().x, this._lassoHand().y);
        const p = typeof Game !== 'undefined' && Game.player ? Game.player : null;
        let ziel;
        if (st === 'lassoGrab' && p && !p.dead) ziel = camera.worldToScreen(p.x + p.w / 2, p.y + p.h / 2);
        else if (st === 'lassoThrow') {
            const k = clamp(this._k(), 0, 1);
            const w = { x: this._lassoHand().x + (this.lasso.x - this._lassoHand().x) * k,
                y: this._lassoHand().y + (this.lasso.y - this._lassoHand().y) * k };
            ziel = camera.worldToScreen(w.x, w.y);
        } else ziel = camera.worldToScreen(this.lasso.x, this.lasso.y + 10);
        const mx = (hand.x + ziel.x) / 2, my = (hand.y + ziel.y) / 2 + 14;
        ctx.strokeStyle = MstCfg.lasso;
        ctx.lineCap = 'round';
        ctx.globalAlpha = st === 'lassoDrop' ? clamp(this.stateT / 0.3, 0, 1) * 0.8 : 0.95;
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(hand.x, hand.y);
        ctx.quadraticCurveTo(mx, my, ziel.x, ziel.y);
        ctx.stroke();
        Art.glow(ctx, ziel.x, ziel.y, 15, MstCfg.lasso, 0.5);
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.ellipse(ziel.x, ziel.y, MST_LASSO_R * 0.72, MST_LASSO_R * 0.34, 0, 0, TAU);
        ctx.stroke();
        for (let i = 0; i < 3; i++) {
            const a = Art.time * 4 + (i * TAU) / 3;
            Art.sparkle(ctx, ziel.x + Math.cos(a) * MST_LASSO_R * 0.7, ziel.y + Math.sin(a) * MST_LASSO_R * 0.3,
                2.6, '#fff8c2', 0.9);
        }
        ctx.globalAlpha = 1;
    }

    // Riesenmonster: Fußpunkt (0,0), knapp 105 Einheiten hoch, bunter Körper mit Flecken
    _body(ctx, dead) {
        const p = this._pose(dead);
        const f = this.face;
        this._arm(ctx, -f, p.throwK, p.throwK * 0.9);
        for (const dx of [-12, 12]) {
            const step = this.moving ? Math.sin(this.walkT * 6.4 + (dx < 0 ? 0 : Math.PI)) * 3 : 0;
            Art.box(ctx, dx - 7.5, -20 + step * 0.4, 15, 20, 6, dx < 0 ? '#3aa7ff' : '#5fe04a');
            Art.body(ctx, dx, -2, 10, 4.2, MstCfg.bossInk, { highlight: false, lineWidth: 1.8 });
        }
        ctx.save();
        ctx.rotate(p.lean);
        const by = -56 + p.bob;
        const g = ctx.createLinearGradient(-30, by - 32, 30, by + 32);
        g.addColorStop(0, '#ff5aa0');
        g.addColorStop(0.32, '#ffb02e');
        g.addColorStop(0.58, '#5fe04a');
        g.addColorStop(0.8, '#3aa7ff');
        g.addColorStop(1, '#a877ff');
        ctx.beginPath();
        ctx.ellipse(0, by, 30, 32, 0, 0, TAU);
        ctx.save();
        ctx.clip();
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(0, by, 30, 32, 0, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 0.62;
        const flecken = [[-16, -22, 7, 0], [13, 16, 8, 1], [-11, 22, 5.5, 2], [18, -20, 5, 3], [3, 30, 6.5, 4]];
        for (const [dx, dy, r, ci] of flecken) {
            ctx.fillStyle = MstCfg.spots[ci];
            ctx.beginPath();
            ctx.arc(dx, by + dy, r, 0, TAU);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.beginPath();
        ctx.ellipse(0, by + 12, 17, 19, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
        ctx.lineJoin = 'round';
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = MstCfg.bossInk;
        ctx.beginPath();
        ctx.ellipse(0, by, 30, 32, 0, 0, TAU);
        ctx.stroke();
        // Hörner
        for (const s of [-1, 1]) {
            Art.shape(ctx, c => {
                c.moveTo(s * 13, by - 26);
                c.quadraticCurveTo(s * 25, by - 42, s * 17, by - 48);
                c.quadraticCurveTo(s * 31, by - 40, s * 22, by - 24);
                c.closePath();
            }, { x: s > 0 ? 12 : -32, y: by - 50, w: 20, h: 27 }, MstCfg.horn, { lineWidth: 2.2 });
        }
        // drei Augen (in Phase 2 rot leuchtend)
        const iris = this.phase === 2 ? '#ff3d5a' : '#7a1aa8';
        const look = this.look;
        if (dead) {
            LateWorldArt.xEyes(ctx, 0, by - 12, 4.6, 11);
            LateWorldArt.xEyes(ctx, 0, by - 28, 3.2, 0);
        } else {
            Art.eye(ctx, -11, by - 12, 6, look, { iris, angry: true, seed: this.seed });
            Art.eye(ctx, 11, by - 12, 6, look, { iris, angry: true, seed: this.seed + 1 });
            Art.eye(ctx, 0, by - 28, 4.4, look, { iris: this.phase === 2 ? '#ffd23f' : '#1aa87a', seed: this.seed + 2 });
        }
        Art.mouth(ctx, 0, by + 14, 24, dead ? 'angry' : (p.open ? 'teeth' : 'grin'), { color: MstCfg.bossInk });
        if (this.phase === 2 && !dead) Art.glow(ctx, 0, by - 16, 34, '#ff3d5a', 0.16);
        ctx.restore();
        this._arm(ctx, f, p.lassoK, 1);
    }

    // Ein Arm mit Hand: k = 0 hängt, 1 ist gehoben (Ansage), die Hand leuchtet dann
    _arm(ctx, side, k, glowA) {
        const p = this._pz;
        const by = -56 + p.bob;
        const sx = side * 24, sy = by - 6;
        const hx = side * (26 + k * 6), hy = by - 8 - k * 16;
        Art.limb(ctx, sx, sy, hx, hy, 9, side < 0 ? MstCfg.box : MstCfg.tooth, { lineWidth: 2 });
        Art.body(ctx, hx, hy, 7, 6.6, side < 0 ? MstCfg.box : MstCfg.tooth, { glossy: true, lineWidth: 2 });
        if (k > 0.05) Art.glow(ctx, hx, hy, 13 + k * 6, side < 0 ? MstCfg.box : MstCfg.lasso, 0.35 * glowA * k);
    }

    _pose(dead) {
        const p = this._pz;
        const t = Art.time + this.seed;
        const st = dead ? '' : this.state;
        const walk = this.moving ? Math.sin(this.walkT * 6.4) : 0;
        p.bob = dead ? 0 : (this.moving ? -Math.abs(walk) * 2 : Math.sin(t * 1.7) * 1.6);
        p.lean = dead ? 0 : (this.moving ? this.face * (0.02 + walk * 0.02) : 0);
        p.throwK = st === 'throwWind' ? this._k() : (st === 'throw' ? 1 : 0);
        p.lassoK = (st === 'lassoWind' || st === 'lassoThrow' || st === 'lassoGrab') ? Math.max(0.6, this._k()) : 0;
        p.open = st === 'throwWind' || st === 'throw' || st === 'lassoThrow' || st === 'lassoGrab';
        return p;
    }
}

MstRiesenmonster.ORDER = ['throw', 'lasso'];
