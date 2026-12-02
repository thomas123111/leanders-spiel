// ── Weltkarte: die Weltauswahl als echte, wischbare Landkarte (Version 9.15.0) ──
// „Spielen“ und jeder „Weltkarte“-Knopf zeigt diese Karte statt der alten Kartenreihe (js/ui.js renderWorlds).
// Form, Zeichenstil, Nadeln, Weg, Welt-Karte unten und der LOS-Knopf folgen dem angenommenen Entwurf
// weltkarte.html vom 01.12.2026.
// Jede normale Welt hat eine eigene Gegend von 300 px Breite, in der Reihenfolge 1, 2, 3 bis zur neuesten
// Tageswelt. Advents-Welten stehen nicht auf der Karte (NORMALE_WELTEN in js/data.js liefert die Plaetze).
// Stillstehendes wird je Gegend einmal in einen Zwischenspeicher gezeichnet, nur die Bewegung kommt je Bild
// neu dazu - und nur für die sichtbaren Gegenden plus je eine links und rechts.
//
// Aufbau einer Gegend (Schlüssel der Tabelle GEGEND):
//   h  [oben, unten]              Himmel-Farbverlauf
//   hu farbe                      Huegel hinter dem Boden
//   b  [hell, dunkel]             Boden-Farbverlauf
//   ak farbe                      Farbe der Bewegungsteilchen (Funken, Staub, …)
//   ma [[typ, dx, s?, farbe?], …] Wahrzeichen: dx = Abstand vom linken Rand, s = Groesse, Fuesse auf der Standlinie
//   be typ                        kleine Bewegung (nebel, rauch, schnee, regen, blubber, funken, sterne, laub, …)
//   qu [[dx, höhe], …]            Quellen fuer Rauch und Nebel (hoehe als Anteil der Hoehe)
//   em [[emoji, dx, höhe, größe], …]  schwebende Emojis (Bewegung)

