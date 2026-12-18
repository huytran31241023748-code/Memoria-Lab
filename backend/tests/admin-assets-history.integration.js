// Test SQL local chạy riêng; mọi ghi dữ liệu thử đều rollback, không tạo tệp hay object R2.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { getPool, closePool, sql } = require('../src/config/database');
const db = require('../src/models/payments/db-session.model');
const versions = require('../src/models/designs/version.model');
const assets = require('../src/models/assets/asset.model');

test('local SQL records legacy/custom sticker references and protects their files inside a rollback transaction', async t => {
  t.after(closePool);
  const pool = await getPool();
  const identity = (await pool.request().query(`SELECT DB_NAME() db,@@SERVERNAME server_name,
    CONVERT(INT,SERVERPROPERTY('EngineEdition')) edition`)).recordset[0];
  assert.equal(identity.db, 'MemoriaLab_CuongGD3_AdminAssets');
  assert.equal(identity.server_name, 'PhuCuong\\SQLEXPRESS02');
  assert.equal(identity.edition, 4);
  const transaction = new sql.Transaction(pool);
  const code = `STK_QA_${randomUUID().replaceAll('-', '')}`;
  let designId;
  await transaction.begin();
  try {
    const fixtures = await new sql.Request(transaction)
      .input('code', sql.VarChar(64), code)
      .query(`
        DECLARE @user_id INT=(SELECT TOP(1) user_id FROM dbo.users WHERE status='active' AND role='customer' ORDER BY user_id);
        IF @user_id IS NULL THROW 51830, 'LOCAL_TEST_USER_REQUIRED', 1;
        INSERT dbo.designs(user_id,product_id) OUTPUT INSERTED.design_id, INSERTED.user_id VALUES(@user_id,1);
        INSERT dbo.assets(code,type,name,file_id,public_path,source_url,license_source,license_status,is_active)
          OUTPUT INSERTED.asset_id
          SELECT @code,'sticker',N'QA rollback',NULL,public_path,source_url,license_source,'confirmed',1
          FROM dbo.assets WHERE code='stk_heart_pink' AND public_path IS NOT NULL;
        SELECT template_id FROM dbo.templates WHERE template_code='TPL-PS-01' AND template_version=1;
        SELECT asset_id FROM dbo.assets WHERE code='stk_heart_pink' AND is_active=1 AND license_status='confirmed';
      `);
    designId = fixtures.recordsets[0][0].design_id;
    const assetId = fixtures.recordsets[1][0].asset_id;
    const templateId = fixtures.recordsets[2][0].template_id;
    const heartId = fixtures.recordsets[3][0]?.asset_id;
    assert.ok(heartId, 'Confirmed seed heart sticker is required');
    const config = JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname,
      '../../assets/studio/templates/ps-01.json'), 'utf8'));
    config.text_layers = [{ content: '[[sticker:heart-pink]]' }, { content: `[[sticker:${code}]]` }];
    const canvasConfigJson = JSON.stringify(config);
    const version = await versions.insertVersion({ designId, userId: fixtures.recordsets[0][0].user_id, versionNo: 1, templateId,
      physicalSize: '5x15', canvasConfigJson, previewFileId: null, printFileId: null }, transaction);
    const linked = await new sql.Request(transaction).input('id', sql.Int, version.version_id)
      .query('SELECT asset_id FROM dbo.design_version_assets WHERE version_id=@id ORDER BY asset_id; SELECT canvas_config_json FROM dbo.design_versions WHERE version_id=@id;');
    assert.deepEqual(linked.recordsets[0].map(r => r.asset_id), [heartId, assetId].sort((a,b) => a-b));
    assert.equal(linked.recordsets[1][0].canvas_config_json, canvasConfigJson);
    // Dùng lại transaction thật để model chỉ ghi trong phạm vi dữ liệu thử sẽ rollback.
    t.mock.method(db, 'runInTransaction', async (_, work) => work(transaction));
    const old = await assets.detail('asset', assetId, transaction);
    assert.equal(old.in_history, true);
    const input = { kind: 'asset', id: assetId, code, type: 'sticker', name: 'QA renamed',
      expectedUpdatedAt: old.updated_at, fileId: 2147483647, products: [], isActive: false,
      sourceUrl: 'https://example.test', licenseSource: 'QA', licenseStatus: 'confirmed' };
    assert.equal((await assets.write(input)).fileInHistory, true);
    assert.equal((await assets.detail('asset', assetId, transaction)).file_id, null);
    assert.equal((await assets.write({ ...input, fileId: null })).id, assetId);
    const after = await assets.detail('asset', assetId, transaction);
    assert.equal(after.name, 'QA renamed');
    assert.equal(after.file_id, null);
    assert.equal(after.in_history, true);
  } finally {
    await transaction.rollback();
  }
  const remaining = await pool.request().input('code', sql.VarChar(64), code).input('id', sql.Int, designId)
    .query('SELECT COUNT(*) n FROM dbo.assets WHERE code=@code; SELECT COUNT(*) n FROM dbo.designs WHERE design_id=@id;');
  assert.equal(remaining.recordsets[0][0].n, 0);
  assert.equal(remaining.recordsets[1][0].n, 0);
});
