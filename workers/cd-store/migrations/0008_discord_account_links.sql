CREATE TABLE IF NOT EXISTS discord_links (uid TEXT PRIMARY KEY,discord_id TEXT NOT NULL UNIQUE,discord_name TEXT NOT NULL,linked_at INTEGER NOT NULL,account_checked_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS discord_link_challenges(uid TEXT PRIMARY KEY,state_hash TEXT NOT NULL UNIQUE,verifier TEXT NOT NULL,created_at INTEGER NOT NULL,expires_at INTEGER NOT NULL,consumed_at INTEGER,discord_id TEXT,discord_name TEXT,verified_at INTEGER);
CREATE INDEX IF NOT EXISTS discord_link_expiration ON discord_link_challenges(expires_at);
CREATE INDEX IF NOT EXISTS discord_link_account_check ON discord_links(account_checked_at);
