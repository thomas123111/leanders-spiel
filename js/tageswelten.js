// ── Tageswelten: jeden Tag denkt sich die KI eine neue Welt aus (TAGESWELT-SPEZ vom 01.12.2026) ──
// Diese Datei wird VOR js/data.js geladen. data.js haengt die Eintrag hinten an WORLDS an, immer
// hinter den vier Advents-Welten: die erste Tageswelt liegt auf Platz 70 und heisst fuer den Spieler
// „Welt 66“ (die Adventsplaetze 66 bis 69 bleiben, weil Spielstaende darauf zeigen).
// Ein Eintrag entsteht durch tools/tageswelt-neu.mjs – das Werkzeug prueft jedes Feld gegen diese
// Regeln, laesst den Weltentest laufen und zaehlt die Version hoch. Nur Daten, niemals neuer Code,
// keine Bilder und nichts aus dem Netz.
//   nr         66 bis 99 – die Nummer, die der Spieler sieht
//   datum      JJJJ-MM-TT – der Tag, fuer den diese Welt erfunden wurde
//   name       höchstens 22 Zeichen: Buchstaben, Umlaute, Leerzeichen, Bindestrich
//   emoji      genau ein Zeichen (Weltkarte)
//   accent     #rrggbb – Leitfarbe von HUD und Weltkarte
//   himmel     zwei #rrggbb – Hintergrund oben und unten
//   boden      zwei #rrggbb – Boden und Wandoberseite
//   deko       2 bis 4 Emojis, schweben im Hintergrund der Welt
//   gegnerVon  theme einer vorhandenen Welt 1 bis 65 – deren Gegner laufen in dieser Welt
//   bossVon    theme einer anderen vorhandenen Welt 1 bis 65 – deren Boss kaempft hier
//   boss       neuer Bossname, höchstens 26 Zeichen, gleiche Zeichenregel wie name
//   regel      eine Sonderregel: riesengegner | minigegner | schnelle-gegner | doppelte-muenzen |
//              boss-schild | nebel | rueckenwind
//   satz       höchstens 90 Zeichen – worum es in der Welt geht (Startseite der Welt)
//   theme      immer 'tageswelt' (Aussehen in js/world.js, zeichnet nur aus diesen Daten)
const TAGESWELTEN = [


    { nr: 66, datum: "2026-12-01", name: "Korallengarten", emoji: "🐚", accent: "#ff7f50", himmel: ["#0b4d6e","#3fc1c9"], boden: ["#ff7f50","#ffd166"], deko: ["🐚","🐠","⭐"], gegnerVon: "seahorse", bossVon: "crab", boss: "Krabbenkönig", regel: "doppelte-muenzen", satz: "Im Korallengarten leuchten bunte Fische und glitzernde Perlen.", theme: "tageswelt" },
];
