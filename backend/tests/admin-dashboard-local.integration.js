// Chạy riêng khi cần: Node 24 --env-file=backend/.env.auth-local --test backend/tests/admin-dashboard-local.integration.js
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { once } = require('node:events');
const { pathToFileURL } = require('node:url');
const db = require('../src/config/database');
const { DASHBOARD_QUERY } = require('../src/models/admin/metrics.model');
const setupSql = fs.readFileSync(path.join(__dirname, '../database/admin-dashboard-print-fixture-local.sql'), 'utf8');
const filters = { from: '2026-12-10', to: '2026-12-11' };
async function metrics(connection) {
  return new db.sql.Request(connection)
    .input('fromUtc', db.sql.DateTime2, new Date('2026-12-09T17:00:00Z'))
    .input('toUtc', db.sql.DateTime2, new Date('2026-12-11T17:00:00Z'))
    .input('fromLocalDate', db.sql.Char(10), filters.from)
    .input('toLocalDate', db.sql.Char(10), filters.to).query(DASHBOARD_QUERY);
}
function actions(result) {
  return Object.fromEntries(result.recordsets[6].filter(row => ['failedPrintFiles','paidOrdersMissingReadyFiles'].includes(row.action_key)).map(row => {
    assert.equal(row.available, true, row.action_key);
    return [row.action_key, Number(row.item_count)];
  }));
}
async function localPool() {
  assert.equal(process.versions.node.split('.')[0], '24');
  assert.ok(['127.0.0.1','localhost'].includes(process.env.SQL_SERVER), 'Localhost only');
  assert.equal(process.env.SQL_DATABASE,'MemoriaLab_CuongGD3_AdminDashboard');
  const pool = await db.getPool();
  const info = (await pool.request().query('SELECT DB_NAME() AS name, CONVERT(INT,SERVERPROPERTY(\'EngineEdition\')) AS edition')).recordset[0];
  assert.equal(info.name, process.env.SQL_DATABASE);
  assert.ok(![5,8].includes(info.edition));
  return pool;
}
test('SQL SP7/SP8: đúng thành phẩm, quyền sở hữu, trạng thái, đơn vị đếm và loại đơn hủy', async t => {
  t.after(() => db.closePool());
  const pool = await localPool();
  const tx = new db.sql.Transaction(pool);
  await tx.begin();
  try {
    const base = actions(await metrics(tx));
    const ids = (await new db.sql.Request(tx).query(setupSql)).recordset[0];
    const run = async sql => new db.sql.Request(tx).query(sql);
    const expect = async (name, missing, failed) => {
      const actual = actions(await metrics(tx));
      assert.equal(actual.paidOrdersMissingReadyFiles, base.paidOrdersMissingReadyFiles + missing, name+' missing');
      assert.equal(actual.failedPrintFiles, base.failedPrintFiles + failed, name+' failed');
    };
    const item = ids.order_item_id, order = ids.order_id, file = ids.ready_file_id;
    await expect('SP7 file thiết kế ready, chưa có QR',1,0);
    for (const status of ['processing','failed','pending']) {
      await run(`UPDATE order_items SET print_file_status='${status}' WHERE order_item_id=${item}`);
      await expect('SP7 '+status,1,status==='failed'?1:0);
    }
    await run(`UPDATE order_items SET print_file_status='ready',print_file_id=${file} WHERE order_item_id=${item}`);
    await expect('SP7 thành phẩm hợp lệ',0,0);
    await run(`UPDATE files SET user_id=${ids.other_id} WHERE file_id=${file}`);
    await expect('SP7 file sai chủ',1,0);
    await run(`UPDATE files SET user_id=${ids.owner_id},purpose='preview' WHERE file_id=${file}`);
    await expect('SP7 sai purpose',1,0);
    await run(`UPDATE files SET purpose='print',status='pending' WHERE file_id=${file}`);
    await expect('SP7 file chưa ready',1,0);
    await run(`UPDATE files SET status='ready',deleted_at=SYSUTCDATETIME() WHERE file_id=${file}`);
    await expect('SP7 file đã xóa',1,0);
    await run(`UPDATE files SET deleted_at=NULL WHERE file_id=${file}; UPDATE order_items SET print_file_status='failed',print_file_id=${ids.failed_file_id} WHERE order_item_id=${item}`);
    await expect('SP7 lỗi cả hai nguồn chỉ một dòng',1,1);
    await run(`UPDATE files SET deleted_at=SYSUTCDATETIME() WHERE file_id=${ids.failed_file_id}`);
    await expect('SP7 lỗi trạng thái vẫn được ghi nhận khi file bị xóa',1,1);
    await run(`UPDATE order_items SET print_file_status='ready',print_file_id=${ids.failed_file_id} WHERE order_item_id=${item}`);
    await expect('Chỉ file lỗi đã xóa thì không đếm lỗi',1,0);
    await run(`UPDATE order_items SET print_file_status='failed',print_file_id=NULL WHERE order_item_id=${item};
      INSERT order_items(order_id,product_id,product_name_snapshot,spec_snapshot,options_snapshot,unit_price,surcharge_per_unit,quantity,line_total,design_id,version_id,memory_id,print_file_status)
      SELECT order_id,product_id,product_name_snapshot,spec_snapshot,options_snapshot,unit_price,surcharge_per_unit,quantity,line_total,design_id,version_id,memory_id,'failed' FROM order_items WHERE order_item_id=${item}`);
    await expect('Một đơn hai dòng thiếu/lỗi: một đơn, hai dòng',1,2);
    await run(`UPDATE orders SET order_status='cancelled' WHERE order_id=${order}`);
    await expect('Đơn hủy',0,0);
    await run(`UPDATE orders SET order_status='approved',payment_status='unpaid' WHERE order_id=${order}`);
    await expect('Đơn chưa thanh toán',0,0);
    const ownerColumn=(await run("SELECT COL_LENGTH('dbo.design_versions','user_id') AS size")).recordset[0].size !== null;
    // Kiểm tra dòng đơn vẫn giữ phiên bản đã mua khi có bản nháp hoặc phiên bản mới hơn.
    const purchased=(await run("SELECT i.design_id,i.version_id FROM order_items i JOIN orders o ON o.order_id=i.order_id WHERE o.order_code='DASH-GD3-F'")).recordset[0];
    await run(`UPDATE design_versions SET print_file_id=${file} WHERE version_id=${purchased.version_id};
      INSERT design_versions(design_id,version_no,template_id,physical_size,canvas_config_json,print_file_id${ownerColumn?",user_id":""})
      SELECT design_id,version_no+1,template_id,physical_size,N'{}',${ids.failed_file_id}${ownerColumn?",user_id":""} FROM design_versions WHERE version_id=${purchased.version_id}`);
    await expect('SP3 dùng bản đã mua ready dù bản mới lỗi',-1,0);
    await run(`UPDATE files SET deleted_at=NULL WHERE file_id=${ids.failed_file_id}; UPDATE design_versions SET print_file_id=${ids.failed_file_id} WHERE version_id=${purchased.version_id}`);
    await expect('SP3 bản đã mua lỗi',0,1);
    await run(`UPDATE design_versions SET print_file_id=NULL WHERE version_id=${purchased.version_id}`);
    // Bộ dữ liệu thử ban đầu có một SP8 đã thanh toán nhưng thiếu file của cả hai thành phần.
    const combo = (await run("SELECT i.order_item_id FROM order_items i JOIN orders o ON o.order_id=i.order_id WHERE o.order_code='DASH-GD3-C'")).recordset[0].order_item_id;
    await run(`UPDATE v SET print_file_id=${file} FROM design_versions v JOIN order_item_components c ON c.design_id=v.design_id AND c.version_id=v.version_id WHERE c.order_item_id=${combo} AND c.component_no=1`);
    await expect('SP8 thiếu thành phần thứ hai',0,0);
    await run(`UPDATE v SET print_file_id=${file} FROM design_versions v JOIN order_item_components c ON c.design_id=v.design_id AND c.version_id=v.version_id WHERE c.order_item_id=${combo} AND c.component_no=2`);
    await expect('SP8 đủ hai thành phần',-1,0);
    await run(`UPDATE files SET deleted_at=NULL WHERE file_id=${ids.failed_file_id}; UPDATE v SET print_file_id=${ids.failed_file_id} FROM design_versions v JOIN order_item_components c ON c.design_id=v.design_id AND c.version_id=v.version_id WHERE c.order_item_id=${combo}`);
    await expect('SP8 hai file lỗi: một dòng',0,1);
  } finally { await tx.rollback(); }
});

