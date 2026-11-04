// ── Welt 61: Baerenhoehle (Idee von Leander, 03.11.2026) ──
// PLATZHALTER aus dem Geruest: Honigbaeren mit Honigtoepfen und der Grizzly-Koloss baut ein
// Folgeauftrag (eigene Datei js/bear.js).

class HoneyBear extends Ghost {
    constructor(x, y) {
        super(x, y);
        this.phasesThroughWalls = false;
        this.flying = false;
        this.speed = 46;
        this.hp = 8;
        this.maxHp = 8;
    }
}

class BossGrizzly extends BossScrapRaccoon {}
