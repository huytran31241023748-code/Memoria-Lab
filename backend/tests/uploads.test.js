const { test } = require("node:test");
const assert = require("node:assert/strict");
const fileModel = require("../src/models/uploads/file.model");
const storage = require("../src/services/uploads/r2-storage.service");
const receiveService = require("../src/services/uploads/receive.service");
const accessService = require("../src/services/uploads/access.service");
const { validateFileContent } = require("../src/services/uploads/validation.service");

const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l2cAAAAASUVORK5CYII=",
  "base64",
);

function replace(target, replacements) {
  const originals = {};
  for (const [key, value] of Object.entries(replacements)) {
    originals[key] = target[key];
    target[key] = value;
  }
  return () => Object.assign(target, originals);
}

test("xác minh PNG từ nội dung, không tin MIME khai báo", async () => {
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
  await assert.rejects(
    validateFileContent({
      buffer: png,
      expectedMimeType: "image/png",
      purpose: "print",
    }),
    (error) => error.code === "UPLOAD_PURPOSE_INVALID",
  );
});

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

test("complete upload chỉ đánh dấu ready sau khi kiểm tra nội dung thành công", async () => {
  let markedReady;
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
    markFileReady: async (data) => {
      markedReady = data;
      return {
        file_id: 7,
        purpose: "source",
        mime_type: data.mimeType,
        size_bytes: data.sizeBytes,
        width: data.width,
        height: data.height,
        status: "ready",
      };
    },
  });
  const restoreStorage = replace(storage, {
    readObject: async () => png,
  });
  try {
    const result = await receiveService.completeUpload({
      user: { id: 2 },
      params: { fileId: "7" },
    });
    assert.equal(result.status, "ready");
    assert.equal(markedReady.width, 1);
    assert.equal(markedReady.height, 1);
  } finally {
    restoreModel();
    restoreStorage();
  }
});

test("complete upload đánh dấu failed và xóa object vượt giới hạn", async () => {
  let markedFailed = 0;
  let deleted = 0;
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
    markFileFailed: async () => {
      markedFailed += 1;
    },
  });
  const restoreStorage = replace(storage, {
    readObject: async () => {
      const error = new Error("over limit");
      error.status = 413;
      error.code = "UPLOAD_SIZE_INVALID";
      throw error;
    },
    deleteObject: async () => {
      deleted += 1;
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
    assert.equal(deleted, 1);
  } finally {
    restoreModel();
    restoreStorage();
  }
});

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
      statuses: ["ready"],
    });
    assert.equal(readUrlCalls, 0);
  } finally {
    restoreModel();
    restoreStorage();
  }
});
