// Kiểm thử xuất thiết kế: quyền sở hữu, metadata file, transaction, tính lặp an toàn và tính bất biến của file đã gắn.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createExportService } = require("../src/services/designs/export.service");

const canvasConfig = {
  source_images: [{ file_id: 31, slot_index: 1 }, { file_id: 32, slot_index: 2 }],
};

function fixture({ orderReference = false, versionOverrides = {}, fileOverrides = {} } = {}) {
  const state = {
    committed: 0,
    rolledBack: 0,
    attached: null,
    design: {
      design_id: 17,
      user_id: 2,
      product_id: 1,
      combo_group_id: null,
      created_at: new Date("2026-01-01T00:00:00Z"),
      owner_name: "Customer A",
    },
    version: {
      version_id: 42,
      version_no: 1,
      template_id: 11,
      physical_size: "5x15",
      canvas_config_json: JSON.stringify(canvasConfig),
      preview_file_id: null,
      print_file_id: null,
      ...versionOverrides,
    },
    sourceFiles: [
      { slot_index: 1, file_id: 31, filter_name: "none" },
      { slot_index: 2, file_id: 32, filter_name: "none" },
    ],
  };
  class Transaction {
    async begin() {}
    async commit() { state.committed += 1; }
    async rollback() { state.rolledBack += 1; }
  }
  const files = {
    findOwnedFile: async ({ fileId, userId, purposes }) => {
      if (userId !== 2) return null;
      const purpose = purposes[0];
      const source = fileId === 31 || fileId === 32;
      const output = fileId === 51 || fileId === 52;
      const row = {
        file_id: fileId,
        user_id: 2,
        purpose: source ? "source" : (fileId === 51 ? "preview" : "print"),
        status: "ready",
        deleted_at: null,
        mime_type: source ? "image/jpeg" : "image/png",
        size_bytes: 4096,
        width: source ? 800 : 591,
        height: source ? 600 : 1772,
        ...fileOverrides[fileId],
      };
      return (source || output) && row.purpose === purpose ? row : null;
    },
  };
  const versions = {
    findVersionByPair: async ({ designId, versionId }) => (
      designId === 17 && versionId === 42 ? { ...state.version } : null
    ),
    findOrderReferences: async () => orderReference,
    listVersionSourceFiles: async ({ designId, versionId, userId }) => (
      designId === 17 && versionId === 42 && userId === 2 ? state.sourceFiles : []
    ),
    attachExportFiles: async (data) => {
      if (state.version.preview_file_id !== null || state.version.print_file_id !== null) return null;
      state.attached = data;
      state.version = {
        ...state.version,
        preview_file_id: data.previewFileId,
        print_file_id: data.printFileId,
      };
      return { ...state.version };
    },
  };
  const designs = {
    findOwnedDesignForUpdate: async ({ designId, userId }) => (
      designId === 17 && userId === 2 ? state.design : null
    ),
  };
  const service = createExportService({
    db: { getPool: async () => ({}), sql: { Transaction } },
    designs,
    versions,
    files,
  });
  return { service, state };
}

function command(overrides = {}) {
  return {
    user: { id: 2 },
    params: { designId: "17" },
    body: {
      version_id: 42,
      preview_file_id: 51,
      print_file_id: 52,
      ...overrides,
    },
  };
}

test("export attaches verified preview and print files to the owned version atomically", async () => {
  const { service, state } = fixture();
  const result = await service.exportDesign(command());
  assert.equal(state.committed, 1);
  assert.equal(state.rolledBack, 0);
  assert.deepEqual(state.attached, {
    designId: 17,
    versionId: 42,
    previewFileId: 51,
    printFileId: 52,
  });
  assert.equal(result.design_id, 17);
  assert.equal(result.version_id, 42);
  assert.equal(result.preview_file_id, 51);
  assert.equal(result.print_file_id, 52);
  assert.equal(result.cart_ready, true);
  assert.equal(Object.hasOwn(result, "storage_key"), false);
  assert.equal(Object.hasOwn(result, "production_approved"), false);
});

test("repeating export with the same files is idempotent", async () => {
  const { service, state } = fixture();
  const first = await service.exportDesign(command());
  const second = await service.exportDesign(command());

  assert.equal(first.version_id, second.version_id);
  assert.equal(second.preview_file_id, 51);
  assert.equal(second.print_file_id, 52);
  assert.equal(second.cart_ready, true);
  assert.deepEqual(state.attached, {
    designId: 17,
    versionId: 42,
    previewFileId: 51,
    printFileId: 52,
  });
  assert.equal(state.committed, 2);
  assert.equal(state.rolledBack, 0);
});

test("export rejects wrong owner, purpose, readiness, deletion and print dimensions", async (t) => {
  const cases = [
    ["unowned print", { 52: { user_id: 9 } }],
    ["wrong file purpose", { 52: { purpose: "preview" } }],
    ["not ready", { 52: { status: "pending" } }],
    ["deleted", { 52: { deleted_at: new Date() } }],
    ["wrong print dimensions", { 52: { width: 1181, height: 1772 } }],
    ["preview used as print", { 52: { purpose: "preview" } }],
  ];
  for (const [label, fileOverrides] of cases) {
    await t.test(label, async () => {
      const { service, state } = fixture({ fileOverrides });
      await assert.rejects(
        service.exportDesign(command()),
        (error) => error.status === 422 && error.code === "DESIGN_FILE_METADATA_INVALID",
      );
      assert.equal(state.attached, null);
      assert.equal(state.committed, 0);
      assert.equal(state.rolledBack, 1);
    });
  }
});

test("export requires owned source files and rejects versions already referenced by orders", async () => {
  const missingSource = fixture({ fileOverrides: { 31: { purpose: "preview" } } });
  await assert.rejects(
    missingSource.service.exportDesign(command()),
    (error) => error.status === 422 && error.code === "DESIGN_FILE_METADATA_INVALID",
  );
  assert.equal(missingSource.state.attached, null);

  const ordered = fixture({ orderReference: true });
  await assert.rejects(
    ordered.service.exportDesign(command()),
    (error) => error.status === 409 && error.code === "DESIGN_VERSION_ORDERED",
  );
  assert.equal(ordered.state.attached, null);
});

test("export uses the SQL version-file links as the source of truth", async () => {
  const mismatchedConfig = {
    source_images: [{ file_id: 999, slot_index: 1 }, { file_id: 998, slot_index: 2 }],
  };
  const { service, state } = fixture({
    versionOverrides: { canvas_config_json: JSON.stringify(mismatchedConfig) },
  });
  const result = await service.exportDesign(command());
  assert.equal(state.committed, 1);
  assert.equal(result.version_id, 42);
});

test("export cannot replace files already attached to a version", async () => {
  const { service, state } = fixture({
    versionOverrides: { preview_file_id: 61, print_file_id: 62 },
  });
  await assert.rejects(
    service.exportDesign(command()),
    (error) => error.status === 409 && error.code === "DESIGN_EXPORT_IMMUTABLE",
  );
  assert.equal(state.attached, null);
  assert.equal(state.rolledBack, 1);
});
