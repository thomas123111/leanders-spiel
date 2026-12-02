// ── Welten-Daten: eine Quelle für Namen, Themen, Farben, Bosse ──
// theme = Aussehen der Welt (js/world.js), accent = Leitfarbe für Menü/HUD.

const WORLDS = [
    { name: 'Trainingsplatz', theme: 'training', accent: '#7bd66b', emoji: '🎯', boss: null },
    { name: 'Geisterschloss', theme: 'castle', accent: '#a877ff', emoji: '👻', boss: 'König Geist' },
    { name: 'Maschinen-Hof', theme: 'factory', accent: '#ff9a3c', emoji: '🐤', boss: 'Riesen-Küken' },
    { name: 'Schleim-Arena', theme: 'slime', accent: '#5fe06b', emoji: '🟢', boss: 'König Schleim' },
    { name: 'Schatten-Burg', theme: 'shadowcastle', accent: '#ff5d73', emoji: '🦇', boss: 'Schatten-Fledermaus' },
    { name: 'Pilz-Wald', theme: 'mushroom', accent: '#ff7a59', emoji: '🍄', boss: 'Riesen-Pilz' },
    { name: 'Mücken-Sumpf', theme: 'swamp', accent: '#9ccc4a', emoji: '🦟', boss: 'Riesen-Mücke' },
    { name: 'Antarktis', theme: 'ice', accent: '#7fd8ff', emoji: '🐧', boss: 'Schnee-Adler' },
    { name: 'Vulkan-Insel', theme: 'volcano', accent: '#ff6a2b', emoji: '🌋', boss: 'Feuer-Phönix' },
    { name: 'Schatten-Dimension', theme: 'shadow', accent: '#b36bff', emoji: '🌀', boss: 'Schatten-Meister' },
    { name: 'Obst-Paradies', theme: 'orchard', accent: '#ffb02e', emoji: '🍎', boss: 'Obst-König' },
    { name: 'Pixel-Welt', theme: 'pixel', accent: '#4c9bff', emoji: '👾', boss: 'Pixel-Roboter' },
    { name: 'Sternen-Galaxie', theme: 'space', accent: '#ffc83d', emoji: '⭐', boss: 'Sternen-Ritter' },
    { name: 'Knochen-Tal', theme: 'bones', accent: '#f3e3c3', emoji: '💀', boss: 'Knochen-Reiter' },
    { name: 'Gift-Sumpf', theme: 'poison', accent: '#6bff5a', emoji: '🐍', boss: 'Hydra' },
    { name: 'Steinwelt', theme: 'stone', accent: '#b9c3d6', emoji: '🗿', boss: 'Stein-Dämon' },
    { name: 'Obst-Ninja', theme: 'dojo', accent: '#ff7b9c', emoji: '🥷', boss: 'Frucht-Gigant' },
    { name: 'Dino-Welt', theme: 'dino', accent: '#9bd65b', emoji: '🦖', boss: 'Stachel-T-Rex' },
    { name: 'Chrono-Sphäre', theme: 'chrono', accent: '#6fe7ff', emoji: '⏰', boss: 'Riesen-Zeitkugel' },
    { name: 'Schatten-Sümpfe', theme: 'shadowswamp', accent: '#77f08d', emoji: '🐊', boss: 'Schatten-Krokodil' },
    { name: 'Fußball-Arena', theme: 'football', accent: '#ffb020', emoji: '⚽', boss: 'Riesen-Fußball' },
    { name: 'Schrottplatz', theme: 'scrap', accent: '#c7ced9', emoji: '🦝', boss: 'Riesen-Waschbär' },
    { name: 'Zombie Academy', theme: 'zombie', accent: '#8ee86a', emoji: '🧟', boss: 'Riesen-Zombie' },
    { name: 'Schmetterlingwelt', theme: 'butterfly', accent: '#ff8ad8', emoji: '🦋', boss: 'Drei-Kopf-Schmetterling' },
    { name: 'Drachenberg', theme: 'dragon', accent: '#ff8a3d', emoji: '🐉', boss: 'Drachenvater' },
    { name: 'Vollmondwald', theme: 'werewolf', accent: '#ff4a4a', emoji: '🐺', boss: 'Riesen-Werwolf' },
    { name: 'Wolkenfestung', theme: 'angel', accent: '#ffd66b', emoji: '👼', boss: 'Schwert-Engel' },
    { name: 'Pyramidengrab', theme: 'mummy', accent: '#e8c27a', emoji: '🏺', boss: 'Drei-Kopf-Mumie' },
    { name: 'Glutschmiede', theme: 'firepig', accent: '#ff6b2e', emoji: '🐷', boss: 'Hammer-Schweinefrau' },
    { name: 'Gewitterwolken', theme: 'thunder', accent: '#ffe74a', emoji: '⚡', boss: 'Hundert-Augen-Blitzball' },
    { name: 'Hexenwald', theme: 'witch', accent: '#b884ff', emoji: '🧙', boss: 'Metallarm-Hexe' },
    { name: 'Hasenhügel', theme: 'bunny', accent: '#ffb3d1', emoji: '🐰', boss: 'Riesenhase' },
    { name: 'Teufelsschlucht', theme: 'devil', accent: '#ff3b5c', emoji: '👿', boss: 'Vier-Arm-Teufel' },
    { name: 'Alienplanet', theme: 'alien', accent: '#6dff8a', emoji: '👽', boss: 'Blaster-Raumschiff' },
    { name: 'Spinnenhöhle', theme: 'spider', accent: '#a8ff3c', emoji: '🕷️', boss: 'Riesenspinne' },
    { name: 'Krötensumpf', theme: 'toad', accent: '#9ccc4a', emoji: '🐸', boss: 'Drei-Kopf-Kröte' },
    { name: 'Zwergengarten', theme: 'dwarf', accent: '#ff7a3c', emoji: '⛏️', boss: 'Riesenzwerg' },
    { name: 'Monsterwald', theme: 'treemonster', accent: '#6fcf4a', emoji: '🌳', boss: 'Riesenbaum' },
    { name: 'Glutberg', theme: 'golem', accent: '#ff8a2b', emoji: '🔥', boss: 'Riesen-Feuergolem' },
    { name: 'Kürbisfeld', theme: 'pumpkin', accent: '#ff9a1f', emoji: '🎃', boss: 'Kürbisvater' },
    { name: 'Krebsstrand', theme: 'crab', accent: '#ff5f4a', emoji: '🦀', boss: 'Riesenkrebs' },
    { name: 'Adlerhorst', theme: 'eagle', accent: '#e8c27a', emoji: '🦅', boss: 'Riesenadler' },
    { name: 'Fuchsfestung', theme: 'fox', accent: '#ff8c32', emoji: '🦊', boss: 'Riesenfuchs' },
    { name: 'Stachelwald', theme: 'porcupine', accent: '#c8a06a', emoji: '🦔', boss: 'Riesen-Stachelschwein' },
    { name: 'Dschungelfelsen', theme: 'gorilla', accent: '#5fd44a', emoji: '🦍', boss: 'Riesen-Gorilla' },
    { name: 'Pfauen-Insel', theme: 'peacock', accent: '#2fc0d8', emoji: '🦚', boss: 'Riesenpfau' },
    { name: 'Clownzirkus', theme: 'clown', accent: '#ff5a6e', emoji: '🤡', boss: 'Riesenclown' },
    { name: 'Bambuswald', theme: 'panda', accent: '#8fdc5a', emoji: '🐼', boss: 'Großer Panda' },
    { name: 'Regenbogental', theme: 'unicorn', accent: '#c9a8ff', emoji: '🦄', boss: 'Rieseneinhorn' },
    { name: 'Vampirschloss', theme: 'vampire', accent: '#b0324f', emoji: '🧛', boss: 'Riesenvampir' },
    { name: 'Schneemann-Tal', theme: 'snowman', accent: '#bfe4ff', emoji: '⛄', boss: 'Riesenschneemann' },
    { name: 'Süßigkeitenland', theme: 'candy', accent: '#ff5aa0', emoji: '🍬', boss: 'Riesen-Gummibär' },
    { name: 'Rattenkanal', theme: 'rat', accent: '#8a9a5a', emoji: '🐀', boss: 'Riesenratte' },
    { name: 'Skorpionwüste', theme: 'scorpion', accent: '#ff8c4a', emoji: '🦂', boss: 'Riesenskorpion' },
    { name: 'Wackelpudding-See', theme: 'pudding', accent: '#ffb03a', emoji: '🍮', boss: 'Riesen-Puddingmonster' },
    { name: 'Nudelland', theme: 'noodle', accent: '#ff5a4a', emoji: '🍝', boss: 'Riesen-Spaghetti-Monster' },
    { name: 'Bienenstock', theme: 'bee', accent: '#ffc21f', emoji: '🐝', boss: 'Bienenkönigin' },
    { name: 'Affeninsel', theme: 'monkey', accent: '#c98a4a', emoji: '🐒', boss: 'Riesenaffe' },
    { name: 'Gürteltier-Canyon', theme: 'armadillo', accent: '#e8763a', emoji: '🌵', boss: 'Panzerkönig' },
    { name: 'Fledermausgrotte', theme: 'echobat', accent: '#b07aff', emoji: '🦇', boss: 'Fledermaus-Mutter' },
    { name: 'Hamsterlabyrinth', theme: 'hamster', accent: '#ffb84a', emoji: '🐹', boss: 'Riesenhamster Pausback' },
    { name: 'Bärenhöhle', theme: 'bear', accent: '#e8a03a', emoji: '🐻', boss: 'Grizzly-Koloss' },
    { name: 'Seepferdchen-Garten', theme: 'seahorse', accent: '#4fd8c0', emoji: '🐠', boss: 'Seedrache' },
    { name: 'Perlenpalast', theme: 'mermaid', accent: '#7fb6ff', emoji: '🧜', boss: 'Meereskönigin Perla' },
    { name: 'Eulenturm', theme: 'owl', accent: '#ffd98a', emoji: '🦉', boss: 'Uhu der Weise' },
    { name: 'Biberdamm', theme: 'beaver', accent: '#d8913a', emoji: '🦫', boss: 'Biber-Ingenieur' },
    // ── Advents-Welten (advent: true) ──
    // Sonderwelten des Advents-Knopfs: nicht auf der Weltkarte, kein Freischalten, sie gelten nicht
    // als neue Welt. Alles, was „letzte Welt“ meint, bleibt bei der letzten normalen Welt (LAST_WORLD).
    { name: 'Lebkuchendorf', theme: 'gingerbread', accent: '#ff8a4a', emoji: '🍪', boss: 'Krümelkönig', advent: true },
    { name: 'Glitzerwald', theme: 'glitterforest', accent: '#7fe0c8', emoji: '🌲', boss: 'Oberstern-Tanne', advent: true },
    { name: 'Wichtelwerkstatt', theme: 'elfworkshop', accent: '#ff5a5a', emoji: '🧝', boss: 'Oberwichtel Grummel', advent: true },
    { name: 'Nordpol-Dorf', theme: 'northpole', accent: '#9fd8ff', emoji: '🎅', boss: 'Schlittenkönig Frost', advent: true },
];

