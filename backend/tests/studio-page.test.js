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

test("canvas config uses the API contract, complete photo slots, and SP7-only locked QR zone", async () => {
  const { createCanvasConfig } = await studio;
  const standard = createCanvasConfig(1);
  assert.deepEqual(Object.keys(standard).sort(), [
    "background", "image_transforms", "locked_zones", "qr_zone", "source_images", "sticker_layers", "text_layers",
  ]);
  assert.equal(standard.source_images.length, 3);
  assert.equal(standard.image_transforms.length, 3);
  assert.ok(standard.source_images.every((image) => image.file_id === null));
  assert.deepEqual(JSON.parse(standard.background.value), { color: "#F7EEE8" });
  assert.ok(standard.locked_zones.every((zone) => zone.x === 36 && zone.y === 36));
  assert.equal(standard.qr_zone, null);
  assert.equal(JSON.parse((await studio.then(({ createStudioState }) => createStudioState({ productId: 1 }))).config.background.value).frame_style, "classic");
  const qr = createCanvasConfig(7);
  assert.equal(qr.qr_zone.enabled, true);
  assert.equal(qr.qr_zone.locked, true);
  assert.ok(qr.qr_zone.width >= 296 && qr.qr_zone.height >= 296);
  assert.equal(createCanvasConfig(8, { component: "frame" }).source_images.length, 1);
  assert.equal(createCanvasConfig(8, { component: "frame" }).qr_zone, null);
  assert.equal(createCanvasConfig(4, { slotCount: 4 }).source_images.length, 4);
  assert.equal(createCanvasConfig(6, { slotCount: 8 }).source_images.length, 8);
  assert.throws(() => createCanvasConfig(6, { slotCount: 3 }), /từ 4 đến 8/);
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

test("design loading validates and restores the latest API canvas JSON", async () => {
  const { loadStudioDesign } = await import("../../js/studio/persistence.js");
  const config = await studio.then(({ createCanvasConfig }) => createCanvasConfig(7));
  const loaded = await loadStudioDesign(15, async (route, options) => {
    assert.equal(route, "designs/15");
    assert.equal(options.cache, "no-store");
    return {
      success: true,
      data: {
        design_id: 15,
        version_id: 27,
        version_no: 2,
        product_id: 7,
        physical_size: "5x15",
        canvas_config_json: JSON.stringify(config),
      },
    };
  });
  assert.equal(loaded.canvas_config.qr_zone.locked, true);
  assert.equal(loaded.version_no, 2);
  await assert.rejects(loadStudioDesign(15, async () => ({
    success: true,
    data: { design_id: 15, version_id: 27, canvas_config_json: "{" },
  })), /JSON hợp lệ/);
});

test("saved-design list uses the authenticated designs collection endpoint", async () => {
  const { loadStudioDesigns } = await import("../../js/studio/persistence.js");
  const calls = [];
  const designs = await loadStudioDesigns(async (route, options) => {
    calls.push([route, options]);
    return {
      success: true,
      data: [
        { design_id: 5, version_no: 2, physical_size: "5x15" },
        { design_id: "bad", version_no: 1 },
        { design_id: 6, version_no: 0 },
      ],
    };
  });
  assert.deepEqual(calls, [["designs", { cache: "no-store" }]]);
  assert.deepEqual(designs, [{ design_id: 5, version_no: 2, physical_size: "5x15" }]);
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

test("the simplified Studio exposes one sample, four frames and a saved-design selector", () => {
  const html = fs.readFileSync(path.join(root, "studio.html"), "utf8");
  const dom = new JSDOM(html);
  try {
    const { document } = dom.window;
    assert.match(document.querySelector("#canvas-title")?.textContent || "", /Photostrip 1×3/);
    assert.ok(document.querySelector("#sticker-picker"));
    assert.equal(document.querySelectorAll("#frame-style option").length, 4);
    assert.ok(document.querySelector("#saved-designs"));
    assert.ok(document.querySelector("#studio-login-link"));
    assert.equal(document.querySelector("#product-select"), null);
    assert.equal(document.querySelector("#preview-order-button"), null);
    assert.equal(document.querySelector("#download-png-button")?.disabled, false);
    assert.doesNotMatch(html, /Đang tải thiết kế/);
    assert.equal(document.querySelector("#background-pattern"), null);
    assert.doesNotMatch(html, /Hoa văn nền|Chấm bi|Ô cờ|Kẻ sọc/);
  } finally {
    dom.window.close();
  }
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
    assert.match(document.querySelector("footer")?.textContent || "", /In lại những điều muốn nhớ\./);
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
  assert.match(canvas, /async function addStickerNode/);
  assert.match(canvas, /drawFrameDecorations\(\)/);
  assert.match(canvas, /if \(wasVisible\) transformer\.show\(\)/);
  assert.match(page, /link\.download = "memoria-lab-design\.png"/);
  assert.match(page, /loadStudioDesigns\(\)/);
  assert.match(css, /\.canvas-viewport\s*\{[^}]*overflow:\s*hidden/s);
});
