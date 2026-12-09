const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { once } = require("node:events");
const { createApp } = require("../src/app");
const { AppError } = require("../src/utils/app-error");
const validator = require("../src/validators/designs/persistence.validator");
const { createPersistenceService } = require("../src/services/designs/persistence.service");
const { createDesignAssetStorage } = require("../src/services/designs/assets-storage.service");

const canvas = {
  attrs: { width: 600, height: 900 },
  className: "Stage",
  children: [],
};
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);
const pngBase64 = png.toString("base64");

function fakeDependencies(overrides = {}) {
  const state = {
    committed: 0,
    rolledBack: 0,
    discarded: 0,
    published: 0,
    insertedVersions: [],
    design: { design_id: 17, user_id: 2, product_id: 7, template_id: "TPL-QR-01", owner_name: "Customer A" },
    latest: { version_id: 42, version_no: 4, canvas_json: JSON.stringify(canvas), preview_url: null, png_url: null },
    ownedDesign: null,
  };
  class Transaction {
    async begin() {}
    async commit() { state.committed += 1; }
    async rollback() { state.rolledBack += 1; }
  }
  const db = {
    getPool: async () => ({}),
    sql: { Transaction },
  };
  const designs = {
    productExists: async () => true,
    insertDesign: async () => ({ design_id: state.design.design_id }),
    findOwnedDesignForUpdate: async ({ designId, userId }) => (
      userId === state.design.user_id && designId === state.design.design_id
        ? state.design
        : null
    ),
    updateDesignTimestamp: async () => {},
    getOwnedDesign: async ({ userId }) => userId === state.design.user_id ? state.ownedDesign : null,
  };
  const versions = {
    insertVersion: async (version) => {
      state.insertedVersions.push(version);
      return { version_id: 100 + version.versionNumber };
    },
    findLatestVersion: async () => state.latest,
    findOwnedVersionAsset: async ({ userId }) => userId === state.design.user_id
      ? { version_no: 1, preview_url: "/api/designs/17/assets/1/preview", png_url: null }
      : null,
  };
  const assets = {
    urlFor: (designId, versionNumber, kind) => `/api/designs/${designId}/assets/${versionNumber}/${kind}`,
    stageAssets: async ({ designId, versionNumber, preview, png: print }) => ({
      preview_url: preview ? `/api/designs/${designId}/assets/${versionNumber}/preview` : null,
      png_url: print ? `/api/designs/${designId}/assets/${versionNumber}/png` : null,
      publish: async () => { state.published += 1; },
      discard: async () => { state.discarded += 1; },
    }),
    readAsset: async () => png,
  };
  const service = createPersistenceService({
    db,
    designs: { ...designs, ...overrides.designs },
    versions: { ...versions, ...overrides.versions },
    assets: { ...assets, ...overrides.assets },
  });
  return { service, state };
}

test("design validator accepts Konva Stage and rejects invalid canvas or immutable owner fields", () => {
  const parsed = validator.createDesign({
    body: {
      product_id: 7,
      template_id: "TPL-QR-01",
      canvas_json: canvas,
      preview_base64: `data:image/png;base64,${pngBase64}`,
    },
  });
  assert.equal(JSON.parse(parsed.canvasJson).className, "Stage");
  assert.deepEqual(parsed.preview, png);
  assert.throws(
    () => validator.createDesign({ body: { product_id: 7, template_id: "TPL-QR-01", canvas_json: "{}" } }),
    (error) => error.status === 400,
  );
  assert.throws(
    () => validator.updateDesign({
      params: { designId: "17" },
      body: { canvas_json: canvas, user_id: 999 },
    }),
    (error) => error.status === 400,
  );
  assert.throws(
    () => validator.createDesign({
      body: { product_id: 7, template_id: "TPL-QR-01", canvas_json: canvas, png_base64: "bm90LXBuZw==" },
    }),
    (error) => error.status === 400,
  );
});

