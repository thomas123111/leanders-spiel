// ── Welt 68 (Advent): Wichtelwerkstatt (Idee aus ADVENT-SPEZ.md, 28.11.2026) ──
// Boese Weihnachtswichtel: rote Zipfelmuetze mit weissem Bund und Bommel, gruenen Kittel,
//   rote Backen, boese Augen. Zwei Sorten, die ein Kind auf den ersten Blick unterscheidet:
//   die einen boxen mit roten Boxhandschuhen, die anderen schieben eine Glitzerkanone.
//   Boxer: holt sichtbar aus, der Hieb landet genau in dem Kreis, der am Boden angesagt war
//     (1 Schaden, der goldene Schluesseltraeger 2).
//   Glitzerkanone: haelt Abstand, zielt sichtbar auf einen Punkt am Boden - der angesagte Kreis
//     ist genau der Trefferkreis der Glitzerplombe - und feuert die Plombe, die dort in Glitzer
//     und Konfetti platzt. Trifft Mark und seine Freunde und macht NUR Schaden: kein Gift, kein
//     Schlaf, kein Schleim, kein Betaeuben, kein neuer Zustand.
//   Schluesseltraeger: GOLDENE Zipfelmuetze mit Gloeckchen, traegt einen grossen goldenen
//     Schluessel als Geschenk (rotes Band mit Schleife) und boxt mit der freien Hand.
// Boss: OBERWICHTEL GRUMMEL - dreimal so gross wie ein Wichtel, Zipfelmuetze mit Bommel, riesige
//   Boxhandschuhe, 148 LP (vor der zentralen Hochrechnung in js/main.js, danach BOSS_HP-mal),
//   kein Beruehrungsschaden, bleibt im Boss-Raum (Werkstatt-Arena).
//   Riesenboxer: holt sichtbar aus (Kopf lehnt zurueck, Muetzenspitpe faellt nach hinten,
//     Handschuh glueht, Kreis am Boden), der Hieb trifft genau den angesagten Kreis. Getroffene
//     stehen drei Sekunden mit Sternchen still - player.daze(3), bei Freunden c.daze(3) -
//     ausdruecklich nicht k.o.
//   Konfetti-Sturm: faechert erst sichtbare Strahlen in die Flugrichtungen (die bleiben waehrend
//     des Sturms stehen), dann fliegt aus jedem Strahl eine Salve Konfetti - drei Salven.
//   Glitzer-Tornado: wirbelt um sich selbst und wandert langsam zu Mark. Der Wirbelkreis am Boden
//     wird vorher angesagt und bleibt waehrend des Wirbelns sichtbar - er ist der Trefferkreis.
//   Bei wenig Leben wird er nach jedem grossen Angriff schwindelig (Sternchen, kurz wehrlos) -
//     Marks Zeit zum Zurueckschlagen. Nach jedem grossen Angriff schnauft er kurz.
//   Eine Phase 2 mit Tempo-Schub gibt es bewusst nicht: ADVENT-SPEZ.md nennt fuer Welt 68 nur die
//   drei Angriffe und das Schwindligsein bei wenig Leben.
// Alle Ansagen laufen in BOSS-ZEIT (js/main.js: BOSS_TEMPO 3,45 laesst nur den Boss schneller
// laufen, nie seine Geschosse) und dauern dank BOSS_TELL_MIN (js/main.js) mindestens 0,35 s echte
// Zeit. Eigene Geschosse tragen owner 'lobber' und rechnen ihre Treffer selbst - die Engine
// loescht sie sonst schon beim ersten Treffer, und nur so treffen sie auch die Freunde.

const WichtelCfg = {
    cap: '#c8323a',             // rote Zipfelmuetze (Auftrag) - tiefer als der Welt-Akzent #ff5a5a
    capMid: '#a8242c',
    trim: '#fff6e8',            // warmer Pelzrand an Muetze, Kittelsaum und Handschuhstulpe
    coat: '#2f8a52',            // gruenen Kittel (Auftrag)
    coatMid: '#22693c',
    apron: '#eaf3e0',           // helle Schuerze vom Kittel
    skin: '#ffd9b8',
    cheek: '#ff8a7a',
    nose: '#ffb3a0',
    glove: '#e0342e',           // Boxhandschuhe (Geschenk-rot mit weisser Stulpe)
    gloveDark: '#a5201f',
    boot: '#5a3a20',
    belt: '#7a4a22',
    buckle: '#ffd23f',
    eye: '#2f6a4a',
    capGold: '#ffc93c',         // Schluesseltraeger: goldene Kappe
    capGoldMid: '#e0a41c',
    trimGold: '#fff8dc',
    bell: '#ffd23f',
    key: '#ffd23f',
    tube: '#cfd6e6',            // Lauf der Glitzerkanone
    tubeDark: '#8d9ab4',
    cannonBow: '#ff5a6e',
    glitter: '#ffd23f',
    glitterHell: '#fff6c8',
    confetti: ['#ff5a6e', '#ffd23f', '#7fe0ff', '#7fdc6a', '#ffffff', '#c58cff'],
    warn: '#ff5a3d',
    warnGold: '#ffb31e',
};

const WIC_C_BASE = {
    cap: WichtelCfg.cap, capMid: WichtelCfg.capMid, trim: WichtelCfg.trim,
    coat: WichtelCfg.coat, coatMid: WichtelCfg.coatMid, apron: WichtelCfg.apron,
    skin: WichtelCfg.skin, glove: WichtelCfg.glove, gloveDark: WichtelCfg.gloveDark,
    bell: null, key: null,
};
const WIC_C_GOLD = {
    ...WIC_C_BASE,
    cap: WichtelCfg.capGold, capMid: WichtelCfg.capGoldMid, trim: WichtelCfg.trimGold,
    bell: WichtelCfg.bell, key: WichtelCfg.key,
};
const WIC_C_OBER = { ...WIC_C_BASE, cap: '#b8282f', capMid: '#8f1b22', coat: '#27794a', coatMid: '#1b5a37' };

// Reichweiten und Trefferkreise (stehen hier, damit Bild und Trefferrechnung denselben Wert lesen)
const WIC_PUNCH_R = 26;         // Hiebkreis des normalen Boxers
const WIC_PUNCH_R_GOLD = 30;    // Hiebkreis des goldenen Schluesseltraegers
const WIC_SHELL_R = 30;         // Plombe der Glitzerkanone: Ansage- UND Trefferkreis
const WIC_SHELL_SP = 215;       // echtes Flugtempo der Plombe (Pixel pro Sekunde)
const WIC_SHOT_MAX = 48;        // hoechstens so viele Wichtel-Geschosse gleichzeitig (Handy)
const WIC_BOSS_PUNCH_R = 54;        // Hiebkreis des Riesenboxers
const WIC_BOSS_TORN_R = 62;         // Wirbelkreis des Glitzer-Tornado: Ansage- UND Trefferkreis
const WIC_BOSS_BOLT_R = 7;          // Radius eines Konfetti-Konfektchens
const WIC_BOSS_BOLT_SP = 265;       // echtes Flugtempo des Konfetits
const WIC_STORM_RAY = 320;          // Laenge eines angesagten Sturmstrahls: weiter fliegt kein Konfetti
const WIC_STORM_FROM = 26;            // der Strahl beginnt am Rand des Boss-Koerpers

