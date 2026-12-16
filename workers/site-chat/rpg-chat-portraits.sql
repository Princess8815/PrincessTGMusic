CREATE TABLE IF NOT EXISTS rpg_chat_portraits (
 actor TEXT PRIMARY KEY,
 cosmetics TEXT NOT NULL CHECK(length(cosmetics) <= 512)
);
