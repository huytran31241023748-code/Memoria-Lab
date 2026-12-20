// Kiểm thử lưu thiết kế: validation, liên kết file nguồn, phiên bản, quyền truy cập và rollback transaction.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { once } = require("node:events");
const { Readable } = require("node:stream");
const { createApp } = require("../src/app");
const validator = require("../src/validators/designs/persistence.validator");
const { createPersistenceService } = require("../src/services/designs/persistence.service");

const canvasConfig = {
  source_images: [1, 2, 3].map((slot_index) => ({
    slot_index,
    file_id: null,
    filter: "none",
  })),
  image_transforms: [1, 2, 3].map((slot_index) => ({
    slot_index,
    x: 20,
    y: 30 * slot_index,
    width: 300,
    height: 180,
    crop: { x: 0, y: 0, width: 1, height: 1 },
    rotation: 0,
    z_index: slot_index,
  })),
  text_layers: [
    {
      content: "Kỷ niệm",
      zone: "caption",
      font_family: "Be Vietnam Pro",
      font_size: 20,
      color: "#392F32",
      x: 20,
      y: 600,
      rotation: 0,
      z_index: 4,
    },
  ],
  sticker_layers: [],
  background: { type: "color", value: "#F7EEE8" },
  locked_zones: [
    { id: "qr", x: 259, y: 1440, width: 296, height: 296, locked: true },
  ],
  qr_zone: { enabled: true, x: 259, y: 1440, width: 296, height: 296, locked: true },
};

function fakeDependencies(overrides = {}) {
  const state = {
    committed: 0,
    rolledBack: 0,
    insertedVersions: [],
    fileChecks: [],
    design: {
      design_id: 17,
      user_id: 2,
      product_id: 7,
      combo_group_id: null,
      created_at: new Date("2026-01-01T00:00:00Z"),
      owner_name: "Customer A",
    },
    latest: {
      version_id: 42,
      version_no: 4,
      template_id: 11,
      physical_size: "5x15",
      canvas_config_json: JSON.stringify(canvasConfig),
      preview_file_id: null,
      print_file_id: null,
    },
  };
  class Transaction {
    async begin() {}
    async commit() { state.committed += 1; }
    async rollback() { state.rolledBack += 1; }
  }
  const db = { getPool: async () => ({}), sql: { Transaction } };
  const designs = {
    productExists: async () => true,
    findTemplateForProduct: async ({ templateId, templateCode }) => (
      templateId === 11 || templateCode === "TPL-QR-01"
        ? { template_id: 11, physical_size: "5x15" }
        : null
    ),
    insertComboGroup: async () => ({ combo_group_id: 30 }),
    ownsComboGroup: async () => true,
    insertDesign: async () => ({
      design_id: state.design.design_id,
      created_at: state.design.created_at,
    }),
    findOwnedDesignForUpdate: async ({ designId, userId }) => (
      userId === state.design.user_id && designId === state.design.design_id
        ? state.design
        : null
    ),
    getOwnedDesign: async ({ designId, userId, versionId }) => (
      designId === state.design.design_id
      && userId === state.design.user_id
      && (versionId === null || versionId === state.latest.version_id)
        ? { ...state.design, ...state.latest }
        : null
    ),
    listOwnedDesigns: async ({ userId }) => (
      userId === state.design.user_id
        ? [{
          design_id: state.design.design_id,
          product_id: state.design.product_id,
          created_at: state.design.created_at,
          version_id: state.latest.version_id,
          version_no: state.latest.version_no,
          physical_size: state.latest.physical_size,
        }]
        : []
    ),
  };
  const versions = {
    insertVersion: async (version) => {
      state.insertedVersions.push(version);
      return { version_id: 100 + version.versionNo, created_at: new Date() };
    },
    findLatestVersion: async () => state.latest,
    findVersionByPair: async ({ designId, versionId }) => (
      designId === state.design.design_id && versionId === state.latest.version_id
        ? { ...state.latest }
        : null
    ),
  };
  const files = {
    findOwnedFile: async ({ fileId, userId, purposes, statuses }) => {
      state.fileChecks.push({ fileId, userId, purposes, statuses });
      return userId === state.design.user_id && (
        (fileId === 21 && purposes.includes("preview"))
        || (fileId === 22 && purposes.includes("print"))
        || (fileId === 31 && purposes.includes("source"))
      ) ? { file_id: fileId } : null;
    },
  };
  const service = createPersistenceService({
    db,
    designs: { ...designs, ...overrides.designs },
    versions: { ...versions, ...overrides.versions },
    files: { ...files, ...overrides.files },
  });
  return { service, state };
}

