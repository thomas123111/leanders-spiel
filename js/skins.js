// ── Skins: Kostüme für Mark, Juri, das Schattenkrokodil und den kleinen Panda ──
// Wunsch von Leander (30.10.2026): die Figuren sollen andere Kleider tragen können.
// Ein Skin tut genau zwei Dinge: er tauscht die Farbtabelle der Figur (js/player.js,
// js/entities.js, js/pandafreund.js) und malt Zubehör über den Kopf. Mehr nicht - kein Skin
// macht eine Figur schneller, stärker oder widerstandsfähiger.
// Figuren, Formen und Farben stammen aus Claudes Bildervorschlag (13.10.2026, entwurf-skins.js).

// Der Vorschlag war in einem 200er-Feld gezeichnet und die Figur füllt es genauso wie ein
// Vorschau-Bild (js/ui-progress.js _drawHero): SKIN_FELD geteilt durch die Figurengröße plus
// Rand. Ein Zeichen-Pixel des Vorschlags ist deshalb so groß wie (größeste Seite + 18) / 200
// Welt-Einheiten – je Figur ein wenig anders (Mark 0,23, Juri 0,21). Zubehör steht unten in
// diesen Vorschlag-Pixeln, vom Kopfmitte aus gerechnet.
const SKIN_FELD = 200;
const SKIN_U = 0.23;      // Ersatz, wenn eine Figur ihre Größe nicht nennt
const SKIN_FIGUREN = ['mark', 'juri', 'croc', 'panda'];

// Hilfen zum Malen (stehen so im Vorschlag): Linienstil, Stern, Glitzerfunkel, Schneeflocke,bubble
function skinLn(c, w, col) { c.lineWidth = w; c.strokeStyle = col; c.lineJoin = 'round'; c.lineCap = 'round'; }

function skinStar(c, x, y, r, col, ink) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
        c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    c.closePath();
    c.fillStyle = col;
    c.fill();
    if (ink) { skinLn(c, 1.5, ink); c.stroke(); }
}

function skinSparkle(c, x, y, r, col) {
    c.fillStyle = col || '#fffbe0';
    c.beginPath();
    c.moveTo(x, y - r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.quadraticCurveTo(x, y, x, y + r);
    c.quadraticCurveTo(x, y, x - r, y);
    c.quadraticCurveTo(x, y, x, y - r);
    c.fill();
}

function skinSnowflake(c, x, y, r) {
    skinLn(c, 1.6, '#ffffff');
    for (let i = 0; i < 3; i++) {
        const a = i * Math.PI / 3;
        c.beginPath();
        c.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r);
        c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
        c.stroke();
    }
}

// Glas-Helm wie im Vorschlag: Blase, Glanzlicht, Halsring
function skinBubble(c, x, y, r) {
    c.fillStyle = 'rgba(190,230,255,0.22)';
    skinLn(c, 3, 'rgba(225,245,255,0.95)');
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.75)';
    c.beginPath();
    c.ellipse(x - r * 0.45, y - r * 0.45, r * 0.18, r * 0.32, -0.7, 0, TAU);
    c.fill();
    c.fillStyle = '#c9d3e6';
    skinLn(c, 2, '#6b7a99');
    c.beginPath();
    c.ellipse(x, y + r * 0.92, r * 0.62, r * 0.16, 0, 0, TAU);
    c.fill();
    c.stroke();
}

// Weihnachtsmütze (Advents-Skins): roter Sack mit weißem Bund und Bommel, wie im Vorschlag
function skinSanta(c, x, y, w, tilt) {
    c.save();
    c.translate(x, y);
    c.rotate(tilt || 0);
    c.fillStyle = '#e32636';
    skinLn(c, 2.5, '#7a0c16');
    c.beginPath();
    c.moveTo(-w * 0.5, 0);
    c.quadraticCurveTo(-w * 0.1, -w, w * 0.55, -w * 0.75);
    c.quadraticCurveTo(w * 0.25, -w * 0.4, w * 0.5, 0);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = '#ffffff';
    skinLn(c, 2, '#c9d3e6');
    c.beginPath();
    c.ellipse(0, 0, w * 0.6, w * 0.16, 0, 0, TAU);
    c.fill();
    c.stroke();
    c.beginPath();
    c.arc(w * 0.58, -w * 0.75, w * 0.14, 0, TAU);
    c.fill();
    c.stroke();
    c.restore();
}

// Geweih (Rentier-Juri): zwei Stangen mit je zwei Enden, Zahlen wie im Vorschlag skins-alle.js
function skinGeweih(c) {
    skinLn(c, 6, '#7a4a22');
    for (const sgn of [-1, 1]) {
        c.beginPath();
        c.moveTo(sgn * 22, -30);
        c.quadraticCurveTo(sgn * 34, -70, sgn * 30, -92);
        c.moveTo(sgn * 30, -62);
        c.lineTo(sgn * 50, -74);
        c.moveTo(sgn * 32, -78);
        c.lineTo(sgn * 16, -90);
        c.stroke();
    }
}

// ── Malhilfen der neuen Skins (Entwurf skins-neu.js von Claude, 01.12.2026) ──
// Alle Namen tragen die Vorsilbe skin, damit sie nichts im globalen Raum verdecken.
// Füllt den gerade offenen Pfad und umrandet ihn, wenn eine Tinte dazugehört.
function skinFillStroke(c, fill, ink, w) {
    c.fillStyle = fill;
    if (ink) skinLn(c, w || 2.5, ink);
    c.fill();
    if (ink) c.stroke();
}

// Augenklappe mit Band über dem Kopf
function skinAugenklappe(c, x, y) {
    skinLn(c, 3, '#111');
    c.beginPath();
    c.moveTo(-44, -26);
    c.lineTo(44, -4);
    c.stroke();
    c.beginPath();
    c.ellipse(x, y, 9, 8, 0, 0, TAU);
    skinFillStroke(c, '#111');
}

// Dreispitz mit weissem Totenkopf
function skinDreispitz(c, farbe) {
    c.beginPath(); c.moveTo(-54, -22); c.quadraticCurveTo(0, -74, 56, -22); c.quadraticCurveTo(0, -34, -54, -22); skinFillStroke(c, farbe, '#0a0503');
    c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -42, 6, 0, TAU); c.fill();
    skinLn(c, 2, '#fff'); c.beginPath(); c.moveTo(-7, -34); c.lineTo(7, -28); c.moveTo(7, -34); c.lineTo(-7, -28); c.stroke();
}

// ein Blatt mit Mittelrippe, gedreht um (x,y)
function skinBlatt(c, x, y, r, w, col, ink) {
    c.save(); c.translate(x, y); c.rotate(w);
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(r * 0.5, -r * 0.5, r, 0); c.quadraticCurveTo(r * 0.5, r * 0.5, 0, 0); skinFillStroke(c, col, ink, 1.5);
    skinLn(c, 1, ink); c.beginPath(); c.moveTo(0, 0); c.lineTo(r * 0.85, 0); c.stroke(); c.restore();
}

// fünf Blätter um eine gelbe Mitte
function skinBluete(c, x, y, r, col) {
    c.fillStyle = col;
    for (let i = 0; i < 5; i++) { const a = i * TAU / 5; c.beginPath(); c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.75, 0, TAU); c.fill(); }
    c.fillStyle = '#ffe14d'; c.beginPath(); c.arc(x, y, r * 0.6, 0, TAU); c.fill();
}

// hohe Kochmütze: Bund und drei Wattebausche
function skinKochmuetze(c) {
    c.beginPath(); c.rect(-30, -40, 60, 16); skinFillStroke(c, '#fff', '#9aa6bf');
    c.beginPath(); c.arc(-20, -50, 16, 0, TAU); c.arc(0, -60, 19, 0, TAU); c.arc(20, -50, 16, 0, TAU); skinFillStroke(c, '#fff', '#9aa6bf');
}

// Superhelden-Augenmaske
function skinMaske(c, col) {
    c.beginPath(); c.moveTo(-40, -14); c.quadraticCurveTo(0, -24, 42, -14); c.quadraticCurveTo(44, 0, 30, 2); c.quadraticCurveTo(0, -6, -28, 2); c.quadraticCurveTo(-42, 0, -40, -14); skinFillStroke(c, col, '#111', 2);
}

// Umhang, der nach hinten-unten fällt
function skinCape(c, col, ink) {
    c.beginPath(); c.moveTo(-30, 40); c.quadraticCurveTo(-80, 80, -70, 112); c.lineTo(10, 104); c.quadraticCurveTo(-10, 70, 20, 40); c.closePath(); skinFillStroke(c, col, ink);
}

// Dino-Kapuze mit weißen Zähnen und gelben Stacheln
function skinDinokapuze(c, col, ink) {
    c.beginPath(); c.arc(0, -6, 54, Math.PI * 1.02, Math.PI * 1.98); c.lineTo(52, 4); c.quadraticCurveTo(0, -20, -52, 4); c.closePath(); skinFillStroke(c, col, ink);
    c.fillStyle = '#ffd23f';
    for (let i = 0; i < 4; i++) { const a = Math.PI * (1.15 + i * 0.22); const x = Math.cos(a) * 54, y = -6 + Math.sin(a) * 54; c.beginPath(); c.moveTo(x - 7, y + 4); c.lineTo(x * 1.25, y * 1.25 - 6); c.lineTo(x + 7, y + 4); c.fill(); }
    c.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-40 + i * 20, 0); c.lineTo(-33 + i * 20, 10); c.lineTo(-26 + i * 20, 0); c.fill(); }
}

