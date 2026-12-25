# Trip to Japan – Alle gesprochenen Sprechtexte

Stand: 09.10.2026 – vom User überarbeitet und in den Code übernommen (`story.js`, `etappe2.js` … `etappe6c.js`).

- Gesprochen wird über die Sprachausgabe des Browsers; mit Ton aus laufen dieselben Sätze als Untertitel.
- „…“ macht in der Sprachausgabe eine kurze Pause. `{…}` wird zur Laufzeit eingesetzt.
- Mit **(ergänzt)** markiert: spricht der Code, stand aber nicht in der Überarbeitung.

---

## 🎙️ Rollen & Stimmen

**Standard seit 29.10.2026 (wie im Geheimland):** Jede Sprechrolle hat ihre eigene Zeile in `story.stimmen` (story.js) –
auch wenn sie vorerst gleich klingt. So lässt sich jede später einzeln ändern. Die Werte sind noch die von vorher
(weiblich bzw. männlich); welche Figur wie klingen soll, legen wir noch fest.

| Rolle im Code | Stimme (vorerst) | Wer spricht |
|---|---|---|
| *(keine)* / `erzaehlerin` | weiblich | Erzählerin |
| `bordcomputer` | weiblich | Startsequenz-Ansage (X-Wing, Jet) |
| `bodenstation` | weiblich | Bodenstation bei den Mars- und Mond-Trips |
| `ubootCrew` | weiblich | U-Boot-Crew, Etappe 1 (Wrack-Fotos) |
| `transallPilot` | männlich | Pilot der Transall, Etappe 2 |
| `feuerwehrKapitaen` | männlich | Kapitän des Feuerwehrboots, Etappe 3 |
| `polizei` | männlich | Polizei, Etappe 4 (Flucht und Festnahme) |
| `schnellbootBeifahrer` | männlich | Kommentare beim Schnellboot, Etappe 4 |
| `kranfuehrer` | männlich | Kranführer, Etappe 4 |
| `ubootFunk` | männlich | U-Boot-Funk, Etappe 5 |
| `airRaceAnsager` | männlich | Ansager beim Mustang Air Race, Etappe 5 |
| `jetFunk` | männlich | Funk beim Jet durch die Höhle im Fuji, Etappe 6 |
| `lokfuehrer` | männlich | Lokführer / Stellwerk, Etappe 6 (Shinkansen) |
| `c400Pilot` | männlich | Pilot der C-400, Finale |
| `strandStufe5` | männlich | Finale Stufe 5 am Strand |

*Offen:* „Sauber gelandet! Was für ein unglaublicher Flug!“ (Etappe 6, Jet) spricht die Erzählerin – oder ein Tower? Und die
Texte am Strand (Stufe 5) mischen Erzählung und Samu, gesprochen bisher mit der Pilotenstimme.

---

## Allgemein

| Situation | Rolle | Text |
|---|---|---|
| Startsequenz beginnt (X-Wing, Jet) | weiblich | Bitte Startsequenz durchführen! |
| Startsequenz geschafft (X-Wing, Jet) | weiblich | Startsequenz abgeschlossen. Guten Flug! |

---

## Intro (Spielstart)

**Stimme:** weiblich (Erzählerin)

Endlich... Ferien!

Samu hat ein riesiges Ziel: Er ist eingeladen, den Sommer bei einem Freund in Japan zu verbringen!

Das Problem? Er hat kein Geld für ein Flugticket... und seine Eltern helfen ihm nicht.

Also nimmt Samu die Sache selbst in die Hand. Er macht sich auf eigene Faust auf den Weg!

Sechs ganze Wochen hat er Zeit. Vor ihm liegen knifflige Rätsel, wilde Fahrzeuge... und das vielleicht größte Abenteuer seines Lebens!

---

## Etappe 1 – Der Aufbruch am Strand

### Risiko (1 Tag): X-Wing → Mars

