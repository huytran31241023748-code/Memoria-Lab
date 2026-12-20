const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '../..');

// Đọc các file SQL phục vụ kiểm thử cấu trúc và dữ liệu khởi tạo.
const read = name => fs.readFileSync(path.join(root, 'backend/database', name), 'utf8');
const schema = read('create-tables.sql');
const seed = read('seed.sql');
const verify = read('verify-schema.sql');

// Kiểm tra migration thanh toán và vận chuyển được tích hợp nguyên vẹn vào schema.
test('SQL baseline: bảo toàn migration thanh toán/vận chuyển đã bàn giao', () => {
  const literal = /EXEC sys\.sp_executesql N'((?:[^']|'')*)';/g.exec(schema);
  assert.ok(literal, 'Có batch module kế thừa');
  assert.equal(literal[1].replace(/''/g, "'"), read('migrations/001-shipping-payments-schema.sql'));
});

// Kiểm tra số lượng bảng, các bảng nghiệp vụ chính và quan hệ khóa ngoại.
test('SQL baseline: đủ 46 bảng, có bảng cha cho voucher/tài nguyên và metadata đối chiếu', () => {
  const names = new Set([...schema.matchAll(/CREATE TABLE dbo\.(\w+)/g)].map(m => m[1]));
  assert.equal(names.size, 46);
  for (const name of ['users', 'orders', 'products', 'files', 'templates', 'template_products', 'assets', 'design_versions', 'design_version_assets', 'vouchers', 'voucher_products', 'voucher_redemptions']) {
    assert.ok(names.has(name), name);
    assert.ok(verify.includes(`N'${name}'`), `Có metadata ${name}`);
  }
  assert.match(schema, /FOREIGN KEY \(design_id,version_id\) REFERENCES dbo\.design_versions \(design_id,version_id\)/);
  assert.match(schema, /UNIQUE \(design_id,version_id\)/);
});

// Đảm bảo script khởi tạo không xóa dữ liệu hoặc ghi đè cấu trúc đang tồn tại.
test('SQL baseline: không xóa DB/bảng/dữ liệu, không tự ghi đè cấu trúc đang dùng', () => {
  const uncommented = schema.replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(uncommented, /\b(?:DROP|TRUNCATE)\s+(?:DATABASE|TABLE)\b|\bDELETE\s+FROM\b/i);
  assert.match(schema, /THROW 51505/);
  assert.match(schema, /MemoriaLabBaseline/);
  assert.match(schema, /IF XACT_STATE\(\)<>0 ROLLBACK TRANSACTION/);
  assert.doesNotMatch(uncommented, /ON DELETE CASCADE|NOCHECK/i);
});

// Đối chiếu dữ liệu sản phẩm seed với nguồn sản phẩm và kiểm tra quy tắc QR.
test('SQL seed: giữ tám ID/giá từ nguồn sản phẩm và chỉ SP7 có QR', () => {
  const window = {};
  vm.runInNewContext(fs.readFileSync(path.join(root, 'js/products.js'), 'utf8'), { window });
  for (const product of window.products) {
    assert.ok(seed.includes(`(${product.id},N'${product.category}',N'${product.name.replace(/'/g, "''")}',${product.price},`), product.name);
  }
  assert.match(seed, /N'CARD_ENVELOPE_KRAFT',N'Thêm phong bì giấy kraft',5000/);
  assert.match(seed, /N'COMBO_GIFTBOX_KRAFT',N'Thêm hộp giấy kraft',20000/);
  assert.match(schema, /has_qr=0 OR product_id=7/);
  assert.match(schema, /quantity>0/);
  assert.doesNotMatch(schema, /quantity BETWEEN 1 AND 10/);
});

// Kiểm tra dữ liệu voucher và địa chỉ seed, đồng thời ngăn tạo dữ liệu người dùng giả.
test('SQL seed: voucher đã chốt, chặn ghi đè, không tạo mật khẩu/đơn/file giả', () => {
  assert.match(seed, /N'MEMORIA10',N'percent',10,200000,50000/);
  assert.match(seed, /N'MEMORIA20K',N'fixed',20000,250000,NULL/);
  assert.match(seed, /EXCEPT SELECT/);
  assert.match(seed, /ROLLBACK TRANSACTION/);
  assert.doesNotMatch(seed, /INSERT INTO dbo\.(?:users|orders|files|designs|payment_attempts)\b/i);
  assert.doesNotMatch(seed, /\b(?:UPDATE|DELETE|MERGE)\s+dbo\./i);
  assert.match(seed, /N'Z3',N'demo-v1',40000,300000,NULL,N'draft'/);
  assert.match(seed, /N'68',N'Lâm Đồng',N'Z3'/);
  assert.match(seed, /N'79',N'TP\. Hồ Chí Minh',N'Z1'/);
});

// Đảm bảo script xác minh chỉ đọc và kiểm tra đầy đủ metadata, khóa và ràng buộc.
test('SQL verifier: kiểm tra kiểu/NULL/IDENTITY, khóa ngoại và CHECK đã bật/trusted', () => {
  for (const marker of ['c.max_length', 'c.precision', 'c.scale', 'c.is_nullable', 'c.is_identity', 'sys.foreign_keys', 'sys.check_constraints', 'is_not_trusted', 'is_disabled']) assert.ok(verify.includes(marker), marker);
  assert.doesNotMatch(verify, /\b(?:CREATE|ALTER|DROP|TRUNCATE)\s+(?:TABLE|DATABASE)\b/i);
});

// Kiểm tra cột updated_at của bảng orders khớp với metadata trong script xác minh.

 test('SQL baseline: đơn có updated_at theo bảng dữ liệu nhóm', () => {
  const orders = /CREATE TABLE dbo\.orders \(([\s\S]*?)\n\);/.exec(schema);
  assert.ok(orders);
  assert.match(orders[1], /updated_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME\(\)/);
  assert.ok(verify.includes("(N'orders',N'updated_at',N'datetime2',-2,-2,7,0,0)"));
});