// runder Helm, optional mit Visier-Schlitz
function skinHelm(c, col, ink, visier) {
    c.beginPath(); c.moveTo(-48, -6); c.quadraticCurveTo(-48, -60, 0, -60); c.quadraticCurveTo(48, -60, 48, -6); c.closePath(); skinFillStroke(c, col, ink);
    if (visier) { c.beginPath(); c.rect(-10, -24, 58, 14); skinFillStroke(c, visier, ink, 2); }
}

// Spinnweben-Ecke aus vier Speichen und drei Bögen
function skinSpinnweben(c, x, y, r) {
    skinLn(c, 1.2, 'rgba(230,230,255,0.8)');
    for (let i = 0; i < 4; i++) { const a = Math.PI * (0.5 + i / 6); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.stroke(); }
    for (let k = 1; k <= 3; k++) {
        c.beginPath();
        for (let i = 0; i < 4; i++) { const a = Math.PI * (0.5 + i / 6); const p = [x + Math.cos(a) * r * k / 3, y + Math.sin(a) * r * k / 3]; i ? c.lineTo(...p) : c.moveTo(...p); }
        c.stroke();
    }
}

// kleine Fledermaus als Silhouette
function skinFledermaus(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s); c.beginPath();
    c.moveTo(0, 0); c.quadraticCurveTo(-10, -12, -24, -6); c.quadraticCurveTo(-18, 0, -20, 6); c.quadraticCurveTo(-10, 2, 0, 8);
    c.quadraticCurveTo(10, 2, 20, 6); c.quadraticCurveTo(18, 0, 24, -6); c.quadraticCurveTo(10, -12, 0, 0); skinFillStroke(c, '#1a1028'); c.restore();
}

