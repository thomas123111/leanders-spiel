// ── Welt 67 (Advent): Glitzerwald ──
// PLATZHALTER aus dem Geruest: Tannenbaeume mit Armen, die Weihnachtskugeln schiessen, und die
// Oberstern-Tanne mit Kugeltornado baut ein Folgeauftrag (eigene Datei js/advent-glitzerwald.js).

class GlitterTree extends Ghost {
    constructor(x, y) {
        super(x, y);
        this.phasesThroughWalls = false;
        this.flying = false;
        this.speed = 46;
        this.hp = 9;
        this.maxHp = 9;
        this.color = '#2f8a58';
        this.fxColor = '#7fe0c8';
    }
}

class BossTopStarTree extends BossScrapRaccoon {}
