// Kiểm thử ô chọn Phường/Xã (Vũ Huy, js/shipping/ward-select.js) bằng jsdom. API giả lập (mock), không gọi backend thật.
// Mã/tên dùng trong test lấy từ danh mục Cục Thống kê (migration 025).
const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { JSDOM } = require("jsdom");

const moduleUrl = pathToFileURL(path.resolve(__dirname, "../../js/shipping/ward-select.js")).href;
const tick = () => new Promise((resolve) => setImmediate(resolve));
const DATA = {
  "01": [{ ward_code: "00004", name: "Phường Ba Đình", unit_type: "Phường" }, { ward_code: "00008", name: "Phường Ngọc Hà", unit_type: "Phường" }],
  "79": [{ ward_code: "26740", name: "Phường Sài Gòn", unit_type: "Phường" }, { ward_code: "26743", name: "Phường Bến Thành", unit_type: "Phường" }],
};

function setup() {
  const dom = new JSDOM(`<form>
    <select name="province_code"><option value="">Chọn tỉnh</option><option value="01">Hà Nội</option><option value="79">TP. Hồ Chí Minh</option><option value="96">Cà Mau</option></select>
    <input type="search" data-ward-search>
    <select name="ward_code" required></select>
    <small data-ward-status></small>
  </form>`, { url: "https://shop.example/checkout.html" });
  const doc = dom.window.document;
  return {
    doc, view: dom.window,
    province: doc.querySelector("[name=province_code]"),
    ward: doc.querySelector("[name=ward_code]"),
    search: doc.querySelector("[data-ward-search]"),
    status: doc.querySelector("[data-ward-status]"),
  };
}

function api({ fail = {}, delay = {} } = {}) {
  const calls = [];
  const request = async (resource) => {
    const code = new URL(resource, "https://x/").searchParams.get("province_code");
    calls.push(code);
    if (delay[code]) await delay[code];
    if (fail[code]) throw Object.assign(new Error(fail[code].message || "x"), fail[code]);
    return { data: { province_code: code, items: DATA[code] || [] } };
  };
  return { calls, request };
}

const choose = async (ctx, code) => {
  ctx.province.value = code;
  ctx.province.dispatchEvent(new ctx.view.Event("change", { bubbles: true }));
  await tick(); await tick();
};
const codes = (ward) => [...ward.options].map((o) => o.value).filter(Boolean);

test("chưa chọn tỉnh: ô phường/xã bị khóa, form không hợp lệ (không gửi được)", async () => {
  const { mountWardSelect } = await import(moduleUrl);
  const ctx = setup();
  const { calls, request } = api();
  const control = mountWardSelect({ ...ctx, request });
  assert.equal(ctx.ward.disabled, true);
  assert.equal(ctx.search.disabled, true);
  assert.equal(ctx.ward.options[0].textContent, "Chọn tỉnh/thành phố trước");
  // Ô bị khóa không có trong FormData và không được trình duyệt kiểm tra required: form dựa vào error().
  const form = ctx.doc.querySelector("form");
  assert.equal(new ctx.view.FormData(form).has("ward_code"), false);
  assert.equal(control.error(), "Vui lòng chọn tỉnh/thành phố trước.");
  assert.deepEqual(calls, []);
});

test("chọn tỉnh A chỉ hiện phường/xã của tỉnh A; chọn được như chọn tỉnh", async () => {
  const { mountWardSelect } = await import(moduleUrl);
  const ctx = setup();
  const { calls, request } = api();
  const control = mountWardSelect({ ...ctx, request });
  await choose(ctx, "79");
  assert.deepEqual(calls, ["79"]);
  assert.equal(ctx.ward.disabled, false);
  assert.deepEqual(codes(ctx.ward), ["26740", "26743"]);
  assert.equal(ctx.doc.querySelector("form").checkValidity(), false, "đã mở ô nhưng chưa chọn: required chặn gửi");
  assert.equal(control.error(), "Vui lòng chọn phường/xã/đặc khu.");
  ctx.ward.value = "26743";
  assert.equal(control.error(), "");
  assert.deepEqual(control.selected(), { ward_code: "26743", name: "Phường Bến Thành" });
  assert.equal(ctx.doc.querySelector("form").checkValidity(), true);
});

test("đổi sang tỉnh B: xóa lựa chọn cũ, chỉ hiện xã tỉnh B, phát change để form cập nhật", async () => {
  const { mountWardSelect } = await import(moduleUrl);
  const ctx = setup();
  const { request } = api();
  const control = mountWardSelect({ ...ctx, request });
  await choose(ctx, "79");
  ctx.ward.value = "26740";
  let changes = 0;
  ctx.ward.addEventListener("change", () => { changes += 1; });
  await choose(ctx, "01");
  assert.equal(changes >= 1, true);
  assert.deepEqual(codes(ctx.ward), ["00004", "00008"]);
  assert.equal(ctx.ward.value, "");
  assert.equal(control.selected(), null);
  await choose(ctx, "");
  assert.equal(ctx.ward.disabled, true);
  assert.deepEqual(codes(ctx.ward), []);
});

