// Kiểm thử danh mục phường/xã/đặc khu (Vũ Huy). Model giả lập trong bộ nhớ hoặc request giả:
// KHÔNG kết nối SQL Server. Riêng nhóm "tệp SQL 025" chỉ đọc nội dung tệp migration để đối chiếu dữ liệu.
const { test, afterEach, mock } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { once } = require("node:events");
const express = require("express");
const db = require("../src/models/payments/db-session.model");
const wardModel = require("../src/models/shipping/ward.model");
const { listWards, resolveWard } = require("../src/services/shipping/ward.service");
const { createApp } = require("../src/app");

const realModel = { ...wardModel };
const MIGRATIONS = path.resolve(__dirname, "../database/migrations");
// Dữ liệu giả lập dùng mã/tên thật trong danh mục Cục Thống kê (13/12/2026).
const WARDS = {
  "00004": { ward_code: "00004", province_code: "01", name: "Phường Ba Đình", unit_type: "Phường", is_active: true },
  "26740": { ward_code: "26740", province_code: "79", name: "Phường Sài Gòn", unit_type: "Phường", is_active: true },
  "99998": { ward_code: "99998", province_code: "79", name: "Phường Đã Ngừng", unit_type: "Phường", is_active: false },
};

afterEach(() => mock.restoreAll());

function fakeList() {
  mock.method(wardModel, "listActiveWards", async ({ provinceCode }) => {
    const names = { "01": "Hà Nội", "79": "TP. Hồ Chí Minh" };
    if (!names[provinceCode]) return { province: null, wards: [] };
    return {
      province: { province_code: provinceCode, province_name: names[provinceCode] },
      wards: Object.values(WARDS).filter((w) => w.province_code === provinceCode && w.is_active)
        .map(({ ward_code, name, unit_type }) => ({ ward_code, name, unit_type })),
    };
  });
}

function fakeFind() {
  const calls = [];
  mock.method(wardModel, "findWard", async ({ wardCode }, tx) => {
    calls.push({ wardCode, tx });
    return WARDS[wardCode] || null;
  });
  return calls;
}

/* ---------- Danh sách theo tỉnh ---------- */

test("danh sách phường/xã: chỉ trả xã còn hiệu lực của đúng tỉnh đã chọn", async () => {
  fakeList();
  const hcm = await listWards({ query: { province_code: "79" } });
  assert.deepEqual(hcm, {
    province_code: "79", province_name: "TP. Hồ Chí Minh",
    items: [{ ward_code: "26740", name: "Phường Sài Gòn", unit_type: "Phường" }],
  });
  const hn = await listWards({ query: { province_code: "01" } });
  assert.deepEqual(hn.items.map((w) => w.ward_code), ["00004"], "không lẫn xã của tỉnh khác");
});

test("danh sách phường/xã: thiếu/sai mã tỉnh trả 400, tỉnh không tồn tại trả 404", async () => {
  fakeList();
  await assert.rejects(listWards({ query: {} }), { status: 400, code: "PROVINCE_REQUIRED" });
  for (const bad of ["1", "001", "7a", " ", ["01", "79"]]) {
    await assert.rejects(listWards({ query: { province_code: bad } }), (e) => e.status === 400, String(bad));
  }
  await assert.rejects(listWards({ query: { province_code: "02" } }), { status: 404, code: "PROVINCE_NOT_FOUND" });
});

/* ---------- Đối chiếu mã khi lưu địa chỉ/tạo đơn ---------- */

test("resolveWard: trả tên chính thức từ database, chạy trên transaction được truyền vào", async () => {
  const calls = fakeFind();
  const tx = { name: "transaction-tao-don" };
  const ward = await resolveWard({ provinceCode: "79", wardCode: "26740" }, tx);
  assert.deepEqual(ward, { province_code: "79", ward_code: "26740", ward_name: "Phường Sài Gòn", unit_type: "Phường" });
  assert.equal(calls[0].tx, tx);
});

test("resolveWard: từ chối mã không tồn tại, mã đã ngừng dùng, xã khác tỉnh, thiếu/sai định dạng", async () => {
  fakeFind();
  await assert.rejects(resolveWard({ provinceCode: "79", wardCode: "12345" }), { status: 400, code: "WARD_NOT_FOUND" });
  await assert.rejects(resolveWard({ provinceCode: "79", wardCode: "99998" }), { status: 400, code: "WARD_NOT_FOUND" });
  await assert.rejects(resolveWard({ provinceCode: "79", wardCode: "00004" }), { status: 400, code: "WARD_PROVINCE_MISMATCH" });
  await assert.rejects(resolveWard({ provinceCode: "79" }), { status: 400, code: "WARD_REQUIRED" });
  await assert.rejects(resolveWard({ provinceCode: "79", wardCode: 4 }), { status: 400, code: "WARD_INVALID" }, "số làm mất số 0 đầu");
  await assert.rejects(resolveWard({ provinceCode: "79", wardCode: "4" }), { status: 400, code: "WARD_INVALID" });
  await assert.rejects(resolveWard({ provinceCode: "", wardCode: "26740" }), { status: 400, code: "PROVINCE_REQUIRED" });
});

