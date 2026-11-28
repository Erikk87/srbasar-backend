# Hinweise für Claude

Fork von dirkdrutschmann/srbasar-backend, beim NBBV die API der **Spielebörse** (https://nbbv-sr-basar.de/api/).
Server, Deploy und `.env`-Eigenheiten: Abschnitt „NBBV-Betrieb“ oben in der [README](README.md).
Gemeinsame Konventionen: CLAUDE.md im Repo Erikk87/nbbv-webservices.

- Arbeits-Branch ist `dev` (deployt nach `/opt/srbasar/dev`), auf `main` nur per PR von `dev` und nur auf
  ausdrückliche Anweisung – `main` geht sofort live.
- Kein Merge von `upstream` mehr: Neues von Dirk nur gezielt übernehmen. Login, Benutzerverwaltung, Mailversand und
  Ballers Club sind hier seit 2026-11-28 entfernt (die Tabellen liegen noch in der Datenbank).
- `.env` nur auf dem Server.
- Apps laufen als Benutzer `deploy` (nicht root) mit eigenem nvm/PM2 (`su - deploy`, `pm2 ls`), Node-Version aus `.nvmrc` (24),
  Deploy über `ops/server-deploy.sh`.
- Auf demselben Server läuft die unabhängige nbbv-spielplan-api (eigene PM2-Prozesse, eigene DBs). Sie darf
  nicht vom SR-Basar abhängen und umgekehrt. Die nginx-Config `sites-available/srbasar` enthält beide.
- Vor dem Commit `npm test`.
- Antworten und Kommentare auf Deutsch.
