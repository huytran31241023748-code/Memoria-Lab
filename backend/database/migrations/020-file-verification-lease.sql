SET XACT_ABORT ON;
BEGIN TRANSACTION;
IF COL_LENGTH('dbo.files', 'verification_token') IS NULL
    ALTER TABLE dbo.files ADD verification_token UNIQUEIDENTIFIER NULL;
IF COL_LENGTH('dbo.files', 'verification_until') IS NULL
    ALTER TABLE dbo.files ADD verification_until DATETIME2 NULL;
COMMIT TRANSACTION;
