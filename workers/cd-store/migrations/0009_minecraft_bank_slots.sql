-- Private D1 receipt/entitlement ledger. No client DB writes.
CREATE TABLE IF NOT EXISTS minecraft_bank_slot_orders (
 id TEXT PRIMARY KEY NOT NULL,
 uid TEXT NOT NULL,
 units INTEGER NOT NULL CHECK(units BETWEEN 1 AND 20),
 created_at INTEGER NOT NULL,
 session_id TEXT UNIQUE,
 payment_intent TEXT UNIQUE,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','paid','failed','revoked')),
 updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS minecraft_bank_slot_orders_uid ON minecraft_bank_slot_orders(uid,status);