test('Cùng fixture SP7 failed: SQL → API thật → DOM Dashboard, giữ link quản lý thành phẩm', async t => {
  t.after(() => db.closePool());
  const pool = await localPool();
  let ids;
  const tx = new db.sql.Transaction(pool);
  await tx.begin();
  try {
    ids = (await new db.sql.Request(tx).query(setupSql)).recordset[0];
    await new db.sql.Request(tx).query(`UPDATE order_items SET print_file_status='failed' WHERE order_item_id=${ids.order_item_id}`);
    await tx.commit();
  } catch (error) { await tx.rollback(); throw error; }
  try {
    const expected = actions(await metrics(pool));
    const sessions = require('../src/services/auth/session-manager');
    // Chỉ giả lập xác thực; model, service, controller và SQL đều chạy thật.
    t.mock.method(sessions,'resolve',async () => ({user:{id:ids.owner_id,role:'admin'}}));
    process.env.APP_BASE_URL='http://127.0.0.1:3139';
    process.env.NODE_ENV='test';
    const server = require('../src/app').createApp({serveFrontend:false}).listen(0,'127.0.0.1');
    t.after(() => new Promise(resolve => server.close(resolve)));
    await once(server,'listening');
    const base=`http://127.0.0.1:${server.address().port}`;
    const realFetch=globalThis.fetch;
    const headers={Cookie:`memoria_session_dev=${'A'.repeat(43)}`};
    const response=await realFetch(`${base}/api/admin/dashboard?from=${filters.from}&to=${filters.to}`,{headers});
    assert.equal(response.status,200);
    const body=await response.json();
    for (const key of Object.keys(expected)) assert.equal(body.data.actionItems.find(row=>row.key===key).count,expected[key]);
    assert.equal(body.data.orderStatuses.find(row=>row.status==='approved').label,'Chờ sản xuất');
    const {JSDOM}=require('jsdom');
    const dom=new JSDOM('<section data-admin-panel="dashboard"><div id="admin-dashboard-content"></div></section>',{url:base+'/admin.html#dashboard'});
    t.after(()=>dom.window.close());
    dom.window.matchMedia=()=>({matches:true});
    let uiData;
    t.mock.method(globalThis,'fetch',async url=>{
      const parsed=new URL(url,base);
      const result=await realFetch(parsed,{headers});
      uiData=(await result.clone().json()).data;
      return result;
    });
    const {loadAdminDashboard}=await import(pathToFileURL(path.resolve(__dirname,'../../js/admin/dashboard.js')).href);
    loadAdminDashboard(dom.window.document);
    const deadline=Date.now()+10000;
    while (!dom.window.document.querySelector('[data-action-key="failedPrintFiles"]') && Date.now()<deadline) await new Promise(r=>setTimeout(r,20));
    const form=dom.window.document.querySelector('form');
    form.elements.from.value=filters.from; form.elements.to.value=filters.to;
    form.dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));
    const filteredDeadline=Date.now()+10000;
    while ((uiData?.filter.from!==filters.from || dom.window.document.querySelector('[data-dashboard-results]').hidden) && Date.now()<filteredDeadline) await new Promise(r=>setTimeout(r,20));
    assert.equal(uiData.filter.from,filters.from);
    assert.equal(uiData.filter.to,filters.to);
    const action=dom.window.document.querySelector('[data-action-key="failedPrintFiles"]');
    assert.ok(action,dom.window.document.body.textContent);
    assert.match(action.textContent,/Dòng đơn có thành phẩm lỗi/);
    assert.equal(action.getAttribute('href'),'#print');
    assert.equal(Number(action.querySelector('.admin-dashboard-action-count').textContent),expected.failedPrintFiles);
    assert.match(dom.window.document.querySelector('[data-status="approved"]').textContent,/Chờ sản xuất/);
    assert.equal(uiData.actionItems.find(row=>row.key==='paidOrdersMissingReadyFiles').count,expected.paidOrdersMissingReadyFiles);
    console.log('SQL/API/UI matched:',JSON.stringify(expected));
  } finally {
    const cleanup=new db.sql.Transaction(pool); await cleanup.begin();
    try {
      await new db.sql.Request(cleanup).query(`DELETE order_items WHERE order_id=${ids.order_id}; DELETE orders WHERE order_id=${ids.order_id}; DELETE memories WHERE memory_id=${ids.memory_id}; DELETE design_versions WHERE design_id=${ids.design_id}; DELETE designs WHERE design_id=${ids.design_id}; DELETE files WHERE file_id IN (${ids.ready_file_id},${ids.failed_file_id},${ids.source_file_id});`);
      await cleanup.commit();
    } catch(error) { await cleanup.rollback(); throw error; }
  }
});
