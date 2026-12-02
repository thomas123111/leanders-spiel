// Tageswelt-Erfinder (TAGESWELT-SPEZ Abschnitt 5, Version 9.14.0, Qwen 01.12.2026).
// Ein Aufruf = genau eine neue Tageswelt:
//   1. das Sprachmodell des Hauses (Gateway) erfindet einen Eintrag,
//   2. jedes Feld wird streng gegen Abschnitt 4 geprueft - höchstens drei Versuche, sonst abbruch ohne Änderung,
//   3. der Eintrag kommt an js/tageswelten.js, die Version steigt um die letzte Stelle (Nachtrag 1),
//   4. Weltentest für die neue Welt und für Welt 65; nur wenn beide grün sind, bleibt alles stehen.
// Ab „Welt 99“ tut das Werkzeug nichts mehr. Der Zugang zum Gateway steht in einer Datei AUSSERHALB des
// Repos (Standard: /home/sysadmin/leanders-tageswelt/zugang.json, zu überschreiben mit TAGESWELT_ZUGANG).
// Es wird nie eine geführte Ausgabe verlangt - JSON wird nur über die Anweisung erbeten und im Code geprueft.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ZUGANGS_DATEI = process.env.TAGESWELT_ZUGANG || '/home/sysadmin/leanders-tageswelt/zugang.json';

// Feste Liste der Sonderregeln (Abschnitt 4). Alle sieben sind im Spiel gebaut und geprüft.
const REGELN = [
    'riesengegner', 'minigegner', 'schnelle-gegner', 'doppelte-muenzen',
    'boss-schild', 'nebel', 'rueckenwind',
];
const REGEL_TEXT = {
    'riesengegner': 'alle Gegner sind 1,3-mal so gross und haben 1,6-mal so viel Leben',
    'minigegner': 'alle Gegner sind kleiner, dafür kommt jeder doppelt vor',
    'schnelle-gegner': 'alle Gegner bewegen sich 35 Prozent schneller',
    'doppelte-muenzen': 'jede Münze zählt doppelt',
    'boss-schild': 'der Boss ist alle vier Sekunden für anderthalb Sekunden undurchdringlich (sichtbarer Ring)',
    'nebel': 'dichter Nebel am Rand des Bildschirms',
    'rueckenwind': 'Mark läuft 25 Prozent schneller',
};

const WELT_DATEI = path.join(root, 'js', 'tageswelten.js');
const DATEN_DATEI = path.join(root, 'js', 'data.js');
const SW_DATEI = path.join(root, 'sw.js');
const INDEX_DATEI = path.join(root, 'index.html');

function abbruch(meldung) {
    console.log('ABBRUCH: ' + meldung);
    process.exit(1);
}

