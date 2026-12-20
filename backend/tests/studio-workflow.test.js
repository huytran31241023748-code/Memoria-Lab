const { test } = require("node:test");
const assert = require("node:assert/strict");
const { Readable } = require("node:stream");
const { createPersistenceService } = require("../src/services/designs/persistence.service");
const { createExportService } = require("../src/services/designs/export.service");
const studioModules = import("../../js/studio/index.js");

const USER_A = 2;
const USER_B = 3;
const PRODUCTS = {
  1: { templateCode: "TPL-PS-01", physicalSize: "5x15", pixels: [591, 1772] },
  2: { templateCode: "TPL-PS-02", physicalSize: "5x15", pixels: [591, 1772] },
  3: { templateCode: "TPL-PC-01", physicalSize: "10x15", pixels: [1181, 1772] },
  5: { templateCode: "TPL-CD-01", physicalSize: "A5", pixels: [1748, 2480] },
};

async function makeConfig(productId, sourceFileIds) {
  const { createCanvasConfig } = await studioModules;
  const config = createCanvasConfig(productId);
  config.source_images = config.source_images.map((source, index) => ({
    ...source,
    file_id: sourceFileIds[index],
    filter: ["Gốc", "Vintage", "Trắng đen", "Ấm"][index % 4],
  }));
  config.image_transforms = config.image_transforms.map((transform, index) => ({
    ...transform,
    x: transform.x + 7 + index,
    y: transform.y + 9 + index,
    crop: { x: 0.1 + index / 100, y: 0.2, width: 0.75, height: 0.7 },
    rotation: index * 3,
    z_index: config.source_images.length - index,
  }));
  config.text_layers = [
    {
      content: `Lời nhắn SP${productId}`,
      zone: "caption",
      font_family: "Poppins",
      font_size: 28,
      color: "#8C4A60",
      x: 42,
      y: 1600,
      rotation: 0,
      z_index: config.source_images.length + 1,
    },
    {
      content: "[[sticker:heart-pink]]",
      zone: "free",
      font_family: "Studio sticker",
      font_size: 82,
      color: "#ec5d91",
      x: 88,
      y: 240,
      rotation: 12,
      z_index: config.source_images.length + 2,
    },
  ];
  config.background = {
    type: "color",
    value: "#F5C9D7",
  };
  return config;
}