// ── Handgebaute Welten ab Nummer 67 (Idee von Leander, 02.12.2026) ──
// Ganz normale Welten: eigene Datei, eigenes Aussehen, eigene Gegend, eigener Boss - keine Tageswelten.
// `nr` ist die Zahl, die das Kind sieht. Ihr Platz im Verzeichnis ist Nummer + 4 (die vier Adventsplätze
// 66 bis 69 sind die Lücke, die kein Spielstand hergibt), also 71 bis 79.
const WELTEN_AB_66 = [
    { nr: 67, name: 'Flammenhof', theme: 'flammenhof', accent: '#ff8a2b', emoji: '🐔', boss: 'Glutbello' },
    { nr: 68, name: 'Koboldschlucht', theme: 'koboldschlucht', accent: '#c9a8ff', emoji: '💎', boss: 'Riesen-Schattenkobold' },
    { nr: 69, name: 'Monsterstadt', theme: 'monsterstadt', accent: '#ff8ad8', emoji: '👹', boss: 'Riesenmonster' },
    { nr: 70, name: 'Yetigipfel', theme: 'yetigipfel', accent: '#a8d8ff', emoji: '🏔️', boss: 'Riesen-Eis-Yeti' },
    { nr: 71, name: 'Saurierklippen', theme: 'saurierklippen', accent: '#ff9a5a', emoji: '🦕', boss: 'Riesen-Flugsaurier' },
    { nr: 72, name: 'Geisterturnier', theme: 'geisterturnier', accent: '#3aff9a', emoji: '⚔️', boss: 'Riesen-Rittergeist' },
    { nr: 73, name: 'Piratenbucht', theme: 'piratenbucht', accent: '#ffd23f', emoji: '🏴‍☠️', boss: 'Kapitän Krake' },
    { nr: 74, name: 'Spielzeugkiste', theme: 'spielzeugkiste', accent: '#ff5aa0', emoji: '🧸', boss: 'Springteufel Boing' },
    { nr: 75, name: 'Riesengarten', theme: 'riesengarten', accent: '#7fdc6a', emoji: '🐞', boss: 'Zangenkönig' },
];