const Weltkarte = (function () {
    const ZW = 300;             // Breite einer Gegend
    const PUFFER_MAX = 14;      // Gegenden, die im Zwischenspeicher bleiben
    const GRUND = 0.72;         // wo der Boden beginnt (Anteil der Hoehe)
    const STAND = 0.80;         // Standlinie der Wahrzeichen
    const SCHRIFT = 'Nunito, "Segoe UI", sans-serif';
    const EMOFON = '"Noto Color Emoji", "Segoe UI Emoji", sans-serif';

    let c = null;               // Ziel-Kontext der Zeichenhelfer: Puffer einer Gegend oder Leinwand
    let HH = 400;               // Hoehe der aktuellen Zeichenflaeche
    let TT = 0;                 // Zeit in Sekunden (fuers die Bewegung)

    // ── ganz kleine Zeichenhelfer (Masse in Pixeln, y von oben) ──
    function kreis(x, y, r) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
    function ell(x, y, a, b) { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, Math.PI * 2); c.fill(); }
    function dr(a1, a2, b1, b2, k1, k2) {
        c.beginPath(); c.moveTo(a1, a2); c.lineTo(b1, b2); c.lineTo(k1, k2); c.closePath(); c.fill();
    }
    function rek(x, y, w, h) { c.fillRect(x, y, w, h); }
    function rund(x, y, w, h, r) {
        c.beginPath(); c.moveTo(x + r, y);
        c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
        c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
    }
    function linie(x1, y1, x2, y2, col, breit) {
        c.strokeStyle = col; c.lineWidth = breit; c.lineCap = 'round';
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    }
    function emo(e, x, y, s, al) {
        c.globalAlpha = al === undefined ? 1 : al;
        c.font = Math.max(6, s) + 'px ' + EMOFON; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(e, x, y); c.globalAlpha = 1;
    }
    function txt(t, x, y, s, col) {
        c.fillStyle = col; c.font = '900 ' + s + 'px ' + SCHRIFT;
        c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y);
    }
    function zufall(keim) {
        let s = keim * 977 + 3 || 7;
        return () => (s = (s * 16807) % 2147483647) / 2147483647;
    }
    function klemm(v, a, b) { return v < a ? a : (v > b ? b : v); }

    // ── Farbwerkzeug ──
    function zerlegen(h) {
        const t = String(h || '#888888');
        if (t[0] !== '#') {                     // rgb(...) und rgba(...) - eigene misch()-Rueckgaben
            const z = t.match(/[\d.]+/g) || [];
            return [z[0] | 0, z[1] | 0, z[2] | 0];
        }
        let k = t.slice(1);
        if (k.length === 3) k = k[0] + k[0] + k[1] + k[1] + k[2] + k[2];
        const n = parseInt(k.slice(0, 6), 16) || 0;
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    function misch(a, b, anteil) {
        const x = zerlegen(a), y = zerlegen(b), k = klemm(anteil, 0, 1);
        return 'rgb(' + Math.round(x[0] + (y[0] - x[0]) * k) + ',' +
            Math.round(x[1] + (y[1] - x[1]) * k) + ',' + Math.round(x[2] + (y[2] - x[2]) * k) + ')';
    }
    function dunkler(h, anteil) { return misch(h, '#000000', anteil); }
    function heller(h, anteil) { return misch(h, '#ffffff', anteil); }
    function mitAlpha(h, a) {
        const x = zerlegen(h);
        return 'rgba(' + x[0] + ',' + x[1] + ',' + x[2] + ',' + a + ')';
    }

    // ── Hintergrund einer Gegend: Himmel, Huegel, Boden ──
    function malHimmel(d, x) {
        const g = c.createLinearGradient(0, 0, 0, HH);
        g.addColorStop(0, d.h[0]); g.addColorStop(1, d.h[1]);
        c.fillStyle = g; c.fillRect(x - 1, 0, ZW + 2, HH);
    }
    function malHuegel(x, farbe, hoehe, amp, r) {
        c.fillStyle = farbe; c.beginPath(); c.moveTo(x - 1, HH); c.lineTo(x - 1, hoehe);
        for (let i = 0; i <= 6; i++) c.quadraticCurveTo(x + i * 50 - 25, hoehe - amp * (0.5 + r()), x + i * 50, hoehe);
        c.lineTo(x + ZW + 1, HH); c.fill();
    }
    function malBoden(d, x) {
        const g = c.createLinearGradient(0, HH * GRUND, 0, HH);
        g.addColorStop(0, d.b[0]); g.addColorStop(1, d.b[1]);
        c.fillStyle = g; c.fillRect(x - 1, HH * GRUND, ZW + 2, HH * (1 - GRUND) + 2);
    }

    // ── Wahrzeichen ──
    // Jede Funktion malt mittig um x, die Fuesse stehen auf y, s = Groesse, col = Wunschfarbe.
    let HIMMEL = '#101024';     // Himmel der Gegend, die gerade gezeichnet wird ( fuer den Mond-Ausschnitt)

    const MAL = {
        mond(x, y, s, col) {
            const hy = y - HH * 0.58;
            c.fillStyle = col || '#f4f0c8'; kreis(x, hy, 26 * s);
            c.fillStyle = HIMMEL; c.beginPath(); c.arc(x + 13 * s, hy - 7 * s, 22 * s, 0, Math.PI * 2); c.fill();
        },
        sonne(x, y, s, col) {
            const hy = y - HH * 0.60;
            c.fillStyle = col || '#ffd86b'; kreis(x, hy, 24 * s);
            c.strokeStyle = col || '#ffd86b'; c.lineWidth = 4 * s;
            for (let i = 0; i < 8; i++) {
                const a = i * Math.PI / 4;
                c.beginPath();
                c.moveTo(x + Math.cos(a) * 32 * s, hy + Math.sin(a) * 32 * s);
                c.lineTo(x + Math.cos(a) * 44 * s, hy + Math.sin(a) * 44 * s);
                c.stroke();
            }
        },
        schloss(x, y, s, col) {
            const dach = col || '#120a22', turm = dunkler(dach, 0.18);
            c.fillStyle = turm; rek(x - 45 * s, y - 132 * s, 90 * s, 132 * s);
            for (const k of [[-58, 168], [-11, 148], [36, 178]]) {
                c.fillStyle = turm; rek(x + k[0] * s, y - k[1] * s, 22 * s, k[1] * s);
                c.fillStyle = dach;
                dr(x + (k[0] - 5) * s, y - k[1] * s, x + (k[0] + 27) * s, y - k[1] * s, x + (k[0] + 11) * s, y - (k[1] + 32) * s);
            }
            c.fillStyle = '#ffd86b';
            for (const k of [[-20, 82], [10, 66], [-6, 44]]) rek(x + k[0] * s, y - k[1] * s, 9 * s, 14 * s);
        },
        turm(x, y, s, col) {
            const dach = col || '#6b4a2a';
            c.fillStyle = dunkler(dach, 0.35); rek(x - 20 * s, y - 128 * s, 40 * s, 128 * s);
            c.fillStyle = dach; dr(x - 30 * s, y - 128 * s, x + 30 * s, y - 128 * s, x, y - 184 * s);
            c.fillStyle = '#ffd86b'; rek(x - 7 * s, y - 98 * s, 14 * s, 18 * s);
            rek(x - 7 * s, y - 62 * s, 14 * s, 18 * s);
        },
        festung(x, y, s, col) {
            const mauer = col || '#1a080e';
            c.fillStyle = mauer; rek(x - 62 * s, y - 116 * s, 124 * s, 116 * s);
            for (let i = 0; i < 6; i++) rek(x - 62 * s + i * 22 * s, y - 136 * s, 12 * s, 22 * s);
            c.fillStyle = dunkler(mauer, 0.45);
            rek(x - 96 * s, y - 148 * s, 30 * s, 148 * s); rek(x + 66 * s, y - 148 * s, 30 * s, 148 * s);
            c.fillStyle = heller(mauer, 0.4);
            dr(x - 96 * s, y - 148 * s, x - 66 * s, y - 148 * s, x - 81 * s, y - 182 * s);
            dr(x + 66 * s, y - 148 * s, x + 96 * s, y - 148 * s, x + 81 * s, y - 182 * s);
            c.fillStyle = '#ff5d73'; rek(x - 13 * s, y - 62 * s, 26 * s, 62 * s);
        },
        fabrik(x, y, s, col) {
            const wand = col || '#3a3230';
            c.fillStyle = wand;
            rek(x - 74 * s, y - 84 * s, 68 * s, 84 * s);
            rek(x - 8 * s, y - 112 * s, 82 * s, 112 * s);
            c.fillStyle = heller(wand, 0.16);
            for (let i = 0; i < 4; i++) dr(x - 8 * s + i * 41 * s, y - 112 * s, x + 14 * s + i * 41 * s, y - 112 * s, x + 27 * s + i * 41 * s, y - 132 * s);
            c.fillStyle = dunkler(wand, 0.35);
            for (const k of [-56, 14, 48]) rek(x + k * s, y - 172 * s, 16 * s, 62 * s);
            c.fillStyle = '#ffd86b';
            for (const k of [[-62, -28], [-36, -28], [-62, -56], [8, -44], [40, -44], [8, -76]]) rek(x + k[0] * s, y + k[1] * s, 12 * s, 15 * s);
        },
        zahnrad(x, y, s, col) {
            c.save(); c.translate(x, y - 42 * s); c.rotate(TT * (s > 1 ? 0.8 : -1.2));
            c.fillStyle = col || '#c9b08a';
            for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); rek(-5 * s, -36 * s, 10 * s, 13 * s); }
            kreis(0, 0, 27 * s);
            c.fillStyle = dunkler(col || '#c9b08a', 0.55); kreis(0, 0, 9 * s);
            c.restore();
        },
        pilz(x, y, s, col) {
            c.fillStyle = '#f3e3c3'; rek(x - 6 * s, y - 30 * s, 12 * s, 30 * s);
            c.fillStyle = col || '#ff5a4a';
            c.beginPath(); c.ellipse(x, y - 30 * s, 26 * s, 18 * s, 0, Math.PI, 0); c.fill();
            c.fillStyle = '#ffffff';
            kreis(x - 10 * s, y - 38 * s, 4 * s); kreis(x + 8 * s, y - 42 * s, 3 * s); kreis(x + 2 * s, y - 34 * s, 3 * s);
        },
        toterbaum(x, y, s, col) {
            c.strokeStyle = col || '#0d0718'; c.lineCap = 'round'; c.lineWidth = 7 * s;
            c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 70 * s);
            c.moveTo(x, y - 40 * s); c.lineTo(x - 24 * s, y - 66 * s);
            c.moveTo(x, y - 55 * s); c.lineTo(x + 22 * s, y - 80 * s); c.stroke();
        },
        baum(x, y, s, col) {
            const krone = col || '#3f7c34';
            c.fillStyle = dunkler(krone, 0.6); rek(x - 6 * s, y - 46 * s, 12 * s, 46 * s);
            c.fillStyle = krone;
            kreis(x, y - 64 * s, 26 * s); kreis(x - 20 * s, y - 52 * s, 18 * s); kreis(x + 21 * s, y - 54 * s, 19 * s);
            c.fillStyle = heller(krone, 0.24); kreis(x - 8 * s, y - 74 * s, 12 * s);
        },
        tanne(x, y, s, col) {
            const nadel = col || '#1f5a3a';
            c.fillStyle = dunkler(nadel, 0.55); rek(x - 5 * s, y - 22 * s, 10 * s, 22 * s);
            c.fillStyle = nadel;
            dr(x - 30 * s, y - 20 * s, x + 30 * s, y - 20 * s, x, y - 74 * s);
            dr(x - 24 * s, y - 54 * s, x + 24 * s, y - 54 * s, x, y - 100 * s);
            c.fillStyle = heller(nadel, 0.4); dr(x - 11 * s, y - 88 * s, x + 11 * s, y - 88 * s, x, y - 100 * s);
        },
        palme(x, y, s, col) {
            const blatt = col || '#2f8f4a';
            c.strokeStyle = '#7a5230'; c.lineWidth = 9 * s; c.lineCap = 'round';
            c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 10 * s, y - 60 * s, x + 22 * s, y - 104 * s); c.stroke();
            c.fillStyle = blatt;
            for (let i = 0; i < 5; i++) {
                const a = -Math.PI * 0.95 + i * 0.44;
                c.beginPath();
                c.ellipse(x + 22 * s + Math.cos(a) * 24 * s, y - 104 * s + Math.sin(a) * 14 * s, 28 * s, 8 * s, a, 0, Math.PI * 2);
                c.fill();
            }
            c.fillStyle = '#c98a4a'; kreis(x + 22 * s, y - 96 * s, 5 * s);
        },
        bambus(x, y, s, col) {
            const halm = col || '#7cc24a';
            for (const k of [-16, 2, 20]) {
                c.strokeStyle = misch(halm, '#000000', 0.06 + (k + 16) * 0.008); c.lineWidth = 8 * s; c.lineCap = 'round';
                c.beginPath(); c.moveTo(x + k * s, y); c.lineTo(x + k * s + 5 * s, y - (116 + k) * s); c.stroke();
                c.strokeStyle = dunkler(halm, 0.4); c.lineWidth = 3 * s;
                for (const ho of [0.32, 0.56, 0.8]) {
                    c.beginPath(); c.moveTo(x + k * s - 5 * s, y - 116 * s * ho); c.lineTo(x + k * s + 11 * s, y - 116 * s * ho); c.stroke();
                }
            }
            c.fillStyle = dunkler(halm, 0.22);
            for (const k of [[-34, 0.92], [36, 0.74]]) {
                c.beginPath(); c.ellipse(x + k[0] * s, y - 108 * s * k[1], 18 * s, 6 * s, -0.4, 0, Math.PI * 2); c.fill();
            }
        },
        kaktus(x, y, s, col) {
            const gruen = col || '#4a9a4a';
            c.fillStyle = gruen;
            rund(x - 12 * s, y - 112 * s, 24 * s, 112 * s, 12 * s); c.fill();
            rund(x - 44 * s, y - 76 * s, 20 * s, 46 * s, 10 * s); c.fill();
            rund(x + 24 * s, y - 94 * s, 20 * s, 60 * s, 10 * s); c.fill();
            rek(x - 44 * s, y - 42 * s, 32 * s, 12 * s); rek(x + 12 * s, y - 46 * s, 32 * s, 12 * s);
            c.fillStyle = heller(gruen, 0.3); rek(x - 6 * s, y - 102 * s, 5 * s, 92 * s);
            c.fillStyle = '#ff8ad8'; kreis(x, y - 116 * s, 6 * s);
        },
        felsen(x, y, s, col) {
            const g = col || '#6b6470';
            c.fillStyle = g;
            c.beginPath(); c.moveTo(x - 44 * s, y);
            c.lineTo(x - 30 * s, y - 40 * s); c.lineTo(x - 6 * s, y - 56 * s);
            c.lineTo(x + 22 * s, y - 44 * s); c.lineTo(x + 44 * s, y);
            c.closePath(); c.fill();
            c.fillStyle = heller(g, 0.2);
            dr(x - 30 * s, y - 40 * s, x - 6 * s, y - 56 * s, x - 14 * s, y - 18 * s);
        },
        berg(x, y, s, col) {
            const g = col || '#5a4a6a';
            dr(x - 84 * s, y, x + 84 * s, y, x, y - 168 * s);
            c.fillStyle = dunkler(g, 0.3); dr(x, y - 168 * s, x + 84 * s, y, x + 28 * s, y);
            c.fillStyle = '#f2f7ff'; dr(x - 28 * s, y - 116 * s, x + 28 * s, y - 116 * s, x, y - 168 * s);
        },
        vulkan(x, y, s, col) {
            const g = col || '#2a1410';
            dr(x - 124 * s, y, x + 124 * s, y, x, y - 200 * s);
            c.fillStyle = dunkler(g, 0.28); dr(x, y - 200 * s, x + 124 * s, y, x + 44 * s, y);
            c.fillStyle = '#ff6a2b'; dr(x - 19 * s, y - 188 * s, x + 19 * s, y - 188 * s, x, y - 204 * s);
            c.strokeStyle = '#ff8a2b'; c.lineWidth = 6 * s; c.lineCap = 'round';
            c.beginPath(); c.moveTo(x - 4 * s, y - 190 * s);
            c.quadraticCurveTo(x + 22 * s, y - 124 * s, x + 42 * s, y - 36 * s); c.stroke();
            c.beginPath(); c.moveTo(x + 2 * s, y - 190 * s);
            c.quadraticCurveTo(x - 18 * s, y - 116 * s, x - 32 * s, y - 46 * s); c.stroke();
        },
        eisberg(x, y, s, col) {
            const hell = col || '#ffffff';
            c.fillStyle = hell; dr(x - 62 * s, y, x + 62 * s, y, x - 8 * s, y - 148 * s);
            c.fillStyle = dunkler(hell, 0.13); dr(x - 8 * s, y - 148 * s, x + 62 * s, y, x + 16 * s, y);
        },
        iglu(x, y, s, col) {
            const wand = col || '#e8f6ff';
            c.fillStyle = wand; c.beginPath(); c.arc(x, y, 54 * s, Math.PI, 0); c.fill();
            c.strokeStyle = dunkler(wand, 0.18); c.lineWidth = 3 * s;
            for (const ho of [0.34, 0.66]) {
                c.beginPath(); c.moveTo(x - 50 * s, y - 54 * s * ho); c.lineTo(x + 50 * s, y - 54 * s * ho); c.stroke();
            }
            c.fillStyle = dunkler(wand, 0.45); c.beginPath(); c.arc(x, y, 20 * s, Math.PI, 0); c.fill();
        },
        pyramide(x, y, s, col) {
            const g = col || '#d8b06a';
            dr(x - 86 * s, y, x + 86 * s, y, x, y - 148 * s);
            c.fillStyle = dunkler(g, 0.26); dr(x, y - 148 * s, x + 86 * s, y, x + 24 * s, y);
            c.strokeStyle = dunkler(g, 0.16); c.lineWidth = 3 * s;
            for (let i = 1; i < 4; i++) {
                const k = i / 4;
                c.beginPath(); c.moveTo(x - 86 * s * (1 - k), y - 148 * s * k);
                c.lineTo(x + 86 * s * (1 - k), y - 148 * s * k); c.stroke();
            }
        },
        tempel(x, y, s, col) {
            const stein = col || '#e6d7b4';
            c.fillStyle = stein; rek(x - 66 * s, y - 22 * s, 132 * s, 22 * s);
            for (let i = 0; i < 5; i++) rek(x - 58 * s + i * 26 * s, y - 94 * s, 16 * s, 72 * s);
            c.fillStyle = dunkler(stein, 0.2); dr(x - 76 * s, y - 94 * s, x + 76 * s, y - 94 * s, x, y - 138 * s);
            c.fillStyle = dunkler(stein, 0.34); rek(x - 6 * s, y - 130 * s, 12 * s, 22 * s);
        },
        vase(x, y, s, col) {
            const ton = col || '#c9773a';
            c.fillStyle = ton;
            c.beginPath(); c.ellipse(x, y - 34 * s, 24 * s, 34 * s, 0, 0, Math.PI * 2); c.fill();
            rek(x - 10 * s, y - 78 * s, 20 * s, 16 * s);
            c.strokeStyle = ton; c.lineWidth = 5 * s;
            c.beginPath(); c.arc(x - 26 * s, y - 62 * s, 12 * s, -0.4, Math.PI * 0.9); c.stroke();
            c.beginPath(); c.arc(x + 26 * s, y - 62 * s, 12 * s, Math.PI * 0.1, Math.PI * 1.4); c.stroke();
            c.fillStyle = dunkler(ton, 0.4); rek(x - 20 * s, y - 44 * s, 40 * s, 5 * s);
        },
        grab(x, y, s, col) {
            const stein = col || '#5a5070';
            c.fillStyle = stein;
            c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 18 * s);
            c.arc(x + 9 * s, y - 18 * s, 9 * s, Math.PI, 0); c.lineTo(x + 18 * s, y); c.fill();
            c.fillStyle = dunkler(stein, 0.35);
            rek(x + 8 * s, y - 21 * s, 2 * s, 11 * s); rek(x + 5 * s, y - 18 * s, 8 * s, 2 * s);
        },
        knochen(x, y, s, col) {
            const bein = col || '#f3e3c3';
            c.fillStyle = bein;
            kreis(x, y - 46 * s, 26 * s); rek(x - 12 * s, y - 26 * s, 24 * s, 20 * s);
            c.fillStyle = '#2a1c22';
            kreis(x - 10 * s, y - 50 * s, 7 * s); kreis(x + 10 * s, y - 50 * s, 7 * s);
            rek(x - 3 * s, y - 40 * s, 6 * s, 9 * s);
            c.save(); c.translate(x + 44 * s, y - 12 * s); c.rotate(0.5);
            c.fillStyle = bein; rek(-22 * s, -5 * s, 44 * s, 10 * s);
            kreis(-22 * s, 0, 8 * s); kreis(22 * s, 0, 8 * s);
            c.restore();
        },
        steinputze(x, y, s, col) {
            const stein = col || '#b9c3d6';
            c.fillStyle = stein;
            rek(x - 54 * s, y - 108 * s, 22 * s, 108 * s);
            rek(x + 32 * s, y - 108 * s, 22 * s, 108 * s);
            rek(x - 60 * s, y - 132 * s, 120 * s, 24 * s);
            c.fillStyle = dunkler(stein, 0.24); rek(x - 60 * s, y - 116 * s, 120 * s, 8 * s);
        },
        kristall(x, y, s, col) {
            const k = col || '#b48cff';
            c.fillStyle = k;
            dr(x - 20 * s, y, x + 20 * s, y, x + 8 * s, y - 94 * s);
            dr(x - 20 * s, y, x - 8 * s, y - 94 * s, x - 28 * s, y - 58 * s);
            c.fillStyle = heller(k, 0.4); dr(x - 8 * s, y - 94 * s, x + 8 * s, y - 94 * s, x, y - 38 * s);
        },
        huette(x, y, s, col) {
            const wand = col || '#8a6a44';
            c.fillStyle = wand; rek(x - 44 * s, y - 64 * s, 88 * s, 64 * s);
            c.fillStyle = dunkler(wand, 0.4); dr(x - 58 * s, y - 64 * s, x + 58 * s, y - 64 * s, x, y - 118 * s);
            c.fillStyle = '#2a1c14'; rek(x - 14 * s, y - 44 * s, 28 * s, 44 * s);
            c.fillStyle = '#ffd86b'; rek(x + 22 * s, y - 48 * s, 16 * s, 16 * s);
        },
        windmuehle(x, y, s, col) {
            const turm = col || '#d8cdb6';
            c.fillStyle = turm; dr(x - 26 * s, y, x + 26 * s, y, x + 15 * s, y - 116 * s);
            c.fillStyle = dunkler(turm, 0.4); dr(x - 17 * s, y - 116 * s, x + 17 * s, y - 116 * s, x, y - 142 * s);
            c.save(); c.translate(x, y - 116 * s); c.rotate(TT * 1.1);
            c.fillStyle = '#f6f2e6';
            for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); rek(-4 * s, -6 * s, 72 * s, 12 * s); }
            c.restore();
            c.fillStyle = '#5a4a3a'; kreis(x, y - 116 * s, 7 * s);
        },
        regenbogen(x, y, s) {
            const fa = ['#ff5f5f', '#ffb02e', '#ffe74a', '#4fd46a', '#3d9bff', '#b45cff'];
            c.lineWidth = 9 * s; c.lineCap = 'butt';
            for (let i = 0; i < fa.length; i++) {
                c.strokeStyle = fa[i];
                c.beginPath(); c.arc(x, y, (152 - i * 9) * s, Math.PI, Math.PI * 2); c.stroke();
            }
        },
    };

    // ── weitere Wahrzeichen ──
    MAL.leuchtturm = function (x, y, s, col) {
        c.fillStyle = col || '#e8e2d4';
        dr(x - 26 * s, y, x + 26 * s, y, x + 15 * s, y - 148 * s);
        c.fillStyle = '#d8434a';
        for (const ho of [0.3, 0.62]) rek(x - 24 * s, y - 148 * s * ho, 48 * s, 18 * s);
        c.fillStyle = '#ffd86b'; rek(x - 16 * s, y - 174 * s, 32 * s, 26 * s);
        c.fillStyle = '#3a3a44'; dr(x - 22 * s, y - 174 * s, x + 22 * s, y - 174 * s, x, y - 196 * s);
    };
    MAL.wolke = function (x, y, s, col) {
        c.fillStyle = col || '#ffffff';
        kreis(x - 26 * s, y, 20 * s); kreis(x, y - 12 * s, 26 * s); kreis(x + 26 * s, y, 20 * s);
        rek(x - 40 * s, y - 6 * s, 80 * s, 20 * s);
    };
    MAL.stern = function (x, y, s, col) {
        c.fillStyle = col || '#ffe74a';
        c.beginPath();
        for (let i = 0; i < 10; i++) {
            const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 16 * s : 38 * s;
            const px = x + Math.cos(a) * r, py = y - HH * 0.42 + Math.sin(a) * r;
            if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
        c.closePath(); c.fill();
    };
    MAL.planet = function (x, y, s, col) {
        const hy = y - HH * 0.5;
        c.fillStyle = col || '#ffb02e'; kreis(x, hy, 34 * s);
        c.fillStyle = dunkler(col || '#ffb02e', 0.3);
        c.beginPath(); c.ellipse(x + 8 * s, hy + 6 * s, 26 * s, 9 * s, 0.3, 0, Math.PI * 2); c.fill();
        c.strokeStyle = heller(col || '#ffb02e', 0.5); c.lineWidth = 6 * s;
        c.beginPath(); c.ellipse(x, hy, 56 * s, 15 * s, -0.28, 0, Math.PI * 2); c.stroke();
    };
    MAL.portal = function (x, y, s, col) {
        const k = col || '#b36bff';
        c.fillStyle = dunkler(k, 0.55);
        c.beginPath(); c.ellipse(x, y - 78 * s, 54 * s, 82 * s, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = mitAlpha(k, 0.75);
        c.beginPath(); c.ellipse(x, y - 78 * s, 40 * s, 66 * s, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = mitAlpha(heller(k, 0.6), 0.7);
        c.beginPath(); c.ellipse(x, y - 78 * s, 20 * s, 40 * s, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#000000';
        c.beginPath(); c.ellipse(x, y - 78 * s, 8 * s, 22 * s, 0, 0, Math.PI * 2); c.fill();
    };
    MAL.torbogen = function (x, y, s, col) {
        const pfeiler = col || '#d8cdb6';
        c.fillStyle = pfeiler;
        rek(x - 58 * s, y - 118 * s, 24 * s, 118 * s);
        rek(x + 34 * s, y - 118 * s, 24 * s, 118 * s);
        rek(x - 64 * s, y - 142 * s, 128 * s, 24 * s);
        c.fillStyle = dunkler(pfeiler, 0.35); rek(x - 64 * s, y - 126 * s, 128 * s, 8 * s);
        c.fillStyle = dunkler(pfeiler, 0.55);
        c.beginPath(); c.arc(x, y - 40 * s, 34 * s, Math.PI, 0); c.fill(); rek(x - 34 * s, y - 40 * s, 68 * s, 40 * s);
    };
    MAL.teich = function (x, y, s, col) {
        c.fillStyle = col || '#4a6a4a'; ell(x, y - 6 * s, 96 * s, 20 * s);
        c.fillStyle = heller(col || '#4a6a4a', 0.4); ell(x - 20 * s, y - 10 * s, 40 * s, 5 * s);
    };
    MAL.schilf = function (x, y, s, col) {
        const halm = col || '#5a6a2a';
        for (const k of [-26, -8, 8, 26]) {
            c.strokeStyle = halm; c.lineWidth = 3 * s; c.lineCap = 'round';
            c.beginPath(); c.moveTo(x + k * s, y); c.quadraticCurveTo(x + k * s + 5 * s, y - 28 * s, x + k * s + 2 * s, y - 48 * s); c.stroke();
            c.fillStyle = dunkler(halm, 0.35);
            c.beginPath(); c.ellipse(x + k * s + 2 * s, y - 52 * s, 4 * s, 10 * s, 0, 0, Math.PI * 2); c.fill();
        }
    };
    MAL.schleimpfuetze = function (x, y, s, col) {
        const k = col || '#5fe06b';
        c.fillStyle = k; ell(x, y - 6 * s, 62 * s, 18 * s);
        c.fillStyle = heller(k, 0.45); ell(x - 16 * s, y - 11 * s, 26 * s, 6 * s);
    };
    MAL.lava = function (x, y, s, col) {
        const k = col || '#ff6a2b';
        c.fillStyle = k; ell(x, y - 5 * s, 56 * s, 12 * s);
        c.fillStyle = heller(k, 0.5); ell(x - 14 * s, y - 8 * s, 22 * s, 4 * s);
    };
    MAL.krater = function (x, y, s, col) {
        const rand = col || '#4a6a5a';
        c.fillStyle = rand; ell(x, y - 6 * s, 74 * s, 22 * s);
        c.fillStyle = dunkler(rand, 0.5); ell(x, y - 10 * s, 54 * s, 14 * s);
        c.fillStyle = heller(rand, 0.35); ell(x - 18 * s, y - 14 * s, 20 * s, 4 * s);
    };
    MAL.obstkorb = function (x, y, s, col) {
        c.fillStyle = '#8a6a44';
        dr(x - 40 * s, y - 44 * s, x + 40 * s, y - 44 * s, x + 30 * s, y); dr(x - 30 * s, y, x - 40 * s, y - 44 * s, x + 30 * s, y);
        c.fillStyle = dunkler('#8a6a44', 0.3); rek(x - 38 * s, y - 46 * s, 76 * s, 8 * s);
        c.fillStyle = col || '#ff4a5a';
        kreis(x - 14 * s, y - 54 * s, 14 * s); kreis(x + 12 * s, y - 56 * s, 15 * s); kreis(x + 0 * s, y - 70 * s, 13 * s);
        c.fillStyle = '#3f7c34'; rek(x + 0 * s, y - 88 * s, 4 * s, 10 * s);
    };
    MAL.pixelhaus = function (x, y, s, col) {
        const k = col || '#4c9bff';
        const stufen = [[-56, 96, 40], [-16, 140, 36], [20, 72, 36]];
        for (const b of stufen) {
            c.fillStyle = k; rek(x + b[0] * s, y - b[1] * s, b[2] * s, b[1] * s);
            c.fillStyle = dunkler(k, 0.4);
            for (let zeile = 0; zeile < 3; zeile++) {
                for (let spalte = 0; spalte < 3; spalte++) {
                    if ((zeile + spalte) % 2) rek(x + (b[0] + 6 + spalte * 11) * s, y - (b[1] - 12 - zeile * 14) * s, 8 * s, 10 * s);
                }
            }
        }
    };
    MAL.pixelherz = function (x, y, s, col) {
        c.fillStyle = col || '#ff4a6a';
        const q = 9 * s;
        const felder = [[1, 0], [2, 0], [4, 0], [5, 0], [0, 1], [3, 1], [6, 1], [0, 2], [6, 2], [1, 3], [2, 3], [4, 3], [5, 3], [2, 4], [4, 4], [3, 5]];
        for (const f of felder) rek(x - 3.5 * q + f[0] * q, y - 6 * q + f[1] * q, q, q);
    };
    MAL.farn = function (x, y, s, col) {
        const k = col || '#3f9c45';
        c.strokeStyle = dunkler(k, 0.3); c.lineWidth = 4 * s; c.lineCap = 'round';
        for (const a of [-0.7, -0.25, 0.25, 0.7]) {
            c.beginPath(); c.moveTo(x, y);
            c.quadraticCurveTo(x + Math.sin(a) * 40 * s, y - 60 * s, x + Math.sin(a) * 66 * s, y - 84 * s); c.stroke();
        }
        c.fillStyle = k;
        for (const a of [-0.7, -0.25, 0.25, 0.7]) {
            c.beginPath();
            c.ellipse(x + Math.sin(a) * 66 * s, y - 88 * s, 20 * s, 7 * s, a, 0, Math.PI * 2); c.fill();
        }
    };
    MAL.eier = function (x, y, s, col) {
        const schale = col || '#efe0c0';
        for (const k of [[-30, 0.82], [2, 1], [32, 0.78]]) {
            c.fillStyle = misch(schale, '#ffffff', k[1] * 0.18);
            c.beginPath(); c.ellipse(x + k[0] * s, y - 26 * s * k[1], 20 * s * k[1], 28 * s * k[1], 0, 0, Math.PI * 2); c.fill();
        }
        c.fillStyle = dunkler(schale, 0.22);
        for (const k of [[-30, 0.82], [2, 1]]) {
            c.beginPath(); c.ellipse(x + k[0] * s - 6 * s, y - 34 * s * k[1], 6 * s, 9 * s, 0.4, 0, Math.PI * 2); c.fill();
        }
    };
    MAL.augen = function (x, y, s, col) {
        c.fillStyle = col || '#ffe74a';
        kreis(x - 16 * s, y - 14 * s, 7 * s); kreis(x + 16 * s, y - 14 * s, 7 * s);
        c.fillStyle = '#1a1008';
        rek(x - 18 * s, y - 18 * s, 4 * s, 8 * s); rek(x + 14 * s, y - 18 * s, 4 * s, 8 * s);
    };
    MAL.kran = function (x, y, s, col) {
        const k = col || '#ffb02e';
        c.fillStyle = k; rek(x - 7 * s, y - 150 * s, 14 * s, 150 * s);
        rek(x - 10 * s, y - 160 * s, 110 * s, 12 * s);
        c.fillStyle = dunkler(k, 0.4); rek(x - 40 * s, y - 18 * s, 60 * s, 18 * s);
        linie(x + 92 * s, y - 148 * s, x + 92 * s, y - 90 * s, '#3a3a44', 3 * s);
        c.fillStyle = '#5a5a66'; rek(x + 80 * s, y - 90 * s, 26 * s, 22 * s);
    };
    MAL.hoehle = function (x, y, s, col) {
        const fels = col || '#6a5a52';
        c.fillStyle = fels;
        c.beginPath(); c.moveTo(x - 90 * s, y);
        c.quadraticCurveTo(x - 70 * s, y - 150 * s, x, y - 156 * s);
        c.quadraticCurveTo(x + 70 * s, y - 150 * s, x + 90 * s, y); c.closePath(); c.fill();
        c.fillStyle = '#0d0a12';
        c.beginPath(); c.moveTo(x - 48 * s, y);
        c.quadraticCurveTo(x - 42 * s, y - 86 * s, x, y - 92 * s);
        c.quadraticCurveTo(x + 42 * s, y - 86 * s, x + 48 * s, y); c.closePath(); c.fill();
        c.fillStyle = dunkler(fels, 0.3);
        dr(x - 20 * s, y - 156 * s, x + 26 * s, y - 150 * s, x + 4 * s, y - 120 * s);
    };
    MAL.stalaktiten = function (x, y, s, col) {
        const fels = col || '#6a5a62';
        c.fillStyle = fels;
        const zen = [[-70, 54], [-40, 88], [-8, 44], [24, 76], [58, 50]];
        rek(x - 84 * s, y - 168 * s, 168 * s, 22 * s);
        for (const k of zen) dr(x + (k[0] - 14) * s, y - 150 * s, x + (k[0] + 14) * s, y - 150 * s, x + k[0] * s, y - 150 * s + k[1] * s);
    };
    MAL.karren = function (x, y, s, col) {
        const holz = col || '#8a6a44';
        c.fillStyle = holz; dr(x - 40 * s, y - 46 * s, x + 40 * s, y - 46 * s, x + 30 * s, y - 14 * s); dr(x - 30 * s, y - 14 * s, x - 40 * s, y - 46 * s, x + 30 * s, y - 14 * s);
        c.fillStyle = dunkler(holz, 0.35); rek(x - 42 * s, y - 50 * s, 84 * s, 8 * s);
        c.fillStyle = '#5a5a66'; kreis(x - 18 * s, y - 12 * s, 13 * s); kreis(x + 20 * s, y - 12 * s, 13 * s);
        c.fillStyle = '#3a3a44'; kreis(x - 18 * s, y - 12 * s, 5 * s); kreis(x + 20 * s, y - 12 * s, 5 * s);
        c.fillStyle = col || '#b9c3d6'; ell(x, y - 54 * s, 26 * s, 10 * s);
    };
    MAL.ranken = function (x, y, s, col) {
        const k = col || '#3f8a3a';
        c.strokeStyle = dunkler(k, 0.25); c.lineWidth = 5 * s; c.lineCap = 'round';
        for (const dx of [-26, 6, 30]) {
            c.beginPath(); c.moveTo(x + dx * s, 0);
            c.bezierCurveTo(x + dx * s + 18 * s, HH * 0.2, x + dx * s - 18 * s, HH * 0.4, x + dx * s + 6 * s, y - 90 * s); c.stroke();
        }
        c.fillStyle = k;
        for (const dx of [-26, 6, 30]) {
            for (const ho of [0.16, 0.34, 0.52]) {
                c.beginPath(); c.ellipse(x + dx * s + 8 * s, HH * ho, 12 * s, 6 * s, 0.5, 0, Math.PI * 2); c.fill();
            }
        }
    };
    MAL.seerose = function (x, y, s, col) {
        c.fillStyle = col || '#3f9c45';
        c.beginPath(); c.ellipse(x, y - 6 * s, 34 * s, 12 * s, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = dunkler(col || '#3f9c45', 0.35);
        dr(x, y - 6 * s, x + 30 * s, y - 12 * s, x + 30 * s, y);
        c.fillStyle = '#ff8ad8';
        for (let i = 0; i < 6; i++) {
            const a = i * Math.PI / 3;
            c.beginPath(); c.ellipse(x + Math.cos(a) * 8 * s, y - 14 * s + Math.sin(a) * 4 * s, 8 * s, 5 * s, a, 0, Math.PI * 2); c.fill();
        }
        c.fillStyle = '#ffe74a'; kreis(x, y - 14 * s, 4 * s);
    };
    MAL.bau = function (x, y, s, col) {
        c.fillStyle = dunkler(col || '#8a6a4a', 0.55);
        c.beginPath(); c.ellipse(x, y - 4 * s, 44 * s, 26 * s, 0, Math.PI, 0); c.fill();
        c.fillStyle = '#100a14';
        c.beginPath(); c.ellipse(x, y - 4 * s, 26 * s, 17 * s, 0, Math.PI, 0); c.fill();
        c.fillStyle = heller(col || '#8a6a4a', 0.3);
        for (const k of [[-30, -16], [22, -22], [-4, -30]]) ell(x + k[0] * s, y + k[1] * s, 9 * s, 4 * s);
    };
    MAL.karotte = function (x, y, s, col) {
        c.fillStyle = col || '#ff8a2b';
        dr(x - 12 * s, y - 40 * s, x + 12 * s, y - 40 * s, x, y);
        c.fillStyle = '#3f9c45';
        for (const a of [-0.6, 0, 0.6]) {
            c.beginPath();
            c.ellipse(x + Math.sin(a) * 12 * s, y - 50 * s, 6 * s, 14 * s, a, 0, Math.PI * 2); c.fill();
        }
    };
    MAL.stachel = function (x, y, s, col) {
        const k = col || '#c8a06a';
        c.fillStyle = dunkler(k, 0.4); ell(x, y - 22 * s, 40 * s, 24 * s);
        c.fillStyle = '#efe6d4';
        for (let i = 0; i < 11; i++) {
            const a = Math.PI + i * Math.PI / 10;
            dr(x + Math.cos(a) * 34 * s, y - 22 * s + Math.sin(a) * 20 * s,
                x + Math.cos(a + 0.2) * 34 * s, y - 22 * s + Math.sin(a + 0.2) * 20 * s,
                x + Math.cos(a + 0.1) * 62 * s, y - 22 * s + Math.sin(a + 0.1) * 44 * s);
        }
        c.fillStyle = heller(k, 0.3); ell(x, y - 22 * s, 26 * s, 14 * s);
    };
    MAL.feder = function (x, y, s, col) {
        const k = col || '#2fc0d8';
        c.save(); c.translate(x, y - 60 * s); c.rotate(-0.3);
        c.fillStyle = dunkler(k, 0.5); ell(0, 0, 16 * s, 62 * s);
        c.fillStyle = k; ell(0, -6 * s, 10 * s, 52 * s);
        c.fillStyle = '#1b6a8a'; kreis(0, -44 * s, 12 * s);
        c.fillStyle = '#3fd8e8'; kreis(0, -44 * s, 6 * s);
        c.restore();
    };
    MAL.nest = function (x, y, s, col) {
        const reisig = col || '#8a6a44';
        c.fillStyle = dunkler(reisig, 0.3); ell(x, y - 16 * s, 52 * s, 22 * s);
        c.fillStyle = reisig; ell(x, y - 24 * s, 44 * s, 18 * s);
        c.fillStyle = '#1d1420'; ell(x, y - 26 * s, 32 * s, 12 * s);
        c.fillStyle = '#e8e2d0';
        kreis(x - 12 * s, y - 30 * s, 11 * s); kreis(x + 10 * s, y - 32 * s, 12 * s);
    };

    // ── dritte Gruppe Wahrzeichen ──
    MAL.zelt = function (x, y, s, col) {
        const tuch = col || '#ff5a6e';
        for (let i = 0; i < 6; i++) {
            c.fillStyle = i % 2 ? '#f6f0e2' : tuch;
            c.beginPath(); c.moveTo(x - 72 * s + i * 24 * s, y - 88 * s);
            c.lineTo(x - 72 * s + (i + 1) * 24 * s, y - 88 * s);
            c.lineTo(x, y - 156 * s); c.closePath(); c.fill();
        }
        for (let i = 0; i < 6; i++) {
            c.fillStyle = i % 2 ? tuch : '#f6f0e2';
            rek(x - 72 * s + i * 24 * s, y - 88 * s, 24 * s, 88 * s);
        }
        c.fillStyle = '#2a1c2a';
        c.beginPath(); c.moveTo(x - 20 * s, y); c.quadraticCurveTo(x, y - 66 * s, x + 20 * s, y); c.closePath(); c.fill();
        linie(x, y - 156 * s, x, y - 182 * s, '#ffd23f', 4 * s);
        c.fillStyle = '#ffd23f'; dr(x, y - 182 * s, x + 24 * s, y - 174 * s, x, y - 166 * s);
    };
    MAL.luftballon = function (x, y, s, col) {
        const hy = y - 148 * s + Math.sin(TT * 0.9 + x * 0.01) * 10 * s;
        c.fillStyle = col || '#ff5a6e';
        c.beginPath(); c.ellipse(x, hy, 34 * s, 40 * s, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#f6f0e2';
        c.beginPath(); c.ellipse(x, hy, 12 * s, 40 * s, 0, 0, Math.PI * 2); c.fill();
        linie(x - 12 * s, hy + 36 * s, x - 8 * s, hy + 56 * s, '#5a4a3a', 3 * s);
        linie(x + 12 * s, hy + 36 * s, x + 8 * s, hy + 56 * s, '#5a4a3a', 3 * s);
        c.fillStyle = '#8a6a44'; rek(x - 11 * s, hy + 54 * s, 22 * s, 15 * s);
    };
    MAL.ufo = function (x, y, s, col) {
        const hy = y - 118 * s + Math.sin(TT * 1.4) * 6 * s;
        const k = col || '#9a7bd8';
        c.fillStyle = mitAlpha('#8ff0ff', 0.2);
        dr(x - 32 * s, hy, x + 32 * s, hy, x + 56 * s, y); dr(x - 56 * s, y, x - 32 * s, hy, x + 32 * s, hy);
        c.fillStyle = k;
        c.beginPath(); c.ellipse(x, hy, 54 * s, 18 * s, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = heller(k, 0.45);
        c.beginPath(); c.ellipse(x, hy - 12 * s, 24 * s, 18 * s, 0, Math.PI, Math.PI * 2); c.fill();
        c.fillStyle = '#ffe74a';
        for (const k2 of [-30, 0, 30]) kreis(x + k2 * s, hy + 4 * s, 5 * s);
    };
    MAL.fusballtor = function (x, y, s, col) {
        c.strokeStyle = col || '#f6f0e2'; c.lineWidth = 7 * s; c.lineJoin = 'round';
        c.beginPath(); c.moveTo(x - 54 * s, y); c.lineTo(x - 54 * s, y - 72 * s);
        c.lineTo(x + 54 * s, y - 72 * s); c.lineTo(x + 54 * s, y); c.stroke();
        c.strokeStyle = mitAlpha('#ffffff', 0.45); c.lineWidth = 2 * s;
        for (let i = 1; i < 6; i++) {
            c.beginPath(); c.moveTo(x - 54 * s + i * 18 * s, y); c.lineTo(x - 54 * s + i * 18 * s, y - 72 * s); c.stroke();
            c.beginPath(); c.moveTo(x - 54 * s, y - i * 12 * s); c.lineTo(x + 54 * s, y - i * 12 * s); c.stroke();
        }
    };
    MAL.flutlicht = function (x, y, s, col) {
        c.fillStyle = col || '#8a90a0'; rek(x - 5 * s, y - 148 * s, 10 * s, 148 * s);
        c.fillStyle = '#3a3f4a'; rek(x - 34 * s, y - 174 * s, 68 * s, 28 * s);
        c.fillStyle = '#fff6c8';
        for (const k of [-24, -8, 8, 24]) rek(x + k * s - 3 * s, y - 170 * s, 8 * s, 20 * s);
        c.fillStyle = mitAlpha('#fff6c8', 0.16);
        dr(x - 34 * s, y - 146 * s, x + 34 * s, y - 146 * s, x + 84 * s, y);
        dr(x - 84 * s, y, x - 34 * s, y - 146 * s, x + 34 * s, y - 146 * s);
    };
    MAL.schrott = function (x, y, s, col) {
        const metall = col || '#9aa2ad';
        c.fillStyle = dunkler(metall, 0.4);
        dr(x - 74 * s, y, x + 74 * s, y, x + 30 * s, y - 58 * s);
        c.fillStyle = metall; rek(x - 48 * s, y - 42 * s, 58 * s, 30 * s);
        c.fillStyle = '#c9573a'; rek(x - 6 * s, y - 64 * s, 54 * s, 40 * s);
        c.fillStyle = '#2a2a30'; kreis(x + 34 * s, y - 14 * s, 18 * s); kreis(x - 36 * s, y - 12 * s, 14 * s);
        c.fillStyle = '#6a6a72'; kreis(x + 34 * s, y - 14 * s, 7 * s); kreis(x - 36 * s, y - 12 * s, 5 * s);
    };
    MAL.zaun = function (x, y, s, col) {
        const holz = col || '#8a6a44';
        c.fillStyle = holz;
        for (let i = 0; i < 4; i++) rek(x - 45 * s + i * 26 * s, y - 44 * s, 10 * s, 44 * s);
        rek(x - 50 * s, y - 36 * s, 104 * s, 7 * s); rek(x - 50 * s, y - 16 * s, 104 * s, 7 * s);
    };
    MAL.kuerbis = function (x, y, s, col) {
        const k = col || '#ff8a1f';
        c.fillStyle = dunkler(k, 0.25);
        for (const q of [-16, 16]) { c.beginPath(); c.ellipse(x + q * s, y - 26 * s, 18 * s, 26 * s, 0, 0, Math.PI * 2); c.fill(); }
        c.fillStyle = k;
        c.beginPath(); c.ellipse(x, y - 28 * s, 24 * s, 30 * s, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#3f7c34'; c.lineWidth = 5 * s; c.lineCap = 'round';
        c.beginPath(); c.moveTo(x, y - 56 * s); c.quadraticCurveTo(x + 14 * s, y - 70 * s, x + 6 * s, y - 78 * s); c.stroke();
        c.fillStyle = '#2a1408';
        dr(x - 13 * s, y - 40 * s, x - 4 * s, y - 30 * s, x - 15 * s, y - 30 * s);
        dr(x + 13 * s, y - 40 * s, x + 15 * s, y - 30 * s, x + 4 * s, y - 30 * s);
        rek(x - 12 * s, y - 22 * s, 24 * s, 5 * s);
    };
    MAL.blume = function (x, y, s, col) {
        const b = col || '#ff8ad8';
        linie(x, y, x, y - 34 * s, '#3f8a3a', 4 * s);
        c.fillStyle = dunkler(b, 0.25);
        c.beginPath(); c.ellipse(x + 12 * s, y - 20 * s, 12 * s, 6 * s, 0.4, 0, Math.PI * 2); c.fill();
        c.fillStyle = b;
        for (let i = 0; i < 5; i++) {
            const a = i * Math.PI * 2 / 5;
            kreis(x + Math.cos(a) * 11 * s, y - 36 * s + Math.sin(a) * 11 * s, 8 * s);
        }
        c.fillStyle = '#ffe74a'; kreis(x, y - 36 * s, 7 * s);
    };
    MAL.haus = function (x, y, s, col) {
        const wand = col || '#c8b8a0';
        c.fillStyle = wand; rek(x - 56 * s, y - 82 * s, 112 * s, 82 * s);
        c.fillStyle = dunkler(wand, 0.45); dr(x - 68 * s, y - 82 * s, x + 68 * s, y - 82 * s, x, y - 136 * s);
        c.fillStyle = '#ffd86b';
        for (const k of [[-40, -58], [-9, -58], [22, -58], [-40, -28], [22, -28]]) rek(x + k[0] * s, y + k[1] * s, 18 * s, 22 * s);
        c.fillStyle = dunkler(wand, 0.6); rek(x - 11 * s, y - 38 * s, 22 * s, 38 * s);
        c.fillStyle = dunkler(wand, 0.3); rek(x + 30 * s, y - 152 * s, 16 * s, 64 * s);
    };
    MAL.heuballen = function (x, y, s, col) {
        const k = col || '#d8b25a';
        c.fillStyle = k;
        c.beginPath(); c.ellipse(x, y - 22 * s, 34 * s, 22 * s, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = dunkler(k, 0.3); c.lineWidth = 3 * s;
        c.beginPath(); c.ellipse(x, y - 22 * s, 20 * s, 13 * s, 0, 0, Math.PI * 2); c.stroke();
    };
    MAL.kessel = function (x, y, s, col) {
        const eisen = col || '#2f2b38';
        c.fillStyle = eisen;
        c.beginPath(); c.ellipse(x, y - 34 * s, 40 * s, 32 * s, 0, 0, Math.PI); c.fill();
        c.beginPath(); c.ellipse(x, y - 64 * s, 40 * s, 12 * s, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#6fe07a';
        c.beginPath(); c.ellipse(x, y - 64 * s, 31 * s, 8 * s, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = eisen; c.lineWidth = 5 * s;
        c.beginPath(); c.arc(x, y - 40 * s, 46 * s, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
        for (const k of [-18, 18]) linie(x + k * s, y - 8 * s, x + k * 1.6 * s, y, '#2a2a30', 6 * s);
    };
    MAL.hut = function (x, y, s, col) {
        const stoff = col || '#5a2f8a';
        c.fillStyle = stoff;
        c.beginPath(); c.ellipse(x, y - 18 * s, 62 * s, 16 * s, 0, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.moveTo(x - 30 * s, y - 22 * s);
        c.quadraticCurveTo(x - 6 * s, y - 116 * s, x + 34 * s, y - 134 * s);
        c.quadraticCurveTo(x + 16 * s, y - 88 * s, x + 30 * s, y - 22 * s); c.closePath(); c.fill();
        c.fillStyle = '#ffd23f'; rek(x - 24 * s, y - 44 * s, 52 * s, 14 * s);
        c.fillStyle = '#ffe74a'; kreis(x + 34 * s, y - 134 * s, 8 * s);
    };
    MAL.uhr = function (x, y, s, col) {
        const gehaeuse = col || '#c9a25a';
        c.fillStyle = gehaeuse;
        rek(x - 46 * s, y - 58 * s, 92 * s, 58 * s);
        c.beginPath(); c.arc(x, y - 58 * s, 46 * s, Math.PI, 0); c.fill();
        c.fillStyle = '#f6f0dc';
        c.beginPath(); c.arc(x, y - 64 * s, 34 * s, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#3a2a1a'; c.lineWidth = 4 * s; c.lineCap = 'round';
        c.save(); c.translate(x, y - 64 * s); c.rotate(TT * 0.7);
        c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -24 * s); c.stroke(); c.restore();
        c.save(); c.translate(x, y - 64 * s); c.rotate(-TT * 0.12);
        c.beginPath(); c.moveTo(0, 0); c.lineTo(16 * s, 0); c.stroke(); c.restore();
        c.fillStyle = '#3a2a1a'; kreis(x, y - 64 * s, 4 * s);
    };
    MAL.stundenglas = function (x, y, s, col) {
        const holz = col || '#8a6a44';
        c.fillStyle = holz;
        rek(x - 34 * s, y - 116 * s, 68 * s, 12 * s); rek(x - 34 * s, y - 4 * s, 68 * s, 12 * s);
        c.fillStyle = mitAlpha('#9fd8ff', 0.5);
        dr(x - 26 * s, y - 104 * s, x + 26 * s, y - 104 * s, x + 3 * s, y - 60 * s);
        dr(x - 26 * s, y - 16 * s, x + 26 * s, y - 16 * s, x + 3 * s, y - 58 * s);
        c.fillStyle = '#e8c27a';
        const fuell = 0.45 + 0.35 * Math.sin(TT * 0.7);
        dr(x - 24 * s * fuell, y - 104 * s + 22 * s * fuell, x + 24 * s * fuell, y - 104 * s + 22 * s * fuell, x, y - 72 * s);
        c.beginPath(); c.moveTo(x - 22 * s, y - 16 * s); c.lineTo(x + 22 * s, y - 16 * s);
        c.quadraticCurveTo(x, y - 44 * s, x - 22 * s, y - 16 * s); c.fill();
    };
    MAL.rohrleitung = function (x, y, s, col) {
        const metall = col || '#7a8290';
        c.fillStyle = metall; rek(x - 82 * s, y - 68 * s, 164 * s, 26 * s);
        c.fillStyle = dunkler(metall, 0.3);
        for (const k of [-52, 4, 58]) rek(x + k * s - 6 * s, y - 72 * s, 12 * s, 34 * s);
        c.fillStyle = metall;
        c.beginPath(); c.arc(x + 64 * s, y - 26 * s, 26 * s, Math.PI * 0.5, Math.PI * 1.5); c.fill();
        c.fillStyle = dunkler(metall, 0.6);
        c.beginPath(); c.arc(x + 64 * s, y - 26 * s, 15 * s, Math.PI * 0.5, Math.PI * 1.5); c.fill();
        c.fillStyle = '#6fe0d0'; rek(x - 82 * s, y - 60 * s, 164 * s, 5 * s);
    };
    MAL.ofen = function (x, y, s, col) {
        const back = col || '#4a2a22';
        c.fillStyle = back; rek(x - 54 * s, y - 108 * s, 108 * s, 108 * s);
        c.fillStyle = dunkler(back, 0.35); rek(x - 62 * s, y - 120 * s, 124 * s, 16 * s);
        c.fillStyle = '#ff8a2b'; rund(x - 28 * s, y - 74 * s, 56 * s, 60 * s, 20 * s); c.fill();
        c.fillStyle = '#ffe066'; rund(x - 18 * s, y - 62 * s, 36 * s, 34 * s, 14 * s); c.fill();
        c.fillStyle = dunkler(back, 0.5); rek(x + 22 * s, y - 172 * s, 22 * s, 56 * s);
        c.fillStyle = '#5a4a44'; rek(x - 42 * s, y - 132 * s, 20 * s, 14 * s);
    };
    MAL.amboss = function (x, y, s, col) {
        const k = col || '#5a606c';
        c.fillStyle = k;
        rek(x - 40 * s, y - 44 * s, 80 * s, 18 * s);
        dr(x - 40 * s, y - 26 * s, x + 40 * s, y - 26 * s, x + 24 * s, y - 8 * s);
        rek(x - 22 * s, y - 10 * s, 44 * s, 10 * s);
        c.fillStyle = heller(k, 0.3); rek(x - 40 * s, y - 44 * s, 80 * s, 5 * s);
    };
    MAL.blitzableiter = function (x, y, s, col) {
        c.fillStyle = col || '#8a90a0'; rek(x - 6 * s, y - 158 * s, 12 * s, 158 * s);
        c.fillStyle = '#ffd23f'; kreis(x, y - 164 * s, 9 * s);
        c.strokeStyle = '#8a90a0'; c.lineWidth = 5 * s; c.lineCap = 'round';
        for (const k of [[-34, -58], [34, -88]]) {
            c.beginPath(); c.moveTo(x, y + k[1] * s); c.lineTo(x + k[0] * s, y + (k[1] - 26) * s); c.stroke();
        }
    };
    MAL.plattform = function (x, y, s, col) {
        const fels = col || '#d8cfa8';
        c.fillStyle = fels;
        c.beginPath(); c.moveTo(x - 76 * s, y - 58 * s); c.lineTo(x + 76 * s, y - 58 * s);
        c.lineTo(x + 40 * s, y - 4 * s); c.lineTo(x - 44 * s, y - 12 * s); c.closePath(); c.fill();
        c.fillStyle = heller(fels, 0.3); rek(x - 76 * s, y - 66 * s, 152 * s, 12 * s);
    };
    MAL.bonbon = function (x, y, s, col) {
        const k = col || '#ff5aa0';
        c.fillStyle = k;
        c.beginPath(); c.ellipse(x, y - 26 * s, 30 * s, 24 * s, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = heller(k, 0.5);
        dr(x - 56 * s, y - 42 * s, x - 30 * s, y - 30 * s, x - 56 * s, y - 12 * s);
        dr(x + 56 * s, y - 42 * s, x + 30 * s, y - 30 * s, x + 56 * s, y - 12 * s);
        c.fillStyle = mitAlpha('#ffffff', 0.55);
        c.beginPath(); c.ellipse(x - 8 * s, y - 34 * s, 9 * s, 5 * s, -0.5, 0, Math.PI * 2); c.fill();
    };
    MAL.lutscher = function (x, y, s, col) {
        const k = col || '#4fd46a';
        linie(x, y, x, y - 58 * s, '#f6f0e2', 7 * s);
        c.fillStyle = k; kreis(x, y - 90 * s, 32 * s);
        c.strokeStyle = '#f6f0e2'; c.lineWidth = 6 * s;
        c.beginPath();
        for (let a = 0; a < Math.PI * 4; a += 0.2) {
            const r = 3 + a * 3.2;
            const px = x + Math.cos(a) * r, py = y - 90 * s + Math.sin(a) * r;
            if (a === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
        c.stroke();
    };
    MAL.torte = function (x, y, s, col) {
        const boden = col || '#f6d8a8';
        c.fillStyle = boden; rund(x - 50 * s, y - 44 * s, 100 * s, 44 * s, 10 * s); c.fill();
        c.fillStyle = '#ff8fc0'; rund(x - 34 * s, y - 82 * s, 68 * s, 40 * s, 10 * s); c.fill();
        c.fillStyle = '#fff6e0';
        for (let i = 0; i < 5; i++) kreis(x - 44 * s + i * 22 * s, y - 44 * s, 9 * s);
        c.fillStyle = '#ff4d6d';
        for (const k of [-18, 18]) kreis(x + k * s, y - 90 * s, 8 * s);
        c.fillStyle = '#ffd23f'; rek(x - 3 * s, y - 112 * s, 6 * s, 24 * s);
    };
    MAL.topf = function (x, y, s, col) {
        const metall = col || '#c9ced6';
        c.fillStyle = metall; rund(x - 56 * s, y - 82 * s, 112 * s, 82 * s, 14 * s); c.fill();
        c.fillStyle = dunkler(metall, 0.3); rek(x - 64 * s, y - 90 * s, 128 * s, 14 * s);
        c.fillStyle = '#ffd166';
        c.beginPath(); c.ellipse(x, y - 84 * s, 48 * s, 12 * s, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#ff5a4a'; c.lineWidth = 6 * s; c.lineCap = 'round';
        for (const k of [-26, -6, 14]) {
            c.beginPath(); c.moveTo(x + k * s, y - 88 * s);
            c.quadraticCurveTo(x + (k + 16) * s, y - 118 * s, x + (k - 6) * s, y - 142 * s); c.stroke();
        }
    };
    MAL.wabe = function (x, y, s, col) {
        const wachs = col || '#ffc21f';
        function sechseck(cx, cy, r) {
            c.beginPath();
            for (let i = 0; i < 6; i++) {
                const a = i * Math.PI / 3;
                const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
                if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
            }
            c.closePath();
        }
        c.fillStyle = wachs;
        for (const p of [[-34, -30], [-2, -50], [30, -30], [-18, -4], [14, -4], [-2, -76]]) {
            sechseck(x + p[0] * s, y + p[1] * s, 20 * s); c.fill();
        }
        c.fillStyle = dunkler(wachs, 0.3);
        for (const p of [[-34, -30], [14, -4]]) { sechseck(x + p[0] * s, y + p[1] * s, 12 * s); c.fill(); }
    };
    MAL.netz = function (x, y, s, col) {
        c.strokeStyle = col || '#dfe8ea'; c.lineWidth = 2.5 * s;
        const my = y - 118 * s, R = 64 * s;
        for (let i = 0; i < 8; i++) {
            const a = Math.PI * 0.12 + i * Math.PI * 0.11;
            c.beginPath(); c.moveTo(x, my); c.lineTo(x + Math.cos(a) * R, my + Math.sin(a) * R); c.stroke();
        }
        for (let k = 1; k <= 4; k++) {
            c.beginPath();
            for (let i = 0; i <= 8; i++) {
                const a = Math.PI * 0.12 + i * Math.PI * 0.11, r = R * k / 4;
                const px = x + Math.cos(a) * r, py = my + Math.sin(a) * r;
                if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
            }
            c.stroke();
        }
    };
    MAL.damm = function (x, y, s, col) {
        const holz = col || '#a8763a';
        for (let i = 0; i < 4; i++) {
            for (let k = 0; k < 5 - i; k++) {
                const bx = x - (4 - i) * 15 * s + k * 30 * s, by = y - 16 * s - i * 26 * s;
                c.fillStyle = misch(holz, '#000000', i * 0.12);
                rund(bx - 17 * s, by - 12 * s, 34 * s, 24 * s, 11 * s); c.fill();
                c.fillStyle = dunkler(holz, 0.5);
                c.beginPath(); c.arc(bx + 15 * s, by, 5 * s, 0, Math.PI * 2); c.fill();
            }
        }
    };
    MAL.schneemann = function (x, y, s, col) {
        const schnee = col || '#ffffff';
        c.fillStyle = schnee;
        kreis(x, y - 26 * s, 30 * s); kreis(x, y - 68 * s, 22 * s); kreis(x, y - 102 * s, 16 * s);
        c.fillStyle = '#2a3a4a';
        kreis(x - 5 * s, y - 106 * s, 3 * s); kreis(x + 5 * s, y - 106 * s, 3 * s);
        c.fillStyle = '#ff8a2b'; dr(x, y - 100 * s, x + 16 * s, y - 96 * s, x, y - 93 * s);
        c.fillStyle = '#2a3a4a';
        kreis(x - 6 * s, y - 74 * s, 3 * s); kreis(x - 4 * s, y - 62 * s, 3 * s);
        c.strokeStyle = '#5a4a3a'; c.lineWidth = 3 * s; c.lineCap = 'round';
        c.beginPath(); c.moveTo(x - 20 * s, y - 72 * s); c.lineTo(x - 44 * s, y - 88 * s);
        c.moveTo(x + 20 * s, y - 72 * s); c.lineTo(x + 44 * s, y - 86 * s); c.stroke();
    };

    // ── vierte Gruppe Wahrzeichen ──
    MAL.zuckerstange = function (x, y, s, col) {
        c.strokeStyle = col || '#ff4d6d'; c.lineWidth = 14 * s; c.lineCap = 'round';
        c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 74 * s);
        c.arc(x + 16 * s, y - 74 * s, 16 * s, Math.PI, 0, false); c.stroke();
        c.strokeStyle = '#ffffff'; c.lineWidth = 4 * s;
        for (let i = 0; i < 5; i++) {
            c.beginPath(); c.moveTo(x - 7 * s, y - i * 15 * s); c.lineTo(x + 7 * s, y - (i * 15 + 9) * s); c.stroke();
        }
    };
    MAL.koralle = function (x, y, s, col) {
        const k = col || '#ff7f6a';
        c.strokeStyle = k; c.lineWidth = 9 * s; c.lineCap = 'round';
        for (const a of [[-1, 0.55], [0, 1], [1, 0.65]]) {
            c.beginPath(); c.moveTo(x, y);
            c.quadraticCurveTo(x + a[0] * 20 * s, y - 50 * s * a[1], x + a[0] * 34 * s, y - 76 * s * a[1]); c.stroke();
            c.beginPath(); c.moveTo(x + a[0] * 22 * s, y - 38 * s * a[1]);
            c.lineTo(x + a[0] * 40 * s, y - 50 * s * a[1]); c.stroke();
        }
        c.fillStyle = heller(k, 0.45);
        for (const p of [[-34, -76], [0, -80], [34, -76]]) kreis(x + p[0] * s, y + p[1] * s, 5 * s);
    };
    MAL.muschel = function (x, y, s, col) {
        const k = col || '#ffd1e0';
        c.fillStyle = k;
        c.beginPath(); c.arc(x, y - 4 * s, 34 * s, Math.PI, Math.PI * 2); c.fill();
        c.strokeStyle = dunkler(k, 0.25); c.lineWidth = 3 * s;
        for (let i = 1; i < 5; i++) {
            const a = Math.PI + i * Math.PI / 5;
            c.beginPath(); c.moveTo(x, y - 4 * s);
            c.lineTo(x + Math.cos(a) * 34 * s, y - 4 * s + Math.sin(a) * 34 * s); c.stroke();
        }
    };
    MAL.perle = function (x, y, s, col) {
        const schale = col || '#ffe6f0';
        c.fillStyle = dunkler(schale, 0.25);
        c.beginPath(); c.ellipse(x, y - 10 * s, 46 * s, 16 * s, 0, Math.PI, 0); c.fill();
        c.fillStyle = '#fff8fc'; kreis(x, y - 26 * s, 20 * s);
        c.fillStyle = mitAlpha('#ffffff', 0.9); kreis(x - 7 * s, y - 33 * s, 6 * s);
        c.fillStyle = schale;
        c.beginPath(); c.ellipse(x, y - 12 * s, 44 * s, 30 * s, 0, Math.PI * 1.05, Math.PI * 1.95); c.fill();
    };
    MAL.palast = function (x, y, s, col) {
        const wand = col || '#bcd8ff';
        c.fillStyle = wand; rek(x - 70 * s, y - 104 * s, 140 * s, 104 * s);
        for (let i = 0; i < 3; i++) {
            c.fillStyle = wand; rek(x - 62 * s + i * 44 * s, y - 138 * s, 26 * s, 40 * s);
            c.fillStyle = heller(wand, 0.4);
            c.beginPath(); c.arc(x - 49 * s + i * 44 * s, y - 138 * s, 13 * s, Math.PI, 0); c.fill();
        }
        c.fillStyle = dunkler(wand, 0.35);
        for (let i = 0; i < 4; i++) {
            c.beginPath(); c.arc(x - 46 * s + i * 31 * s, y - 44 * s, 13 * s, Math.PI, 0); c.fill();
            rek(x - 59 * s + i * 31 * s, y - 44 * s, 26 * s, 44 * s);
        }
        c.fillStyle = '#fff6e8';
        for (const p of [[-49, -150], [-5, -146], [39, -150]]) kreis(x + p[0] * s, y + p[1] * s, 6 * s);
    };
    MAL.eulenturm = function (x, y, s, col) {
        const stein = col || '#8a7a62';
        c.fillStyle = stein; rek(x - 42 * s, y - 168 * s, 84 * s, 168 * s);
        c.fillStyle = dunkler(stein, 0.3); rek(x - 50 * s, y - 182 * s, 100 * s, 18 * s);
        for (let i = 0; i < 4; i++) rek(x - 50 * s + i * 26 * s, y - 198 * s, 14 * s, 18 * s);
        c.fillStyle = '#241a10';
        for (const p of [[-20, -136], [20, -136], [-20, -86], [20, -86], [0, -40]]) {
            c.beginPath(); c.arc(x + p[0] * s, y + p[1] * s, 11 * s, 0, Math.PI * 2); c.fill();
        }
        c.fillStyle = '#ffd98a';
        kreis(x - 16 * s, y - 118 * s, 6 * s); kreis(x + 24 * s, y - 118 * s, 6 * s);
    };
    MAL.rad = function (x, y, s, col) {
        c.save(); c.translate(x, y - 46 * s); c.rotate(TT * 2.2);
        c.strokeStyle = col || '#c9ced6'; c.lineWidth = 6 * s;
        c.beginPath(); c.arc(0, 0, 40 * s, 0, Math.PI * 2); c.stroke();
        c.lineWidth = 3 * s;
        for (let i = 0; i < 8; i++) {
            const a = i * Math.PI / 4;
            c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 40 * s, Math.sin(a) * 40 * s); c.stroke();
        }
        c.fillStyle = dunkler(col || '#c9ced6', 0.3); kreis(0, 0, 7 * s);
        c.restore();
    };
    MAL.labyrinth = function (x, y, s, col) {
        const wand = col || '#b7a06a';
        c.fillStyle = wand;
        const maue = [[-84, 60, 26], [-30, 96, 26], [24, 72, 26], [62, 44, 22]];
        for (const m of maue) rek(x + m[0] * s, y - m[1] * s, m[2] * s, m[1] * s);
        c.fillStyle = dunkler(wand, 0.3);
        for (const m of maue) rek(x + m[0] * s, y - m[1] * s, m[2] * s, 8 * s);
    };
    MAL.bogen = function (x, y, s, col) {
        const stein = col || '#9a8f7a';
        c.fillStyle = stein;
        for (const dx of [-70, 4]) {
            rek(x + dx * s, y - 96 * s, 22 * s, 96 * s);
            c.fillStyle = dunkler(stein, 0.4);
            c.beginPath(); c.arc(x + (dx + 11) * s, y - 96 * s, 11 * s, Math.PI, 0); c.fill();
            c.fillStyle = stein;
        }
        rek(x - 78 * s, y - 116 * s, 116 * s, 20 * s);
        c.fillStyle = dunkler(stein, 0.3); rek(x - 78 * s, y - 102 * s, 116 * s, 6 * s);
    };
    MAL.canyon = function (x, y, s, col) {
        const wand = col || '#c47a4a';
        for (const seite of [[-1, 0], [1, 1]]) {
            const k = seite[0];
            c.fillStyle = k < 0 ? wand : dunkler(wand, 0.22);
            c.beginPath(); c.moveTo(x + k * 60 * s, y);
            c.lineTo(x + k * 60 * s, y - 90 * s);
            c.lineTo(x + k * 84 * s, y - 120 * s);
            c.lineTo(x + k * 70 * s, y - 160 * s);
            c.lineTo(x + k * 130 * s, y - 168 * s);
            c.lineTo(x + k * 130 * s, y);
            c.closePath(); c.fill();
            c.fillStyle = heller(k < 0 ? wand : dunkler(wand, 0.22), 0.2);
            for (let i = 0; i < 3; i++) rek(x + k * (76 + i * 16) * s, y - (40 + i * 34) * s, 10 * s, 20 * s);
        }
    };
    MAL.steinhaufen = function (x, y, s, col) {
        const stein = col || '#a89a86';
        for (const p of [[-30, 18], [6, 26], [34, 16], [-8, 44]]) {
            c.fillStyle = misch(stein, '#000000', p[1] / 200);
            c.beginPath(); c.ellipse(x + p[0] * s, y - p[1] * s * 0.5, p[1] * s * 0.7, p[1] * s * 0.5, 0, 0, Math.PI * 2); c.fill();
        }
    };
    MAL.wellen = function (x, y, s, col) {
        const wasser = col || '#2f9ad8';
        c.fillStyle = wasser;
        c.beginPath(); c.moveTo(x - 150 * s, y);
        for (let i = 0; i <= 6; i++) {
            const px = x - 150 * s + i * 50 * s;
            c.quadraticCurveTo(px + 25 * s, y - 16 * s, px + 50 * s, y);
        }
        c.lineTo(x + 150 * s, y + 40 * s); c.lineTo(x - 150 * s, y + 40 * s); c.closePath(); c.fill();
        c.fillStyle = heller(wasser, 0.5);
        for (const dx of [-90, -20, 50]) ell(x + dx * s, y - 6 * s, 22 * s, 3 * s);
    };
    MAL.truhe = function (x, y, s, col) {
        const holz = col || '#8a5a34';
        c.fillStyle = holz; rund(x - 44 * s, y - 40 * s, 88 * s, 40 * s, 8 * s); c.fill();
        c.fillStyle = dunkler(holz, 0.3);
        c.beginPath(); c.ellipse(x, y - 40 * s, 44 * s, 20 * s, 0, Math.PI, 0); c.fill();
        c.fillStyle = '#ffd23f'; rek(x - 6 * s, y - 46 * s, 12 * s, 46 * s);
        rek(x - 44 * s, y - 26 * s, 88 * s, 7 * s);
        c.fillStyle = '#fff6c8'; kreis(x, y - 22 * s, 6 * s);
    };
    MAL.nudelnest = function (x, y, s, col) {
        const nudel = col || '#ffd166';
        c.strokeStyle = nudel; c.lineWidth = 6 * s; c.lineCap = 'round';
        for (let i = 0; i < 5; i++) {
            c.beginPath();
            c.moveTo(x - 46 * s + i * 6 * s, y);
            c.bezierCurveTo(x - 20 * s + i * 8 * s, y - 40 * s, x + 10 * s - i * 6 * s, y - 10 * s, x + 44 * s - i * 5 * s, y - 44 * s);
            c.stroke();
        }
        c.fillStyle = '#ff5a4a';
        kreis(x - 14 * s, y - 22 * s, 10 * s); kreis(x + 16 * s, y - 30 * s, 8 * s);
    };
    MAL.tomate = function (x, y, s, col) {
        const k = col || '#ff4a3a';
        c.fillStyle = k; kreis(x, y - 24 * s, 26 * s);
        c.fillStyle = dunkler(k, 0.25);
        c.beginPath(); c.ellipse(x, y - 8 * s, 22 * s, 8 * s, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#3f9c45';
        for (let i = 0; i < 5; i++) {
            const a = i * Math.PI * 2 / 5;
            c.beginPath();
            c.ellipse(x + Math.cos(a) * 9 * s, y - 48 * s + Math.sin(a) * 5 * s, 9 * s, 4 * s, a, 0, Math.PI * 2); c.fill();
        }
    };
    MAL.pudding = function (x, y, s, col) {
        const k = col || '#ffb03a';
        const wobble = Math.sin(TT * 2.4 + x * 0.02) * 3 * s;
        c.fillStyle = mitAlpha(k, 0.9);
        c.beginPath(); c.moveTo(x - 54 * s, y);
        c.quadraticCurveTo(x - 48 * s, y - 66 * s + wobble, x, y - 74 * s + wobble);
        c.quadraticCurveTo(x + 48 * s, y - 66 * s - wobble, x + 54 * s, y);
        c.closePath(); c.fill();
        c.fillStyle = mitAlpha(heller(k, 0.5), 0.75);
        c.beginPath(); c.ellipse(x - 14 * s, y - 56 * s + wobble, 14 * s, 6 * s, -0.2, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#c9573a'; ell(x, y - 74 * s + wobble, 22 * s, 8 * s);
    };
    MAL.kanone = function (x, y, s, col) {
        c.fillStyle = col || '#4a4a58';
        rund(x - 34 * s, y - 44 * s, 68 * s, 34 * s, 14 * s); c.fill();
        c.save(); c.translate(x + 10 * s, y - 40 * s); c.rotate(-0.5);
        rek(-12 * s, -68 * s, 24 * s, 72 * s); c.restore();
        c.fillStyle = '#2a2a34'; kreis(x - 16 * s, y - 10 * s, 12 * s); kreis(x + 18 * s, y - 10 * s, 12 * s);
        c.fillStyle = '#ffd23f'; kreis(x + 34 * s, y - 92 * s, 9 * s);
    };

    // ── Wahrzeichen der Welten 73 bis 75 (Piratenbucht, Spielzeugkiste, Riesengarten) ──
    // Gestrandetes Piratenschiff mit Mast, Segel und Totenkopfflagge (Welt 73).
    MAL.schiff = function (x, y, s, col) {
        const holz = col || '#6a3a1a';
        c.fillStyle = holz;
        c.beginPath();
        c.moveTo(x - 92 * s, y - 62 * s); c.lineTo(x + 96 * s, y - 72 * s);
        c.lineTo(x + 72 * s, y); c.lineTo(x - 68 * s, y);
        c.closePath(); c.fill();
        c.strokeStyle = dunkler(holz, 0.45); c.lineWidth = 3 * s; c.lineCap = 'butt';
        for (let i = 1; i <= 2; i++) {
            c.beginPath();
            c.moveTo(x - 88 * s, y - 62 * s + i * 20 * s);
            c.lineTo(x + 92 * s, y - 72 * s + i * 24 * s);
            c.stroke();
        }
        c.strokeStyle = '#4a2a10'; c.lineWidth = 7 * s; c.lineCap = 'round';
        c.beginPath(); c.moveTo(x - 4 * s, y - 66 * s); c.lineTo(x + 4 * s, y - 178 * s); c.stroke();
        c.fillStyle = '#f0e8d8';
        c.beginPath();
        c.moveTo(x + 8 * s, y - 172 * s); c.lineTo(x + 64 * s, y - 150 * s); c.lineTo(x + 8 * s, y - 108 * s);
        c.closePath(); c.fill();
        c.strokeStyle = '#5a4a3a'; c.lineWidth = 2.5 * s; c.stroke();
        c.fillStyle = '#141018'; rek(x + 2 * s, y - 204 * s, 46 * s, 26 * s);
        c.fillStyle = '#f6f2e6';
        kreis(x + 25 * s, y - 194 * s, 7 * s); rek(x + 20 * s, y - 188 * s, 10 * s, 5 * s);
        c.fillStyle = '#141018';
        kreis(x + 22 * s, y - 195 * s, 1.9 * s); kreis(x + 28 * s, y - 195 * s, 1.9 * s);
    };
    // Holzsteg ueber das Wasser (Welt 73).
    MAL.steg = function (x, y, s, col) {
        const holz = col || '#a8763a';
        c.fillStyle = dunkler(holz, 0.42);
        for (const dx of [-42, -6, 30]) rek(x + dx * s, y - 36 * s, 8 * s, 36 * s);
        c.fillStyle = holz;
        for (let i = 0; i < 7; i++) rek(x - 52 * s + i * 16 * s, y - 46 * s, 13 * s, 13 * s);
        c.fillStyle = dunkler(holz, 0.22); rek(x - 56 * s, y - 50 * s, 118 * s, 6 * s);
    };
    // Mauer aus bunten Baukloetzen mit Buchstaben (Welt 74).
    MAL.bauklotz = function (x, y, s, col) {
        const farben = [col || '#e0262f', '#ffd23f', '#3aa7ff', '#5fe04a'];
        for (let i = 0; i < 4; i++) {
            const bx = x - 28 * s + (i % 2) * 11 * s, by = y - 34 * s * (i + 1);
            c.fillStyle = farben[i % farben.length];
            rund(bx, by + 4 * s, 54 * s, 31 * s, 6 * s); c.fill();
            c.strokeStyle = '#3a2a4a'; c.lineWidth = 2.5 * s; c.stroke();
            txt('ABCD'[i], bx + 27 * s, by + 20 * s, 19 * s, '#ffffff');
        }
    };
    // Glasurmel, wie sie lose auf dem Holzboden liegt (Welt 74).
    MAL.murmel = function (x, y, s, col) {
        const glas = col || '#3aa7ff';
        c.fillStyle = 'rgba(40,20,10,0.25)'; ell(x, y - 2 * s, 17 * s, 4 * s);
        c.fillStyle = glas; kreis(x, y - 19 * s, 19 * s);
        c.strokeStyle = dunkler(glas, 0.35); c.lineWidth = 2.5 * s;
        c.beginPath(); c.arc(x, y - 19 * s, 19 * s, 0, Math.PI * 2); c.stroke();
        c.fillStyle = 'rgba(255,255,255,0.85)'; kreis(x - 6 * s, y - 26 * s, 5.5 * s);
    };
    // Kinderzimmer-Fenster mit Holzrahmen und Sprossen (Welt 74).
    MAL.fenster = function (x, y, s, col) {
        c.fillStyle = '#7a4a1a';
        rund(x - 52 * s, y - 190 * s, 104 * s, 182 * s, 10 * s); c.fill();
        c.fillStyle = col || '#9fe0ff';
        rek(x - 44 * s, y - 182 * s, 88 * s, 166 * s);
        c.fillStyle = '#7a4a1a';
        rek(x - 3 * s, y - 182 * s, 6 * s, 166 * s);
        rek(x - 44 * s, y - 100 * s, 88 * s, 6 * s);
        c.fillStyle = 'rgba(255,255,255,0.5)';
        dr(x - 40 * s, y - 124 * s, x - 8 * s, y - 178 * s, x - 24 * s, y - 178 * s);
        dr(x + 8 * s, y - 60 * s, x + 40 * s, y - 116 * s, x + 24 * s, y - 116 * s);
        c.fillStyle = '#8a5a2a'; rek(x - 58 * s, y - 12 * s, 116 * s, 10 * s);
    };
    // Gänseblümchen, hoch wie ein Baum (Welt 75).
    MAL.riesenblume = function (x, y, s, col) {
        c.strokeStyle = '#3fa03a'; c.lineWidth = 9 * s; c.lineCap = 'round';
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + 5 * s, y - 158 * s); c.stroke();
        c.fillStyle = '#3fa03a';
        ell(x - 17 * s, y - 62 * s, 18 * s, 7 * s); ell(x + 26 * s, y - 96 * s, 18 * s, 7 * s);
        const hy = y - 176 * s;
        c.fillStyle = col || '#ffffff'; c.strokeStyle = '#c9c0d8'; c.lineWidth = 1.6 * s;
        for (let i = 0; i < 12; i++) {
            const a = i * Math.PI / 6;
            c.beginPath();
            c.ellipse(x + Math.cos(a) * 33 * s, hy + Math.sin(a) * 33 * s, 15 * s, 6.5 * s, a, 0, Math.PI * 2);
            c.fill(); c.stroke();
        }
        c.fillStyle = '#ffd23f'; kreis(x, hy, 19 * s);
        c.strokeStyle = '#c98a00'; c.lineWidth = 2.5 * s;
        c.beginPath(); c.arc(x, hy, 19 * s, 0, Math.PI * 2); c.stroke();
    };
    // Tautropfen auf dem Erdboden (Welt 75).
    MAL.tautropfen = function (x, y, s, col) {
        c.fillStyle = 'rgba(20,60,80,0.25)'; ell(x, y - 2 * s, 18 * s, 4.5 * s);
        c.fillStyle = col || 'rgba(200,240,255,0.85)';
        c.beginPath(); c.arc(x, y - 16 * s, 16 * s, 0, Math.PI * 2); c.fill();
        c.strokeStyle = 'rgba(80,160,220,0.8)'; c.lineWidth = 2 * s;
        c.beginPath(); c.arc(x, y - 16 * s, 16 * s, 0, Math.PI * 2); c.stroke();
        c.fillStyle = '#ffffff'; kreis(x - 5 * s, y - 22 * s, 4 * s);
    };
    // Riesige Grashalme, drei Halme je Standpunkt (Welt 75).
    MAL.grashalm = function (x, y, s, col) {
        const gras = col || '#3fa03a';
        for (const [dx, hoehe, neigung] of [[-16, 118, -0.3], [0, 188, 0.22], [18, 140, 0.55]]) {
            c.fillStyle = hoehe === 188 ? gras : dunkler(gras, 0.14);
            const ax = x + dx * s;
            c.beginPath();
            c.moveTo(ax - 9 * s, y);
            c.quadraticCurveTo(ax - 3 * s, y - hoehe * s * 0.55, ax + neigung * 84 * s, y - hoehe * s);
            c.quadraticCurveTo(ax + 5 * s, y - hoehe * s * 0.5, ax + 9 * s, y);
            c.closePath(); c.fill();
        }
    };

    // ── Wahrzeichen der Koboldschlucht (Welt 68), von Claude: leuchtende Kristalle und Pilzlaternen ──
    // Kristallgruppe mit weichem Schein (Schein aus Flaechen mit wenig Deckkraft, ohne Weichzeichner).
    MAL.kristallgruppe = function (x, y, s, col) {
        const k = col || '#c9a8ff';
        c.fillStyle = mitAlpha(k, 0.10); ell(x, y - 36 * s, 70 * s, 52 * s);
        c.fillStyle = mitAlpha(k, 0.16); ell(x, y - 30 * s, 46 * s, 34 * s);
        const teile = [[-34, 34, 9, -0.55], [28, 50, 11, 0.42], [-16, 64, 12, -0.2], [10, 88, 15, 0.06], [40, 28, 8, 0.75]];
        for (const t of teile) {
            const b = t[2] * s, h = t[1] * s;
            c.save(); c.translate(x + t[0] * s, y); c.rotate(t[3]);
            c.beginPath(); c.moveTo(-b, 0); c.lineTo(-b, -h * 0.72); c.lineTo(0, -h); c.lineTo(b, -h * 0.72); c.lineTo(b, 0);
            c.closePath(); c.fillStyle = k; c.fill();
            c.lineWidth = 2 * s; c.strokeStyle = dunkler(k, 0.55); c.stroke();
            c.fillStyle = heller(k, 0.55);
            c.beginPath(); c.moveTo(-b, 0); c.lineTo(-b, -h * 0.72); c.lineTo(0, -h); c.lineTo(-b * 0.2, 0); c.closePath(); c.fill();
            c.fillStyle = dunkler(k, 0.25);
            c.beginPath(); c.moveTo(b * 0.35, 0); c.lineTo(b, -h * 0.72); c.lineTo(b, 0); c.closePath(); c.fill();
            c.restore();
        }
        c.fillStyle = '#ffffff';
        kreis(x + 6 * s, y - 70 * s, 2.4 * s); kreis(x - 20 * s, y - 46 * s, 1.8 * s);
    };
    // Pilzlaterne: krummer Stiel, leuchtender Hut mit hellen Punkten und warmem Licht darunter.
    MAL.pilzlaterne = function (x, y, s, col) {
        const k = col || '#b07aff';
        c.fillStyle = mitAlpha(k, 0.12); kreis(x, y - 44 * s, 46 * s);
        c.fillStyle = mitAlpha(k, 0.18); kreis(x, y - 44 * s, 30 * s);
        c.lineCap = 'round';
        for (const st of [['#2a1a3a', 9], ['#e8dcf4', 6]]) {
            c.strokeStyle = st[0]; c.lineWidth = st[1] * s;
            c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - 8 * s, y - 22 * s, x + 2 * s, y - 40 * s); c.stroke();
        }
        c.fillStyle = dunkler(k, 0.4);
        c.beginPath(); c.ellipse(x + 2 * s, y - 39 * s, 30 * s, 22 * s, 0, Math.PI, 0); c.fill();
        c.fillStyle = k;
        c.beginPath(); c.ellipse(x + 2 * s, y - 41 * s, 27 * s, 19 * s, 0, Math.PI, 0); c.fill();
        c.fillStyle = heller(k, 0.7);
        kreis(x - 8 * s, y - 50 * s, 4 * s); kreis(x + 10 * s, y - 54 * s, 3.4 * s); kreis(x + 16 * s, y - 45 * s, 2.6 * s);
        c.fillStyle = '#fff6c8'; ell(x + 2 * s, y - 39 * s, 20 * s, 3 * s);
    };

    // ── Bewegung: wird je Bild neu gezeichnet, nur fuer die sichtbaren Gegenden ──
    const BEW = {
        nebel(x, d) {
            const farbe = d.ak || '#b9a6ff';
            for (let i = 0; i < 5; i++) {
                c.fillStyle = mitAlpha(farbe, 0.14);
                const px = x + ((i * 70 + TT * 12) % (ZW + 80)) - 40;
                ell(px, HH * (0.66 + (i % 2) * 0.06), 70, 13);
            }
        },
        rauch(x, d) {
            const quellen = d.qu || [[60, 0.16], [140, 0.13]];
            for (let i = 0; i < quellen.length; i++) {
                for (let k = 0; k < 4; k++) {
                    const t = (TT * 0.5 + k / 4 + i * 0.2) % 1;
                    c.fillStyle = mitAlpha('#d8d2c8', 0.42 * (1 - t));
                    kreis(x + quellen[i][0] + t * 22 - 8, HH * quellen[i][1] - t * 62, 7 + t * 13);
                }
            }
        },
        schnee(x, d) {
            c.fillStyle = d.ak || '#ffffff';
            for (let i = 0; i < 16; i++) {
                const px = x + (i * 53) % ZW;
                const py = (i * 37 + TT * 34) % HH;
                kreis(px + Math.sin(TT * 1.4 + i) * 5, py, 2 + (i % 3) * 0.6);
            }
        },
        regen(x, d) {
            c.strokeStyle = mitAlpha(d.ak || '#bfe4ff', 0.55); c.lineWidth = 2;
            for (let i = 0; i < 16; i++) {
                const px = x + (i * 41) % ZW;
                const py = (i * 53 + TT * 320) % (HH + 40) - 20;
                c.beginPath(); c.moveTo(px, py); c.lineTo(px - 4, py + 14); c.stroke();
            }
        },
        blubber(x, d) {
            const farbe = d.ak || '#9dff9a';
            for (let i = 0; i < 9; i++) {
                const px = x + 24 + (i * 45) % (ZW - 40);
                const stecke = (TT * 36 + i * 31) % 90;
                c.fillStyle = mitAlpha(farbe, 0.5);
                kreis(px + Math.sin(TT + i) * 4, HH * STAND + 14 - stecke, 3 + (i % 3));
            }
        },
        funken(x, d) {
            const farbe = d.ak || '#ff9a3c';
            for (let i = 0; i < 7; i++) {
                const px = x + ZW / 2 + Math.sin(TT * 1.8 + i * 1.3) * 42;
                const py = HH * 0.34 - ((TT * 46 + i * 26) % 90);
                c.fillStyle = mitAlpha(farbe, 0.75);
                kreis(px, py, 3 + (i % 3));
            }
        },
        sterne(x, d) {
            const farbe = d.ak || '#ffffff';
            for (let i = 0; i < 18; i++) {
                const px = x + (i * 67) % ZW;
                const py = ((i * 43) % Math.round(HH * 0.42)) + 6;
                c.fillStyle = mitAlpha(farbe, 0.35 + 0.55 * Math.abs(Math.sin(TT * 1.6 + i)));
                kreis(px, py, 1.6);
            }
        },
        laub(x, d) {
            const farbe = d.ak || '#8fdc5a';
            for (let i = 0; i < 7; i++) {
                const px = x + ((i * 61 + TT * 26) % (ZW + 40)) - 20;
                const py = (i * 47 + TT * 44) % HH;
                c.fillStyle = mitAlpha(farbe, 0.8);
                c.beginPath(); c.ellipse(px, py, 7, 3.4, TT * 2 + i, 0, Math.PI * 2); c.fill();
            }
        },
        konfetti(x, d) {
            const fa = ['#ff5f6d', '#ffd23f', '#4fd46a', '#3d9bff', '#ff8ad8'];
            for (let i = 0; i < 14; i++) {
                const px = x + ((i * 47) % ZW);
                const py = (i * 39 + TT * 90) % (HH + 30) - 15;
                c.fillStyle = fa[i % fa.length];
                c.beginPath(); c.ellipse(px + Math.sin(TT * 2 + i) * 8, py, 4, 2.4, TT * 3 + i, 0, Math.PI * 2); c.fill();
            }
        },
        glitzer(x, d) {
            const farbe = d.ak || '#fff6c8';
            for (let i = 0; i < 10; i++) {
                const px = x + (i * 59) % ZW;
                const py = (i * 71) % Math.round(HH * 0.75) + 8;
                const g = Math.abs(Math.sin(TT * 2.2 + i * 1.7));
                c.fillStyle = mitAlpha(farbe, 0.25 + 0.6 * g);
                const r = 2 + 4 * g;
                dr(px - r, py, px + r, py, px, py - r * 1.8);
                dr(px - r, py, px + r, py, px, py + r * 1.8);
            }
        },
        blitz(x, d) {
            const blitz = Math.sin(TT * 3.1) > 0.985 ? 1 : (Math.sin(TT * 2.3 + 1.4) > 0.99 ? 0.6 : 0);
            if (!blitz) return;
            c.fillStyle = mitAlpha('#e8f4ff', 0.16 * blitz);
            c.fillRect(x - 1, 0, ZW + 2, HH);
            c.strokeStyle = mitAlpha('#fff6c8', 0.9 * blitz); c.lineWidth = 4;
            c.beginPath(); c.moveTo(x + ZW * 0.55, HH * 0.16);
            c.lineTo(x + ZW * 0.48, HH * 0.36); c.lineTo(x + ZW * 0.6, HH * 0.36);
            c.lineTo(x + ZW * 0.46, HH * 0.62); c.stroke();
        },
        wolken(x, d) {
            const farbe = d.ak || '#ffffff';
            for (let i = 0; i < 3; i++) {
                const px = x + ((i * 120 + TT * 9) % (ZW + 160)) - 80;
                c.fillStyle = mitAlpha(farbe, 0.5);
                kreis(px, HH * (0.2 + i * 0.09), 22); kreis(px + 24, HH * (0.2 + i * 0.09) - 8, 18);
                rek(px - 20, HH * (0.2 + i * 0.09) - 4, 62, 18);
            }
        },
        staub(x, d) {
            const farbe = d.ak || '#e8d3a0';
            for (let i = 0; i < 10; i++) {
                const px = x + ((i * 53 + TT * 18) % (ZW + 20)) - 10;
                const py = (i * 29 + TT * 12) % Math.round(HH * 0.7);
                c.fillStyle = mitAlpha(farbe, 0.35);
                kreis(px, py, 1.8);
            }
        },
    };

    // ── Die Gegenden: eine pro Welt, in der Reihenfolge der Plaetze ──
    // h Himmel, hu Huegel, b Boden, ak Teilchenfarbe, ma Wahrzeichen [typ, abstand, groesse, farbe, hoehe],
    // be Bewegung, qu Quellen fuer Rauch/Nebel, em schwebende Emojis.
    const GEGEND = {
        1: { h: ['#1b0f33', '#3b2266'], hu: '#2a1a45', b: ['#3a2a55', '#241638'], ak: '#b9a6ff',
            ma: [['mond', 70], ['schloss', 196, 1, '#120a22'], ['toterbaum', 40, 1], ['toterbaum', 262, .8],
                 ['grab', 60, .9], ['grab', 132, .8], ['grab', 250, .9]],
            be: 'nebel', em: [['👻', 112, .42, 26], ['👻', 245, .55, 22]] },
        2: { h: ['#4a3a2a', '#c77a3a'], hu: '#5a4a3a', b: ['#6a5a48', '#4a3a2c'], ak: '#d8d2c8',
            ma: [['fabrik', 120, 1, '#3a3230'], ['heuballen', 250, 1], ['zahnrad', 60, 1.2, '#c9b08a'],
                 ['zahnrad', 226, .8, '#e8c27a']],
            be: 'rauch', qu: [[64, .36], [134, .32], [168, .34]], em: [['🐤', 236, .8, 26]] },
        3: { h: ['#2a4a08', '#8aa81c'], hu: '#6a9a1e', b: ['#86a826', '#3e5c10'], ak: '#e0ff5a',
            ma: [['schleimpfuetze', 90, 1, '#0b4a18'], ['schleimpfuetze', 224, .7, '#094014'],
                 ['kristall', 258, .6, '#e0ff5a'], ['pilz', 40, .7, '#e0ff5a']],
            be: 'blubber', em: [['🦠', 152, .62, 30]] },
        4: { h: ['#2a0d18', '#7a1f30'], hu: '#3a1420', b: ['#3a1a22', '#24101a'], ak: '#ff5d73',
            ma: [['festung', 150, 1, '#1a080e'], ['toterbaum', 40, .9, '#2a0d12'], ['grab', 252, 1, '#4a2030']],
            be: 'funken', em: [['🦇', 62, .25, 20], ['🦇', 235, .2, 20], ['🦇', 180, .14, 18]] },
        5: { h: ['#1f3a2a', '#4f8a5a'], hu: '#2a5a3a', b: ['#3a6a3a', '#26482a'], ak: '#ffe74a',
            ma: [['pilz', 45, 1.1, '#ff5a4a'], ['pilz', 135, 1.6, '#ff7a59'], ['pilz', 225, .9, '#ffb03a'],
                 ['pilz', 272, 1.2, '#ff5a4a']],
            be: 'glitzer', em: [['✨', 92, .4, 16]] },
        6: { h: ['#2a3a1a', '#6a7a3a'], hu: '#3a4a24', b: ['#3a4a28', '#26301a'], ak: '#9ccc4a',
            ma: [['teich', 150, 1, '#4a6a4a'], ['schilf', 40, 1], ['schilf', 240, .9], ['toterbaum', 90, .8, '#2a2a18']],
            be: 'nebel', em: [['🦟', 82, .45, 16], ['🦟', 152, .5, 16], ['🦟', 222, .56, 16]] },
        7: { h: ['#9fd8ff', '#e8f6ff'], hu: '#cfeaff', b: ['#e8f6ff', '#c8ddf0'], ak: '#ffffff',
            ma: [['eisberg', 60, 1], ['eisberg', 170, 1.25], ['eisberg', 265, .8], ['iglu', 112, .7]],
            be: 'schnee', em: [['🐧', 212, .78, 24]] },
        8: { h: ['#3a0f08', '#c0401a'], hu: '#5a1c0e', b: ['#3a1a10', '#24100a'], ak: '#ff8a2b',
            ma: [['vulkan', 150, 1, '#2a1410'], ['lava', 60, .8], ['felsen', 250, .8, '#3a1a12']],
            be: 'funken' },
        9: { h: ['#160b2a', '#4a1a7a'], hu: '#2f1350', b: ['#2a1145', '#180a28'], ak: '#b36bff',
            ma: [['portal', 150, 1.2], ['turm', 40, .9, '#2a1145'], ['kristall', 250, .8, '#b36bff']],
            be: 'nebel', em: [['🌀', 92, .4, 24]] },
        10: { h: ['#7ad0ff', '#cfeeff'], hu: '#5fae5a', b: ['#7ec850', '#4f9e3a'], ak: '#ffe74a',
            ma: [['baum', 150, 1.1, '#3f8a3a'], ['obstkorb', 60, 1], ['blume', 236, 1], ['baum', 272, .8, '#3f8a3a']],
            be: 'glitzer', em: [['🍎', 112, .5, 26], ['🍊', 225, .6, 22]] },
        11: { h: ['#0d1030', '#2a2f6a'], hu: '#1a1f4a', b: ['#2f3570', '#1a1d40'], ak: '#4c9bff',
            ma: [['pixelhaus', 150, 1.1], ['pixelhaus', 60, .7, '#ff5a6e'], ['pixelherz', 240, .8]],
            be: 'glitzer', em: [['👾', 92, .35, 22], ['👾', 222, .5, 18]] },
        12: { h: ['#070b28', '#241a58'], hu: '#150f38', b: ['#2a2360', '#140f30'], ak: '#ffffff',
            ma: [['planet', 60, 1], ['stern', 150, 1.2], ['stern', 250, .8], ['plattform', 200, .7, '#3a3070']],
            be: 'sterne', em: [['⭐', 112, .3, 20]] },
        13: { h: ['#2a1a14', '#6a4a30'], hu: '#3a2a1a', b: ['#4a3626', '#2a1c12'], ak: '#f3e3c3',
            ma: [['knochen', 60, 1], ['knochen', 200, 1.2], ['hoehle', 140, .9, '#2a1c12'], ['toterbaum', 262, .8]],
            be: 'staub', em: [['💀', 92, .5, 24]] },
        14: { h: ['#1a2a14', '#4a6a24'], hu: '#2a4418', b: ['#36501f', '#1e2f12'], ak: '#6bff5a',
            ma: [['schleimpfuetze', 90, 1, '#6bff5a'], ['teich', 200, .9, '#3a5a20'], ['schilf', 40, 1],
                 ['toterbaum', 250, .8]],
            be: 'blubber', em: [['🐍', 152, .6, 26]] },
        15: { h: ['#6a7488', '#aab4c8'], hu: '#7f8a9c', b: ['#9aa4b6', '#5f6878'], ak: '#b9c3d6',
            ma: [['steinputze', 60, 1.1], ['steinhaufen', 150, 1], ['berg', 230, 1, '#8b95a8'], ['felsen', 272, .7]],
            be: 'staub' },
        16: { h: ['#2a1420', '#7a3a52'], hu: '#42202c', b: ['#4a2a36', '#2a1620'], ak: '#ff7b9c',
            ma: [['torbogen', 150, 1.1, '#e8d8c0'], ['baum', 60, .9, '#f2a0c0'], ['stachel', 240, .8]],
            be: 'laub', em: [['🥷', 212, .55, 24]] },
        17: { h: ['#8ac8e8', '#d8f0f0'], hu: '#4f8a4a', b: ['#6aa84a', '#3f6f34'], ak: '#9bd65b',
            ma: [['farn', 60, 1.1], ['palme', 150, 1.2, '#3f8a4a'], ['eier', 230, 1], ['felsen', 272, .9]],
            be: 'laub', em: [['🦖', 112, .5, 28]] },
        18: { h: ['#0f2a3a', '#2a6a8a'], hu: '#1a4a5a', b: ['#2a5a6a', '#163a48'], ak: '#6fe7ff',
            ma: [['uhr', 150, 1.1], ['stundenglas', 60, 1], ['portal', 240, .9, '#6fe7ff']],
            be: 'glitzer', em: [['⏰', 212, .45, 22]] },
        19: { h: ['#071722', '#183448'], hu: '#12303f', b: ['#173449', '#0a1620'], ak: '#5fd8e8',
            ma: [['teich', 150, 1.1, '#4a7f9c'], ['schilf', 60, 1], ['toterbaum', 240, 1, '#2f6a8c'],
                 ['schleimpfuetze', 92, .7, '#5fd8e8']],
            be: 'nebel', em: [['🐊', 212, .7, 28]] },
        20: { h: ['#5ab0e8', '#cfe8f8'], hu: '#4f8a4a', b: ['#4fae4a', '#2f7a2f'], ak: '#ffb020',
            ma: [['fusballtor', 150, 1.1], ['flutlicht', 50, .9], ['flutlicht', 250, .9]],
            be: 'konfetti', em: [['⚽', 112, .62, 24]] },
        21: { h: ['#4a4a52', '#8a8a94'], hu: '#5a5a62', b: ['#6a6a70', '#3f3f46'], ak: '#c7ced9',
            ma: [['schrott', 150, 1.1], ['kran', 60, 1], ['zaun', 250, .8]],
            be: 'rauch', qu: [[64, .3], [212, .34]], em: [['🦝', 242, .66, 22]] },
        22: { h: ['#545838', '#b6b892'], hu: '#878f5e', b: ['#9aa06e', '#5e6438'], ak: '#8ee86a',
            ma: [['haus', 150, 1.1, '#4a4a38'], ['toterbaum', 50, 1], ['grab', 250, 1, '#3f4630'], ['zaun', 92, .8, '#57452c']],
            be: 'laub', em: [['🧟', 212, .55, 26]] },
        23: { h: ['#8fd8ff', '#ffe8f4'], hu: '#7fd07f', b: ['#8fd85f', '#5fae44'], ak: '#ff8ad8',
            ma: [['blume', 60, 1.3], ['blume', 150, 1.6, '#ff5aa0'], ['blume', 240, 1.1, '#ffd23f']],
            be: 'laub', em: [['🦋', 112, .4, 26], ['🦋', 232, .5, 22]] },
        24: { h: ['#3a1a10', '#8a4a2a'], hu: '#4a2418', b: ['#5a3a24', '#2f1c12'], ak: '#ff8a3d',
            ma: [['berg', 150, 1.2, '#4a2c1c'], ['hoehle', 60, 1, '#241008'], ['knochen', 240, .9]],
            be: 'rauch', qu: [[64, .28]], em: [['🐉', 212, .4, 28]] },
        25: { h: ['#0d1030', '#2a2a5a'], hu: '#1a1a3a', b: ['#2a2a44', '#161628'], ak: '#c8d0ff',
            ma: [['mond', 70], ['tanne', 60, 1.2, '#16281c'], ['tanne', 150, 1.5, '#102016'], ['toterbaum', 240, 1]],
            be: 'nebel', em: [['🐺', 212, .5, 26]] },
        26: { h: ['#4f9ae8', '#cfe8ff'], hu: '#e8f2ff', b: ['#dfeaf8', '#a8c4e0'], ak: '#ffffff',
            ma: [['turm', 150, 1.1, '#f4f6ff'], ['wolke', 60, 1, '#ffffff', .26], ['wolke', 240, .8, '#ffffff', .34], ['schloss', 250, .6, '#f4f6ff']],
            be: 'wolken', em: [['👼', 212, .35, 24]] },
        27: { h: ['#e8b06a', '#ffd89a'], hu: '#c9954a', b: ['#e0bc7a', '#a8813f'], ak: '#e8c27a',
            ma: [['pyramide', 150, 1.2], ['pyramide', 60, .8], ['tempel', 240, .9], ['vase', 274, .7]],
            be: 'staub', em: [['🏺', 112, .6, 22]] },
        28: { h: ['#2a0f08', '#7a2a12'], hu: '#4a1a0c', b: ['#3a2018', '#1e0f0a'], ak: '#ff6b2e',
            ma: [['ofen', 150, 1.1], ['amboss', 60, 1], ['lava', 240, .8], ['rohrleitung', 200, .7]],
            be: 'funken', em: [['🐷', 252, .6, 24]] },
        29: { h: ['#1a2030', '#3a4458'], hu: '#252c3c', b: ['#3a4458', '#232a38'], ak: '#ffe74a',
            ma: [['wolke', 60, 1.2, '#3a4458', .3], ['wolke', 200, 1.4, '#2f3748', .22], ['blitzableiter', 150, 1]],
            be: 'blitz' },
        30: { h: ['#1a0f2a', '#4a2a6a'], hu: '#2a1840', b: ['#2f2440', '#1a1028'], ak: '#b884ff',
            ma: [['hut', 150, 1.1], ['huette', 60, .9, '#3a2a4a'], ['toterbaum', 240, 1], ['pilz', 274, .6, '#b884ff']],
            be: 'glitzer', em: [['🧙', 212, .5, 26]] },
        31: { h: ['#a8e0ff', '#eafaf0'], hu: '#7fc86f', b: ['#8fd85f', '#5aae44'], ak: '#ffb3d1',
            ma: [['huette', 60, 1, '#e8dcc8'], ['karotte', 150, 1.1], ['zaun', 240, 1], ['blume', 274, .8]],
            be: 'wolken', em: [['🐰', 212, .6, 26]] },
        32: { h: ['#2a0810', '#7a1a26'], hu: '#42101a', b: ['#3a141c', '#1e080c'], ak: '#ff3b5c',
            ma: [['canyon', 150, 1.1], ['lava', 40, .9], ['krater', 240, 1], ['felsen', 274, .7, '#3a141c']],
            be: 'funken', em: [['👿', 212, .45, 26]] },
        33: { h: ['#0f2a1a', '#2a6a4a'], hu: '#1a4a34', b: ['#25604a', '#123a2a'], ak: '#6dff8a',
            ma: [['ufo', 150, 1.1], ['pilz', 60, 1.2, '#6dff8a'], ['kristall', 240, 1, '#6dff8a']],
            be: 'glitzer', em: [['👽', 212, .35, 24]] },
        34: { h: ['#0f0d18', '#2a2438'], hu: '#1a1626', b: ['#241f30', '#12101a'], ak: '#a8ff3c',
            ma: [['stalaktiten', 150, 1.1], ['hoehle', 60, 1, '#1a1626'], ['netz', 240, 1, '#dfe8ea']],
            be: 'nebel', em: [['🕷️', 212, .35, 24]] },
        35: { h: ['#2a3a1a', '#6a8a3a'], hu: '#3a4a24', b: ['#3f5a28', '#26301a'], ak: '#9ccc4a',
            ma: [['teich', 150, 1.2, '#3a5a2a'], ['seerose', 60, 1], ['schilf', 240, 1.1], ['pilz', 274, .6, '#9ccc4a']],
            be: 'blubber', em: [['🐸', 212, .6, 26]] },
        36: { h: ['#6a8aa8', '#c8d8e8'], hu: '#5a6a58', b: ['#6a7a5a', '#3f4a38'], ak: '#c8b8a0',
            ma: [['karren', 60, 1], ['hoehle', 150, 1.1, '#4a4a44'], ['bau', 240, 1, '#8a6a4a']],
            be: 'rauch', qu: [[150, .28]], em: [['⛏️', 212, .55, 22]] },
        37: { h: ['#16281a', '#3f6a3a'], hu: '#254a2a', b: ['#2f5a30', '#1a331c'], ak: '#6fcf4a',
            ma: [['baum', 150, 1.5, '#1f4a26'], ['toterbaum', 60, 1.1, '#22401f'], ['ranken', 240, 1.1],
                 ['pilz', 274, .7, '#6fcf4a']],
            be: 'nebel', em: [['🌳', 212, .45, 26]] },
        38: { h: ['#2a0d06', '#8a2f10'], hu: '#4a180c', b: ['#3a1a12', '#1e0c08'], ak: '#ff8a2b',
            ma: [['berg', 150, 1.3, '#3a1a12'], ['lava', 60, 1], ['krater', 240, .9], ['ofen', 200, .7]],
            be: 'funken', em: [['🔥', 212, .4, 24]] },
        39: { h: ['#3a2a4a', '#c07a3a'], hu: '#4a3a2a', b: ['#5a4a2f', '#332818'], ak: '#ff9a1f',
            ma: [['kuerbis', 150, 1.2], ['kuerbis', 60, .9], ['kuerbis', 240, .8], ['zaun', 274, .7]],
            be: 'laub', em: [['🎃', 212, .55, 26]] },
        40: { h: ['#7ad0ff', '#ffe8c8'], hu: '#f0d8a8', b: ['#f6e2b4', '#c9a86a'], ak: '#ffffff',
            ma: [['palme', 60, 1.1], ['wellen', 200, 1, '#3fa8e0'], ['muschel', 120, .9]],
            be: 'wolken', em: [['🦀', 232, .66, 24]] },
        41: { h: ['#5aa8e0', '#d8ecff'], hu: '#7a8aa0', b: ['#8a9aa8', '#5a6a78'], ak: '#ffffff',
            ma: [['berg', 150, 1.3, '#6a7a88'], ['nest', 60, 1], ['felsen', 240, 1]],
            be: 'wolken', em: [['🦅', 212, .3, 26]] },
        42: { h: ['#4a2a3a', '#c07a4a'], hu: '#5a3a2a', b: ['#6a4a34', '#3a251a'], ak: '#d8c8b0',
            ma: [['festung', 150, 1, '#5a3a28'], ['huette', 60, .9], ['baum', 240, 1, '#4a6a3a']],
            be: 'rauch', qu: [[64, .3]], em: [['🦊', 212, .55, 26]] },
        43: { h: ['#8ab8d8', '#e8f0e0'], hu: '#7a8a5a', b: ['#8a9a6a', '#5a6a44'], ak: '#c8a06a',
            ma: [['stachel', 60, 1.1], ['stachel', 150, 1.3], ['stachel', 240, .9], ['farn', 274, .8]],
            be: 'laub', em: [['🦔', 212, .6, 24]] },
        44: { h: ['#3a6a4a', '#a8e0c0'], hu: '#2f5a3a', b: ['#3f7a4a', '#254a2e'], ak: '#5fd44a',
            ma: [['felsen', 150, 1.3, '#4a5a44'], ['ranken', 60, 1.2], ['palme', 240, 1.2], ['ranken', 274, .8]],
            be: 'nebel', em: [['🦍', 212, .5, 26]] },
        45: { h: ['#4fc8e0', '#dff6f8'], hu: '#3fae9a', b: ['#4fc0a8', '#2f8a7a'], ak: '#9ff0e0',
            ma: [['palme', 60, 1.2], ['teich', 150, 1.1, '#3fb8c8'], ['feder', 240, 1.1]],
            be: 'blubber', em: [['🦚', 212, .5, 26]] },
        46: { h: ['#3a2a6a', '#ff8ab0'], hu: '#4a3a7a', b: ['#6a4a8a', '#3f2a58'], ak: '#ff5a6e',
            ma: [['zelt', 150, 1.1], ['zelt', 60, .8, '#4fd46a'], ['lutscher', 240, 1], ['bonbon', 274, .7]],
            be: 'konfetti', em: [['🤡', 212, .45, 26]] },
        47: { h: ['#8fd8c8', '#e8f8e0'], hu: '#5aae6a', b: ['#6abe5f', '#3f8a48'], ak: '#8fdc5a',
            ma: [['bambus', 60, 1.2], ['bambus', 150, 1.4], ['bambus', 240, 1.1], ['heuballen', 274, .7]],
            be: 'laub', em: [['🐼', 212, .55, 26]] },
        48: { h: ['#8fd0ff', '#ffe8f8'], hu: '#a8d8f0', b: ['#9fe0a8', '#6fbe7a'], ak: '#ffffff',
            ma: [['regenbogen', 150, 1.1], ['blume', 60, 1.2], ['seerose', 240, 1]],
            be: 'glitzer', em: [['🦄', 212, .45, 26]] },
        49: { h: ['#0f0818', '#3a1024'], hu: '#2a0c1c', b: ['#2f1424', '#180812'], ak: '#b0324f',
            ma: [['schloss', 150, 1.1, '#180812'], ['mond', 60], ['toterbaum', 240, 1], ['grab', 274, .8, '#4a2030']],
            be: 'nebel', em: [['🧛', 212, .45, 26], ['🦇', 92, .3, 18]] },
        50: { h: ['#7aa8d8', '#d8ecff'], hu: '#cfe4ff', b: ['#eaf6ff', '#c0d8ee'], ak: '#ffffff',
            ma: [['schneemann', 150, 1.1], ['tanne', 60, 1.1, '#2f6a4a'], ['tanne', 240, .9, '#2f6a4a'],
                 ['iglu', 274, .7]],
            be: 'schnee', em: [['⛄', 212, .5, 24]] },
        51: { h: ['#ffb8e0', '#fff0f8'], hu: '#ff9ad0', b: ['#ffd0e8', '#d8a0c8'], ak: '#ff5aa0',
            ma: [['lutscher', 60, 1.1], ['zuckerstange', 150, 1.1], ['bonbon', 240, 1], ['torte', 274, .8]],
            be: 'konfetti', em: [['🍬', 212, .5, 24]] },
        52: { h: ['#1a1c24', '#3a3f4a'], hu: '#2a2e38', b: ['#333844', '#1c2028'], ak: '#8a9a5a',
            ma: [['rohrleitung', 150, 1.2], ['bau', 60, 1, '#4a4a3a'], ['netz', 240, .8, '#9aa88a']],
            be: 'rauch', qu: [[150, .3]], em: [['🐀', 212, .6, 24]] },
        53: { h: ['#e8a86a', '#ffe0b0'], hu: '#d8964a', b: ['#f0cc8a', '#c0934a'], ak: '#ff8c4a',
            ma: [['kaktus', 60, 1.1], ['pyramide', 150, 1], ['felsen', 240, .9], ['stachel', 274, .7]],
            be: 'staub', em: [['🦂', 212, .55, 24]] },
        54: { h: ['#ffd0d8', '#ffe6ec'], hu: '#f0a0ae', b: ['#ffb4c0', '#e0828f'], ak: '#ff7aa8',
            ma: [['pudding', 150, 1.2], ['pudding', 60, .8, '#ff8ad8'], ['wellen', 240, .9, '#ff6f9c']],
            be: 'blubber', em: [['🍮', 212, .5, 24]] },
        55: { h: ['#ffd8b0', '#fff0d8'], hu: '#f0b08a', b: ['#f6c89a', '#d89a6a'], ak: '#ff5a4a',
            ma: [['nudelnest', 150, 1.2], ['nudelnest', 60, .8], ['tomate', 240, 1]],
            be: 'blubber', em: [['🍝', 212, .5, 24]] },
        56: { h: ['#ffcc52', '#ffe9a6'], hu: '#d9971f', b: ['#e0a834', '#a2701c'], ak: '#ffdf5a',
            ma: [['wabe', 150, 1.2], ['wabe', 60, .8], ['huette', 240, .9, '#e8c27a']],
            be: 'staub', em: [['🐝', 212, .35, 22], ['🐝', 92, .45, 18]] },
        57: { h: ['#6ac8e8', '#dff6f8'], hu: '#4f9a5a', b: ['#5fae5a', '#3f7a44'], ak: '#c98a4a',
            ma: [['palme', 60, 1.3], ['palme', 200, 1.1], ['felsen', 262, .9], ['wellen', 120, .8, '#3fa8e0']],
            be: 'laub', em: [['🐒', 212, .45, 24]] },
        58: { h: ['#f0b87a', '#ffe4c0'], hu: '#d8874a', b: ['#e0995a', '#a86a3a'], ak: '#e8763a',
            ma: [['canyon', 150, 1.1], ['kaktus', 40, 1.1], ['steinhaufen', 240, 1], ['karren', 274, .7]],
            be: 'staub', em: [['🌵', 212, .55, 22]] },
        59: { h: ['#0f0a1c', '#2a1a3a'], hu: '#1c1228', b: ['#241830', '#120c1a'], ak: '#b07aff',
            ma: [['stalaktiten', 150, 1.2], ['hoehle', 60, 1.1, '#1c1228'], ['steinputze', 240, .9, '#b07aff']],
            be: 'nebel', em: [['🦇', 212, .3, 20], ['🦇', 92, .25, 16]] },
        60: { h: ['#f0d8a8', '#fff6e0'], hu: '#d8b87a', b: ['#e8cc90', '#c0a060'], ak: '#ffb84a',
            ma: [['labyrinth', 150, 1.1], ['zaun', 60, 1], ['bau', 240, 1, '#c9975a']],
            be: 'staub', em: [['🐹', 212, .55, 24]] },
        61: { h: ['#3a4a5a', '#8aa8c0'], hu: '#4a5a4a', b: ['#5a6a4f', '#33402c'], ak: '#c8d8e8',
            ma: [['hoehle', 150, 1.2, '#3a3a34'], ['baum', 60, 1.3, '#3f5a3a'], ['steinhaufen', 240, 1],
                 ['heuballen', 274, .7]],
            be: 'nebel', em: [['🐻', 212, .55, 26]] },
        62: { h: ['#0f4a6a', '#3fc1c9'], hu: '#1a6a8a', b: ['#2f9ab0', '#1a6a80'], ak: '#9ff0e0',
            ma: [['koralle', 60, 1.2, '#ff7f6a'], ['seerose', 150, 1.1], ['koralle', 240, 1, '#c9a8ff'],
                 ['wellen', 200, .7, '#7fe0e0']],
            be: 'blubber', em: [['🐠', 212, .4, 22], ['⭐', 92, .3, 16]] },
        63: { h: ['#1a3a6a', '#6ab8e8'], hu: '#2f5a8a', b: ['#3f7ab0', '#25507a'], ak: '#bfe4ff',
            ma: [['palast', 150, 1.1], ['perle', 60, 1.1], ['muschel', 240, 1], ['koralle', 274, .7, '#ff7f6a']],
            be: 'blubber', em: [['🧜', 212, .4, 24]] },
        64: { h: ['#1a1a3a', '#4a3a6a'], hu: '#2a2440', b: ['#33304a', '#1c1a2c'], ak: '#ffe74a',
            ma: [['eulenturm', 150, 1.1], ['tanne', 60, 1.1, '#22402c'], ['toterbaum', 240, 1], ['nest', 274, .7]],
            be: 'sterne', em: [['🦉', 212, .4, 24]] },
        65: { h: ['#7ab8e0', '#dff0f8'], hu: '#4f8a5a', b: ['#5f9a5f', '#3a6a44'], ak: '#bfe4ff',
            ma: [['damm', 150, 1.2], ['teich', 60, 1.1, '#3f7a8a'], ['baum', 240, 1.1, '#3f7a44'],
                 ['schilf', 274, .8]],
            be: 'blubber', em: [['🦫', 212, .55, 24]] },
        // Welten 67 bis 72 (Plaetze 71 bis 76) – Gegenden nach WELTEN-SPEZ Abschnitt 2 (Entwurf Claude).
        // 71 Flammenhof: glühender Bauernhof – rote Scheune mit glimmendem Dach, rauchende Heuballen,
        // Lavapfützen statt Wasser, verkohlter Zaun, Funkenflug.
        71: { h: ['#3a0f08', '#c0401a'], hu: '#5a1c0e', b: ['#7a3a12', '#3a1a0a'], ak: '#ff8a2b',
            ma: [['haus', 150, 1.3, '#8a2418'], ['heuballen', 60, 1.1], ['lava', 214, .9],
                 ['zaun', 274, .8, '#2a1408'], ['felsen', 104, .7, '#3a1a10']],
            be: 'funken', qu: [[64, .34], [196, .3], [262, .26]], em: [['🐔', 212, .6, 26]] },
        // 72 Koboldschlucht: enge dunkle Schlucht – Felsspalten, lila Kristalle, krumme Holzbruecken,
        // Pilzlaternen, Schattenwolken am Boden.
        // Gegend von Claude nachgezeichnet: lila Felswaende, Hoehle mit Koboldaugen, leuchtende Kristalle
        // und Pilzlaternen, damit die Schlucht trotz Dunkelheit gut zu erkennen ist.
        72: { h: ['#120a2a', '#3a2266'], hu: '#24163e', b: ['#3a2852', '#1a1028'], ak: '#c9a8ff',
            ma: [['canyon', 150, 1.2, '#4a3672'], ['hoehle', 120, .75, '#33245a'], ['augen', 120, .42, '#ffe74a', .7],
                 ['kristallgruppe', 40, 1, '#c9a8ff'], ['kristallgruppe', 262, .72, '#7fe0ff'],
                 ['pilzlaterne', 84, .7, '#b07aff'], ['pilzlaterne', 206, .62, '#ff8ad8']],
            be: 'nebel', em: [['💎', 212, .55, 22]] },
        // 73 Monsterstadt: krumme bunte Hauser, Augen in den Fenstern, Konfetti und Glibber Strassen,
        // ein Turm mit zahnduermen Dach.
        73: { h: ['#2a1a5a', '#7a3aa8'], hu: '#4a2a7a', b: ['#5a3a8a', '#2a1a4a'], ak: '#ff8ad8',
            ma: [['haus', 60, 1.2, '#ff8ad8'], ['haus', 214, 1.4, '#3aa7ff'], ['turm', 150, 1.3, '#5fe04a'],
                 ['augen', 274, .9, '#ffe14d'], ['pilz', 104, 1, '#ff5aa0']],
            be: 'konfetti', em: [['👹', 212, .55, 26]] },
        // 74 Yetigipfel: Gipfel ueber den Wolken – Bergkamm, Gletscher, Eishaehle mit Zapfen, Felsgrate.
        74: { h: ['#4a7ac8', '#a8d8ff'], hu: '#8ab8e0', b: ['#eaf6ff', '#b8d8f0'], ak: '#a8d8ff',
            ma: [['berg', 150, 1.4, '#cfe4f6'], ['stalaktiten', 60, 1.1, '#9fd8ff'], ['eisberg', 214, 1],
                 ['felsen', 274, .8, '#b8d0e6'], ['iglu', 104, .8]],
            be: 'schnee', em: [['🏔️', 212, .5, 26]] },
        // 75 Saurierklippen: Urzeit-Klippen – Schichtfels, Farn, Gelege mit Eiern, rauchender Vulkan.
        75: { h: ['#ff9a5a', '#ffcf8a'], hu: '#a87a4a', b: ['#a87a4a', '#5a3a20'], ak: '#ff9a5a',
            ma: [['vulkan', 150, 1.1, '#4a2a18'], ['farn', 60, 1.3], ['eier', 214, 1],
                 ['felsen', 274, .9, '#7a5a3a'], ['palme', 104, 1.1, '#3f7a44']],
            be: 'rauch', qu: [[150, .3]], em: [['🦕', 212, .5, 26]] },
        // 76 Geisterturnier: verlassene Turnieranlage bei Vollmond – Festung und Torbogen, Planke,
        // Tribuene (Zelt), gruen leuchtende Geistertorchen, Nebel ueber der Bahn.
        76: { h: ['#0a1424', '#1f3a4a'], hu: '#22303a', b: ['#4a5a4a', '#1a241e'], ak: '#3aff9a',
            ma: [['festung', 150, 1.2, '#1c2a28'], ['torbogen', 60, 1.1, '#2a3a34'], ['zelt', 214, 1, '#3a4a44'],
                 ['zaun', 274, .8, '#2a3a30'], ['mond', 104, .9]],
            be: 'nebel', em: [['⚔️', 212, .5, 24]] },
        // Welten 73 bis 75 (Plaetze 77 bis 79) – Gegenden nach WELTEN-73-75-SPEZ (Entwurf Claude).
        // 77 Piratenbucht: Sandstrand mit Palmen und Kokosnuessen, Meer mit Wellen, gestrandetes
        // Piratenschiff mit Totenkopfflagge, Schatztruhen und ein Holzsteg im Wasser.
        77: { h: ['#3aa7ff', '#ffe8b0'], hu: '#e0c07a', b: ['#f2d898', '#c8a058'], ak: '#ffd23f',
            ma: [['teich', 40, .7, '#2fc0d8'], ['schiff', 214, .78], ['palme', 60, 1.3, '#3fae4a'],
                 ['palme', 104, 1, '#2f8f4a'], ['truhe', 150, .8], ['steg', 268, .78]],
            be: 'blubber', em: [['🏴‍☠️', 212, .5, 26], ['🪙', 92, .35, 18]] },
        // 78 Spielzeugkiste: riesiges Kinderzimmer – Holzboden, Wand aus bunten Baukloetzen mit
        // Buchstaben, Murmeln auf dem Boden, grosses Fenster mit Sprossen.
        78: { h: ['#ffe8f4', '#d8f0ff'], hu: '#d89a68', b: ['#c98a5a', '#9a6438'], ak: '#ff5aa0',
            ma: [['fenster', 60, .82, '#9fe0ff'], ['bauklotz', 150, 1.15, '#e0262f'],
                 ['bauklotz', 240, .7, '#ff9a1f'], ['murmel', 104, .9, '#5fe04a'], ['murmel', 196, .6, '#ff5aa0']],
            be: 'konfetti', em: [['🧸', 212, .62, 26], ['🖍️', 92, .4, 18]] },
        // 79 Riesengarten: Mark ist winzig – riesige Grashalme, Gaensebluemchen hoch wie Baeume,
        // Tautropfen und Kiesel auf dunklem Erdboden.
        79: { h: ['#8fd8ff', '#e8ffd8'], hu: '#4a7a3a', b: ['#6a5238', '#4a3020'], ak: '#7fdc6a',
            ma: [['grashalm', 40, 1.15], ['riesenblume', 150, 1], ['grashalm', 104, .8, '#5fc04a'],
                 ['riesenblume', 246, .68], ['tautropfen', 214, .85], ['steinhaufen', 60, .7, '#9a8a7a']],
            be: 'laub', em: [['🐞', 212, .55, 24], ['💧', 92, .35, 18]] },
    };

    // ── Zustand ──
    const api = {
        puffer: new Map(), abgeleitet: new Map(), plaetze: [],
        off: 0, maxOff: 0, tempo: 0, drag: null,
        w: 0, h: 0, dpr: 1, ctx: null, cv: null, feld: null, karte: null, screen: null,
        sel: 0, raf: 0, wackel: 0, wackelZeit: -9, verbunden: false,
    };
    // Wahrzeichen, die sich von selbst bewegen - sie kommen erst in der Bewegungs-Spur dazu
    const ANIMIERT = new Set(['zahnrad', 'windmuehle', 'luftballon', 'ufo', 'uhr', 'stundenglas', 'rad', 'pudding']);

    // ── Daten einer Gegend: eigene Tabelle, sonst aus den Welt-Daten (Tageswelt: himmel, boden, deko) ──
    function daten(platz) {
        if (GEGEND[platz]) return GEGEND[platz];
        let d = api.abgeleitet.get(platz);
        if (d) return d;
        const info = worldInfo(platz) || {};
        const leit = info.accent || '#ffd86b';
        const himmel = info.himmel || [dunkler(leit, 0.62), dunkler(leit, 0.2)];
        const boden = info.boden || [heller(leit, 0.1), dunkler(leit, 0.42)];
        const deko = info.deko || [];
        d = {
            h: himmel, hu: dunkler(boden[1], 0.3), b: boden, ak: leit,
            ma: [['felsen', 60, 1, dunkler(boden[0], 0.25)], ['kristall', 150, 1.1, leit],
                 ['koralle', 214, .9, leit], ['teich', 268, .6, dunkler(boden[1], 0.25)]],
            be: 'glitzer',
            em: deko.map((e, i) => [e, klemm(66 + i * 62, 24, ZW - 24), .34 + (i % 3) * .13, 24]),
        };
        api.abgeleitet.set(platz, d);
        return d;
    }

    // ── Eine Gegend in den Zwischenspeicher: Himmel, Huegel, Boden, stillstehende Wahrzeichen ──
    function malZone(g, x, d, keim) {
        const vorher = c, r = zufall(keim);
        c = g; HIMMEL = d.h[1];
        malHimmel(d, x);
        if (d.hu) malHuegel(x, d.hu, HH * 0.6, 26, r);
        malBoden(d, x);
        for (const m of (d.ma || [])) {
            if (ANIMIERT.has(m[0])) continue;
            const fn = MAL[m[0]];
            if (fn) fn(x + (m[1] === undefined ? ZW / 2 : m[1]), HH * (m[4] === undefined ? STAND : m[4]), m[2] || 1, m[3]);
        }
        c = vorher;
    }

    // ── Bewegung einer Gegend: nur die drei Gegenden am Rand und die sichtbaren ──
    function malBewegung(g, x, d) {
        const vorher = c;
        c = g;
        for (const m of (d.ma || [])) {
            if (!ANIMIERT.has(m[0])) continue;
            const fn = MAL[m[0]];
            if (fn) fn(x + (m[1] === undefined ? ZW / 2 : m[1]), HH * (m[4] === undefined ? STAND : m[4]), m[2] || 1, m[3]);
        }
        const bew = d.be && BEW[d.be];
        if (bew) bew(x, d);
        for (const e of (d.em || [])) {
            emo(e[0], x + e[1] + Math.sin(TT * 1.5 + e[1] * 0.07) * 7,
                HH * e[2] + Math.cos(TT * 2.1 + e[1] * 0.05) * 6, e[3] || 22, 0.95);
        }
        c = vorher;
    }

    function pufferBild(platz, d) {
        let e = api.puffer.get(platz);
        if (e) api.puffer.delete(platz);        // wer gebraucht wird, bleibt vorn
        if (!e) {
            e = { cv: document.createElement('canvas') };
            e.cv.width = Math.max(1, Math.round(ZW * api.dpr));
            e.cv.height = Math.max(1, Math.round(api.h * api.dpr));
            e.g = e.cv.getContext('2d');
        }
        api.puffer.set(platz, e);
        while (api.puffer.size > PUFFER_MAX) api.puffer.delete(api.puffer.keys().next().value);
        if (!e.fertig) {
            e.g.save();
            e.g.scale(api.dpr, api.dpr);
            malZone(e.g, 0, d, platz);
            e.g.restore();
            e.fertig = true;
        }
        return e.cv;
    }

    // ── Status einer Welt ──
    function frei(platz) { return platz <= ((typeof Game !== 'undefined' && Game.maxWorldUnlocked) || 0); }
    function geschafft(platz) {
        if (typeof Game === 'undefined' || !Game._getWorldReward) return false;
        const r = Game._getWorldReward(platz);
        return !!(r && r.claimed);
    }

    // ── Weg und Nadeln ──
    function xVon(i) { return i * ZW + ZW / 2; }
    function yVon(i) { return HH * (0.6 + Math.sin(i * 0.82) * 0.085); }

    function spuren(a, b) {
        c.beginPath();
        c.moveTo(xVon(a) - api.off - ZW * 0.6, yVon(a));
        c.lineTo(xVon(a) - api.off, yVon(a));
        for (let i = a + 1; i <= b; i++) {
            const px = xVon(i - 1) - api.off, py = yVon(i - 1);
            const px2 = xVon(i) - api.off, py2 = yVon(i);
            c.bezierCurveTo((px + px2) / 2, py, (px + px2) / 2, py2, px2, py2);
        }
        c.lineTo(xVon(b) - api.off + ZW * 0.6, yVon(b));
    }
    function wegZeichnen(a, b) {
        if (b < a) return;
        c.lineJoin = 'round'; c.lineCap = 'round';
        c.strokeStyle = 'rgba(6,4,18,0.32)'; c.lineWidth = 26; spuren(a, b); c.stroke();
        c.strokeStyle = '#efe0b4'; c.lineWidth = 20; spuren(a, b); c.stroke();
        c.strokeStyle = 'rgba(150,120,60,0.75)'; c.lineWidth = 3;
        c.setLineDash([9, 12]); spuren(a, b); c.stroke(); c.setLineDash([]);
    }

    function nadel(i) {
        const platz = api.plaetze[i];
        const info = worldInfo(platz) || {};
        const x = xVon(i) - api.off, fuss = yVon(i);
        if (x < -80 || x > api.w + 80) return;
        const zu = !frei(platz), done = geschafft(platz);
        const neu = !zu && !done && platz === ((typeof Game !== 'undefined' && Game.maxWorldUnlocked) || 0);
        const hopf = neu ? -Math.abs(Math.sin(TT * 2.6)) * 9 : 0;
        let neigung = 0;
        if (api.wackel === platz && TT - api.wackelZeit < 0.55) {
            neigung = Math.sin((TT - api.wackelZeit) * 34) * 0.18 * (1 - (TT - api.wackelZeit) / 0.55);
        }
        const kopf = fuss - 54 + hopf;
        c.save();
        c.translate(x, fuss); c.rotate(neigung); c.translate(-x, -fuss);
        c.fillStyle = 'rgba(6,4,18,0.3)';
        ell(x, fuss + 3, 16, 5);
        const farbe = zu ? '#8a8f9a' : (info.accent || '#a877ff');
        c.fillStyle = farbe; dr(x - 10, fuss - 12 + hopf, x + 10, fuss - 12 + hopf, x, fuss + hopf);
        if (api.sel === platz) {
            c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 3;
            c.setLineDash([6, 6]);
            c.beginPath(); c.arc(x, kopf, 28, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
        }
        c.fillStyle = '#ffffff'; kreis(x, kopf, 22);
        c.fillStyle = farbe; kreis(x, kopf, 18.5);
        c.fillStyle = mitAlpha('#ffffff', 0.28);
        c.beginPath(); c.arc(x, kopf, 18.5, Math.PI * 1.1, Math.PI * 1.9); c.fill();
        if (zu) emo('🔒', x, kopf + 1, 17);
        else txt(String(weltAnzeige(platz) || '?'), x, kopf + 1, 15, '#1b1024');
        if (done) emo('⭐', x + 19, kopf - 15, 19);
        if (neu) {
            c.fillStyle = '#ff3b5c'; rund(x - 20, kopf - 46, 40, 19, 10); c.fill();
            txt('NEU', x, kopf - 36, 11, '#ffffff');
        }
        const name = String(info.name || '');
        c.font = '900 12px ' + SCHRIFT;
        const breit = Math.min(ZW - 16, c.measureText(name).width + 18);
        c.fillStyle = 'rgba(12,8,26,0.74)';
        rund(x - breit / 2, fuss + 8, breit, 21, 11); c.fill();
        txt(name, x, fuss + 19, 12, '#f6f2ea');
        c.restore();
    }

    // ── Alles was im Bild passiert ──
    function zeichnen() {
        const g = api.ctx;
        if (!g || api.w < 2 || api.h < 2 || !api.plaetze.length) return;
        const vorher = c;
        const n = api.plaetze.length;
        const i0 = Math.max(0, Math.floor(api.off / ZW) - 1);
        const i1 = Math.min(n - 1, Math.ceil((api.off + api.w) / ZW) + 1);
        c = g; HH = api.h;
        g.save();
        g.scale(api.dpr, api.dpr);
        try {
            g.fillStyle = '#0b1020'; g.fillRect(0, 0, api.w, api.h);
            for (let i = i0; i <= i1; i++) {
                const platz = api.plaetze[i];
                const dx = Math.round(i * ZW - api.off);
                g.drawImage(pufferBild(platz, daten(platz)), dx, 0, ZW, api.h);
                if (!frei(platz)) { g.fillStyle = 'rgba(6,4,18,0.6)'; g.fillRect(dx, 0, ZW, api.h); }
            }
            wegZeichnen(i0, i1);
            for (let i = i0; i <= i1; i++) malBewegung(g, Math.round(i * ZW - api.off), daten(api.plaetze[i]));
            for (let i = i0; i <= i1; i++) nadel(i);
        } finally {                             // kein Weg darf den Massstab oder das Ziel c offen lassen
            g.restore();
            c = vorher;
        }
    }

    function groesse() {
        if (!api.feld || !api.cv) return false;
        const rechteck = api.feld.getBoundingClientRect();
        const w = Math.max(1, Math.round(rechteck.width));
        const h = Math.max(1, Math.round(rechteck.height));
        const takt = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
        if (w < 2 || h < 2) return false;       // unsichtbare Flaeche: nichts umstellen, nichts loeschen
        // Eine neu gebaute Seite bringt eine neue Leinwand in Grundgröße mit (300x150): dann immer neu einstellen,
        // auch wenn das Feld so groß ist wie beim letzten Besuch.
        const passt = api.cv.width === Math.round(w * takt) && api.cv.height === Math.round(h * takt);
        if (passt && w === api.w && h === api.h && takt === api.dpr) return false;
        api.w = w; api.h = h; api.dpr = takt;
        api.cv.width = Math.round(w * takt); api.cv.height = Math.round(h * takt);
        api.cv.style.width = w + 'px'; api.cv.style.height = h + 'px';
        api.puffer.clear();
        rand();
        return true;
    }
    function rand() {
        api.maxOff = Math.max(0, api.plaetze.length * ZW - api.w);
        api.off = klemm(api.off, 0, api.maxOff);
    }
    function setOff(v) { api.off = klemm(v, 0, api.maxOff); }
    function inDerMitte() {
        const ziel = Math.max(1, (typeof Game !== 'undefined' && Game.maxWorldUnlocked) || 1);
        let i = api.plaetze.indexOf(ziel);
        if (i < 0) i = api.plaetze.length - 1;
        HH = api.h;
        setOff(xVon(i) - api.w / 2);
    }

    function schleife(zeit) {
        api.raf = 0;
        if (!api.screen || !api.screen.classList.contains('show')) return;
        TT = (zeit || 0) / 1000;
        if (!api.drag && Math.abs(api.tempo) > 30) {
            setOff(api.off + api.tempo / 60);
            api.tempo *= 0.93;
        } else api.tempo = 0;
        groesse();
        zeichnen();
        api.raf = requestAnimationFrame(schleife);
    }
    function starten() {
        if (api.raf) return;
        api.raf = requestAnimationFrame(schleife);
    }

    // ── Die Welt-Karte unten ──
    function karteHtml() {
        return '<div class="wk-karte" id="wk-karte">' +
            '<button class="wk-zu" data-act="wkkartezu" aria-label="Karte schliessen">✕</button>' +
            '<div class="wk-em"></div>' +
            '<div class="wk-text"><div class="wk-n"></div><div class="wk-name"></div>' +
            '<div class="wk-boss"></div><div class="wk-bel"></div></div>' +
            '<button class="btn wk-los" data-act="wklos">LOS!</button></div>';
    }
    function karteAuf(platz) {
        api.sel = platz;
        const el = api.karte;
        if (!el) return;
        const info = worldInfo(platz) || {};
        const zahl = weltAnzeige(platz);
        const zu = !frei(platz);
        el.style.setProperty('--a', info.accent || '#a877ff');
        el.classList.add('show');
        el.querySelector('.wk-em').textContent = info.emoji || '🗺️';
        el.querySelector('.wk-n').textContent = zahl ? 'WELT ' + zahl : 'TRAINING';
        const name = String(info.name || '');
        el.querySelector('.wk-name').textContent =
            (typeof UI !== 'undefined' && UI._shy) ? UI._shy(name) : name;
        el.querySelector('.wk-boss').textContent = 'Boss: ' + (zu ? '???' : (info.boss || 'keiner'));
        const r = (typeof Game !== 'undefined' && Game._getWorldReward) ? Game._getWorldReward(platz) : null;
        el.querySelector('.wk-bel').textContent = r && r.claimed ? '✓ geschafft'
            : '🎁 ' + ((typeof UI !== 'undefined' && UI._rewardText) ? UI._rewardText(r) : 'Belohnung');
    }
    function karteZu() {
        api.sel = 0;
        if (api.karte) api.karte.classList.remove('show');
    }

    function nadelAn(x, y) {
        for (let i = 0; i < api.plaetze.length; i++) {
            const px = xVon(i) - api.off;
            if (px < -60 || px > api.w + 60) continue;
            if (Math.abs(x - px) < 30 && y > yVon(i) - 96 && y < yVon(i) + 32) return i;
        }
        return -1;
    }
    function antippen(e) {
        const rechteck = api.cv.getBoundingClientRect();
        const i = nadelAn(e.clientX - rechteck.left, e.clientY - rechteck.top);
        if (i < 0) { karteZu(); return; }
        const platz = api.plaetze[i];
        if (!frei(platz)) {
            api.wackel = platz; api.wackelZeit = TT;
            if (typeof Sound !== 'undefined' && Sound.dodge) Sound.dodge();
            karteZu();
            return;
        }
        if (typeof Sound !== 'undefined' && Sound.ui) Sound.ui();
        karteAuf(platz);
    }

    // ── Wischen und Antippen (der Zeiger darf beim Wischen keine Nadel ausloesen) ──
    function binden() {
        const el = api.screen;
        if (api.verbunden || !el) return;
        api.verbunden = true;
        el.addEventListener('pointerdown', e => {
            if (!api.cv || (e.target !== api.cv && !api.cv.contains(e.target))) return;
            if (e.target.closest && e.target.closest('.wk-karte')) return;
            api.drag = { x: e.clientX, y: e.clientY, von: api.off, weit: 0,
                letzterX: e.clientX, letzterZeit: performance.now(), v: 0 };
            if (api.cv.setPointerCapture) {
                try { api.cv.setPointerCapture(e.pointerId); } catch (fang) { }
            }
        }, { passive: true });
        el.addEventListener('pointermove', e => {
            const d = api.drag;
            if (!d) return;
            const dx = e.clientX - d.x;
            if (!d.weit && (Math.abs(dx) > 8 || Math.abs(e.clientY - d.y) > 8)) d.weit = 1;
            if (d.weit) {
                setOff(d.von - dx);
                const jetzt = performance.now();
                d.v = (d.letzterX - e.clientX) / Math.max(8, jetzt - d.letzterZeit) * 1000;
                d.letzterX = e.clientX; d.letzterZeit = jetzt;
            }
        }, { passive: true });
        const los = e => {
            const d = api.drag;
            api.drag = null;
            if (!d) return;
            if (d.weit) { api.tempo = klemm(d.v, -2600, 2600); return; }
            if (e.type === 'pointerup') antippen(e);
        };
        el.addEventListener('pointerup', los, { passive: true });
        el.addEventListener('pointercancel', los, { passive: true });
        if (typeof window !== 'undefined' && window.addEventListener) {
            window.addEventListener('resize', () => groesse());
        }
    }

    function zeigen(el) {
        api.screen = el;
        api.feld = el.querySelector('.wk-feld');
        api.cv = el.querySelector('.wk-leinwand');
        api.karte = el.querySelector('.wk-karte');
        if (!api.feld || !api.cv) return;
        api.ctx = api.cv.getContext('2d');
        api.plaetze = (typeof NORMALE_WELTEN !== 'undefined' ? NORMALE_WELTEN : []).slice();
        api.sel = 0; api.tempo = 0; api.drag = null; api.wackel = 0;
        binden();
        groesse();
        inDerMitte();
        starten();
        zeichnen();
    }

    return {
        zeigen: zeigen,
        karteZu: karteZu,
        karteHtml: karteHtml,
        zeichnen: zeichnen,
        selPlatz: () => api.sel,
        api: api,
    };
})();
