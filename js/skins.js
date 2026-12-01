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
        text: 'Rostbraunes Fell, weiße Augenbrauen, gestreifter Schwanz.',
        farben: { fur: '#bc6f4e', furInk: '#7a4630', dark: '#472015', darkInk: '#2b1109' },
        vorn: c => {
            c.fillStyle = 'rgba(255,255,255,0.95)';
            c.beginPath();
            c.ellipse(-26, -30, 6, 5, 0, 0, TAU);
            c.ellipse(26, -30, 6, 5, 0, 0, TAU);
            c.fill();
            skinLn(c, 6, '#5a1e0c');
            for (let i = 0; i < 3; i++) {
                c.beginPath();
                c.arc(40, 88 - i * 4, 16 + i * 6, 3.6, 4.6);
                c.stroke();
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

    // ── Shop-Abteilung „Upgrades“: was es noch zu kaufen gibt ──
    shopCards() {
        this._sicher();
        let karten = '';
        for (const s of SKIN_LISTE) {
            if (s.herkunft !== 'shop' || this._besitz[s.id] || !this.figurFrei(s.figur)) continue;
            karten += `<div class="card" style="--a:#c77dff">
                <div class="head"><span class="ico">${s.emoji}</span><div><h3>${s.name}</h3>
                <p>${this._figurname(s.figur)}</p></div></div>
                <p>${s.text}</p>
                <canvas class="sk-cv" data-skin-fig="${s.figur}" data-skin-id="${s.id}"></canvas>
                <div class="foot">
                    <button class="btn small blue" data-act="skinsbuy" data-id="${s.id}"
                        ${(Game.jewels | 0) >= s.preis ? '' : 'disabled'}>💎 ${s.preis}</button>
                    <span class="up-hint">${(Game.jewels | 0) >= s.preis ? 'danach bei „Skins“ anziehbar' : 'noch 💎 ' + (s.preis - (Game.jewels | 0)) + ' zu wenig'}</span>
                </div></div>`;
        }
        if (!karten) {
            karten = `<div class="card" style="--a:#3ddc97">
                <div class="head"><span class="ico">👕</span><div><h3>Skins</h3>
                <p>Alle Kleider, die man kaufen kann, hast du schon. Der Rest ist Belohnung
                (Mega-Quest) oder kommt mit einem Fest.</p></div></div></div>`;
        }
        requestAnimationFrame(() => {
            const el = UI.screens.shop;
            if (el) this._maltKarten(el);
        });
        return karten;
    },

    _figurname(figur) {
        const h = (typeof POWER_HEROES !== 'undefined' ? POWER_HEROES.find(x => x.id === figur) : null) || { name: figur };
        return h.name;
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
            UI._shopTab = 'up';
            if (Game.openShop) Game.openShop(); else UI.renderShop();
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
    shopTab: 'up',
    shopCards: () => Skins.shopCards(),
});
