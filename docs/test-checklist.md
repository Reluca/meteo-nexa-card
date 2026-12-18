# MeteoNexa Card: test checklist (German)

So testest du: Karte mit einer Einstellung konfigurieren (Editor oder YAML), Ergebnis mit der Spalte „Erwartung“ vergleichen, Häkchen setzen. Pro Zeile **nur eine** Einstellung ändern, danach zurücksetzen.
Alle Zeilen sind in der Test-Instanz automatisch geprüft (`tests/options-matrix.spec.js`). Offen ist nur die Prüfung mit **deinen** Daten und deinem Theme.

**Wichtig – Datenquelle:** Viele Anzeigen zeigen nur, was dein Wetter-Entity liefert. Fehlt der Wert, erscheint seit Build 1.0.0 (Stand heute) ein **„—“**. Der Wert kommt dann nicht aus der Karte, sondern von deinem Wetteranbieter. Abhilfe: unter *Alternative Entities* (YAML: `feels_like`, `dew_point`, `visibility`, `wind_gust_speed`, `uv`, `description` …) einen eigenen Sensor eintragen. Prüfen, was dein Entity liefert: Entwicklerwerkzeuge → Zustände → `weather.<name>` → Attribute (`apparent_temperature`, `dew_point`, `visibility`, `wind_gust_speed`, `uv_index`).

Vor jedem Test: Ressource auf neue `?v=`-Zahl, Strg+F5.

## 1. Hauptseite (Editor: Seite „Hauptbereich“ / „Main“)
| ☐ | Einstellung (YAML) | Erwartung | Braucht |
|---|---|---|---|
| ☐ | `show_main: false` | Kopfbereich (Icon, Temperatur, Zustand) verschwindet, Diagramm bleibt | – |
| ☐ | `show_temperature: false` | Aktuelle Temperatur weg, Zustandstext bleibt | – |
| ☐ | `show_current_condition: false` | Zustandstext (z. B. „Sonnig“) weg | – |
| ☐ | `show_attributes: false` | Zeile mit Luftfeuchte, Druck, Sonne, Wind weg | – |
| ☐ | `show_humidity: false` | „xx %“ weg | – |
| ☐ | `show_pressure: false` | Luftdruck weg | – |
| ☐ | `show_sun: false` | Auf- und Untergangszeit weg | `sun.sun` |
| ☐ | `show_wind_direction: false` | Windrichtung (Pfeil + Name) weg | – |
| ☐ | `show_wind_speed: false` | Windgeschwindigkeit weg | – |
| ☐ | `show_feels_like: true` | Unter der Temperatur „Gefühlt xx°C“; **ohne Daten „—“** | Attribut `apparent_temperature` oder `feels_like`-Sensor |
| ☐ | `feels_like: sensor.xyz` zusammen mit dem Schalter oben | Wert des Sensors statt Entity-Wert | Sensor |
| ☐ | `show_description: true` | Beschreibungstext unter dem Zustand; ohne Daten „—“ | Attribut `description` oder Sensor `description` |
| ☐ | `show_dew_point: true` | Taupunkt in der Attributzeile; ohne Daten „—“ | `dew_point` |
| ☐ | `show_visibility: true` | Sichtweite („24 km“); ohne Daten „—“ | `visibility` |
| ☐ | `show_wind_gust_speed: true` | Böen in der Windspalte; ohne Daten „—“ | `wind_gust_speed` |
| ☐ | (Standard) UV-Index | „UV: x“ erscheint, wenn der Anbieter `uv_index` liefert (oder Sensor `uv`); nicht im kompakten Modus | Attribut `uv_index` |
| ☐ | `show_uv: false` | UV-Index weg | – |
| ☐ | `show_last_changed: true` | Zeile „vor x Minuten aktualisiert“ unter der Karte | – |
| ☐ | `show_time: true` | Uhr rechts oben, tickt jede Minute (mit `show_time_seconds` jede Sekunde) | – |
| ☐ | `show_time` + `show_day` / `show_date` | Wochentag bzw. Datum (TT.MM.JJJJ, z. B. 18.12.2026) mittig unter der Uhr | – |
| ☐ | `use_12hour_format: true` | Zeiten mit AM/PM (Uhr, Sonne, Diagramm) | – |
| ☐ | `show_sun_elevation: true` | Zusatzzeile mit Sonnenhöhe in Grad | `sun.sun` mit `elevation` |
| ☐ | `animated_icons: true` | Animierte Icons statt Standard-Icons | – |
| ☐ | `icon_style: style2` (mit animierten Icons) | Anderer Icon-Satz | – |
| ☐ | `icons_size: 40` | Icons größer | – |
| ☐ | `current_temp_size: 40` | Temperatur größer | – |
| ☐ | `time_size`, `day_date_size` | Uhr bzw. Tag/Datum größer | `show_time` |
| ☐ | `icons: /local/…/` | Eigene SVG-Icons | eigene Dateien |
| ☐ | `title: Mein Wetter` | Kartentitel oben | – |
| ☐ | `locale: de` (oder andere Sprache) | Alle Karten-Texte in dieser Sprache, auch Hinweise/Warnungen | – |
| ☐ | `autoscroll: true` | Diagramm blendet vergangene Stunden aus (Stundenansicht, ändert sich stündlich) | Stundenprognose |