function createWorkflow({ fileOverrides = {} } = {}) {
  const state = {
    designs: new Map(),
    versions: new Map(),
    files: new Map(),
    nextDesignId: 100,
    nextVersionId: 1000,
    committed: 0,
    rolledBack: 0,
    storageReads: 0,
  };

  class Transaction {
    async begin() {}
    async commit() { state.committed += 1; }
    async rollback() { state.rolledBack += 1; }
  }

  const templateIds = new Map(Object.keys(PRODUCTS).map((id, index) => [
    PRODUCTS[id].templateCode,
    200 + index,
  ]));

  function getVersions(designId) {
    return state.versions.get(designId) || [];
  }

  function findVersion(designId, versionId = null) {
    const versions = getVersions(designId);
    return versionId === null
      ? versions.at(-1) || null
      : versions.find((version) => version.version_id === versionId) || null;
  }

  const designs = {
    productExists: async ({ productId }) => Object.hasOwn(PRODUCTS, productId),
    findTemplateForProduct: async ({ templateId, templateCode, productId }) => {
      const product = PRODUCTS[productId];
      if (!product || (templateCode && product.templateCode !== templateCode)
        || (templateId && templateIds.get(product.templateCode) !== templateId)) return null;
      return {
        template_id: templateIds.get(product.templateCode),
        physical_size: product.physicalSize,
      };
    },
    insertDesign: async ({ userId, productId }) => {
      const design = {
        design_id: state.nextDesignId++,
        user_id: userId,
        product_id: productId,
        combo_group_id: null,
        created_at: new Date("2026-12-10T00:00:00Z"),
        owner_name: "Customer A",
      };
      state.designs.set(design.design_id, design);
      state.versions.set(design.design_id, []);
      return design;
    },
    findOwnedDesignForUpdate: async ({ designId, userId }) => {
      const design = state.designs.get(designId);
      return design?.user_id === userId ? { ...design } : null;
    },
    getOwnedDesign: async ({ designId, userId, versionId = null }) => {
      const design = state.designs.get(designId);
      const version = findVersion(designId, versionId);
      if (!design || design.user_id !== userId || !version) return null;
      return {
        ...design,
        ...version,
        cart_ready: version.preview_file_id !== null
          && version.print_file_id !== null
          && state.files.get(version.preview_file_id)?.status === "ready"
          && state.files.get(version.print_file_id)?.status === "ready",
      };
    },
  };

  const versions = {
    insertVersion: async (input) => {
      const version = {
        version_id: state.nextVersionId++,
        version_no: input.versionNo,
        template_id: input.templateId,
        physical_size: input.physicalSize,
        canvas_config_json: input.canvasConfigJson,
        preview_file_id: input.previewFileId,
        print_file_id: input.printFileId,
        created_at: new Date("2026-12-10T00:00:00Z"),
      };
      state.versions.get(input.designId).push(version);
      return { ...version };
    },
    findLatestVersion: async ({ designId }) => {
      const version = findVersion(designId);
      return version ? { ...version } : null;
    },
    findVersionByPair: async ({ designId, versionId }) => {
      const version = findVersion(designId, versionId);
      return version ? { ...version } : null;
    },
    listVersionSourceFiles: async ({ designId, versionId, userId }) => {
      const design = state.designs.get(designId);
      const version = findVersion(designId, versionId);
      if (!design || design.user_id !== userId || !version) return [];
      return JSON.parse(version.canvas_config_json).source_images
        .filter((image) => image.file_id !== null)
        .map((image) => ({ slot_index: image.slot_index, file_id: image.file_id, filter_name: image.filter }));
    },
    findOrderReferences: async () => false,
    attachExportFiles: async ({ designId, versionId, previewFileId, printFileId }) => {
      const version = findVersion(designId, versionId);
      if (!version || version.preview_file_id !== null || version.print_file_id !== null) return null;
      version.preview_file_id = previewFileId;
      version.print_file_id = printFileId;
      return { ...version };
    },
  };

  const files = {
    findOwnedFile: async ({ fileId, userId, purposes, statuses }) => {
      const file = state.files.get(fileId);
      if (!file || file.user_id !== userId || file.deleted_at !== null
        || !purposes.includes(file.purpose) || !statuses.includes(file.status)) return null;
      return { ...file };
    },
  };

  for (const [productIdText, product] of Object.entries(PRODUCTS)) {
    const productId = Number(productIdText);
    const slots = productId === 1 ? 3 : productId === 5 ? 1 : 4;
    for (let slot = 1; slot <= slots; slot += 1) {
      const fileId = productId * 100 + slot;
      state.files.set(fileId, {
        file_id: fileId,
        user_id: USER_A,
        purpose: "source",
        status: "ready",
        deleted_at: null,
        mime_type: "image/jpeg",
        size_bytes: 4096,
        width: 1200,
        height: 800,
      });
    }
    const previewId = 7000 + productId * 2;
    const printId = previewId + 1;
    for (const [fileId, purpose] of [[previewId, "preview"], [printId, "print"]]) {
      state.files.set(fileId, {
        file_id: fileId,
        user_id: USER_A,
        purpose,
        status: "ready",
        deleted_at: null,
        mime_type: "image/png",
        size_bytes: 4096,
        width: product.pixels[0],
        height: product.pixels[1],
        ...fileOverrides[fileId],
      });
    }
  }

  const db = { getPool: async () => ({}), sql: { Transaction } };
  const persistence = createPersistenceService({ db, designs, versions, files });
  const exportService = createExportService({ db, designs, versions, files });
  const fileStorage = {
    readObjectStream: async () => {
      state.storageReads += 1;
      return { body: Readable.from([Buffer.from("png")]), contentLength: 3 };
    },
  };
  const persistenceWithStorage = createPersistenceService({
    db,
    designs,
    versions,
    files,
    fileStorage,
  });
  return { state, persistence, persistenceWithStorage, exportService, files };
}

function user(id = USER_A) {
  return { id, role: "customer", display_name: id === USER_A ? "Customer A" : "Customer B" };
}

