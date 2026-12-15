
CREATE TABLE IF NOT EXISTS social_friend_profiles (
 uid TEXT PRIMARY KEY, code TEXT UNIQUE, label TEXT NOT NULL, last_request INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS social_friend_pairs (
 id TEXT UNIQUE NOT NULL, lo TEXT NOT NULL, hi TEXT NOT NULL,
 requester TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('pending','accepted')),
 created INTEGER NOT NULL, PRIMARY KEY(lo,hi)
);