| Situation | Rolle | Text |
|---|---|---|
| Startsequenz beginnt | weiblich | Bitte Startsequenz durchführen! |
| Startsequenz geschafft | weiblich | Startsequenz abgeschlossen. Guten Flug! |
| Stein aufgehoben | weiblich | Klasse! Du hast den Beweis! Und jetzt... schnell zurück zur Erde! |

**Startsequenz verpasst – Autostart ins All (Bodenstation):**

1. Hallo Samu! Du bist wohl etwas nervös gewesen...
2. Aber keine Sorge! Wir haben die Startsequenz und den Start einfach automatisch durchgeführt.
3. Zur Erinnerung: Du hast dich freiwillig gemeldet, als erster Mensch zum Mars zu fliegen... und als Beweis einen Stein mitzubringen!
4. Falls du vergessen hast, wie man fliegt, hier noch einmal die Steuerung:
5. Mit dem linken Stick lenkst du... und hebst oder senkst die Nase. Mit der linken und rechten Schultertaste rollst du das Schiff.
6. Mit dem rechten Stick stellst du den Schub ein. Bei vollem Schub springt der Warp-Antrieb an! So kommst du blitzschnell zum Mars.
7. Der rote Punkt im Radar zeigt dir den Weg. Kurz vor dem Mars bremst der Antrieb von selbst ab.
8. Zum Landen gehst du runter auf zehn Prozent Schub. Dann sinkt der X-Wing langsam... und setzt senkrecht auf.
9. Mit der Y-Taste steigst du aus... und später wieder ein. Zum Starten gibst du zwanzig Prozent Schub, dann steigst du senkrecht auf.
10. Du schaffst das schon! Wir hören uns in einer Woche wieder... Viel Spaß auf dem Mars!

---

### Sicher (4 Tage): U-Boot → Zwei Wracks fotografieren

**Nach dem Einsteigen (U-Boot-Crew):**

1. Hallo Samu! Danke für deine Hilfe.
2. Du siehst noch recht jung aus... und als würdest du zum ersten Mal ein U-Boot steuern! Keine Sorge, wir helfen dir.
3. Den Universal-Code für U-Boote haben wir bereits für dich eingegeben: eins... vier... null... zwei!
4. Hier ist die kurze Erklärung für die Steuerung:
5. Gib zuerst Fahrt! Ohne Fahrt kann das U-Boot nämlich nicht tauchen.
6. Mit dem linken Stick tauchst du ab und hebst die Nase. Gelenkt wird nach links und rechts.
7. Mit der Taste B schickst du einen Sonar-Ping durch das Wasser. Je näher ein Wrack ist, desto lauter kommt das Signal zurück! Auf deiner Bildschirmanzeige siehst du die Wracks kurz als rote Punkte.
8. Wir wollen künstliche Riffe bauen, um der Umwelt zu helfen. Dafür brauchen wir Fotos von zwei unterschiedlichen Schiffswracks!
9. Wenn du nah genug an einem Wrack bist, machst du mit {Y am Controller / F an der Tastatur} ein Foto.
10. Viel Erfolg... und gute Fahrt!

| Situation | Rolle | Text |
|---|---|---|
| Schiffstyp schon vorhanden | weiblich | Diesen Schiffstyp haben wir schon! Such bitte ein anderes Wrack. |
| Erstes Foto | weiblich | Klasse, ein {Frachter / Segelschiff}! Jetzt fehlt nur noch ein zweites, anderes Schiff. |
| Zweites Foto geschafft | weiblich | Toll gemacht! Mit deinen beiden Fotos können wir die Riffe bauen. Vielen Dank, Samu! |

---

## Etappe 2 – Die Wüste

### Risiko (1 Tag): X-Wing mit Kurzschluss → Mond

| Situation | Rolle | Text |
|---|---|---|
| Startsequenz beginnt | weiblich | Bitte Startsequenz durchführen! |
| Startsequenz geschafft | weiblich | Startsequenz abgeschlossen. Guten Flug! |
| Stein aufgehoben | weiblich | Klasse! Du hast den Beweis! Und jetzt... schnell zurück zur Erde! |

**Startsequenz verpasst – Fall A (Schon auf dem Mars gewesen):**