test("phản hồi chậm của tỉnh cũ không ghi đè danh sách của tỉnh mới", async () => {
  const { mountWardSelect } = await import(moduleUrl);
  const ctx = setup();
  let release;
  const slow = new Promise((resolve) => { release = resolve; });
  const { request } = api({ delay: { "79": slow } });
  mountWardSelect({ ...ctx, request });
  ctx.province.value = "79";
  ctx.province.dispatchEvent(new ctx.view.Event("change"));
  await choose(ctx, "01");
  release();
  await tick(); await tick();
  assert.deepEqual(codes(ctx.ward), ["00004", "00008"]);
});

test("đang tải, lỗi tải (có Thử lại), không có dữ liệu", async () => {
  const { mountWardSelect } = await import(moduleUrl);
  const ctx = setup();
  let release;
  const wait = new Promise((resolve) => { release = resolve; });
  let failing = true;
  const request = async (resource) => {
    const code = new URL(resource, "https://x/").searchParams.get("province_code");
    if (code === "01") { await wait; return { data: { items: DATA["01"] } }; }
    if (code === "79" && failing) throw Object.assign(new Error("SELECT nội bộ"), { status: 500 });
    return { data: { items: DATA[code] || [] } };
  };
  mountWardSelect({ ...ctx, request });
  ctx.province.value = "01";
  ctx.province.dispatchEvent(new ctx.view.Event("change"));
  assert.match(ctx.status.textContent, /Đang tải/);
  assert.equal(ctx.ward.disabled, true);
  release();
  await tick(); await tick();
  assert.equal(ctx.status.hidden, true);

  await choose(ctx, "79");
  assert.match(ctx.status.textContent, /Không tải được danh sách phường\/xã/);
  assert.doesNotMatch(ctx.status.textContent, /SELECT/);
  assert.equal(ctx.status.getAttribute("role"), "alert");
  assert.equal(ctx.ward.disabled, true);
  failing = false;
  ctx.status.querySelector("button").click();
  await tick(); await tick();
  assert.deepEqual(codes(ctx.ward), ["26740", "26743"]);

  await choose(ctx, "96");
  assert.equal(ctx.ward.disabled, true);
  assert.match(ctx.status.textContent, /Chưa có danh sách phường\/xã/);
});

test("tìm kiếm không phân biệt dấu, giữ lựa chọn đang có; danh sách đã tải được dùng lại", async () => {
  const { mountWardSelect } = await import(moduleUrl);
  const ctx = setup();
  const { calls, request } = api();
  const control = mountWardSelect({ ...ctx, request });
  await choose(ctx, "79");
  ctx.ward.value = "26740";
  ctx.search.value = "ben thanh";
  ctx.search.dispatchEvent(new ctx.view.Event("input"));
  assert.deepEqual(codes(ctx.ward), ["26740", "26743"], "giữ Sài Gòn đang chọn, hiện Bến Thành khớp từ khóa");
  assert.equal(ctx.ward.value, "26740");
  ctx.search.value = "khong co";
  ctx.search.dispatchEvent(new ctx.view.Event("input"));
  assert.equal(ctx.ward.options[0].textContent, "Không có phường/xã khớp từ khóa");
  await choose(ctx, "01");
  await choose(ctx, "79");
  assert.deepEqual(calls, ["79", "01"], "không tải lại tỉnh đã có trong bộ nhớ tạm");
  assert.equal(await control.select("26743"), true);
  assert.equal(ctx.ward.value, "26743");
  assert.equal(await control.select("00004"), false, "không chọn được xã của tỉnh khác");
});

test("không gắn hai lần vào cùng một ô", async () => {
  const { mountWardSelect } = await import(moduleUrl);
  const ctx = setup();
  const { request } = api();
  assert.ok(mountWardSelect({ ...ctx, request }));
  assert.equal(mountWardSelect({ ...ctx, request }), null);
});

test("chọn theo tên cho địa chỉ cũ: chỉ khớp đúng tên trong tỉnh đang chọn, không đoán", async () => {
  const { mountWardSelect } = await import(moduleUrl);
  const ctx = setup();
  const { request } = api();
  const control = mountWardSelect({ ...ctx, request });
  ctx.province.value = "79";
  ctx.province.dispatchEvent(new ctx.view.Event("change"));
  assert.equal(await control.selectByName("  phường   bến thành "), true);
  assert.equal(ctx.ward.value, "26743");
  assert.equal(await control.selectByName("Phường Ben Thanh"), false, "khác dấu là tên khác");
  assert.equal(await control.selectByName("Phường Ba Đình"), false, "xã của tỉnh khác");
  assert.equal(await control.selectByName("Quận 1"), false, "tên đơn vị cũ không còn");
  assert.equal(ctx.ward.value, "26743", "không đổi lựa chọn khi không khớp");
  control.hint("Vui lòng chọn lại phường/xã.");
  assert.equal(ctx.status.textContent, "Vui lòng chọn lại phường/xã.");
  assert.equal(ctx.status.getAttribute("role"), "status");
  await choose(ctx, "01");
  assert.equal(ctx.status.hidden, true, "đổi tỉnh thì xóa ghi chú cũ");
});
