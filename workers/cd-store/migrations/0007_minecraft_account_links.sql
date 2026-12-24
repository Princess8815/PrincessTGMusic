-- Private authoritative Minecraft links. A site account may own one account per edition;
-- each immutable game identity can belong to only one site account.
CREATE TABLE IF NOT EXISTS minecraft_links (
 uid TEXT NOT NULL,
 edition TEXT NOT NULL CHECK (edition IN ('java','bedrock')),
 minecraft_id TEXT NOT NULL,
 minecraft_name TEXT NOT NULL,
 linked_at INTEGER NOT NULL,
 account_checked_at INTEGER NOT NULL,
 PRIMARY KEY (uid,edition),
 UNIQUE (edition,minecraft_id)
);
CREATE INDEX IF NOT EXISTS minecraft_link_account_checked ON minecraft_links(account_checked_at,uid);
CREATE TABLE IF NOT EXISTS minecraft_link_challenges (
 uid TEXT NOT NULL,
 edition TEXT NOT NULL CHECK (edition IN ('java','bedrock')),
 challenge_hash TEXT NOT NULL UNIQUE,
 created_at INTEGER NOT NULL,
 expires_at INTEGER NOT NULL,
 minecraft_id TEXT,
 minecraft_name TEXT,
 verified_at INTEGER,
 PRIMARY KEY(uid,edition),
 CHECK ((minecraft_id IS NULL AND minecraft_name IS NULL AND verified_at IS NULL)
 OR (minecraft_id IS NOT NULL AND minecraft_name IS NOT NULL AND verified_at IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS minecraft_link_challenges_expiry ON minecraft_link_challenges(expires_at);
