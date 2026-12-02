// ── Welt 71: Saurierklippen (Idee von Leander, 02.12.2026) ──
// PLATZHALTER aus dem Geruest: kleine Flugsaurier, die Stacheln auf Mark und seine Freunde schiessen,
// das Flugsaurier mit goldenen Fluegeln, rotem Kamm und kleiner Krone traegt den Schluessel, und der
// Riesen-Flugsaurier mit Windstoss (schiebt zurueck, ohne Schaden) und Riesen-Stachelhagel baut ein
// Folgeauftrag (dieselbe Datei, js/saurierklippen.js).
// Abgegrenzt von Dino-Welt (Welt 17) und Adlerhorst (Welt 42).
// Aussehen der Welt: theme 'saurierklippen' in js/world.js, Gegend 75 in js/weltkarte.js.

class SkfSaurier extends Ghost {
    constructor(x, y) {
        super(x, y);
        this.speed = 64;                        // PLATZHALTER: fliegt und schiesst Stacheln
        this.hp = 6;
        this.maxHp = 6;
        this.color = '#e07a3a';
        this.fxColor = '#ffb21f';
        this.glowColor = '#ff9a5a';
    }
}

// PLATZHALTER: Schluesseltraeger – Flugsaurier mit goldenen Fluegeln, rotem Kamm und kleiner Krone.
class SkfGoldflug extends SkfSaurier {
    constructor(x, y) {
        super(x, y);
        this.hp = 10;
        this.maxHp = 10;
        this.speed = 76;
        this.color = '#ffc93c';
        this.fxColor = '#ffd23f';
        this.glowColor = '#ff3b1f';
    }
}

// PLATZHALTER: Boss „Riesen-Flugsaurier“ – nimmt solange den Riesenadler aus Welt 42 (fliegt an,
// Sturzflug). Leben vor der zentralen Hochrechnung: 145.
class SkfRiesensaurier extends BossGiantEagle {
    constructor(x, y) {
        super(x, y);
        this.hp = 145;
        this.maxHp = 145;
    }
}
