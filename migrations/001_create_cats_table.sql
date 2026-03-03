-- Run this in your Supabase SQL editor
CREATE TABLE IF NOT EXISTS cats (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT        NOT NULL,
  age         INTEGER     NOT NULL,
  breed       TEXT        NOT NULL,
  image_path  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