test("create design uses authenticated owner and stores version one transactionally", async () => {
  const { service, state } = fakeDependencies();
  const result = await service.createDesign({
    user: { id: 2, role: "customer" },
    body: {
      product_id: 7,
      template_id: "TPL-QR-01",
      canvas_json: canvas,
      preview_base64: pngBase64,
      png_base64: pngBase64,
    },
  });
  assert.equal(result.design_id, 17);
  assert.equal(result.user_id, 2);
  assert.equal(result.version_number, 1);
  assert.equal(result.preview_url, "/api/designs/17/assets/1/preview");
  assert.equal(state.insertedVersions[0].versionNumber, 1);
  assert.equal(state.committed, 1);
  assert.equal(state.published, 1);
});

test("update increments latest version and refuses another customer's design", async () => {
  const { service, state } = fakeDependencies();
  const result = await service.updateDesign({
    user: { id: 2 },
    params: { designId: "17" },
    body: { canvas_json: canvas, preview_base64: pngBase64, png_base64: pngBase64 },
  });
  assert.equal(result.version_number, 5);
  assert.equal(state.insertedVersions[0].versionNumber, 5);
  assert.equal(state.committed, 1);

  const other = fakeDependencies();
  await assert.rejects(
    other.service.updateDesign({
      user: { id: 3 },
      params: { designId: "17" },
      body: { canvas_json: canvas },
    }),
    (error) => error.status === 404,
  );
  assert.equal(other.state.insertedVersions.length, 0);
  assert.equal(other.state.rolledBack, 1);
});

test("get returns latest owned design and hides other owner's record", async () => {
  const { service, state } = fakeDependencies({
    designs: {
      getOwnedDesign: async ({ userId }) => userId === 2 ? {
        ...stateDesign(),
        version_id: 42,
        version_no: 4,
        canvas_json: JSON.stringify(canvas),
        preview_url: "/images/products/product-07.jpg",
        png_url: "/images/5.png",
      } : null,
    },
  });
  const result = await service.getDesign({ user: { id: 2 }, params: { designId: "17" } });
  assert.equal(result.version_number, 4);
  assert.deepEqual(result.owner, { user_id: 2, display_name: "Customer A" });
  assert.equal(result.png_url, "/images/5.png");
  await assert.rejects(
    service.getDesign({ user: { id: 3 }, params: { designId: "17" } }),
    (error) => error.status === 404,
  );
});

function stateDesign() {
  return {
    design_id: 17,
    user_id: 2,
    product_id: 7,
    template_id: "TPL-QR-01",
    owner_name: "Customer A",
  };
}

test("private asset storage saves stable URLs and refuses ephemeral Vercel fallback", async (t) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "memoria-design-storage-"));
  t.after(async () => fs.rm(root, { recursive: true, force: true }));
  const storage = createDesignAssetStorage({ rootDirectory: root, isVercel: () => false });
  const staged = await storage.stageAssets({
    designId: 17,
    versionNumber: 1,
    preview: png,
    png,
  });
  assert.equal(staged.preview_url, "/api/designs/17/assets/1/preview");
  await staged.publish();
  assert.deepEqual(
    await storage.readAsset({ designId: 17, versionNumber: 1, kind: "png" }),
    png,
  );
  await staged.discard();

  const vercelStorage = createDesignAssetStorage({ rootDirectory: root, isVercel: () => true });
  await assert.rejects(
    vercelStorage.stageAssets({ designId: 17, versionNumber: 2, preview: png, png: null }),
    (error) => error instanceof AppError && error.status === 503,
  );
});

test("seed image URLs resolve to existing public source assets", async () => {
  const root = path.resolve(__dirname, "../..");
  const preview = await fs.readFile(path.join(root, "images/products/product-07.jpg"));
  const print = await fs.readFile(path.join(root, "images/5.png"));
  assert.deepEqual(preview.subarray(0, 3), Buffer.from([0xff, 0xd8, 0xff]));
  assert.deepEqual(print.subarray(0, 8), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
});

test("design and private asset routes require Quang's server session", async () => {
  const server = createApp({ serveFrontend: false }).listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    for (const [url, method] of [
      ["/api/designs", "POST"],
      ["/api/designs/17", "GET"],
      ["/api/designs/17", "PUT"],
      ["/api/designs/17/assets/1/png", "GET"],
    ]) {
      const response = await fetch(base + url, { method });
      assert.equal(response.status, 401, `${method} ${url}`);
      assert.equal((await response.json()).success, false);
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
