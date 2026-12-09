const { test } = require('node:test');
const assert = require('node:assert/strict');
const { databaseDiagnostic, readiness } = require('../src/services/health.service');

test('SQL diagnostics giữ mã firewall lồng trong ELOGIN và bỏ secret', () => {
  const error = Object.assign(new Error('password=private; SELECT secret'), {
    code: 'ELOGIN', originalError: { info: { number: 40615, message: 'private IP/password' } },
    config: { password: 'private' },
  });
  assert.deepEqual(databaseDiagnostic(error), {
    event: 'SQL_READINESS_FAILED', category: 'azure_network_access', codes: ['ELOGIN'], sqlNumbers: [40615],
  });
  assert.doesNotMatch(JSON.stringify(databaseDiagnostic(error)), /password|private|SELECT/);
});
test('SQL diagnostics phân biệt môi trường, timeout, login và database đang khôi phục', () => {
  for (const [error, category] of [
    [{ code: 'DB_NOT_CONFIGURED' }, 'missing_environment'],
    [{ code: 'INVALID_CONFIG' }, 'invalid_environment'],
    [{ code: 'ETIMEOUT' }, 'connection_timeout'],
    [{ number: 18456 }, 'login_or_database_access'],
    [{ number: 40613 }, 'database_unavailable'],
    [{ code: 'password=secret', number: 'secret' }, 'unknown'],
    [null, 'unknown'],
  ]) assert.equal(databaseDiagnostic(error).category, category);
});
test('readiness ghi một log an toàn cùng requestId nhưng phản hồi vẫn chung', async () => {
  const original = console.error;
  const logs = [];
  console.error = line => logs.push(line);
  try {
    const id = 'f6f6da6c-d42e-453d-9676-9f78be7ea789';
    await assert.rejects(readiness(async () => { throw Object.assign(new Error('password=private'), { code: 'ETIMEOUT' }); }, id),
      e => e.code === 'DB_UNAVAILABLE' && !e.message.includes('private'));
    assert.equal(logs.length, 1);
    assert.equal(JSON.parse(logs[0]).requestId, id);
    assert.equal(JSON.parse(logs[0]).category, 'connection_timeout');
    assert.doesNotMatch(logs[0], /password|private/);
    logs.length = 0;
    assert.equal((await readiness(async () => {})).database, 'connected');
    assert.equal(logs.length, 0);
  } finally { console.error = original; }
});