// ── Welten ab Nummer 66 anhängen: Tageswelten und die neuen handgebauten, nach ihrer Nummer einsortiert ──
// (js/tageswelten.js läuft vor dieser Datei) Die Advents-Welten behalten ihre Plätze 66 bis 69, dahinter
// beginnt Platz 70: die niedrigste Nummer zuerst, also Korallengarten (66) auf Platz 70, dann die neuen
// Welten 67 bis 75 auf den Plätzen 71 bis 79. Kein Platz einer vorhandenen Welt verschiebt sich je, denn
// Spielstände merken sich Plätze. Fehlt eine Nummer, rückt der Rest auf - das Verzeichnis bleibt dicht.
const TAGESWELTEN_LISTE = (typeof TAGESWELTEN === 'undefined' || !Array.isArray(TAGESWELTEN))
    ? [] : TAGESWELTEN;
const TAGESWELTEN_GEFORMT = TAGESWELTEN_LISTE.map(w => Object.assign({ theme: 'tageswelt' }, w));
for (const w of WELTEN_AB_66.concat(TAGESWELTEN_GEFORMT).sort((a, b) => a.nr - b.nr)) WORLDS.push(w);
// Erster Platz mit Tageswelt-Aussehen (70), 0 solange es keine Tageswelt gibt.
const TAGESWELT_AB = Math.max(0, WORLDS.findIndex(w => w && w.theme === 'tageswelt'));
// Die Plätze der vier Advents-Welten (66 bis 69) – ihre Zahl ist die Grösse der Lücke.
const ADVENT_PLAETZE = WORLDS.reduce((liste, w, i) => (w && w.advent ? (liste.push(i), liste) : liste), []);

