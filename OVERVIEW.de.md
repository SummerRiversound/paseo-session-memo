Sitzungsnotiz hält für jeden Workspace Notizen fest: was man sich in dieser Sitzung merken oder später erledigen will. Jede Zeile ist eine Notiz oder eine Aufgabe mit Inline-Markdown (fett, kursiv, Code und Links), und eine Aufgabe kann eine Fälligkeit und eine Erinnerung haben.

## Wo sie erscheint

- **Notiz-Schaltfläche** über der Eingabe, oder ⌘⇧M in einer Sitzung (Strg+Umschalt+M unter Windows und Linux): klappt die Notizkarte der Sitzung am Ende des Chats auf, mit dem Cursor in der Eingabezeile, auch wenn die Notiz leer ist. Zeile tippen und Enter drücken. Erneutes Drücken klappt die Karte zu und setzt den Cursor zurück in die Eingabe.
- **Chat-Karte**: Sobald die Notiz eines Workspaces Zeilen hat, zeigen seine Unterhaltungen die Karte am Ende des Chats, zugeklappt auf die erste Zeile und den Aufgabenfortschritt. Antippen klappt sie auf. Beim Überfahren einer Zeile lässt sie sich bearbeiten, zwischen Notiz und Aufgabe wechseln, in die Eingabe übernehmen, mit einer Fälligkeit versehen oder löschen. Der Papierkorb neben dem Fortschritt entfernt Zeilen auf einmal: Tippen und dann „Erledigte entfernen“ oder „Alles löschen“ wählen. In einem Chat, der im Bildschirm eines anderen Plugins wie Streams erscheint, gibt es keine Notiz-Schaltfläche über der Eingabe; bei leerer Notiz steht sie dort stattdessen am Ende des Chats und klappt die Karte auf. Das Tastenkürzel funktioniert nur in Agenten-Tabs.
- **Sitzungsnotiz** in der Seitenleiste: sammelt die Notiz jedes Workspaces auf einer Seite, als Karten pro Sitzung oder als eine Zeilenliste. Ein Suchfeld filtert alles: Wörter oder Filter wie `is:todo`, `due:today`, `due:week`, `project:api`, `is:closed` eingeben, mit `-` zum Ausschließen. Beim Tippen schlägt es Filter vor, und Filter erscheinen als Chips, die du entfernen oder über + Filter hinzufügen kannst. Sortiere nach Fälligkeit, Neueste, offenen Aufgaben, Fortschritt oder Sitzungsname und gruppiere nach Sitzung, Projekt, Fälligkeitstag oder Art. Heute, Überfällig, Diese Woche und Alle sind fertige Ansichten, und Aktuelle Ansicht speichern behält eigene. Notizen geschlossener Workspaces bleiben, bis du sie löschst.
- **Workspace-Zeilen** in der Seitenleiste zeigen, wie viele Zeilen die Notiz hat und, solange Aufgaben offen sind, wie viele noch offen sind.

## Tastatur

- Beim Bearbeiten einer Zeile legt Enter direkt darunter eine neue an; steht der Cursor mitten in der Zeile, wird sie dort geteilt. Umschalt+Enter bricht innerhalb einer Zeile um, und mehrere eingefügte Zeilen werden je eine eigene Zeile.
- Eine Zeile mit `[ ] ` beginnen macht daraus eine Aufgabe; `# `, `## `, `### `, `1. ` und `> ` machen Überschriften, nummerierte Listen und Zitate.
- `/` am Zeilenanfang oder nach einem Leerzeichen öffnet ein Befehlsmenü: Zeilentypen und Einrückung, Fälligkeit (Fällig… öffnet die Auswahl, `/15:30` oder `/morgen 9` setzt sie direkt), Erinnerung an oder aus, erledigt, in die Eingabe übernehmen und löschen.
- Tab und Umschalt+Tab rücken ein und aus. ⌃⌥1–3 machen eine Überschrift, ⌃⌥4 eine Aufgabe, ⌃⌥5 eine Notiz, ⌃⌥6 eine nummerierte Liste und ⌃⌥7 ein Zitat (Strg+Alt unter Windows und Linux), und ⌘↵ hakt die bearbeitete Aufgabe ab.
- In der Zeilenliste der Seite Sitzungsnotiz funktionieren ↑↓, Space, E, Enter und /.
- Die Tasten lassen sich unter Einstellungen → Tastenkürzel ändern.

