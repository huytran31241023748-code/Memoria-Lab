// Kiểm thử API và service danh mục Admin, gồm validation, UUID retry, lỗi trùng tên, phân quyền và kiểm tra Origin.
const assert = require("node:assert/strict");
const { test } = require("node:test");
const { randomUUID } = require("node:crypto");
const { once } = require("node:events");
const { createApp } = require("../src/app");
const model = require("../src/models/products/categories.model");
const administration = require("../src/services/products/categories.service");
const sessions = require("../src/services/auth/session-manager");

const stamp = "2026-12-13T03:00:00.000Z";

// Kịch bản "category creation validates input and uses one stable identifier on retry": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("category creation validates input and uses one stable identifier on retry", async (t) => {
  const requestId = randomUUID();
  const body = { request_id: requestId, name: "  Thiệp    mùa lễ  ", description: " Gói quà ", is_active: false };
  const insert = t.mock.method(model, "create", async (values) => values);
  const first = await administration.create({ body });
  assert.deepEqual(first, {
    code: requestId.replaceAll("-", ""), name: "Thiệp mùa lễ", description: "Gói quà", active: false,
  });
  assert.deepEqual(await administration.create({ body }), first);
  await assert.rejects(administration.create({ body: { ...body, is_active: "false" } }), { status: 400 });
  await assert.rejects(administration.create({ body: { ...body, name: "ab" } }), { status: 400 });
  insert.mock.mockImplementation(async () => {
    throw Object.assign(new Error("UQ_product_categories_name"), { number: 2627 });
  });
  await assert.rejects(administration.create({ body }), { code: "CATEGORY_NAME_DUPLICATE" });
});

// Kịch bản "category writes return conflict for an outdated version and not found for a missing category": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("category writes return conflict for an outdated version and not found for a missing category", async (t) => {
  const params = { code: "cards" };
  const update = t.mock.method(model, "update", async () => null);
  const detail = t.mock.method(model, "detail", async () => ({ code: "cards" }));
  await assert.rejects(administration.rename({ params, body: { name: "Thiệp Noel", updated_at: stamp } }),
    { status: 409, code: "CATEGORY_CHANGED" });
  assert.deepEqual(update.mock.calls[0].arguments[0], { code: "cards", name: "Thiệp Noel", version: new Date(stamp) });
  detail.mock.mockImplementation(async () => null);
  await assert.rejects(administration.changeStatus({ params, body: { is_active: false, updated_at: stamp } }),
    { status: 404, code: "CATEGORY_NOT_FOUND" });
});

// Kịch bản "category routes require admin and verify origin on writes": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("category routes require admin and verify origin on writes", async (t) => {
  const app = createApp({ serveFrontend: false });
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = "http://127.0.0.1:" + server.address().port;
  const previous = { app: process.env.APP_BASE_URL, node: process.env.NODE_ENV };
  process.env.NODE_ENV = "test";
  process.env.APP_BASE_URL = origin;
  t.after(() => {
    if (previous.app === undefined) delete process.env.APP_BASE_URL;
    else process.env.APP_BASE_URL = previous.app;
    if (previous.node === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous.node;
    server.closeAllConnections();
    server.close();
  });

  let role = "customer";
  t.mock.method(sessions, "resolve", async () => ({ user: { id: 1, role } }));
  const update = t.mock.method(model, "update", async () => ({ code: "cards", is_active: false }));
  const write = (headers) => fetch(origin + "/api/admin/product-categories/cards/status", {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify({ is_active: false, updated_at: stamp }),
  });
  const cookie = "memoria_session_dev=" + Buffer.alloc(32).toString("base64url");
  assert.equal((await write({ Origin: origin })).status, 401);
  assert.equal((await write({ Origin: origin, Cookie: cookie })).status, 403);
  role = "admin";
  assert.equal((await write({ Origin: "https://other.test", Cookie: cookie })).status, 403);

  const allowed = await write({ Origin: origin, Cookie: cookie });
  assert.equal(allowed.status, 200);
  assert.deepEqual(await allowed.json(), { success: true, data: { code: "cards", is_active: false } });
  assert.equal(update.mock.callCount(), 1);
});


for (const mobile of [false, true]) {
  test('Categories integrates with shell without duplicate requests: ' + (mobile ? 'mobile' : 'desktop'), async t => {
    const { JSDOM } = require('jsdom');
    const dom = new JSDOM(require('fs').readFileSync(require('path').resolve(__dirname,'../../admin.html'),'utf8'), {url:'https://memoria.test/admin.html#products'});
    t.after(()=>dom.window.close());
    const {document}=dom.window;
    const media = new dom.window.EventTarget(); media.matches=mobile; dom.window.matchMedia=()=>media;
    const {mountAdminShell}=await import('../../js/admin/shell.js');
    const {mountAdminCategories}=await import('../../js/admin/categories.js');
    mountAdminShell(document);
    const panel=document.querySelector('[data-admin-panel="categories"]');
    let calls=0;
    const request=async()=>{calls++;return {data:[{code:'cards',name:'Thiệp QA',is_active:true,product_count:1,updated_at:'2026-12-13T00:00:00Z'}]};};
    mountAdminCategories(panel,request); mountAdminCategories(panel,request);
    assert.equal(calls,0);
    dom.window.location.hash='#categories';
    await new Promise(resolve=>setTimeout(resolve,30));
    assert.equal(calls,1);
    assert.equal(panel.hidden,false);
    assert.equal(panel.querySelector('[data-category-table]').hidden,false);
    assert.match(panel.querySelector('[data-category-rows]').textContent,/Thiệp QA/);
    assert.equal(document.querySelectorAll('link[href*="admin-categories.css"]').length,1);
    assert.equal(document.querySelectorAll('script[src*="admin/categories.js"]').length,1);
    const links=[...document.querySelector('[data-admin-link="categories"]').parentElement.querySelectorAll('[data-admin-link]')];
    assert.deepEqual(links.map(a=>a.dataset.adminLink),['categories','products']);
  });
}
