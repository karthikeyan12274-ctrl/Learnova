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

## MySQL Workbench connection

Create a Workbench connection with the values configured for the backend:

| Workbench field | Default local value |
| --- | --- |
| Hostname | `127.0.0.1` |
| Port | `3306` |
| Username | `root` |
| Password | Value of `MYSQL_PASSWORD` (empty by default in `application.properties`) |
| Default schema | `learnova` |

The schema must exist before Spring Boot starts. Flyway, not Hibernate table generation, applies the migrations at startup. After the API starts, inspect the schema with:

```sql
USE learnova;
SHOW TABLES;
SELECT version, description, success FROM flyway_schema_history ORDER BY installed_rank;
```

Avoid using `SELECT * FROM users` when you only need a schema check, because that table contains password hashes.
