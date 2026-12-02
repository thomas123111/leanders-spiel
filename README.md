# Mark und die geklauten Erfindungen

Ein Action-Abenteuer für den Handy-Browser: Mark, Baseballspieler und Geisterjäger, holt sich in
75 Welten seine geklauten Erfindungen zurück. Jede Welt hat einen Schlüssel-Träger und einen Boss.
Die Welten 22 bis 72 hat sich Leander ausgedacht, von der „Zombie Academy“ bis zum „Geisterturnier“.
Die Welten 73 bis 75 (Piratenbucht, Spielzeugkiste, Riesengarten) hat Claude am 02.12.2026 ausgedacht.
Zusätzlich gibt es die vier Advents-Welten 66 bis 69 (Lebkuchendorf, Glitzerwald, Wichtelwerkstatt,
Nordpol-Dorf): nur über den Advents-Knopf erreichbar, nicht auf der Weltkarte, und sie zählen nicht
als neue Welt – die letzte normale Welt ist 75 (auf Platz 79, weil die vier Adventsplätze die Lücke
sind). Das große Finale mit Ende WIN bleibt Welt 65.

**Spielen:** https://thomas123111.github.io/leanders-spiel/
Auf dem Handy quer halten. Über „Zum Startbildschirm hinzufügen“ wird es eine App (Vollbild, offline).

## Steuerung

| | Handy | Computer |
|---|---|---|
| Laufen | linker Daumen (Stick erscheint, wo du tippst) | WASD / Pfeiltasten |
| Zielen & Angreifen | rechter Daumen ziehen, Tippen = Schlag/Wurf | Maus zielen, Klick |
| Ausweichen | blaue Taste oder links doppelt tippen | Leertaste |
| Waffe wechseln | Taste rechts oben | Q |
| Auto | Taste rechts oben (lädt sich mit 5 besiegten Gegnern auf) | E |
| Pause | Taste oben rechts | P / Esc |

In der Pause und in den Einstellungen: Schwierigkeit (Normal, Schwer, Extrem; gilt ab dem nächsten Weltstart),
Zielhilfe, Geräusche, Musik und Vibration. Einen Auto-Angriff gibt es nicht mehr: Mark greift nur an, wenn man
selbst tippt, zieht oder klickt. Die Werte der Schwierigkeiten stehen in `DIFFICULTY` oben in `js/main.js`.

## Menüs

- **Shop:** Die Karten stehen in **einer Reihe** und werden mit dem Finger nach links und rechts gewischt
  (am Computer dreht auch das Mausrad die Reihe) – nach unten scrollt der Shop nicht. Darin: Tagesbelohnung,
  Böse Sterne, Goldene Krone, Glücksboxen, **Upgrades**, **Glücksrad**, Sternen-Markt und Wechselstube.
- **Upgrades kaufen:** Im Abschnitt „Upgrades“ steht eine Karte für jedes Extra, das noch fehlt. Bezahlt wird in
  Juwelen nach Figur – Mark 850, Juri 500, Schattenkrokodil 450, Panda 350 (`UPGRADE_PRICES` in `js/upgrades.js`).
  Gekaufte Extras bekommen einen eigenen Merker im Spielstand (`boughtUps`) und sind danach im Menü „Waffen“
  wählbar. Reicht das Geld nicht, ist der Knopf grau und die Karte sagt, wie viele Juwelen noch fehlen.
  In einer laufenden Runde kauft und ändert man nichts.
- **Böse Sterne:** sechs Versuche – einer pro Seltenheit – und sechs Fragezeichen-Kreise. Die Chancen je Stufe
  bleiben 40/30/25/20/15 %, darum ist Ultralegendär etwa jeder 240. Stern. Alte Spielstände mit fünf übrigen
  Versuchen laden mit genau diesen fünf weiter.
