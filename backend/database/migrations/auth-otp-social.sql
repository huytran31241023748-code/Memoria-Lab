-- Run after dbo.users. Re-running preserves codes and existing links.
SET XACT_ABORT ON;
BEGIN TRANSACTION;
IF OBJECT_ID('dbo.registration_codes','U') IS NULL
CREATE TABLE dbo.registration_codes (
  email VARCHAR(254) COLLATE Latin1_General_100_BIN2 PRIMARY KEY,
  digest BINARY(32) NOT NULL,
  sent_at DATETIME2 NOT NULL,
  attempts TINYINT NOT NULL DEFAULT 0,
  consumed BIT NOT NULL DEFAULT 0
);
IF OBJECT_ID('dbo.social_identities','U') IS NULL
CREATE TABLE dbo.social_identities (
  provider VARCHAR(10) NOT NULL CHECK(provider IN ('google','facebook')),
  subject VARCHAR(128) COLLATE Latin1_General_100_BIN2 NOT NULL,
  user_id INT NOT NULL REFERENCES dbo.users(user_id),
  linked_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
  PRIMARY KEY(provider, subject),
  UNIQUE(user_id, provider)
);
COMMIT;
