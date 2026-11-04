// ── Welt 58: Guerteltier-Canyon (Idee von Leander, 03.11.2026) ──
// PLATZHALTER aus dem Geruest: Guerteltiere, die sich einrollen und losrollen oder boxen, und der
// Panzerkoenig mit Riesenboxer und Riesenrolle baut ein Folgeauftrag (eigene Datei js/armadillo.js).

class Armadillo extends Ghost {
    constructor(x, y) {
        super(x, y);
        this.phasesThroughWalls = false;
        this.flying = false;
        this.speed = 56;
        this.hp = 7;
        this.maxHp = 7;
    }
}

class BossGiantArmadillo extends BossScrapRaccoon {}