test("design validator accepts canonical canvas config and rejects legacy or invalid fields", () => {
  const parsed = validator.createDesign({
    body: { product_id: 7, template_id: 11, canvas_config_json: canvasConfig },
  });
  assert.equal(JSON.parse(parsed.canvasConfigJson).source_images.length, 3);
  assert.equal(parsed.templateId, 11);
  assert.equal(parsed.previewFileId, null);
  assert.equal(parsed.printFileId, null);
  assert.throws(
    () => validator.createDesign({
      body: {
        product_id: 7,
        template_id: 11,
        canvas_config_json: canvasConfig,
        preview_file_id: 21,
      },
    }),
    (error) => error.status === 400 && /API hoàn tất xuất/.test(error.message),
  );

  assert.throws(
    () => validator.createDesign({
      body: { product_id: 7, template_id: 11, canvas_json: canvasConfig },
    }),
    (error) => error.status === 400,
  );
  assert.throws(
    () => validator.createDesign({
      body: {
        product_id: 7,
        template_id: 11,
        canvas_config_json: { ...canvasConfig, qr_zone: { ...canvasConfig.qr_zone, locked: false } },
      },
    }),
    (error) => error.status === 400,
  );
  assert.throws(
    () => validator.createDesign({
      body: {
        product_id: 1,
        template_id: 11,
        canvas_config_json: canvasConfig,
      },
    }),
    (error) => error.status === 400,
  );
  assert.throws(
    () => validator.updateDesign({
      params: { designId: "17" },
      body: { version_id: 42, product_id: 999 },
    }),
    (error) => error.status === 400,
  );
});

test("SQL seed canvas JSON satisfies the product 7 Studio schema", () => {
  const seedPath = path.join(__dirname, "../database/migrations/designs-seed.sql");
  const seedSql = fs.readFileSync(seedPath, "utf8");
  const match = seedSql.match(/DECLARE @canvas_config_json NVARCHAR\(MAX\) =\s*N'([\s\S]*?)';/);
  assert.ok(match, "seed must declare its JSON fixture");
  const config = JSON.parse(match[1]);
  assert.doesNotThrow(() => validator.validateCanvasConfig(config, 7));
});

test("Studio SVG sticker markers remain valid under the canonical canvas JSON contract", () => {
  const config = {
    ...canvasConfig,
    text_layers: [{
      content: "[[sticker:heart-pink]]",
      zone: "free",
      font_family: "Studio sticker",
      font_size: 82,
      color: "#ec5d91",
      x: 50,
      y: 120,
      rotation: 0,
      z_index: 4,
    }],
    qr_zone: null,
  };
  assert.doesNotThrow(() => validator.validateCanvasConfig(config, 1));
});

test("create writes canonical design and v1 with nullable file references in one transaction", async () => {
  const { service, state } = fakeDependencies();
  const result = await service.createDesign({
    user: { id: 2, role: "customer", display_name: "Customer A" },
    body: { product_id: 7, template_code: "TPL-QR-01", canvas_config_json: canvasConfig },
  });
  assert.equal(result.design_id, 17);
  assert.equal(result.user_id, 2);
  assert.equal(result.combo_group_id, null);
  assert.equal(result.version_no, 1);
  assert.equal(result.template_id, 11);
  assert.equal(result.preview_file_id, null);
  assert.equal(result.print_file_id, null);
  assert.deepEqual(JSON.parse(result.canvas_config_json), canvasConfig);
  assert.equal(state.insertedVersions[0].versionNo, 1);
  assert.equal(state.insertedVersions[0].templateId, 11);
  assert.equal(state.committed, 1);
});

test("updating an existing draft keeps the exact saved template, size, and slot count", async () => {
  const { service, state } = fakeDependencies({ designs: {
    findTemplateForProduct: async ({ templateId, savedTemplateId }) => {
      assert.equal(templateId, 11);
      assert.equal(savedTemplateId, 11);
      return { template_id: 11, physical_size: "10x15" };
    },
  } });
  state.design.product_id = 2;
  const { createCanvasConfig } = await import("../../js/studio/state.js");
  const config = createCanvasConfig(1);
  config.image_transforms[0].width *= 1.1;
  state.latest.canvas_config_json = JSON.stringify(config);
  const command = { user: { id: 2 }, params: { designId: "17" },
    body: { version_id: 42, template_id: 11, canvas_config_json: config } };
  const saved = await service.updateDesign(command);
  assert.equal(saved.physical_size, "5x15");
  assert.equal(saved.template_id, 11);
  assert.deepEqual(JSON.parse(saved.canvas_config_json), config);
  await assert.rejects(service.updateDesign({
    ...command, body: { ...command.body, canvas_config_json: createCanvasConfig(2) },
  }), /Số ảnh nguồn không hợp lệ/);
});

