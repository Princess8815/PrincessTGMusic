-- Confirmed-link outbox. Independent of the mutable link/challenge tables.
-- The permanent once-only grant receipts and balance commit live atomically
-- in Firestore; this D1 queue carries only outstanding reconciliation work.
CREATE TABLE IF NOT EXISTS minecraft_link_reward_queue (
 uid TEXT NOT NULL,
 edition TEXT NOT NULL CHECK (edition IN ('java','bedrock')),
 minecraft_id TEXT NOT NULL,
 linked_at INTEGER NOT NULL,
 retry_at INTEGER NOT NULL DEFAULT 0,
 attempts INTEGER NOT NULL DEFAULT 0 CHECK(attempts >= 0),
 PRIMARY KEY (uid,edition,minecraft_id)
);
CREATE INDEX IF NOT EXISTS minecraft_link_reward_due
 ON minecraft_link_reward_queue(retry_at,linked_at);
-- Preserve verified existing links on rollout; disabled flags prevent writes.
INSERT OR IGNORE INTO minecraft_link_reward_queue(uid,edition,minecraft_id,linked_at)
 SELECT uid,edition,minecraft_id,linked_at FROM minecraft_links;
