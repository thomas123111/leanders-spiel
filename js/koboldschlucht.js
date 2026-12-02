// ── Welt 68: Koboldschlucht (Idee von Leander, 02.12.2026) ──
// PLATZHALTER aus dem Geruest: Schattenkobolde, die Schattenpuder werfen (die Wolke bleibt etwa zwei
// Sekunden liegen und macht darin langsamer), der Kobold mit goldener Zipfueltze und Laterne als
// Schluesseltraeger und der Riesen-Schattenkobold mit Schattenkeule baut ein Folgeauftrag
// (dieselbe Datei, js/koboldschlucht.js).
// Aussehen der Welt: theme 'koboldschlucht' in js/world.js, Gegend 72 in js/weltkarte.js.

class KbsKobold extends Ghost {
    constructor(x, y) {
        super(x, y);
        this.phasesThroughWalls = false;        // PLATZHALTER: laeuft am Boden, wirft Puder
        this.flying = false;
        this.speed = 52;
        this.hp = 7;
        this.maxHp = 7;
        this.color = '#8f6ad8';
        this.fxColor = '#b07aff';
        this.glowColor = '#b07aff';
    }
}

// PLATZHALTER: Schluesseltraeger – Kobold mit goldener Zipfueltze und kleiner leuchtender Laterne.
class KbsLaternenkobold extends KbsKobold {
    constructor(x, y) {
        super(x, y);
        this.hp = 10;
        this.maxHp = 10;
        this.speed = 64;
        this.color = '#ffc93c';
        this.fxColor = '#ffd23f';
        this.glowColor = '#ffe066';
    }
}

// PLATZHALTER: Boss „Riesen-Schattenkobold“ – nimmt solange den Schatten-Meister aus Welt 9
// (Schattenringe und Strahlen). Leben vor der zentralen Hochrechnung: 146.
class KbsRiesenkobold extends BossShadowMaster {
    constructor(x, y) {
        super(x, y);
        this.hp = 146;
        this.maxHp = 146;
    }
}