// ── Die Skins ──
// farben = Werte, die über die Farbtabelle der Figur gelegt werden (Rest bleibt, wie sie ist).
// hinten = wird vor der Figur gemalt (hinter ihr), vorn = nach der Figur.
// geheim = gibt es nur als Belohnung (Advent): erst in der Auswahl, sobald man sie besitzt.
// Zubehör-Koordinaten: Vorschlag-Pixel vom Mittelpunkt des Kopfes aus, x zeigt nach vorn
// (die Zeichnung spiegelt es von selbst, wenn die Figur nach links schaut).
const SKIN_LISTE = [
    {
        id: 'mark-ninja', figur: 'mark', name: 'Ninja-Mark', emoji: '🥷', herkunft: 'shop', preis: 300,
        text: 'Dunkles Gewand, rotes Stirnband, Maske über dem Maul.',
        farben: {
            cap: '#2a2a36', capDark: '#14141c', capInk: '#05050a', capSeam: 'rgba(0,0,0,0.6)',
            shirt: '#262632', shirtLight: 'rgba(255,255,255,0.25)', jeans: '#1d1d28',
            shoe: '#22222c', sole: '#3a3a48', soleInk: '#111',
        },
        vorn: c => {
            skinLn(c, 9, '#e0262f');
            c.beginPath();
            c.moveTo(-34, 2);
            c.quadraticCurveTo(0, -4, 36, 2);
            c.stroke();
            skinLn(c, 6, '#e0262f');
            c.beginPath();
            c.moveTo(-34, 2);
            c.quadraticCurveTo(-52, 8, -60, 22);
            c.moveTo(-34, 2);
            c.quadraticCurveTo(-48, 18, -50, 34);
            c.stroke();
            c.fillStyle = '#262632';
            skinLn(c, 2, '#05050a');
            c.beginPath();
            c.moveTo(-24, 22);
            c.quadraticCurveTo(0, 18, 26, 22);
            c.quadraticCurveTo(24, 44, 0, 46);
            c.quadraticCurveTo(-22, 44, -24, 22);
            c.fill();
            c.stroke();
        },
    },
    {
        id: 'mark-astro', figur: 'mark', name: 'Astronauten-Mark', emoji: '🚀', herkunft: 'shop', preis: 300,
        text: 'Weißer Overall und eine Glaskuppel um den Kopf.',
        farben: {
            cap: '#f4f6fb', capDark: '#c3cad8', capInk: '#6b7a99', capSeam: 'rgba(80,90,120,0.5)',
            shirt: '#eef1f8', shirtLight: 'rgba(120,140,180,0.6)', jeans: '#d5dbe8',
            shoe: '#9aa6bf', sole: '#ffffff',
        },
        vorn: c => {
            skinBubble(c, 0, 4, 46);
            c.fillStyle = '#2f6bff';
            c.beginPath();
            c.arc(-14, 78, 6, 0, TAU);
            c.fill();
            skinStar(c, -14, 78, 4, '#ffffff');
        },
    },
    {
        id: 'mark-pirat', figur: 'mark', name: 'Pirat-Mark', emoji: '🏴‍☠️', herkunft: 'shop', preis: 300,
        text: 'Dreispitz mit Totenkopf, Augenklappe, gestreiftes Hemd.',
        farben: {
            cap: '#2b1a12', capDark: '#160c07', capInk: '#0a0503', capSeam: 'rgba(0,0,0,0.6)',
            shirt: '#f2efe6', shirtLight: 'rgba(200,30,40,0.9)', jeans: '#5a3b22', shoe: '#2b1a12',
        },
        vorn: c => {
            c.fillStyle = '#2b1a12';
            skinLn(c, 2.5, '#0a0503');
            c.beginPath();
            c.moveTo(-52, -18);
            c.quadraticCurveTo(0, -70, 54, -18);
            c.quadraticCurveTo(0, -30, -52, -18);
            c.fill();
            c.stroke();
            c.fillStyle = '#ffffff';
            c.beginPath();
            c.arc(0, -38, 6, 0, TAU);
            c.fill();
            skinLn(c, 2, '#ffffff');
            c.beginPath();
            c.moveTo(-7, -30);
            c.lineTo(7, -24);
            c.moveTo(7, -30);
            c.lineTo(-7, -24);
            c.stroke();
            skinLn(c, 2.5, '#111');
            c.beginPath();
            c.moveTo(-30, -6);
            c.lineTo(30, 22);
            c.stroke();
            c.fillStyle = '#111';
            c.beginPath();
            c.ellipse(8, 10, 9, 8, 0.3, 0, TAU);
            c.fill();
            skinLn(c, 3, '#c81e28');
            for (let i = 0; i < 3; i++) {
                c.beginPath();
                c.moveTo(-16, 62 + i * 9);
                c.lineTo(16, 62 + i * 9);
                c.stroke();
            }
        },
    },
    {
        id: 'mark-gold', figur: 'mark', name: 'Goldener Mark', emoji: '🥇', herkunft: 'shop', preis: 1000,
        text: 'Komplett aus Gold, mit Funkeln um ihn herum.',
        farben: {
            cap: '#ffd23f', capDark: '#c99400', capInk: '#7a5600', capSeam: 'rgba(120,80,0,0.6)',
            shirt: '#ffc928', shirtLight: 'rgba(255,255,220,0.9)', jeans: '#e0a800',
            shoe: '#b88600', sole: '#fff1a8', hair: '#d9a000', hairDark: '#a87600', hairLine: '#b88600',
            kart: '#ffd23f', kartSide: '#c99400', kartInk: '#7a5600',
        },
        vorn: c => {
            skinSparkle(c, -40, -10, 9);
            skinSparkle(c, 44, 50, 7);
            skinSparkle(c, -30, 100, 6);
            skinSparkle(c, 30, -30, 5);
        },
    },
    {
        id: 'mark-weihnacht', figur: 'mark', name: 'Weihnachtsmann-Mark', emoji: '🎅',
        herkunft: 'advent', geheim: true,
        text: 'Roter Anzug, weiße Watte, Rauschebart und eine Mütze mit Bommel.',
        farben: {
            cap: '#e32636', capDark: '#a3121c', capInk: '#6e0a14', capSeam: 'rgba(110,10,20,0.55)',
            shirt: '#e32636', shirtLight: 'rgba(255,255,255,0.95)', jeans: '#c41e2c',
            shoe: '#1d1d24', sole: '#f4f7ff', soleInk: '#8a93a8',
        },
        vorn: c => {
            skinSanta(c, 2, -12, 50, 0.15);
            // Rauschebart
            c.fillStyle = '#ffffff';
            skinLn(c, 2, '#c9d3e6');
            c.beginPath();
            c.moveTo(-24, 26);
            c.quadraticCurveTo(-26, 58, 0, 64);
            c.quadraticCurveTo(28, 58, 26, 26);
            c.quadraticCurveTo(0, 40, -24, 26);
            c.fill();
            c.stroke();
            // Gürtel mit Schnalle
            c.fillStyle = '#1d1d24';
            c.fillRect(-22, 84, 44, 7);
            c.fillStyle = '#ffd23f';
            c.fillRect(-5, 83, 10, 9);
        },
    },
    {
        id: 'mark-chamaeleon', figur: 'mark', name: 'Chamäleon-Mark', emoji: '🦎', herkunft: 'shop', preis: 300,
        text: 'Grüne Schuppenhaut, Kamm auf dem Kopf, eingerollter Schwanz.',
        farben: {
            skin: '#8fdc5a', skinInk: '#2f7a2a', nose: '#6fc04a', blush: 'rgba(255,200,60,0.45)',
            hair: '#3fa03a', hairDark: '#2a7a2a', hairLine: '#226a22', headInk: '#1f5a1f',
            iris: '#ff8a1f', eyeInk: '#1f5a1f',
            cap: '#3fb04a', capDark: '#2a8a36', capInk: '#155a20', capSeam: 'rgba(0,60,0,0.5)',
            shirt: '#ffb02e', shirtLight: 'rgba(255,255,255,0.45)', jeans: '#2a7a6a', shoe: '#1f5a3a',
        },
        vorn: c => {
            skinLn(c, 9, '#3fb04a'); c.beginPath(); c.moveTo(-36, 96); c.quadraticCurveTo(-78, 104, -76, 74); c.arc(-62, 74, 14, Math.PI, Math.PI * 2.7); c.stroke();
            c.fillStyle = '#ffb02e'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-34 + i * 18, -40 - (i % 2) * 4); c.lineTo(-25 + i * 18, -62 - (i % 2) * 6); c.lineTo(-16 + i * 18, -40); c.fill(); }
            c.fillStyle = 'rgba(30,110,40,0.55)'; for (const [x, y] of [[-26, 10], [-34, 30], [24, 34], [-12, 48]]) { c.beginPath(); c.arc(x, y, 4, 0, TAU); c.fill(); }
        },
    },
    {
        id: 'mark-ritter', figur: 'mark', name: 'Ritter-Mark', emoji: '🛡️', herkunft: 'shop', preis: 300,
        text: 'Silberner Helm mit rotem Federbusch, Brustpanzer mit Wappen.',
        farben: {
            cap: '#c9d1de', capDark: '#8a95a8', capInk: '#4a5468', capSeam: 'rgba(60,70,90,0.5)',
            shirt: '#b8c2d2', shirtLight: 'rgba(255,255,255,0.7)', jeans: '#4a5468', shoe: '#6a7488',
        },
        vorn: c => {
            skinHelm(c, '#c9d1de', '#4a5468');
            skinLn(c, 3, '#4a5468'); for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(14 + i * 10, -16); c.lineTo(14 + i * 10, -4); c.stroke(); }
            c.fillStyle = '#e0262f'; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(-6 - i * 9, -66 + i * 3, 9, 16, -0.6 - i * 0.2, 0, TAU); c.fill(); }
            c.beginPath(); c.moveTo(-14, 54); c.lineTo(14, 54); c.lineTo(14, 70); c.quadraticCurveTo(0, 82, -14, 70); c.closePath(); skinFillStroke(c, '#2f6bff', '#1a2a6a', 2);
            skinStar(c, 0, 64, 6, '#ffd23f');
        },
    },
    {
        id: 'mark-cowboy', figur: 'mark', name: 'Cowboy-Mark', emoji: '🤠', herkunft: 'shop', preis: 300,
        text: 'Brauner Cowboyhut, rotes Halstuch, Sheriffstern.',
        farben: {
            cap: '#a0642a', capDark: '#6a3e18', capInk: '#3a200a', capSeam: 'rgba(60,30,10,0.5)',
            shirt: '#d8452a', shirtLight: 'rgba(255,230,200,0.6)', jeans: '#2f4a7a', shoe: '#6a3e18',
        },
        vorn: c => {
            c.beginPath(); c.ellipse(0, -24, 66, 12, 0, 0, TAU); skinFillStroke(c, '#a0642a', '#3a200a');
            c.beginPath(); c.moveTo(-30, -26); c.quadraticCurveTo(-34, -66, -10, -60); c.quadraticCurveTo(0, -52, 10, -60); c.quadraticCurveTo(34, -66, 30, -26); c.closePath(); skinFillStroke(c, '#a0642a', '#3a200a');
            skinLn(c, 5, '#3a200a'); c.beginPath(); c.moveTo(-30, -32); c.lineTo(30, -32); c.stroke();
            c.beginPath(); c.moveTo(-22, 40); c.lineTo(22, 40); c.lineTo(0, 58); c.closePath(); skinFillStroke(c, '#e0262f', '#7a1010', 2);
            skinStar(c, -16, 70, 8, '#ffd23f', '#a86a00');
        },
    },
    {
        id: 'mark-dino', figur: 'mark', name: 'Dino-Mark', emoji: '🦖', herkunft: 'shop', preis: 300,
        text: 'Grüne Dino-Kapuze mit Zähnen und gelben Stacheln.',
        farben: {
            cap: '#4fb04a', capDark: '#2f8a36', capInk: '#155a20', shirt: '#4fb04a',
            shirtLight: 'rgba(230,255,180,0.6)', jeans: '#2f8a36', shoe: '#ffd23f',
        },
        vorn: c => skinDinokapuze(c, '#4fb04a', '#155a20'),
    },
    {
        id: 'mark-detektiv', figur: 'mark', name: 'Detektiv-Mark', emoji: '🔍', herkunft: 'shop', preis: 300,
        text: 'Karierte Mütze, beiger Mantel und eine große Lupe.',
        farben: {
            cap: '#8a7458', capDark: '#5a4a38', capInk: '#2a2018', capSeam: 'rgba(40,30,20,0.6)',
            shirt: '#d8c49a', shirtLight: 'rgba(120,90,50,0.5)', jeans: '#4a3a2a', shoe: '#2a2018',
        },
        vorn: c => {
            c.beginPath(); c.ellipse(0, -30, 46, 26, 0, Math.PI, TAU); c.closePath(); skinFillStroke(c, '#8a7458', '#2a2018');
            skinLn(c, 1.5, '#5a4a38'); for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 12, -30); c.lineTo(i * 12 + 6, -54); c.stroke(); }
            c.beginPath(); c.ellipse(36, -28, 22, 7, 0, 0, TAU); skinFillStroke(c, '#8a7458', '#2a2018');
            skinLn(c, 7, '#6a3e18'); c.beginPath(); c.moveTo(50, 70); c.lineTo(66, 92); c.stroke();
            c.beginPath(); c.arc(44, 60, 16, 0, TAU); skinFillStroke(c, 'rgba(180,230,255,0.55)', '#c9a24a', 5);
        },
    },
    {
        id: 'mark-rennfahrer', figur: 'mark', name: 'Rennfahrer-Mark', emoji: '🏎️', herkunft: 'shop', preis: 300,
        text: 'Glänzender Rennhelm mit Visier, Rennanzug mit Startnummer.',
        farben: {
            cap: '#ffd23f', capDark: '#d8a000', capInk: '#6a4a00', shirt: '#ffffff',
            shirtLight: 'rgba(230,40,50,0.9)', jeans: '#e0262f', shoe: '#1a1a24',
        },
        vorn: c => {
            skinHelm(c, '#ffd23f', '#6a4a00', 'rgba(40,60,120,0.85)');
            skinLn(c, 6, '#e0262f'); c.beginPath(); c.moveTo(-40, -40); c.quadraticCurveTo(0, -62, 40, -40); c.stroke();
            c.beginPath(); c.arc(-14, 66, 11, 0, TAU); skinFillStroke(c, '#fff', '#111', 2);
            c.fillStyle = '#111'; c.font = '900 14px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('1', -14, 67);
        },
    },
    {
        id: 'juri-zauberer', figur: 'juri', name: 'Zauberer-Juri', emoji: '🧙', herkunft: 'shop', preis: 300,
        text: 'Violetter Hut mit Sternen, Anzug in derselben Farbe.',
        farben: { shoe: '#710cff', shoeInk: '#330e68', stripe: '#7a1bff', suitInk: '#3b1a68' },
        vorn: c => {
            c.fillStyle = '#6a3df0';
            skinLn(c, 2.5, '#2a1270');
            c.beginPath();
            c.moveTo(-42, -24);
            c.lineTo(4, -62);
            c.lineTo(46, -22);
            c.quadraticCurveTo(0, -34, -42, -24);
            c.fill();
            c.stroke();
            c.fillStyle = '#8f6bff';
            c.beginPath();
            c.ellipse(2, -24, 50, 9, 0, 0, TAU);
            c.fill();
            c.stroke();
            skinStar(c, -4, -42, 8, '#ffe14d', '#a86a00');
            skinStar(c, 14, -54, 5, '#ffe14d');
            skinStar(c, 18, -36, 4, '#ffe14d');
        },
    },
    {
        id: 'juri-feuerwehr', figur: 'juri', name: 'Feuerwehr-Juri', emoji: '🚒', herkunft: 'shop', preis: 300,
        text: 'Roter Schutzhelm und gelbe Einsatzkleidung.',
        farben: {
            shoe: '#2e3f60', shoeInk: '#2e3f60', suit: '#f9ce1f', stripe: '#2e3f60',
            suitInk: '#2e3f60', glove: '#f9ce1f',
        },
        vorn: c => {
            c.fillStyle = '#e0262f';
            skinLn(c, 2.5, '#6e0a14');
            c.beginPath();
            c.moveTo(-46, -16);
            c.quadraticCurveTo(-44, -50, 0, -52);
            c.quadraticCurveTo(44, -50, 46, -16);
            c.closePath();
            c.fill();
            c.stroke();
            c.beginPath();
            c.ellipse(0, -14, 58, 10, 0, 0, TAU);
            c.fill();
            c.stroke();
            c.fillStyle = '#ffd23f';
            c.beginPath();
            c.moveTo(-9, -46);
            c.lineTo(9, -46);
            c.lineTo(7, -30);
            c.lineTo(-7, -30);
            c.closePath();
            c.fill();
            skinLn(c, 1.5, '#7a5600');
            c.stroke();
        },
    },
    {
        id: 'juri-superheld', figur: 'juri', name: 'Superheld-Juri', emoji: '🦸', herkunft: 'shop', preis: 300,
        text: 'Umhang, Maske und ein goldenes Zeichen auf der Brust.',
        farben: {
            shoe: '#124eda', shoeInk: '#082260', suit: '#5a83e2', stripe: '#1352e6',
            suitInk: '#09266a', glove: '#5a83e2',
        },
        hinten: c => {
            c.fillStyle = '#e0262f';
            skinLn(c, 2.5, '#6e0a14');
            c.beginPath();
            c.moveTo(-30, 34);
            c.quadraticCurveTo(-66, 82, -54, 120);
            c.lineTo(54, 120);
            c.quadraticCurveTo(66, 82, 30, 34);
            c.closePath();
            c.fill();
            c.stroke();
        },
        vorn: c => {
            c.fillStyle = '#1a1a3a';
            skinLn(c, 2, '#000');
            c.beginPath();
            c.moveTo(-34, -6);
            c.quadraticCurveTo(0, -16, 34, -6);
            c.lineTo(30, 10);
            c.quadraticCurveTo(0, 2, -30, 10);
            c.closePath();
            c.fill();
            c.stroke();
            c.fillStyle = '#fff';
            c.beginPath();
            c.ellipse(-13, 1, 7, 5, 0, 0, TAU);
            c.ellipse(13, 1, 7, 5, 0, 0, TAU);
            c.fill();
            c.fillStyle = '#ffd23f';
            skinLn(c, 2, '#a86a00');
            c.beginPath();
            c.moveTo(0, 54);
            c.lineTo(13, 64);
            c.lineTo(0, 76);
            c.lineTo(-13, 64);
            c.closePath();
            c.fill();
            c.stroke();
        },
    },
    {
        id: 'juri-eis', figur: 'juri', name: 'Eis-Juri', emoji: '❄️', herkunft: 'event', hinweis: 'Weihnachtssaison · Gold',
        text: 'Alles aus Eis, mit Schneeflocken in der Luft.',
        farben: {
            shoe: '#93d1f0', shoeInk: '#3fade4', suit: '#f5f8fa', stripe: '#9cd5f1', suitInk: '#56aad4',
            button1: '#93d1f0', button2: '#95d2f0', glove: '#f5f8fa', gloveInk: '#a4b2b9',
            collar: '#b4dff4', collarInk: '#58b1dd', hair: '#86cbee', hairInk: '#3fade4',
            face: '#d9effa', faceInk: '#68aed1', blush: '#b9e1f5', nose: '#8dceef', noseInk: '#3cabe3',
        },
        vorn: c => {
            skinSnowflake(c, -60, -18, 9);
            skinSnowflake(c, 65, 12, 7);
            skinSnowflake(c, -62, 82, 6);
            skinSnowflake(c, 60, 102, 8);
        },
    },
    {
        id: 'juri-rentier', figur: 'juri', name: 'Rentier-Juri', emoji: '🦌',
        herkunft: 'advent', geheim: true,
        text: 'Braunes Fell, ein Geweih und ein Glöckchen am Hals.',
        farben: {
            suit: '#d39b69', stripe: '#865427', suitInk: '#573618', button1: '#ffd23f', button2: '#ffd23f',
            glove: '#d39b69', gloveInk: '#6b4a2a', collar: '#c41e2c', collarInk: '#6e0a14',
            shoe: '#865427', shoeInk: '#573618', hair: '#875a33', hairInk: '#522a08',
        },
        vorn: c => {
            skinGeweih(c);
            // Glöckchen am Hals
            c.fillStyle = '#ffd23f';
            skinLn(c, 2, '#8a6a00');
            for (let i = 0; i < 4; i++) {
                c.beginPath();
                c.arc(-21 + i * 14, 40, 4.5, 0, TAU);
                c.fill();
                c.stroke();
            }
        },
    },
    {
        id: 'juri-koch', figur: 'juri', name: 'Koch-Juri', emoji: '👨‍🍳', herkunft: 'shop', preis: 300,
        text: 'Hohe Kochmütze, weiße Jacke, Kochlöffel.',
        farben: { suit: '#ffffff', stripe: '#e0262f', suitInk: '#6b6f8a', shoe: '#2a2a36', shoeInk: '#111' },
        vorn: c => {
            skinKochmuetze(c); skinLn(c, 5, '#c98a4a'); c.beginPath(); c.moveTo(40, 40); c.lineTo(58, 86); c.stroke();
            c.beginPath(); c.ellipse(38, 34, 8, 11, 0.3, 0, TAU); skinFillStroke(c, '#c98a4a', '#7a4a1a', 2);
        },
    },
    {
        id: 'juri-taucher', figur: 'juri', name: 'Taucher-Juri', emoji: '🤿', herkunft: 'shop', preis: 300,
        text: 'Taucherbrille, Schnorchel und ein blauer Neoprenanzug.',
        farben: { suit: '#1f5aa8', stripe: '#ffd23f', suitInk: '#0f2a5a', shoe: '#ffd23f', shoeInk: '#8a6a00', glove: '#1f5aa8' },
        vorn: c => {
            skinLn(c, 5, '#111'); c.beginPath(); c.moveTo(-48, -14); c.lineTo(48, -14); c.stroke();
            c.beginPath(); c.ellipse(16, -12, 26, 14, 0, 0, TAU); skinFillStroke(c, 'rgba(140,220,255,0.55)', '#ffd23f', 5);
            skinLn(c, 7, '#ff6a2b'); c.beginPath(); c.moveTo(-34, 20); c.lineTo(-40, -40); c.quadraticCurveTo(-40, -52, -30, -52); c.stroke();
            c.fillStyle = 'rgba(200,240,255,0.8)'; for (const [x, y, r] of [[-24, -66, 5], [-16, -80, 4], [-26, -92, 3]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
        },
    },
    {
        id: 'juri-roboter', figur: 'juri', name: 'Roboter-Juri', emoji: '🤖', herkunft: 'shop', preis: 300,
        text: 'Blechanzug mit Schrauben, Antenne und Leuchtaugen.',
        farben: { suit: '#c4c9d1', stripe: '#5e6978', suitInk: '#3a4250', shoe: '#5e6978', shoeInk: '#25292f', glove: '#9aa6bf', button1: '#ff4d4d', button2: '#5fe06b' },
        vorn: c => {
            c.beginPath(); c.rect(-40, -10, 80, 14); skinFillStroke(c, 'rgba(80,240,255,0.85)', '#3a4250', 2);
            skinLn(c, 3, '#3a4250'); c.beginPath(); c.moveTo(0, -46); c.lineTo(0, -66); c.stroke();
            c.fillStyle = '#ff4d4d'; c.beginPath(); c.arc(0, -68, 5, 0, TAU); c.fill();
            for (const [x, y] of [[-44, -30], [44, -30]]) { c.beginPath(); c.arc(x, y, 7, 0, TAU); skinFillStroke(c, '#9aa6bf', '#3a4250', 2); }
        },
    },
    {
        id: 'juri-geist', figur: 'juri', name: 'Geister-Juri', emoji: '👻', herkunft: 'shop', preis: 300,
        text: 'Schwebendes Geisterlaken mit Kette, ganz in Weiß-Lila.',
        farben: { suit: '#e8e0ff', stripe: '#a877ff', suitInk: '#6a4aa8', shoe: '#a877ff', shoeInk: '#4a2a8a', glove: '#e8e0ff', collar: '#c9b8ff' },
        vorn: c => {
            c.globalAlpha = 0.8; c.beginPath(); c.moveTo(-50, -10); c.quadraticCurveTo(-50, -66, 0, -66); c.quadraticCurveTo(50, -66, 50, -10);
            for (let i = 0; i < 5; i++) c.quadraticCurveTo(40 - i * 20, 4, 30 - i * 20, -8); c.closePath(); skinFillStroke(c, '#f4f0ff', '#a877ff'); c.globalAlpha = 1;
            c.fillStyle = '#1a1028'; c.beginPath(); c.ellipse(-4, -34, 6, 9, 0, 0, TAU); c.ellipse(20, -34, 6, 9, 0, 0, TAU); c.fill();
            skinLn(c, 3, '#9aa6bf'); for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(-30 + i * 10, 80, 5, 3, 0, 0, TAU); c.stroke(); }
        },
    },
    {
        id: 'juri-forscher', figur: 'juri', name: 'Forscher-Juri', emoji: '🧭', herkunft: 'shop', preis: 300,
        text: 'Tropenhelm, Fernglas und eine Weste mit vielen Taschen.',
        farben: { suit: '#d8c49a', stripe: '#6a7a3a', suitInk: '#5a4a2a', shoe: '#6a3e18', shoeInk: '#3a200a' },
        vorn: c => {
            c.beginPath(); c.ellipse(0, -24, 58, 10, 0, 0, TAU); skinFillStroke(c, '#e8d8a8', '#7a6a3a');
            c.beginPath(); c.ellipse(0, -30, 40, 30, 0, Math.PI, TAU); c.closePath(); skinFillStroke(c, '#e8d8a8', '#7a6a3a');
            skinLn(c, 4, '#6a7a3a'); c.beginPath(); c.moveTo(-40, -32); c.lineTo(40, -32); c.stroke();
            for (const x of [-12, 8]) { c.beginPath(); c.rect(x, 50, 14, 18); skinFillStroke(c, '#2a2a36', '#111', 2); }
        },
    },
    {
        id: 'croc-drache', figur: 'croc', name: 'Drachen-Krokodil', emoji: '🐉', herkunft: 'shop', preis: 300,
        text: 'Rote Schuppen, Flügel, Feuer speien aus dem Maul.',
        farben: {
            body: '#a12a2e', bodyDark: '#7c1c1f', ink: '#430d0f', belly: '#f38c90',
            bellyLine: 'rgba(135,54,57,0.55)', snout: '#e36b6f', iris: '#ffb93f',
        },
        hinten: c => {
            c.fillStyle = '#7a1420';
            skinLn(c, 2.5, '#3a0610');
            for (const sgn of [-1, 1]) {
                c.beginPath();
                c.moveTo(-4, 48);
                c.lineTo(-4 + sgn * 70, 2);
                c.lineTo(-4 + sgn * 56, 34);
                c.lineTo(-4 + sgn * 74, 44);
                c.lineTo(-4 + sgn * 48, 60);
                c.closePath();
                c.fill();
                c.stroke();
            }
        },
        vorn: c => {
            c.fillStyle = 'rgba(255,150,40,0.85)';
            c.beginPath();
            c.moveTo(44, 12);
            c.quadraticCurveTo(62, 4, 64, 14);
            c.quadraticCurveTo(62, 26, 44, 20);
            c.closePath();
            c.fill();
            c.fillStyle = '#ffd23f';
            for (let i = 0; i < 4; i++) {
                c.beginPath();
                c.moveTo(-30 + i * 16, 48 - i * 2);
                c.lineTo(-22 + i * 16, 36 - i * 2);
                c.lineTo(-14 + i * 16, 48 - i * 2);
                c.fill();
            }
        },
    },
    {
        id: 'croc-roboter', figur: 'croc', name: 'Roboter-Krokodil', emoji: '🤖', herkunft: 'shop', preis: 300,
        text: 'Blech, Schrauben, leuchtende Augen, Antenne mit roter Kugel.',
        farben: {
            body: '#5e6978', bodyDark: '#474f5a', ink: '#25292f', belly: '#c4c9d1',
            bellyLine: 'rgba(88,98,112,0.55)', snout: '#a7afba', iris: '#758d99',
        },
        vorn: c => {
            c.fillStyle = '#9aa6bf';
            skinLn(c, 1.5, '#4a5470');
            for (const p of [[-30, 60], [-4, 72], [20, 60], [-40, 82]]) {
                c.beginPath();
                c.arc(p[0], p[1], 3.5, 0, TAU);
                c.fill();
                c.stroke();
            }
            c.fillStyle = 'rgba(80,240,255,0.9)';
            c.beginPath();
            c.arc(-9, -1, 7, 0, TAU);
            c.arc(16, -1, 7, 0, TAU);
            c.fill();
            skinLn(c, 3, '#4a5470');
            c.beginPath();
            c.moveTo(4, -22);
            c.lineTo(4, -38);
            c.stroke();
            c.fillStyle = '#ff4d4d';
            c.beginPath();
            c.arc(4, -40, 4, 0, TAU);
            c.fill();
        },
    },
    {
        id: 'croc-lava', figur: 'croc', name: 'Lava-Krokodil', emoji: '🌋', herkunft: 'shop', preis: 300,
        text: 'Schwarzer Stein mit glühenden Rissen.',
        farben: {
            body: '#362420', bodyDark: '#281b18', ink: '#150e0d', belly: '#65433d',
            bellyLine: 'rgba(50,33,30,0.55)', snout: '#583b35', iris: '#f2690d',
        },
        vorn: c => {
            const Risse = [[[-40, 52], [-28, 62], [-34, 76]], [[-4, 48], [4, 64], [-2, 80], [8, 90]],
                [[26, 12], [40, 18], [50, 10]], [[-70, 72], [-56, 78]]];
            skinLn(c, 3, '#ff7a1f');
            c.globalAlpha = 0.95;
            for (const p of Risse) {
                c.beginPath();
                p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
                c.stroke();
            }
            skinLn(c, 1.2, '#ffe14d');
            c.beginPath();
            Risse[1].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
            c.stroke();
        },
    },
    {
        id: 'croc-neon', figur: 'croc', name: 'Neon-Krokodil', emoji: '💜', herkunft: 'mega', hinweis: 'Mega-Quest',
        text: 'Dunkelblau mit Neon-Pink und Neon-Türkis.',
        farben: {
            body: '#1a143b', bodyDark: '#140f2c', ink: '#0a0817', belly: '#322570',
            bellyLine: 'rgba(24,18,55,0.55)', snout: '#2b2061', iris: '#f425f4',
            aura: '#ff2df4', wisp: '#7dfaff',
        },
        vorn: c => {
            skinSparkle(c, -30, -26, 8, '#7dfaff');
            skinSparkle(c, 32, -12, 6, '#ff2df4');
            skinSparkle(c, 10, -42, 5, '#7dfaff');
        },
    },
    {
        id: 'croc-keks', figur: 'croc', name: 'Keks-Krokodil', emoji: '🍪',
        herkunft: 'advent', geheim: true,
        text: 'Lebkuchen mit Zuckerguss-Linien und Smarties als Knöpfe.',
        farben: {
            body: '#aa6528', bodyDark: '#875020', ink: '#573414', belly: '#d9a06a',
            bellyLine: 'rgba(255,255,255,0.75)', snout: '#c98d4f', iris: '#573414',
            spike: '#ffffff', spikeInk: '#cbb69a', aura: '#aa6528', wisp: '#d9a06a',
        },
        vorn: c => {
            // Zuckerguss: zwei weiße Zickzack-Linien
            skinLn(c, 3, '#ffffff');
            c.beginPath();
            for (let i = 0; i <= 8; i++) c.lineTo(-48 + i * 9, 52 + (i % 2 ? 8 : 0));
            c.stroke();
            c.beginPath();
            for (let i = 0; i <= 6; i++) c.lineTo(10 + i * 9, 14 + (i % 2 ? 6 : 0));
            c.stroke();
            // Smarties
            const cols = ['#e0262f', '#2f86ff', '#22c476'];
            const pts = [[-28, 74], [-8, 78], [12, 72]];
            for (let i = 0; i < pts.length; i++) {
                c.fillStyle = cols[i];
                skinLn(c, 2, '#4a3320');
                c.beginPath();
                c.arc(pts[i][0], pts[i][1], 5, 0, TAU);
                c.fill();
                c.stroke();
            }
        },
    },
    {
        id: 'croc-pflanze', figur: 'croc', name: 'Pflanzen-Schattenkrokodil', emoji: '🌿', herkunft: 'shop', preis: 300,
        text: 'Moosgrün mit Blättern, Ranken und einer Blüte auf dem Kopf.',
        farben: {
            body: '#3f7a2a', bodyDark: '#2a5a1f', ink: '#143010', belly: '#c8e88a',
            bellyLine: 'rgba(60,110,30,0.55)', snout: '#8ac85a', iris: '#ff5aa0',
            spike: '#5fe04a', spikeInk: '#1f7a2a', aura: '#5fe04a', wisp: '#9dff7a',
        },
        hinten: c => {
            skinLn(c, 4, '#2a7a1f'); c.beginPath(); c.moveTo(-60, 60); c.bezierCurveTo(-90, 30, -70, 0, -88, -20); c.stroke();
            skinBlatt(c, -80, 30, 18, -2.4, '#5fe04a', '#1f7a2a'); skinBlatt(c, -86, -10, 16, -1.8, '#5fe04a', '#1f7a2a');
        },
        vorn: c => {
            skinBlatt(c, -10, -26, 26, -1.9, '#5fe04a', '#1f7a2a'); skinBlatt(c, 4, -26, 24, -1.2, '#7aea4a', '#1f7a2a');
            skinBluete(c, 18, -42, 7, '#ff5aa0');
            skinLn(c, 3, '#2a7a1f'); c.beginPath(); c.moveTo(-40, 50); c.bezierCurveTo(-20, 64, 0, 44, 20, 60); c.stroke();
            skinBlatt(c, -20, 58, 12, 0.6, '#7aea4a', '#1f7a2a'); skinBlatt(c, 10, 52, 12, -0.6, '#7aea4a', '#1f7a2a');
        },
    },
    {
        id: 'croc-eis', figur: 'croc', name: 'Eis-Krokodil', emoji: '🧊', herkunft: 'shop', preis: 300,
        text: 'Hellblaues Eis, Eiszapfen am Kinn und Schneeflocken.',
        farben: {
            body: '#8fd0f0', bodyDark: '#5aa8d8', ink: '#1f4a6a', belly: '#e8f8ff',
            bellyLine: 'rgba(80,140,180,0.5)', snout: '#c8ecff', iris: '#2f6bff',
            spike: '#ffffff', spikeInk: '#5aa8d8', aura: '#bfe4ff', wisp: '#ffffff',
        },
        vorn: c => {
            c.fillStyle = 'rgba(230,248,255,0.95)'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-24 + i * 16, 42); c.lineTo(-18 + i * 16, 60 + (i % 2) * 8); c.lineTo(-12 + i * 16, 42); c.fill(); }
            // skinFlake gibt es (noch) nicht: ohne sie stehen Sterne in der Luft
            if (typeof skinFlake === 'function') { skinFlake(c, -30, -30, 8, '#fff'); skinFlake(c, 30, -40, 6, '#fff'); } else { skinStar(c, -30, -30, 7, '#fff'); skinStar(c, 30, -40, 5, '#fff'); }
        },
    },
    {
        id: 'croc-pirat', figur: 'croc', name: 'Piraten-Krokodil', emoji: '🏴‍☠️', herkunft: 'shop', preis: 300,
        text: 'Rotes Kopftuch, Augenklappe und ein goldener Ohrring.',
        farben: { iris: '#ffd23f' },
        vorn: c => {
            c.beginPath(); c.moveTo(-40, -18); c.quadraticCurveTo(0, -46, 40, -18); c.quadraticCurveTo(0, -26, -40, -18); skinFillStroke(c, '#e0262f', '#6e0a14');
            c.fillStyle = '#fff'; for (const [x, y] of [[-16, -28], [4, -32], [22, -26]]) { c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fill(); }
            c.beginPath(); c.moveTo(-40, -18); c.lineTo(-58, -8); c.lineTo(-50, 2); c.closePath(); skinFillStroke(c, '#e0262f', '#6e0a14');
            skinLn(c, 3, '#111'); c.beginPath(); c.moveTo(-30, -14); c.lineTo(34, 4); c.stroke(); c.beginPath(); c.ellipse(16, -2, 9, 8, 0, 0, TAU); skinFillStroke(c, '#111');
            skinLn(c, 3, '#ffd23f'); c.beginPath(); c.arc(-34, 14, 6, 0, TAU); c.stroke();
        },
    },
    {
        id: 'croc-zombie', figur: 'croc', name: 'Zombie-Krokodil', emoji: '🧟', herkunft: 'shop', preis: 300,
        text: 'Grau-grüne Haut, Pflaster und Nähte, ein Auge wackelt.',
        farben: {
            body: '#7a9a6a', bodyDark: '#5a7a4a', ink: '#2a3a20', belly: '#b8c8a0',
            bellyLine: 'rgba(60,80,40,0.55)', snout: '#9ab88a', iris: '#ff3b3b',
            spike: '#5a4a6a', spikeInk: '#2a1a3a',
        },
        vorn: c => {
            skinLn(c, 2, '#2a3a20'); c.beginPath(); c.moveTo(-36, 40); c.lineTo(-6, 52); c.stroke();
            for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-32 + i * 8, 38 + i * 3); c.lineTo(-28 + i * 8, 48 + i * 3); c.stroke(); }
            c.save(); c.translate(-30, -20); c.rotate(-0.5); c.beginPath(); c.rect(-12, -5, 24, 10); skinFillStroke(c, '#f0d8b0', '#a08060', 1.5); c.restore();
        },
    },
    {
        id: 'croc-regenbogen', figur: 'croc', name: 'Regenbogen-Krokodil', emoji: '🌈', herkunft: 'shop', preis: 300,
        text: 'Bunte Streifen in allen Regenbogenfarben und Glitzer.',
        farben: {
            body: '#ff7aa8', bodyDark: '#e0508a', ink: '#6a1a4a', belly: '#fff3a8',
            snout: '#ffb3d1', iris: '#2fc0d8', spike: '#7fd8ff', spikeInk: '#2f6bff',
            aura: '#ffd23f', wisp: '#ff8ad8',
        },
        vorn: c => {
            const f = ['#ff3b3b', '#ff9a1f', '#ffe14d', '#5fe04a', '#3aa7ff', '#a877ff'];
            f.forEach((col, i) => { skinLn(c, 5, col); c.beginPath(); c.arc(0, 70, 60 - i * 6, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); });
            skinStar(c, -30, -30, 6, '#fff'); skinStar(c, 34, -36, 5, '#fff');
        },
    },
    {
        id: 'croc-gold', figur: 'croc', name: 'Goldenes Krokodil', emoji: '👑', herkunft: 'shop', preis: 300,
        text: 'Glänzend golden mit Krone und Edelsteinen.',
        farben: {
            body: '#f2c23a', bodyDark: '#c8961a', ink: '#6a4a00', belly: '#fff0b0',
            bellyLine: 'rgba(160,110,0,0.5)', snout: '#ffe07a', iris: '#e0262f',
            spike: '#ff5a5a', spikeInk: '#8a1010', aura: '#ffd23f', wisp: '#fff3a8',
        },
        vorn: c => {
            c.beginPath(); c.moveTo(-24, -20); c.lineTo(-24, -44); c.lineTo(-12, -32); c.lineTo(0, -50); c.lineTo(12, -32); c.lineTo(24, -44); c.lineTo(24, -20); c.closePath(); skinFillStroke(c, '#ffd23f', '#8a6a00');
            for (const [x, col] of [[-12, '#e0262f'], [0, '#2f6bff'], [12, '#5fe04a']]) { c.fillStyle = col; c.beginPath(); c.arc(x, -26, 3.5, 0, TAU); c.fill(); }
        },
    },
    {
        id: 'panda-kungfu', figur: 'panda', name: 'Kung-Fu-Panda', emoji: '🥋', herkunft: 'shop', preis: 300,
        text: 'Rotes Stirnband und ein schwarzer Gürtel.',
        vorn: c => {
            skinLn(c, 8, '#e0262f');
            c.beginPath();
            c.moveTo(-40, -20);
            c.quadraticCurveTo(0, -30, 40, -20);
            c.stroke();
            skinLn(c, 5, '#e0262f');
            c.beginPath();
            c.moveTo(40, -20);
            c.quadraticCurveTo(58, -16, 64, 0);
            c.moveTo(40, -20);
            c.quadraticCurveTo(54, -6, 52, 12);
            c.stroke();
            skinLn(c, 9, '#1d1d24');
            c.beginPath();
            c.moveTo(-40, 66);
            c.quadraticCurveTo(0, 74, 40, 66);
            c.stroke();
            skinLn(c, 5, '#1d1d24');
            c.beginPath();
            c.moveTo(10, 70);
            c.lineTo(4, 90);
            c.moveTo(14, 70);
            c.lineTo(20, 88);
            c.stroke();
        },
    },
    {
        id: 'panda-rot', figur: 'panda', name: 'Roter Panda', emoji: '🍂', herkunft: 'shop', preis: 300,
        text: 'Rostrotes Fell, weißes Gesicht mit Tränenstreifen, spitze Ohren und ein dicker Ringelschwanz.',
        farben: {
            fur: '#d8743a', furInk: '#7a3a14', dark: '#3a1a10', darkInk: '#1a0a05',
            scarf: '#ffd23f', scarfInk: '#a86a00', iris: '#3a1a10', blush: '#ffb08a',
        },
        // Der Ringelschwanz steht vorn: nur Juri und Krokodil rufen 'hinten' auf
        // (js/entities.js), Mark und Panda nicht - hinten würde er nie auftauchen. Er ragt links neben dem Körper hervor.
        vorn: c => {
            for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(-50 - i * 9, 80 - i * 13, 15, 12, -0.9, 0, TAU); skinFillStroke(c, i % 2 ? '#7a2a10' : '#e0844a', '#5a1e0c', 2); }
            c.fillStyle = '#fff8ee'; c.beginPath(); c.ellipse(0, 8, 30, 20, 0, 0, TAU); c.fill();
            c.beginPath(); c.ellipse(-24, -30, 9, 6, 0, 0, TAU); c.ellipse(24, -30, 9, 6, 0, 0, TAU); c.fill();
            skinLn(c, 5, '#7a2a10'); c.beginPath(); c.moveTo(-18, -14); c.quadraticCurveTo(-22, 6, -14, 18); c.moveTo(18, -14); c.quadraticCurveTo(22, 6, 14, 18); c.stroke();
            for (const s of [-1, 1]) {
                c.beginPath(); c.moveTo(s * 26, -46); c.lineTo(s * 44, -74); c.lineTo(s * 48, -40); c.closePath(); skinFillStroke(c, '#d8743a', '#5a1e0c');
                c.beginPath(); c.moveTo(s * 32, -48); c.lineTo(s * 42, -64); c.lineTo(s * 44, -46); c.closePath(); c.fillStyle = '#fff8ee'; c.fill();
            }
        },
    },
    {
        id: 'panda-astro', figur: 'panda', name: 'Astronauten-Panda', emoji: '🛰️', herkunft: 'mega', hinweis: 'Mega-Quest',
        text: 'Glaskuppel, Abzeichen und eine Antenne am Helm.',
        vorn: c => {
            skinBubble(c, 0, -2, 52);
            c.fillStyle = '#2f6bff';
            c.beginPath();
            c.arc(-18, 66, 7, 0, TAU);
            c.fill();
            skinStar(c, -18, 66, 5, '#ffffff');
            skinLn(c, 3, '#9aa6bf');
            c.beginPath();
            c.moveTo(30, -44);
            c.lineTo(38, -60);
            c.stroke();
            c.fillStyle = '#ff4d4d';
            c.beginPath();
            c.arc(39, -62, 4.5, 0, TAU);
            c.fill();
        },
    },
    {
        id: 'panda-weihnacht', figur: 'panda', name: 'Weihnachts-Panda', emoji: '🎄',
        herkunft: 'advent', geheim: true,
        text: 'Weihnachtsmütze und ein grüner Schal mit roten Stichen.',
        vorn: c => {
            skinSanta(c, 4, -30, 54, 0.2);
            // Schal
            skinLn(c, 11, '#22a05a');
            c.beginPath();
            c.moveTo(-34, 42);
            c.quadraticCurveTo(0, 54, 34, 42);
            c.stroke();
            skinLn(c, 3, '#e0262f');
            for (let i = -2; i <= 2; i++) {
                c.beginPath();
                c.moveTo(i * 12 - 3, 42 - Math.abs(i) * 2);
                c.lineTo(i * 12 + 3, 50 - Math.abs(i) * 2);
                c.stroke();
            }
            skinLn(c, 9, '#22a05a');
            c.beginPath();
            c.moveTo(26, 46);
            c.lineTo(34, 76);
            c.stroke();
        },
    },
    {
        id: 'panda-pirat', figur: 'panda', name: 'Piraten-Panda', emoji: '🏴‍☠️', herkunft: 'shop', preis: 300,
        text: 'Dreispitz mit Totenkopf, Augenklappe und ein Holzschwert.',
        farben: { scarf: '#e0262f', scarfInk: '#6e0a14' },
        vorn: c => {
            skinDreispitz(c, '#2b1a12'); skinAugenklappe(c, 16, -14);
            skinLn(c, 6, '#a0642a'); c.beginPath(); c.moveTo(44, 70); c.lineTo(70, 20); c.stroke();
            skinLn(c, 5, '#ffd23f'); c.beginPath(); c.moveTo(38, 62); c.lineTo(54, 70); c.stroke();
        },
    },
    {
        id: 'panda-grusel', figur: 'panda', name: 'Grusel-Panda', emoji: '🦇', herkunft: 'shop', preis: 300,
        text: 'Dunkellila Fell, Vampirumhang mit hohem Kragen, kleine Zähne, Fledermäuse.',
        farben: { fur: '#5a4a7a', furInk: '#1a1028', dark: '#1a1028', darkInk: '#05020a', scarf: '#2a0a1a', scarfInk: '#05020a', iris: '#ff3b3b', blush: '#a877ff' },
        vorn: c => {
            for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(sg * 30, 40); c.lineTo(sg * 66, -6); c.lineTo(sg * 58, 22); c.lineTo(sg * 76, 26); c.lineTo(sg * 44, 52); c.closePath(); skinFillStroke(c, '#7a1030', '#2a0510'); }
            c.fillStyle = '#fff'; for (const x of [-6, 6]) { c.beginPath(); c.moveTo(x - 3, 18); c.lineTo(x, 26); c.lineTo(x + 3, 18); c.fill(); }
            skinFledermaus(c, -40, -60, 0.8); skinFledermaus(c, 46, -50, 0.6);
            skinSpinnweben(c, -50, -50, 26);
        },
    },
    {
        id: 'panda-ninja', figur: 'panda', name: 'Ninja-Panda', emoji: '🥷', herkunft: 'shop', preis: 300,
        text: 'Schwarze Maske mit langen Bändern und ein Wurfstern.',
        farben: { scarf: '#1d1d24', scarfInk: '#000' },
        vorn: c => {
            skinLn(c, 12, '#1d1d24'); c.beginPath(); c.moveTo(-44, -26); c.quadraticCurveTo(0, -36, 44, -26); c.stroke();
            skinLn(c, 5, '#1d1d24'); c.beginPath(); c.moveTo(-44, -26); c.quadraticCurveTo(-66, -20, -78, 0); c.moveTo(-44, -26); c.quadraticCurveTo(-60, -6, -62, 14); c.stroke();
            c.save(); c.translate(48, 60);
            for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.beginPath(); c.moveTo(0, 0); c.lineTo(4, -4); c.lineTo(0, -16); c.lineTo(-4, -4); c.closePath(); skinFillStroke(c, '#c9d1de', '#4a5468', 1.5); }
            c.restore();
        },
    },
    {
        id: 'panda-koch', figur: 'panda', name: 'Koch-Panda', emoji: '🍜', herkunft: 'shop', preis: 300,
        text: 'Kochmütze, Schürze und eine Schüssel Bambus-Nudeln.',
        farben: { scarf: '#ffffff', scarfInk: '#9aa6bf' },
        vorn: c => {
            skinKochmuetze(c);
            c.beginPath(); c.arc(40, 66, 16, 0, Math.PI); skinFillStroke(c, '#e0262f', '#6e0a14');
            skinLn(c, 2.5, '#ffe07a'); for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(30 + i * 8, 66); c.quadraticCurveTo(34 + i * 8, 52, 30 + i * 8, 44); c.stroke(); }
        },
    },
    {
        id: 'panda-superheld', figur: 'panda', name: 'Superhelden-Panda', emoji: '🦸', herkunft: 'shop', preis: 300,
        text: 'Blaue Maske, roter Umhang und ein Blitz auf der Brust.',
        farben: { scarf: '#e0262f', scarfInk: '#6e0a14' },
        vorn: c => {
            skinCape(c, '#e0262f', '#6e0a14'); skinMaske(c, '#2f6bff');
            c.beginPath(); c.moveTo(-4, 54); c.lineTo(8, 54); c.lineTo(2, 64); c.lineTo(10, 64); c.lineTo(-6, 82); c.lineTo(0, 68); c.lineTo(-8, 68); c.closePath(); skinFillStroke(c, '#ffd23f', '#a86a00', 1.5);
        },
    },
    {
        id: 'panda-dino', figur: 'panda', name: 'Dino-Panda', emoji: '🦕', herkunft: 'shop', preis: 300,
        text: 'Lila Dino-Kapuze mit Zähnen und gelben Stacheln.',
        farben: { scarf: '#a877ff', scarfInk: '#4a2a8a' },
        vorn: c => skinDinokapuze(c, '#a877ff', '#4a2a8a'),
    },
    {
        id: 'panda-biene', figur: 'panda', name: 'Bienen-Panda', emoji: '🐝', herkunft: 'shop', preis: 300,
        text: 'Gelb-schwarz gestreift, Fühler und durchsichtige Flügel.',
        farben: { fur: '#ffd23f', furInk: '#8a6a00', dark: '#1d1d24', darkInk: '#000', scarf: '#1d1d24' },
        vorn: c => {
            c.globalAlpha = 0.6; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 56, 40, 24, 14, s * -0.7, 0, TAU); skinFillStroke(c, '#dff4ff', '#7fb6ff', 2); } c.globalAlpha = 1;
            skinLn(c, 3, '#1d1d24');
            for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 14, -44); c.quadraticCurveTo(s * 20, -70, s * 30, -74); c.stroke(); c.fillStyle = '#1d1d24'; c.beginPath(); c.arc(s * 30, -74, 5, 0, TAU); c.fill(); }
        },
    },
];