function fileIdsFor(productId) {
  const previewFileId = 7000 + productId * 2;
  return { previewFileId, printFileId: previewFileId + 1 };
}

async function createDraft(workflow, productId, config) {
  const product = PRODUCTS[productId];
  return workflow.persistence.createDesign({
    user: user(),
    body: {
      product_id: productId,
      template_code: product.templateCode,
      canvas_config_json: config,
    },
  });
}

async function exportDraft(workflow, design, productId, actor = user()) {
  const { previewFileId, printFileId } = fileIdsFor(productId);
  return workflow.exportService.exportDesign({
    user: actor,
    params: { designId: String(design.design_id) },
    body: {
      version_id: design.version_id,
      preview_file_id: previewFileId,
      print_file_id: printFileId,
    },
  });
}

test("v1 reopen, export, and immutable v2 workflow round-trip every supported Studio product", async (t) => {
  const modules = await studioModules;
  for (const productId of [1, 2, 3, 5]) {
    await t.test(`SP${productId}`, async () => {
      const workflow = createWorkflow();
      const sourceIds = Array.from({ length: modules.STUDIO_PRODUCTS[productId].slots }, (_, index) => (
        productId * 100 + index + 1
      ));
      const v1Config = await makeConfig(productId, sourceIds);
      const v1 = await createDraft(workflow, productId, v1Config);

      assert.equal(v1.version_no, 1);
      assert.equal(v1.physical_size, PRODUCTS[productId].physicalSize);
      assert.equal(v1.preview_file_id, null);
      assert.equal(v1.print_file_id, null);
      const reopened = await workflow.persistence.getDesign({
        user: user(),
        params: { designId: String(v1.design_id) },
        query: { version_id: String(v1.version_id) },
      });
      assert.deepEqual(JSON.parse(reopened.canvas_config_json), v1Config);

      const { loadStudioDesign } = await import("../../js/studio/persistence.js");
      const frontendDesign = await loadStudioDesign(v1.design_id, async () => ({
        success: true,
        data: reopened,
      }));
      assert.equal(frontendDesign.product_id, productId);
      assert.equal(frontendDesign.physical_size, PRODUCTS[productId].physicalSize);
      assert.deepEqual(frontendDesign.canvas_config, v1Config);

      const readyV1 = await exportDraft(workflow, v1, productId);
      assert.equal(readyV1.cart_ready, true);
      assert.equal(readyV1.preview_file_id, fileIdsFor(productId).previewFileId);
      assert.equal(readyV1.print_file_id, fileIdsFor(productId).printFileId);

      const v2Config = structuredClone(v1Config);
      v2Config.text_layers[0].content = `Lời nhắn v2 SP${productId}`;
      v2Config.background.value = "#FFFFFF";
      const v2 = await workflow.persistence.updateDesign({
        user: user(),
        params: { designId: String(v1.design_id) },
        body: {
          version_id: v1.version_id,
          template_code: PRODUCTS[productId].templateCode,
          canvas_config_json: v2Config,
        },
      });
      assert.equal(v2.version_no, 2);
      assert.equal(v2.preview_file_id, null);
      assert.equal(v2.print_file_id, null);

      const reopenedV1 = await workflow.persistence.getDesign({
        user: user(),
        params: { designId: String(v1.design_id) },
        query: { version_id: String(v1.version_id) },
      });
      const reopenedV2 = await workflow.persistence.getDesign({
        user: user(),
        params: { designId: String(v1.design_id) },
        query: { version_id: String(v2.version_id) },
      });
      assert.equal(reopenedV1.cart_ready, true);
      assert.equal(reopenedV1.preview_file_id, readyV1.preview_file_id);
      assert.equal(reopenedV1.print_file_id, readyV1.print_file_id);
      assert.deepEqual(JSON.parse(reopenedV1.canvas_config_json), v1Config);
      assert.deepEqual(JSON.parse(reopenedV2.canvas_config_json), v2Config);
      assert.equal(reopenedV2.physical_size, PRODUCTS[productId].physicalSize);
    });
  }
});

