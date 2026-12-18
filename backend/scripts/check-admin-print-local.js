// Kiểm tra HTTP/SQL/R2 thật với bộ dữ liệu QA được tạo riêng; không phải tự động hóa trình duyệt.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { createHash, randomBytes } = require('node:crypto');
const { hashPassword } = require('../src/utils/auth/password');
const { imageSize } = require('image-size');
const { verifyLocal, fixturePath } = require('./seed-admin-print-local');
const { closePool, sql } = require('../src/config/database');
const { readSessionCookieConfig } = require('../src/utils/auth/session-cookie');
const storage = require('../src/services/uploads/r2-storage.service');

async function main() {
  const pool = await verifyLocal();
  const fixture = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));
  assert.match(fixture.prefix, /^QA-PRINT-[a-f0-9]{8}$/);
  if (process.argv.includes('--retry')) for (const role of ['admin', 'customer']) {
    const account = fixture.accounts[role];
    assert.match(account.email, new RegExp(`^qa-print-${role}-[a-f0-9]{8}@example\\.test$`));
    if (account.password.length > 16) {
      account.password = `Aa1!${randomBytes(6).toString('hex')}`;
      const hash = await hashPassword(account.password);
      await pool.request().input('id', sql.Int, account.id).input('email', sql.VarChar(254), account.email).input('hash', sql.VarChar(255), hash)
        .query("UPDATE dbo.users SET password_hash=@hash,updated_at=SYSUTCDATETIME() WHERE user_id=@id AND email=@email AND display_name=N'QA Print Local';");
      fs.writeFileSync(fixturePath, JSON.stringify(fixture, null, 2), { mode: 0o600 });
    }
    await pool.request().input('id', sql.Int, account.id).input('email', sql.VarChar(254), account.email)
      .query("UPDATE dbo.users SET status='active',updated_at=SYSUTCDATETIME() WHERE user_id=@id AND email=@email AND display_name=N'QA Print Local';");
  }
  const base = 'http://127.0.0.1:3114', origin = readSessionCookieConfig().origin;
  const sessions = [], checks = [];
  async function login(role) {
    const credentials = fixture.accounts[role];
    assert.match(credentials.email, new RegExp(`^qa-print-${role}-[a-f0-9]{8}@example\\.test$`));
    const response = await fetch(base + '/api/auth/login', { method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin },
      body: JSON.stringify({ email: credentials.email, password: credentials.password }) });
    if (response.status !== 200) {
      const payload = await response.json().catch(() => null);
      console.log(JSON.stringify({ loginRole: role, status: response.status, errorCode: payload?.error?.code || 'LOGIN_HTTP_ERROR' }));
    }
    assert.equal(response.status, 200, 'QA login must succeed through the real auth route');
    const cookie = response.headers.getSetCookie()[0]?.split(';')[0]; assert.ok(cookie);
    sessions.push(cookie); return cookie;
  }
  const request = (url, cookie) => fetch(base + url, { headers: cookie ? { Cookie: cookie } : {}, cache: 'no-store' });
  const select = (job, component, suffix = '') => `/api/admin/orders/${job.orderId}/print${suffix}?item_id=${job.itemId}${component ? `&component_no=${component}` : ''}`;
  async function download(url, cookie, assetName) {
    const response = await request(url, cookie);
    assert.equal(response.status, 200); assert.equal(response.headers.get('content-type'), 'image/png');
    assert.match(response.headers.get('content-disposition'), /\.png/);
    const buffer = Buffer.from(await response.arrayBuffer()), info = imageSize(buffer), asset = fixture.assets[assetName];
    assert.equal(createHash('sha256').update(buffer).digest('hex'), asset.sha256);
    assert.equal(info.width, asset.width); assert.equal(info.height, asset.height); assert.equal(buffer.length, asset.bytes);
    return { bytes: buffer.length, width: info.width, height: info.height, sha256: asset.sha256 };
  }
  try {
    const ready = fixture.jobs.find(j => j.tag === 'READY');
    assert.equal((await request('/api/admin/print-jobs')).status, 401);
    assert.equal((await request(select(ready))).status, 401);
    checks.push({ check: 'Guest workspace/legacy print denied; not a print-files endpoint test', status: 401 });
    const customer = await login('customer');
    for (const url of ['/api/admin/print-jobs', select(ready), select(ready, null, '/preview')]) assert.equal((await request(url, customer)).status, 403);
    checks.push({ check: 'Real Customer session denied list/legacy print/preview', status: 403 });
    const admin = await login('admin');
    const response = await request('/api/admin/print-jobs?q=' + encodeURIComponent(fixture.prefix), admin);
    assert.equal(response.status, 200); const list = (await response.json()).data;
    assert.equal(list.total, 8); assert.equal(list.items.length, 8);
    assert.ok(!JSON.stringify(list).includes('storage_key')); assert.ok(!JSON.stringify(list).includes('cloudflarestorage'));
    const detailResponse = await request(select(ready, null, '/detail'), admin); assert.equal(detailResponse.status, 200);
    const detail = (await detailResponse.json()).data;
    assert.equal(detail.version_id, ready.snapshot.versionId); assert.equal(detail.version_no, 1);
    assert.equal(detail.history.length, 1); assert.equal(detail.can_start_production, false); assert.equal(detail.can_retry_file, false);
    assert.equal(detail.download_eligible, true); assert.equal(detail.download_enabled, false);
    const upstream = await request(`/api/admin/orders/${ready.orderId}/print-files`, admin);
    assert.equal(upstream.status, 404, 'PR49 dependency is absent; never substitute legacy /print');
    checks.push({ check: 'PR49 print-files unavailable; real production download BLOCKED', status: 404, outcome: 'blocked' });
    const bought = await download(select(ready, null, '/preview'), admin, 'bought'); assert.notEqual(bought.sha256, fixture.assets.latest.sha256);
    await download(select(ready, null, '/preview'), admin, 'bought');
    checks.push({ check: 'Paid READY preview reads bought v1 PNG from R2, not latest v2 (not production download)', orderId: ready.orderId, itemId: ready.itemId, versionId: detail.version_id, ...bought });
    const combo = fixture.jobs.find(j => j.tag === 'SP8');
    assert.equal(list.items.filter(i => i.order_id === combo.orderId).length, 2);
    for (const component of combo.components) {
      const image = await download(select(combo, component.componentNo, '/preview'), admin, component.assetName);
      checks.push({ check: 'SP8 independent component preview PNG (download blocked by PR49)', orderId: combo.orderId, itemId: combo.itemId, componentNo: component.componentNo, versionId: component.versionId, ...image });
    }
    // Bằng chứng đọc kho file được tách khỏi việc tải qua API print-files có kiểm tra quyền.
    for (const assetName of ['bought', ...combo.components.map(component => component.assetName)]) {
      const asset = fixture.assets[assetName];
      const object = await storage.readObjectStream({ storageKey: asset.printKey, maxBytes: 20_971_520 });
      const chunks = []; for await (const chunk of object.body) chunks.push(Buffer.from(chunk));
      const buffer = Buffer.concat(chunks), info = imageSize(buffer);
      assert.equal(createHash('sha256').update(buffer).digest('hex'), asset.sha256);
      assert.equal(buffer.length, asset.bytes); assert.equal(info.width, asset.width); assert.equal(info.height, asset.height);
      checks.push({ check: 'Read-only test R2 print object exists; NOT authorized API download acceptance',
        asset: assetName, bytes: buffer.length, width: info.width, height: info.height, sha256: asset.sha256 });
    }
    assert.equal((await request(select(ready, 1, '/preview'), admin)).status, 404);
    assert.equal((await request(`/api/admin/orders/${ready.orderId}/print/preview?item_id=${combo.itemId}&component_no=1`, admin)).status, 404);
    assert.equal((await request(`/api/admin/orders/${ready.orderId}/print/preview`, admin)).status, 400);
    checks.push({ check: 'Wrong order/item/component and ambiguous selection denied', statuses: [404,404,400] });
    for (const [tag, code] of [['UNPAID', 'PRINT_PAYMENT_REQUIRED'], ['CANCELLED', 'PRINT_ORDER_CANCELLED'], ['SP7', 'PRINT_QR_NOT_READY'], ['NOFILE', 'PRINT_FILE_NOT_READY']]) {
      const job = fixture.jobs.find(j => j.tag === tag);
      const blockedDetail = (await (await request(select(job, null, '/detail'), admin)).json()).data;
      assert.equal(blockedDetail.download_error, code); assert.equal(blockedDetail.download_eligible, false);
      const item = list.items.find(i => i.order_item_id === job.itemId); assert.equal(item.download_enabled, false); assert.ok(item.download_reason);
      if (tag === 'SP7') assert.equal(item.qr_linked, true);
      checks.push({ check: `${tag} locked`, orderId: job.orderId, itemId: job.itemId, outcome: 'locked workspace metadata', code });
    }
    const empty = await request('/api/admin/print-jobs?q=QA-NO-SUCH-PRINT-JOB', admin); assert.equal((await empty.json()).data.total, 0);
  } finally {
    for (const cookie of sessions) {
      const logout = await fetch(base + '/api/auth/logout', { method: 'POST', headers: { Cookie: cookie, Origin: origin, 'Content-Type': 'application/json' }, body: '{}' });
      assert.equal(logout.status, 200, 'QA session must be logged out');
    }
    // Chỉ vô hiệu hóa hai tài khoản QA dùng tạm, không đụng tới tài khoản Admin thật của người dùng.
    for (const role of ['admin', 'customer']) {
      const account = fixture.accounts[role];
      await pool.request().input('id', sql.Int, account.id).input('email', sql.VarChar(254), account.email)
        .query("UPDATE dbo.users SET status='locked',updated_at=SYSUTCDATETIME() WHERE user_id=@id AND email=@email AND display_name=N'QA Print Local';");
    }
  }
  const report = { base_commit: '4c3f9c9', review_date: '2026-12-13', environment: 'SQL Server Assets local + HTTP 3114 + test R2 previews; print-files missing',
    fixturePrefix: fixture.prefix, syntheticPaidState: true, realPayments: false, browserTested: false, checks,
    qaSessionsLoggedOut: true, qaAccountsLocked: true, objectsKeptForUserUiTest: 10,
    limitations: ['PR49 not integrated: actual production-file download is BLOCKED, preview is not download acceptance.', 'SP7 PNG does not contain QR; positive QR-on-downloaded-PNG test NOT PASSED.', 'No production-state transition or file-regeneration API available.', 'UI acceptance pending user.'] };
  const output = path.resolve(__dirname, '../../docs/kiem-thu/bang-chung/admin-print/review-2026-12-13.json');
  fs.mkdirSync(path.dirname(output), { recursive: true }); fs.writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ evidence: 'docs/kiem-thu/bang-chung/admin-print/review-2026-12-13.json', checks: checks.length,
    workspaceChecksPassed: true, productionDownload: 'blocked by missing PR49 endpoint', qaSessionsLoggedOut: true, qaAccountsLocked: true }));
}
main().catch(error => { console.error(JSON.stringify({ check: 'ADMIN_PRINT_LOCAL_FAILED', code: error.code || 'LOCAL_CHECK_ERROR', type: error.name || 'Error', location: error.stack?.split('\n').filter(line => line.trim().startsWith('at ')).slice(0, 2) })); process.exitCode = 1; }).finally(closePool);