1. Du schon wieder! Wohl immer noch ein wenig nervös, was?
2. Diesmal war es aber nicht dein Fehler. Der Flieger hatte einen Kurzschluss, deshalb war die Startsequenz anders als gewohnt.
3. Wir haben das wieder automatisch geregelt. Alles andere kennst du ja schon!
4. Der einzige Unterschied ist: Diesmal fliegst du zum Mond... und holst von dort einen Stein. Bis in einer Woche dann!

**Startsequenz verpasst – Fall B (zum ersten Mal im All):**

1. Hallo Samu! Da hatte der Flieger wohl einen Kurzschluss, deshalb war die Startsequenz anders als gewohnt.
2. Aber keine Sorge! Wir haben die Startsequenz und den Start automatisch durchgeführt.
3. Zur Erinnerung: Du hast dich freiwillig gemeldet, zum Mond zu fliegen... und als Beweis einen Stein mitzubringen!
4. Falls du vergessen hast, wie man fliegt, hier noch einmal die Steuerung:
5. Mit dem linken Stick lenkst du... und hebst oder senkst die Nase. Mit der linken und rechten Schultertaste rollst du das Schiff.
6. Mit dem rechten Stick stellst du den Schub ein. Bei vollem Schub springt der Warp-Antrieb an! So kommst du blitzschnell zum Mond.
7. Der rote Punkt im Radar zeigt dir den Weg. Kurz vor dem Mond bremst der Antrieb von selbst ab.
8. Zum Landen gehst du runter auf zehn Prozent Schub. Dann sinkt der X-Wing langsam... und setzt senkrecht auf.
9. Mit der Y-Taste steigst du aus... und später wieder ein. Zum Starten gibst du zwanzig Prozent Schub, dann steigst du senkrecht auf.
10. Du schaffst das schon! Wir hören uns in einer Woche wieder... Viel Spaß auf dem Mond!

---

### Sicher (4 Tage): Transall → Kiste abwerfen

**Am Boden (Pilot):**

1. Hallo, willkommen an Bord! Ich bin dein Pilot. Wir bringen Hilfsgüter zu einer Oase in der Wüste. Pass gut auf, dann lernst du was!
2. Vor jedem Flug machen wir die Startsequenz: Bremse halten... Ruder links und rechts... Nase hoch und runter... Bremse loslassen... und das Flugzeug automatisch gerade ausrichten mit A!
3. Leuchtet dabei das rote Symbol mit den zwei Pfeilen, hat der Flieger einen Kurzschluss. Dann ist alles vertauscht... und du musst umgekehrt steuern.
4. Zum Starten gibst du nach der Startsequenz vollen Schub mit dem rechten Stick. Ab etwa hundertfünfzig Kilometern pro Stunde ziehst du die Nase ganz sanft hoch.
5. Wir fliegen auf dreihundert Metern Höhe. Halte dich zwischen zweihundertsiebzig... und dreihundertdreißig Metern!
6. Die Kisten fliegen mit unserem Schwung nach vorne. Je schneller wir sind, desto früher musst du sie abwerfen.
7. Merk dir die Regel: Schub in Prozent... mal fünf... ergibt den Abstand in Metern vor dem Ziel! Bei sechzig Prozent Schub wirfst du also dreihundert Meter vorher ab... bei hundert Prozent genau fünfhundert Meter vorher.
8. Abgeworfen wird mit der Taste B. Die Entfernung zur Oase steht in deiner Anzeige.
9. Und zum Landen: Gas runter auf zwanzig oder dreißig Prozent... und langsam sinken lassen. Halte die Nase und die Flügel gerade! Wird der Ring im Gyroskop rechts grün, fliegst du im perfekten Winkel. Dann aufsetzen... und bremsen!

