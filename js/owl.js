// ── Welt 64: Eulenturm (Idee von Leander, 03.11.2026) ──
// PLATZHALTER aus dem Geruest: Eulen mit Federpfeilen und im Sturzflug, dazu Uhu der Weise baut ein
// Folgeauftrag (eigene Datei js/owl.js).

class Owl extends Ghost {
    constructor(x, y) {
        super(x, y);
        this.phasesThroughWalls = false;
        this.flying = true;
        this.speed = 64;
        this.hp = 5;
        this.maxHp = 5;
    }
}

class BossGreatOwl extends BossScrapRaccoon {}
