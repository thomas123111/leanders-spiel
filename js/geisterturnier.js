// ── Welt 72: Geisterturnier (Idee von Leander, 02.12.2026) ──
// PLATZHALTER aus dem Geruest: Rittergeister in Metallruestung, die mit dem Schwert nach vorn
// stuermen, der Rittergeist in schwarzer Ruestung mit Goldrand, lila Federbusch und leuchtendem
// Schwert traegt den Schluessel, und der Riesen-Rittergeist mit Drehangriff und Teleport (die
// Ankunftsstelle funkelt vorher) baut ein Folgeauftrag (dieselbe Datei, js/geisterturnier.js).
// Nicht golden: Welt 52 hat schon eine goldene Ruestung als Schluesseltraeger.
// Abgegrenzt von Geisterschloss (Welt 1), Schatten-Burg (4) und Vampirschloss (50).
// Aussehen der Welt: theme 'geisterturnier' in js/world.js, Gegend 76 in js/weltkarte.js.

class GtrRitter extends Ghost {
    constructor(x, y) {
        super(x, y);
        this.speed = 58;                        // PLATZHALTER: stuermen mit dem Schwert nach vorn
        this.hp = 8;
        this.maxHp = 8;
        this.color = '#9fb4c8';
        this.fxColor = '#c9d1de';
        this.glowColor = '#3aff9a';
    }
}

// PLATZHALTER: Schluesseltraeger – schwarze Ruestung mit Goldrand, lila Federbusch, leuchtendes Schwert.
class GtrSchwarzritter extends GtrRitter {
    constructor(x, y) {
        super(x, y);
        this.hp = 11;
        this.maxHp = 11;
        this.speed = 68;
        this.color = '#2a2a36';
        this.fxColor = '#c9a8ff';
        this.glowColor = '#3aff9a';
    }
}

// PLATZHALTER: Boss „Riesen-Rittergeist“ – nimmt solange den Schwert-Engel aus Welt 26 (Schwert und
// Drehangriff). Leben vor der zentralen Hochrechnung: 150.
class GtrRiesenritter extends BossSwordAngel {
    constructor(x, y) {
        super(x, y);
        this.hp = 150;
        this.maxHp = 150;
    }
}
