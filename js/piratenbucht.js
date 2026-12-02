// ── Welt 73: Piratenbucht (ausgedacht von Claude, 02.12.2026) ──
// PLATZHALTER aus dem Geruest: Skelettpiraten mit gestreiftem Hemd, blauem Kopftuch und Saebel – aus der
// Naehe ein Saebelhieb, aus der Ferne werfen sie Kokosnuesse im Bogen (die Landestelle erscheint vorher als
// Schatten am Boden). Der Skelettpirat mit goldenem Dreispitz und Papagei auf der Schulter traegt den
// Schluessel, und Kapitaeln Krake – ein riesiger lila Krake mit Piratenhut und Augenklappe – mit
// Tentakelschlag aus angesagten roten Kreisen und einer Tintenpfuetze, die etwa zwei Sekunden liegen bleibt
// und langsamer macht, baut ein Folgeauftrag (dieselbe Datei, js/piratenbucht.js).
// Aussehen der Welt: theme 'piratenbucht' in js/world.js, Gegend 77 in js/weltkarte.js.

class PbuSkelett extends Ghost {
    constructor(x, y) {
        super(x, y);
        this.phasesThroughWalls = false;        // PLATZHALTER: laeuft am Strand, haut den Saebel
        this.flying = false;
        this.speed = 54;
        this.hp = 8;
        this.maxHp = 8;
        this.color = '#f4ecd8';                 // Knochen, das Hemd ist weiss-rot gestreift
        this.fxColor = '#e0262f';
        this.glowColor = '#2f6bff';              // das blaue Kopftuch
    }
}

// PLATZHALTER: Schluesseltraeger – Skelettpirat mit goldenem Dreispitz und Papagei auf der Schulter.
class PbuDreispitz extends PbuSkelett {
    constructor(x, y) {
        super(x, y);
        this.hp = 11;
        this.maxHp = 11;
        this.speed = 66;
        this.color = '#ffd23f';
        this.fxColor = '#2fbf5f';                // der gruene Papagei
        this.glowColor = '#ffe066';
    }
}

// PLATZHALTER: Boss „Kapitaen Krake“ – nimmt solange die Hydra aus Welt 14 (viele Haelse, die von
// selbst nach vorn schlagen – wie seine Tentakel). Leben vor der zentralen Hochrechnung in js/main.js: 148,
// wie die Welten 58 bis 65.
class PbuKapitaenKrake extends BossHydra {
    constructor(x, y) {
        super(x, y);
        this.hp = 148;
        this.maxHp = 148;
    }
}
