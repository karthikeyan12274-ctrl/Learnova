# Learnova development integrations

Copy `.env.example` to `.env` and replace local passwords before starting services. The supplied credentials are development-only defaults.

## Start local infrastructure

Docker Desktop is required. From the repository root:

```powershell
docker compose --env-file .env -f docker-compose.dev.yml up -d --build
```

The stack includes MySQL, Spring Boot, Angular/Nginx, MinIO, MailHog, Prometheus, Grafana, and SonarQube with PostgreSQL.

| Service | Local address | Purpose |
| --- | --- | --- |
| Learnova frontend | `http://localhost:4200` | Angular application |
| Learnova API | `http://localhost:8080` | Spring Boot REST API |
| Swagger UI | `http://localhost:8080/swagger-ui.html` | API docs and Bearer token input |
| MySQL | `127.0.0.1:3306` | Relational database; use `.env` credentials in Workbench |
| MinIO console | `http://localhost:9001` | S3 compatible course file storage |
| MailHog UI | `http://localhost:8025` | Inspect development email |
| Prometheus | `http://localhost:9090` | Backend metrics scraper |
| Grafana | `http://localhost:3000` | Metrics dashboard; datasource is provisioned |
| SonarQube | `http://localhost:9002` | Static analysis and quality reports |

MinIO creates the `learnova-files` bucket on the first upload. Files are stored by object key; the database stores file metadata. The welcome email sent when an Admin creates a student is captured by MailHog.

## API collection

Run the included Postman collection after the API is healthy:

```powershell
npx --yes newman@6 run tests/api/learnova.postman_collection.json --env-var baseUrl=http://localhost:8080
```

## Browser checks

From `frontend/`:

```powershell
npx playwright install chromium
npm run test:e2e
```

Playwright starts Angular on port 4300 for its smoke checks.

## SonarQube scan

Create a project token in the local SonarQube UI, then run from the repository root:

```powershell
Set-Location backend
& 'C:\apache-maven-3.10.0\bin\mvn.cmd' sonar:sonar '-Dsonar.host.url=http://localhost:9002' '-Dsonar.projectKey=learnova' '-Dsonar.token=YOUR_LOCAL_TOKEN'
```

CI runs backend tests, the Postman smoke collection, Angular production build, and Playwright. Sonar analysis runs when the `SONAR_TOKEN` GitHub Actions secret is configured.

Stop local containers with:

```powershell
docker compose --env-file .env -f docker-compose.dev.yml down
```