test("update checks design/version pair and creates the next draft version", async () => {
  const { service, state } = fakeDependencies();
  const result = await service.updateDesign({
    user: { id: 2 },
    params: { designId: "17" },
    body: {
      version_id: 42,
      template_id: 11,
      canvas_config_json: canvasConfig,
    },
  });
  assert.equal(result.version_no, 5);
  assert.equal(result.version_id, 105);
  assert.equal(state.insertedVersions[0].versionNo, 5);
  assert.equal(state.insertedVersions[0].previewFileId, null);
  assert.equal(state.insertedVersions[0].printFileId, null);
  assert.deepEqual(state.fileChecks, []);
  assert.equal(state.committed, 1);

  const other = fakeDependencies();
  await assert.rejects(
    other.service.updateDesign({
      user: { id: 3 },
      params: { designId: "17" },
      body: { version_id: 42, template_id: 11, canvas_config_json: canvasConfig },
    }),
    (error) => error.status === 404,
  );
  assert.equal(other.state.insertedVersions.length, 0);
  assert.equal(other.state.rolledBack, 1);

  const wrongPair = fakeDependencies();
  await assert.rejects(
    wrongPair.service.updateDesign({
      user: { id: 2 },
      params: { designId: "17" },
      body: { version_id: 43, template_id: 11, canvas_config_json: canvasConfig },
    }),
    (error) => error.status === 404,
  );
  assert.equal(wrongPair.state.insertedVersions.length, 0);
});

test("create validates source image IDs through the owned ready Files records", async () => {
  const { service, state } = fakeDependencies();
  const withSourceFile = {
    ...canvasConfig,
    source_images: canvasConfig.source_images.map((image, index) => (
      index === 0 ? { ...image, file_id: 31 } : image
    )),
  };
  await service.createDesign({
    user: { id: 2, role: "customer", display_name: "Customer A" },
    body: { product_id: 7, template_id: 11, canvas_config_json: withSourceFile },
  });
  assert.deepEqual(state.fileChecks, [
    { fileId: 31, userId: 2, purposes: ["source"], statuses: ["ready"] },
  ]);
});

test("update rejects direct output file references so versions can only be finalized through export", async () => {
  const { service, state } = fakeDependencies({
    files: { findOwnedFile: async () => null },
  });
  await assert.rejects(
    service.updateDesign({
      user: { id: 2 },
      params: { designId: "17" },
      body: {
        version_id: 42,
        template_id: 11,
        canvas_config_json: canvasConfig,
        preview_file_id: 21,
      },
    }),
    (error) => error.status === 400 && error.code === "INVALID_DESIGN",
  );
  assert.equal(state.insertedVersions.length, 0);
  assert.equal(state.rolledBack, 0);
});

test("get returns canonical latest version only for its owner", async () => {
  const { service } = fakeDependencies();
  const result = await service.getDesign({ user: { id: 2 }, params: { designId: "17" } });
  assert.equal(result.version_no, 4);
  assert.equal(result.template_id, 11);
  assert.equal(result.preview_file_id, null);
  assert.deepEqual(result.owner, { user_id: 2, display_name: "Customer A" });
  assert.deepEqual(JSON.parse(result.canvas_config_json), canvasConfig);
  await assert.rejects(
    service.getDesign({ user: { id: 3 }, params: { designId: "17" } }),
    (error) => error.status === 404,
  );
  await assert.rejects(
    service.getDesign({
      user: { id: 2 },
      params: { designId: "17" },
      query: { version_id: "41" },
    }),
    (error) => error.status === 404,
  );
});

