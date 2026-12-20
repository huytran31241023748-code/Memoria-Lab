const { strict: assert } = require("node:assert");
const { test } = require("node:test");
const { Readable } = require("node:stream");
const memoryModel = require("../src/models/memories/memory.model");
const shareModel = require("../src/models/memories/share.model");
const files = require("../src/models/uploads/file.model");
const atomic = require("../src/models/orders/atomic.model");
const accounts = require("../src/models/auth/account.model");
const uploads = require("../src/services/uploads/receive.service");
const storage = require("../src/services/uploads/r2-storage.service");
const content = require("../src/services/memories/content.service");
const sharing = require("../src/services/memories/sharing.service");
const qr = require("../src/services/memories/qr-code.service");
const sessions = require("../src/services/auth/session-manager");
const { createApp } = require("../src/app");

const user = { id: 25, role: "customer" };
const code = "TestCode00000000000000000000000001";
const command = { user, params: { orderItemId: "701" } };
const row = {
  owner_user_id: 25, memory_id: 71, order_item_id: 701, public_code: code,
  order_code: "TEST-QR-01", order_status: "approved", payment_status: "paid",
  title: "Kỷ niệm", message: "Chúc Giáng sinh vui vẻ", share_status: "draft",
  locked_reason: null, is_expired: false,
};

// Dịch vụ cơ sở dữ liệu và kho ảnh được thay bằng fixture để kiểm tra điều kiện chủ đơn, ảnh và trạng thái chia sẻ.
function setup(mock) {
  mock.method(atomic, "runAtomic", async (_outer, work) => work({}));
  mock.method(accounts, "lockActiveCustomer", async () => {});
  mock.method(memoryModel, "findOwnedMemory", async ({ userId }) => userId === user.id ? { ...row } : null);
  mock.method(memoryModel, "findPhotos", async () => []);
  process.env.APP_BASE_URL = "https://memoria.example.test";
}

test("màn quản lý chỉ mở cho chủ dòng đã thanh toán", async ({ mock }) => {
  setup(mock);
  const result = await content.getEditorMemory(command);
  assert.equal(result.memory_id, 71);
  assert.equal(result.share_url, `https://memoria.example.test/memory.html?code=${code}`);
  assert.equal(result.has_content, true);
  await assert.rejects(content.getEditorMemory({ ...command, user: { id: 26 } }), { status: 404 });
  memoryModel.findOwnedMemory.mock.mockImplementation(async () => ({ ...row, payment_status: "unpaid" }));
  await assert.rejects(content.getEditorMemory(command), { code: "MEMORY_PAYMENT_REQUIRED" });
});

test("lưu đúng dòng và chỉ nhận bản sao đã xác minh cho trang này", async ({ mock }) => {
  setup(mock);
  const save = { user, params: { memoryId: "71" }, body: {
    order_item_id: 701, title: "Tiêu đề mới", message: "Gửi bạn", photos: [{ file_id: 12, sort_no: 1 }],
  } };
  mock.method(files, "findOwnedFile", async () => ({ file_id: 12, storage_key: "share_copy/72/photo" }));
  const persist = mock.method(memoryModel, "saveMemory", async (_data, _transaction) => ({}));
  await assert.rejects(content.updateMemory(save), { code: "MEMORY_PHOTO_INVALID" });
  assert.equal(persist.mock.callCount(), 0);
  files.findOwnedFile.mock.mockImplementation(async () => ({ file_id: 12, storage_key: "share_copy/71/photo" }));
  memoryModel.findPhotos.mock.mockImplementation(async () => [{ file_id: 12, sort_no: 1 }]);
  const saved = await content.updateMemory(save);
  assert.equal(saved.title, "Tiêu đề mới");
  assert.equal(saved.share_url, `https://memoria.example.test/memory.html?code=${code}`);
  assert.deepEqual(saved.photos, [{ file_id: 12, sort_no: 1, url: "/api/memories/editor/701/photos/12" }]);
  await assert.rejects(content.updateMemory({ ...save, body: { ...save.body, order_item_id: 702 } }), { status: 404 });
  await assert.rejects(content.updateMemory({ ...save, body: { ...save.body, photos: [save.body.photos[0], save.body.photos[0]] } }), { status: 400 });
});

test("upload QR chuyển đúng phạm vi của trang cho dịch vụ upload chung", async ({ mock }) => {
  setup(mock);
  const issue = mock.method(uploads, "receiveUpload", async () => ({ file_id: 12 }));
  const finish = mock.method(uploads, "completeUpload", async () => ({ file_id: 12, status: "ready" }));
  const request = { ...command, body: { purpose: "share_copy", mime_type: "image/webp", size_bytes: 50 } };
  assert.equal((await content.receiveMemoryPhoto(request)).file_id, 12);
  await content.completeMemoryPhoto({ ...command, params: { ...command.params, fileId: "12" } });
  assert.deepEqual(issue.mock.calls[0].arguments[1], { purpose: "share_copy", memoryId: 71 });
  assert.deepEqual(finish.mock.calls[0].arguments[1], { purpose: "share_copy", memoryId: 71 });
});

test("API upload chung từ chối share_copy và QR không xác nhận ảnh của dòng khác", async ({ mock }) => {
  const request = { ...command, body: { purpose: "share_copy", mime_type: "image/png", size_bytes: 68 } };
  await assert.rejects(uploads.receiveUpload(request), { code: "UPLOAD_PURPOSE_INVALID" });
  mock.method(files, "findOwnedFile", async () => ({ status: "pending", storage_key: "share_copy/staging/72/object" }));
  const promote = mock.method(storage, "promoteObject", async () => {});
  await assert.rejects(uploads.completeUpload({ ...command, params: { fileId: "12" } }, {
    purpose: "share_copy", memoryId: 71,
  }), { status: 404 });
  assert.equal(promote.mock.callCount(), 0);
});