// Letzte NORMALE Welt: die letzte Welt ohne advent-Merkmal – heute Platz 79 (Welt 75 Riesengarten).
// Advents-Welten sind nie die letzte Welt, deshalb zählt hier nicht die Länge des Verzeichnisses.
const LAST_WORLD = WORLDS.reduce((letzte, w, i) => (w.advent ? letzte : i), 0);
// Höchste Weltennummer überhaupt (79 mit den neun neuen Welten) – für alles, das jede Welt meint.
const ALLE_WELTEN = WORLDS.length - 1;
// Die Welt mit dem grossen Finale (Ende WIN): das bleibt Welt 65. Tageswelten dahinter hören wie jede
// andere Welt mit „Welt geschafft“ auf – einen Endboss für die Tageswelten gibt es nicht.
const SIEG_WELT = 65;
// Alle normalen Welten der Reihe nach (ohne Training, ohne Adventsplätze): 1..65, 70, 71, …
const NORMALE_WELTEN = WORLDS.map((w, i) => i).filter(i => i >= 1 && !WORLDS[i].advent);

function istAdventWelt(n) {
    const w = WORLDS[n | 0];
    return !!w && w.advent === true;
}

function worldInfo(n) {
    return WORLDS[clamp(n | 0, 0, ALLE_WELTEN)];
}

// ── Einziges Maß für jede „Welt N“-Anzeige (HUD, Weltkarte, Pause, Endseite, Countdown, Modi) ──
// Ab der neuen Weltengruppe (Nummern ab 66) steht die Zahl am Eintrag selbst (`nr`) – die Welten werden
// nach ihrer Nummer einsortiert und sind nicht mehr lückenlos hintereinander. Ältere Plätze bis 65
// behalten die Zahl des Platzes, die Advents-Welten bekommen gar keine Zahl: sie hiessen sonst zweimal
// „Welt 66“, ihre Anzeigen nehmen stattdessen den Namen (siehe weltText).
function weltAnzeige(n) {
    const i = n | 0;
    const w = WORLDS[i];
    if (i <= 0 || !w || istAdventWelt(i)) return 0;
    if (w.nr) return w.nr;
    // Vor dem Tageswelt-Block (und ohne jeden Tageswelt-Eintrag) bleibt die Zahl der Platz selbst.
    return TAGESWELT_AB > 0 && i >= TAGESWELT_AB ? i - ADVENT_PLAETZE.length : i;
}

