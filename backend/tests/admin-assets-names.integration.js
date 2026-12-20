// Hồi quy chỉ đọc trên cơ sở dữ liệu local dành riêng cho ca thử, không dùng database chung.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { getPool, closePool } = require('../src/config/database');

const expected = [
  ['TPL-CD-01', 1, 'Thiệp kỷ niệm'],
  ['TPL-FR-01', 1, 'Ảnh trong khung'],
  ['TPL-PS-02', 1, 'Photostrip chủ đề 1×4'],
  ['TPL-QR-01', 1, 'Photostrip kèm vùng QR'],
  ['TPL-SB-01', 2, 'Scrapbook A5 — 3 ảnh'],
];

test('local SQL and real catalog API preserve the five Vietnamese template names', async t => {
  t.after(closePool);
  const pool = await getPool();
  const identity = (await pool.request().query("SELECT DB_NAME() db, @@SERVERNAME server_name")).recordset[0];
  assert.equal(identity.db, 'MemoriaLab_CuongGD3_AdminAssets');
  assert.equal(identity.server_name, 'PhuCuong\\SQLEXPRESS02');
  const rows = (await pool.request().query('SELECT template_code,template_version,name FROM dbo.templates')).recordset;
  for (const [code, version, name] of expected) {
    assert.equal(rows.find(r => r.template_code === code && r.template_version === version)?.name, name);
  }
  const response = await fetch('http://127.0.0.1:3114/api/assets?page_size=50');
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /application\/json.*charset=utf-8/i);
  const { data } = await response.json();
  for (const [code, version, name] of expected) {
    assert.equal(data.items.find(r => r.code === code && r.template_version === version)?.name, name);
    const search = await fetch(`http://127.0.0.1:3114/api/assets?search=${encodeURIComponent(name)}`);
    assert.equal(search.status, 200);
    assert.ok((await search.json()).data.items.some(r => r.code === code && r.name === name));
  }
});
