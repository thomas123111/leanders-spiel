// ── Welt 74: Spielzeugkiste (ausgedacht von Claude, 02.12.2026) ──
// PLATZHALTER aus dem Geruest: zwei Arten in einem riesigen Kinderzimmer – Aufziehmaeuse aus grauem Blech
// mit Aufziehschluessel auf dem Ruecken, die losflitzen, sobald sie Mark sehen, und Zinnsoldaten mit
// Korkengewehr, die Korken schiessen. Die goldene Aufziehmaus mit roter Schleife traegt den Schluessel, und
// der Springteufel „Boing“ – Clownskopf mit Narrenkappe und Kragen auf einer Feder in einer blauen
// Sternenkiste – mit Riesensprung auf eine angesagte Schattenkreuz-Stelle (kleine Stosswelle im Kreis) und
// Kreiselwurf (drei Kreisel, die einige Sekunden durch den Raum sausen und an Waenden abprallen) baut ein
// Folgeauftrag (dieselbe Datei, js/spielzeugkiste.js).
// Aussehen der Welt: theme 'spielzeugkiste' in js/world.js, Gegend 78 in js/weltkarte.js.

// PLATZHALTER: Aufziehmaus – graues Blech, Aufziehschluessel auf dem Ruecken, flitzt los, wenn sie Mark sieht.
class SzkMaus extends Ghost {
    constructor(x, y) {
        super(x, y);
        this.phasesThroughWalls = false;        // PLATZHALTER: flitzt ueber den Holzboden
        this.flying = false;
        this.speed = 74;
        this.hp = 6;
        this.maxHp = 6;
        this.color = '#c9d1de';
        this.fxColor = '#ffd23f';                // der Aufziehschluessel
        this.glowColor = '#8a96aa';
    }
}

// PLATZHALTER: Zinnsoldat – steht und schiesst Korken aus dem Korkengewehr.
class SzkSoldat extends Ghost {
    constructor(x, y) {
        super(x, y);
        this.phasesThroughWalls = false;        // PLATZHALTER: steht am Platz, zielt mit dem Korkengewehr
        this.flying = false;
        this.speed = 40;
        this.hp = 9;
        this.maxHp = 9;
        this.color = '#e0262f';
        this.fxColor = '#ffd23f';
        this.glowColor = '#2fbf5f';              // der gruenne Sockel
    }
}

// PLATZHALTER: Schluesseltraeger – goldene Aufziehmaus mit roter Schleife.
class SzkGoldmaus extends SzkMaus {
    constructor(x, y) {
        super(x, y);
        this.hp = 10;
        this.maxHp = 10;
        this.speed = 84;
        this.color = '#ffd23f';
        this.fxColor = '#e0262f';                // die rote Schleife
        this.glowColor = '#fff1a8';
    }
}

// PLATZHALTER: Boss „Springteufel Boing“ – nimmt solange den Riesenclown aus Welt 45 (Clownskopf,
// Springangriff). Leben vor der zentralen Hochrechnung in js/main.js: 146.
class SzkBoing extends BossGiantClown {
    constructor(x, y) {
        super(x, y);
        this.hp = 146;
        this.maxHp = 146;
    }
}
