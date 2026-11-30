-- Additive, read-only CENTER capability, one per authenticated HOME member.
CREATE TABLE IF NOT EXISTS household_center_access (
 member_id TEXT PRIMARY KEY REFERENCES members(id) ON DELETE CASCADE,
 session_hash TEXT NOT NULL REFERENCES sessions(hash) ON DELETE CASCADE,
 pairing_hash TEXT UNIQUE,
 pairing_expires INTEGER,
 reader_hash TEXT UNIQUE,
 reader_expires INTEGER,
 CHECK ((pairing_hash IS NULL) = (pairing_expires IS NULL)),
 CHECK ((reader_hash IS NULL) = (reader_expires IS NULL)),
 CHECK ((pairing_hash IS NULL) <> (reader_hash IS NULL))
);
