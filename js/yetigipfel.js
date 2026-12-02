// ── Welt 70: Yetigipfel (Idee von Leander, 02.12.2026) ──
// PLATZHALTER aus dem Geruest: Eis-Yetis, die ganz viele Eisbloecke auf Mark und seine Freunde
// schiessen, der Yeti mit blau leuchtendem Fell und Eiszapfen-Krone als Schluesseltraeger und der
// Riesen-Eis-Yeti mit Eishammer (Eisstacheln nach dem Hammerschlag, Eistornado) baut ein Folgeauftrag
// (dieselbe Datei, js/yetigipfel.js).
// Abgegrenzt von Antarktis (Welt 7, flach mit Pinguinen) und Schneemann-Tal (Welt 51).
// Aussehen der Welt: theme 'yetigipfel' in js/world.js, Gegend 74 in js/weltkarte.js.

class YtgYeti extends Ghost {
    constructor(x, y) {
        super(x, y);
        this.phasesThroughWalls = false;        // PLATZHALTER: stapft am Boden, schiesst Eisbloecke
        this.flying = false;
        this.speed = 48;
        this.hp = 8;
        this.maxHp = 8;
        this.color = '#dff2ff';
        this.fxColor = '#9fd8ff';
        this.glowColor = '#7fd8ff';
    }
}

// PLATZHALTER: Schluesseltraeger – Yeti mit blau leuchtendem Fell und einer Krone aus Eiszapfen.
class YtgEiszapfenyeti extends YtgYeti {
    constructor(x, y) {
        super(x, y);
        this.hp = 11;
        this.maxHp = 11;
        this.speed = 58;
        this.color = '#7fd8ff';
        this.fxColor = '#bfefff';
        this.glowColor = '#4ac0ff';
    }
}

// PLATZHALTER: Boss „Riesen-Eis-Yeti“ – nimmt solange den Riesenschneemann aus Welt 50 (Eis und
// Schneewehen). Leben vor der zentralen Hochrechnung: 149.
class YtgRiesenyeti extends BossGiantSnowman {
    constructor(x, y) {
        super(x, y);
        this.hp = 149;
        this.maxHp = 149;
    }
}
