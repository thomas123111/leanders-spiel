// ── Welt 59: Fledermausgrotte (Idee von Leander, 03.11.2026) ──
// PLATZHALTER aus dem Geruest: Echo-Fledermaeuse (Schallwellen-Ringe) und die Fledermaus-Mutter baut
// ein Folgeauftrag (eigene Datei js/echobat.js).

class EchoBat extends Ghost {
    constructor(x, y) {
        super(x, y);
        this.phasesThroughWalls = false;
        this.flying = true;
        this.speed = 66;
        this.hp = 5;
        this.maxHp = 5;
    }
}

class BossBatMother extends BossScrapRaccoon {}