| Situation | Rolle | Text |
|---|---|---|
| Abfrage | männlich | Und... du kannst doch fliegen, oder? |
| Antwort „Nein“ (7 Tage) | männlich | Oh man! Für Anfänger ist das leider nichts. Bitte steig wieder aus. |
| Antwort „Ja“ | männlich | Klasse! Dann zeig mal, was du kannst. Erst die Startsequenz! |
| Startsequenz geschafft | männlich | Sehr gut! Jetzt Vollgas und ab zur Oase. Der rote Punkt im Radar zeigt dir den Weg. |
| Treffer < 20 m (4 Tage) | männlich | Perfekt! Volltreffer, mitten in die Oase! |
| Treffer (4 Tage) | männlich | Gut gemacht! Die Kiste ist sicher angekommen. |
| Daneben (7 Tage) | männlich | Oh je, daneben! Die Leute müssen die Kiste jetzt im Sand suchen. |

---

## Etappe 3 – Der Fluss

### Risiko (1 Tag): X-Wing → Mond

**Startsequenz verpasst – Fall A (Mars & Mond absolviert):**

1. Na, wen haben wir denn da? Erst der Mars, dann der Mond, und jetzt schon wieder. Du bist ja ein richtiger Weltraum-Profi.
2. Das trifft sich gut. Wir haben es nämlich auch verbockt und den Stein vom Mond verloren.
3. Hol mal bitte noch einen. Du weißt ja, wie es geht. Bis nächste Woche dann!

**Startsequenz verpasst – Fall B (Nur Mond absolviert):**

1. Du schon wieder.
2. Das trifft sich ja gut. Wir haben es nämlich auch verbockt und den Stein vom Mond verloren.
3. Hol mal bitte noch einen. Du weißt ja, wie es geht. Bis nächste Woche dann!

**Startsequenz verpasst – Fall C (Nur Mars absolviert):**

1. Du schon wieder. Wohl immer noch ein wenig nervös, was?
2. Wir haben die Startsequenz und den Start wieder automatisch erledigt. Wie man fliegt, weißt du ja noch vom Mars.
3. Diesmal geht es zum Mond. Hol von dort einen Stein, genau wie auf dem Mars. Bis in einer Woche dann!

**Startsequenz verpasst – Fall D (zum ersten Mal im All):**

Wie Etappe 2 Fall B, nur Satz 1 ohne Kurzschluss (den gibt es in Etappe 3 nicht):

1. Hallo Samu! Du bist wohl etwas nervös gewesen...

---

### Sicher (4 Tage): Feuerwehrboot → Drei Feuer löschen

**Nach dem Einsteigen (Kapitän):**

1. Ahoi! Gut, dass du da bist! Weiter unten am Fluss brennt es an drei Stellen, und wir brauchen jede Hand.
2. Mit dem rechten Stick gibst du Gas. Gelenkt wird mit dem linken Stick.
3. Pass auf: Ein Boot ist schwer! Es fährt in der Kurve weiter geradeaus, bevor es dreht. Je schneller du bist, desto schlechter gehorcht das Ruder. Vor jeder Kurve nimmst du also Gas zurück... und lenkst früh ein!
4. Die Strömung schiebt uns flussabwärts. Wer zu schnell ist, landet auf den Felsen.
5. Zum Löschen bremst du ab und stellst dich quer, mit der Nase zum Feuer am Ufer. Dann schaltest du mit der Taste B den Wasserstrahl ein.
6. Drei Feuer in zwei Minuten! Und höchstens zwei Mal an einen Felsen stoßen, sonst ist das Boot hin. Los geht's!

| Situation | Rolle | Text |
|---|---|---|
| 1. Felskontakt | männlich | Vorsicht, ein Felsen! Langsamer in den Kurven! |
| 2. Felskontakt | männlich | Noch ein Felsen! Beim nächsten Treffer ist das Boot hin. |
| 1. Feuer aus | männlich | Klasse, das erste Feuer ist aus! |
| 2. Feuer aus | männlich | Sehr gut, nur noch eins! |
| Alle Feuer aus (4 Tage) | männlich | Großartig! Alle Feuer sind aus. Du bist ein echter Held! |
| Zeit abgelaufen (7 Tage) | männlich | Oh nein, das hat zu lange gedauert. Die Feuerwehr vom Land übernimmt. |
| Boot zerstört (7 Tage) | männlich | Autsch! Das Boot ist leck. Wir müssen uns abschleppen lassen. |

