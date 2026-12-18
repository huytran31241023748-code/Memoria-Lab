const { test } = require("node:test");
const assert = require("node:assert/strict");
const fileModel = require("../src/models/uploads/file.model");
const storage = require("../src/services/uploads/r2-storage.service");
const receiveService = require("../src/services/uploads/receive.service");
const accessService = require("../src/services/uploads/access.service");
const { validateFileContent } = require("../src/services/uploads/validation.service");

// Tạo ảnh PNG mẫu 1×1 pixel phục vụ kiểm thử nội dung file.
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l2cAAAAASUVORK5CYII=",
  "base64",
);

// Thay thế tạm thời các hàm phụ thuộc và cung cấp hàm khôi phục sau kiểm thử.
function replace(target, replacements) {
  const originals = {};
  for (const [key, value] of Object.entries(replacements)) {
    originals[key] = target[key];
    target[key] = value;
  }
  return () => Object.assign(target, originals);
}

// Kiểm tra định dạng PNG thực tế, kích thước ảnh và metadata 300 ppi của file in.
test("xác minh PNG từ nội dung và metadata 300 ppi cho PNG in", async () => {
  const verified = await validateFileContent({
    buffer: png,
    expectedMimeType: "image/png",
    purpose: "source",
  });
  assert.equal(verified.mimeType, "image/png");
  assert.equal(verified.sizeBytes, png.length);
  assert.equal(verified.width, 1);
  assert.equal(verified.height, 1);

  await assert.rejects(
    validateFileContent({
      buffer: png,
      expectedMimeType: "image/jpeg",
      purpose: "source",
    }),
    (error) => error.code === "UPLOAD_TYPE_MISMATCH",
  );
  // Fixture PNG 1×1 có pHYs 300 ppi; kiểm thử backend không phụ thuộc frontend Studio.
  const print = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAC0lEQVR42mP8/x8AAwMCAO+/l2cAAAAASUVORK5CYII=', 'base64');
  const printVerified = await validateFileContent({
    buffer: print,
    expectedMimeType: "image/png",
    purpose: "print",
  });
  assert.equal(printVerified.mimeType, "image/png");
  assert.equal(printVerified.width, 1);
  assert.equal(printVerified.height, 1);
  await assert.rejects(
    validateFileContent({ buffer: png, expectedMimeType: "image/png", purpose: "print" }),
    (error) => error.code === "UPLOAD_PRINT_METADATA_INVALID",
  );
});

// Kiểm tra quyền sở hữu trước khi truy cập nội dung file trên R2.

test("complete upload chặn file của chủ khác trước khi đọc R2", async () => {
  let storageReads = 0;
  const restoreModel = replace(fileModel, {
    findOwnedFile: async () => null,
  });
  const restoreStorage = replace(storage, {
    readObject: async () => {
      storageReads += 1;
      return png;
    },
  });
  try {
    await assert.rejects(
      receiveService.completeUpload({
        user: { id: 2 },
        params: { fileId: "7" },
      }),
      (error) => error.status === 404 && error.code === "FILE_NOT_FOUND",
    );
    assert.equal(storageReads, 0);
  } finally {
    restoreModel();
    restoreStorage();
  }
});

// Kiểm tra file chỉ chuyển sang ready sau khi xác minh nội dung và lưu trữ thành công.
test("complete upload chỉ đánh dấu ready sau khi kiểm tra nội dung thành công", async () => {
  let markedReady;
  let promoted;
  let readKey;
  const restoreModel = replace(fileModel, {
    findOwnedFile: async () => ({
      file_id: 7,
      user_id: 2,
      purpose: "source",
      storage_key: "source/test",
      mime_type: "image/png",
      size_bytes: png.length,
      status: "pending",
    }),
    claimFileVerification: async () => true,
    transitionFile: async () => true,
    markFileReady: async (data) => {
      markedReady = data;
      return {
        file_id: 7,
        user_id: 2,
        purpose: "source",
        storage_key: data.storageKey,
        deleted_at: null,
        mime_type: data.mimeType,
        size_bytes: data.sizeBytes,
        width: data.width,
        height: data.height,
        status: "ready",
      };
    },
  });
  const restoreStorage = replace(storage, {
    readObject: async ({ storageKey }) => {
      readKey = storageKey;
      return png;
    },
    promoteObject: async (data) => { promoted = data; },
    deleteObject: async () => {},
  });
  try {
    const result = await receiveService.completeUpload({
      user: { id: 2 },
      params: { fileId: "7" },
    });
    assert.equal(result.status, "ready");
    assert.equal(markedReady.width, 1);
    assert.equal(markedReady.height, 1);
    assert.equal(markedReady.storageKey, promoted.destinationKey);
    assert.equal(readKey, promoted.destinationKey);
    assert.notEqual(promoted.sourceKey, promoted.destinationKey);
    assert.equal(Object.hasOwn(result, "storage_key"), false);
  } finally {
    restoreModel();
    restoreStorage();
  }
});

