# Spielebörse (NBBV) – Backend

API der **Spielebörse** (Oberfläche: https://nbbv-basketball.de/spieleboerse/, Repo
[Erikk87/srbasar-frontend](https://github.com/Erikk87/srbasar-frontend)). Sie gleicht offen angebotene
Schiedsrichter-Spiele regelmäßig mit TeamSL ab und liefert sie lesend aus. Ein Login gibt es nicht.

Fork von [dirkdrutschmann/srbasar-backend](https://github.com/dirkdrutschmann/srbasar-backend) (Remote `upstream`);
Login, Benutzerverwaltung, Mailversand und Ballers Club des Originals sind entfernt. Gemeinsame Konventionen der
NBBV-Webservices: [Erikk87/nbbv-webservices](https://github.com/Erikk87/nbbv-webservices) (CLAUDE.md).

## Endpunkte

Öffentlich unter `https://nbbv-sr-basar.de/api/` (Dev `/dev/api/`), Doku unter `/api/api-docs/`.

- `GET /v1/spiele` – Spiele mit Paginierung, Filtern und Sortierung. `atRiskOnly=true` zeigt nur Spiele, bei denen
  beide SR offen angeboten sind; mit `latitude`, `longitude`, `radiusKm` und `nearbyOnly=true` Umkreissuche
  (`sortBy=distance`, Luftlinie). Nutzerkoordinaten werden nicht gespeichert.
- `GET /v1/health`, `/v1/health/system`, `/v1/health/database`

## Entwicklung

```bash
npm install
cp .env.sample .env    # ausfüllen
npm start              # oder: npm run dev
npm test
```

- `npm run cron` – Abgleich mit TeamSL von Hand
- `npm run db:migrate:location` – additive Migration (läuft auch beim Deploy)
- `npm run db:backfill:location` – fehlende Hallenkoordinaten ergänzen

Der Abgleich ermittelt Hallenkoordinaten nur, wenn für die Adresse noch keine vorliegen. Fällt der
Geocoding-Dienst aus, bleibt das Spiel ohne Koordinaten und wird beim nächsten Lauf erneut versucht.

## Betrieb

- **Server:** eigener Ubuntu-Server, nginx, MariaDB, PM2, Node 24 (Version aus `.nvmrc`). Der Server liefert nur die
  API aus; alle anderen Pfade leiten auf die Oberfläche bei nbbv-basketball.de weiter.
  - Prod: `/opt/srbasar/srbasar-backend`, PM2 `srbasar-backend`, Port 3000, DB `srbasar`
  - Dev: `/opt/srbasar/dev/srbasar-backend`, PM2 `srbasar-backend-dev`, Port 3001, DB `srbasar_dev`
  - nginx: `/etc/nginx/sites-available/srbasar` (dort steht auch die Weiterleitung der Spielplan-API)
  - Alle Dienste laufen als Benutzer `deploy` (nicht root) mit eigenem nvm und PM2 (`su - deploy`, `pm2 ls`),
    Autostart über `pm2-deploy.service`.
- **Deploy:** `.github/workflows/deploy.yml`, Branch `dev` → Dev, `main` → Prod. Auf `main` nur per PR von `dev`.
  `ci-cd.yml` prüft Pull Requests und Pushes auf `main` (Audit und Tests). Stand des Audits:
  [docs/dependency-audit.md](docs/dependency-audit.md).
- **`.env`** liegt nur auf dem Server. `TEAM_SL_VERBAND_ID=7` (NBBV) setzen, sonst lädt der Abgleich Berlin.
- Der Abgleich läuft als Cron-Job in der App (alle 5, 15 und 30 Minuten, je nach Umfang).
- Offene Punkte: [OFFENE-PUNKTE.md in nbbv-webservices](https://github.com/Erikk87/nbbv-webservices/blob/main/OFFENE-PUNKTE.md).

## 📄 Lizenz

Dieses Projekt ist unter der MIT-Lizenz lizenziert.
