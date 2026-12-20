const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { randomUUID } = require('node:crypto');
const { getPool, closePool, sql } = require('../src/config/database');

// Lấy tên database Test được xác nhận trước khi chạy kiểm thử.
const confirmed = process.env.UPLOAD_SQL_TEST_DATABASE_CONFIRM;
// Kiểm tra migration upload trực tiếp trên SQL Server local và các ràng buộc dữ liệu.
test('upload migration: SQL local, chạy lại và ràng buộc dữ liệu thật', {
  skip: !confirmed && 'Chưa cấu hình database SQL local thử nghiệm; không thay bằng mock.',
}, async (t) => {
  // Chỉ cho phép chạy trên SQL Server local, không tác động Azure hoặc Production.
  assert.match(process.env.SQL_SERVER || '', /^(localhost|127\.0\.0\.1|\.|\(local\))(\\[^,]+)?$/i,
    'Chỉ thử trên SQL Server local, không chạy Azure/Production.');
  // Xác nhận kết nối đúng database đã được chỉ định.
    assert.equal(process.env.SQL_DATABASE, confirmed);
  assert.match(confirmed, /test/i, 'Tên database phải xác định là môi trường Test.');
  assert.notEqual(confirmed.toLowerCase(), 'memorialab_dev');
  const pool = await getPool();
  t.after(closePool);
  assert.equal((await pool.request().query('SELECT DB_NAME() AS name')).recordset[0].name, confirmed);
   // Đọc migration và tạo hàm chụp trạng thái bảng files trước/sau khi chạy.
  const migration = readFileSync(join(__dirname, '../database/migrations/006-uploads-files-schema.sql'), 'utf8');
  const snapshot = async () => (await pool.request().query(`
    SELECT (SELECT COUNT(*) FROM dbo.files) AS rows,
      (SELECT COUNT(*) FROM sys.columns WHERE object_id=OBJECT_ID('dbo.files')) AS columns,
      (SELECT COUNT(*) FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID('dbo.files')) AS fks,
      (SELECT COUNT(*) FROM sys.check_constraints WHERE parent_object_id=OBJECT_ID('dbo.files')) AS checks,
      (SELECT COUNT(*) FROM sys.indexes WHERE object_id=OBJECT_ID('dbo.files')) AS indexes;
  `)).recordset[0];
  
  // Kiểm tra migration có thể chạy lần đầu và chạy lại mà không làm thay đổi dữ liệu hoặc tạo cấu trúc trùng.
  const before = await snapshot();
  await pool.request().batch(migration);
  const first = await snapshot();
  assert.equal(first.rows, before.rows);
  assert.equal(first.columns, before.columns);
  assert.equal(first.fks, before.fks, 'Không tạo thêm FK trùng khi baseline đã có quan hệ.');
  await pool.request().batch(migration);
  assert.deepEqual(await snapshot(), first, 'Chạy lại giữ số dòng/cột/khóa/index.');

  // Các trường hợp dữ liệu dùng để kiểm tra CHECK, FK và UNIQUE của bảng files.
  const cases = [
    ['pending hợp lệ', {}, true],
    ['ready có pixel hợp lệ', { status: 'ready', width: 1, height: 1 }, true],
    ['status sai', { status: 'unknown' }, false],
    ['purpose sai', { purpose: 'unknown' }, false],
    ['source MIME sai', { mime: 'text/html' }, false],
    ['source quá 10MB', { size: 10000001 }, false],
    ['print phải là PNG', { purpose: 'print', mime: 'image/jpeg' }, false],
    ['pixel thiếu một chiều', { width: 1 }, false],
    ['ready thiếu pixel', { status: 'ready' }, false],
    ['deleted thiếu thời điểm', { status: 'deleted' }, false],
    ['pending có thời điểm xóa', { deleted: new Date() }, false],
    ['khóa object trùng', { duplicate: true }, false],
    ['chủ sở hữu không tồn tại', { owner: -2147483648 }, false],
  ];

  // Chạy từng trường hợp trong transaction riêng để không lưu dữ liệu kiểm thử.
  for (const [name, overrides, allowed] of cases) await t.test(name, async () => {
    const transaction = new sql.Transaction(pool);
    await transaction.begin();
    let rolledBack = false;
    transaction.on('rollback', () => { rolledBack = true; });
    try {
      const request = new sql.Request(transaction);
      // Tạo tài khoản kiểm thử tạm thời làm chủ sở hữu file.
      request.input('email', sql.VarChar(254), `upload-${randomUUID()}@example.test`);
      const { user_id: userId } = (await request.query(`
        INSERT dbo.users(email,password_hash,display_name,role,status)
        OUTPUT INSERTED.user_id VALUES(@email,'test-only-not-a-login-hash',N'Upload SQL test','customer','active');
      `)).recordset[0];
      
      // Chuẩn bị metadata file, sau đó ghi đè các trường theo từng trường hợp kiểm thử.
      const data = { purpose: 'source', mime: 'image/png', size: 128, status: 'pending',
        width: null, height: null, deleted: null, owner: userId, ...overrides };
      const key = `test/${randomUUID()}`;
      
      // Thực hiện INSERT với tham số hóa để kiểm tra ràng buộc trên SQL Server.
      const insert = async () => {
        const r = new sql.Request(transaction);
        r.input('owner', sql.Int, data.owner);
        r.input('purpose', sql.VarChar(16), data.purpose);
        r.input('key', sql.NVarChar(512), key);
        r.input('mime', sql.VarChar(100), data.mime);
        r.input('size', sql.BigInt, data.size);
        r.input('status', sql.VarChar(20), data.status);
        r.input('width', sql.Int, data.width);
        r.input('height', sql.Int, data.height);
        r.input('deleted', sql.DateTime2, data.deleted);
        return r.query(`INSERT dbo.files(user_id,purpose,storage_key,mime_type,size_bytes,status,width,height,deleted_at)
          VALUES(@owner,@purpose,@key,@mime,@size,@status,@width,@height,@deleted);`);
      };

       // Với khóa object trùng, tạo bản ghi đầu tiên trước khi kiểm tra bản ghi tiếp theo
      if (data.duplicate) await insert();
      if (allowed) await insert();
      // Dữ liệu không hợp lệ phải bị từ chối bởi CHECK, FK hoặc UNIQUE.
      else await assert.rejects(insert, (e) => [547, 2601, 2627].includes(e.number),
        'Phải bị CHECK/FK/UNIQUE từ chối, không tính lỗi kết nối/cú pháp là đạt.');
    } finally {
      if (!rolledBack) await transaction.rollback();
    }
  });
  // Xác nhận số bản ghi trong bảng files không thay đổi sau toàn bộ kiểm thử.
  assert.equal((await snapshot()).rows, before.rows);
});
