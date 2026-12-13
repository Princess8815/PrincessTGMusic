-- Run only on the dedicated production Creative Credit wallet.
-- INSERT OR IGNORE preserves the existing identity on repeat runs.
CREATE TABLE IF NOT EXISTS creative_environment (
 id INTEGER PRIMARY KEY CHECK(id=1),
 mode TEXT NOT NULL CHECK(mode IN ('test','live'))
);
INSERT OR IGNORE INTO creative_environment(id,mode) VALUES(1,'live');
SELECT id,mode FROM creative_environment WHERE id=1;
