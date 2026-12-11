const { test } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { createApp } = require("../src/app");
const manifest = require("../src/module-manifest.json");

test("endpoint chưa xác thực giữ chốt quyền và auth chưa cấu hình không tự mở", async () => {
  const savedBase = process.env.APP_BASE_URL;
  delete process.env.APP_BASE_URL;
  const server = createApp().listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    for (const module of manifest) {
      for (const route of module.routes) {
        const target = route.path.replace(/:[a-zA-Z]+/g, "1");
        const res = await fetch(base + target, { method: route.method });
        // Kiểm tra chốt quyền, dùng được cả nhánh nền còn stub (501) và module đã code nhưng thiếu cấu hình (503).
        // Test nghiệp vụ riêng của từng module kiểm tra handler cụ thể; ca này không chứng minh chức năng đã hoàn tất.
        if (route.authenticationRequired) assert.equal(res.status, 401, `${route.method} ${target}`);
        else if (['/api/auth/register','/api/auth/login'].includes(target) || target.startsWith('/api/payments/vnpay/')) {
          assert.equal(res.status,503,`${route.method} ${target}`);
        } else if (target.startsWith('/api/memories/shared/')) {
          assert.equal(res.status, 404, `${route.method} ${target}`);
        } else assert.ok([501,503].includes(res.status), `${route.method} ${target}: ${res.status}`);
        const payload = await res.json();
        assert.equal(payload.success, false);
        if (target.startsWith('/api/memories/shared/')) assert.equal(payload.error.code, 'MEMORY_NOT_AVAILABLE');
      }
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
    if (savedBase === undefined) delete process.env.APP_BASE_URL;
    else process.env.APP_BASE_URL = savedBase;
  }
});
