// Kiểm thử hợp đồng tải ảnh sản phẩm hai pha và các trường hợp tệp không hợp lệ/chưa được xác minh.
const test = require("node:test");
const assert = require("node:assert/strict");

// Kịch bản "product photo upload follows Yến's authenticated two-phase source contract": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("product photo upload follows Yến's authenticated two-phase source contract", async () => {
  const { uploadProductSourceFile } = await import("../../js/product-detail/upload-service.js");
  const file = new File([new Uint8Array([1, 2, 3, 4])], "photo.jpg", { type: "image/jpeg" });
  const calls = [];
  const request = async (route, options) => {
    calls.push([route, options]);
    if (route === "uploads") return { data: {
      file_id: 91, purpose: "source", status: "pending",
      upload_url: "https://storage.invalid/signed-put", upload_method: "PUT",
      upload_headers: { "Content-Type": "image/jpeg" },
    } };
    return { data: {
      file_id: 91, purpose: "source", status: "ready",
      mime_type: "image/jpeg", size_bytes: file.size,
    } };
  };
  const fetchImpl = async (url, options) => {
    assert.equal(url, "https://storage.invalid/signed-put");
    assert.equal(options.method, "PUT");
    assert.equal(options.credentials, "omit");
    assert.equal(options.body, file);
    return { ok: true };
  };
  const result = await uploadProductSourceFile(file, { request, fetchImpl });
  assert.equal(result.file_id, 91);
  assert.equal(result.status, "ready");
  assert.deepEqual(calls.map(([route]) => route), ["uploads", "uploads/91/complete"]);
});

// Kịch bản "product photo upload rejects invalid files before requesting an upload": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("product photo upload rejects invalid files before requesting an upload", async () => {
  const { uploadProductSourceFile } = await import("../../js/product-detail/upload-service.js");
  const calls = [];
  const request = async (...args) => { calls.push(args); };
  const gif = new File([new Uint8Array([1])], "bad.gif", { type: "image/gif" });
  await assert.rejects(uploadProductSourceFile(gif, { request }), /JPEG, PNG hoặc WebP/);
  const large = new File([new Uint8Array(10_000_001)], "large.png", { type: "image/png" });
  await assert.rejects(uploadProductSourceFile(large, { request }), /10 MB/);
  assert.equal(calls.length, 0);
});

// Kịch bản "product photo upload refuses pending or mismatched completion metadata": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("product photo upload refuses pending or mismatched completion metadata", async () => {
  const { uploadProductSourceFile } = await import("../../js/product-detail/upload-service.js");
  const file = new File([new Uint8Array([1])], "photo.png", { type: "image/png" });
  const request = async (route) => route === "uploads"
    ? { data: { file_id: 12, purpose: "source", status: "pending", upload_url: "https://storage.invalid/u", upload_method: "PUT", upload_headers: { "Content-Type": "image/png" } } }
    : { data: { file_id: 12, purpose: "source", status: "pending", mime_type: "image/png", size_bytes: file.size } };
  await assert.rejects(
    uploadProductSourceFile(file, { request, fetchImpl: async () => ({ ok: true }) }),
    /chưa được dịch vụ xác minh hoàn tất/,
  );
});
