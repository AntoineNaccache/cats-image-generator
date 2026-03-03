-- Run this in your Supabase SQL editor
-- Fixes the existing users table: renames columns to snake_case,
-- corrects timestamp types to TIMESTAMPTZ, and tightens nullability.
--
-- Target schema:
--   id                    UUID        PRIMARY KEY DEFAULT gen_random_uuid()
--   username              TEXT        NOT NULL UNIQUE
--   email                 TEXT        NOT NULL UNIQUE
--   password              TEXT        NOT NULL
--   first_name            TEXT
--   last_name             TEXT
--   is_active             BOOLEAN     NOT NULL DEFAULT true
--   role                  TEXT        NOT NULL DEFAULT 'user'
--   failed_login_attempts INTEGER     NOT NULL DEFAULT 0
--   locked_until          TIMESTAMPTZ
--   created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
--   updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()

-- Rename columns to snake_case
ALTER TABLE users RENAME COLUMN firstname TO first_name;
ALTER TABLE users RENAME COLUMN lastname TO last_name;
ALTER TABLE users RENAME COLUMN isactive TO is_active;
ALTER TABLE users RENAME COLUMN createdat TO created_at;
ALTER TABLE users RENAME COLUMN updatedat TO updated_at;

-- Fix timestamp columns to include timezone
ALTER TABLE users ALTER COLUMN created_at TYPE TIMESTAMPTZ USING created_at AT TIME ZONE 'UTC';
ALTER TABLE users ALTER COLUMN updated_at TYPE TIMESTAMPTZ USING updated_at AT TIME ZONE 'UTC';
ALTER TABLE users ALTER COLUMN locked_until TYPE TIMESTAMPTZ USING locked_until AT TIME ZONE 'UTC';

-- Fix nullability
ALTER TABLE users ALTER COLUMN is_active SET NOT NULL;
ALTER TABLE users ALTER COLUMN failed_login_attempts SET NOT NULL;
ALTER TABLE users ALTER COLUMN created_at SET NOT NULL;
ALTER TABLE users ALTER COLUMN updated_at SET NOT NULL;

-- Auto-update updated_at on row changes
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