---

## Etappe 4 – Der Hafen

### Risiko (1 Tag): Schnellboot → Verfolgungsjagd

| Situation | Rolle | Text |
|---|---|---|
| Start der Flucht | männlich (Polizei) | Halt! Polizei! Stehen bleiben! |
| 1. Kaimauer-Kontakt | männlich | Autsch, die Mauer! |
| 1. Fels-Kontakt | männlich | Autsch, ein Felsen! |
| 2. Fels-Kontakt | männlich | Noch einer! Beim nächsten Treffer ist das Boot hin. |
| Entkommen (1 Tag) | männlich | Geschafft! Die Polizei ist weit hinten. Ab aufs offene Meer! |

**Eingeholt / Zerschellt (7 Tage):**

1. Halt, Polizei! Das war's mit der Flucht. *(zerschellt: „Krach! Das Boot ist am Felsen zerschellt, und schon ist die Polizei da.“ – ergänzt)*
2. Samu muss mit auf die Wache. Ein geklautes Boot ist kein Spaß!

---

### Sicher (4 Tage): Container-Kran

**Nach dem Einsteigen (Kranführer):**

1. Hallo! Wir müssen vier Container auf das Schiff laden, und es weht ganz schön.
2. Mit dem linken Stick drehst du den Ausleger, jedes Mal um fünf Grad. Mit der rechten Schultertaste fährt die Laufkatze einen Marker nach außen... mit der linken nach innen.
3. Mit dem rechten Stick hebst und senkst du den Haken. Mit der Taste B hängst du einen Container an... oder löst ihn wieder.
4. Der Container hängt am Seil wie eine Schaukel! Wer schnell hintereinander fährt, bringt ihn zum Pendeln. Ganz oben hängt er fest unter der Katze, dort beruhigt er sich sofort.
5. Rechts siehst du den Ladeplan: das Schiff von oben, die vier Lücken... und wo dein Haken gerade ist. Dazu für jede Lücke Winkel und Marker. Mit der Taste P blendest du den Plan aus und ein.
6. Oben siehst du, wie hoch dein Container über dem Ziel hängt. Grün heißt: perfekt aufgesetzt! Im Plan stehen die Seillängen zum Greifen und Absetzen.
7. Sechs Minuten hast du Zeit... und höchstens zwei Fehler! Lass dir Zeit. Los geht's!

| Situation | Rolle | Text |
|---|---|---|
| Container gegriffen | männlich | Angehängt. |
| 1. Container platziert | männlich | Sehr gut, der erste sitzt! |
| 2. Container platziert | männlich | Prima, schon zwei! |
| 3. Container platziert | männlich | Klasse, nur noch einer! |
| 4. Container (4 Tage) | männlich | Großartig! Alle vier Container sind an Bord. Das war echte Geduldsarbeit! |
| 1. Fehler | männlich | {Grund}. Ein Fehler. |
| 2. Fehler | männlich | {Grund}. Zwei Fehler – der nächste ist zu viel. |
| 3. Fehler (7 Tage) | männlich | Oh nein, das waren zu viele Fehler. Wir brechen ab. |
| Zeit abgelaufen (7 Tage)| männlich | Oh, die Zeit ist um. Das Schiff muss ohne die Container auslaufen. |

---

## Etappe 5 – Chinesisches Meer

### Risiko (1 Tag): U-Boot → Felsenschlucht

**Nach dem Einsteigen (Funk):**

1. Hallo! Bitte den Universal-Code für U-Boote eingeben.
2. Du hast nur einen Versuch.
3. Mit Raute bestätigst du, mit Stern löschst du die letzte Ziffer.