// Kiểm tra tạo yêu cầu tải preview/print với định dạng PNG và storage key do server quản lý.
test("tạo lượt tải preview và print chỉ nhận PNG, lưu tạm bằng key server", async () => {
  let stored;
  let signed;
  const restoreModel = replace(fileModel, {
    insertFileMetadata: async (data) => {
      stored = data;
      return { file_id: 81, purpose: data.purpose, status: "pending" };
    },
  });
  const restoreStorage = replace(storage, {
    createUploadUrl: async (data) => {
      signed = data;
      return { url: "https://storage.invalid/upload", expiresAt: new Date(0) };
    },
  });
  try {
    const result = await receiveService.receiveUpload({
      user: { id: 2 },
      body: { purpose: "print", mime_type: "image/png", size_bytes: 4096 },
    });
    assert.equal(result.purpose, "print");
    assert.equal(stored.storageKey, signed.storageKey);
    assert.match(stored.storageKey, /^print\/staging\/[0-9a-f-]+$/);
    assert.equal(Object.hasOwn(result, "storage_key"), false);
    await assert.rejects(
      receiveService.receiveUpload({
        user: { id: 2 },
        body: { purpose: "print", mime_type: "image/jpeg", size_bytes: 4096 },
      }),
      (error) => error.code === "UPLOAD_TYPE_UNSUPPORTED",
    );
  } finally {
    restoreModel();
    restoreStorage();
  }
});

// Kiểm tra file vượt dung lượng bị đánh dấu failed và object liên quan được xóa khỏi R2.
test("complete upload đánh dấu failed và xóa object vượt giới hạn", async () => {
  let markedFailed = 0;
  const deletedKeys = [];
  const restoreModel = replace(fileModel, {
    findOwnedFile: async () => ({
      file_id: 7,
      user_id: 2,
      purpose: "source",
      storage_key: "source/test",
      mime_type: "image/png",
      size_bytes: 10_000_001,
      status: "pending",
    }),
    claimFileVerification: async () => true,
    transitionFile: async () => true,
    markFileFailed: async () => {
      markedFailed += 1;
      return true;
    },
  });
  const restoreStorage = replace(storage, {
    promoteObject: async () => {},
    readObject: async () => {
      const error = new Error("over limit");
      error.status = 413;
      error.code = "UPLOAD_SIZE_INVALID";
      throw error;
    },
    deleteObject: async ({ storageKey }) => {
      deletedKeys.push(storageKey);
    },
  });
  try {
    await assert.rejects(
      receiveService.completeUpload({
        user: { id: 2 },
        params: { fileId: "7" },
      }),
      (error) => error.status === 413 && error.code === "UPLOAD_SIZE_INVALID",
    );
    assert.equal(markedFailed, 1);
    assert.equal(deletedKeys.length, 2);
    assert.ok(deletedKeys.includes("source/test"));
    assert.ok(deletedKeys.some((key) => key.startsWith("source/")));
  } finally {
    restoreModel();
    restoreStorage();
  }
});

