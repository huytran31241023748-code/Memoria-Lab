SET XACT_ABORT ON;
SET NOCOUNT ON;
IF OBJECT_ID(N'dbo.email_outbox', N'U') IS NULL
  THROW 52601, N'Run the approved email_outbox schema first.', 1;
IF COL_LENGTH(N'dbo.email_outbox', N'last_attempt_at') IS NULL
  THROW 52602, N'Run migration 014 before migration 016.', 1;
IF COL_LENGTH(N'dbo.email_outbox', N'first_attempt_at') IS NULL
  ALTER TABLE dbo.email_outbox ADD first_attempt_at DATETIME2 NULL;
UPDATE dbo.email_outbox
SET first_attempt_at = COALESCE(last_attempt_at, created_at)
WHERE attempts > 0 AND first_attempt_at IS NULL;
