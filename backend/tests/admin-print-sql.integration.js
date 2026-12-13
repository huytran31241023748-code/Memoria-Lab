// Explicit isolated SQL test; fixture metadata has no R2 object and is never reported as a real download.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { getPool, closePool, sql } = require('../src/config/database');
const model = require('../src/models/admin/production-workspace.model');

test('SQL reads bought v1 instead of latest v2, splits SP8 and refuses a cross-order item', async t => {
  t.after(closePool); const pool = await getPool();
  const identity = (await pool.request().query("SELECT DB_NAME() db,@@SERVERNAME server_name,CONVERT(INT,SERVERPROPERTY('EngineEdition')) edition")).recordset[0];
  assert.equal(identity.db, 'MemoriaLab_CuongGD3_AdminAssets'); assert.equal(identity.server_name, 'PhuCuong\\SQLEXPRESS02'); assert.equal(identity.edition, 4);
  const code = 'QA-PRINT-SQL-' + randomUUID();
  const tx = new sql.Transaction(pool); await tx.begin();
  try {
    const setup = await new sql.Request(tx).input('code', sql.VarChar(64), code).query(`
      DECLARE @u INT=(SELECT TOP(1) user_id FROM dbo.users WHERE role='customer' AND status='active' ORDER BY user_id),
        @t INT=(SELECT template_id FROM dbo.templates WHERE template_code='TPL-PS-01' AND template_version=1);
      IF @u IS NULL OR @t IS NULL THROW 51940,'LOCAL_PRINT_DEPENDENCIES_REQUIRED',1;
      INSERT dbo.designs(user_id,product_id) VALUES(@u,1); DECLARE @d INT=SCOPE_IDENTITY();
      INSERT dbo.design_versions(design_id,version_no,template_id,physical_size,canvas_config_json) VALUES(@d,1,@t,'5x15',N'{}');
      DECLARE @v1 INT=SCOPE_IDENTITY();
      INSERT dbo.design_versions(design_id,version_no,template_id,physical_size,canvas_config_json) VALUES(@d,2,@t,'5x15',N'{}');
      INSERT dbo.combo_groups(user_id) VALUES(@u); DECLARE @g INT=SCOPE_IDENTITY();
      INSERT dbo.designs(user_id,product_id,combo_group_id) VALUES(@u,8,@g); DECLARE @c1 INT=SCOPE_IDENTITY();
      INSERT dbo.design_versions(design_id,version_no,template_id,physical_size,canvas_config_json) VALUES(@c1,1,@t,'5x15',N'{}'); DECLARE @cv1 INT=SCOPE_IDENTITY();
      INSERT dbo.orders(order_code,user_id,order_status,payment_method,payment_status,recipient_name,recipient_phone,province_code,province,ward,address_detail,subtotal,shipping_zone,rate_version,shipping_fee,grand_total)
        VALUES(@code,@u,'approved','VNPAY','paid',N'QA local','0900000000','79',N'QA',N'QA',N'QA',200,'Z1','qa-local',0,200);
      DECLARE @o INT=SCOPE_IDENTITY();
      INSERT dbo.order_items(order_id,product_id,product_name_snapshot,spec_snapshot,options_snapshot,unit_price,quantity,line_total,design_id,version_id)
        VALUES(@o,1,N'Tên tại lúc mua',N'{}',N'[]',100,1,100,@d,@v1); DECLARE @item INT=SCOPE_IDENTITY();
      INSERT dbo.order_items(order_id,product_id,product_name_snapshot,spec_snapshot,options_snapshot,unit_price,quantity,line_total,combo_group_id)
        VALUES(@o,8,N'Combo snapshot',N'{}',N'[]',100,1,100,@g); DECLARE @combo INT=SCOPE_IDENTITY();
      INSERT dbo.order_item_components(order_item_id,component_no,design_id,version_id) VALUES(@combo,1,@c1,@cv1);
      SELECT @o order_id,@item item_id,@combo combo_id,@v1 version_id;
    `);
    const ids = setup.recordset[0];
    const one = await model.findApprovedPrint({ orderId: ids.order_id, itemId: ids.item_id, componentNo: null }, tx);
    assert.equal(one.version_id, ids.version_id); assert.equal(one.version_no, 1); assert.equal(one.product_name_snapshot, 'Tên tại lúc mua');
    assert.equal(await model.findApprovedPrint({ orderId: ids.order_id + 9999, itemId: ids.item_id, componentNo: null }, tx), null);
    assert.equal(await model.findApprovedPrint({ orderId: ids.order_id, itemId: ids.combo_id, componentNo: null }, tx), null);
    const first = await model.findApprovedPrint({ orderId: ids.order_id, itemId: ids.combo_id, componentNo: 1 }, tx);
    const missing = await model.findApprovedPrint({ orderId: ids.order_id, itemId: ids.combo_id, componentNo: 2 }, tx);
    assert.equal(first.snapshot_valid, true); assert.equal(missing.snapshot_valid, false);
    assert.equal(missing.version_id, null);
    assert.equal((await model.listPrintJobs({ q: code }, tx)).length, 3);
  } finally { await tx.rollback(); }
  const remaining = await pool.request().input('code', sql.VarChar(64), code).query('SELECT COUNT(*) n FROM dbo.orders WHERE order_code=@code');
  assert.equal(remaining.recordset[0].n, 0);
});
