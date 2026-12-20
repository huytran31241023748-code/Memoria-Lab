// Kiểm thử tích hợp Studio: mẫu và lớp thiết kế, xuất PNG, Photobooth, combo và phiên bản trong giỏ hàng.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM } = require("jsdom");

const root = path.resolve(__dirname, "../..");
const studio = import("../../js/studio/index.js");

// Tạo PNG tối thiểu cho kiểm thử metadata đầu ra mà không cần ảnh của khách hoặc phiên trình duyệt thật.
function makePngBlob(width, height) {
  const chunk = (type, data) => {
    const bytes = new Uint8Array(data.length + 12);
    new DataView(bytes.buffer).setUint32(0, data.length);
    bytes.set(new TextEncoder().encode(type), 4);
    bytes.set(data, 8);
    return bytes;
  };
  const header = new Uint8Array(13);
  new DataView(header.buffer).setUint32(0, width);
  new DataView(header.buffer).setUint32(4, height);
  return new Blob([
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IEND", new Uint8Array()),
  ], { type: "image/png" });
}

test("canvas config supports all Studio products and uses each catalog size, template, and slot count", async () => {
  const { createCanvasConfig, createStudioState, isSupportedStudioProduct, STUDIO_PRODUCTS } = await studio;
  const expected = {
    1: { name: "Photostrip 1×3 – Hàn Quốc", size: "5x15", pixels: [591, 1772], slots: 3, template: "TPL-PS-01" },
    2: { name: "Photostrip 1×4 – Vintage", size: "5x15", pixels: [591, 1772], slots: 4, template: "TPL-PS-02" },
    3: { name: "Postcard 2×2 – Y2K", size: "10x15", pixels: [1181, 1772], slots: 4, template: "TPL-PC-01" },
    5: { name: "Thiệp kỷ niệm cá nhân hóa", size: "A5", pixels: [1748, 2480], slots: 1, template: "TPL-CD-01" },
  };
  assert.deepEqual(Object.keys(STUDIO_PRODUCTS).map(Number), [1, 2, 3, 4, 5, 6, 7, 8]);
  for (const [productIdText, item] of Object.entries(expected)) {
    const productId = Number(productIdText);
    const config = createCanvasConfig(productId);
    assert.equal(isSupportedStudioProduct(productId), true);
    assert.equal(STUDIO_PRODUCTS[productId].name, item.name);
    assert.equal(STUDIO_PRODUCTS[productId].physicalSize, item.size);
    assert.deepEqual([STUDIO_PRODUCTS[productId].width, STUDIO_PRODUCTS[productId].height], item.pixels);
    assert.equal(STUDIO_PRODUCTS[productId].slots, item.slots);
    assert.equal(STUDIO_PRODUCTS[productId].templateCode, item.template);
    assert.equal(config.source_images.length, item.slots);
    assert.equal(config.image_transforms.length, item.slots);
    assert.ok(config.source_images.every((image) => image.file_id === null));
    assert.equal(config.qr_zone, null);
  }
  for (const productId of [4, 6, 7, 8]) {
    const config = createCanvasConfig(productId);
    assert.equal(isSupportedStudioProduct(productId), true);
    assert.equal(config.source_images.length, STUDIO_PRODUCTS[productId].slots);
    assert.equal(config.image_transforms.length, STUDIO_PRODUCTS[productId].slots);
    assert.equal(config.source_images[0].file_id, null);
  }
  const standard = createCanvasConfig(1);
  assert.deepEqual(Object.keys(standard).sort(), [
    "background", "image_transforms", "locked_zones", "qr_zone", "source_images", "sticker_layers", "text_layers",
  ]);
  assert.equal(standard.background.value, "#F7EEE8");
  assert.ok(standard.locked_zones.every((zone) => zone.x === 36 && zone.y === 36));
  assert.equal(createStudioState({ productId: 1 }).config.background.value, "#F7EEE8");
  for (const productId of [99]) {
    assert.equal(isSupportedStudioProduct(productId), false);
    assert.throws(() => createCanvasConfig(productId), /SP1–SP8/);
  }
});

test("20-entry history drops the oldest state and discards a redo branch", async () => {
  const { createStudioHistory } = await studio;
  const history = createStudioHistory({ value: 0 });
  for (let value = 1; value <= 22; value += 1) history.push({ value });
  assert.equal(history.canUndo, true);
  assert.equal(history.undo().value, 21);
  assert.equal(history.redo().value, 22);
  assert.equal(history.undo().value, 21);
  history.push({ value: 99 });
  assert.equal(history.canRedo, false);
  assert.equal(history.undo().value, 21);
});

test("canvas fit keeps a Photostrip viewport fully visible at the target preview height", async () => {
  const { getStudioDisplayScale } = await import("../../js/studio/canvas.js");
  const scale = getStudioDisplayScale(591, 1772, 420, 520);
  assert.ok(Math.abs(1772 * scale - 520) < 1);
  assert.ok(591 * scale <= 420);
  assert.throws(() => getStudioDisplayScale(0, 1772, 420, 520), /không hợp lệ/);
});

test("cover image pan is clamped so no slot edge can show through", async () => {
  const { clampCoverPosition } = await import("../../js/studio/canvas.js");
  assert.deepEqual(
    clampCoverPosition({ x: 400, y: 800 }, { x: 100, y: 200 }, 180, 240, 300, 360),
    { x: 100, y: 200 },
  );
  assert.deepEqual(
    clampCoverPosition({ x: 10, y: 800 }, { x: 100, y: 200 }, 180, 240, 300, 360),
    { x: 10, y: 200 },
  );
});

test("a reduced image stays within the slot on the undersized axis", async () => {
  const { clampCoverPosition } = await import("../../js/studio/canvas.js");
  const origin = { x: 100, y: 200 };
  assert.deepEqual(
    clampCoverPosition({ x: 400, y: 0 }, origin, 180, 240, 90, 360),
    { x: 190, y: 80 },
  );
  assert.deepEqual(
    clampCoverPosition({ x: 0, y: 400 }, origin, 180, 240, 90, 100),
    { x: 100, y: 340 },
  );
});

