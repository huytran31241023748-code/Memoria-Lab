// Đối chiếu seed với manifest, phiên bản mẫu và chế độ chỉ đọc; không thực thi seed lên database.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const sql = fs.readFileSync(path.join(root, 'backend/database/seed-studio-catalog-assets.sql'), 'utf8');
const manifest = require('../../assets/studio/manifest.json');

test('catalog seed contains exactly the 29 manifest assets and their existing files', () => {
  const rows = [...sql.matchAll(/\(N'([^']+)', N'([^']+)', N'([^']+)', N'([^']+)', N'([^']+)', N'([^']+)', N'([^']+)'\)/g)];
  assert.equal(rows.length, manifest.assets.length);
  for (const row of rows) {
    const asset = manifest.assets.find(item => item.code === row[1]);
    assert.ok(asset);
    assert.deepEqual(row.slice(2), [asset.type, asset.name, asset.path, asset.source, asset.license_source, asset.license_status]);
    assert.ok(fs.existsSync(path.join(root, asset.path)));
  }
});

test('template preview rollout matches manifest and the seven approved SQL config hashes', () => {
  const approval = fs.readFileSync(path.join(root, 'backend/database/migrations/028-studio-approved-template-versions.sql'), 'utf8');
  const rows = [...sql.matchAll(/\('(TPL-[^']+)', (\d+), '([^']+)', N'([^']+)', (0x[A-F0-9]{64})\)/g)];
  assert.equal(rows.length, manifest.templates.length);
  for (const [, code, version, size, preview, hash] of rows) {
    const item = manifest.templates.find(t => t.template_code === code && t.template_version === Number(version));
    assert.ok(item);
    assert.equal(size, item.physical_size);
    assert.equal(preview, item.preview_path);
    assert.ok(fs.existsSync(path.join(root, preview)));
    assert.ok(approval.includes(`('${code}', ${version}, ${hash})`));
  }
});

test('preview update fills only missing static previews of the exact approved version', () => {
  assert.match(sql, /UPDATE t SET preview_path = p\.preview_path/);
  assert.match(sql, /t\.template_code = p\.template_code AND t\.template_version = p\.template_version/);
  assert.match(sql, /t\.preview_file_id IS NULL/);
  assert.match(sql, /NULLIF\(LTRIM\(RTRIM\(t\.preview_path\)\), N''\) IS NULL/);
  assert.match(sql, /HASHBYTES\('SHA2_256', t\.config_json\) = p\.config_hash/);
  assert.doesNotMatch(sql, /UPDATE\s+(?:dbo\.)?(?:designs|design_versions|files|template_products)\b/i);
});

test('seed enables filtered-index SET options and identifies a NULL license source', () => {
  assert.match(sql, /SET QUOTED_IDENTIFIER ON/);
  assert.match(sql, /SET ANSI_NULLS ON/);
  assert.match(sql, /a\.license_source IS NULL OR a\.license_source <> c\.license_source/);
});

test('read-only mode skips both mutations and preserves missing or edited template diagnostics', () => {
  const write = sql.slice(sql.indexOf('IF @verify_only = 0'), sql.indexOf('-- Show actual IDs'));
  assert.match(write, /INSERT INTO dbo\.assets/);
  assert.match(write, /UPDATE t SET preview_path/);
  for (const value of ['missing_template', 'config_changed', 'uploaded_preview', 'preview_changed', 'missing_preview']) {
    assert.ok(sql.includes(`'${value}'`), value);
  }
  assert.match(sql, /@updated_previews AS updated_template_previews/);
});