/* ---------- Câu truy vấn (request giả, không chạy SQL) ---------- */

function captureRequest(recordset = []) {
  const captured = { inputs: {}, sql: "" };
  mock.method(db, "createRequest", async (tx) => {
    captured.transaction = tx;
    return {
      input(name, _type, value) { captured.inputs[name] = value; },
      async query(text) { captured.sql = text.replace(/\s+/g, " "); return { recordset }; },
    };
  });
  return captured;
}

test("model: danh sách lọc is_active = 1 theo tỉnh, tham số hóa, giữ chuỗi mã", async () => {
  const captured = captureRequest([
    { province_code: "79", province_name: "TP. Hồ Chí Minh", ward_code: "26740", name: "Phường Sài Gòn", unit_type: "Phường" },
  ]);
  const result = await realModel.listActiveWards({ provinceCode: "79" });
  assert.deepEqual(captured.inputs, { provinceCode: "79" });
  assert.match(captured.sql, /w\.province_code = p\.province_code AND w\.is_active = 1/);
  assert.match(captured.sql, /WHERE p\.province_code = @provinceCode/);
  assert.deepEqual(result.wards, [{ ward_code: "26740", name: "Phường Sài Gòn", unit_type: "Phường" }]);
});

test("model: tỉnh có nhưng chưa nạp xã thì trả danh sách rỗng; tỉnh không có thì province = null", async () => {
  captureRequest([{ province_code: "01", province_name: "Hà Nội", ward_code: null, name: null, unit_type: null }]);
  assert.deepEqual(await realModel.listActiveWards({ provinceCode: "01" }), {
    province: { province_code: "01", province_name: "Hà Nội" }, wards: [],
  });
  captureRequest([]);
  assert.deepEqual(await realModel.listActiveWards({ provinceCode: "02" }), { province: null, wards: [] });
});

test("model: tra mã xã gồm cả xã đã ngừng dùng để báo lỗi đúng, chạy trên transaction", async () => {
  const tx = { name: "tx" };
  const captured = captureRequest([]);
  assert.equal(await realModel.findWard({ wardCode: "00004" }, tx), null);
  assert.equal(captured.transaction, tx);
  assert.deepEqual(captured.inputs, { wardCode: "00004" });
  assert.match(captured.sql, /SELECT w\.ward_code, w\.province_code, w\.name, w\.unit_type, w\.is_active FROM wards w WHERE w\.ward_code = @wardCode/);
});

/* ---------- Route ---------- */

test("GET /api/shipping/wards: công khai, không bị route /:orderId chặn, lỗi trả đúng mã", async () => {
  fakeList();
  const app = express();
  app.use(createApp({ serveFrontend: false }));
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = `http://127.0.0.1:${server.address().port}/api/shipping/wards`;
  try {
    const ok = await fetch(`${base}?province_code=79`);
    assert.equal(ok.status, 200);
    assert.match(ok.headers.get("cache-control"), /max-age=3600/);
    const body = await ok.json();
    assert.equal(body.data.items[0].ward_code, "26740");
    const missing = await fetch(base);
    assert.equal(missing.status, 400);
    assert.equal((await missing.json()).error.code, "PROVINCE_REQUIRED");
    const unknown = await fetch(`${base}?province_code=02`);
    assert.equal(unknown.status, 404);
  } finally {
    server.close();
  }
});

/* ---------- Tệp SQL 025 (đọc nội dung tệp, không chạy SQL) ---------- */

