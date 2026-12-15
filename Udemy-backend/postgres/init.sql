-- Runs once, on the first start of an empty postgres volume
-- (docker-entrypoint-initdb.d). One database per service + Keycloak.
-- All databases are owned by POSTGRES_USER (dev only).
-- To re-run: docker compose ... down -v (drops the volume).
CREATE DATABASE user_db;
CREATE DATABASE course_db;
CREATE DATABASE order_db;
CREATE DATABASE payment_db;
CREATE DATABASE learning_db;
CREATE DATABASE notification_db;
CREATE DATABASE keycloak_db;