test("source upload follows the authenticated two-phase upload contract", async () => {
  const { uploadStudioImage } = await import("../../js/studio/images.js");
  const file = new File([new Uint8Array([1, 2, 3])], "photo.png", { type: "image/png" });
  const calls = [];
  const request = async (route, options) => {
    calls.push([route, options]);
    return route === "uploads"
      ? { success: true, data: { file_id: 31, status: "pending", upload_url: "https://storage.invalid/put", upload_method: "PUT", upload_headers: { "Content-Type": file.type } } }
      : { success: true, data: { file_id: 31, purpose: "source", status: "ready" } };
  };
  const fetchImpl = async (url, options) => {
    assert.equal(url, "https://storage.invalid/put");
    assert.equal(options.credentials, "omit");
    assert.equal(options.method, "PUT");
    return { ok: true, status: 200 };
  };
  const result = await uploadStudioImage(file, { request, fetchImpl });
  assert.equal(result.file_id, 31);
  assert.deepEqual(calls.map(([route]) => route), ["uploads", "uploads/31/complete"]);
  const tooLarge = new File([new Uint8Array(10_000_001)], "oversize.png", { type: "image/png" });
  await assert.rejects(uploadStudioImage(tooLarge, { request, fetchImpl }), /10 MB/);
  const unsupported = new File([new Uint8Array([1])], "photo.gif", { type: "image/gif" });
  await assert.rejects(uploadStudioImage(unsupported, { request, fetchImpl }), /JPEG, PNG hoặc WebP/);
});

test("design API persistence sends current version and null Files IDs, never base64", async () => {
  const { saveStudioDesign } = await import("../../js/studio/persistence.js");
  const calls = [];
  const request = async (route, options) => {
    calls.push([route, options, JSON.parse(options.body)]);
    return { success: true, data: { design_id: 15, version_id: 27, version_no: calls.length, template_id: 4, physical_size: "5x15" } };
  };
  const state = { productId: 1, component: "strip", designId: null, versionId: null, templateCode: "TPL-PS-01" };
  const config = await studio.then(({ createCanvasConfig }) => createCanvasConfig(1));
  await saveStudioDesign(state, config, request);
  assert.equal(calls[0][0], "designs");
  assert.equal(calls[0][2].template_code, "TPL-PS-01");
  assert.equal(calls[0][2].preview_file_id, null);
  assert.equal(calls[0][2].print_file_id, null);
  assert.equal(calls[0][2].source_images, undefined);
  assert.deepEqual(calls[0][2].canvas_config_json, config);
  state.designId = 15;
  state.versionId = 27;
  await saveStudioDesign(state, config, request);
  assert.equal(calls[1][0], "designs/15");
  assert.equal(calls[1][2].version_id, 27);
});

test("design API uses the selected product and rejects products outside Studio scope", async () => {
  const { createStudioState, createCanvasConfig } = await studio;
  const { saveStudioDesign } = await import("../../js/studio/persistence.js");
  const expectedTemplates = new Map([
    [1, "TPL-PS-01"],
    [2, "TPL-PS-02"],
    [3, "TPL-PC-01"],
    [5, "TPL-CD-01"],
  ]);
  for (const [productId, templateCode] of expectedTemplates) {
    let body;
    await saveStudioDesign(
      createStudioState({ productId }),
      createCanvasConfig(productId),
      async (_route, options) => {
        body = JSON.parse(options.body);
        return {
          success: true,
          data: { design_id: productId, version_id: 20 + productId, version_no: 1 },
        };
      },
    );
    assert.equal(body.product_id, productId);
    assert.equal(body.template_code, templateCode);
  }
  let called = false;
  await assert.rejects(
    saveStudioDesign(
      { productId: 99 },
      {},
      async () => { called = true; },
    ),
    /Sản phẩm Studio chưa nằm trong phạm vi hỗ trợ/,
  );
  assert.equal(called, false);
});

test("Studio export captures preview and print pixels before the canvas can change", async () => {
  const { captureStudioExportDataUrls } = await import("../../js/studio/export.js");
  let canvasState = "snapshot";
  const captured = [];
  const pending = captureStudioExportDataUrls({
    exportDataUrl(pixelRatio) {
      captured.push({ pixelRatio, state: canvasState });
      return Promise.resolve(`${canvasState}:${pixelRatio}`);
    },
  });
  canvasState = "edited-while-uploading";
  assert.deepEqual(await pending, ["snapshot:1", "snapshot:2"]);
  assert.deepEqual(captured, [
    { pixelRatio: 1, state: "snapshot" },
    { pixelRatio: 2, state: "snapshot" },
  ]);
});

test("preview and print artifacts use the Files contract and bind to the exact version", async () => {
  const { uploadStudioArtifact } = await import("../../js/studio/images.js");
  const { attachStudioExportFiles } = await import("../../js/studio/persistence.js");
  const calls = [];
  const blob = new Blob([new Uint8Array([1, 2, 3])], { type: "image/png" });
  const request = async (route, options) => {
    calls.push([route, options, options.body ? JSON.parse(options.body) : null]);
    if (route === "uploads") {
      const purpose = JSON.parse(options.body).purpose;
      return {
        success: true,
        data: {
          file_id: purpose === "preview" ? 51 : 52,
          purpose,
          status: "pending",
          upload_url: "https://storage.invalid/put",
          upload_method: "PUT",
          upload_headers: { "Content-Type": "image/png" },
        },
      };
    }
    if (route.startsWith("uploads/")) {
      const fileId = Number(route.match(/uploads\/(\d+)/)[1]);
      return {
        success: true,
        data: {
          file_id: fileId,
          purpose: fileId === 51 ? "preview" : "print",
          status: "ready",
          mime_type: "image/png",
          size_bytes: blob.size,
          width: 591,
          height: 1772,
        },
      };
    }
    return {
      success: true,
      data: {
        design_id: 15,
        version_id: 27,
        preview_file_id: 51,
        print_file_id: 52,
        cart_ready: true,
      },
    };
  };
  const fetchImpl = async () => ({ ok: true, status: 200 });
  const preview = await uploadStudioArtifact(blob, "preview", { request, fetchImpl });
  const print = await uploadStudioArtifact(blob, "print", { request, fetchImpl });
  const ready = await attachStudioExportFiles(
    { designId: 15 },
    { versionId: 27, previewFileId: preview.file_id, printFileId: print.file_id },
    request,
  );
  assert.equal(ready.cart_ready, true);
  assert.deepEqual(calls.map(([route]) => route), [
    "uploads", "uploads/51/complete", "uploads", "uploads/52/complete", "designs/15/export",
  ]);
  assert.deepEqual(calls[4][2], {
    version_id: 27,
    preview_file_id: 51,
    print_file_id: 52,
  });
});