- **Glücksrad:** 15 gleich große Felder (dreimal Münzen, dreimal Powerpunkte, dreimal Upgrades, zweimal
  Juwelen, zweimal Glücksboxen, zweimal Böse Sterne), oben ein fester Pfeil. Das Rad dreht schnell an und läuft
  langsam aus; das Feld unter dem Pfeil ist die Belohnung und erscheint als Berg – ohne Zähler, der Zähler
  bleibt den Glücksboxen. Gewonnene Upgrades sind danach wie ein Kauf im Menü „Waffen“ wählbar. Eine Drehung
  pro Kalenderwoche ist gratis (die Woche steht im Spielstand, `rad.week`), jede weitere kostet 50 Juwelen
  (`RAD_SPIN_COST` in `js/progress.js`).

## Technik

Reines HTML5-Canvas mit klassischen Script-Dateien, kein Build-Schritt. Alle Grafiken und Töne
werden im Browser erzeugt (keine Bild- oder Tondateien).

| Datei | Inhalt |
|---|---|
| `js/main.js` | Spielzustände, Schleife, Welten, Belohnungen, Shop-Logik, Zeichen-Reihenfolge |
| `js/art.js` | gemeinsamer Zeichenstil (Schattierung, Umriss, Augen, Leuchten) |
| `js/fx.js` | Partikel, schwebende Zahlen, Schockwellen, Umgebungseffekte |
| `js/world.js` | Karten, Kollision, Welt-Grafik |
| `js/entities.js`, `js/entities2.js` | Gegner, Bosse, Begleiter; Gegner-Grundklasse `freeze()` (Eisball, Eishammer) und die Schattenwolke des Krokodils |
| `js/zombie.js`, `js/butterfly.js`, `js/dragon.js` | Welt 22 (Zombies, Riesen-Zombie), Welt 23 (Schmetterlinge, Drei-Kopf-Schmetterling), Welt 24 (Drachenkinder, Drachenvater) |
| `js/werewolf.js`, `js/angel.js`, `js/mummy.js`, `js/firepig.js`, `js/thunder.js`, `js/witch.js` | Welt 25–30 (Werwölfe, böse Engel, Mumien, Feuerschweine, Blitzbälle, Hexenkinder und ihre Bosse) |
| `js/bunny.js` … `js/fox.js` (12 Dateien) | Welt 31–42 (Hasen, Teufel, Aliens, Spinnen, Frösche, Zwerge, Baummonster, Feuergolems, Kürbiskinder, Krebse, Adler, Fuchssoldaten) |
| `js/porcupine.js`, `js/gorilla.js` | Welt 43–44 (Stachelschwein, Gorilla und ihre Bosse) |
| `js/peacock.js` … `js/snowman.js` (6 Dateien) | Welt 45–50 (Pfauen, Clowns, Pandas, Einhörner, Vampire, Schneemänner und ihre Bosse) |
| `js/candy.js`, `js/rat.js`, `js/scorpion.js` | Welt 51–53 (Gummibären, Ratten, Skorpione und ihre Bosse) – noch Platzhalter aus dem Gerüst |
| `js/pudding.js`, `js/noodle.js`, `js/bee.js`, `js/monkey.js` | Welt 54–57 (Puddingmonster, Spaghetti-Monster, Bienen, Affen und ihre Bosse) – noch Platzhalter aus dem Gerüst |
| `js/armadillo.js` … `js/beaver.js` (8 Dateien) | Welt 58–65 (Gürteltiere, Fledermäuse, Hamster, Bären, Seepferdchen, Meerjungfrauen, Eulen, Biber und ihre Bosse) – noch Platzhalter aus dem Gerüst |
 | `js/flammenhof.js`, `js/koboldschlucht.js`, `js/monsterstadt.js`, `js/yetigipfel.js`, `js/saurierklippen.js`, `js/geisterturnier.js` | Welten 67–72 auf den Plätzen 71–76 (Feuerhühner und Glutbello, Schattenkobolde und Riesen-Schattenkobold, bunte Monster und Riesenmonster, Eis-Yetis und Riesen-Eis-Yeti, Flugsaurier und Riesen-Flugsaurier, Rittergeister und Riesen-Rittergeist) – noch Platzhalter aus dem Gerüst |
 | `js/piratenbucht.js`, `js/spielzeugkiste.js`, `js/riesengarten.js` | Welten 73–75 auf den Plätzen 77–79 (Skelettpiraten und Kapitän Krake, Aufziehmäuse mit Zinnsoldaten und der Springteufel „Boing“, Marienkäfer mit Ameisen und der Zangenkönig) – noch Platzhalter aus dem Gerüst |