| Situation | Rolle | Text |
|---|---|---|
| Code richtig (14 02) | männlich | Code richtig! Das U-Boot ist frei. Abtauchen und durch die Felsenschlucht – vorsichtig, die Wände sind nah. |
| 1. Kontakt Felswand | männlich | Autsch, die Felswand! |
| 1. Kontakt Felsdecke | männlich | Bumm, die Felsdecke! Nicht so hoch! |
| 1. Kontakt Felsbogen | männlich | Bumm! Unter dem Felsbogen musst du tiefer! |
| 1. Kontakt Felsrippe | männlich | Krach! Über die Felsrippe musst du höher! |
| 2. Kontakt | männlich | Noch ein Treffer! Beim nächsten ist der Rumpf leck. |
| Geschafft (1 Tag) | männlich | Geschafft! Durch die ganze Schlucht – das war Maßarbeit! |
| Code falsch (7 Tage) | männlich | Falscher Code. Das U-Boot bleibt gesperrt. Ein Fischer nimmt Samu mit – sein Kutter ist langsam, die Fahrt dauert eine Woche. |
| Boot leck (7 Tage) | männlich | Krach! Der Rumpf ist leck, das U-Boot muss auftauchen. Bis es repariert ist, vergeht eine Woche. |
| Zeit abgelaufen, 250 s (7 Tage) **(ergänzt)** | männlich | Die Zeit ist um – der Sauerstoff wird knapp, das U-Boot muss auftauchen. Die Fahrt dauert jetzt viel länger: eine ganze Woche. |

---

### Sicher (4 Tage): Mustang Air Race

**Vor dem Start (Ansager):**

1. Willkommen beim Air Race über dem Chinesischen Meer!
2. Du fliegst die Mustang durch {Anzahl der Tore} Tore: zwischen den Pylonen hindurch, unter der Spitze... und durch die Ringe!
3. Dazu kommen drei Figuren: ein Looping, ein Steilflug senkrecht hoch... und zum Schluss eine Schraube! Nach dem Ziel landest du auf der Insel.
4. Gewertet wird die reine Zeit. Ein verpasstes Tor kostet fünf Sekunden... ein gestreifter Pylon oder eine vergessene Figur drei Sekunden.
5. Schaffst du es unter achtzig Sekunden, geht es schon morgen weiter nach Japan!
6. Es leuchtet immer das Tor, durch das du als Nächstes musst. Ich sage dir rechtzeitig an, wenn eine Figur kommt.
7. Erst die Startsequenz – dafür hast du zwanzig Sekunden. Dann geht es los! **(geändert 25.12.2026)**

| Situation | Rolle | Text |
|---|---|---|
| Startsequenz geschafft | männlich | Startsequenz abgeschlossen. Die Zeit läuft – Vollgas und ab durchs erste Tor! |
| 20 s um, Frage mit JA / NEIN **(ergänzt 25.12.2026)** | männlich | Die Zeit ist um. Soll ich dir bei der Startsequenz helfen? |
| JA (Rennen zählt dann 7 statt 4 Tage) **(ergänzt 25.12.2026)** | männlich | Alles klar, ich mache die Startsequenz für dich. Weil du noch kein ausgebildeter Pilot bist, dauert die Reise aber sieben Tage statt vier. / Die Zeit läuft – Vollgas und ab durchs erste Tor! |
| NEIN (noch einmal 20 s) **(ergänzt 25.12.2026)** | männlich | Gut, dann versuch es noch einmal! |
| Ankündigung Looping | männlich | Jetzt der Looping! Durch den Ring, voll ziehen... und durch den zweiten Ring wieder raus. |
| Ankündigung Steilflug | männlich | Steilflug! Unter dem Ring senkrecht hochziehen und durch beide Ringe nach oben. |
| Steilflug, oberer Ring **(ergänzt)** | männlich | Weiter senkrecht hoch, durch den oberen Ring! |
| Nach dem Steilflug **(ergänzt)** | männlich | Über den Rücken abkippen und zurück zur Insel! |
| Ankündigung Schraube | männlich | Letzte Figur: bis zum Zielring eine Schraube – einmal ganz um die eigene Achse rollen! |
| Looping richtig | männlich | Looping geschafft! |
| Schraube richtig | männlich | Schraube, klasse! |
| Pylon gestreift (+3 s) | männlich | Pylon gestreift! Plus drei Sekunden. |
| Zu hoch (+2 s) | männlich | Zu hoch geflogen! Plus zwei Sekunden. |
| Looping unvollständig (+15 s)| männlich | Kein ganzer Looping! Plus fünfzehn Sekunden. |
| Tor verpasst (+5 s) | männlich | Tor verpasst! Plus fünf Sekunden. |
| Keine Schraube (+3 s) **(ergänzt)** | männlich | Keine Schraube gedreht! Plus drei Sekunden. |
| Im Ziel angekommen | männlich | Im Ziel! Die Zeit ist gestoppt. Jetzt noch sauber auf der Bahn landen: Gas auf zwanzig Prozent, langsam runter und aufsetzen! |
| Gelandet (4 Tage) | männlich | Sauber gelandet! {Zeit} Sekunden – super geflogen! |
| Abgestürzt (7 Tage) | männlich | Oh nein, die Mustang ist abgestürzt! Das Rennen ist vorbei. |
| Über der Zielzeit (7 Tage) **(ergänzt)** | männlich | Die Zeit ist um. Schade – das war leider zu langsam. |