test("Studio opening rejects cross-product canvas payloads and unknown products", async () => {
  const { loadStudioDesign, createCanvasConfig } = await studioModules;
  const response = (design) => async () => ({ success: true, data: design });
  const sp2Mismatch = {
    design_id: 1,
    version_id: 2,
    version_no: 1,
    product_id: 2,
    template_id: 202,
    physical_size: "5x15",
    canvas_config_json: JSON.stringify(createCanvasConfig(1)),
  };
  await assert.rejects(
    loadStudioDesign(1, response(sp2Mismatch)),
    /không khớp bố cục/,
  );
  for (const productId of [99]) {
    await assert.rejects(
      loadStudioDesign(1, response({
        ...sp2Mismatch,
        product_id: productId,
      })),
      new RegExp(`SP${productId}.*SP1–SP8`),
    );
  }
  for (const productId of [1, 2, 3, 5]) {
    const product = (await studioModules).STUDIO_PRODUCTS[productId];
    const config = createCanvasConfig(productId);
    const loaded = await loadStudioDesign(1, response({
      design_id: 1,
      version_id: 2,
      version_no: 1,
      product_id: productId,
      template_id: 200 + [1, 2, 3, 5].indexOf(productId),
      physical_size: product.physicalSize,
      canvas_config_json: JSON.stringify(config),
    }));
    assert.equal(loaded.product_id, productId);
  }
});

test("User B cannot read, update, export, or stream User A's design assets", async () => {
  const workflow = createWorkflow();
  const { STUDIO_PRODUCTS } = await studioModules;
  const productId = 1;
  const config = await makeConfig(productId, [101, 102, 103]);
  const design = await createDraft(workflow, productId, config);
  const updateCommand = {
    user: user(USER_B),
    params: { designId: String(design.design_id) },
    body: {
      version_id: design.version_id,
      template_code: STUDIO_PRODUCTS[productId].templateCode,
      canvas_config_json: config,
    },
  };

  await assert.rejects(
    workflow.persistence.getDesign({
      user: user(USER_B),
      params: { designId: String(design.design_id) },
    }),
    (error) => error.status === 404,
  );
  await assert.rejects(
    workflow.persistence.updateDesign(updateCommand),
    (error) => error.status === 404,
  );
  await assert.rejects(
    exportDraft(workflow, design, productId, user(USER_B)),
    (error) => error.status === 404,
  );
  await assert.rejects(
    workflow.persistenceWithStorage.getDesignAsset({
      user: user(USER_B),
      params: {
        designId: String(design.design_id),
        versionId: String(design.version_id),
        kind: "print",
      },
    }),
    (error) => error.status === 404,
  );
  assert.equal(workflow.state.storageReads, 0);
  assert.equal(workflow.state.versions.get(design.design_id).length, 1);
});

test("export refuses missing, pending, wrong-purpose, and foreign-owner output files", async (t) => {
  for (const [label, mutate] of [
    ["missing preview", (files, ids) => files.state.files.delete(ids.previewFileId)],
    ["preview not ready", (files, ids) => { files.state.files.get(ids.previewFileId).status = "pending"; }],
    ["print file has preview purpose", (files, ids) => { files.state.files.get(ids.printFileId).purpose = "preview"; }],
    ["preview belongs to another user", (files, ids) => { files.state.files.get(ids.previewFileId).user_id = USER_B; }],
  ]) {
    await t.test(label, async () => {
      const workflow = createWorkflow();
      const config = await makeConfig(1, [101, 102, 103]);
      const design = await createDraft(workflow, 1, config);
      mutate(workflow, fileIdsFor(1));
      await assert.rejects(
        exportDraft(workflow, design, 1),
        (error) => error.status === 422 && error.code === "DESIGN_FILE_METADATA_INVALID",
      );
      const unchanged = workflow.state.versions.get(design.design_id)[0];
      assert.equal(unchanged.preview_file_id, null);
      assert.equal(unchanged.print_file_id, null);
      assert.equal(workflow.state.rolledBack, 1);
    });
  }
});