test("failed output upload never calls the API that attaches files to a version", async () => {
  const { finalizeStudioExport } = await import("../../js/studio/persistence.js");
  const uploaded = [];
  let attached = false;
  await assert.rejects(
    finalizeStudioExport(
      { designId: 15 },
      27,
      { preview: {}, print: {} },
      {
        uploadArtifact: async (_file, purpose) => {
          uploaded.push(purpose);
          if (purpose === "print") throw new Error("R2 upload failed");
          return { file_id: 51 };
        },
        request: async () => {
          attached = true;
          return { success: true, data: {} };
        },
      },
    ),
    /R2 upload failed/,
  );
  assert.deepEqual(uploaded, ["preview", "print"]);
  assert.equal(attached, false);
});

test("design loading validates and restores the latest API canvas JSON", async () => {
  const { loadStudioDesign } = await import("../../js/studio/persistence.js");
  const config = await studio.then(({ createCanvasConfig }) => createCanvasConfig(2));
  const saved = {
    design_id: 15,
    version_id: 27,
    version_no: 2,
    product_id: 2,
    template_id: 12,
    physical_size: "5x15",
    canvas_config_json: JSON.stringify(config),
  };
  const loaded = await loadStudioDesign(15, async (route, options) => {
    assert.equal(route, "designs/15");
    assert.equal(options.cache, "no-store");
    return { success: true, data: saved };
  });
  assert.equal(loaded.product_id, 2);
  assert.equal(loaded.canvas_config.source_images.length, 4);
  assert.equal(loaded.version_no, 2);
  await assert.rejects(
    loadStudioDesign(15, async () => ({ success: true, data: { ...saved, product_id: 99 } })),
    /SP99.*SP1–SP8/,
  );
  const historicalConfig = structuredClone(config);
  historicalConfig.source_images.pop();
  historicalConfig.image_transforms.pop();
  const originalBounds = structuredClone(historicalConfig.image_transforms);
  historicalConfig.image_transforms[0].width *= 1.2;
  historicalConfig.image_transforms[0].crop.x = 0.1;
  const historical = await loadStudioDesign(15, async (route) => {
    assert.equal(route, "designs/15?version_id=27");
    return { success: true, data: {
      ...saved, physical_size: "10 × 15 cm", template_version: 1,
      canvas_config_json: JSON.stringify(historicalConfig),
      template_config_json: JSON.stringify({ image_transforms: originalBounds }),
    } };
  }, 27);
  assert.deepEqual(historical.canvas_config, historicalConfig);
  assert.deepEqual(historical.slotBounds, originalBounds);
  assert.equal(historical.template_id, 12);
  assert.equal(historical.template_version, 1);
  historicalConfig.image_transforms.pop();
  await assert.rejects(loadStudioDesign(15, async () => ({ data: {
    ...saved, canvas_config_json: JSON.stringify(historicalConfig),
  } })), /không khớp bố cục/);
  await assert.rejects(
    loadStudioDesign(15, async () => ({ success: true, data: { ...saved, canvas_config_json: "{" } })),
    /JSON hợp lệ/,
  );
});

test("saved-design list uses the authenticated designs collection endpoint", async () => {
  const { loadStudioDesigns } = await import("../../js/studio/persistence.js");
  const calls = [];
  const designs = await loadStudioDesigns(async (route, options) => {
    calls.push([route, options]);
    return {
      success: true,
      data: [
        { design_id: 5, version_no: 2, product_id: 1, physical_size: "5x15" },
        { design_id: "bad", version_no: 1, product_id: 1 },
        { design_id: 6, version_no: 0, product_id: 2 },
        { design_id: 7, version_no: 1, product_id: 7, physical_size: "5x15" },
      ],
    };
  });
  assert.deepEqual(calls, [["designs", { cache: "no-store" }]]);
  assert.deepEqual(designs, [
    { design_id: 5, version_no: 2, product_id: 1, physical_size: "5x15" },
    { design_id: 7, version_no: 1, product_id: 7, physical_size: "5x15" },
  ]);
  await assert.rejects(loadStudioDesigns(async () => ({ success: true, data: {} })), /danh sách thiết kế hợp lệ/);
});

test("text layers enforce the contract limits and pass only validated text to canvas", async () => {
  const { editStudioText } = await import("../../js/studio/text.js");
  let added;
  const canvas = { addText: (input) => { added = input; return input; } };
  editStudioText({ canvas, content: "x".repeat(60), zone: "caption" });
  assert.equal(added.content.length, 60);
  assert.throws(() => editStudioText({ canvas, content: "x".repeat(61), zone: "caption" }), /60 ký tự/);
  assert.throws(() => editStudioText({ canvas, content: "x".repeat(301), zone: "free" }), /300 ký tự/);
  assert.throws(() => editStudioText({ canvas, content: "ok", options: { fontSize: 200 } }), /12 đến 120/);
});