---

## Etappe 6 – Japan (Fuji)

### Risiko (1 Tag): Jet → Höhle im Fuji

**In der Höhle (Autopilot - Funker):**

1. Wie bist du denn hier reingeraten?! Egal!
2. Du musst da schleunigst raus, der Vulkan bricht gleich aus!
3. Immer Vollgas durch die Höhle!
4. Drei...
5. Zwei...
6. Eins...
7. LOS!

**Nach dem Höhlenausgang (Licht):**

1. Du bist der absolute Wahnsinn! Ein wahres Fliegerass!
2. Jetzt nur noch landen... dann hast du es geschafft!

| Situation | Rolle | Text |
|---|---|---|
| Gelandet (1 Tag) | weiblich | Sauber gelandet! Was für ein unglaublicher Flug! |
| Startsequenz beginnt (Jet) | weiblich | Bitte Startsequenz durchführen! |
| Startsequenz geschafft (Jet) | weiblich | Startsequenz abgeschlossen. Guten Flug! |
| Fels berührt / zu langsam / abgestürzt (7 Tage) | – | *keine Ansage* – der Globus nennt die Tage und den Grund |
| Startsequenz verpasst (Jet)| weiblich | Die Startsequenz hat nicht geklappt – ohne Startsequenz darf hier keiner fliegen. Die Flughafenpolizei nimmt Samu fest. Eine Woche Gefängnis. |

---

### Sicher (4 Tage): Shinkansen → Weichen wählen

**Nach dem Einsteigen (Lokführer):**

1. Hallo Samu! Das Stellwerk ist ausgefallen und einige Weichen sind defekt!
2. Wähl mit dem linken Stick das Gleis, auf dem beide Weichen grün leuchten. Los geht's!

| Situation | Rolle | Text |
|---|---|---|
| Ziel erreicht (4 Tage) | männlich | Perfekt, Samu! Auf die Sekunde pünktlich. Willkommen in Fukuoka-Beach! |
| Defekte Weiche, Notbremsung (7 Tage) | – | *keine Ansage* – man sieht den Zug bremsen, dann der Globus |

### Ende von Etappe 6 (beide Wege)

Globus (still): der Faden wächst von Tokio nach Fukuoka, der lila Punkt wird zur 🌊. Text: **Ziel: Fukuoka** · {Ein Tag / n Tage} vergangen ({Grund}) · noch {Tage} von 42 Tagen. Danach steht Samu am Strand, Hinweis (Text): *Angekommen am Strand neben dem Fuji – die Reise geht bald weiter …*

---

## Finale – Fukuoka-Beach (C-400 auf dem Vorfeld)

> Entwurf 13.10.2026 (zum Korrigieren). Welche Stufe es gibt, hängt an den verbrauchten Tagen (Konzept.md, 5-Stufen-Finale).
> Am Pfeil über der C-400 steht je nach Stufe **„Abenteuer“** (Stufe 1) oder **„Rundflug“** (Stufe 2), sonst **„Außer Betrieb“** (kein Einsteigen).

