// ── Welt 65: Biberdamm (letzte Welt, Idee von Leander, 03.11.2026) ──
// PLATZHALTER aus dem Geruest: Biber mit Baumstaemmen und der Biber-Ingenieur baut ein Folgeauftrag
// (eigene Datei js/beaver.js).

class Beaver extends Ghost {
    constructor(x, y) {
        super(x, y);
        this.phasesThroughWalls = false;
        this.flying = false;
        this.speed = 52;
        this.hp = 7;
        this.maxHp = 7;
    }
}

class BossBeaverEngineer extends BossScrapRaccoon {}