// Der Titel einer Welt für alle Texte: „Welt 66“, für den Trainingplatz „Training“, für eine
// Advents-Welt ihr Name.
function weltText(n) {
    const i = n | 0;
    if (i <= 0) return 'Training';
    const zahl = weltAnzeige(i);
    return zahl ? 'Welt ' + zahl : String(worldInfo(i).name || '');
}

// Der Titel fuer Ueberschriften (Pause, Endseite, Countdown): „Welt 66 · Zuckerwatte-Huegel“.
// Advents-Welten haben keine Zahl und weltText liefert schon ihren Namen - dort wird er nicht zweimal gesetzt.
function weltKopf(n) {
    const titel = weltText(n);
    const info = worldInfo(n);
    const name = String((info && info.name) || '');
    return name && titel.indexOf(name) < 0 ? titel + ' · ' + name : titel;
}

// Rückweg Zahl -> Platz. Ab der neuen Weltengruppe steht die Zahl am Eintrag, also sucht hier die Suche
// den Eintrag mit dieser Nummer (66 -> 70, 67 -> 71, 73 -> 77). Ältere Zahlen sind weiter ihr Platz selbst.
function weltPlatz(zahl) {
    const z = zahl | 0;
    for (let i = 1; i < WORLDS.length; i++) if (WORLDS[i] && WORLDS[i].nr === z) return i;
    return TAGESWELT_AB > 0 && z >= TAGESWELT_AB - ADVENT_PLAETZE.length ? z + ADVENT_PLAETZE.length : z;
}

// Jeder Platz, der eine Advents-Welt ist, wird auf die nächste normale Welt gedreht. Alles, das eine
// Welt aus einer Zahl wählt (Spielarten, Zufall, Halle), läuft darüber und landet nie im Adventsblock.
function normaleWelt(n) {
    const i = clamp(n | 0, 1, LAST_WORLD);
    if (!istAdventWelt(i)) return i;
    for (let k = i + 1; k <= LAST_WORLD; k++) if (!istAdventWelt(k)) return k;
    for (let k = i - 1; k >= 1; k--) if (!istAdventWelt(k)) return k;
    return 1;
}

// Die nächste normale Welt: nach Platz 65 kommt Platz 70. Gibt n zurück, wenn es keine mehr gibt.
function naechsteNormaleWelt(n) {
    let i = (n | 0) + 1;
    while (i <= LAST_WORLD && istAdventWelt(i)) i++;
    return i <= LAST_WORLD ? i : (n | 0);
}

// Gibt es nach dieser Welt noch eine normale Welt? (Steuert die „WEITER“-Knöpfe.)
function hatWeitereWelt(n) {
    const i = n | 0;
    return !istAdventWelt(i) && naechsteNormaleWelt(i) !== i;
}

// Freie Welt für „Überrasch mich!“ – nur normale Welten bis zum freigeschalteten Maximum
function zufallsWelt(bis) {
    const oben = Math.max(1, Math.min(bis | 0, LAST_WORLD));
    const frei = NORMALE_WELTEN.filter(i => i <= oben);
    return frei.length ? frei[Math.floor(Math.random() * frei.length)] : 1;
}

// Die Daten einer Tageswelt (sonst null) – name, satz, regel, gegnerVon, bossVon, …
function tagesweltZu(n) {
    const w = WORLDS[n | 0];
    return w && w.theme === 'tageswelt' ? w : null;
}

// Platz der ersten Welt mit diesem Aussehen (Gegner und Boss einer Tageswelt kommen daher), 0 wenn keine.
// Das Tageswelt-Aussehen ist nie eine Vorlage: sonst ruft sich der Tageswelt-Zweig in
// Game._spawnWorldContent ueber gegnerVon/bossVon selbst wieder auf.
function weltMitTheme(theme) {
    if (theme === 'tageswelt') return 0;
    for (let i = 1; i < WORLDS.length; i++) {
        if (!WORLDS[i].advent && WORLDS[i].theme === theme) return i;
    }
    return 0;
}
