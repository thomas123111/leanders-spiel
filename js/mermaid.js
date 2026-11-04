// ── Welt 63: Perlenpalast (Idee von Leander, 03.11.2026) ──
// PLATZHALTER aus dem Geruest: Meerjungfrauen mit Schwanzschlag und Blubberblasen und die
// Meereskoenigin Perla baut ein Folgeauftrag (eigene Datei js/mermaid.js).

class Mermaid extends Ghost {
    constructor(x, y) {
        super(x, y);
        this.phasesThroughWalls = false;
        this.flying = true;
        this.speed = 58;
        this.hp = 6;
        this.maxHp = 6;
    }
}

class BossMermaidQueen extends BossScrapRaccoon {}