### Stufe 1 (6 Tage): Abenteuer – Fuji-Sprung → Fallschirm → Piste

**Am Boden (Pilot):**

1. Willkommen an Bord! Heute wird es wild: Du fliegst uns hoch über den Fuji.
2. Erst die Startsequenz, dann steig auf mindestens zweitausenddreihundert Meter und flieg zum roten Punkt über der weißen Piste.
3. Dort übernehme ich das Steuer, und du springst mit Y ab. Im freien Fall lenkst du mit dem linken Stick, der Schirm geht von allein auf. Lande auf der Piste!

| Situation | Rolle | Text |
|---|---|---|
| Startsequenz geschafft | männlich | Sehr gut! Vollgas und ab in die Luft. |
| Über der Piste, hoch genug | männlich | Ich übernehme! Wir kreisen über der Piste. Spring mit Y, wenn du bereit bist! |
| Absprung (B) | männlich | Viel Spaß! |
| Auf der Piste gelandet | – | *keine Ansage* – Samu steht gleich auf dem Snowboard, die Abfahrt beginnt |
| Daneben (Hang) → noch einmal | männlich | Knapp daneben – das war nicht die Piste. Noch einmal! |
| Daneben (Meer) → noch einmal | männlich | Platsch! Das war das Meer, nicht die Piste. Noch einmal! |
| Absturz → noch einmal | männlich | Oh nein! Das ging schief. Keine Sorge – wir versuchen es gleich noch einmal. |

Hinweise (nur Text): *Freier Fall! Der Schirm geht von allein auf – mit dem linken Stick lenkst du auf der Piste nach links und rechts* (Schirm bei 120 m über Grund; jeder Sprung während des Autopiloten landet auf der Piste) · *🪂 Schirm offen – du schwebst zur weißen Piste* · *Erst zum roten Punkt über der Piste – mindestens 2300 m hoch!* · Blende: *Noch ein Versuch!*

**Snowboard-Abfahrt** (keine Ansagen, nur Hinweise als Text):

| Situation | Text |
|---|---|
| Start (nach der Landung auf der Piste) | *kein Hinweis* – frei erkunden (L-Stick fahren, B springen, LT/RT drehen, R-Stick Flips) |
| Trick gestanden | ✨ {360 / 720 / Frontflip / Backflip / Doppel-…}! |
| Rail | Grind! · danach ✨ Rail-Grind! |
| Gegen einen Felsen | Autsch – ein Felsen! |
| Gegen die Rail gefahren | Autsch – die Rail! Mit B draufspringen. |
| Unsauber gelandet | Uff – unsauber gelandet! |
| Mega-Rampe | 🚀 MEGA-SPRUNG! |
| Unsauber im Meer gelandet | Platsch! 🌊 |
| Im Meer (Surfbrett) | 🌊 {n} Tricks! Monsterwellen-Surfen kommt bald! |

### Stufe 2 (9–12 Tage): Rundflug um den Fuji

**Am Boden (Pilot):**

1. Willkommen an Bord der C-400! Heute fliegst du selbst – einmal rund um den Fuji.
2. Erst die Startsequenz, dann Vollgas und abheben. Flieg durch die gelben Ringe, der rote Punkt im Radar zeigt dir den nächsten.
3. Zum Schluss geht es über den Gipfel. Danach bringst du uns zurück und landest hier auf der Bahn.

| Situation | Rolle | Text |
|---|---|---|
| Startsequenz geschafft | männlich | Sehr gut! Vollgas und ab in die Luft. |
| Gelandet | männlich | Und jetzt ab an den Strand: Die Wellen sind heute richtig hoch! |
| Absturz → noch einmal | männlich | Oh nein! Das ging schief. Keine Sorge – wir versuchen es gleich noch einmal. |

Hinweis nach der Landung (Text): *Surfen auf hohen Wellen kommt bald!*