SET XACT_ABORT ON;
SET NOCOUNT ON;
IF OBJECT_ID(N'dbo.email_outbox', N'U') IS NULL
  THROW 52401, N'Run the approved email_outbox schema first.', 1;
IF COL_LENGTH(N'dbo.email_outbox', N'last_attempt_at') IS NULL
  ALTER TABLE dbo.email_outbox ADD last_attempt_at DATETIME2 NULL;
