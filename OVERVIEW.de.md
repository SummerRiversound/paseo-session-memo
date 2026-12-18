Sitzungsnotiz hält für jeden Workspace Notizen fest: was man sich in dieser Sitzung merken oder später erledigen will. Jede Zeile ist eine Notiz oder eine Aufgabe, und Zeilen verstehen Inline-Markdown: fett, kursiv, Code und Links.

## Wo sie erscheint

- **Notiz-Pille** über der Eingabe, oder ⌘⇧M in einer Sitzung (Strg+Umschalt+M unter Windows und Linux): öffnet die Notiz der Sitzung über dem Chat in voller Größe, auch wenn sie leer ist, mit dem Cursor in der Eingabezeile; dieselben Tasten schließen sie. Zeile tippen und Enter drücken. Tab, oder eine Zeile mit `[ ] ` beginnen, macht daraus eine Aufgabe. Beim Überfahren einer Zeile lässt sie sich bearbeiten, zwischen Notiz und Aufgabe wechseln, in die Eingabe übernehmen, mit einer Fälligkeit versehen oder löschen. „Erledigte entfernen“ und „Alles löschen“ entfernen Zeilen auf einmal nach einem zweiten Tippen. Die Tasten lassen sich unter Einstellungen → Tastenkürzel ändern.
- **Chat-Karte** am Ende jeder Unterhaltung: zeigt die erste Zeile und den Aufgabenfortschritt. Antippen klappt sie auf.
- **Sitzungsnotiz** in der Seitenleiste: zeigt die Notiz jedes Workspaces als Karte, mit Suche und Filtern für Sitzungen mit offenen Aufgaben und geschlossene Sitzungen. Jede Karte öffnet ihre Sitzung. Notizen geschlossener Workspaces bleiben, bis du sie löschst.
- Jede Workspace-Zeile in der Seitenleiste zeigt, wie viele Aufgaben offen sind.

## Fälligkeiten und Erinnerungen

Eine Aufgabe bekommt eine Fälligkeit über Schnellauswahl (in 30 Minuten, in einer Stunde, heute Abend, morgen um 9:00) oder eine getippte Uhrzeit wie 16:30. Die Fälligkeitszeile wird am Tag selbst bernsteinfarben und rot, sobald sie vorbei ist. Die Glocke daneben schaltet eine Erinnerung ein: zur Uhrzeit sendet Paseo eine Benachrichtigung, die die Sitzung öffnet. Erinnerungen verschickt der Daemon, solange er läuft; eine Fälligkeit, die verstreicht, während er gestoppt ist, wird nicht nachgeholt. Stummschalten unter Einstellungen → Benachrichtigungen.

## Einstellungen

Einstellungen → Plugins → Sitzungsnotiz legt fest, wie stark sich Zeilen, Kästchen und Zahlen bewegen: Aus, Dezent, Normal oder Lebhaft. Mit „Bewegung reduzieren“ im System bewegt sich nichts.

## Daten

Notizen und die Animationseinstellung liegen als einfaches JSON in den Host-Einstellungen des Plugins auf dem Daemon und werden mit allen verbundenen Apps synchronisiert. Das Plugin sendet nichts an Agenten oder externe Dienste; Text kommt nur in die Eingabe, wenn du seinen Pfeil antippst. Die Oberfläche gibt es auf Englisch, Koreanisch, Japanisch, vereinfachtem und traditionellem Chinesisch, Spanisch, brasilianischem Portugiesisch, Deutsch und Französisch.

Erfordert Paseo 0.21.3 oder neuer.
