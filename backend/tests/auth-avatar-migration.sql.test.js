const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { randomUUID } = require('node:crypto');
const { getPool, closePool, sql } = require('../src/config/database');

const confirmed = process.env.AVATAR_MIGRATION_SQL_TEST_DATABASE_CONFIRM;
test('migration avatar: baseline, 006, hai CHECK cùng tồn tại và chạy lại', {
  skip: !confirmed && 'Cần SQL local Test để kiểm chứng CHECK thật; không thay bằng mock.',
}, async (t) => {
  assert.match(process.env.SQL_SERVER || '', /^(localhost|127\.0\.0\.1)(\\[^,]+)?$/i);
  assert.equal(process.env.SQL_DATABASE, confirmed);
  assert.match(confirmed, /test/i);
  const pool = await getPool();
  t.after(closePool);
  // Kiểm tra đích kết nối trước khi thử thay đổi cấu trúc bảng tệp.
  const info = (await pool.request().query("SELECT DB_NAME() AS name, CAST(SERVERPROPERTY('EngineEdition') AS INT) AS edition")).recordset[0];
  assert.equal(info.name, confirmed);
  assert.notEqual(info.edition, 5, 'Không chạy Azure.');
  const migration = readFileSync(join(__dirname, '../database/migrations/auth-avatar.draft.sql'), 'utf8');
  for (const names of [['CK_files_1'], ['CK_files_purpose'], ['CK_files_1', 'CK_files_purpose']]) {
    await t.test(names.join(' + '), async () => {
      const tx = new sql.Transaction(pool);
      await tx.begin();
      let rolledBack = false;
      tx.on('rollback', () => { rolledBack = true; });
      try {
        await new sql.Request(tx).batch(`
          IF EXISTS (SELECT 1 FROM dbo.files WHERE purpose='avatar')
            THROW 51090, N'Database Test phải chưa có avatar trước ca thử.', 1;
          IF OBJECT_ID(N'dbo.CK_files_1',N'C') IS NOT NULL ALTER TABLE dbo.files DROP CONSTRAINT CK_files_1;
          IF OBJECT_ID(N'dbo.CK_files_purpose',N'C') IS NOT NULL ALTER TABLE dbo.files DROP CONSTRAINT CK_files_purpose;
          ${names.map(name => `ALTER TABLE dbo.files WITH CHECK ADD CONSTRAINT ${name}
            CHECK (purpose IN ('source','preview','print','share_copy','music'));`).join('\n')}
        `);
        await new sql.Request(tx).batch(migration);
        await new sql.Request(tx).batch(migration);
        // Đọc lại các ràng buộc sau khi áp dụng thay đổi cho ảnh đại diện.
        const checks = (await new sql.Request(tx).query(`
          SELECT name,is_disabled,is_not_trusted FROM sys.check_constraints
          WHERE parent_object_id=OBJECT_ID(N'dbo.files') AND name IN ('CK_files_1','CK_files_purpose');
        `)).recordset;
        assert.deepEqual(checks.map(c => c.name).sort(), [...names].sort());
        assert.ok(checks.every(c => !c.is_disabled && !c.is_not_trusted));
        const request = new sql.Request(tx);
        request.input('email', sql.VarChar(254), `avatar-migration-${randomUUID()}@example.test`);
        const { user_id: userId } = (await request.query(`
          INSERT dbo.users(email,password_hash,role,display_name,status)
          OUTPUT INSERTED.user_id VALUES(@email,'test-only-not-a-login-hash','customer',N'Avatar migration test','active');
        `)).recordset[0];
        // Thử cả các mục đích lưu tệp cũ và ảnh đại diện để phát hiện ràng buộc còn sót từ bản 006.
        for (const purpose of ['source','preview','print','share_copy','music','avatar']) {
          const insert = new sql.Request(tx);
          insert.input('owner', sql.Int, userId);
          insert.input('purpose', sql.VarChar(16), purpose);
          insert.input('key', sql.NVarChar(512), `test/${randomUUID()}`);
          await insert.query(`INSERT dbo.files(user_id,purpose,storage_key,mime_type,size_bytes,status)
            VALUES(@owner,@purpose,@key,'image/png',128,'pending');`);
        }
        // Chỉ lỗi 547 mới xác nhận dữ liệu bị ràng buộc từ chối. Lỗi cú pháp hoặc kết nối vẫn làm ca thử thất bại.
        // Tạm tắt XACT_ABORT để có thể thử các dữ liệu không hợp lệ tiếp theo trong cùng giao dịch.
        // Đặt tùy chọn SET trong cùng lô lệnh với câu INSERT dự kiến bị từ chối.
        for (const [purpose, mime, size] of [['unknown','image/png',128], ['avatar','text/html',128], ['avatar','image/png',10000001]]) {
          const invalid = new sql.Request(tx);
          invalid.input('owner', sql.Int, userId);
          invalid.input('purpose', sql.VarChar(16), purpose);
          invalid.input('mime', sql.VarChar(100), mime);
          invalid.input('size', sql.BigInt, size);
          invalid.input('key', sql.NVarChar(512), `test/${randomUUID()}`);
          await assert.rejects(() => invalid.query(`SET XACT_ABORT OFF; INSERT dbo.files(user_id,purpose,storage_key,mime_type,size_bytes,status)
            VALUES(@owner,@purpose,@key,@mime,@size,'pending');`), e => e.number === 547);
        }
      } finally {
        if (!rolledBack) await tx.rollback();
      }
    });
  }
});