## 2. Einheiten (Seite „Einheiten“)
| ☐ | Einstellung | Erwartung |
|---|---|---|
| ☐ | `units.pressure: mmHg` / `inHg` | Druck umgerechnet (1015 hPa ≈ 761 mmHg) |
| ☐ | `units.speed: m/s` | Wind in m/s (12 km/h ≈ 3 m/s), auch in Böen und Diagramm |
| ☐ | `units.speed: Bft` | Windstärke in Beaufort |
| ☐ | `units.speed: mph` | Wind in mph |

## 3. Layout und Design
| ☐ | Einstellung | Erwartung |
|---|---|---|
| ☐ | `mode: detailed` (Standard) | Volle Darstellung |
| ☐ | `mode: compact` | Weniger Attribute (kein Druck, Taupunkt, Sicht, Richtung, UV, Böen), kürzeres Diagramm, kein Wind-Block |
| ☐ | `mode: auto` + `compact_width: 400` | Fenster/Spalte schmaler als 400 px → kompakt, breiter → detailliert, ohne Neuladen |
| ☐ | `accent_color: '#ff0000'` | Akzentfarbe (Jetzt-Linie, aktive Chips) rot |
| ☐ | Karte in Sections-Dashboard | Kein Überlappen mit Karten darunter; Höhe passt zum Inhalt |
| ☐ | Karte in Masonry-/layout-card-Dashboard | Kein Überlappen; Abstand zu Karten darunter normal |
| ☐ | Hell / Dunkel / eigenes Theme | Texte lesbar, Diagrammfarben passend |

## 4. Prognose (Seite „Prognose“)
| ☐ | Einstellung | Erwartung | Braucht |
|---|---|---|---|
| ☐ | `forecast.type: daily` / `hourly` | Tages- bzw. Stundendiagramm | Anbieter mit Stundenprognose |
| ☐ | `forecast.show_toggle: true` | Chips „Täglich/Stündlich“ schalten um (nur, wenn beide verfügbar); sie stehen vor den Wetterhinweisen in einer Zeile, gleich hoch wie die Hinweis-Chips; ohne Hinweise allein; Warnungen bleiben oben | beide Prognosen |
| ☐ | `forecast.auto_rotate_seconds: 10` (mit Toggle) | Ansicht wechselt alle 10 s selbst | beide Prognosen |
| ☐ | `forecast.hours: 12` (stündlich) | Nur die nächsten 12 Stunden | – |
| ☐ | `forecast.days: 3` (täglich) | Nur 3 Tage | – |
| ☐ | `forecast.number_of_forecasts: 4` | Genau 4 Spalten | – |
| ☐ | `forecast.condition_icons: false` | Zeile mit Wetter-Icons unter dem Diagramm weg | – |
| ☐ | `forecast.show_wind_forecast: false` | Windzeile (Pfeile/Werte) weg | – |
| ☐ | `forecast.show_wind_direction_label: true` | Kompassnamen (z. B. SW) unter den Pfeilen | Windrichtung in der Prognose |
| ☐ | `forecast.show_wind_gust: true` | Böenwert in der Windzeile | `wind_gust_speed` in der Prognose |
| ☐ | `forecast.wind_warning: true` | Windwerte nach Beaufort eingefärbt | – |
| ☐ | `forecast.compact_precipitation_labels: true` | Regenlabels kurz; automatisch ab 12 Spalten | – |
| ☐ | `forecast.round_temp: true` | Ganze Gradwerte im Diagramm | – |
| ☐ | `forecast.disable_animation: true` | Diagramm baut ohne Animation auf | – |
| ☐ | `forecast.precipitation_type: probability` | Balken zeigen Wahrscheinlichkeit in % statt Menge | `precipitation_probability` |
| ☐ | `forecast.show_probability: true` (bei Menge) | Zusätzlich %-Wert am Balken | `precipitation_probability` |
| ☐ | `forecast.precip_bar_size: 50` | Schmalere Regenbalken | – |
| ☐ | `forecast.labels_font_size: 14` | Größere Beschriftung | – |
| ☐ | `forecast.chart_height: 240` | Diagramm 240 px hoch | – |
| ☐ | `forecast.style: style2` | Anderer Diagrammstil (Beschriftung ober-/unterhalb) | – |
| ☐ | `forecast.temperature1_color`, `temperature2_color`, `precipitation_color` | Linien- bzw. Balkenfarbe wie gesetzt | – |
| ☐ | `forecast.chart_text_color`, `chart_datetime_color` | Textfarben im Diagramm | – |