test("trang công khai chỉ trả nội dung chia sẻ và mỗi lượt lấy ảnh phải kiểm tra lại", async ({ mock }) => {
  const photo = { file_id: 12, sort_no: 1, storage_key: "share_copy/71/photo", mime_type: "image/png" };
  mock.method(shareModel, "findSharedContent", async () => [{ ...row, ...photo }]);
  const opened = mock.method(storage, "readObjectStream", async () => ({ body: {}, contentLength: 50 }));
  const shared = { params: { shareCode: code, fileId: "12" } };
  assert.deepEqual(await sharing.getSharedMemory(shared), {
    title: row.title, message: row.message, photos: [{ sort_no: 1, url: `/api/memories/shared/${code}/photos/12` }],
  });
  await sharing.getSharedPhoto(shared);
  shareModel.findSharedContent.mock.mockImplementation(async () => []);
  await assert.rejects(sharing.getSharedPhoto(shared), { status: 404 });
  assert.equal(opened.mock.callCount(), 1);
});

test("tắt và bật lại giữ nguyên mã công khai, trang hết hạn không bật lại", async ({ mock }) => {
  setup(mock);
  const state = mock.method(memoryModel, "setShareStatus", async ({ status }) => ({ share_status: status }));
  const request = { user, params: { memoryId: "71" }, body: { share_status: "active" } };
  assert.equal((await content.updateMemory(request)).share_status, "active");
  assert.equal((await content.disableMemory(request)).share_status, "disabled");
  assert.equal(state.mock.callCount(), 2);
  memoryModel.findOwnedMemory.mock.mockImplementation(async () => ({ ...row, is_expired: true }));
  await assert.rejects(content.updateMemory(request), { code: "MEMORY_EXPIRED" });
  assert.equal(state.mock.callCount(), 2);
  accounts.lockActiveCustomer.mock.mockImplementation(async () => {
    throw Object.assign(new Error("Phiên đã hết hiệu lực"), { code: "AUTH_REQUIRED" });
  });
  await assert.rejects(content.updateMemory(request), { code: "AUTH_REQUIRED" });
  assert.equal(state.mock.callCount(), 2);
});

test("cấp mã cho mỗi dòng SP7 trong transaction và tạo được SVG từ origin của nhóm", async ({ mock }) => {
  setup(mock);
  const tx = {};
  const insert = mock.method(memoryModel, "insertMemory", async ({ publicCode }, transaction) => {
    assert.equal(transaction, tx);
    assert.match(publicCode, /^[A-Za-z0-9_-]{32}$/);
    return insert.mock.callCount() + 71;
  });
  await qr.issueOrderItemQr(tx, { userId: 25, designId: 31, versionId: 32 });
  await qr.issueOrderItemQr(tx, { userId: 25, designId: 31, versionId: 32 });
  assert.notEqual(insert.mock.calls[0].arguments[0].publicCode, insert.mock.calls[1].arguments[0].publicCode);
  assert.match(qr.renderQr(code), /^<svg\b/);
});

// Đi qua định tuyến và cookie thật của ứng dụng thử. Dữ liệu phía dưới vẫn được mô phỏng.
test("điểm vào HTTP dùng cookie cho chủ trang và chặn truy cập ảnh đã tắt", async (t) => {
  setup(t.mock);
  t.mock.method(sessions, "resolve", async () => ({ user }));
  const app = createApp({ serveFrontend: false });
  const server = await new Promise((resolve) => {
    const started = app.listen(0, "127.0.0.1", () => resolve(started));
  });
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const resource = `${origin}/api/memories`;
  const cookie = `__Host-memoria_session=${"A".repeat(43)}`;
  const anon = await fetch(`${resource}/editor/701`);
  assert.equal(anon.status, 401);
  const owner = await fetch(`${resource}/editor/701`, { headers: { Cookie: cookie } });
  assert.equal(owner.status, 200);
  assert.equal((await owner.json()).data.memory_id, 71);
  const rejected = await fetch(`${resource}/71/disable`, {
    method: "POST", headers: { Cookie: cookie, Origin: "https://another.example.test" },
  });
  assert.equal(rejected.status, 403);
  const qrImage = await fetch(`${resource}/editor/701/qr`, { headers: { Cookie: cookie } });
  assert.match(qrImage.headers.get("content-type"), /^image\/svg\+xml/);
  assert.match(await qrImage.text(), /^<svg\b/);

  const visible = { ...row, file_id: 12, sort_no: 1, storage_key: "share_copy/71/photo", mime_type: "image/png" };
  const query = t.mock.method(shareModel, "findSharedContent", async () => [visible]);
  t.mock.method(storage, "readObjectStream", async () => ({ body: Readable.from([Buffer.from([1, 2, 3])]), contentLength: 3 }));
  const imageUrl = `${resource}/shared/${code}/photos/12`;
  const photo = await fetch(imageUrl);
  assert.equal(photo.status, 200);
  assert.equal(photo.headers.get("cache-control"), "private, no-store");
  assert.deepEqual([...new Uint8Array(await photo.arrayBuffer())], [1, 2, 3]);
  query.mock.mockImplementation(async () => []);
  assert.equal((await fetch(imageUrl)).status, 404);
});
