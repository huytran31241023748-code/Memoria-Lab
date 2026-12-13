-- SQLCMD script: run from the repository root against an isolated local test database.
SET NOCOUNT ON;
IF DB_NAME() <> N'MemoriaLab_CuongGD3_AdminDashboard'
    THROW 52100, N'Use only the dedicated local Admin Dashboard test database.', 1;
IF CONVERT(INT, SERVERPROPERTY('EngineEdition')) IN (5, 8)
    THROW 52102, N'The local Dashboard verifier must not run on Azure SQL.', 1;

DECLARE @fromLocalDate CHAR(10) = '2026-12-10';
DECLARE @toLocalDate CHAR(10) = '2026-12-11';
DECLARE @fromUtc DATETIME2(3) = DATEADD(HOUR, -7, CONVERT(DATETIME2(3), @fromLocalDate));
DECLARE @toUtc DATETIME2(3) = DATEADD(HOUR, 17, CONVERT(DATETIME2(3), @toLocalDate));

:r backend/database/queries/admin-dashboard.sql