// ── Was es schon gibt (Namen, themes, Anzahl) – aus den Dateien, nicht aus dem Modell ──
function standLaden() {
    for (const f of [WELT_DATEI, DATEN_DATEI]) {
        if (!fs.existsSync(f)) abbruch('Datei fehlt: ' + path.relative(root, f));
    }
    const ctx = vm.createContext({ console: { log() {}, warn() {}, error() {} } });
    for (const f of ['js/utils.js', 'js/tageswelten.js', 'js/data.js']) {
        try {
            vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
        } catch (e) {
            abbruch(`js/${path.basename(f)} lesbar machen: ${e.message}`);
        }
    }
    // const-Vereinbarungen werden keine Eigenschaften des Kontexts – die Werte holt ein Ausdruck
    const globale = vm.runInContext('(typeof WORLDS === "undefined" ? [] : WORLDS)'
        + ' ; [typeof WORLDS === "undefined" ? [] : WORLDS, typeof TAGESWELTEN === "undefined" ? [] : TAGESWELTEN,'
        + ' typeof ADVENT_PLAETZE === "undefined" ? [] : ADVENT_PLAETZE]', ctx);
    const [welten, tages, advent] = globale;
    const themen = [];
    const namen = [];
    const bosse = [];
    // Hoechste vergebene Nummer ALLER normalen Welten: die handgebauten 1 bis 65 zahlen ueber ihren Platz,
    // die neuen handgebauten ab 67 und alle Tageswelten ueber ihr Feld nr. Namen und Bossnamen der neuen
    // Welten kommen dazu, sonst erfindet das Modell eine Welt zweimal.
    let hoechsteNr = 0;
    for (let i = 1; i < welten.length; i++) {
        const w = welten[i];
        if (!w || w.advent) continue;
        if (!w.nr && i > hoechsteNr) hoechsteNr = i;
        if (w.nr > hoechsteNr) hoechsteNr = w.nr;
        // Als Vorbild taugt jede gebaute Welt: die handgebauten bis 65 und die neuen ab 67
        if (w.theme !== 'tageswelt' && w.theme && themen.indexOf(w.theme) < 0) themen.push(w.theme);
        // Die Tageswelten unten stehen schon in ihrer eigenen Datei – ihre Namen kommen von dort
        if (w.theme !== 'tageswelt') {
            if (w.name) namen.push(w.name);
            if (w.boss) bosse.push(w.boss);
        }
    }
    for (const t of tages) if (t.nr > hoechsteNr) hoechsteNr = t.nr;
    for (const t of tages) {
        if (t.name) namen.push(t.name);
        if (t.boss) bosse.push(t.boss);
    }
    return {
        daten: tages,
        anzahl: tages.length,
        plaetze: welten.length,
        hoechsteNr,
        luecke: advent.length,          //Plaetze 66 bis 69 = Advent, deshalb ist Platz = Nummer + 4
        themen, namen, bosse,
    };
}

const heutig = () => {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};

// ── Feldprüfung (Abschnitt 4) ──
const FARBE = /^#[0-9a-f]{6}$/;
const EMOJI = /\p{Extended_Pictographic}/u;
const BUCHSTABEN = /^[A-Za-zÄÖÜäöüß][A-Za-zÄÖÜäöüß -]*$/;
function pruefe(eintrag, stand, nr) {
    const fehler = [];
    const ist = t => typeof eintrag === 'object' && eintrag !== null ? eintrag[t] : undefined;
    if (typeof eintrag !== 'object' || eintrag === null || Array.isArray(eintrag)) return ['kein JSON-Objekt'];
    const erlaubte = ['nr', 'datum', 'name', 'emoji', 'accent', 'himmel', 'boden', 'deko',
        'gegnerVon', 'bossVon', 'boss', 'regel', 'satz'];
    for (const f of erlaubte) if (!(f in eintrag)) fehler.push('Feld fehlt: ' + f);
    for (const f of Object.keys(eintrag)) if (erlaubte.indexOf(f) < 0 && f !== 'theme') fehler.push('Feld nicht erlaubt: ' + f);
    const name = String(ist('name') || '');
    if (!name || name.length > 22 || !BUCHSTABEN.test(name)) fehler.push('name: höchstens 22 Zeichen, nur Buchstaben, Umlaute, Leerzeichen, Bindestrich');
    if (stand.namen.indexOf(name) >= 0) fehler.push('name gibt es schon: ' + name);
    const zeichen = s => Array.from(String(s || ''));
    const emoji = zeichen(ist('emoji'));
    if (emoji.length !== 1 || !EMOJI.test(emoji[0] || '')) fehler.push('emoji: genau ein Emoji-Zeichen');
    if (!FARBE.test(String(ist('accent') || ''))) fehler.push('accent: #rrggbb in Kleinbuchstaben');
    for (const f of ['himmel', 'boden']) {
        const liste = ist(f);
        if (!Array.isArray(liste) || liste.length !== 2 || !liste.every(c => FARBE.test(String(c)))) {
            fehler.push(f + ': genau zwei #rrggbb');
        }
    }
    const deko = ist('deko');
    if (!Array.isArray(deko) || deko.length < 2 || deko.length > 4 || !deko.every(d => zeichen(d).length === 1 && EMOJI.test(String(d)))) {
        fehler.push('deko: 2 bis 4 Emoji-Zeichen');
    }
    for (const f of ['gegnerVon', 'bossVon']) {
        const w = String(ist(f) || '');
        if (stand.themen.indexOf(w) < 0) fehler.push(f + ': theme einer vorhandenen Welt 1 bis 65, z. B. ' + stand.themen.slice(0, 4).join(', '));
    }
    if (ist('gegnerVon') === ist('bossVon')) fehler.push('gegnerVon und bossVon muessen verschieden sein');
    const boss = String(ist('boss') || '');
    if (!boss || boss.length > 26 || !BUCHSTABEN.test(boss)) fehler.push('boss: höchstens 26 Zeichen, gleiche Zeichenregel wie name');
    if (stand.bosse.indexOf(boss) >= 0) fehler.push('Bossname gibt es schon: ' + boss);
    if (REGELN.indexOf(String(ist('regel') || '')) < 0) fehler.push('regel: eine aus ' + REGELN.join(', '));
    const satz = String(ist('satz') || '');
    if (!satz || satz.length > 90) fehler.push('satz: höchstens 90 Zeichen');
    if (String(ist('datum') || '') !== heutig()) fehler.push('datum: heute, also ' + heutig());
    if (!Number.isInteger(ist('nr')) || ist('nr') !== nr) fehler.push('nr: genau ' + nr + ' (ganze Zahl)');
    if (nr < 66 || nr > 99) fehler.push('nr: zwischen 66 und 99');
    return fehler;
}

