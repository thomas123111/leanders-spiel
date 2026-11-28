// ── Welt 66 (Advent): Lebkuchendorf ──
// PLATZHALTER aus dem Geruest: Lebkuchenmaennchen, die Streusel werfen, und der Kruemelkoenig mit
// Streusel-Salven und Zuckerguss-Pfützen baut ein Folgeauftrag (eigene Datei js/advent-lebkuchen.js).

class GingerbreadMan extends Ghost {
    constructor(x, y) {
        super(x, y);
        this.phasesThroughWalls = false;
        this.flying = false;
        this.speed = 52;
        this.hp = 8;
        this.maxHp = 8;
        this.color = '#c47a3a';
        this.fxColor = '#c47a3a';
    }
}

class BossCrumbKing extends BossScrapRaccoon {}
