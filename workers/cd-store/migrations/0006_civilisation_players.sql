-- One private presence row per verified Firebase account. No save or device identifiers.
CREATE TABLE IF NOT EXISTS civilisation_players (
  uid TEXT PRIMARY KEY NOT NULL,
  last_seen_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS civilisation_players_last_seen_idx ON civilisation_players(last_seen_at);