// ── Das Sprachmodell des Hauses ──
function zugangLesen() {
    if (!fs.existsSync(ZUGANGS_DATEI)) abbruch('Zugangsdatei fehlt: ' + ZUGANGS_DATEI);
    let zu;
    try {
        zu = JSON.parse(fs.readFileSync(ZUGANGS_DATEI, 'utf8'));
    } catch (e) {
        abbruch('Zugangsdatei ist kein JSON: ' + e.message);
    }
    if (!zu.url || !zu.keyFile || !zu.modell) abbruch('Zugangsdatei braucht url, keyFile und modell');
    if (!fs.existsSync(zu.keyFile)) abbruch('Schluesseldatei fehlt: ' + zu.keyFile);
    const schluessel = fs.readFileSync(zu.keyFile, 'utf8').trim();
    if (!schluessel) abbruch('Schluesseldatei ist leer');
    return { url: zu.url, schluessel, modell: zu.modell };
}

function anweisung(stand, nr, vorhin) {
    return [
        'Du erfindest eine neue Welt fuer das Huepfspiel "Leanders Spiel" (Version 9.14.0).',
        'Das Spiel ist fuer ein Kind im Grundschulalter: lustig, spannend, bunt - NICHT gruselig-brutal.',
        '',
        'Antworte NUR mit genau einem JSON-Objekt, ohne erklaerenden Text, ohne Markdown, ohne Codeblock.',
        'Das Objekt hat genau diese Felder:',
        '  "nr": ' + nr + ' (Ganze Zahl, vorgegeben)',
        '  "datum": "' + heutig() + '" (heute, JJJJ-MM-TT)',
        '  "name": Weltname, höchstens 22 Zeichen, nur Buchstaben, Umlaute, Leerzeichen und Bindestrich',
        '  "emoji": GENAU EIN Emoji-Zeichen (nicht zwei, nicht drei), z. B. "🍭"',
        '  "accent": eine Farbe als #rrggbb in Kleinbuchstaben, z. B. "#ff9ecb" - NUR dieses Format, nie ein Farbwort',
        '  "himmel": GENAU zwei Farben im Format #rrggbb als Liste, z. B. ["#2b1b4d","#ff9ecb"] - keine Beschreibungstexte',
        '  "boden": GENAU zwei Farben im Format #rrggbb als Liste, z. B. ["#c94f8a","#ffd23f"] - keine Beschreibungstexte',
        '  "deko": Liste mit 2 bis 4 einzelnen Emoji-Zeichen, z. B. ["🍭","🧁","🎈"]',
        '  "gegnerVon": theme einer vorhandenen Welt, davon kommen die Gegner',
        '  "bossVon": theme einer ANDEREN vorhandenen Welt, davon kommt der Boss',
        '  "boss": neuer Bossname, höchstens 26 Zeichen, gleiche Zeichenregel wie der Weltname',
        '  "regel": eine Sonderregel, genau ein Wort aus dieser Liste',
        '  "satz": ein Satz, worum es in der Welt geht, höchstens 90 Zeichen',
        '',
        'Themes (nur die exakte Schreibweise, eine Welt davon fuer gegnerVon und eine andere fuer bossVon):',
        '  ' + stand.themen.join(', '),
        '',
        'Sonderregeln (genau eine, exakt so abschreiben):',
        ...REGELN.map(r => '  ' + r + ' = ' + REGEL_TEXT[r]),
        '',
        'Diese Weltnamen gibt es schon, erfinde einen neuen: ' + stand.namen.join(', '),
        'Diese Bossnamen gibt es schon, erfinde einen neuen: ' + stand.bosse.join(', '),
        vorhin ? '\nDein letzter Versuch wurde abgelehnt: ' + vorhin + '\nBitte korrigieren und erneut nur das JSON-Objekt senden.' : '',
        'Farben sollen zu dem Wort passen, das die Welt beschreibt.',
        '',
        'So sieht ein fertiges Objekt beispielhaft aus (Werte abschreiben ist verboten, erfinde eigene):',
        '{"nr":' + nr + ',"datum":"' + heutig() + '","name":"Zuckerwatte-Huegel","emoji":"🍭",'
        + '"accent":"#ff9ecb","himmel":["#2b1b4d","#ff9ecb"],"boden":["#c94f8a","#ffd23f"],'
        + '"deko":["🍭","🧁","🎈"],"gegnerVon":"candy","bossVon":"unicorn","boss":"Zuckerwatte-Riese",'
        + '"regel":"doppelte-muenzen","satz":"Auf den huegenden Zuckerwatte-Bergen kullern grosse Bonbons herum."}',
    ].filter(s => s !== '').join('\n');
}

