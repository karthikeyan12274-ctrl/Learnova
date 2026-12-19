# Learnova MySQL

Database schema is managed automatically by Flyway from `backend/src/main/resources/db/migration/`.

Do not execute a schema file manually. Start MySQL with a database named `learnova`, then Spring Boot applies versioned migrations at startup.

Environment variables:

```text
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_DATABASE=learnova
MYSQL_USER=root
MYSQL_PASSWORD=your-password
INITIAL_ADMIN_EMAIL=admin@example.com
INITIAL_ADMIN_PASSWORD=use-a-long-password
```