const Skins = {
    dickel: {},                 // id -> Skin
    _bereit: false,             // Zustand aus dem Spielstand geholt?
    _besitz: {},                // id -> true
    _getragenId: {},            // figur -> id oder null (= Normal)
    _hautCache: {},             // figur -> Skin oder null
    _vorschau: null,            // { figur, haut } während ein Vorschau-Bild gemalt wird
    _tafeln: null,              // figur -> Farbtabelle der echten Figur
    _basis: null,               // figur -> Farbtabelle ohne Skin
    figur: 'mark',              // gerade angeschaute Figur auf der Skin-Seite

    // ── Zustand ──
    _sicher() {
        if (this._bereit) return;
        const alt = (typeof Game !== 'undefined' && Game.skins) || null;
        this._besitz = {};
        if (alt && Array.isArray(alt.besitzt)) {
            for (const id of alt.besitzt) if (this.dickel[id]) this._besitz[id] = true;
        }
        for (const f of SKIN_FIGUREN) {
            const id = alt && alt.getragen ? alt.getragen[f] : null;
            this._getragenId[f] = this._besitz[id] ? id : null;
        }
        this._bereit = true;
        this._merke();
        this._faerben();
    },

    _merke() {
        for (const f of SKIN_FIGUREN) {
            const id = this._getragenId[f];
            this._hautCache[f] = id ? this.dickel[id] : null;
        }
    },

    _speichern() {
        const g = typeof Game !== 'undefined' ? Game : null;
        if (!g) return;
        const besitzt = [];
        for (const s of SKIN_LISTE) if (this._besitz[s.id]) besitzt.push(s.id);
        g.skins = { besitzt, getragen: Object.assign({}, this._getragenId) };
        if (g.save) g.save();
    },

    // Farbtabelle einer Figur (und ihre unveränderte Grundfassung)
    _tafel(figur) {
        if (!this._tafeln) {
            const T = {};
            if (typeof MARK_COLORS !== 'undefined') T.mark = MARK_COLORS;
            if (typeof JURI_COLORS !== 'undefined') T.juri = JURI_COLORS;
            if (typeof CROC_COLORS !== 'undefined') T.croc = CROC_COLORS;
            if (typeof PANDA_COLORS !== 'undefined') T.panda = PANDA_COLORS;
            this._tafeln = T;
            this._basis = {};
            for (const f of SKIN_FIGUREN) if (T[f]) this._basis[f] = Object.assign({}, T[f]);
        }
        return this._tafeln[figur];
    },

    // Haut anziehen: Farbtabelle der Figur neu setzen (Vorschau-Bilder haben Vorrang)
    _faerben() {
        if (!this._bereit) return;
        for (const f of SKIN_FIGUREN) {
            const t = this._tafel(f);
            if (!t) continue;
            Object.assign(t, this._basis[f]);
            const s = this._haut(f);
            if (s && s.farben) Object.assign(t, s.farben);
        }
    },

    // Die Haut, die gerade von einer Figur getragen wird (oder in einem Vorschau-Bild steht)
    _haut(figur) {
        if (this._vorschau) return this._vorschau.figur === figur ? this._vorschau.haut : null;
        return this._hautCache[figur] || null;
    },

    // ── Von außen ──
    hat(id) { this._sicher(); return !!this._besitz[id]; },

    // Gibt einen Skin her (Belohnung aus einer Quest). true = neu, false = schon gehabt.
    geben(id) {
        this._sicher();
        if (!this.dickel[id]) return false;
        if (this._besitz[id]) return false;
        this._besitz[id] = true;
        this._speichern();
        return true;
    },

    // Zieht einer Figur eine Haut an (null = wieder ohne). Geht nur, was im Besitz ist.
    anziehen(figur, id) {
        this._sicher();
        if (SKIN_FIGUREN.indexOf(figur) < 0) return false;
        if (id && !this._besitz[id]) return false;
        if (id && this.dickel[id].figur !== figur) return false;
        this._getragenId[figur] = id || null;
        this._merke();
        this._faerben();
        this._speichern();
        return true;
    },

    kaufen(id) {
        this._sicher();
        const s = this.dickel[id];
        if (!s || s.herkunft !== 'shop') return false;
        if (this._besitz[id]) return true;
        const g = typeof Game !== 'undefined' ? Game : null;
        if (!g || !g._spendJewels || !g.jewels || g.jewels < s.preis) return false;
        g._spendJewels(s.preis);
        this._besitz[id] = true;
        this._speichern();
        return true;
    },

    // Ist die Figur so weit, dass es diese Haut schon geben darf?
    figurFrei(figur) {
        if (typeof Progress === 'undefined' || !Progress.heroUnlocked) return figur === 'mark';
        return !!Progress.heroUnlocked(figur);
    },

    // Text unter einer Karte, die man noch nicht hat
    _herkunftsText(s) {
        if (s.herkunft === 'shop') return 'Shop · 💎 ' + s.preis;
        return s.hinweis || '';
    },

    // ── Malen (von den Figuren-Zeichnungen aufgerufen) ──
    anmalen(ctx, figur, o, hx, hy, spiegel, phase) {
        if (!this._bereit) this._sicher();     // Haut aus dem Spielstand sitzt schon im ersten Bild
        const s = this._haut(figur);
        if (!s) return;
        const mal = phase === 'hinten' ? s.hinten : s.vorn;
        if (!mal) return;
        const groesse = Math.max((o && o.w) || 0, (o && o.h) || 0);
        const u = groesse ? (groesse + 18) / SKIN_FELD : SKIN_U;
        ctx.save();
        ctx.translate(hx, hy);
        ctx.scale(u * (spiegel || 1), u);
        try { mal(ctx); } catch (e) { /* ein Skin-Stück fehlt: die Figur bleibt trotzdem fertig */ }
        ctx.restore();
    },

    // Ein Vorschau-Bild einer Figur in einer bestimmten Haut malen (null = ohne Skin)
    vorschauAn(figur, id) {
        this._sicher();
        this._vorschau = { figur, haut: id ? this.dickel[id] : null };
        this._faerben();
    },

    vorschauZurueck() {
        this._vorschau = null;
        this._faerben();
    },

    // Malht alle Vorschau-Bilder einer Seite (nach jedem HTML-Bau)
    _maltKarten(root) {
        const cvs = root.querySelectorAll('canvas[data-skin-fig]');
        requestAnimationFrame(() => {
            for (const cv of cvs) {
                if (typeof UIProgress !== 'undefined' && UIProgress._drawHero) {
                    UIProgress._drawHero(cv, cv.dataset.skinFig, cv.dataset.skinId || null);
                }
            }
        });
    },

    // ── Startseite: vierter runder Knopf ──
    titleButtons() {
        this._sicher();     // gleich beim Start der Startseite: die Haut sitzt im ersten Bild
        return `<span class="pg-side-item">
            <button class="pg-round" data-act="skins" aria-label="Skins">👕</button>
            <span class="pg-rlab">Skins</span></span>`;
    },

    // ── Die Skin-Seite ──
    seite() {
        const el = UI.screens.skins;
        if (!el) return;
        this._sicher();
        if (!this.figurFrei(this.figur)) this.figur = 'mark';
        let tabs = '';
        for (const f of SKIN_FIGUREN) {
            const h = (typeof POWER_HEROES !== 'undefined' ? POWER_HEROES.find(x => x.id === f) : null) || { name: f, emoji: '❔' };
            const frei = this.figurFrei(f);
            tabs += `<button class="sk-tab${f === this.figur ? ' on' : ''}${frei ? '' : ' out'}"
                data-act="skinfigur" data-figur="${f}" ${frei ? '' : 'disabled'}>${h.emoji} ${h.name}</button>`;
        }
        let karten = '';
        for (const s of SKIN_LISTE) {
            if (s.figur !== this.figur) continue;
            if (s.geheim && !this._besitz[s.id]) continue;   // gibt es noch nicht zu sehen (Advent)
            const mein = this._besitz[s.id];
            const trage = this._getragenId[s.figur] === s.id;
            const fuss = mein
                ? (trage
                    ? `<span class="owned">✓ trägt er</span>
                       <button class="btn small gray" data-act="skinaus" data-figur="${s.figur}">Ohne Skin</button>`
                    : `<button class="btn small blue" data-act="skinan" data-figur="${s.figur}" data-id="${s.id}">Anziehen</button>`)
                : `<span class="where">${this._herkunftsText(s)}</span>
                   ${s.herkunft === 'shop' ? '<button class="btn small blue" data-act="skinsgeoshop">Zum Shop</button>' : ''}`;
            karten += `<div class="card sk-card${mein ? '' : ' sk-out'}" style="--a:#c77dff">
                <div class="head"><span class="ico">${s.emoji}</span><div><h3>${s.name}</h3><p>${s.text}</p></div></div>
                <canvas class="sk-cv" data-skin-fig="${s.figur}" data-skin-id="${s.id}"></canvas>
                <div class="foot">${fuss}</div></div>`;
        }
        el.innerHTML = `
            <div class="page-head">
                <button class="btn small gray" data-act="title">◀ Zurück</button>
                <h2>Skins</h2>
                ${UI._chips()}
            </div>
            <div class="page-body">
                <div class="sk-tabs">${tabs}</div>
                <p class="sk-note">Ein Skin ist nur ein Kleid, er macht keine Figur stärker.
                    Was du hier anziehst, trägt die Figur auch im Spiel.</p>
                <div class="cards">${karten}</div>
            </div>`;
        UI.show('skins');
        this._maltKarten(el);
    },

    // ── Shop-Abteilung „Skins“: Kleider kaufen und gleich wieder anziehen ──
    // Leander wollte die Skins im Shop haben, nicht nur auf der Skin-Seite. Oben die Reiter je Figur
    // (gesperrte Figuren ausgegraut, wie auf der Skin-Seite), darunter eine Karte je Skin mit dem
    // Vorschau-Bild der Skin-Seite. Skins aus Event, Saison oder Mega-Quest stehen hier nicht.
    shopFigur: 'mark',

    shopCards() {
        this._sicher();
        if (!this.figurFrei(this.shopFigur)) this.shopFigur = 'mark';
        let tabs = '';
        for (const f of SKIN_FIGUREN) {
            const h = (typeof POWER_HEROES !== 'undefined' ? POWER_HEROES.find(x => x.id === f) : null) || { name: f, emoji: '❔' };
            const frei = this.figurFrei(f);
            tabs += `<button class="sk-tab${f === this.shopFigur ? ' on' : ''}${frei ? '' : ' out'}"
                data-act="skshopfig" data-figur="${f}" ${frei ? '' : 'disabled'}>${h.emoji} ${h.name}</button>`;
        }
        let karten = '';
        for (const s of SKIN_LISTE) {
            if (s.figur !== this.shopFigur || s.herkunft !== 'shop') continue;
            if (s.geheim && !this._besitz[s.id]) continue;   // gibt es noch nicht zu sehen (Advent)
            const mein = this._besitz[s.id];
            const kann = (Game.jewels | 0) >= s.preis;
            const fuss = mein
                ? `<span class="owned">✓ hast du</span>
                   <button class="btn small blue" data-act="skshopan" data-figur="${s.figur}" data-id="${s.id}">Anziehen</button>`
                : `<button class="btn small blue" data-act="skinsbuy" data-id="${s.id}" ${kann ? '' : 'disabled'}>Kaufen · 💎 ${s.preis}</button>
                   <span class="up-hint">${kann ? 'danach hier oder bei „Skins“ anziehbar' : 'noch 💎 ' + (s.preis - (Game.jewels | 0)) + ' zu wenig'}</span>`;
            karten += `<div class="card" style="--a:#c77dff">
                <div class="head"><span class="ico">${s.emoji}</span><div><h3>${s.name}</h3><p>${s.text}</p></div></div>
                <canvas class="sk-cv" data-skin-fig="${s.figur}" data-skin-id="${s.id}"></canvas>
                <div class="foot">${fuss}</div></div>`;
        }
        requestAnimationFrame(() => {
            const el = UI.screens.shop;
            if (el) this._maltKarten(el);
        });
        return `<div class="sk-tabs">${tabs}</div>${karten}`;
    },

    onClick(act, btn) {
        if (act === 'skins') { this.seite(); return true; }
        if (act === 'skinfigur') {
            this.figur = btn.dataset.figur || 'mark';
            this.seite();
            return true;
        }
        if (act === 'skinan') {
            if (this.anziehen(btn.dataset.figur, btn.dataset.id)) {
                Sound.powerUp();
                UI.flashMessage(this.dickel[btn.dataset.id].name + ' angezogen!');
            }
            this.seite();
            return true;
        }
        if (act === 'skinaus') {
            this.anziehen(btn.dataset.figur, null);
            UI.flashMessage('Wieder ohne Skin');
            this.seite();
            return true;
        }
        if (act === 'skinsgeoshop') {
            UI._shopTab = 'skins';
            if (Game.openShop) Game.openShop(); else UI.renderShop();
            return true;
        }
        if (act === 'skshopfig') {           // Figur in der Shop-Abteilung wechseln
            this.shopFigur = btn.dataset.figur || 'mark';
            UI.renderShop();
            return true;
        }
        if (act === 'skshopan') {            // direkt im Shop anziehen
            if (this.anziehen(btn.dataset.figur, btn.dataset.id)) {
                Sound.powerUp();
                UI.flashMessage(this.dickel[btn.dataset.id].name + ' angezogen!');
            }
            UI.renderShop();
            return true;
        }
        if (act === 'skinsbuy') {
            const s = this.dickel[btn.dataset.id];
            if (!s) return true;
            const warSchon = !!this._besitz[s.id];
            if (this.kaufen(s.id)) {
                if (!warSchon) {
                    Sound.powerUp();
                    Game.vibrate && Game.vibrate(60);
                    UI.flashMessage(s.emoji + ' ' + s.name + ' gekauft!');
                }
            } else if (s.herkunft !== 'shop') {
                UI.flashMessage(s.name + ' gibt es nicht im Shop');
            } else {
                UI.flashMessage('Nicht genug Juwelen – ' + s.name + ' kostet 💎 ' + s.preis);
            }
            UI.renderShop();
            return true;
        }
        return false;
    },
};

for (const s of SKIN_LISTE) Skins.dickel[s.id] = s;

UI.register({
    screens: { skins: 'page' },
    onClick: (act, btn, e) => Skins.onClick(act, btn, e),
    titleButtons: () => Skins.titleButtons(),
    shopTab: 'skins',
    shopCards: () => Skins.shopCards(),
});