## 5. Diagramm (Seite „Diagramm“)
| ☐ | Einstellung | Erwartung |
|---|---|---|
| ☐ | `forecast.interactive: true` (Standard) | Maus/Touch: senkrechte Linie und Tooltip mit Temperatur, Regen, Wind, Böen, Feuchte, Zustand |
| ☐ | `forecast.interactive: false` | Kein Fadenkreuz, kein erweiterter Tooltip |
| ☐ | `forecast.show_now_marker: true` | Stündlich: gestrichelte „now“-Linie |
| ☐ | `forecast.night_shading: true` (stündlich) | Nachtstunden grau hinterlegt (braucht `sun.sun`) |
| ☐ | `forecast.temperature_colors: comfort` | Linie nach 6-stufiger Komfortskala eingefärbt |
| ☐ | `forecast.temperature_line: dashed` | Temperaturlinien gestrichelt |
| ☐ | `forecast.fill_temperature_range: true` | Fläche zwischen Höchst- und Tiefstwert gefüllt |
| ☐ | `forecast.show_probability_line: true` | Zusätzliche Linie der Regenwahrscheinlichkeit |
| ☐ | `forecast.show_wind_in_chart: true` | Windgeschwindigkeit (und Böen) als Linien |
| ☐ | 24 bzw. 48 Stunden stündlich | Beschriftungen überlappen nicht, Wind-Zeile läuft nicht über |

## 6. Hinweise, Warnungen, Aktionen
| ☐ | Einstellung | Erwartung | Braucht |
|---|---|---|---|
| ☐ | `show_hints: true` | Chips wie „Regen beginnt gegen 18:00“, „Böen bis 64 km/h“, nur wenn zutreffend; nichts, wenn nichts zutrifft | Stundenprognose |
| ☐ | `hint_options.temperature_drop: 2` | Temperatursturz-Hinweis schon ab 2 ° in 3 h | – |
| ☐ | `hint_options.gust_kmh: 30` | Böenhinweis ab 30 km/h | Böen in Prognose |
| ☐ | `hint_options.rain_lookahead_hours: 12` | Regenhinweise nur bis 12 h voraus (Standard 24 h); liegt der Regen an einem anderen Tag, steht der Wochentag davor | – |
| ☐ | `warning_entities: [sensor.…]` | Banner mit Titel, Stufenfarbe, Ende; Tippen öffnet More-Info; ohne Warnung kein Block | DWD-Entity |
| ☐ | `warnings_max: 1` | Höchstens 1 Banner (+ Zähler „+n weitere“) | mehrere Warnungen |
| ☐ | `tap_action: navigate` (+ `navigation_path`) | Tippen auf Kopfbereich wechselt zur Seite | – |
| ☐ | `hold_action`, `double_tap_action` | Halten (0,5 s) bzw. Doppeltippen löst die Aktion aus, ohne dass zusätzlich More-Info öffnet | – |
| ☐ | `tap_action: none` | Tippen tut nichts | – |
| ☐ | Tippen auf Icon-Zeile der Prognose | Gleiche Aktionen wie oben (Standard: More-Info) | – |

## 7. Editor
| ☐ | Prüfung | Erwartung |
|---|---|---|
| ☐ | Editor öffnen (HA auf Deutsch) | Alle Beschriftungen, Seitennamen und Hilfetexte deutsch |
| ☐ | Jede Seite öffnen (Hauptbereich, Prognose, Diagramm, Hinweise und Warnungen, Aktionen, Einheiten, Alternative Entities) | Felder vorhanden, Änderung wirkt sofort in der Vorschau |
| ☐ | Wert ändern, dann leeren | Option verschwindet aus dem YAML (kein leeres Feld im YAML) |
| ☐ | Eigene YAML-Optionen (z. B. `hold_action`) bei Editor-Änderung | Bleiben erhalten |
| ☐ | Bei `mode: auto` | Feld „Kompakt unter Breite“ erscheint |

## 8. Fehlerfälle
| ☐ | Prüfung | Erwartung |
|---|---|---|
| ☐ | Falsche/gelöschte Wetter-Entity | Meldung statt Absturz |
| ☐ | Anbieter ohne Stundenprognose, `type: hourly` | Meldung „does not support hourly forecasts“ |
| ☐ | Alternativer Sensor existiert nicht | Wert fehlt (Zeile ausgeblendet oder „—“), kein Absturz; er fällt **nicht** auf das Entity zurück |
| ☐ | Wegnavigieren und zurück, Tab-Wechsel | Karte, Prognose und Uhr kommen zurück |
| ☐ | Browser-Konsole (F12) | Keine Fehler mit „meteo-nexa“; Zeile „MeteoNexa Card 1.0.0“ |
