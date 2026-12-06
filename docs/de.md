# Philips Airfryer (NutriU)

Steuern Sie Ihre vernetzte Philips Airfryer von Gladys aus, lokal über Ihr Heimnetz.

## Installation

Öffnen Sie in Gladys **Integrationen** und den Store für externe Integrationen. Suchen Sie **Philips Airfryer (NutriU)** und klicken Sie auf **Installieren**. Warten Sie, bis der Container gestartet ist.

## Konfiguration

Geben Sie der Airfryer im Router eine feste IP-Adresse und füllen Sie den Tab **Konfiguration** aus:

- **IP-Adresse der Airfryer**;
- **Client-ID** und **Client-Secret**: die Base64-Werte, die die NutriU-App für das Gerät speichert (in ihrer Datei `network_node.db`). Gladys speichert das Secret als Geheimnis und protokolliert es nie;
- **Modellfamilie**: _Standard_ (`airfryer`) oder _Connected XXL_ (`venusaf`, HD9880 und HD9875), wenn die Befehle nichts bewirken;
- **Leseintervall**: wie oft das Gerät gelesen wird (10 s bis 10 min).

Mit **Verbindung testen** prüfen Sie die Einstellungen. Die Airfryer schläft nach einer Weile ein und verlässt das WLAN: Drücken Sie den Drehregler, um sie zu wecken.

## Verwendung

Fügen Sie das Gerät **Philips Airfryer** im Tab Entdeckung hinzu. Es bietet den Ein-/Ausschalter, einen Garschalter (Pause / Fortsetzen), die Temperatur, die Restzeit, den Schubladensensor und den Status als Text. Alles wird lokal gelesen und gesteuert, ohne Cloud.

## Szenen und Dashboards

**Auslöser**: _Garen gestartet_ und _Garen beendet_ (Variablen `temperature` und `duration_minutes`; Filter nach Gerät).

**Aktionen**: _Garen starten_ (Temperatur und Dauer), _Garen pausieren_, _Garen beenden_ und _Airfryer ausschalten_; jede meldet, ob das Gerät noch gart.

**Widget**: _Airfryer_ zeigt Status, Temperatur und Restzeit live, mit einer Taste zum Beenden des Garens.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-philips-airfryer-nutriu/issues).
