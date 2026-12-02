// ── Welt 67: Flammenhof (Idee von Leander, 02.12.2026) ──
// PLATZHALTER aus dem Geruest: Feuerhuener, die picken und kleine Feuerbaelle schiessen, das goldene
// Feuerhuhn mit blauer Flamme als Schluesseltraeger und der Riesen-Feuerhund „Glutbello“ mit grossen
// Feuerkugeln und Feuertornado baut ein Folgeauftrag (dieselbe Datei, js/flammenhof.js).
// Aussehen der Welt: theme 'flammenhof' in js/world.js, Gegend 71 in js/weltkarte.js.

class FlhHuhn extends Ghost {
    constructor(x, y) {
        super(x, y);
        this.phasesThroughWalls = false;        // PLATZHALTER: laeuft am Boden, pickt
        this.flying = false;
        this.speed = 56;
        this.hp = 7;
        this.maxHp = 7;
        this.color = '#ff7a2b';
        this.fxColor = '#ffb21f';
        this.glowColor = '#ff5a1f';
    }
}

// PLATZHALTER: Schluesseltraeger – goldenes Feuerhuhn mit blauer Flamme auf dem Kamm, etwas zaeher
// und schneller als die anderen (WELTEN-SPEZ Abschnitt 2).
class FlhGoldHuhn extends FlhHuhn {
    constructor(x, y) {
        super(x, y);
        this.hp = 10;
        this.maxHp = 10;
        this.speed = 68;
        this.color = '#ffc93c';
        this.fxColor = '#ffd23f';
        this.glowColor = '#3aa7ff';
    }
}

// PLATZHALTER: Boss „Glutbello“ – nimmt solange den Feuer-Phoenix aus Welt 8 (Feuerkugeln und
// Feuerwelle). Leben vor der zentralen Hochrechnung in js/main.js: 148, wie die Welten 58 bis 65.
class FlhGlutbello extends BossFirePhoenix {
    constructor(x, y) {
        super(x, y);
        this.hp = 148;
        this.maxHp = 148;
    }
}