test("Studio exposes the four supported products, frames and saved-design selector", () => {
  const html = fs.readFileSync(path.join(root, "studio.html"), "utf8");
  const page = fs.readFileSync(path.join(root, "js/studio/page.js"), "utf8");
  const dom = new JSDOM(html);
  try {
    const { document } = dom.window;
    assert.match(document.querySelector("#canvas-title")?.textContent || "", /Photostrip 1×3/);
    assert.ok(document.querySelector("#sticker-picker"));
    assert.equal(document.querySelectorAll("#frame-style option").length, 8);
    assert.ok(document.querySelector("#saved-designs"));
    assert.ok(document.querySelector("#studio-login-link"));
    const products = [...document.querySelector("#product-select").options].map((option) => Number(option.value));
    assert.deepEqual(products, [1, 2, 3, 5]);
    assert.equal(document.querySelector("#preview-order-button"), null);
    assert.equal(document.querySelector("#download-png-button")?.type, "hidden");
    assert.doesNotMatch(html, /Đang tải thiết kế/);
    assert.equal(document.querySelector("#background-pattern"), null);
    assert.doesNotMatch(html, /Hoa văn nền|Chấm bi|Ô cờ|Kẻ sọc/);
    assert.doesNotMatch(page, /PRODUCT_ID\s*=\s*1/);
    assert.match(page, /window\.confirm\(/);
    assert.match(page, /if \(!state\.dirty && localOnlySlots\.size === 0\) return true/);
    assert.match(page, /confirmDiscardChanges\("chuyển sang sản phẩm khác"\)/);
    assert.match(page, /confirmDiscardChanges\("mở thiết kế đã lưu"\)/);
    assert.match(page, /updateQuery\(\{ designId: design\.design_id, productId: design\.product_id \}\)/);
    assert.match(page, /product_id.*không khớp sản phẩm/);
  } finally {
    dom.window.close();
  }
});

test("frame catalog is the single source of frame ids and canvas styles", () => {
  const script = fs.readFileSync(path.join(root, "js/studio/frame-options.js"), "utf8");
  const dom = new JSDOM("<!doctype html><body></body>", { runScripts: "outside-only" });
  try {
    dom.window.eval(script);
    const catalog = dom.window.MemoriaStudioFrames;
    assert.equal(catalog.options.length, 8);
    assert.deepEqual(JSON.parse(JSON.stringify(catalog.options.map(({ id, style }) => [id, style]))), [
      ["classic-cream", "classic"],
      ["christmas-red", "luxe-christmas"],
      ["pine-snow", "midnight-snow"],
      ["y2k-korea", "pastel-y2k"],
      ["retro-film", "retro-film"],
      ["gingerbread", "gingerbread"],
      ["pastel-floral", "pastel-flower"],
      ["gold-party", "gold-party"],
    ]);
    assert.equal(catalog.resolve("pastel-floral").style, "pastel-flower");
  } finally {
    dom.window.close();
  }
});

test("Studio maps the API template config and component metadata without rebuilding it", async () => {
  const { createStudioState, mapStudioApiProduct } = await import("../../js/studio/state.js");
  const templateConfig = {
    source_images: [{ slot_index: 1, file_id: null, filter: "Gốc" }],
    image_transforms: [{ slot_index: 1, x: 4, y: 8, width: 100, height: 200, crop: { x: 0, y: 0, width: 1, height: 1 }, rotation: 0, z_index: 1 }],
    text_layers: [{ content: "API" }],
    sticker_layers: [],
    background: { type: "color", value: "#123456" },
    locked_zones: [],
    qr_zone: null,
  };
  const mapped = mapStudioApiProduct(5, {
    id: 5,
    name: "Thiệp API",
    price: 69000,
    photoUploadGroups: [{ componentNo: 1, physicalSize: "A5", count: 1, layout: "single" }],
    studioTemplates: [{
      templateId: 505,
      templateCode: "TPL-API-05",
      templateVersion: 3,
      physicalSize: "A5",
      componentNo: 1,
      config: templateConfig,
    }],
  });

  assert.equal(mapped.name, "Thiệp API");
  assert.equal(mapped.templateId, 505);
  assert.equal(mapped.templateCode, "TPL-API-05");
  assert.equal(mapped.templateVersion, 3);
  assert.deepEqual(mapped.templateConfig, templateConfig);
  assert.equal(mapped.slots, 1);
  assert.equal(mapped.physicalSize, "A5");
  const state = createStudioState({
    productId: 5,
    product: mapped,
    templateConfig: mapped.templateConfig,
    templateId: mapped.templateId,
    templateVersion: mapped.templateVersion,
  });
  assert.deepEqual(state.config, templateConfig);
  assert.equal(state.templateId, 505);
});

test("Studio rejects a missing or incompatible API template instead of using a static fallback", async () => {
  const { mapStudioApiProduct } = await import("../../js/studio/state.js");
  const product = { id: 1, name: "SP1 API", photoUploadGroups: [{ componentNo: 1, physicalSize: "5x15cm", count: 3 }] };
  assert.throws(() => mapStudioApiProduct(1, product), /template/i);
  assert.throws(() => mapStudioApiProduct(1, {
    ...product,
    studioTemplates: [{ templateId: 1, templateCode: "TPL-WRONG", templateVersion: 1, componentNo: 1, physicalSize: "5x15cm", config: {
      source_images: [], image_transforms: [], text_layers: [], sticker_layers: [], background: {}, locked_zones: [], qr_zone: null,
    } }],
  }), /ảnh|template|khớp/i);
});

test("Studio accepts the API size formats used by product components and templates", async () => {
  const { mapStudioApiProduct } = await import("../../js/studio/state.js");
  const config = {
    source_images: [{ slot_index: 1, file_id: null }],
    image_transforms: [{ slot_index: 1 }],
    text_layers: [], sticker_layers: [], background: {}, locked_zones: [], qr_zone: null,
  };
  assert.doesNotThrow(() => mapStudioApiProduct(1, {
    id: 1,
    name: "SP1",
    photoUploadGroups: [{ componentNo: 1, physicalSize: "5x15cm", count: 1 }],
    studioTemplates: [{ templateId: 101, templateCode: "TPL-PS-01", templateVersion: 1, componentNo: 1, physicalSize: "5x15", config }],
  }));
});

test("new Studio maps both SP8 components by number and distinguishes equivalent physical sizes", async () => {
  const { createCanvasConfig, mapStudioApiProduct, normalizePhysicalSize, createStudioState } = await import("../../js/studio/state.js");
  for (const value of ["5x15", "5 × 15 cm", "5 X 15 CM"]) assert.equal(normalizePhysicalSize(value), "5x15");
  assert.notEqual(normalizePhysicalSize("5x15"), normalizePhysicalSize("10x15"));
  const product = {
    id: 8, name: "SP8", price: 100,
    photoUploadGroups: [
      { componentNo: 2, physicalSize: "10 × 15 cm", count: 1 },
      { componentNo: 1, physicalSize: "5 × 15 cm", count: 3 },
    ],
    studioTemplates: [
      { componentNo: 2, physicalSize: "10x15", templateCode: "TPL-FR-01", templateId: 42, config: createCanvasConfig(4) },
      { componentNo: 1, physicalSize: "5 X 15 CM", templateCode: "TPL-PS-01", templateId: 31, config: createCanvasConfig(1) },
    ],
  };
  const mapped = mapStudioApiProduct(8, product);
  assert.deepEqual(mapped.components.map(({ componentNo, templateId, slots }) => [componentNo, templateId, slots]),
    [[1, 31, 3], [2, 42, 1]]);
  assert.equal(mapped.layout, "combo");
  assert.equal(mapped.templateId, undefined);
  assert.equal(createStudioState({ productId: 8, product: mapped }).slotCount, 4);
  assert.throws(() => mapStudioApiProduct(8, { ...product, studioTemplates: product.studioTemplates.slice(0, 1) }), /component 1/);
  product.studioTemplates[1].physicalSize = "10x15";
  assert.throws(() => mapStudioApiProduct(8, product), /does not match/);
});

test("new API designs retain camera and fixed-upload scopes for products SP1–SP7", async () => {
  const { STUDIO_PRODUCTS, createCanvasConfig, mapStudioApiProduct, createStudioState } = await import("../../js/studio/state.js");
  for (const id of [1, 2, 3, 4, 5, 6, 7]) {
    const base = STUDIO_PRODUCTS[id];
    const config = createCanvasConfig(id);
    config.image_transforms[0].x += 2;
    const product = mapStudioApiProduct(id, {
      id, name: base.name,
      photoUploadGroups: [{ componentNo: 1, count: base.slots, physicalSize: base.physicalSize }],
      studioTemplates: [{ componentNo: 1, templateId: id + 20, templateCode: base.templateCode,
        templateVersion: 2, physicalSize: base.physicalSize, config }],
    });
    const state = createStudioState({ productId: id, product, templateConfig: product.templateConfig,
      templateId: product.templateId, templateVersion: product.templateVersion });
    assert.equal(Boolean(product.fixedLayout), [4, 6, 7].includes(id));
    assert.equal(state.templateId, id + 20);
    assert.equal(state.templateVersion, 2);
    assert.deepEqual(state.config, config);
  }
});

test("Studio template loader propagates product API errors", async () => {
  const { loadStudioTemplateProduct } = await import("../../js/studio/template-api.js");
  await assert.rejects(
    loadStudioTemplateProduct(1, { detail: async () => { throw new Error("API unavailable"); } }),
    /API unavailable/,
  );
});

test("24 multicolor SVG stickers persist with schema-compatible markers and remain selectable", async () => {
  const [{ editStudioLayers }, { STUDIO_STICKERS }] = await Promise.all([
    import("../../js/studio/layers.js"),
    import("../../js/studio/sticker-catalog.js"),
  ]);
  assert.equal(STUDIO_STICKERS.length, 24);
  assert.ok(STUDIO_STICKERS.every((sticker) => (
    sticker.dataUri.startsWith("data:image/svg+xml;charset=utf-8,")
    && sticker.marker.length <= 60
    && sticker.dataUri.includes("%3Csvg")
  )));
  const canvas = {
    getConfig: () => ({
      image_transforms: [],
      sticker_layers: [],
      text_layers: [
        { content: STUDIO_STICKERS[0].marker, z_index: 1 },
        { content: "Lời nhắn", z_index: 2 },
      ],
    }),
  };
  assert.deepEqual(editStudioLayers({ canvas }), [
    { id: "text-layer-1", type: "sticker", label: "Trái tim hồng", z_index: 1 },
    { id: "text-layer-2", type: "text", label: "Lời nhắn", z_index: 2 },
  ]);
});

test("PNG export stamps 300 ppi while preserving a valid PNG structure", async () => {
  const { add300PpiMetadata } = await studio;
  const chunk = (type, data) => {
    const bytes = new Uint8Array(data.length + 12);
    const view = new DataView(bytes.buffer);
    view.setUint32(0, data.length);
    bytes.set(new TextEncoder().encode(type), 4);
    bytes.set(data, 8);
    return bytes;
  };
  const header = new Uint8Array(13);
  new DataView(header.buffer).setUint32(0, 591);
  new DataView(header.buffer).setUint32(4, 1772);
  const input = new Blob([
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IEND", new Uint8Array()),
  ], { type: "image/png" });
  const output = await add300PpiMetadata(input);
  const bytes = new Uint8Array(await output.arrayBuffer());
  let offset = 8;
  let found = false;
  while (offset < bytes.length) {
    const length = new DataView(bytes.buffer, offset, 4).getUint32(0);
    const type = new TextDecoder().decode(bytes.subarray(offset + 4, offset + 8));
    if (type === "pHYs") {
      found = true;
      assert.equal(new DataView(bytes.buffer, offset + 8, 4).getUint32(0), 11811);
      assert.equal(new DataView(bytes.buffer, offset + 12, 4).getUint32(0), 11811);
      assert.equal(bytes[offset + 16], 1);
    }
    offset += length + 12;
  }
  assert.equal(found, true);
});

test("PNG export requests 2x Stage output and downloads at the exact product dimensions", async () => {
  const originalCreateImageBitmap = globalThis.createImageBitmap;
  const originalDocument = globalThis.document;
  const originalFetch = globalThis.fetch;
  let drawnDimensions;
  globalThis.createImageBitmap = async () => ({ close() {} });
  globalThis.document = {
    createElement(tag) {
      assert.equal(tag, "canvas");
      return {
        width: 0,
        height: 0,
        getContext: () => ({
          drawImage(_image, _x, _y, width, height) { drawnDimensions = [width, height]; },
        }),
        toBlob(callback) { callback(makePngBlob(this.width, this.height)); },
      };
    },
  };
  globalThis.fetch = async () => ({ ok: true, blob: async () => makePngBlob(346, 1040) });
  try {
    const { exportStudioPng } = await import("../../js/studio/export.js");
    const output = await exportStudioPng({
      canvas: {
        async exportDataUrl(pixelRatio) {
          assert.equal(pixelRatio, 2);
          return "data:image/png;base64,";
        },
      },
      product: { width: 591, height: 1772 },
    });
    assert.deepEqual(drawnDimensions, [591, 1772]);
    const bytes = new Uint8Array(await output.slice(0, 24).arrayBuffer());
    assert.equal(new DataView(bytes.buffer).getUint32(16), 591);
    assert.equal(new DataView(bytes.buffer).getUint32(20), 1772);
  } finally {
    if (originalCreateImageBitmap) globalThis.createImageBitmap = originalCreateImageBitmap;
    else delete globalThis.createImageBitmap;
    if (originalDocument) globalThis.document = originalDocument;
    else delete globalThis.document;
    globalThis.fetch = originalFetch;
  }
});

// Kiểm tra cấu trúc trang và đường dẫn tài nguyên bằng HTML render local. Các ca xử lý canvas dùng dữ liệu mô phỏng ở phần trên.
test("Studio page keeps the shared header/footer and uses local Konva assets", () => {
  const html = fs.readFileSync(path.join(root, "studio.html"), "utf8");
  const { createSiteFooterRenderer } = require("../../scripts/render-site-footer");
  const dom = new JSDOM(createSiteFooterRenderer(root)(html));
  try {
    const { document } = dom.window;
    assert.equal(document.querySelector("#studio-canvas")?.getAttribute("aria-label"), "Canvas thiết kế tương tác");
    assert.match(document.querySelector("header")?.textContent || "", /Sáng tạo/);
    assert.match(document.querySelector("footer")?.textContent || "", /Capture Moments · Design Memories · Print Your Story/);
    assert.match(document.querySelector("footer")?.textContent || "", /© 2026 Memoria Lab/);
    assert.match(html, /js\/vendor\/konva\.min\.js/);
    assert.doesNotMatch(html, /https?:\/\/.*konva/i);
  } finally {
    dom.window.close();
  }
});

test("canvas export and rendering protect slot bounds, filtered image sharpness and PNG origin", () => {
  const canvas = fs.readFileSync(path.join(root, "js/studio/canvas.js"), "utf8");
  const page = fs.readFileSync(path.join(root, "js/studio/page.js"), "utf8");
  const css = fs.readFileSync(path.join(root, "css/studio.css"), "utf8");
  assert.match(canvas, /clipFunc\(context\)/);
  assert.match(canvas, /context\.rect\(0, 0, geometry\.width, geometry\.height\)/);
  assert.match(canvas, /node\.cache\(\{ pixelRatio: filterCachePixelRatio\(\) \}\)/);
  assert.match(canvas, /Math\.max\(2, pixelRatio, 1 \/ displayScale\)/);
  assert.match(canvas, /image\.crossOrigin = "anonymous"/);
  assert.match(canvas, /clipWidth: bounds\.width \* displayScale/);
  assert.match(canvas, /clipHeight: bounds\.height \* displayScale/);
  assert.match(canvas, /dragBoundFunc\(position\)/);
  assert.match(canvas, /clampCoverPosition\(position, parentPosition, slotGroup\.width\(\), slotGroup\.height\(\), imageWidth, imageHeight\)/);
  assert.match(canvas, /function addSlotBacking\(slotGroup, slotIndex\)/);
  assert.match(canvas, /draggable: false/);
  assert.doesNotMatch(canvas, /patternCanvas|fillPatternImage|fillPatternRepeat/);
  assert.match(canvas, /selected\?\.getAttr\("studioType"\) === "image"\) \{\s*const slot = selected\.getParent\(\)/);
  assert.match(canvas, /transformer\.nodes\(selectedNode \? \[selectedNode\] : \[\]\)/);
  assert.match(canvas, /const frameLayer = new K\.Layer\(\{ listening: false \}\)/);
  assert.match(canvas, /stage\.add\(backgroundLayer, frameLayer, contentLayer, trimLayer, guideLayer, transformerLayer\)/);
  assert.match(canvas, /stage\.toDataURL\(/);
  assert.match(canvas, /async function addStickerNode/);
  assert.match(canvas, /drawFrameDecorations\(\)/);
  assert.match(canvas, /if \(wasVisible\) transformer\.show\(\)/);
  assert.match(page, /link\.download = "memoria-lab-design\.png"/);
  assert.match(page, /loadStudioDesigns\(\)/);
  assert.match(css, /\.canvas-viewport\s*\{[^}]*overflow:\s*auto/s);
});

test("opens SP8 components at the cart versions and restores their original slots", async () => {
  const { loadStudioCombo } = await import("../../js/studio/persistence.js");
  const { createCanvasConfig } = await import("../../js/studio/state.js");
  const versions = [
    { design_id: 21, version_id: 31, component_no: 1 },
    { design_id: 22, version_id: 32, component_no: 2 },
  ];
  const calls = [];
  const request = async (url) => {
    calls.push(url);
    const frame = url.includes("/22?");
    const config = createCanvasConfig(frame ? 4 : 1);
    config.source_images[0].file_id = frame ? 104 : 101;
    return { data: {
      ...(frame ? versions[1] : versions[0]),
      product_id: 8, template_id: 11, combo_group_id: 9,
      physical_size: frame ? "10x15" : "5x15",
      canvas_config_json: JSON.stringify(config),
    } };
  };
  const opened = await loadStudioCombo(9, versions, request);
  assert.deepEqual(calls, ["designs/21?version_id=31", "designs/22?version_id=32"]);
  assert.deepEqual(opened.canvas_config.source_images.map(({ file_id }) => file_id), [101, null, null, 104]);
  assert.deepEqual(opened.comboComponents.map(({ designId, versionId }) => [designId, versionId]), [[21, 31], [22, 32]]);
  await assert.rejects(loadStudioCombo(10, versions, request), /không khớp nhóm/);
});

test("cart edits save a separate copy only on a design version conflict", async () => {
  const { saveCartDesignVersion } = await import("../../js/studio/persistence.js");
  const conflict = Object.assign(new Error("Phiên bản mới hơn"), { code: "DESIGN_VERSION_CONFLICT" });
  const save = async () => { throw conflict; };
  let copies = 0;
  const saveCopy = async () => { copies += 1; return { design_id: 99 }; };
  await assert.rejects(saveCartDesignVersion(save, saveCopy, false), conflict);
  await assert.rejects(saveCartDesignVersion(async () => { throw new Error("lỗi khác"); }, saveCopy, true), /lỗi khác/);
  assert.deepEqual(await saveCartDesignVersion(save, saveCopy, true), { design_id: 99 });
  assert.equal(copies, 1);
});

test("Studio exposes image adjustment actions independently of photo upload", () => {
  const html = fs.readFileSync(path.join(root, "studio.html"), "utf8");
  const dom = new JSDOM(html);
  try {
    const document = dom.window.document;
    assert.equal(document.querySelector("#image-zoom").type, "range");
    assert.equal(document.querySelector("#fixed-layout-status").getAttribute("role"), "status");
    assert.equal(document.querySelector("#swap-target-slot").tagName, "SELECT");
    for (const id of ["swap-slot-button", "delete-photo-button"]) {
      assert.equal(document.getElementById(id).type, "button");
    }
  } finally {
    dom.window.close();
  }
});

test("SP8 maps zoom and crop onto a component without changing its slot metadata", async () => {
  const { createCanvasConfig, mapStudioImageTransform } = await import("../../js/studio/state.js");
  const from = createCanvasConfig(8).image_transforms[3];
  const to = createCanvasConfig(4).image_transforms[0];
  const image = { ...from, width: from.width * 2, height: from.height * 2, crop: { x: 4, y: 5, width: 600, height: 500 } };
  const mapped = mapStudioImageTransform(image, from, to);
  assert.equal(mapped.slot_index, 1);
  assert.equal(mapped.z_index, to.z_index);
  assert.ok(mapped.width >= to.width * 2);
  assert.ok(mapped.height >= to.height * 2);
  assert.equal(mapped.width / mapped.height, image.width / image.height);
  assert.deepEqual(mapped.crop, image.crop);
});

test("SP8 restores the same zoom, position and crop across repeated save and reopen", async () => {
  const { createCanvasConfig, mapStudioImageTransform } = await import("../../js/studio/state.js");
  const { loadStudioCombo } = await import("../../js/studio/persistence.js");
  const combo = createCanvasConfig(8);
  const original = combo.image_transforms.map((bounds) => ({
    ...bounds, x: bounds.x - bounds.width * 0.15, y: bounds.y - bounds.height * 0.25,
    width: bounds.width * 1.5, height: bounds.height * 1.5,
    crop: { x: 2, y: 3, width: 500, height: 700 },
  }));
  const entries = [{ design_id: 11, version_id: 21 }, { design_id: 12, version_id: 22 }];
  let images = original;
  for (let cycle = 0; cycle < 5; cycle += 1) {
    const opened = await loadStudioCombo(9, entries, async (url) => {
      const frame = url.startsWith("designs/12?");
      const config = createCanvasConfig(frame ? 4 : 1);
      config.source_images.forEach((source, index) => { source.file_id = 100 + (frame ? 3 : index); });
      const historicalBounds = config.image_transforms.map((bounds) => ({
        ...bounds, x: bounds.x + 7, width: bounds.width - 12,
      }));
      config.image_transforms = historicalBounds.map((bounds, index) => {
        const slot = frame ? 3 : index;
        return mapStudioImageTransform(images[slot], combo.image_transforms[slot], bounds);
      });
      return { data: {
        ...entries[frame ? 1 : 0], product_id: 8, template_id: 1, combo_group_id: 9,
        physical_size: frame ? "10 × 15 cm" : "5 X 15 CM", canvas_config_json: JSON.stringify(config),
        template_config_json: JSON.stringify({ image_transforms: historicalBounds }),
      } };
    });
    images = opened.canvas_config.image_transforms;
  }
  images.forEach((image, index) => {
    for (const key of ["width", "height", "x", "y"]) {
      assert.ok(Math.abs(image[key] - original[index][key]) < 1e-8, `slot ${index + 1}: ${key}`);
    }
    assert.deepEqual(image.crop, original[index].crop);
  });
});

test("Studio selection requires a frame and keeps it on return for all four Photobooth products", async () => {
  const url = "https://memoria.test/studio-select.html";
  const html = fs.readFileSync(path.join(root, "studio-select.html"), "utf8");
  const products = [1, 2, 3, 5].map((id) => ({
    id, name: `SP${id}`, price: id * 1000, image: `/images/sp-${id}.jpg`, category: "photostrip",
  }));
  const details = new Map(products.map((product) => [product.id, {
    ...product,
    photoUploadGroups: [{ physicalSize: product.id === 3 ? "10x15cm" : "5x15cm", count: product.id === 5 ? 1 : 3 }],
    options: [],
    studioTemplates: [{ componentNo: 1 }],
  }]));
  const open = async (pageUrl, blocked = null) => {
    const dom = new JSDOM(html, { url: pageUrl, runScripts: "outside-only" });
    dom.window.fetch = async (requestUrl) => {
      const match = String(requestUrl).match(/\/api\/products(?:\/(\d+))?$/);
      const id = Number(match?.[1]);
      const data = id === blocked ? { ...details.get(id), studioTemplates: [] }
        : id ? details.get(id) : products;
      return { ok: Boolean(data), status: data ? 200 : 404, json: async () => ({ success: Boolean(data), data }) };
    };
    for (const script of ["js/core/products-api.js", "js/studio/frame-options.js", "js/studio-selection.js"]) {
      dom.window.eval(fs.readFileSync(path.join(root, script), "utf8"));
    }
    await new Promise((resolve) => dom.window.setTimeout(resolve, 0));
    return dom;
  };
  const dom = await open(url);
  try {
    const { document } = dom.window;
    const cards = [...document.querySelectorAll("[data-product-id]")];
    const next = document.querySelector("#continue-photobooth");
    assert.deepEqual(cards.map((card) => card.dataset.productId), ["1", "2", "3", "5"]);
    cards[0].click();
    assert.equal(next.getAttribute("aria-disabled"), "true");
    document.querySelector('input[value="pine-snow"]').click();
    for (const card of cards) {
      card.click();
      assert.equal(next.hasAttribute("aria-disabled"), false);
      assert.deepEqual(Object.fromEntries(new URL(next.href).searchParams), {
        productId: card.dataset.productId, flow: "photobooth", frame: "pine-snow",
      });
    }
  } finally {
    dom.window.close();
  }
  const restricted = await open(url, 2);
  assert.equal(restricted.window.document.querySelector('[data-product-id="2"]'), null);
  restricted.window.close();
  const returned = await open(url + "?productId=5&frame=gold-party");
  try {
    assert.equal(returned.window.document.querySelector('input[name="studio-frame"]:checked').value, "gold-party");
  } finally {
    returned.window.close();
  }
});

test("Photobooth retake targets one slot, locks other slot actions and carries the chosen frame", () => {
  const url = new URL("https://memoria.test/photobooth.html?productId=1&frame=christmas-red&retakeSlot=2");
  url.searchParams.set("studioReturn", "/studio.html?flow=photobooth&productId=1&fromPreview=1");
  const dom = new JSDOM(fs.readFileSync(path.join(root, "photobooth.html"), "utf8"), {
    url, runScripts: "outside-only",
  });
  try {
    dom.window.eval(fs.readFileSync(path.join(root, "js/studio/frame-options.js"), "utf8"));
    dom.window.eval(fs.readFileSync(path.join(root, "js/photobooth.js"), "utf8"));
    const { document } = dom.window;
    const slots = [...document.querySelectorAll(".photobooth-photo-slot")];
    assert.equal(slots.length, 3);
    assert.deepEqual(slots.map((slot) => slot.querySelector("button").disabled), [true, false, true]);
    assert.equal(slots[1].classList.contains("is-targeted"), true);
    assert.equal(document.querySelector("#continue-studio-button").disabled, true);
    assert.equal(document.querySelector("#photobooth-frame-name").dataset.frame, "christmas-red");
    assert.equal(new URL(document.querySelector("#back-to-selection").href).searchParams.get("frame"), "christmas-red");
  } finally {
    dom.window.close();
  }
});

test("Photobooth allows Studio after capture and keeps that photo when changing frame for the same product", async () => {
  const html = fs.readFileSync(path.join(root, "photobooth.html"), "utf8");
  const storageKey = "memoria_photobooth_captures";
  const photo = "data:image/jpeg;base64,c2FtcGxl";
  const open = (frame, stored) => {
    const dom = new JSDOM(html, {
      url: "https://memoria.test/photobooth.html?productId=5&flow=photobooth&frame=" + frame,
      runScripts: "outside-only",
    });
    const { window } = dom;
    if (stored) window.sessionStorage.setItem(storageKey, stored);
    const stream = { getVideoTracks: () => [], getTracks: () => [] };
    Object.defineProperty(window.navigator, "mediaDevices", { value: { getUserMedia: async () => stream } });
    Object.defineProperties(window.document.querySelector("#camera-video"), {
      readyState: { value: 2 },
      videoWidth: { value: 64 },
      videoHeight: { value: 64 },
      play: { value: async () => {} },
    });
    window.HTMLCanvasElement.prototype.getContext = () => ({ save() {}, drawImage() {}, restore() {} });
    window.HTMLCanvasElement.prototype.toDataURL = () => photo;
    for (const script of ["js/studio/frame-options.js", "js/photobooth.js"]) {
      window.eval(fs.readFileSync(path.join(root, script), "utf8"));
    }
    return dom;
  };

  const dom = open("gold-party");
  let stored;
  try {
    const { document, sessionStorage } = dom.window;
    assert.equal(document.querySelector("#continue-studio-button").disabled, true);
    document.querySelector("#camera-toggle").click();
    await new Promise(setImmediate);
    document.querySelector("#countdown-select").value = "0";
    document.querySelector("#capture-button").click();
    await new Promise(setImmediate);
    assert.equal(document.querySelector("#photo-count-badge").textContent, "1 / 1 ảnh");
    assert.equal(document.querySelector("#continue-studio-button").disabled, false);
    stored = sessionStorage.getItem(storageKey);
    assert.deepEqual(JSON.parse(stored).photos, [photo]);
  } finally {
    dom.window.close();
  }

  const reopened = open("pastel-floral", stored);
  try {
    const { document } = reopened.window;
    assert.equal(document.querySelector("#photobooth-frame-name").dataset.frame, "pastel-floral");
    assert.equal(document.querySelector("#continue-studio-button").disabled, false);
    assert.equal(document.querySelector(".photobooth-photo-slot img").src, photo);
  } finally {
    reopened.window.close();
  }
});

test("SP8 persists four sources against two template IDs and attaches two independent exports", async (t) => {
  const { createCanvasConfig } = await studio;
  const { persistPreview } = await import("../../js/studio/combo.js");
  const previousIndexedDB = Object.getOwnPropertyDescriptor(globalThis, "indexedDB");
  t.after(() => previousIndexedDB
    ? Object.defineProperty(globalThis, "indexedDB", previousIndexedDB)
    : delete globalThis.indexedDB);
  const filesByKey = new Map(["strip", "frame"].map((key) => [key, {
    preview: makePngBlob(10, 10),
    print: key === "strip" ? makePngBlob(591, 1772) : makePngBlob(1181, 1772),
  }]));
  Object.defineProperty(globalThis, "indexedDB", { configurable: true, value: {
    open() {
      const request = { result: { close() {}, transaction() {
        const tx = { objectStore: () => ({ get: (key) => ({ result: filesByKey.get(key) }) }) };
        queueMicrotask(() => tx.oncomplete());
        return tx;
      } } };
      queueMicrotask(() => request.onsuccess());
      return request;
    },
  } });
  const drafts = [];
  const exports = [];
  const uploads = new Map();
  const envelope = (data) => Response.json({ success: true, data });
  t.mock.method(globalThis, "fetch", async (url, options = {}) => {
    if (url === "/api/auth/me") return envelope({});
    if (url === "/api/designs") {
      drafts.push(JSON.parse(options.body));
      return envelope({ design_id: drafts.length + 20, version_id: drafts.length + 30, combo_group_id: 9 });
    }
    if (url === "/api/uploads") {
      const fileId = uploads.size + 40;
      const metadata = JSON.parse(options.body);
      uploads.set(fileId, metadata);
      return envelope({ ...metadata, file_id: fileId, upload_url: `https://files.test/${fileId}`, upload_method: "PUT", status: "pending" });
    }
    if (url.startsWith("https://files.test/")) return new Response(null, { status: 204 });
    const complete = url.match(/^\/api\/uploads\/(\d+)\/complete$/);
    if (complete) {
      const file_id = Number(complete[1]);
      return envelope({ ...uploads.get(file_id), file_id, status: "ready", width: 10, height: 10 });
    }
    const exported = url.match(/^\/api\/designs\/(\d+)\/export$/);
    assert.ok(exported, url);
    const data = { design_id: Number(exported[1]), ...JSON.parse(options.body), cart_ready: true };
    exports.push(data);
    return envelope(data);
  });
  const config = createCanvasConfig(8);
  config.source_images.forEach((source, index) => { source.file_id = 101 + index; });
  const result = await persistPreview({ id: 8 }, { config, components: [
    { templateId: 11, slots: [1, 2, 3], config: createCanvasConfig(1), exportKey: "strip" },
    { templateId: 44, slots: [4], config: createCanvasConfig(4), exportKey: "frame" },
  ] }, true);
  assert.deepEqual(drafts.map((draft) => [draft.template_id, draft.canvas_config_json.source_images.map(({ file_id }) => file_id)]),
    [[11, [101, 102, 103]], [44, [104]]]);
  assert.equal(drafts[1].combo_group_id, 9);
  assert.deepEqual(result.components, [
    { component_no: 1, design_id: 21, version_id: 31 },
    { component_no: 2, design_id: 22, version_id: 32 },
  ]);
  assert.deepEqual(exports.map(({ design_id, version_id, print_file_id }) => [design_id, version_id, print_file_id]),
    [[21, 31, 41], [22, 32, 43]]);
});
