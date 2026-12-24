# EMS

1. Start Postgres with a database named `employee`.
2. In `backend/`, run `mvnw spring-boot:run` (Java 21).
3. Open `frontend/index.html`.

`application.properties` holds real credentials and is gitignored. Never commit it.

## First admin (empty database only)

```sql
INSERT INTO employee (name, email, password, role, salary, joining_date, phone_number)
VALUES ('System Admin', 'admin@ems.com',
  '$2b$10$TO8lemBgDMt60wObUgLMsepMxM1vr9yXGu4xDLtwCfAo3ngiZn6Ue',
  'ADMIN', 1200000, CURRENT_DATE, 9999999999);
```

Password: `Admin@123`. Change it after the first login.