test("design asset streams only the owner's ready file and never returns its storage key", async () => {
  let storageKey;
  const service = createPersistenceService({
    versions: { findPaidOrderReference: async () => true },
    designs: {
      getOwnedDesign: async ({ userId, versionId }) => userId === 2 && versionId === 42
        ? { version_id: 42, preview_file_id: 21, print_file_id: 22 }
        : null,
    },
    files: {
      findOwnedFile: async ({ fileId, userId, purposes, statuses }) => ({
        file_id: fileId,
        user_id: userId,
        purpose: purposes[0],
        status: statuses[0],
        deleted_at: null,
        mime_type: "image/png",
        size_bytes: 3,
        width: 591,
        height: 1772,
        storage_key: "print/internal-key",
      }),
    },
    fileStorage: {
      readObjectStream: async ({ storageKey: key }) => {
        storageKey = key;
        return { body: Readable.from([Buffer.from("png")]), contentLength: 3 };
      },
    },
  });
  const asset = await service.getDesignAsset({
    user: { id: 2 },
    params: { designId: "17", versionId: "42", kind: "print" },
  });
  assert.equal(storageKey, "print/internal-key");
  assert.equal(asset.mimeType, "image/png");
  assert.equal(asset.contentLength, 3);
  assert.equal(Object.hasOwn(asset, "storage_key"), false);

  await assert.rejects(
    service.getDesignAsset({
      user: { id: 3 },
      params: { designId: "17", versionId: "42", kind: "print" },
    }),
    (error) => error.status === 404,
  );
});

test("list returns only the authenticated customer's saved designs", async () => {
  const { service } = fakeDependencies();
  const designs = await service.listDesigns({ user: { id: 2 } });
  assert.deepEqual(designs, [{
    design_id: 17,
    product_id: 7,
    created_at: new Date("2026-01-01T00:00:00Z"),
    version_id: 42,
    version_no: 4,
    physical_size: "5x15",
    cart_ready: false,
  }]);
  assert.deepEqual(await service.listDesigns({ user: { id: 3 } }), []);
  await assert.rejects(
    service.listDesigns({ user: null }),
    (error) => error.status === 401 && error.code === "AUTH_REQUIRED",
  );
});

test("design routes require Quang's server session", async () => {
  const server = createApp({ serveFrontend: false }).listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    for (const [url, method] of [
      ["/api/designs", "POST"],
      ["/api/designs", "GET"],
      ["/api/designs/17", "GET"],
      ["/api/designs/17", "PUT"],
      ["/api/designs/17/assets/42/print", "GET"],
      ["/api/designs/17/export", "POST"],
    ]) {
      const response = await fetch(base + url, { method });
      assert.equal(response.status, 401, `${method} ${url}`);
      assert.equal((await response.json()).success, false);
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});


test("SP4 requires one slot and SP6 requires three, including empty draft slots", () => {
  const configFor = count => ({
    ...canvasConfig,
    source_images: Array.from({ length: count }, (_, i) => ({ slot_index: i + 1, file_id: null, filter: "none" })),
    image_transforms: Array.from({ length: count }, (_, i) => ({ ...canvasConfig.image_transforms[0], slot_index: i + 1 })),
    qr_zone: null,
  });
  for (const [productId, count] of [[4, 1], [6, 3]]) {
    assert.doesNotThrow(() => validator.createDesign({ body: { product_id: productId, template_id: 11, canvas_config_json: configFor(count) } }));
  }
  for (const [productId, count] of [[4, 2], [4, 4], [6, 2], [6, 4], [6, 8]]) {
    assert.throws(() => validator.createDesign({ body: { product_id: productId, template_id: 11, canvas_config_json: configFor(count) } }), /Số ảnh nguồn/);
  }
});

for (const operation of ['create','update']) {
  for (const failedLink of ['source','sticker']) {
    test(operation + ' rolls back when ' + failedLink + ' linking fails and preserves complete canvas input', async () => {
      const {AppError}=require('../src/utils/app-error'); let captured,transaction;
      const {service,state}=fakeDependencies({versions:{insertVersion:async (input,tx)=>{
        captured=input;transaction=tx;throw new AppError(503,'DESIGN_STORAGE_UNAVAILABLE','link failed');
      }}});
      const config=structuredClone(canvasConfig); config.source_images[0].file_id=31;
      config.text_layers[0].content='[[sticker:heart-pink]]';
      const command={user:{id:2},body:{template_id:11,canvas_config_json:config}};
      if(operation==='create')command.body.product_id=7;
      else {command.params={designId:'17'};command.body.version_id=42;}
      await assert.rejects(service[operation+'Design'](command),error=>error.code==='DESIGN_STORAGE_UNAVAILABLE');
      assert.equal(captured.userId,2); assert.ok(transaction);
      const stored=JSON.parse(captured.canvasConfigJson);
      assert.equal(stored.source_images[0].file_id,31); assert.equal(stored.text_layers[0].content,'[[sticker:heart-pink]]');
      assert.equal(state.committed,0); assert.equal(state.rolledBack,1);
    });
  }
}
