// ── Welt 69 (Advent): Nordpol-Dorf ──
// PLATZHALTER aus dem Geruest: kleine boese Weihnachtsmaenner, die Weihnachtskugeln schiessen und
// Schlafstaub streuen, und der Schlittenkoenig Frost im fliegenden Schlitten baut ein Folgeauftrag
// (eigene Datei js/advent-nordpol.js).

class NastySanta extends Ghost {
    constructor(x, y) {
        super(x, y);
        this.phasesThroughWalls = false;
        this.flying = false;
        this.speed = 54;
        this.hp = 9;
        this.maxHp = 9;
        this.color = '#b03038';
        this.fxColor = '#9fd8ff';
    }
}

class BossSledKingFrost extends BossScrapRaccoon {}
