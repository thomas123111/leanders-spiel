// ── Welt 60: Hamsterlabyrinth (Idee von Leander, 03.11.2026) ──
// PLATZHALTER aus dem Geruest: Hamster in Hamsterkugeln und Koernerwerfer, dazu Riesenhamster Pausback
// baut ein Folgeauftrag (eigene Datei js/hamster.js).

class Hamster extends Ghost {
    constructor(x, y) {
        super(x, y);
        this.phasesThroughWalls = false;
        this.flying = false;
        this.speed = 54;
        this.hp = 6;
        this.maxHp = 6;
    }
}

class BossGiantHamster extends BossScrapRaccoon {}
