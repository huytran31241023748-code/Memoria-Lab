const assert = require("node:assert/strict");
const { test } = require("node:test");
const { once } = require("node:events");
const { randomUUID } = require("node:crypto");
const { createApp } = require("../src/app");
const sessions = require("../src/services/auth/session-manager");

const origin = "https://memoria.example.test";
const form = { request_id: randomUUID(), full_name: "Người gửi thử", email: "help@example.test",
  topic: "product", message: "Mình muốn hỏi về quà tặng." };

// Khởi động HTTP thử với tầng lưu giả lập để kiểm tra luồng biểu mẫu và quyền đọc hộp thư.
async function start(t) {
  const previous = process.env.APP_BASE_URL;
  process.env.APP_BASE_URL = origin;
  const server = createApp({ serveFrontend: false }).listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    if (previous === undefined) delete process.env.APP_BASE_URL;
    else process.env.APP_BASE_URL = previous;
  });
  return `http://127.0.0.1:${server.address().port}/api`;
}

function submit(base, body, source = origin) {
  return fetch(`${base}/contact`, { method: "POST", headers: { Origin: source, "Content-Type": "application/json" },
    body: JSON.stringify(body) });
}

test("form Liên hệ kiểm tra dữ liệu và nguồn gửi trước khi ghi vào SQL", async (t) => {
  const base = await start(t);
  assert.equal((await submit(base, form, "https://other.example.test")).status, 403);
  assert.equal((await submit(base, { ...form, email: "invalid" })).status, 400);
  assert.equal((await submit(base, { ...form, topic: "other-topic" })).status, 400);
  assert.equal((await submit(base, { ...form, message: "x".repeat(2001) })).status, 400);
});

test("hộp thư chỉ mở cho quản trị viên có phiên hợp lệ", async (t) => {
  const base = await start(t);
  t.mock.method(sessions, "resolve", async () => ({ user: { id: 32, role: "customer" } }));
  assert.equal((await fetch(`${base}/admin/contacts`)).status, 401);
  assert.equal((await fetch(`${base}/admin/contacts`, {
    headers: { Cookie: `__Host-memoria_session=${"A".repeat(43)}` },
  })).status, 403);
});