| `js/advent-lebkuchen.js`, `js/advent-glitzerwald.js`, `js/advent-wichtel.js`, `js/advent-nordpol.js` | Advents-Welten 66–69 (Lebkuchenmännchen und Krümelkönig, Tannenbäume und Oberstern-Tanne, Wichtel und Oberwichtel Grummel, böse Weihnachtsmänner und Schlittenkönig Frost) – noch Platzhalter aus dem Gerüst |
| `js/progress.js`, `js/ui-box.js`, `js/ui-end.js`, `js/ui-progress.js` | Powerpunkte, Quests, Power-Pfad, Tagesleiste, Glücksboxen, Endseite |
| `js/ui-rad.js`, `css/rad.css` | Glücksrad: die Shop-Karte, der Rad-Bildschirm mit Pfeil, die Drehung und die Belohnung (Regeln und Felder in `js/progress.js`) |
| `js/player.js`, `js/weapons.js`, `js/loot.js` | Mark, Waffen (Baseball-Werfer: Laserkugel, Knallball, Eisball), Truhen, Schlüssel, Münzen |
| `js/upgrades.js`, `js/ui-waffen.js`, `css/waffen.css` | auswählbare Upgrades: die Liste, die Auswahl für eine Runde, der Kauf im Shop (Preise je Figur in `UPGRADE_PRICES`) und die Seite „Waffen“ |
| `js/hud.js`, `js/ui.js`, `css/game.css` | Anzeige im Spiel und Menüs |
| `js/sound.js`, `js/music.js` | Geräusche und Musik (Web Audio) |
| `sw.js`, `manifest.webmanifest` | App-Installation und Offline-Betrieb |

Der Spielstand liegt im Browser (`localStorage`, Schlüssel `mark_save`).

## Entwickeln

```
node tools/serve.mjs 8123
```
Dann http://127.0.0.1:8123/ öffnen.

- `tools/galerie.html` zeigt alle Figuren in Ruhe, getroffen, mit wenig Leben und sterbend.
- `node tools/smoke-welt.mjs 31 32` spielt Welten ohne Browser durch (Gegner, Boss, Phase 2, Sieg) und meldet jeden Fehler.
  Ohne Zahlen prüft er alle 76 Weltenplätze (auch die vier Advents-Welten 66–69; Ende WIN bleibt Welt 65),
  die Belohnungs-Merker der Welten 45–69 und danach die Zustände Gift,
  Schlaf, Einschleimen und Betäubt (Gift zieht ein halbes Herz pro Sekunde ab und endet von selbst, Schlaf hält fest
  und lässt danach 1,5 s Schonzeit, Einschleimen klebt drei Sekunden fest – der Held läuft nur noch mit etwa
  20 % Tempo – und wirkt danach 1,5 s nicht noch einmal, Betäubt (Riesenboxer, Welt 58–65) hält drei Sekunden
  lang komplett fest – kein Schritt und kein Wurf, Sternchen über dem Kopf – und wirkt 1,5 s nicht noch einmal,
  die Freunde fallen in allen Fällen nicht k.o.,
  Krone und Auto schützen vor allen vier Zuständen).
- `node tools/pruefe-karten.mjs 100` prüft alle Karten (Start vorhanden, Boss-Tür erreichbar, nichts abgeschnitten).
- In der Browser-Konsole: `Game.startWorld(5)`, `Game.debugStep(600)` (10 s vorspulen).
- Alle Welten automatisch durchspielen: `eval(await (await fetch('tools/test-welten.js')).text()); await testeWelten([1, 22, 23])`.
- Alle Bosse sind zentral stärker gemacht: `BOSS_TOUGHNESS` und `BOSS_TEMPO` oben in `js/main.js`.