test("SQL 025 dữ liệu: đủ 34 tỉnh và 3.321 xã, mã chuỗi 5 số không trùng, không xã mồ côi, khớp seed.sql", () => {
  const seed = fs.readFileSync(path.join(MIGRATIONS, "025-administrative-wards-seed.sql"), "utf8");
  const provinces = [...seed.matchAll(/^ {4}\('(\d{2})', N'([^']+)', N'(Tỉnh|Thành phố Trung ương)'\)/gm)].map((m) => m[1]);
  const wards = [...seed.matchAll(/^ {4}\('(\d{5})', '(\d{2})', N'((?:[^']|'')+)', N'(Phường|Xã|Đặc khu)'\)/gm)]
    .map((m) => ({ code: m[1], province: m[2], name: m[3], type: m[4] }));
  assert.equal(provinces.length, 34);
  assert.equal(new Set(provinces).size, 34);
  assert.equal(wards.length, 3321);
  assert.equal(new Set(wards.map((w) => w.code)).size, 3321, "không trùng mã xã");
  assert.ok(wards.every((w) => provinces.includes(w.province)), "không có xã mồ côi");
  assert.ok(wards.every((w) => w.name.startsWith(`${w.type} `)));
  assert.equal(wards.filter((w) => w.type === "Phường").length, 709);
  assert.equal(wards.filter((w) => w.type === "Xã").length, 2599);
  assert.equal(wards.filter((w) => w.type === "Đặc khu").length, 13);
  assert.equal(new Set(wards.map((w) => `${w.province}|${w.name}`)).size, 3321, "không trùng tên trong cùng tỉnh");
  assert.ok(wards.some((w) => w.code === "00004" && w.province === "01" && w.name === "Phường Ba Đình"));
  assert.ok(wards.some((w) => w.code === "26740" && w.province === "79" && w.name === "Phường Sài Gòn"));
  // 34 mã tỉnh của danh mục = 34 mã tỉnh trong seed.sql (đã gắn vùng giao hàng Z1/Z2/Z3).
  const baseSeed = fs.readFileSync(path.resolve(__dirname, "../database/seed.sql"), "utf8");
  const seeded = [...baseSeed.matchAll(/\(N'(\d{2})',N'[^']+',N'Z[123]'\)/g)].map((m) => m[1]);
  assert.deepEqual([...seeded].sort(), [...provinces].sort());
});

test("SQL 025: an toàn khi chạy (transaction, XACT_ABORT, rollback, không DROP/TRUNCATE/DELETE/USE/GO)", () => {
  for (const name of ["025-administrative-wards.sql", "025-administrative-wards-seed.sql", "025-administrative-wards-verify.sql"]) {
    const text = fs.readFileSync(path.join(MIGRATIONS, name), "utf8");
    const code = text.split("\n").filter((line) => !line.trimStart().startsWith("--")).join("\n");
    assert.doesNotMatch(code, /\b(DROP|TRUNCATE|DELETE)\b/i, name);
    assert.doesNotMatch(code, /^\s*USE\s/im, name);
    assert.doesNotMatch(code, /^\s*GO\s*$/im, name);
    assert.match(code, /DB_NAME\(\)/, `${name} in ra database đang kết nối`);
    assert.match(code, /IF UNICODE\(N'ư'\) <> 432/, `${name} chặn chạy sai bảng mã`);
    assert.ok(code.indexOf("UNICODE(N'ư')") < code.search(/BEGIN TRANSACTION|SELECT check_name/), `${name}: kiểm tra bảng mã trước khi ghi/đọc`);
    if (!name.endsWith("verify.sql")) {
      assert.match(code, /SET XACT_ABORT ON/);
      assert.match(code, /BEGIN TRANSACTION/);
      assert.match(code, /ROLLBACK TRANSACTION/);
      assert.match(code, /IF DB_NAME\(\) IN \(N'master'/);
    } else {
      // verify chỉ đọc: được phép nạp số mong đợi vào biến bảng @expected, không ghi bảng nào của database.
      assert.doesNotMatch(code.replace(/INSERT INTO @expected\b/g, ""), /\b(INSERT|UPDATE|ALTER|CREATE|MERGE|EXEC)\b/i, "verify chỉ đọc");
    }
  }
  const schema = fs.readFileSync(path.join(MIGRATIONS, "025-administrative-wards.sql"), "utf8");
  assert.match(schema, /ward_code\s+VARCHAR\(10\)\s+NOT NULL CONSTRAINT PK_wards PRIMARY KEY/);
  assert.match(schema, /FOREIGN KEY \(province_code, ward_code\) REFERENCES dbo\.wards\(province_code, ward_code\)/);
  assert.match(schema, /ALTER TABLE dbo\.orders ADD ward_code VARCHAR\(10\) NULL/, "cột mới cho phép NULL: đơn cũ giữ nguyên");
  assert.doesNotMatch(schema, /zone_code\s*=/, "không đổi vùng giao hàng của tỉnh");
  // Chạy thật bằng sqlcmd (13/12) phát hiện: sqlcmd mặc định QUOTED_IDENTIFIER OFF. Không thêm chỉ mục có lọc trên orders.
  assert.match(schema, /SET QUOTED_IDENTIFIER ON;/);
  assert.doesNotMatch(schema, /ON dbo\.orders\([^)]*\) WHERE/, "không tạo chỉ mục có lọc trên orders");
});
