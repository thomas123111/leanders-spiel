// ── Quests, Power-Pfad, Upgrades mit Powerpunkten und Tagesleiste (Menüs über dem Canvas) ──
// Regeln und Zahlen stehen in js/progress.js, hier ist nur die Anzeige und das Antippen davon.

const UIProgress = {
    // ── Startseite: drei runde Knöpfe am linken Rand ──
    titleButtons() {
        if (typeof Progress === 'undefined') return '';
        let ups = 0;
        for (const h of POWER_HEROES) if (Progress.canUpgrade(h.id)) ups++;
        const b = (act, icon, label, n) => `<span class="pg-side-item">
            <button class="pg-round" data-act="${act}" aria-label="${label}">${icon}${n ? `<b class="pg-badge">${n > 99 ? '99' : n}</b>` : ''}</button>
            <span class="pg-rlab">${label}</span></span>`;
        // Zahl am Power-Pfad-Knopf: seit 9.13.0 alles, was im Saisonpass abholbar ist (alle Bahnen).
        const pfad = typeof Saison !== 'undefined' && Saison.abholbar
            ? Saison.abholbar() : Math.max(0, Progress.pathClaimable());
        return `<div class="pg-side">
            ${b('quests', '📜', 'Quests', Progress.claimableQuests())}
            ${b('path', '🛤️', 'Power-Pfad', pfad)}
            ${b('power', '⚡', 'Upgrades', ups)}
        </div>`;
    },

    // ── Weltkarte: Tagesleiste unten rechts ──
    _dailyShort(r) {
        if (!r) return '';
        if (r.box !== undefined && r.box !== null) return 'Box';
        if (r.jewels) return r.jewels;
        if (r.stars) return r.stars;
        if (r.pp) return r.pp;
        if (r.coins) return r.coins;
        return '🎁';
    },

    worldsFooter() {
        if (typeof Progress === 'undefined') return '';
        const d = Progress.dailyList();
        const n = d.list.length;
        const got = Math.max(0, Math.min(d.got | 0, n));
        let tiles = '';
        for (let i = 0; i < n; i++) {
            const r = d.list[i];
            const cls = i < got ? ' got' : (i === got ? ' next' : '');
            tiles += `<span class="pg-dtile${cls}${r.jewels ? ' gem' : ''}">
                <i>${Progress.rewardIcon(r)}</i><b>${this._dailyShort(r)}</b>
                ${i < got ? '<s class="pg-dcheck">✓</s>' : ''}
                ${i === got ? `<span class="pg-dhint">${(typeof Game !== 'undefined' && Game.activeMode)
                    ? 'nach der nächsten Runde' : 'nach einer gewonnenen Welt'}</span>` : ''}
            </span>`;
        }
        return `<div class="pg-daily">
            <div class="pg-dhead">🎁 Tagesbelohnungen ${got}/${n}</div>
            <div class="pg-drow">${tiles}</div>
        </div>`;
    },

    // ── Klicks ──
    onClick(act, btn) {
        if (act === 'quests') { this.renderQuests(); return true; }
        if (act === 'path') { this.renderPath(); return true; }
        if (act === 'power') { this.renderPower(); return true; }
        if (act === 'questclaim') {
            const xp = Progress.claimQuest(btn.dataset.id);
            if (xp) {
                Sound.powerUp();
                UI.flashMessage('+' + xp + ' EP ⭐');
            }
            this.renderQuests();
            return true;
        }
        if (act === 'dquestclaim') {
            const xp = Progress.claimDailyQuest(btn.dataset.id);
            if (xp) {
                Sound.powerUp();
                UI.flashMessage('+' + xp + ' EP ⭐');
            }
            this.renderQuests();
            return true;
        }
        if (act === 'megaclaim') {
            const r = Progress.claimMega();
            if (r) {
                Sound.powerUp();
                UI.flashMessage('Mega-Quest geschafft! +' + r.xp + ' EP ⭐');
                if (this._megaRewardPages(r)) return true;
            }
            this.renderQuests();
            return true;
        }
        if (act === 'powerup') {
            const id = btn.dataset.id;
            const before = Progress.levels[id] || 0;
            if (Progress.upgrade(id)) {
                Sound.powerUp();
                const h = POWER_HEROES.find(x => x.id === id) || { name: 'Figur' };
                UI.flashMessage(h.name + ' ist jetzt Stufe ' + (before + 1) + '! ⚡');
                this.renderPower(id);
            }
            return true;
        }
        return false;
    },

    // ── Quest-Seite ──
    // Kleine Uhr über dem Abschnitt „Heute": volle Stunden bis Mitternacht (Ortszeit)
    _dailyCountdown() {
        const now = new Date();
        const mid = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
        const h = Math.floor((mid.getTime() - now.getTime()) / 3600000);
        return h < 1 ? 'Neue Quests in weniger als 1 Std' : 'Neue Quests in ' + h + ' Std';
    },

    // Karte einer Tagesquest (gleicher Stil wie die Dauerquests, eigene Zustände abgeholt/offen/fertig)
    _dailyCard(s) {
        const pct = s.target > 0 ? Math.max(0, Math.min(100, Math.round(s.have / s.target * 100))) : 100;
        const bar = `<span class="pg-bar"><i style="width:${pct}%"></i><b>${s.have}/${s.target}</b></span>`;
        const head = `<span class="head"><span class="ico">${s.icon}</span><h3>${s.text}</h3></span>`;
        if (s.claimed) {
            return `<div class="card q-card claimed">
                ${head}${bar}
                <span class="foot"><span class="pg-rew">+${s.xp} EP</span><span class="pg-taken">✓ abgeholt</span></span>
            </div>`;
        }
        if (s.done) {
            return `<button class="card q-card done" data-act="dquestclaim" data-id="${s.id}">
                ${head}${bar}
                <span class="foot"><span class="pg-rew">+${s.xp} EP</span><span class="pg-take">Antippen: +${s.xp} EP</span></span>
            </button>`;
        }
        return `<div class="card q-card">
            ${head}${bar}
            <span class="foot"><span class="pg-rew">+${s.xp} EP</span></span>
        </div>`;
    },

    // Goldene Mega-Quest-Karte (Wunsch von Leander, 30.10.2026): Fortschrittsbalken, Restzeit der Woche,
    // Abholen-Knopf, sobald das Ziel erreicht ist. Regeln und Belohnung stehen in js/progress.js.
    _megaCard(s) {
        const pct = s.target > 0 ? Math.max(0, Math.min(100, Math.round(s.have / s.target * 100))) : 100;
        const bar = `<span class="pg-bar"><i style="width:${pct}%"></i><b>${s.have}/${s.target}</b></span>`;
        const head = `<span class="head"><span class="ico">${s.icon}</span><h3>${s.text}</h3></span>`;
        const rew = `<span class="pg-rew">+${s.xp} EP und je ein Extra für Mark, Juri, Schattenkrokodil und Panda</span>`;
        const skin = s.skin
            ? `<span class="pg-mega-skin">🎨 Skin ${s.skin.id} · ${s.skin.wartet ? 'wartet noch auf die Skin-Auswahl' : 'dabei'}</span>`
            : '';
        if (s.claimed) {
            return `<div class="card q-card mega claimed">
                ${head}${bar}
                <span class="foot">${rew}<span class="pg-taken">✓ abgeholt</span></span>${skin}
            </div>`;
        }
        if (s.done) {
            return `<button class="card q-card mega done" data-act="megaclaim">
                ${head}${bar}
                <span class="foot">${rew}<span class="pg-take">Antippen: Belohnung abholen</span></span>${skin}
            </button>`;
        }
        return `<div class="card q-card mega">
            ${head}${bar}
            <span class="foot">${rew}<span class="pg-mega-note">Extrem schwer · nur diese Woche</span></span>${skin}
        </div>`;
    },

    // Die Mega-Belohnung auf den gewohnten Seiten: Extra-Bilder (dieselbe Seite wie nach einem Bösen
    // Stern) und Juwelenberg. EP stehen schon oben in der gelben Meldung. Liefert false ohne Seite.
    _megaRewardPages(r) {
        const pages = [];
        if (r.upgrades.length) {
            pages.push({
                kind: 'upgrade', ids: r.upgrades.slice(),
                label: 'Neue Extras: ' + r.upgrades.map(id => {
                    const u = typeof UPGRADE_BY_ID !== 'undefined' ? UPGRADE_BY_ID[id] : null;
                    return u ? u.name : 'Extra';
                }).join(' · '),
            });
        }
        if (r.jewels) pages.push({ kind: 'jewels', n: r.jewels, label: r.jewels + ' Juwelen' });
        if (!pages.length) return false;
        UI._starSparks = [];
        UI._starBoom = null;
        UI._starBusy = false;
        UI._starTier = 3;                                     // Mythisch: Randfarbe dieser Seite
        UI._starPages = pages;
        UI._starPage = 0;
        UI._starReturn = () => this.renderQuests();
        UI.renderStarReward();
        return true;
    },

    renderQuests() {
        const el = UI.screens.quests;
        const m = Progress.megaState();
        let today = '';
        for (const s of Progress.dailyQuestStates()) today += this._dailyCard(s);
        const list = Progress.allQuests().slice().sort((a, b) =>
            (b.done ? 1 : 0) - (a.done ? 1 : 0) || (b.have / b.target) - (a.have / a.target));
        let cards = '';
        for (const s of list) {
            const pct = Math.max(0, Math.min(100, Math.round(s.have / s.target * 100)));
            const bar = `<span class="pg-bar"><i style="width:${pct}%"></i><b>${s.have}/${s.target}</b></span>`;
            const head = `<span class="head"><span class="ico">${s.quest.icon}</span><h3>${s.text}</h3></span>`;
            if (s.done) {
                cards += `<button class="card q-card done" data-act="questclaim" data-id="${s.quest.id}">
                    ${head}${bar}
                    <span class="foot"><span class="pg-rew">+${s.xp} EP</span><span class="pg-take">Antippen: +${s.xp} EP</span></span>
                </button>`;
            } else {
                cards += `<div class="card q-card">
                    ${head}${bar}
                    <span class="foot"><span class="pg-rew">+${s.xp} EP</span></span>
                </div>`;
            }
        }
        el.innerHTML = `
            <div class="page-head">
                <button class="btn small gray" data-act="title">◀ Zurück</button>
                <h2>Quests</h2>
                ${UI._chips()}
            </div>
            <div class="page-body">
                <div class="pg-top">
                    <span class="pg-xp">⭐ ${Progress.xp} EP gesammelt</span>
                    <button class="btn small blue" data-act="path">🛤️ Zum Power-Pfad</button>
                </div>
                <div class="pg-sec">
                    <div class="pg-sec-head"><h3>🌟 Mega-Quest</h3>
                        <span class="pg-clock">🗓️ noch ${m.daysLeft} ${m.daysLeft === 1 ? 'Tag' : 'Tage'}</span></div>
                    <div class="cards mega-row">${this._megaCard(m)}</div>
                </div>
                <div class="pg-sec">
                    <div class="pg-sec-head"><h3>Heute</h3><span class="pg-clock">🕐 ${this._dailyCountdown()}</span></div>
                    <div class="cards">${today}</div>
                </div>
                <div class="pg-sec">
                    <div class="pg-sec-head"><h3>Dauerquests</h3></div>
                    <div class="cards">${cards}</div>
                </div>
            </div>`;
        UI.show('quests');
    },

    // ── Power-Pfad ──
    // Der Power-Pfad ist seit 9.13.0 der Saisonpass (drei Bahnen, Kauf, Saisonende, Titel):
    // der ganze Bildschirm steht in js/saison.js, hier ist nur der Weg hinein.
    renderPath() {
        if (typeof Saison !== 'undefined' && Saison.zeige) { Saison.zeige(); return; }
        UI.flashMessage('Der Saisonpass ist noch nicht da');
    },

    // ── Upgrade-Seite ──
    _heroEffect(h, lv) {
        if (h.hpPerLevel) {
            return `+${lv * h.hpPerLevel} Leben, +${Math.round(lv * h.dmgPerLevel * 100)} % Schaden`;
        }
        return `+${Math.round(lv * h.hpMulPerLevel * 100)} % Leben, +${Math.round(lv * h.dmgPerLevel * 100)} % Schaden`;
    },

    renderPower(flashId) {
        const el = UI.screens.power;
        let cards = '';
        for (const h of POWER_HEROES) {
            const lv = Progress.levels[h.id] || 0;
            const open = Progress.heroUnlocked(h.id);
            const cost = Progress.nextCost(h.id);
            const max = cost === null;
            const can = Progress.canUpgrade(h.id);
            let box = '';
            for (let i = 1; i <= POWER_MAX; i++) box += `<i class="${i <= lv ? 'on' : ''}"></i>`;
            const effect = lv ? this._heroEffect(h, lv) : (max ? 'keine Wirkung' : 'Ab der nächsten Stufe: ' + this._heroEffect(h, 1));
            const foot = !open
                ? `<span class="pg-lock">🔒 ${h.needs ? 'Erst mit dem Panda-Freund (Welt 47)' : 'Kommt ab Welt ' + (h.from + 1)}</span>`
                : (max
                    ? '<button class="btn small gold" disabled>MAX</button>'
                    : `<button class="btn small ${can ? 'green pulse' : 'gray'}" data-act="powerup" data-id="${h.id}" ${can ? '' : 'disabled'}>Upgrade · <span class="pp-orb"></span> ${cost}</button>`);
            cards += `<div class="card pg-hero${open ? '' : ' locked'}" data-id="${h.id}" style="--a:${h.id === 'mark' ? '#ffd23f' : (h.id === 'juri' ? '#3fa7ff' : (h.id === 'panda' ? '#b8e05a' : '#3ddc97'))}">
                <canvas class="pg-cv"></canvas>
                <span class="head"><span class="ico">${h.emoji}</span><h3>${h.name}</h3></span>
                <span class="pg-lab">Stufe ${lv}/${POWER_MAX}</span>
                <span class="pg-lvls">${box}</span>
                <p>${effect}</p>
                <span class="foot">${foot}</span>
            </div>`;
        }
        el.innerHTML = `
            <div class="page-head">
                <button class="btn small gray" data-act="title">◀ Zurück</button>
                <h2>Upgrades</h2>
                ${UI._chips()}
            </div>
            <div class="page-body">
                <div class="pg-heroes">${cards}</div>
                <p class="pg-note">Powerpunkte bekommst du aus der Tagesleiste, Glücksboxen und dem Power-Pfad.</p>
            </div>`;
        UI.show('power');
        const cvs = el.querySelectorAll('.pg-cv');
        requestAnimationFrame(() => {
            cvs.forEach((cv, i) => this._drawHero(cv, POWER_HEROES[i] ? POWER_HEROES[i].id : null));
            if (flashId) {
                const card = el.querySelector(`.pg-hero[data-id="${flashId}"]`);
                if (card) {
                    card.classList.add('flash');
                    setTimeout(() => card.classList.remove('flash'), 750);
                }
            }
        });
    },

    // Kleine ruhige Figur, scharf über devicePixelRatio, einmal gezeichnet (wie das Karussell der Startseite)
    _drawHero(cv, id, haut) {
        if (!cv || !id) return;
        const w = cv.clientWidth || 110;
        const h = cv.clientHeight || 100;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        cv.width = Math.max(1, Math.round(w * dpr));
        cv.height = Math.max(1, Math.round(h * dpr));
        const ctx = cv.getContext('2d');
        if (!ctx) return;
        ctx.clearRect(0, 0, cv.width, cv.height);
        let o = null;
        try {
            if (id === 'mark') o = new Player(0, 0);
            else if (id === 'juri') o = new Juri(0, 0);
            else if (id === 'croc' && typeof ShadowCrocodile !== 'undefined') o = new ShadowCrocodile(0, 0);
            else if (id === 'panda' && typeof PandaBuddy !== 'undefined') o = new PandaBuddy(0, 0);
        } catch (e) { return; }
        if (!o || !o.w || !o.h) return;
        const cam = { x: 0, y: 0, width: 100, height: 100, shakeX: 0, shakeY: 0, worldToScreen(x, y) { return { x, y }; } };
        const k = Math.min(w / (o.w + 18), h / (o.h + 18));
        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.translate(w / 2, h / 2);
        ctx.scale(k, k);
        o.x = -o.w / 2;
        o.y = -o.h / 2;
        if (id === 'mark') {
            o.facingAngle = Math.PI * 0.12;
            o.aimAngle = o.facingAngle;
        } else {
            o.faceX = 1;
            o.moving = false;
            o.target = null;
        }
        // Haut für dieses eine Bild anziehen (js/skins.js). Ohne das Wort haut = das, was die Figur gerade trägt.
        const SK = typeof Skins !== 'undefined' && Skins;
        const zeigen = SK && haut !== undefined;
        if (zeigen) SK.vorschauAn(id, haut);
        try {
            o.draw(ctx, cam);
        } catch (e) { /* Figur kam nicht klar: Platz bleibt leer */ }
        finally { if (zeigen) SK.vorschauZurueck(); }
        ctx.restore();
    },
};

UI.register({
    screens: { quests: 'page', path: 'page', power: 'page' },
    onClick: (act, btn, e) => UIProgress.onClick(act, btn, e),
    titleButtons: () => UIProgress.titleButtons(),
    worldsFooter: () => UIProgress.worldsFooter(),
});
