const { test } = require('node:test');
const assert = require('node:assert/strict');
const database = require('../src/config/database');
const db = require('../src/models/payments/db-session.model');
const items = require('../src/models/orders/order-item.model');

test('SQL riêng: chỉ bản in QR sẵn sàng của đúng dòng và đúng chủ được chấp nhận', async t => {
  assert.ok(['127.0.0.1', 'localhost'].includes(process.env.SQL_SERVER));
  assert.equal(process.env.SQL_DATABASE, 'MemoriaLab_AddressTest');
  const pool = await database.getPool();
  t.after(() => database.closePool());
  const { recordset: [target] } = await pool.request().query(
    "SELECT DB_NAME() AS name, CONVERT(INT, SERVERPROPERTY('EngineEdition')) AS edition",
  );
  assert.equal(target.name, 'MemoriaLab_AddressTest');
  assert.ok(![5, 8].includes(target.edition));
  const tx = new db.sql.Transaction(pool);
  await tx.begin();
  try {
    await new db.sql.Request(tx).batch(`
      CREATE TABLE #orders (order_id int, user_id int);
      CREATE TABLE #design_versions (design_id int, version_id int, preview_file_id int, print_file_id int);
      CREATE TABLE #files (file_id int, user_id int, purpose varchar(16), status varchar(16),
        deleted_at datetime2, mime_type varchar(32), size_bytes bigint, storage_key nvarchar(512));
      CREATE TABLE #order_items (order_item_id int, order_id int, product_id int, product_name_snapshot nvarchar(200),
        spec_snapshot nvarchar(max), options_snapshot nvarchar(max), unit_price int, surcharge_per_unit int,
        quantity int, line_total int, design_id int, version_id int, combo_group_id int, memory_id int,
        personal_note nvarchar(1000), design_status varchar(24), admin_feedback nvarchar(1000),
        print_file_id int, print_file_status varchar(16));
      INSERT #orders VALUES (9,7);
      INSERT #design_versions VALUES (1,1,NULL,30);
      INSERT #files VALUES
        (30,7,'print','ready',NULL,'image/png',100,'print/order-items/5/source.png'),
        (31,7,'print','ready',NULL,'image/png',100,'print/order-items/5/qr.png'),
        (32,8,'print','ready',NULL,'image/png',100,'print/order-items/5/wrong-owner.png'),
        (33,7,'print','ready',SYSUTCDATETIME(),'image/png',100,'print/order-items/5/deleted.png'),
        (34,7,'print','ready',NULL,'image/png',100,'print/order-items/50/other-item.png');
      INSERT #order_items (order_item_id, order_id, product_id, design_id, version_id, print_file_id, print_file_status)
      VALUES (5,9,7,1,1,31,'ready'), (6,9,1,1,1,NULL,NULL);`);
    // Chạy chính truy vấn model trên bảng tạm cùng cấu trúc liên quan.
    const createRequest = db.createRequest;
    t.mock.method(db, 'createRequest', async transaction => {
      const request = await createRequest(transaction);
      const query = request.query.bind(request);
      request.query = sql => query(sql.replace(/\b(FROM|JOIN) (order_items|design_versions|orders|files)\b/g, '$1 #$2'));
      return request;
    });
    const states = async () => (await items.findItemsOfOrder({ orderId: 9 }, tx)).map(item => item.print_file_status);
    assert.deepEqual(await states(), ['ready', null]);
    for (const invalidFile of [30, 32, 33, 34]) {
      await new db.sql.Request(tx).input('fileId', db.sql.Int, invalidFile)
        .query('UPDATE #order_items SET print_file_id=@fileId WHERE order_item_id=5');
      assert.deepEqual(await states(), ['pending', null], `Từ chối file ${invalidFile}`);
    }
    await new db.sql.Request(tx).query("UPDATE #order_items SET print_file_id=NULL, print_file_status='processing' WHERE order_item_id=5");
    assert.deepEqual(await states(), ['processing', null]);
  } finally {
    await tx.rollback();
  }
});
