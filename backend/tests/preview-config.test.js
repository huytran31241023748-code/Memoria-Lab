const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readConfig } = require('../src/config/env');
const base = { SQL_SERVER: 'shared.example', SQL_DATABASE: 'MemoriaLab_Dev', SQL_USER: 'main_app', SQL_PASSWORD: 'main-test-value' };
const preview = { ...base, IS_PULL_REQUEST: 'true', PREVIEW_SQL_SERVER: 'test.example', PREVIEW_SQL_DATABASE: 'MemoriaLab_Preview', PREVIEW_SQL_USER: 'preview_app', PREVIEW_SQL_PASSWORD: 'preview-test-value' };
test('local và dịch vụ chính giữ nguyên cấu hình dù có biến preview', () => {
  for (const value of [undefined, 'false']) {
    const config = readConfig({ ...preview, IS_PULL_REQUEST: value });
    assert.equal(config.database.database, base.SQL_DATABASE);
    assert.equal(config.database.user, base.SQL_USER);
  }
});
test('Render Preview chọn đầy đủ kết nối riêng và không sửa object gốc', () => {
  const input = { ...preview };
  const config = readConfig(input);
  assert.equal(config.database.server, preview.PREVIEW_SQL_SERVER);
  assert.equal(config.database.database, preview.PREVIEW_SQL_DATABASE);
  assert.equal(config.database.user, preview.PREVIEW_SQL_USER);
  assert.equal(config.database.password, preview.PREVIEW_SQL_PASSWORD);
  assert.equal(config.database.options.encrypt, true);
  assert.equal(config.database.options.trustServerCertificate, false);
  assert.equal(input.SQL_DATABASE, base.SQL_DATABASE);
});
test('thiếu từng biến preview đều bị chặn, không fallback sang kết nối chính', () => {
  for (const key of ['SERVER', 'DATABASE', 'USER', 'PASSWORD']) {
    for (const value of [undefined, '', '  ']) {
      assert.throws(() => readConfig({ ...preview, [`PREVIEW_SQL_${key}`]: value }), /thiếu cấu hình/);
    }
  }
});
test('từ chối database chung hoặc tài khoản chính kể cả khác hoa thường', () => {
  assert.throws(() => readConfig({ ...preview, PREVIEW_SQL_DATABASE: ' memorialab_DEV ' }), /database thử riêng/);
  assert.throws(() => readConfig({ ...preview, SQL_DATABASE: 'OtherMain', PREVIEW_SQL_DATABASE: 'othermain' }), /database thử riêng/);
  assert.throws(() => readConfig({ ...preview, PREVIEW_SQL_USER: ' MAIN_APP ' }), /tài khoản SQL thử riêng/);
});
test('không kế thừa cấu hình TLS/cổng chính; từ chối preview TLS không an toàn', () => {
  const config = readConfig({ ...preview, SQL_PORT: '1555', SQL_ENCRYPT: 'false', SQL_TRUST_SERVER_CERTIFICATE: 'true' });
  assert.equal(config.database.port, 1433);
  assert.equal(config.database.options.encrypt, true);
  assert.equal(config.database.options.trustServerCertificate, false);
  for (const values of [{ PREVIEW_SQL_ENCRYPT: 'false' }, { PREVIEW_SQL_TRUST_SERVER_CERTIFICATE: 'true' }, { PREVIEW_SQL_PORT: 'oops' }]) {
    assert.throws(() => readConfig({ ...preview, ...values }));
  }
});
