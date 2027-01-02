# In guter Zeit

Ein Bibelleseplan als responsive, installierbare Web-App und zum Ausdrucken. Jeden Tag gibt es drei Lesungen: Neues Testament, poetische Bücher sowie das übrige Alte Testament.

## Starten

Mit Node.js 22 oder neuer einmal `npm ci` und anschließend `npm run build` ausführen. Den erzeugten Ordner `dist` über einen lokalen Webserver öffnen, zum Beispiel mit `python3 -m http.server 8000 --directory dist`, und im Browser `http://localhost:8000` aufrufen. JavaScript-Module und Offline-Funktion benötigen einen Webserver; direktes Öffnen der HTML-Datei genügt nicht.

Für die Installation auf einem Handy muss die App über HTTPS veröffentlicht werden (oder auf demselben Gerät über localhost laufen). Anschließend im Browser „Zum Startbildschirm hinzufügen“ bzw. „App installieren“ wählen. Nach dem ersten vollständigen Laden ist sie offline nutzbar. Es gibt keinen Server und kein Benutzerkonto; Lesefortschritt und Startjahr bleiben im lokalen Browserspeicher des jeweiligen Geräts und können beim Löschen der Browserdaten verloren gehen.

### Android und iPhone

- **Android:** Veröffentlichte Adresse in Chrome öffnen und im Menü „App installieren“ oder „Zum Startbildschirm hinzufügen“ wählen.
- **iPhone:** Veröffentlichte Adresse in Safari öffnen, auf „Teilen“ und anschließend „Zum Home-Bildschirm“ tippen; gegebenenfalls „Als Web-App öffnen“ aktivieren.

Dies ist eine installierbare Web-App, keine Veröffentlichung im Google Play Store oder Apple App Store. Installation und Druckfunktionen hängen vom jeweiligen Browser und Betriebssystem ab.

## Veröffentlichung mit GitHub Actions

Im öffentlichen GitHub-Repository unter **Settings → Pages → Build and deployment → Source** einmalig **GitHub Actions** auswählen. Jeder Push auf `main` und jeder manuelle Start unter **Actions** testet und baut die App und veröffentlicht sie anschließend über GitHub Pages. Die Adresse zeigt der erfolgreiche Deployment-Lauf unter **Environments → github-pages**; gewöhnlich lautet sie `https://BENUTZERNAME.github.io/REPOSITORY/`. Die Web-App nutzt relative Pfade und funktioniert auch unter diesem Unterpfad. Store-Konten und Store-Zugangsdaten werden nicht benötigt.

## Der Plan

- Der Plan beginnt am gewählten Datum und dauert drei Planjahre bis zum dritten Jahrestag (ausschließlich). Das Neue Testament wird in jedem Planjahr einmal vollständig gelesen; das Alte Testament wird einmal und die poetischen Bücher werden zweimal über den gesamten Zeitraum gelesen. Bei einem Start am 29. Februar beginnt das nächste Planjahr in Nichtschaltjahren am 28. Februar.
- Unter „Lesungen nachholen“ stehen alle nicht abgehakten Lesungen vergangener Tage, auch nach dem Planende. Über die Liste oder „Älteste offene Lesung“ den betreffenden Tag öffnen und die gelesenen Abschnitte abhaken. Heutige und zukünftige Lesungen gelten nicht als verpasst; der Plan wird nicht umverteilt.
- Der Fortschritt wird für jedes Startdatum getrennt gespeichert. Alte Pläne mit Start am 1. Januar behalten ihren bisherigen Fortschritt; beim Wechsel zu einem anderen Startdatum bleibt dieser erhalten und ist nach Rückkehr zum alten Datum wieder sichtbar.
- Durch die neue Abschnittseinteilung können sich die Bibelstellen bestehender Pläne ändern. Gespeicherte Häkchen bleiben an Datum und Lesestrang gebunden und können deshalb andere Verse als zuvor markieren.
- Die poetischen Bücher sind Hiob, Psalmen, Sprüche, Prediger und Hohelied. Klagelieder stehen bei den übrigen alttestamentlichen Büchern.
- Die Folge ganzer Bücher orientiert sich grob an geschichtlichen Zusammenhängen. Gleichzeitige Ereignisse und unsichere Datierungen verhindern eine durchgehend exakte Chronologie; Bücher werden nicht zeitlich ineinander verschachtelt.
- Alle Verse eines Lesestrangs werden möglichst gleichmäßig auf die Tage verteilt. Dabei bevorzugt der Plan häufig verwendete Abschnittsgrenzen und berücksichtigt auch die Länge der benachbarten Lesungen. Lange Abschnitte müssen gelegentlich aufgeteilt werden; Lesungen können Kapitel- oder Buchgrenzen überschreiten.
- Grundlage für die Abschnittsgrenzen sind die [Bible Section Counts von OpenBible.info](https://a.openbible.info/data/bible-section-counts.txt), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Die Daten wurden auf Abschnittsanfänge und deren Häufigkeiten reduziert sowie mit deutschen Buchnamen versehen. Sie beruhen auf englischen Übersetzungen; abweichende Verszählungen und unterschiedliche Gliederungen können die Zuordnung beeinflussen.
- Die enthaltenen Abschnittsdaten lassen sich mit `node scripts/update-section-data.js <Pfad-zur-Datendatei>` aus der heruntergeladenen Quelldatei neu erzeugen.
- Die Kapitel- und Verszahlen basieren auf Schlachter 1951, aus dem Datensatz [thiagobodruk/bible](https://github.com/thiagobodruk/bible/blob/master/json/de_sch1951.json). Andere Bibelübersetzungen können insbesondere in Psalmen und Propheten andere Vers- oder Kapitelzählungen verwenden. Es werden keine Bibeltexte mitgeliefert.
- Die Bibelstellen sind einzeln mit BibleServer und dessen Schlachter 2000 verlinkt. Dafür ist eine Internetverbindung erforderlich. Die Verweise übernehmen die Zahlen des Plans unverändert; die Einteilung kann bei BibleServer abweichen (z. B. Psalmen, Joel und Maleachi). Daher gegebenenfalls das benachbarte Kapitel oder die benachbarten Verse beachten. Der Plan selbst bleibt offline nutzbar.
- Über „Plan drucken“ lässt sich das ausgewählte Planjahr oder der gesamte Dreijahresplan ausgeben. Jeweils bis zu zwei Monate stehen auf einer A4-Seite, mit Ankreuzfeldern und dem auf diesem Gerät gespeicherten Fortschritt; bei einem Start mitten im Monat sind Anfangs- und Endmonat unvollständig. Im Druckdialog A4 im Hochformat und möglichst die Skalierung „100 %“ oder „Standard“ auswählen.

## Tests

Nach `npm ci` mit `npm test` ausführen. Der Build benötigt das Paket `@resvg/resvg-js`, um Android- und iPhone-Symbole aus der SVG-Vorlage zu erzeugen.