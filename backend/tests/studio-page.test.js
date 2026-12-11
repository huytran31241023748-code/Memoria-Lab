const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM } = require("jsdom");

const root = path.resolve(__dirname, "../..");
const studio = import("../../js/studio/index.js");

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

test("canvas config supports only the agreed products and uses each catalog size, template, and slot count", async () => {
  const { createCanvasConfig, createStudioState, isSupportedStudioProduct, STUDIO_PRODUCTS } = await studio;
  const expected = {
    1: { name: "Photostrip 1×3 – Hàn Quốc", size: "5x15", pixels: [591, 1772], slots: 3, template: "TPL-PS-01" },
    2: { name: "Photostrip 1×4 – Vintage", size: "5x15", pixels: [591, 1772], slots: 4, template: "TPL-PS-02" },
    3: { name: "Postcard 2×2 – Y2K", size: "10x15", pixels: [1772, 1181], slots: 4, template: "TPL-PC-01" },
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
  const postcard = createCanvasConfig(3);
  assert.ok(postcard.image_transforms.every((slot) => slot.width > slot.height));
  const card = createCanvasConfig(5);
  assert.ok(card.image_transforms[0].width > card.image_transforms[0].height);
  assert.ok(card.image_transforms[0].y < 2480 / 2);
  const standard = createCanvasConfig(1);
  assert.deepEqual(Object.keys(standard).sort(), [
    "background", "image_transforms", "locked_zones", "qr_zone", "source_images", "sticker_layers", "text_layers",
  ]);
  assert.equal(standard.background.value, "#F7EEE8");
  assert.ok(standard.locked_zones.every((zone) => zone.x === 36 && zone.y === 36));
  assert.equal(createStudioState({ productId: 1 }).config.background.value, "#F7EEE8");
  assert.equal(isSupportedStudioProduct(7), true);
  assert.equal(isSupportedStudioProduct(8), true);
  assert.equal(isSupportedStudioProduct(99), false);
  assert.throws(() => createCanvasConfig(99), /SP1, SP2, SP3, SP4, SP5, SP6, SP7, SP8/);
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
    loadStudioDesign(15, async () => ({ success: true, data: { ...saved, product_id: 7 } })),
    /SP7.*SP1, SP2, SP3, SP5/,
  );
  await assert.rejects(
    loadStudioDesign(15, async () => ({ success: true, data: { ...saved, physical_size: "10x15" } })),
    /không khớp khổ chuẩn/,
  );
  await assert.rejects(
    loadStudioDesign(15, async () => ({
      success: true,
      data: { ...saved, canvas_config_json: JSON.stringify(await studio.then(({ createCanvasConfig }) => createCanvasConfig(1))) },
    })),
    /không khớp bố cục/,
  );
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

test("fixed layouts expose SP4 and SP6 without adding them to the creative menu", async () => {
  const { STUDIO_PRODUCTS, createCanvasConfig, isSupportedStudioProduct } = await import("../../js/studio/state.js");
  assert.equal(isSupportedStudioProduct(4), true);
  assert.equal(isSupportedStudioProduct(6), true);
  assert.deepEqual(
    [STUDIO_PRODUCTS[4].width, STUDIO_PRODUCTS[4].height, STUDIO_PRODUCTS[4].minSlots, STUDIO_PRODUCTS[4].maxSlots],
    [1181, 1772, 1, 1],
  );
  assert.deepEqual(
    [STUDIO_PRODUCTS[6].width, STUDIO_PRODUCTS[6].height, STUDIO_PRODUCTS[6].minSlots, STUDIO_PRODUCTS[6].maxSlots],
    [1748, 2480, 3, 3],
  );
  assert.equal(createCanvasConfig(4, { slotCount: 1 }).source_images.length, 1);
  assert.equal(createCanvasConfig(6, { slotCount: 3 }).source_images.length, 3);
  const scrapbook = createCanvasConfig(6);
  assert.deepEqual(scrapbook.image_transforms.map((item) => item.rotation), [-3.7, 3, -1.7]);
  assert.deepEqual(scrapbook.image_transforms[0], {
    slot_index: 1, x: 110, y: 245, width: 960, height: 577,
    crop: { x: 0, y: 0, width: 1, height: 1 }, rotation: -3.7, z_index: 1,
  });
  assert.throws(() => createCanvasConfig(4, { slotCount: 2 }), /1.*1/);
  assert.throws(() => createCanvasConfig(6, { slotCount: 4 }), /3.*3/);
});

test("SP7 upload layout locks the QR zone and SP8 keeps both combo components in one canvas", async () => {
  const { STUDIO_PRODUCTS, createCanvasConfig } = await import("../../js/studio/state.js");
  const { createStudioQrPlacement } = await import("../../js/studio/qr.js");
  const keepsake = createCanvasConfig(7);
  assert.equal(STUDIO_PRODUCTS[7].fixedLayout, true);
  assert.equal(keepsake.source_images.length, 3);
  assert.deepEqual(keepsake.qr_zone, {
    enabled: true, locked: true, x: 72, y: 1480, width: 447, height: 220,
  });
  assert.equal(createStudioQrPlacement({ productId: 7, config: keepsake }, "https://example.test/qr").qrUrl, "https://example.test/qr");
  assert.ok(keepsake.image_transforms.every((slot) => slot.y + slot.height <= keepsake.qr_zone.y));

  const combo = createCanvasConfig(8);
  assert.equal(STUDIO_PRODUCTS[8].fixedLayout, true);
  assert.equal(combo.source_images.length, 4);
  assert.deepEqual(STUDIO_PRODUCTS[8].componentSlots, [
    { label: "Dải ảnh", start: 1, count: 3 },
    { label: "Ảnh trong khung", start: 4, count: 1 },
  ]);
  assert.ok(combo.image_transforms[0].x < combo.image_transforms[3].x);
  assert.ok(combo.image_transforms[3].width > combo.image_transforms[0].width);
});

test("SP7/SP8 upload UI keeps the fixed layout controls and combo preview contract", () => {
  const page = fs.readFileSync(path.join(root, "studio.html"), "utf8");
  const preview = fs.readFileSync(path.join(root, "studio-preview.html"), "utf8");
  const state = fs.readFileSync(path.join(root, "js/studio/state.js"), "utf8");
  const canvas = fs.readFileSync(path.join(root, "js/studio/canvas.js"), "utf8");
  const previewScript = fs.readFileSync(path.join(root, "js/pages/studio-preview.js"), "utf8");
  assert.match(page, /id="fixed-layout-status"/);
  assert.match(state, /enabled: true, locked: true, x: 72/);
  assert.match(canvas, /Vị trí mã QR\\n\(cấp sau khi đặt hàng\)/);
  assert.match(preview, /id="summary-options"/);
  assert.match(previewScript, /\[4, 6, 7, 8\]/);
  assert.match(previewScript, /componentSlots/);
});

test("upload Studio provides per-slot deletion and uses the fixed SP6 background asset", () => {
  const page = fs.readFileSync(path.join(root, "studio.html"), "utf8");
  const canvas = fs.readFileSync(path.join(root, "js/studio/canvas.js"), "utf8");
  const state = fs.readFileSync(path.join(root, "js/studio/state.js"), "utf8");
  assert.match(page, /id="delete-photo-button"[^>]*>Xóa ảnh/);
  assert.match(canvas, /function deleteSelected\(\)/);
  assert.match(canvas, /images\/sp6-scrapbook-bg\.png/);
  assert.match(state, /x: 110, y: 245, width: 960, height: 577/);
  assert.match(canvas, /allowFreeImageTransform/);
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

test("Studio page keeps the shared header/footer and uses local Konva assets", () => {
  const html = fs.readFileSync(path.join(root, "studio.html"), "utf8");
  const dom = new JSDOM(html);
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

test("Studio preview stays compact and keeps only the main preview action", () => {
  const html = fs.readFileSync(path.join(root, "studio.html"), "utf8");
  const previewHtml = fs.readFileSync(path.join(root, "studio-preview.html"), "utf8");
  const page = fs.readFileSync(path.join(root, "js/studio/page.js"), "utf8");
  const previewPage = fs.readFileSync(path.join(root, "js/pages/studio-preview.js"), "utf8");
  const canvas = fs.readFileSync(path.join(root, "js/studio/canvas.js"), "utf8");
  const css = fs.readFileSync(path.join(root, "css/studio.css"), "utf8");
  assert.equal((html.match(/id="preview-button"/g) || []).length, 1);
  assert.equal((html.match(/id="preview-button-canvas"/g) || []).length, 0);
  assert.doesNotMatch(html, /memory-note|memory-note-count/);
  assert.doesNotMatch(previewHtml, /preview-memory-note/);
  assert.doesNotMatch(page, /memory-note|note300|memoryNote/);
  assert.doesNotMatch(previewPage, /preview-memory-note|note300|memoryNote/);
  assert.match(page, /image\/jpeg/);
  assert.match(page, /localImageSlots/);
  assert.doesNotMatch(page, /photos:\s*configSnapshot/);
  assert.match(canvas, /availableHeight = .*420/);
  assert.match(css, /\.studio-canvas-card\s*\{[^}]*position:\s*sticky;[^}]*top:\s*20px/s);
  assert.match(css, /\.canvas-viewport\s*\{[^}]*height:\s*420px/s);
});

test("Studio page guards DOM updates for controls removed from the HTML shell", () => {
  const page = fs.readFileSync(path.join(root, "js/studio/page.js"), "utf8");
  assert.doesNotMatch(page, /\$\("#canvas-dimensions"\)\.textContent/);
  assert.doesNotMatch(page, /\$\("#memory-note/);
  assert.doesNotMatch(page, /\$\("#preview-button-canvas/);
  assert.match(page, /if \(canvasDimensions\) canvasDimensions\.textContent/);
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
  assert.match(canvas, /async function addStickerNode/);
  assert.match(canvas, /drawFrameDecorations\(\)/);
  assert.match(canvas, /if \(wasVisible\) transformer\.show\(\)/);
  assert.match(page, /link\.download = "memoria-lab-design\.png"/);
  assert.match(page, /loadStudioDesigns\(\)/);
  assert.match(css, /\.canvas-viewport\s*\{[^}]*overflow:\s*hidden/s);
});
