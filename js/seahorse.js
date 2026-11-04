// ── Welt 62: Seepferdchen-Garten (Idee von Leander, 03.11.2026) ──
// PLATZHALTER aus dem Geruest: Seepferdchen-Reiter mit Muschel-Lanzen und der Seedrache baut ein
// Folgeauftrag (eigene Datei js/seahorse.js).

class SeahorseRider extends Ghost {
    constructor(x, y) {
        super(x, y);
        this.phasesThroughWalls = false;
        this.flying = true;
        this.speed = 60;
        this.hp = 6;
        this.maxHp = 6;
    }
}

class BossSeaDragon extends BossScrapRaccoon {}
