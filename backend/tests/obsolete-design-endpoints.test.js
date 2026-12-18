const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const { createApp } = require('../src/app');

const obsolete = [
  ['/api/admin/orders/9/approve', 'admin'],
  ['/api/admin/orders/9/request-revision', 'admin'],
  ['/api/orders/9/revisions', 'customer'],
];

test('removed design approval endpoints fall through to API_NOT_FOUND, never 501 or success', async t => {
  const app = express();
  // Chỉ gắn danh tính trong test; không gọi dịch vụ phiên, SQL, kho file hoặc thanh toán.
  app.use((req, _res, next) => { req.user = { id: 7, role: req.get('x-test-role') }; next(); });
  app.use(createApp({ serveFrontend: false }));
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await new Promise(resolve => server.once('listening', resolve));
  for (const [endpoint, role] of obsolete) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}${endpoint}`, {
      method: 'POST', headers: { 'x-test-role': role, 'content-type': 'application/json' }, body: '{}',
    });
    assert.equal(response.status, 404, endpoint);
    const body = await response.json();
    assert.equal(body.success, false);
    assert.equal(body.error.code, 'API_NOT_FOUND');
  }
});

test('compatibility exports and module manifest no longer advertise removed operations', () => {
  const operations = ['approveDesign', 'requestDesignRevision', 'submitOrderRevision'];
  for (const layer of ['controllers', 'services', 'validators']) {
    for (const module of ['admin', 'orders']) {
      const exports = require(`../src/${layer}/${module}.${layer.slice(0, -1)}`);
      for (const operation of operations) assert.equal(Object.hasOwn(exports, operation), false, `${layer}/${module}/${operation}`);
    }
  }
  const manifest = require('../src/module-manifest.json');
  for (const module of manifest) {
    assert.ok(module.routes.every(route => !operations.includes(route.operation)));
    assert.ok(module.operations.every(operation => !operations.includes(operation.name)));
  }
});

test('cancellation, production status and print routes retain their registered handlers', () => {
  const admin = require('../src/routes/admin.routes');
  const orders = require('../src/routes/orders.routes');
  for (const [router, method, routePath] of [
    [admin, 'post', '/orders/:orderId/cancel/approve'],
    [admin, 'post', '/orders/:orderId/cancel/reject'],
    [admin, 'patch', '/orders/:orderId/status'],
    [admin, 'get', '/orders/:orderId/print'],
    [admin, 'get', '/orders/:orderId/print-files'],
    [admin, 'get', '/orders/:orderId/print-files/:fileId'],
    [admin, 'get', '/orders/:orderId/print/detail'],
    [admin, 'get', '/orders/:orderId/print/preview'],
    [orders, 'post', '/'],
    [orders, 'post', '/:orderId/cancel'],
    [orders, 'post', '/:orderId/cancel-unpaid'],
    [orders, 'get', '/:orderId/items/:orderItemId/print'],
  ]) assert.ok(router.stack.some(({ route }) => route?.path === routePath && route.methods[method]), `${method} ${routePath}`);
});

test('frontend sources contain no calls to obsolete design approval operations', () => {
  const root = path.resolve(__dirname, '../..');
  function walk(directory) {
    return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
      const file = path.join(directory, entry.name);
      return entry.isDirectory() ? walk(file) : /\.(?:js|html)$/.test(file) ? [file] : [];
    });
  }
  const files = [...walk(path.join(root, 'js')), ...fs.readdirSync(root).filter(file => file.endsWith('.html')).map(file => path.join(root, file))];
  const removed = /approveDesign|requestDesignRevision|submitOrderRevision|reviewAdminDesign|request-revision|\/revisions\b|orders\/[^/\s"'`]+\/approve\b/;
  for (const file of files) assert.doesNotMatch(fs.readFileSync(file, 'utf8'), removed, path.relative(root, file));
});
