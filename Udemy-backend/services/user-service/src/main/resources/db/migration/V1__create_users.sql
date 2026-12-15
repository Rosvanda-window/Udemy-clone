-- One row per person. The id is the Keycloak user id (the "sub" claim in the token).
-- Keycloak keeps the login and password. This table keeps the public profile.
CREATE TABLE users (
    id          UUID         PRIMARY KEY,
    email       VARCHAR(255) NOT NULL UNIQUE,
    name        VARCHAR(255) NOT NULL,
    headline    VARCHAR(255),
    bio         TEXT,
    avatar_key  VARCHAR(500),
    created_at  TIMESTAMPTZ  NOT NULL,
    updated_at  TIMESTAMPTZ  NOT NULL
);
