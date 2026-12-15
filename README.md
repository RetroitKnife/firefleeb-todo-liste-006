# ToDo-Liste

Test Aufgaben Repo für die Bewerbung bei Firefleeb. Bei Fragen bitte ursprüngliche Email anschreiben, nicht die auf GitHub!

Aufgabe 006 – eine kleine Single-Page-To-do-Liste mit HTML, CSS und JavaScript.

## Starten

```bash
python3 -m http.server 8000
# → http://localhost:8000
```

Nicht `index.html` direkt per Doppelklick öffnen (`file://`): Browser blockieren dort
ES-Module, die Seite lädt dann, reagiert aber nicht. Ein Server kann dafür jeder andere
sein – z. B. `npx serve .` oder die Live-Server-Erweiterung von VS Code.

## Bedienung

- **Anlegen**: Text ins Eingabefeld schreiben, mit *Hinzufügen* oder Enter bestätigen.
- **Erledigen**: hebt die Aufgabe durch und verschiebt sie in die Sektion *Erledigt*.
- **Löschen**: entfernt die Aufgabe dauerhaft.
- **Farbschema**: System, Hell oder Dunkel oben rechts.

Aufgaben bleiben im `localStorage` des Browsers gespeichert und überstehen ein Neuladen.
Höchstens 200 Zeichen pro Aufgabe.

## Tests

```bash
node --test
```

Einzeltest: `node --test tests/store.test.js`. Braucht Node 20 oder neuer, sonst nichts.

## Aufbau

| Pfad | Inhalt |
|---|---|
| `index.html` | Semantisches Markup, Inline-SVG-Sprite für die Icons |
| `css/styles.css` | Das einzige Stylesheet, Farben als Custom Properties |
| `js/store.js` | Zustand und Speicherung – kein DOM-Zugriff, daher direkt testbar |
| `js/ui.js` | Rendern und Events |
| `js/main.js` | Einstiegspunkt |
| `tests/store.test.js` | Unit-Tests der Logik |

Abhängigkeitsrichtung: `main` → `ui` → `store`.
Die Icons stammen von [AI Canvas Line](https://aicanvas.me/icons), Lizenzhinweis in
[`assets/icons/NOTICE.md`](assets/icons/NOTICE.md).
