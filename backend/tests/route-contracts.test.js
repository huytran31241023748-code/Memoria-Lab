
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { createApp } = require("../src/app");
const manifest = require("../src/module-manifest.json");

test("tất cả endpoint giữ chốt quyền/trạng thái chưa triển khai sau đổi handler", async () => {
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

        const isProductRoute =
          target === "/api/products" ||
          /^\/api\/products\/\d+$/.test(target);

        const isVnpayRoute = target.startsWith("/api/payments/vnpay/");

        // Sản phẩm và VNPay thiếu cấu hình trả 503.
        // Các endpoint chưa triển khai khác tiếp tục trả 501.
        const unauthenticatedStatus =
          isProductRoute || isVnpayRoute ? 503 : 501;

        assert.equal(
          res.status,
          route.authenticationRequired ? 401 : unauthenticatedStatus,
          `${route.method} ${target}`,
        );

        const payload = await res.json();
        assert.equal(payload.success, false);
      }
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));

    if (savedBase === undefined) {
      delete process.env.APP_BASE_URL;
    } else {
      process.env.APP_BASE_URL = savedBase;
    }
  }
});
