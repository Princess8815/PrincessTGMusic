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
