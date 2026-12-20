// Kiểm tra bộ nạp SQL giữ nguyên tiếng Việt UTF-8 và từ chối đầu vào dùng mã hóa cũ.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { readUtf8Sql } = require('../scripts/repair-admin-assets-names-local');

test('SQL file loader preserves UTF-8 Vietnamese literals and rejects legacy encoded input', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'assets-encoding-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'names.sql');
  const query = "SELECT N'Photostrip chủ đề 1×4', N'Scrapbook A5 — 3 ảnh', N'Ảnh trong khung', N'Thiệp kỷ niệm';";
  for (const bom of ['', '\uFEFF']) {
    fs.writeFileSync(file, bom + query, 'utf8');
    assert.equal(readUtf8Sql(file), query);
  }
  fs.writeFileSync(file, Buffer.from([0x53, 0x45, 0x4c, 0x45, 0x43, 0x54, 0x20, 0xe8]));
  assert.throws(() => readUtf8Sql(file), TypeError);
});
