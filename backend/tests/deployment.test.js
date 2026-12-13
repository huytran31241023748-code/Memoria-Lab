const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const express = require('express');
const { buildPublic } = require('../../scripts/build-public');
const root = path.resolve(__dirname, '../..');

test('build lấy cả trang mới, giữ đường dẫn và loại file nội bộ khỏi public', () => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'memoria-public-'));
  const write = (name, value) => {
    const file = path.join(fixture, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, value);
  };
  try {
    write('index.html', '<h1>Memoria</h1>');
    write('checkout.html', '<h1>Checkout mới</h1>');
    write('js/pages/checkout.js', 'export const ready = true;');
    write('js/vendor/KONVA-LICENSE.txt', 'MIT license fixture');
    write('css/checkout.css', 'body { color: black; }');
    write('assets/studio/config.json', '{"id":"template-test"}');
    write('assets/studio/font.woff2', 'font-fixture');
    write('.env', 'FAKE_SECRET=not-for-public');
    write('backend/.env', 'FAKE_SECRET=not-for-public');
    write('backend/src/server.js', 'server-source');
    write('backend/storage/private.png', 'private-fixture');
    write('docs/private.md', 'internal-guide');
    write('images/README.md', 'internal-guide');
    write('images/seed.sql', 'sql-fixture');
    write('images/.env', 'FAKE_SECRET=not-for-public');
    write('js/package.json', '{"private":true}');
    write('public/obsolete.js', 'old-build');

    buildPublic(fixture);
    for (const file of ['index.html', 'checkout.html', 'js/pages/checkout.js', 'js/vendor/KONVA-LICENSE.txt', 'css/checkout.css', 'assets/studio/config.json', 'assets/studio/font.woff2']) {
      assert.deepEqual(fs.readFileSync(path.join(fixture, 'public', file)), fs.readFileSync(path.join(fixture, file)), file);
    }
    for (const file of ['.env', 'backend', 'docs', 'images/README.md', 'images/seed.sql', 'images/.env', 'js/package.json', 'obsolete.js']) {
      assert.equal(fs.existsSync(path.join(fixture, 'public', file)), false, file);
    }
    write('checkout.html', '<h1>Checkout cập nhật</h1>');
    fs.rmSync(path.join(fixture, 'css/checkout.css'));
    buildPublic(fixture);
    assert.equal(fs.readFileSync(path.join(fixture, 'public/checkout.html'), 'utf8'), '<h1>Checkout cập nhật</h1>');
    assert.equal(fs.existsSync(path.join(fixture, 'public/css/checkout.css')), false);
    assert.equal(fs.readFileSync(path.join(fixture, 'backend/src/server.js'), 'utf8'), 'server-source');
  } finally {
    fs.rmSync(fixture, { recursive: true, force: true });
  }
});

test('build từ chối symlink trỏ ra ngoài vùng tài nguyên công khai', (t) => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'memoria-link-'));
  try {
    fs.writeFileSync(path.join(fixture, 'index.html'), '<h1>Memoria</h1>');
    fs.mkdirSync(path.join(fixture, 'images'));
    fs.writeFileSync(path.join(fixture, 'private.json'), '{"private":true}');
    if (process.platform === 'win32') {
      // Junctions exercise the same escape check without requiring file-symlink privileges.
      fs.mkdirSync(path.join(fixture, 'private'));
      fs.writeFileSync(path.join(fixture, 'private/secret.json'), '{"private":true}');
      fs.symlinkSync(path.join(fixture, 'private'), path.join(fixture, 'images/leak.json'), 'junction');
    } else {
      fs.symlinkSync(path.join(fixture, 'private.json'), path.join(fixture, 'images/leak.json'));
    }
    assert.throws(() => buildPublic(fixture), /symlink/);
    assert.equal(fs.existsSync(path.join(fixture, 'public/images/leak.json')), false);
  } finally {
    fs.rmSync(fixture, { recursive: true, force: true });
  }
});

test('bản build frontend cùng điểm vào Vercel giữ trang, API và chốt quyền', async () => {
  buildPublic(root);
  const entry = require('../../app');
  assert.equal(typeof entry, 'function');
  // Mô phỏng CDN phục vụ public trước Express; không thay kiểm tra deployment thật.
  const gateway = express();
  gateway.use(express.static(path.join(root, 'public'), { dotfiles: 'deny' }));
  gateway.use(entry);
  const server = gateway.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    for (const file of fs.readdirSync(root).filter(name => name.endsWith('.html'))) {
      const response = await fetch(`${base}/${file}`);
      assert.equal(response.status, 200, file);
      assert.equal(await response.text(), fs.readFileSync(path.join(root, file), 'utf8'), file);
    }
    assert.equal((await fetch(base + '/')).status, 200);
    for (const file of ['css/style.css', 'css/studio.css', 'js/products.js', 'js/vendor/konva.min.js', 'js/vendor/KONVA-LICENSE.txt', 'images/products/gallery/combo-overview.webp', 'favicon.ico']) {
      const response = await fetch(`${base}/${file}`);
      assert.equal(response.status, 200, file);
      assert.deepEqual(Buffer.from(await response.arrayBuffer()), fs.readFileSync(path.join(root, file)), file);
    }
    const health = await fetch(base + '/api/health');
    assert.equal(health.status, 200);
    assert.equal((await health.json()).data.database, 'not_checked');
    assert.equal((await fetch(base + '/api/cart')).status, 401);
assert.equal((await fetch(base + '/api/products')).status, 503);
    const unknown = await fetch(base + '/api/missing');
    assert.equal(unknown.status, 404);
    assert.equal((await unknown.json()).error.code, 'API_NOT_FOUND');
    for (const url of ['/app.js', '/package.json', '/backend/.env', '/backend/src/app.js', '/docs/trien-khai/vercel.md', '/backend/database/create-tables.sql']) {
      assert.equal((await fetch(base + url)).status, 404, url);
    }
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
