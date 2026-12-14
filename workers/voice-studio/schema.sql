CREATE TABLE IF NOT EXISTS recordings(id TEXT PRIMARY KEY,voice_id TEXT NOT NULL,model_id TEXT NOT NULL,script TEXT NOT NULL,created INTEGER NOT NULL,actor TEXT NOT NULL,state TEXT NOT NULL CHECK(state IN ('pending','ready','failed')));
CREATE INDEX IF NOT EXISTS recordings_created ON recordings(created);

CREATE TABLE IF NOT EXISTS voice_aliases (name TEXT PRIMARY KEY COLLATE NOCASE, voice_id TEXT NOT NULL);
-- Additive; does not change existing website roles, recordings or billing.
CREATE TABLE IF NOT EXISTS voice_studio_access (
  uid TEXT PRIMARY KEY,
  granted_by TEXT NOT NULL,
  granted_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS recordings_actor_created ON recordings(actor,created);
