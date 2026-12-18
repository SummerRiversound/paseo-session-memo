Sitzungsnotiz hält für jeden Workspace Notizen fest: was man sich in dieser Sitzung merken oder später erledigen will. Jede Zeile ist eine Notiz oder eine Aufgabe, und Zeilen verstehen Inline-Markdown: fett, kursiv, Code und Links.

## Wo sie erscheint

- **Notiz-Pille** über der Eingabe, oder ⌘⇧M in einer Sitzung (Strg+Umschalt+M unter Windows und Linux): klappt die Notizkarte der Sitzung am Ende des Chats auf, auch wenn sie leer ist, mit dem Cursor in der Eingabezeile; erneutes Drücken klappt sie zu. Zeile tippen und Enter drücken. Umschalt+Enter bricht innerhalb einer Zeile um, und mehrere eingefügte Zeilen werden je eine eigene Zeile. Eine Zeile mit `[ ] ` beginnen macht daraus eine Aufgabe; `# `, `## `, `### `, `1. ` und `> ` machen Überschriften, nummerierte Listen und Zitate, und `/` am Zeilenanfang oder nach einem Leerzeichen öffnet ein Befehlsmenü: Zeilentypen und Einrückung, Fälligkeiten (eigene mit `/15:30` oder `/morgen 9`), Erinnerung an oder aus, erledigt, in die Eingabe übernehmen und löschen. Beim Bearbeiten einer Zeile legt Enter direkt darunter eine neue an; steht der Cursor mitten in der Zeile, wird sie dort geteilt. Tab und Umschalt+Tab rücken ein und aus. ⌃⌥1–3 machen eine Überschrift, ⌃⌥4 eine Aufgabe, ⌃⌥5 eine Notiz, ⌃⌥6 eine nummerierte Liste und ⌃⌥7 ein Zitat (Strg+Alt unter Windows und Linux), und ⌘↵ hakt die bearbeitete Aufgabe ab. Beim Überfahren einer Zeile lässt sie sich bearbeiten, zwischen Notiz und Aufgabe wechseln, in die Eingabe übernehmen, mit einer Fälligkeit versehen oder löschen. „Erledigte entfernen“ und „Alles löschen“ entfernen Zeilen auf einmal nach einem zweiten Tippen. Die Tasten lassen sich unter Einstellungen → Tastenkürzel ändern.
- **Chat-Karte** am Ende jeder Unterhaltung: zeigt die erste Zeile und den Aufgabenfortschritt. Antippen klappt sie auf.
- **Sitzungsnotiz** in der Seitenleiste: sammelt die Notiz jedes Workspaces auf einer Seite, als Karten pro Sitzung oder als eine Zeilenliste. Ein Suchfeld filtert alles: Wörter oder Filter wie `is:todo`, `due:today`, `due:week`, `project:api`, `is:closed` eingeben, mit `-` zum Ausschließen; beim Tippen schlägt es Filter vor. Filter erscheinen als Chips, die du entfernen oder über + Filter hinzufügen kannst. Sortiere nach Fälligkeit, Neueste, offenen Aufgaben, Fortschritt oder Sitzungsname und gruppiere nach Sitzung, Projekt, Fälligkeitstag oder Art. Heute, Überfällig, Diese Woche und Alle sind fertige Ansichten, und Aktuelle Ansicht speichern behält eigene; daneben stehen Projekte sowie offene und geschlossene Sitzungen mit Anzahl. Treffer werden hervorgehoben, jede Zeile öffnet ihre Sitzung, und in der Zeilenliste funktionieren ↑↓, Space, E, Enter und /. Notizen geschlossener Workspaces bleiben, bis du sie löschst.
- Jede Workspace-Zeile in der Seitenleiste zeigt, wie viele Aufgaben offen sind.

## Fälligkeiten und Erinnerungen

Eine Aufgabe bekommt eine Fälligkeit über Schnellauswahl (in 30 Minuten, in einer Stunde, heute Abend, morgen um 9:00) oder eine getippte Uhrzeit wie 16:30. Die Fälligkeitszeile wird am Tag selbst bernsteinfarben und rot, sobald sie vorbei ist. Die Glocke daneben schaltet eine Erinnerung ein: zur Uhrzeit sendet Paseo eine Benachrichtigung, die die Sitzung öffnet. Erinnerungen verschickt der Daemon, solange er läuft; eine Fälligkeit, die verstreicht, während er gestoppt ist, wird nicht nachgeholt. Stummschalten unter Einstellungen → Benachrichtigungen.

## Einstellungen

Einstellungen → Plugins → Sitzungsnotiz legt fest, wie stark sich Zeilen, Kästchen und Zahlen bewegen: Aus, Dezent, Normal oder Lebhaft. Mit „Bewegung reduzieren“ im System bewegt sich nichts.

## Daten

Notizen, gespeicherte Ansichten, die Filter der Übersicht und die Animationseinstellung liegen als einfaches JSON in den Host-Einstellungen des Plugins auf dem Daemon und werden mit allen verbundenen Apps synchronisiert. Das Plugin sendet nichts an Agenten oder externe Dienste; Text kommt nur in die Eingabe, wenn du seinen Pfeil antippst. Die Oberfläche gibt es auf Englisch, Koreanisch, Japanisch, vereinfachtem und traditionellem Chinesisch, Spanisch, brasilianischem Portugiesisch, Deutsch und Französisch.

Erfordert Paseo 0.21.3 oder neuer.
