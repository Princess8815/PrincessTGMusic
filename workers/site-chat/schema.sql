CREATE TABLE IF NOT EXISTS chat_messages (
 id TEXT PRIMARY KEY, room TEXT NOT NULL CHECK(room IN ('site','axolotl-rpg')), actor TEXT NOT NULL, body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 400),
 created INTEGER NOT NULL, state TEXT NOT NULL DEFAULT 'visible' CHECK(state IN ('visible','hidden','deleted'))
);
CREATE INDEX IF NOT EXISTS chat_messages_actor_time ON chat_messages(actor,created);
CREATE INDEX IF NOT EXISTS chat_messages_visible_time ON chat_messages(room,state,created,id);
CREATE TABLE IF NOT EXISTS chat_blocks (
 blocker TEXT NOT NULL, blocked TEXT NOT NULL, PRIMARY KEY(blocker,blocked), CHECK(blocker<>blocked)
);
CREATE TABLE IF NOT EXISTS chat_reports (
 message_id TEXT NOT NULL REFERENCES chat_messages(id) ON DELETE CASCADE,
 reporter TEXT NOT NULL, reason TEXT NOT NULL, created INTEGER NOT NULL,
 state TEXT NOT NULL DEFAULT 'open' CHECK(state IN ('open','resolved')),
 PRIMARY KEY(message_id,reporter)
);
CREATE INDEX IF NOT EXISTS chat_reports_queue ON chat_reports(state,created);
CREATE INDEX IF NOT EXISTS chat_reports_reporter ON chat_reports(reporter,created);
CREATE TABLE IF NOT EXISTS chat_mutes (
 actor TEXT PRIMARY KEY, expires INTEGER NOT NULL, started INTEGER NOT NULL,
 reason TEXT NOT NULL CHECK(length(reason) BETWEEN 1 AND 220)
);
CREATE TABLE IF NOT EXISTS chat_rules_acceptance (
 actor TEXT PRIMARY KEY, version TEXT NOT NULL, accepted_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS rpg_chat_names (
 actor TEXT PRIMARY KEY,
 name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 24)
);

CREATE TABLE IF NOT EXISTS rpg_chat_portraits (
 actor TEXT PRIMARY KEY,
 cosmetics TEXT NOT NULL CHECK(length(cosmetics) <= 512)
);
-- Apply once before enabling CHAT_UNIVERSAL_ENABLED. Existing rooms and moderation
-- records are untouched. Only new, explicitly cross-platform posts receive metadata.
CREATE TABLE IF NOT EXISTS chat_universal_messages (
 message_id TEXT PRIMARY KEY REFERENCES chat_messages(id) ON DELETE CASCADE,
 source TEXT NOT NULL CHECK(source IN ('website','rpg','minecraft','discord')),
 display_name TEXT CHECK(display_name IS NULL OR length(display_name) BETWEEN 1 AND 32)
);
CREATE TABLE IF NOT EXISTS chat_universal_relay (
 seq INTEGER PRIMARY KEY AUTOINCREMENT,
 message_id TEXT NOT NULL UNIQUE REFERENCES chat_universal_messages(message_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS chat_universal_source ON chat_universal_messages(source,message_id);