// Kiểm tra quyền sở hữu, mục đích và trạng thái file trước khi cấp URL đọc riêng tư.
test("đọc file yêu cầu owner, trạng thái ready và purpose riêng tư", async () => {
  let lookup;
  let readUrlCalls = 0;
  const restoreModel = replace(fileModel, {
    findOwnedFile: async (filters) => {
      lookup = filters;
      return null;
    },
  });
  const restoreStorage = replace(storage, {
    createReadUrl: async () => {
      readUrlCalls += 1;
      return { url: "https://signed.invalid/file", expiresAt: new Date(0) };
    },
  });
  try {
    await assert.rejects(
      accessService.readPrivateFile({ user: { id: 2 }, params: { fileId: "7" } }),
      (error) => error.status === 404 && error.code === "FILE_NOT_FOUND",
    );
    assert.deepEqual(lookup, {
      fileId: 7,
      userId: 2,
      purposes: ["source", "preview"],
      statuses: ["ready", "unavailable"],
    });
    assert.equal(readUrlCalls, 0);
  } finally {
    restoreModel();
    restoreStorage();
  }
});

// Kiểm tra lỗi truy cập R2 không làm thay đổi metadata hoặc cấp URL đọc file.
test("đọc file không ký URL khi object R2 timeout và giữ nguyên metadata", async () => {
  let transition;
  let signed = false;
  const restoreModel = replace(fileModel, {
    findOwnedFile: async () => ({ file_id: 7, user_id: 2, purpose: "source", storage_key: "source/7", status: "ready" }),
    transitionFile: async (change) => { transition = change; return true; },
  });
  const restoreStorage = replace(storage, {
    headObject: async () => { throw new Error("R2 unavailable"); },
    createReadUrl: async () => { signed = true; return { url: "https://signed.invalid", expiresAt: new Date(0) }; },
  });
  try {
    await assert.rejects(
      accessService.readPrivateFile({ user: { id: 2 }, params: { fileId: "7" } }),
      (error) => error.status === 503 && error.code === "FILE_UNAVAILABLE",
    );
    assert.equal(transition, undefined);
    assert.equal(signed, false);
  } finally {
    restoreModel();
    restoreStorage();
  }
});

// Kiểm tra giới hạn dung lượng riêng cho preview và khả năng phục hồi sau lỗi truy cập tạm thời.
test("preview 12 MiB phục hồi sau timeout và qua giới hạn theo loại file", async () => {
  const size = 12 * 1024 * 1024;
  const row = { file_id: 7, user_id: 2, purpose: "preview", width: 591,
    size_bytes: size, storage_key: "preview/7", status: "ready" };
  let timeout = true;
  const restoreModel = replace(fileModel, {
    findOwnedFile: async () => row,
    transitionFile: async ({ to }) => { row.status = to; return true; },
  });
  const restoreStorage = replace(storage, {
    headObject: async ({ maxBytes }) => {
      assert.ok(maxBytes >= size);
      if (timeout) throw new Error("timeout");
      return { contentLength: size };
    },
    createReadUrl: async () => ({ url: "https://signed.invalid", expiresAt: new Date(0) }),
  });
  const command = { user: { id: 2 }, params: { fileId: "7" } };
  try {
    await assert.rejects(accessService.readPrivateFile(command), /không truy cập/);
    assert.equal(row.status, "ready");
    timeout = false;
    row.status = "unavailable";
    assert.equal((await accessService.readPrivateFile(command)).size_bytes, size);
    assert.equal(row.status, "ready");
  } finally {
    restoreModel();
    restoreStorage();
  }
});

// Kiểm tra gọi lại complete upload với file ready không thực hiện lại thao tác trên R2.
test("complete upload retry trả lại file ready mà không đọc hoặc ghi lại R2", async () => {
  let storageCalls = 0;
  const restoreModel = replace(fileModel, {
    findOwnedFile: async () => ({
      file_id: 81,
      user_id: 2,
      purpose: "print",
      storage_key: "print/81",
      mime_type: "image/png",
      size_bytes: 4096,
      width: 591,
      height: 1772,
      status: "ready",
      deleted_at: null,
    }),
  });
  const restoreStorage = replace(storage, {
    promoteObject: async () => { storageCalls += 1; },
    readObject: async () => { storageCalls += 1; return Buffer.alloc(1); },
  });
  try {
    const result = await receiveService.completeUpload({
      user: { id: 2 },
      params: { fileId: "81" },
    });
    assert.deepEqual(result, {
      file_id: 81,
      purpose: "print",
      mime_type: "image/png",
      size_bytes: 4096,
      width: 591,
      height: 1772,
      status: "ready",
    });
    assert.equal(storageCalls, 0);
  } finally {
    restoreModel();
    restoreStorage();
  }
});
