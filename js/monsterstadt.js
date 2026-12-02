// ── Welt 69: Monsterstadt (Idee von Leander, 02.12.2026) ──
// PLATZHALTER aus dem Geruest: verschiedene bunte Monster – eins mit einem Auge, ein pinkes Fellmonster
// mit Hoernern und Boxhandschuhen, ein blaues Zahnmonster mit grossem Maul. Sie beissen aus der Naehe
// oder boxen (stossen Mark und seine Freunde zurueck), das Monster mit Regenbogenfell und drei Augen
// traegt den Schluessel, und das bunte Riesenmonster mit Monsterwurf und Magie-Lasso baut ein
// Folgeauftrag (dieselbe Datei, js/monsterstadt.js).
// Aussehen der Welt: theme 'monsterstadt' in js/world.js, Gegend 73 in js/weltkarte.js.

class MstMonster extends Ghost {
    constructor(x, y) {
        super(x, y);
        this.phasesThroughWalls = false;        // PLATZHALTER: laeuft am Boden, beisst und boxt
        this.flying = false;
        this.speed = 50;
        this.hp = 8;
        this.maxHp = 8;
        this.color = '#ff6ab0';
        this.fxColor = '#ff8ad8';
        this.glowColor = '#ffe14d';
    }
}

// PLATZHALTER: Schluesseltraeger – Monster mit Regenbogenfell und drei Augen.
class MstDreiauge extends MstMonster {
    constructor(x, y) {
        super(x, y);
        this.hp = 10;
        this.maxHp = 10;
        this.speed = 62;
        this.color = '#7fd8ff';
        this.fxColor = '#ff8ad8';
        this.glowColor = '#b07aff';
    }
}

// PLATZHALTER: Boss „Riesenmonster“ – nimmt solange den Riesen-Zombie aus Welt 22 (kleine Monster
// kauen mit). Leben vor der zentralen Hochrechnung: 147.
class MstRiesenmonster extends BossGiantZombie {
    constructor(x, y) {
        super(x, y);
        this.hp = 147;
        this.maxHp = 147;
    }
}