const WichtelArt = {
    // Schaden an Mark ueber die Engine (Wackeln, Ton, roter Rand); ohne Engine direkt.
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

    confetti(x, y, n) {
        if (typeof FX !== 'undefined') FX.confetti(x, y, n);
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
        this.burst(c.x + (c.w || 20) / 2, c.y + (c.h || 20) / 2, [WichtelCfg.glove, '#ffffff'], 9, 125, 0.4, { kind: 'star' });
    },

    // Innenraum des Boss-Raums (nur im echten Bosskampf), sonst null.
    room(world) {
        if (typeof Game === 'undefined' || !Game.bossActive || typeof Game._bossRoomRect !== 'function') return null;
        return Game._bossRoomRect();
    },

    clampToRoom(e, world) {
        const r = this.room(world);
        if (!r) return;
        e.x = clamp(e.x, r.x + 2, r.x + r.w - e.w - 2);
        e.y = clamp(e.y, r.y + 2, r.y + r.h - e.h - 2);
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

    nearTarget(player, x, y, maxD) {
        let best = null;
        for (const t of this.targets(player)) {
            const d = Math.hypot(t.x - x, t.y - y);
            if (d > maxD) continue;
            if (!best || d < best.d) best = { t, d };
        }
        return best;
    },

    // Schlag auf eine angesagte Kreisflaeche: trifft Mark und die Freunde in R, jeder hoechstens
    // einmal. dazeSec > 0 legt daze(dazeSec) drauf - beim Riesenboxer drei Sekunden Stillstand.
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

    // Fliegendes Teil (Plombe, Konfetti): trifft, wer es beruehrt - und zwar Mark UND die Freunde,
    // ohne die Betaeubung, die die Engine ueber hitsCompanions auf Freunde legen wuerde.
    touch(p, amount) {
        const player = typeof Game !== 'undefined' ? Game.player : null;
        for (const t of this.targets(player)) {
            if (t.ref.dead || t.ref.koTimer > 0) continue;
            if ((t.ref.iFrames || 0) > 0) continue;
            if (Math.hypot(t.x - p.x, t.y - p.y) > p.radius + Math.max(t.w, t.h) / 2) continue;
            const weg = Math.atan2(t.y - p.y, t.x - p.x);
            if (t.isPlayer) this.hurt(t.ref, amount, weg, p.knockback);
            else this.hitCompanion(t.ref, amount);
            return true;
        }
        return false;
    },

    // Hoechstens so viele eigene Geschosse gleichzeitig auf dem Feld.
    shotsFree(max) {
        if (typeof Game === 'undefined' || !Game.projectiles) return true;
        let n = 0;
        for (const p of Game.projectiles) if (p && !p.dead && p.wichtelShot) n++;
        return n < max;
    },

    // ── Muetzenspitze mit Bommel (und Gloeckchen) ──
    capTip(ctx, x, y, s, farbe, gloeckchen) {
        Art.body(ctx, x, y, 3.1 * s, 3.1 * s, farbe, { glossy: true, lineWidth: 1.1 });
        if (!gloeckchen) return;
        Art.glow(ctx, x, y + 3.4 * s, 8 * s, WichtelCfg.bell, 0.45 + 0.2 * Math.sin(Art.time * 4));
        Art.shape(ctx, c => {
            c.moveTo(x - 2.4 * s, y + 5.4 * s);
            c.quadraticCurveTo(x - 2.8 * s, y + 2.2 * s, x, y + 2.1 * s);
            c.quadraticCurveTo(x + 2.8 * s, y + 2.2 * s, x + 2.4 * s, y + 5.4 * s);
            c.closePath();
        }, { x: x - 2.8 * s, y: y + 2.1 * s, w: 5.6 * s, h: 3.3 * s }, WichtelCfg.bell, { glossy: true, lineWidth: 1 });
        ctx.fillStyle = Art.dark(WichtelCfg.bell, 0.4);
        ctx.beginPath();
        ctx.rect(x - 2.5 * s, y + 4.6 * s, 5 * s, 0.9 * s);
        ctx.fill();
    },

    // Grosser goldener Schluessel als Geschenk (liegt beim Schluesseltraeger vorn am Koerper)
    keyGift(ctx, x, y, s, wob) {
        ctx.save();
        ctx.translate(x, y + Math.sin(Art.time * 3 + (wob || 0)) * 0.7);
        ctx.rotate(0.32);
        Art.key(ctx, 0, 0, 7.4 * s, WichtelCfg.key);
        Art.shine(ctx, -3.4 * s, -2.2 * s, 1.6 * s, 1 * s, -0.5, 0.7);
        // Rotes Geschenkband mit Schleife quer ueber dem Schluessel
        ctx.fillStyle = WichtelCfg.cannonBow;
        ctx.beginPath();
        ctx.ellipse(-1.2 * s, -5.6 * s, 1.9 * s, 1.3 * s, -0.5, 0, TAU);
        ctx.ellipse(1.6 * s, -5.6 * s, 1.9 * s, 1.3 * s, 0.5, 0, TAU);
        ctx.fill();
        Art.body(ctx, 0.2 * s, -5.4 * s, 0.9 * s, 0.9 * s, Art.light(WichtelCfg.cannonBow, 0.3), { highlight: false, lineWidth: 0.8 });
        ctx.restore();
    },

    // Glitzerkanone: Laufring vorn, Geschenkband um die Mitte, Mündung glueht beim Zielen
    cannon(ctx, x, y, s, zielt) {
        if (zielt > 0) Art.glow(ctx, x + 6 * s, y, 10 * s + zielt * 12 * s, WichtelCfg.glitter, 0.3 + zielt * 0.45);
        Art.limb(ctx, x - 7 * s, y, x + 5 * s, y, 5 * s, WichtelCfg.tube, { lineWidth: 1.2 });
        Art.body(ctx, x + 5.4 * s, y, 2.4 * s, 3.4 * s, WichtelCfg.tubeDark, { highlight: false, lineWidth: 1.1 });
        Art.box(ctx, x - 4.4 * s, y - 3.2 * s, 3.2 * s, 6.4 * s, 1.2 * s, WichtelCfg.cannonBow, { lineWidth: 1, highlight: false });
        for (let i = 0; i < 3; i++) {                                  // Glitzer, der unten herausrieselt
            const a = Art.time * 3 + i * 2.2;
            Art.sparkle(ctx, x - 2 + Math.sin(a) * 4 * s, y + 3.4 * s + Math.abs(Math.cos(a)) * 2, 1.3, WichtelCfg.glitterHell, 0.5 + 0.4 * Math.sin(a * 2));
        }
    },

    // ── Ganze Figur: Wichtel von vorn, Fusspunkt (0, 0) ──
    // p = { c, lw, t, bob, mood, look, step, handens:{b:{x,y},f:{x,y}}, gloveScale,
    //       cannon: null | {x, y, s, zielt}, capSway, bell, key, glow }
    figure(ctx, p) {
        const c = p.c, lw = p.lw || 1.25, t = p.t, bob = p.bob || 0;
        const mood = p.mood, look = p.look || { x: 0, y: 0 };
        const step = p.step || 0;

        // Schuhe
        for (let s = -1; s <= 1; s += 2) {
            LateWorldArt.blob(ctx, s * 4.6 + step * s * 1.1, -1.9, 4, 2.3, WichtelCfg.boot, lw * 0.8);
            ctx.fillStyle = Art.dark(WichtelCfg.boot, 0.35);
            ctx.beginPath();
            ctx.arc(s * 4.6 + step * s * 1.1 + s * 2.6, -2.1, 0.8, 0, TAU);
            ctx.fill();
        }

        // Kittel mit Schuerze, Guertel und weissem Saumbund
        Art.body(ctx, 0, -11.6 - bob, 10.2, 9.4, c.coat, { lineWidth: lw });
        Art.box(ctx, -6.2, -13.6 - bob, 12.4, 9, 3, c.apron, { lineWidth: lw * 0.8, highlight: false });
        Art.box(ctx, -9.2, -9.6 - bob, 18.4, 2.6, 1.2, WichtelCfg.belt, { lineWidth: lw * 0.8, highlight: false });
        ctx.fillStyle = WichtelCfg.buckle;
        ctx.beginPath();
        ctx.arc(0, -8.3 - bob, 1.5, 0, TAU);
        ctx.fill();
        Art.body(ctx, 0, -3.6 - bob, 9.6, 2.3, c.trim, { highlight: false, lineWidth: lw * 0.7 });

        // hinterer Arm mit Handschuh
        const hb = p.handens ? p.handens.b : { x: -8.6, y: -11 - bob };
        Art.limb(ctx, -6.2, -15.4 - bob, hb.x, hb.y, 3.2, c.coat, { lineWidth: lw * 0.8 });
        this._glove(ctx, hb.x, hb.y, (p.gloveScale || 1) * 0.9, c, lw);

        // Kopf mit Bohrnasenspitze, spitzen Ohren, Backen und Muetze
        Art.body(ctx, -7.4, -24.4 - bob, 2.1, 2.5, c.skin, { lineWidth: lw * 0.8, rot: -0.4 });
        Art.body(ctx, 7.4, -24.4 - bob, 2.1, 2.5, c.skin, { lineWidth: lw * 0.8, rot: 0.4 });
        Art.body(ctx, 0, -24.4 - bob, 7.4, 6.9, c.skin, { lineWidth: lw });
        Art.blush(ctx, 0, -22.4 - bob, 2.1, 5.2, WichtelCfg.cheek);
        if (mood === 'dead') {
            LateWorldArt.xEyes(ctx, 0, -25.8 - bob, 1.5, 3.1);
        } else if (mood === 'dizzy') {
            ctx.strokeStyle = Art.INK;
            ctx.lineWidth = lw * 0.9;
            ctx.lineCap = 'round';
            for (let s = -1; s <= 1; s += 2) {
                ctx.beginPath();
                for (let i = 0; i <= 12; i++) {
                    const a = i * 0.8 - t * 5, r = 0.3 + i * 0.11;
                    const x = s * 3.1 + Math.cos(a) * r, y = -25.8 - bob + Math.sin(a) * r;
                    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
                }
                ctx.stroke();
            }
        } else {
            Art.eyes(ctx, 0, -25.8 - bob, 2, {
                gap: 3.1, look, angry: mood !== 'tired', seed: p.seed || 0,
                iris: p.red ? '#e0342e' : WichtelCfg.eye,
                brow: p.red ? '#8f1b22' : Art.INK,
                open: mood === 'tired' ? 0.55 : 1,
            });
        }
        Art.body(ctx, 0.2, -23.2 - bob, 2.3, 2, WichtelCfg.nose, { lineWidth: lw * 0.8, glossy: true });
        Art.mouth(ctx, 0, -20.2 - bob, 4.2, mood === 'open' ? 'grin' : (mood === 'tired' || mood === 'dizzy') ? 'o' : 'angry');

        // Zipfelmuetze: Bund, spitzer Schaft nach vorn ueber die Stirn, Bommel an der Spitze
        const sway = p.capSway || 0;
        const tipX = 5.4 + sway * 3.4, tipY = -44.6 - bob - sway * 1.4;
        Art.shape(ctx, k => {
            k.moveTo(-7.6, -29.2 - bob);
            k.quadraticCurveTo(-7.2, -37 - bob, -1.6 + tipX * 0.4, -41.4 - bob);
            k.quadraticCurveTo(tipX, tipY, tipX + 1.6, tipY + 2.4);
            k.quadraticCurveTo(6.4, -35.6 - bob, 7.6, -29.2 - bob);
            k.closePath();
        }, { x: -8, y: tipY, w: 16.4, h: -29.2 - bob - tipY + 2 }, c.cap, { lineWidth: lw, glossy: true });
        ctx.strokeStyle = Art.alpha(c.capMid, 0.75);
        ctx.lineWidth = lw * 0.8;
        ctx.beginPath();
        ctx.moveTo(-3.4, -30.4 - bob);
        ctx.quadraticCurveTo(0.4, -36.6 - bob, 3.4 + sway, -39.4 - bob);
        ctx.stroke();
        Art.box(ctx, -8.4, -31.4 - bob, 16.8, 3.2, 1.6, c.trim, { lineWidth: lw * 0.8, highlight: false });
        this.capTip(ctx, tipX + 0.8, tipY + 1.4, 1, c.trim, !!c.bell);

        // vorderer Arm: Handschuh oder Glitzerkanone
        if (p.cannon) {
            const h = p.handens ? p.handens.f : { x: 8.4, y: -12 - bob };
            Art.limb(ctx, 6.2, -15.4 - bob, h.x, h.y, 3.2, c.coat, { lineWidth: lw * 0.8 });
            this._glove(ctx, h.x, h.y, (p.gloveScale || 1) * 0.8, c, lw);
            this.cannon(ctx, h.x + 5.4, h.y - 1.4, p.cannon.s || 1, p.cannon.zielt || 0);
        } else {
            const hf = p.handens ? p.handens.f : { x: 8.6, y: -11 - bob };
            Art.limb(ctx, 6.2, -15.4 - bob, hf.x, hf.y, 3.2, c.coat, { lineWidth: lw * 0.8 });
            if (p.glow) Art.glow(ctx, hf.x, hf.y, 16 * (p.gloveScale || 1), p.glow, 0.5);
            this._glove(ctx, hf.x, hf.y, p.gloveScale || 1, c, lw);
        }

        // Schluesseltraeger traegt den grossen goldenen Schluessel vorn am Koerper
        if (c.key) this.keyGift(ctx, 8.6, -13.4 - bob, 1, p.seed || 0);
    },

    // Boxhandschuh mit weisser Stulpe
    _glove(ctx, x, y, s, c, lw) {
        const r = 4.3 * s;
        Art.body(ctx, x - 1.6 * s, y + r * 0.62, r * 0.72, r * 0.44, c.trim, { highlight: false, lineWidth: lw * 0.8 });
        Art.body(ctx, x, y, r, r * 0.95, c.glove, { glossy: true, lineWidth: lw });
        Art.body(ctx, x + r * 0.5, y + r * 0.42, r * 0.42, r * 0.36, c.gloveDark, { lineWidth: lw * 0.8 });
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = lw * 0.7;
        ctx.beginPath();
        ctx.arc(x, y - r * 0.1, r * 0.6, Math.PI * 1.05, Math.PI * 1.75);
        ctx.stroke();
    },
};

// ══════════════════════════════════════════
// ── Eigene Geschosse ──
// ══════════════════════════════════════════

// Glitzerplombe der Glitzerkanone: fliegt genau auf den angesagten Punkt und platzt dort.
// Eigener Flugeigner (owner 'lobber'): die Engine prueft keine Treffer, deshalb trifft die Plombe
// Mark UND die Freunde - und macht dabei nur Schaden, keinen Zustand. An der Wand verpufft sie
// ohne jeden Schaden (getroffen wird ausschliesslich, was angesagt war).
class WichtelGlitzer extends Projectile {
    constructor(x, y, tx, ty, damage) {
        const a = Math.atan2(ty - y, tx - x);
        super(x, y, Math.cos(a) * WIC_SHELL_SP, Math.sin(a) * WIC_SHELL_SP, damage, 'lobber', 130);
        this.radius = 6.6;
        this.tx = tx;
        this.ty = ty;
        this.zone = WIC_SHELL_R;
        this.lifetime = Math.max(0.25, Math.hypot(tx - x, ty - y) / WIC_SHELL_SP);
        this.spin = randRange(-7, 7);
        this.seed = Math.random() * 10;
        this.wichtelShot = true;
    }

    update(dt) {
        if (this.dead) return;
        this.age += dt;
        const nx = this.x + this.vx * dt, ny = this.y + this.vy * dt;
        this.lifetime -= dt;
        if (typeof Game !== 'undefined' && Game.world && Game.world.isWall && Game.world.isWall(nx, ny)) {
            this._poof();
            return;
        }
        this.x = nx;
        this.y = ny;
        if (Math.random() < dt * 26) {
            WichtelArt.burst(this.x, this.y, [WichtelCfg.glitter, WichtelCfg.glitterHell], 1, 26, 0.34, { kind: 'spark' });
        }
        if (this.lifetime <= 0 || Math.hypot(this.tx - this.x, this.ty - this.y) <= 12) this._burst();
    }

    // Platzt am angesagten Punkt: Schaden genau im angesagten Kreis.
    _burst() {
        this.dead = true;
        WichtelArt.boxHit(this.tx, this.ty, this.zone, this.damage, 170, null, 0);
        WichtelArt.ring(this.tx, this.ty, WichtelCfg.glitter, this.zone, 0.3, 4);
        WichtelArt.burst(this.tx, this.ty, [WichtelCfg.glitter, WichtelCfg.glitterHell, '#ffffff'], 16, 175, 0.5, { kind: 'star' });
        WichtelArt.confetti(this.tx, this.ty, 10);
    }

    // An der Wand: nur Glitzer, kein Schaden.
    _poof() {
        this.dead = true;
        WichtelArt.burst(this.x, this.y, [WichtelCfg.glitterHell, '#ffffff'], 7, 95, 0.36, { kind: 'spark' });
    }

    draw(ctx, camera) {
        const p = camera.worldToScreen(this.x, this.y);
        const t = Art.time + this.seed;
        Art.glow(ctx, p.x, p.y, 15, WichtelCfg.glitter, 0.55);
        for (let i = 0; i < 6; i++) {
            const a = t * this.spin + (i * TAU) / 6;
            LateWorldArt.blob(ctx, p.x + Math.cos(a) * 4.6, p.y + Math.sin(a) * 4.6, 2.5, 2.5,
                WichtelCfg.confetti[i % WichtelCfg.confetti.length], 0.9);
        }
        Art.sparkle(ctx, p.x, p.y, 5.4 + Math.sin(t * 9) * 1.2, '#ffffff', 0.9);
    }
}

// Konfetti-Kuerbiss des Oberwichtels: fliegt geradeaus in die angesagte Richtung und trifft,
// wer ihn beruehrt (Mark und die Freunde, jeder nur einmal, nur Schaden).
class WichtelKonfetti extends Projectile {
    constructor(x, y, angle, speed, damage) {
        super(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, damage, 'lobber', 120);
        this.radius = WIC_BOSS_BOLT_R;
        this.lifetime = Math.max(0.25, (WIC_STORM_RAY - WIC_STORM_FROM) / Math.hypot(this.vx, this.vy));
        this.rot0 = angle;
        this.spin = randRange(-9, 9);
        this.seed = Math.random() * 10;
        this.color = WichtelCfg.confetti[Math.floor(Math.random() * WichtelCfg.confetti.length)];
        this.wichtelShot = true;
    }

    update(dt) {
        if (this.dead) return;
        this.age += dt;
        this.lifetime -= dt;
        // Der letzte Schritt geht nur bis zum Ende des angesagten Strahls - kein Konfetti
        // kommt je weiter als die Strahlspitze, die am Boden angekündigt wurde.
        const step = Math.min(dt, Math.max(0, this.lifetime));
        const nx = this.x + this.vx * step, ny = this.y + this.vy * step;
        if (typeof Game !== 'undefined' && Game.world && Game.world.isWall && Game.world.isWall(nx, ny)) {
            this._poof();
            return;
        }
        this.x = nx;
        this.y = ny;
        if (this.lifetime <= 0) { this._poof(); return; }
        if (WichtelArt.touch(this, this.damage)) {
            this.dead = true;
            WichtelArt.burst(this.x, this.y, [this.color, '#ffffff'], 8, 120, 0.36, { kind: 'star' });
        }
    }

    _poof() {
        this.dead = true;
        WichtelArt.burst(this.x, this.y, [this.color, WichtelCfg.glitterHell], 5, 80, 0.3, { kind: 'spark' });
    }

    draw(ctx, camera) {
        const p = camera.worldToScreen(this.x, this.y);
        const t = Art.time + this.seed;
        Art.glow(ctx, p.x, p.y, 13, this.color, 0.45);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(this.rot0 + this.spin * this.age * 0.35);
        for (let i = 0; i < 4; i++) {
            const a = (i * TAU) / 4;
            LateWorldArt.blob(ctx, Math.cos(a) * 3.6, Math.sin(a) * 3.6, 2.7, 1.7,
                i % 2 ? this.color : WichtelCfg.glitterHell, 0.9);
        }
        Art.sparkle(ctx, 0, 0, 3 + Math.sin(t * 11) * 0.8, '#ffffff', 0.8);
        ctx.restore();
    }
}

// ══════════════════════════════════════════
// ── Boiser Weihnachtswichtel ──
// ══════════════════════════════════════════

// Boiser Weihnachtswichtel (Hitbox 26x30, 8 LP). Die eine Sorte boxt, die andere schiebt eine
//   Glitzerkanone - ein Wurf in der Konserve entscheidet, beide sind deutlich verschieden gezeichnet.
//   Boxer: holt auf einem angesagten Kreis aus und schlaegt genau dahin (1 Schaden, golden 2).
//   Glitzerkanone: haelt 120-240 Abstand, zielt 0,6 s sichtbar auf einen Punkt und feuert eine
//   Plombe, die im angesagten Kreis platzt (Kreis = Trefferkreis).
// Schluesseltraeger (main.js setzt isKeyGhost): goldene Kappe mit Gloeckchen, traegt den grossen
//   goldenen Schluessel als Geschenk, ist flinker und boxt haerter (2 Schaden).
class Wichtel extends Enemy {
    constructor(x, y) {
        super(x, y, 26, 30);
        this.hp = 8;
        this.maxHp = 8;
        this.speed = 52;
        this.damage = 1;
        this.contactDamage = true;
        this.phasesThroughWalls = false;
        this.flying = false;
        this.fxColor = WichtelCfg.cap;
        this.seed = Math.random() * 10;
        this.detectionRange = 250;
        this.face = Math.random() < 0.5 ? 1 : -1;
        this.look = { x: 0, y: 0.2 };
        this.state = 'idle';
        this.stateT = 0;
        this.stateDur = 0;
        this.cool = randRange(0.8, 1.8);
        this.step = Math.random() * 6;
        this.moving = false;
        this.gold = false;
        this.schiesser = Math.random() < 0.45;    // Glitzerkanone oder Boxhandschuhe
        this.aim = null;                          // angesagter Punkt (Hieb oder Plombe)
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

    _colors() { return this.gold ? WIC_C_GOLD : WIC_C_BASE; }

    _punchR() { return this.gold ? WIC_PUNCH_R_GOLD : WIC_PUNCH_R; }

    update(dt, world, player) {
        this.baseUpdate(dt, world);
        if (this.dead) return;
        if (this.isKeyGhost && !this._keyInit) {
            // Schluesseltraeger (Flag setzt main.js nach dem Erzeugen): goldene Kappe, flinker, haerter
            this._keyInit = true;
            this.gold = true;
            this.schiesser = false;
            this.hp = this.maxHp = 10;
            this.speed = randRange(58, 66);
        }
        if (!player) return;
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        this.moving = false;
        if (this.state !== 'punchWind' && this.state !== 'punch' && this.state !== 'aim') {
            this.look.x += (dx / dist - this.look.x) * Math.min(1, dt * 7);
            this.look.y += (dy / dist - this.look.y) * Math.min(1, dt * 7);
            if (Math.abs(dx) > 6) this.face = dx > 0 ? 1 : -1;
        }
        if (!this._engaged && !player.dead && dist < this.detectionRange && this.state === 'idle') {
            this._engaged = true;
            this._set('threat', 0.55);          // Drohgebärde: Faeuste hoch bzw. Kanone hochreissen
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
                    this._set('punch', 0.2);
                }
                break;
            case 'punch':
                if (this.stateT <= 0) {
                    this.cool = this.gold ? randRange(1, 1.5) : randRange(1.4, 2.1);
                    this._set('walk', 0);
                }
                break;
            case 'aim':
                if (this.stateT <= 0) {
                    this._shoot();
                    this._set('fire', 0.24);
                }
                break;
            case 'fire':
                if (this.stateT <= 0) {
                    this.cool = randRange(1.7, 2.6);
                    this._set('walk', 0);
                }
                break;
            default: this._walk(dt, world, player, dist, dx, dy);
        }
    }

    // ── Bewegung: Boxer geht ran, der Kanonier haelt Abstand ──
    _walk(dt, world, player, dist, dx, dy) {
        this.step += dt * 2.2;
        if (player.dead) {
            this._moveWithCollision(Math.sin(this.step) * this.speed * 0.22 * dt, Math.cos(this.step * 0.7) * this.speed * 0.22 * dt, world);
            return;
        }
        this.cool -= dt;
        let vx = 0, vy = 0;
        if (this.schiesser) {
            if (dist < 118) { vx = -dx / dist; vy = -dy / dist; }
            else if (dist > 240) { vx = dx / dist; vy = dy / dist; }
            else { vx = (-dy / dist) * (this.seed > 5 ? 1 : -1); vy = (dx / dist) * (this.seed > 5 ? 1 : -1); }
        } else if (dist > 58) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 30) { vx = -dx / dist; vy = -dy / dist; }
        if (vx || vy) {
            Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
            this.moving = true;
            this.step = this.step * 0.4 + dt * 7.6;
        }
        if (this.cool > 0) return;
        if (!this.schiesser) {
            if (dist < 66) this._startPunch(player);
            else this.cool = 0.4;
            return;
        }
        if (dist < 300 && WichtelArt.shotsFree(WIC_SHOT_MAX)) this._startAim(player);
        else this.cool = 0.5;
    }

    // Boxhieb auf einen angesagten Kreis (der goldene Schluesseltraeger weiter und haerter)
    _startPunch(player) {
        const mx = this.centerX(), my = this.centerY();
        const near = WichtelArt.nearTarget(player, mx, my, this.gold ? 92 : 80);
        this.aim = near ? { x: near.t.x, y: near.t.y } : { x: mx + this.face * 28, y: my + 4 };
        if (Math.abs(this.aim.x - mx) > 3) this.face = this.aim.x > mx ? 1 : -1;
        this.punchHit = [];
        this._set('punchWind', this.gold ? 0.44 : 0.5);
    }

    // Der Hieb landet genau dort, wo der rote Kreis stand - er reicht bis an den Kreis heran.
    _punchHit() {
        const a = this.aim || { x: this.centerX() + this.face * 26, y: this.centerY() };
        const R = this._punchR();
        WichtelArt.boxHit(a.x, a.y, R, this.gold ? 2 : this.damage, 175, this.punchHit, 0);
        WichtelArt.shake(2.2, 0.1);
        WichtelArt.burst(a.x, a.y, [this._colors().glove, '#ffffff', WichtelCfg.glitterHell], 8, 145, 0.32, { kind: 'spark' });
        WichtelArt.ring(a.x, a.y, WichtelCfg.glitter, R, 0.2, 3);
    }

    // Zielen: der angesagte Kreis ist genau der Trefferkreis der Plombe
    _startAim(player) {
        const mx = this.centerX(), my = this.centerY();
        const near = WichtelArt.nearTarget(player, mx, my, 320);
        this.aim = near ? { x: near.t.x, y: near.t.y } : { x: mx + this.face * 60, y: my };
        if (Math.abs(this.aim.x - mx) > 4) this.face = this.aim.x > mx ? 1 : -1;
        this._set('aim', 0.6);
    }

    _shoot() {
        const a = this.aim;
        if (!a) return;
        const sx = this.centerX() + this.face * 12, sy = this.centerY() - 4;
        const list = typeof Game !== 'undefined' ? Game.projectiles : null;
        if (!list) return;
        list.push(new WichtelGlitzer(sx, sy, a.x, a.y, this.damage));
        WichtelArt.burst(sx, sy, [WichtelCfg.glitter, '#ffffff'], 7, 120, 0.3, { kind: 'star' });
        WichtelArt.shake(1.6, 0.08);
    }

    // Ansagen am Boden (unter allen Figuren): Hiebkreis, Zielkreis der Kanone
    drawUnder(ctx, camera) {
        if (this.dead) return;
        const st = this.state;
        if (st !== 'punchWind' && st !== 'punch' && st !== 'aim' && st !== 'fire') return;
        if (!this.aim) return;
        const p = camera.worldToScreen(this.aim.x, this.aim.y);
        const R = (st === 'aim' || st === 'fire') ? WIC_SHELL_R : this._punchR();
        LateWorldArt.warn(ctx, p.x, p.y, R, (st === 'punch' || st === 'fire') ? 1 : this._k(),
            this.gold ? WichtelCfg.warnGold : WichtelCfg.warn);
    }

    draw(ctx, camera) {
        const pos = camera.worldToScreen(this.x, this.y);
        const cx = pos.x + this.w / 2;
        const foot = pos.y + this.h;
        ctx.save();
        if (this.dead) {
            if (LateWorldArt.deathPop(ctx, this, cx, foot - 14)) {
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

    // Wichtel mit Fusspunkt (0, 0); gezeichnet in WichtelArt.figure
    _body(ctx, dead) {
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const c = this._colors();
        const k = this._k();
        const threat = st === 'threat';
        const wind = st === 'punchWind' ? k : 0;
        const punch = st === 'punch';
        const zielt = (st === 'aim') ? k : (st === 'fire' ? 1 : 0);
        const walk = this.moving && !dead ? Math.sin(this.step * 2) : 0;
        const bob = dead ? -1 : (this.moving ? Math.abs(walk) * 1.1 : Math.sin(t * 2.2) * 0.5)
            + wind * 1.2 - (punch ? 1.2 : 0) - (zielt ? 0.4 : 0);
        const gs = this.gold ? 1.1 : 1;
        // Haende: Wache, beim Ausholen weit zurueck, beim Schlag ganz gestreckt; Kanone hochreissen
        let hb = { x: -8.6, y: -10.6 - bob };
        let hf = { x: 8.6, y: -10.6 - bob };
        if (threat) {
            hb = { x: -5.4, y: -20 - bob + Math.sin(t * 12) * 1.5 };
            hf = { x: 5.4, y: -21 - bob - Math.sin(t * 12) * 1.5 };
        }
        if (wind) { hb = { x: -4.4, y: -17 - bob }; hf = { x: -2 + wind * -3, y: -21.5 - bob }; }
        if (punch) { hb = { x: -7.4, y: -16 - bob }; hf = { x: 15.5, y: -13 - bob }; }
        if (zielt) { hb = { x: -7.8, y: -12 - bob }; hf = { x: 8.4, y: -13.4 - bob }; }
        ctx.save();
        if (st === 'fire') ctx.translate(Math.sin(t * 40) * 1.1, 0);            // Ruck des Schusses
        ctx.scale(this.face, 1);
        if (this.isKeyGhost && !dead) {
            Art.glow(ctx, 0, -16 - bob, 30, '#ffd23f', 0.26 + 0.12 * Math.sin(t * 3));
            for (let i = 0; i < 3; i++) {
                const a = t * 1.8 + (i * TAU) / 3;
                Art.sparkle(ctx, Math.cos(a) * 8, -22 + Math.sin(a) * 7, 2.2 + Math.sin(t * 5 + i) * 0.8,
                    '#fff6c8', 0.5 + 0.45 * Math.sin(t * 4.5 + i * 2));
            }
        }
        const mood = dead ? 'dead' : (threat || wind || punch || zielt) ? 'open' : 'angry';
        WichtelArt.figure(ctx, {
            c, lw: 1.25, t, bob, mood, seed: this.seed, step: walk * 1.4,
            handens: { b: hb, f: hf }, gloveScale: gs,
            cannon: this.schiesser ? { s: 1, zielt } : null,
            capSway: (wind ? -1 : 0) + (punch ? 0.8 : 0) + Math.sin(t * 1.9) * 0.18,
            look: { x: this.look.x * this.face, y: this.look.y },
            glow: punch && !dead ? Art.light(c.glove, 0.4) : null,
        });
        ctx.restore();
    }
}

// ══════════════════════════════════════════
// ── Boss: OBERWICHTEL GRUMMEL (Endgegner Welt 68) ──
// ══════════════════════════════════════════

// Dreimal so grosser Wichtel mit Bommel-Muetze und Riesenhandschuhen, 148 LP (vor der zentralen
//   Hochrechnung), kein Beruehrungsschaden, bleibt im Boss-Raum.
//   Riesenboxer - holt sichtbar aus, der Hieb betaubt Getroffene drei Sekunden (daze(3)).
//   Konfetti-Sturm - Strahlen zeigen die Flugrichtungen, dann drei Salven Konfetti.
//   Glitzer-Tornado - Wirbelkreis wird angesagt und bleibt sichtbar, der Wirbel wandert zu Mark.
//   Bei wenig Leben wird er nach jedem grossen Angriff schwindelig; sonst schnauft er kurz.
class BossHeadWichtel extends Enemy {
    constructor(x, y) {
        super(x, y, 78, 88);
        this.hp = 148;
        this.maxHp = 148;
        this.speed = 36;
        this.damage = 2;
        this.isBoss = true;
        this.contactDamage = false;              // gefaehrlich ist nur, was angesagt ist
        this.phasesThroughWalls = false;
        this.shadow = { rx: 34, ry: 11, dy: 43, alpha: 0.32 };
        this.fxColor = WichtelCfg.glove;
        this.seed = Math.random() * 10;
        this.face = 1;
        this.look = { x: 0, y: 0.2 };
        this.state = 'intro';
        this.stateT = 1.9;
        this.stateDur = 1.9;
        this.seq = 0;
        this.cool = 0.8;
        this.step = 0;
        this.moving = false;
        this.aim = null;                          // Hiebpunkt des Riesenboxers
        this.hitOnce = [];
        this.dirs = null;                         // angesagte Flugrichtungen des Konfetti-Sturms
        this.salvo = 0;
        this.salvoT = 0;
        this.spin = 0;
        this.tornR = WIC_BOSS_TORN_R;
        this.tornHit = [];
        this.tornDir = { x: 1, y: 0 };
        this.grumble = 0;                         // 0..1: wie grimmig er guckt (wenig Leben)
    }

    static room(world) { return WichtelArt.room(world); }

    _set(state, dur) {
        this.state = state;
        this.stateT = dur;
        this.stateDur = dur;
    }

    _k() { return this.stateDur > 0 ? clamp(1 - this.stateT / this.stateDur, 0, 1) : 1; }

    _low() { return this.hp <= this.maxHp * 0.35; }

    update(dt, world, player) {
        this.baseUpdate(dt, world);
        if (this.dead) return;
        const mx = this.centerX(), my = this.centerY();
        const px = player.x + player.w / 2, py = player.y + player.h / 2;
        const dx = px - mx, dy = py - my;
        const dist = Math.hypot(dx, dy) || 1;
        this.grumble += ((this._low() ? 1 : 0) - this.grumble) * Math.min(1, dt * 3);
        if (this.state !== 'intro' && this.state !== 'dizzy' && this.state !== 'punchWind' && this.state !== 'punch') {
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
                    this._set('punch', 0.3);
                }
                break;
            case 'punch':
                if (this.stateT <= 0) this._afterBig();
                break;
            case 'stormAim':
                if (this.stateT <= 0) {
                    this.salvo = 0;
                    this.salvoT = 0;
                    this._set('storm', 3.2);
                }
                break;
            case 'storm': this._storm(dt, world); break;
            case 'tornadoWind':
                if (this.stateT <= 0) {
                    this.tornHit = [];
                    this._set('tornado', 2.6);
                }
                break;
            case 'tornado': this._tornado(dt, world, player); break;
            case 'dizzy':
                if (this.stateT <= 0) {
                    this.cool = 0.6;
                    this._set('walk', 0);
                }
                break;
            default:                                          // pant
                if (this.stateT <= 0) this._set('walk', 0);
        }
        WichtelArt.clampToRoom(this, world);
    }

    // ── Bewegung in der Arena, dann der nächste große Angriff ──
    _walk(dt, world, player, dist, dx, dy) {
        this.moving = !player.dead;
        if (player.dead) { this.step += dt * 1.8; return; }
        this.step += dt * 5.4;
        let vx = 0, vy = 0;
        if (dist > 132) { vx = dx / dist; vy = dy / dist; }
        else if (dist < 74) { vx = -dx / dist; vy = -dy / dist; }
        else { vx = (-dy / dist) * (this.seed > 5 ? 1 : -1); vy = (dx / dist) * (this.seed > 5 ? 1 : -1); }
        Kit915.rush(this, vx * this.speed * dt, vy * this.speed * dt, world);
        this.cool -= dt;
        if (this.cool > 0) return;
        let what = BossHeadWichtel.CYCLE[this.seq % BossHeadWichtel.CYCLE.length];
        this.seq++;
        if (what === 'punch' && dist > 200) what = 'tornado';     // die Handschuhe reichen nur bis dorthin
        if (what === 'punch') this._startPunch(player);
        else if (what === 'storm') this._startStorm(player);
        else if (what === 'tornado') this._startTornado(player, dx, dy);
        else this.cool = 1.2;                                     // bewusste Verschnaufpause
    }

    // ── a) Riesenboxer: holt sichtbar aus, der Hieb betaeubt drei Sekunden ──
    _startPunch(player) {
        const mx = this.centerX(), my = this.centerY();
        const near = WichtelArt.nearTarget(player, mx, my, 210);
        this.aim = near ? { x: near.t.x, y: near.t.y } : { x: mx + this.face * 60, y: my + 10 };
        if (Math.abs(this.aim.x - mx) > 4) this.face = this.aim.x > mx ? 1 : -1;
        this.hitOnce = [];
        this._set('punchWind', 1.5);
    }

    _punchHit() {
        const a = this.aim;
        if (!a) return;
        // Drei Sekunden Stillstand mit Sternchen - fuer Mark und jeden Freund, nicht k.o.
        WichtelArt.boxHit(a.x, a.y, WIC_BOSS_PUNCH_R, this.damage, 250, this.hitOnce, 3);
        WichtelArt.shake(6.6, 0.24);
        WichtelArt.ring(a.x, a.y, WichtelCfg.glove, WIC_BOSS_PUNCH_R, 0.3, 5.4);
        WichtelArt.burst(a.x, a.y, [WichtelCfg.glove, '#ffffff', WichtelCfg.glitter], 16, 190, 0.45, { kind: 'star' });
        WichtelArt.confetti(a.x, a.y, 14);
    }

    // ── b) Konfetti-Sturm: Strahlen anzeigen, dann drei Salven in genau diese Richtungen ──
    _startStorm(player) {
        const mx = this.centerX(), my = this.centerY();
        const near = WichtelArt.nearTarget(player, mx, my, 640);
        const tx = near ? near.t.x : mx + this.face * 120, ty = near ? near.t.y : my;
        const base = Math.atan2(ty - my, tx - mx);
        if (Math.abs(Math.cos(base)) > 0.25) this.face = Math.cos(base) > 0 ? 1 : -1;
        this.dirs = [];
        for (let i = 0; i < 5; i++) this.dirs.push(base + (i - 2) * 0.21);
        this.salvo = 0;
        this.salvoT = 0;
        this._set('stormAim', 1.7);
    }

    _storm(dt, world) {
        this.salvoT -= dt;
        if (this.stateT <= 0) { this._afterBig(); return; }
        if (this.salvoT > 0 || this.salvo >= 3) return;
        this.salvoT = 1;                                   // drei Salven ueber den Sturm verteilt
        this.salvo++;
        const mx = this.centerX(), my = this.centerY();
        const list = typeof Game !== 'undefined' ? Game.projectiles : null;
        if (!list || !this.dirs) return;
        for (const d of this.dirs) {
            list.push(new WichtelKonfetti(mx + Math.cos(d) * WIC_STORM_FROM, my + Math.sin(d) * WIC_STORM_FROM, d,
                randRange(WIC_BOSS_BOLT_SP * 0.88, WIC_BOSS_BOLT_SP * 1.16), 1));
        }
        WichtelArt.burst(mx + this.face * 26, my - 10, WichtelCfg.confetti, 10, 150, 0.4, { kind: 'star' });
        WichtelArt.shake(2.6, 0.1);
    }

    // ── c) Glitzer-Tornado: Wirbel im angesagten Kreis, wandert langsam zu Mark ──
    _startTornado(player, dx, dy) {
        const d = Math.hypot(dx, dy) || 1;
        this.tornDir.x = dx / d;
        this.tornDir.y = dy / d;
        if (Math.abs(this.tornDir.x) > 0.2) this.face = this.tornDir.x > 0 ? 1 : -1;
        this.tornHit = [];
        this.spin = 0;
        this._set('tornadoWind', 1.3);
    }

    _tornado(dt, world, player) {
        this.moving = true;
        this.spin += dt * 7;
        // Naehert sich langsam (in Boss-Zeit): der angesagte Kreis bleibt der Trefferkreis
        Kit915.rush(this, this.tornDir.x * 60 * dt, this.tornDir.y * 60 * dt, world);
        if (Math.random() < dt * 30) {
            const a = Math.random() * TAU;
            WichtelArt.burst(this.centerX() + Math.cos(a) * this.tornR * 0.8, this.centerY() + Math.sin(a) * this.tornR * 0.6,
                [WichtelCfg.glitter, WichtelCfg.glitterHell, '#ffffff'], 1, 40, 0.5, { kind: 'star' });
        }
        WichtelArt.boxHit(this.centerX(), this.centerY(), this.tornR, 1, 200, this.tornHit, 0);
        if (this.stateT <= 0) this._afterBig();
    }

    // Nach grossen Angriffen: Verschnaufpause - und bei wenig Leben wird er schwindelig.
    _afterBig() {
        const mx = this.centerX(), my = this.centerY();
        if (this._low()) {
            this._set('dizzy', this.hp <= this.maxHp * 0.2 ? 3.6 : 2.8);
            WichtelArt.burst(mx, my, ['#ffe35a', '#ffffff'], 14, 110, 0.5, { kind: 'star' });
            return;
        }
        this.cool = 1.4;
        this._set('pant', 1.6);
    }

    // Ansagen am Boden: Hiebkreis, Flugrichtungen des Sturms, Wirbelkreis des Tornados
    drawUnder(ctx, camera) {
        if (this.dead) return;
        const st = this.state, k = this._k();
        if (st === 'punchWind' || st === 'punch') {
            if (!this.aim) return;
            const p = camera.worldToScreen(this.aim.x, this.aim.y);
            LateWorldArt.warn(ctx, p.x, p.y, WIC_BOSS_PUNCH_R, st === 'punch' ? 1 : k, WichtelCfg.warn);
            return;
        }
        const c = camera.worldToScreen(this.centerX(), this.centerY());
        if (st === 'stormAim' || st === 'storm') {
            if (!this.dirs) return;
            const halt = st === 'storm' ? 1 : k;
            for (const d of this.dirs) {
                LateWorldArt.rays(ctx, c.x, c.y, 1, d, WIC_STORM_FROM, WIC_STORM_RAY, halt, WichtelCfg.confetti[2]);
            }
            return;
        }
        if (st === 'tornadoWind' || st === 'tornado') {
            LateWorldArt.warn(ctx, c.x, c.y, this.tornR, st === 'tornado' ? 1 : k, WichtelCfg.warn);
        }
    }

    draw(ctx, camera) {
        const pos = camera.worldToScreen(this.x, this.y);
        const cx = pos.x + this.w / 2;
        const foot = pos.y + this.h;
        ctx.save();
        if (this.dead) {
            LateWorldArt.bossDeath(ctx, this, cx, foot - 40);
            ctx.translate(cx, foot);
            this._body(ctx, true);
            ctx.restore();
            return;
        }
        ctx.translate(cx, foot);
        this._body(ctx, false);
        ctx.restore();
    }

    // Oberwichtel: dieselbe Figur wie die kleinen Wichtel, dreimal so gross, mit Bommel-Muetze,
    // Riesenhandschuhen und (bei wenig Leben) roten Augen.
    _body(ctx, dead) {
        const S = 3;
        const t = Art.time + this.seed;
        const st = dead ? 'dead' : this.state;
        const k = this._k();
        const intro = st === 'intro';
        const threat = st === 'threat';
        const wind = st === 'punchWind' ? k : 0;
        const punch = st === 'punch';
        const zielt = (st === 'stormAim') ? k : (st === 'storm' ? 1 : 0);
        const tornWind = st === 'tornadoWind' ? k : 0;
        const torn = st === 'tornado';
        const dizzy = st === 'dizzy';
        const rest = st === 'pant';
        const walk = this.moving && !dizzy && !dead && !torn ? Math.sin(this.step * 2) : 0;
        const bob = dead ? -1 : (this.moving ? Math.abs(walk) * 1.1 : Math.sin(t * 1.8) * 0.9)
            + wind * 1.6 + tornWind * 1.2 + (intro ? 1.4 : 0) - (punch ? 1.6 : 0) - (rest ? 1.2 : 0);
        // Riesenhandschuhe: Wache, weit zurueck beim Ausholen, ganz gestreckt beim Hieb
        let hb = { x: -9.2, y: -10.6 - bob };
        let hf = { x: 9.2, y: -10.6 - bob };
        if (intro || threat) {
            hb = { x: -5.6, y: -21 - bob + Math.sin(t * 9) * 1.8 };
            hf = { x: 5.6, y: -22 - bob - Math.sin(t * 9) * 1.8 };
        }
        if (wind) { hb = { x: -4.6, y: -18 - bob }; hf = { x: -3 - wind * 4.5, y: -22.5 - bob }; }
        if (punch) { hb = { x: -8, y: -17 - bob }; hf = { x: 17.5, y: -13 - bob }; }
        if (zielt || tornWind) { hb = { x: -8.4, y: -13 - bob }; hf = { x: 8.8, y: -14.4 - bob }; }
        if (torn) { hb = { x: -11.5, y: -17 - bob }; hf = { x: 11.5, y: -17 - bob }; }
        if (dizzy) {
            const sway = Math.sin(t * 5) * 2.4;
            hb = { x: -11 + sway, y: -6 - bob };
            hf = { x: 11 + sway, y: -6.4 - bob };
        }
        ctx.save();
        if (st === 'tornadoWind') ctx.translate(Math.sin(t * 44) * 2.4, 0);        // Vorwarnung: er zittert
        ctx.scale(this.face * S, S);
        if (this._low() && !dead) Art.glow(ctx, 0, -22 - bob, 30, WichtelCfg.glove, 0.14 * this.grumble + 0.05 * Math.sin(t * 6));
        const mood = dead ? 'dead' : dizzy ? 'dizzy'
            : (intro || threat || wind || punch || zielt || tornWind || torn) ? 'open' : rest ? 'tired' : 'angry';
        WichtelArt.figure(ctx, {
            c: WIC_C_OBER, lw: 0.55, t, bob, mood, seed: this.seed, step: walk * 1.4,
            handens: { b: hb, f: hf }, gloveScale: 1.65,
            capSway: (wind ? -1.2 : 0) + (punch ? 1 : 0) + (torn ? Math.sin(this.spin) * 0.5 : Math.sin(t * 1.7) * 0.2),
            look: { x: this.look.x * this.face, y: this.look.y },
            glow: (punch || wind > 0.5) && !dead ? WichtelCfg.glove : null,
            red: this.grumble > 0.5,
        });
        ctx.restore();
        // Wirbelnder Glitzer um den Oberwichtel (Zeichenebene, kein neuer Zustand)
        if (torn && !dead) {
            for (let i = 0; i < 14; i++) {
                const a = this.spin * 1.6 + (i * TAU) / 14;
                const h = -6 - (i % 5) * 7;
                const r = this.tornR * (0.92 - (i % 5) * 0.14);
                const x = Math.cos(a) * r, y = h + Math.sin(a) * r * 0.34;
                Art.sparkle(ctx, x, y * 1, 3 + (i % 3), i % 2 ? WichtelCfg.glitter : WichtelCfg.glitterHell,
                    0.55 + 0.35 * Math.sin(a * 2 + t * 4));
            }
            Art.glow(ctx, 0, -26, this.tornR * 0.9, WichtelCfg.glitter, 0.22);
        }
        if (dizzy && !dead) LateWorldArt.dizzy(ctx, 0, -S * 46 - 16, S * 10, 5);
    }
}

BossHeadWichtel.CYCLE = ['punch', 'storm', 'walk', 'tornado', 'punch', 'storm'];