async function modelRuf(zugang, stand, nr, vorhin) {
    const antwort = await fetch(zugang.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + zugang.schluessel },
        body: JSON.stringify({
            model: zugang.modell,
            max_tokens: 3000,
            temperature: 0.95,
            messages: [
                { role: 'system', content: 'Du antwortest ausschliesslich mit einem einzigen JSON-Objekt.' },
                { role: 'user', content: anweisung(stand, nr, vorhin) },
            ],
        }),
        signal: AbortSignal.timeout(240000),
    });
    const roh = await antwort.text();
    if (!antwort.ok) throw new Error('Gateway antwortete mit ' + antwort.status + ': ' + roh.slice(0, 160));
    let daten = null;
    try {
        daten = JSON.parse(roh);
    } catch (e) {
        throw new Error('Gateway antwortete ohne JSON: ' + roh.slice(0, 160));
    }
    const text = ((daten.choices || [])[0] || {}).message?.content;
    if (!text) throw new Error('Gateway lieferte keinen Text: ' + roh.slice(0, 160));
    return text;
}

// erstes geschweiftes Objekt im Text finden und als JSON lesen (egal ob Prosa drumherum steht)
function jsonFinden(text) {
    const anfang = String(text).indexOf('{');
    if (anfang < 0) return null;
    let tiefe = 0, inText = false;
    for (let i = anfang; i < String(text).length; i++) {
        const c = String(text)[i];
        if (inText) {
            if (c === '"') inText = false;
            else if (c === '\\') i++;
            continue;
        }
        if (c === '"') inText = true;
        else if (c === '{') tiefe++;
        else if (c === '}') {
            tiefe--;
            if (tiefe === 0) {
                try { return JSON.parse(String(text).slice(anfang, i + 1)); }
                catch (e) { break; }
            }
        }
    }
    return null;
}