test("a failed output upload leaves the saved version as draft and never calls export", async () => {
  const { createStudioState } = await studioModules;
  const { saveStudioDesign, finalizeStudioExport } = await import("../../js/studio/persistence.js");
  const workflow = createWorkflow();
  const config = await makeConfig(1, [101, 102, 103]);
  const state = createStudioState({ productId: 1 });
  let exportCalled = false;
  const request = async (route, options) => {
    if (route === "designs" && options.method === "POST") {
      return {
        success: true,
        data: await createDraft(workflow, 1, JSON.parse(options.body).canvas_config_json),
      };
    }
    if (route.endsWith("/export")) {
      exportCalled = true;
      return { success: true, data: {} };
    }
    throw new Error(`Unexpected route: ${route}`);
  };
  const saved = await saveStudioDesign(state, config, request);
  assert.equal(saved.version_no, 1);
  assert.equal(saved.preview_file_id, null);
  assert.equal(saved.print_file_id, null);

  await assert.rejects(
    finalizeStudioExport(
      { designId: saved.design_id },
      saved.version_id,
      { preview: {}, print: {} },
      {
        request,
        uploadArtifact: async (_blob, purpose) => {
          if (purpose === "print") throw new Error("simulated R2 upload failure");
          return { file_id: 701 };
        },
      },
    ),
    /simulated R2 upload failure/,
  );

  const persisted = await workflow.persistence.getDesign({
    user: user(),
    params: { designId: String(saved.design_id) },
  });
  assert.equal(persisted.version_no, 1);
  assert.equal(persisted.preview_file_id, null);
  assert.equal(persisted.print_file_id, null);
  assert.equal(persisted.cart_ready, false);
  assert.equal(exportCalled, false);
});


// Giỏ cho phép lưu bản nháp để chỉnh sau; chỉ cho thanh toán khi cả hai tệp đã sẵn sàng.
function exposeWorkflowVersionToCart(t, workflow) {
  const model = require('../src/models/cart/cart.model');
  t.mock.method(model, 'findOwnedDesignVersion', async ({userId, productId, designId, versionId}) => {
    const design = workflow.state.designs.get(designId);
    const version = workflow.state.versions.get(designId)?.find(row => row.version_id === versionId);
    if (!design || design.user_id !== userId || design.product_id !== productId || !version) return null;
    const found = {...version, combo_group_id: null};
    for (const kind of ['preview', 'print']) {
      const file = workflow.state.files.get(version[kind + '_file_id']);
      found[kind + '_purpose'] = file?.purpose;
      found[kind + '_status'] = file?.status;
      found[kind + '_owner'] = file?.user_id;
      found[kind + '_deleted_at'] = file?.deleted_at;
    }
    return found;
  });
}

test('Studio exported versions satisfy checkout readiness for SP1/2/3/5', async t => {
  const {requireReadyDesign} = require('../src/services/cart/line-check.service');
  const modules = await studioModules;
  const workflow = createWorkflow();
  exposeWorkflowVersionToCart(t, workflow);
  for (const productId of [1, 2, 3, 5]) {
    const sources = Array.from({length: modules.STUDIO_PRODUCTS[productId].slots}, (_, i) => productId * 100 + i + 1);
    const design = await createDraft(workflow, productId, await makeConfig(productId, sources));
    await exportDraft(workflow, design, productId);
    const ready = await requireReadyDesign({userId: USER_A, productId, designId: design.design_id, versionId: design.version_id});
    assert.equal(ready.print_file_id, fileIdsFor(productId).printFileId);
    await assert.rejects(requireReadyDesign({userId: USER_B, productId, designId: design.design_id, versionId: design.version_id}), {code:'CART_DESIGN_NOT_FOUND'});
  }
});

test('Studio draft can remain in cart but checkout rejects it until export is ready', async t => {
  const {requireOwnedDesign, requireReadyDesign} = require('../src/services/cart/line-check.service');
  const workflow = createWorkflow();
  exposeWorkflowVersionToCart(t, workflow);
  const design = await createDraft(workflow, 1, await makeConfig(1, [101,102,103]));
  const selection = {userId:USER_A,productId:1,designId:design.design_id,versionId:design.version_id};
  assert.ok(await requireOwnedDesign(selection));
  await assert.rejects(requireReadyDesign(selection), {code:'CART_DESIGN_NOT_READY'});
  await exportDraft(workflow, design, 1);
  assert.ok(await requireReadyDesign(selection));
  workflow.state.files.get(fileIdsFor(1).printFileId).status = 'failed';
  await assert.rejects(requireReadyDesign(selection), {code:'CART_DESIGN_NOT_READY'});
});
