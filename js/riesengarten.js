// ── Welt 75: Riesengarten (ausgedacht von Claude, 02.12.2026) ──
// PLATZHALTER aus dem Geruest: Mark ist winzig zwischen riesigen Grashalmen und Gänseblümchen, die hoch
// sind wie Baeume – zwei Arten: Marienkaefer, die sich einrollen und auf Mark zurollen, und Ameisen, die
// beissen. Der goldene Marienkaefer mit blauen Punkten traegt den Schluessel, und der Zangenkoenig – ein
// Riesen-Hirschkaefer mit grossen Zangen und kleiner Krone – mit Zangenschnapp in einen angesagten Bereich
// vor seinem Kopf und Sturmlauf nach einer Warnlinie quer durch den Raum (prallt an der Wand ab und ist
// kurz benommen) baut ein Folgeauftrag (dieselbe Datei, js/riesengarten.js).
// Aussehen der Welt: theme 'riesengarten' in js/world.js, Gegend 79 in js/weltkarte.js.

// PLATZHALTER: Marienkaefer – rollt sich ein und rollt auf Mark zu.
class RgtKaefer extends Ghost {
    constructor(x, y) {
        super(x, y);
        this.phasesThroughWalls = false;        // PLATZHALTER: rollt ueber den Erdboden
        this.flying = false;
        this.speed = 62;
        this.hp = 8;
        this.maxHp = 8;
        this.color = '#ff5a4a';
        this.fxColor = '#1a1010';                // die schwarzen Punkte
        this.glowColor = '#c0201a';
    }
}

// PLATZHALTER: Ameise – lauft schnell heran und beisst.
class RgtAmeise extends Ghost {
    constructor(x, y) {
        super(x, y);
        this.phasesThroughWalls = false;        // PLATZHALTER: laeuft am Erdboden und beisst
        this.flying = false;
        this.speed = 50;
        this.hp = 6;
        this.maxHp = 6;
        this.color = '#5a2a1a';
        this.fxColor = '#8a4a2a';
        this.glowColor = '#e8c27a';
    }
}

// PLATZHALTER: Schluesseltraeger – goldener Marienkaefer mit blauen Punkten.
class RgtGoldkaefer extends RgtKaefer {
    constructor(x, y) {
        super(x, y);
        this.hp = 11;
        this.maxHp = 11;
        this.speed = 72;
        this.color = '#ffd23f';
        this.fxColor = '#2f6bff';                // die blauen Punkte
        this.glowColor = '#fff1a8';
    }
}

// PLATZHALTER: Boss „Zangenkoenig“ – nimmt solange den Riesenkrebs aus Welt 40 (Zangen, seitliches
// Zubinden). Leben vor der zentralen Hochrechnung in js/main.js: 149.
class RgtZangenkoenig extends BossGiantCrab {
    constructor(x, y) {
        super(x, y);
        this.hp = 149;
        this.maxHp = 149;
    }
}