// ── Dateien aendern ──
function schreibe(datei, text) { fs.writeFileSync(datei, text, 'utf8'); }

function anhaengen(eintrag) {
    const quelltext = fs.readFileSync(WELT_DATEI, 'utf8');
    const ende = quelltext.lastIndexOf('];');
    if (ende < 0) abbruch('js/tageswelten.js hat kein Ende der Liste');
    const zeile = '    { ' + ['nr', 'datum', 'name', 'emoji', 'accent', 'himmel', 'boden', 'deko',
        'gegnerVon', 'bossVon', 'boss', 'regel', 'satz', 'theme']
        .map(f => f + ': ' + JSON.stringify(eintrag[f]))
        .join(', ') + ' },\n';
    schreibe(WELT_DATEI, quelltext.slice(0, ende) + zeile + quelltext.slice(ende));
}

// Nachtrag 1: die LETZTE Stelle der Version in sw.js steigt um 1 (9.14.0 -> 9.14.1, 9.15.0 -> 9.15.1).
// Die allererste Tageswelt (Welt 66) laesst die Version, wie sie ist - sie ist mit 9.14.0 gebaut.
function versionHochzahlen() {
    const sw = fs.readFileSync(SW_DATEI, 'utf8');
    const treffer = sw.match(/^const APP_VERSION = '([0-9]+)\.([0-9]+)\.([0-9]+)';$/m);
    if (!treffer) throw new Error('APP_VERSION in sw.js nicht gefunden');
    const alte = treffer[0].match(/'([^']+)'/)[1];
    const neu = treffer[1] + '.' + treffer[2] + '.' + (Number(treffer[3]) + 1);
    schreibe(SW_DATEI, sw.replace(treffer[0], "const APP_VERSION = '" + neu + "';"));
    const index = fs.readFileSync(INDEX_DATEI, 'utf8');
    schreibe(INDEX_DATEI, index.split('?v=' + alte).join('?v=' + neu));
    return { alte, neu };
}

// Der Inhalt der drei Dateien vor dem Eingriff - davon geht alles zurueck, was nicht gruen wird.
function sicherungskopie(dateien) {
    const kopien = new Map();
    for (const f of dateien) {
        const p = path.join(root, f);
        kopien.set(f, fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null);
    }
    return function zurueck() {
        for (const [f, inhalt] of kopien) {
            const p = path.join(root, f);
            if (inhalt === null) {
                try { fs.unlinkSync(p); } catch (e) { /* war nicht da */ }
            } else {
                fs.writeFileSync(p, inhalt, 'utf8');
            }
        }
    };
}

function weltTest(platz) {
    try {
        const ausgabe = execFileSync('node', ['tools/smoke-welt.mjs', String(platz), '65'],
            { cwd: root, encoding: 'utf8', timeout: 900000 });
        console.log(ausgabe.trimEnd().split('\n')
            .filter(l => !/^OK   Zust|^OK   Spielstand/.test(l)).map(l => '  ' + l).join('\n'));
        // Die neue Welt muss wirklich gelaufen sein - sonst war die Zahl ausserhalb der Weltliste
        return /Welten in Ordnung/.test(ausgabe) && !/FEHLER/.test(ausgabe)
            && new RegExp('Welt ' + platz + ':').test(ausgabe);
    } catch (e) {
        const text = String((e.stdout || '') + (e.stderr || ''));
        console.log(text.trimEnd().split('\n').slice(-14).map(l => '  ' + l).join('\n'));
        return false;
    }
}

