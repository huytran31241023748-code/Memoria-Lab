const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const express = require('express');
const { createApp } = require('../src/app');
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
      // Trên Windows, dùng junction để kiểm tra đường dẫn vượt khỏi thư mục cho phép mà không cần quyền tạo symlink cho tệp.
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
  const local = createApp().listen(0, '127.0.0.1');
  await Promise.all([once(server, 'listening'), once(local, 'listening')]);
  const base = `http://127.0.0.1:${server.address().port}`;
  const localBase = 'http://127.0.0.1:' + local.address().port;
  try {
    let storefrontCount = 0;
    for (const file of fs.readdirSync(root).filter(name => name.endsWith('.html'))) {
      const response = await fetch(`${base}/${file}`);
      assert.equal(response.status, 200, file);
      const built = await response.text();
      const source = fs.readFileSync(path.join(root, file), 'utf8');
      const localResponse = await fetch(localBase + '/' + file);
      assert.equal(localResponse.status, 200, file);
      assert.equal(await localResponse.text(), built, file);
      if (!source.includes('<div data-site-footer></div>')) {
        assert.equal(built, source, file);
        continue;
      }
      storefrontCount++;
      assert.equal((built.match(/<footer class="site-footer">/g) || []).length, 1, file);
      assert.match(built, /<nav[^>]+data-footer-categories/, file);
      assert.match(built, /Capture Moments · Design Memories · Print Your Story/, file);
      assert.match(built, /mailto:memorialabs\.service@gmail\.com/, file);
      assert.match(built, /href="studio-select\.html"/, file);
      assert.doesNotMatch(built, /data-site-footer/, file);
      const markup = built.match(/<footer class="site-footer">[\s\S]*?<\/footer>/)[0];
      const active = markup.match(/aria-current="page" href="([^"]+)"/);
      if (['index.html', 'products.html', 'studio-select.html', 'about.html', 'help.html', 'contact.html'].includes(file)) {
        assert.equal(active?.[1], file);
      } else {
        assert.equal(active, null, file);
      }
    }
    assert.equal(storefrontCount, 19);
    const [home, localHome] = await Promise.all([fetch(base + '/'), fetch(localBase + '/')]);
    assert.equal(home.status, 200);
    assert.equal(localHome.status, 200);
    assert.equal(await localHome.text(), await home.text());
    assert.equal((await fetch(localBase + '/site-footer.fragment')).status, 404);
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
    for (const url of ['/app.js', '/package.json', '/site-footer.fragment', '/backend/.env', '/backend/src/app.js', '/docs/trien-khai/vercel.md', '/backend/database/create-tables.sql']) {
      assert.equal((await fetch(base + url)).status, 404, url);
    }
  } finally {
    await Promise.all([server, local].map(listener => new Promise(resolve => listener.close(resolve))));
  }
});
