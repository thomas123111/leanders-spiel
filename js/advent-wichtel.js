// ── Welt 68 (Advent): Wichtelwerkstatt ──
// PLATZHALTER aus dem Geruest: boese Weihnachtswichtel mit Zipfuermuetze (Boxhandschuhe,
// Glitzerkanone) und Oberwichtel Grummel mit Riesenboxer baut ein Folgeauftrag
// (eigene Datei js/advent-wichtel.js).

class Wichtel extends Ghost {
    constructor(x, y) {
        super(x, y);
        this.phasesThroughWalls = false;
        this.flying = false;
        this.speed = 58;
        this.hp = 8;
        this.maxHp = 8;
        this.color = '#c8323a';
        this.fxColor = '#ff5a5a';
    }
}

class BossHeadWichtel extends BossScrapRaccoon {}
