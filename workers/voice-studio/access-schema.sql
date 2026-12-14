-- Additive; does not change existing website roles, recordings or billing.
CREATE TABLE IF NOT EXISTS voice_studio_access (
  uid TEXT PRIMARY KEY,
  granted_by TEXT NOT NULL,
  granted_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS recordings_actor_created ON recordings(actor,created);