## Fälligkeiten und Erinnerungen

Die Fälligkeit einer Aufgabe legst du in der Fälligkeitsauswahl fest: Sie öffnet sich über die Uhr an der Zeile, einen Klick auf die Fälligkeit oder Fällig… im `/`-Menü. Dort tippst du, wann, etwa „morgen 15 Uhr“, „Freitag 18:00“ oder „25.12.“; englische und koreanische Angaben wie „in 2 hours“ versteht sie auch. Die Auswahl zeigt das erkannte Datum und, wenn eine Uhrzeit mehrdeutig ist („3“ ist heute 15:00 oder morgen 3:00), die anderen Lesarten darunter. Ohne Eingabe schlägt sie in einer Stunde, heute Abend, morgen früh und nächsten Montag vor, ein Monatskalender ist einen Schritt entfernt. Versteht sie die Worte nicht, gibt „Von der KI lesen lassen“ sie an einen Hintergrund-Agenten in diesem Workspace, der eine Zeit mit KI-Markierung zurückgibt; er läuft nur, wenn du darauf drückst. Du kannst auch `@` und eine Zeit direkt in die Zeile schreiben, etwa „Anna anrufen @morgen 15:00“: Ein kleines Menü bietet an, daraus die Fälligkeit mit Erinnerung zu machen, und ein `@` ohne Zeit wie `@here` bleibt, wie es ist. Eine Fälligkeit macht aus einer Notiz eine Aufgabe. Die Fälligkeitszeile wird am Tag selbst bernsteinfarben und rot, sobald sie vorbei ist. Die Glocke daneben schaltet eine Erinnerung ein, pünktlich oder 10 Minuten, eine Stunde oder einen Tag vorher; die Benachrichtigung öffnet die Sitzung. Erinnerungen verschickt der Daemon, solange er läuft; eine, deren Zeit verstreicht, während er gestoppt ist, wird nicht nachgeholt. Stummschalten unter Einstellungen → Benachrichtigungen.

## Einstellungen

Einstellungen → Plugins → Sitzungsnotiz legt fest, wie stark sich Zeilen, Kästchen und Zahlen bewegen: Aus, Dezent, Normal oder Lebhaft. Mit „Bewegung reduzieren“ im System bewegt sich nichts.

## Daten

Notizen, gespeicherte Ansichten, die Filter der Übersicht und die Animationseinstellung liegen als einfaches JSON in den Host-Einstellungen des Plugins auf dem Daemon und werden mit allen verbundenen Apps synchronisiert. Von sich aus sendet das Plugin nichts. Nur wenn du in der Fälligkeitsauswahl „Von der KI lesen lassen“ anklickst oder es markiert mit Enter auswählst, gehen die getippten Worte, die aktuelle Zeit mit Zeitzone und die App-Sprache an einen Hintergrund-Agenten in diesem Workspace. Dieser Agent läuft mit einem kleinen Modell eines installierten Anbieters wie Claude oder Codex, die Worte erreichen diesen Anbieter also wie jeder andere Agenten-Prompt, und er wird archiviert, wenn er fertig ist. Text einer Zeile kommt nur in die Eingabe, wenn du ihren Pfeil antippst. Die Oberfläche gibt es auf Englisch, Koreanisch, Japanisch, vereinfachtem und traditionellem Chinesisch, Spanisch, brasilianischem Portugiesisch, Deutsch und Französisch.

Erfordert Paseo 0.21.3 oder neuer.