// ── Ablauf ──
const stand = standLaden();
// Naechste Nummer = hoechste vergebene Nummer aller normalen Welten plus 1 (mit den Welten 67 bis 72 also 73).
const nr = stand.hoechsteNr + 1;
if (nr > 99) {
    console.log('Welt 99 erreicht');
    process.exit(0);
}
// Platz = Nummer + 4: die vier Adventsplätze 66 bis 69 sind die Lücke, kein Platz einer vorhandenen Welt
// verschiebt sich. Mit Welt 73 ist das Platz 77 – hinter den sechs neuen handgebauten Welten.
const platz = nr + stand.luecke;
// Für denselben Tag gibt es genau eine Welt (der tägliche Lauf prüft das vorher, hier die Sicherung)
if (stand.daten.some(d => String(d.datum || '') === heutig()) && process.argv.indexOf('--erneut') < 0) {
    console.log('Fuer ' + heutig() + ' gibt es schon eine Tageswelt. Nochmal mit --erneut.');
    process.exit(0);
}
const zugang = zugangLesen();
console.log(`Tageswelt ${nr} (Platz ${platz}) fuer ${heutig()} - Modell ${zugang.modell}`);

let eintrag = null, fehlerListe = [];
for (let versuch = 1; versuch <= 3 && !eintrag; versuch++) {
    let text;
    try {
        text = await modelRuf(zugang, stand, nr, fehlerListe.join('; '));
    } catch (e) {
        fehlerListe = ['Modelllauf fehlgeschlagen: ' + e.message];
        console.log(`  Versuch ${versuch}: ${fehlerListe[0]}`);
        continue;
    }
    const kandidat = jsonFinden(text);
    fehlerListe = pruefe(kandidat, stand, nr);
    if (fehlerListe.length) {
        console.log(`  Versuch ${versuch}: abgelehnt (${fehlerListe.slice(0, 3).join('; ')})`);
        continue;
    }
    eintrag = kandidat;
        eintrag.theme = 'tageswelt';
}
if (!eintrag) abbruch('nach drei Versuchen kein gueltiger Eintrag: ' + fehlerListe.join('; '));

const geaendert = ['js/tageswelten.js', 'sw.js', 'index.html'];
const stelleAllesWiederHer = sicherungskopie(geaendert);
let zaehlt = null;
try {
    anhaengen(eintrag);
    // Selbstkontrolle: der Eintrag muss wirklich auf dem erwarteten Platz gelandet sein
    const nachher = standLaden();
    if (nachher.anzahl !== stand.anzahl + 1 || nachher.plaetze - 1 !== platz) {
        stelleAllesWiederHer();
        abbruch(`Eintrag landete auf Platz ${nachher.plaetze - 1}, erwartet war Platz ${platz}`);
    }
    if (stand.anzahl > 0) zaehlt = versionHochzahlen();
} catch (e) {
    // Auch ein Schreib- oder Zaehlerfehler darf keine halbfertige Welt hinterlassen
    stelleAllesWiederHer();
    abbruch('abgebrochen und alle Dateien zurueckgesetzt: ' + ((e && e.message) || e));
}
console.log(`  Welt ${nr} „${eintrag.name}“, Boss „${eintrag.boss}“, Regel ${eintrag.regel}`
    + (zaehlt ? `, Version ${zaehlt.alte} -> ${zaehlt.neu}` : `, Version bleibt`));
console.log('  Weltentest fuer Platz ' + platz + ' und 65 ...');
if (!weltTest(platz)) {
    stelleAllesWiederHer();
    abbruch('Weltentest rot - alle Dateien zurueckgesetzt');
}
console.log(`FERTIG: Welt ${nr} „${eintrag.name}“ liegt in js/tageswelten.js und der Weltentest ist gruen.`);
