const PREVIEW_SIZE = { strip: { width: 400, height: 1200 }, frame: { width: 800, height: 1200 } };
const PRINT_SIZE = {
  "5x15cm": { width: 591, height: 1772 },
  "10x15cm": { width: 1181, height: 1772 }
};
const MAX_FILE_SIZE = 20 * 1024 * 1024;
const MAX_HISTORY = 20;
// Chỉ mã thử kỹ thuật, không đại diện trang kỷ niệm đang hoạt động.
const QR_SHARE_URL = "https://example.invalid/memory/00112233445566778899aabbccddeeff";

function makeTransforms(slotCount, dimensions, startY, slotHeight, gap) {
  return Array.from({ length: slotCount }, (_, index) => ({
    slot_index: index + 1,
    x: dimensions.x,
    y: startY + index * (slotHeight + gap),
    width: dimensions.width,
    height: slotHeight,
    crop: { x: 0, y: 0, width: 1, height: 1 },
    rotation: 0,
    z_index: index + 1
  }));
}

function makeDesign({
  designId,
  versionId,
  productId,
  templateId,
  templateCode,
  physicalSize,
  imageTransforms,
  text,
  textY,
  qrZone = null,
  comboGroupId = null
}) {
  return {
    design_id: designId,
    version_id: versionId,
    combo_group_id: comboGroupId,
    version_no: 1,
    product_id: productId,
    template_id: templateId,
    template_code: templateCode,
    physical_size: physicalSize,
    source_images: imageTransforms.map((transform) => ({
      slot_index: transform.slot_index,
      file_id: null,
      filter: "none"
    })),
    image_transforms: imageTransforms,
    text_layers: [{
      content: text,
      zone: "free",
      font_family: "Be Vietnam Pro",
      font_size: 20,
      color: "#392f32",
      x: 40,
      y: textY,
      rotation: 0,
      z_index: imageTransforms.length + 1
    }],
    sticker_layers: [],
    background: { type: "color", value: "#F7EEE8" },
    locked_zones: qrZone ? [{
      id: "qr", x: qrZone.x, y: qrZone.y,
      width: qrZone.width, height: qrZone.height, locked: true
    }] : [],
    qr_zone: qrZone,
    preview_file_id: null,
    print_file_id: null
  };
}

const stripTransforms = makeTransforms(3, { x: 40, width: 320 }, 40, 220, 40);
const qrTransforms = makeTransforms(3, { x: 40, width: 320 }, 40, 190, 30);

const SAMPLES = {
  photostrip: makeDesign({
    designId: 101,
    versionId: 10101,
    productId: 1,
    templateId: 1,
    templateCode: "TPL-PS-01",
    physicalSize: "5x15cm",
    imageTransforms: stripTransforms,
    text: "Memoria Photostrip 2026",
    textY: 1050
  }),
  qr: makeDesign({
    designId: 701,
    versionId: 70101,
    productId: 7,
    templateId: 7,
    templateCode: "TPL-QR-01",
    physicalSize: "5x15cm",
    imageTransforms: qrTransforms,
    text: "Kỷ niệm Đà Lạt - Tiếng Việt ă â ê ô ơ ư đ",
    textY: 1120,
    qrZone: {
      x: 80,
      y: 780,
      enabled: true,
      width: 240,
      height: 240,
      locked: true
    }
  })
};

const COMBO_GROUP_ID = 801;
const COMBO_SAMPLE = {
  combo_group_id: COMBO_GROUP_ID,
  product_id: 8,
  items: [
    makeDesign({
      designId: 801,
      versionId: 80101,
      productId: 8,
      templateId: 1,
      templateCode: "TPL-PS-01",
      physicalSize: "5x15cm",
      imageTransforms: makeTransforms(3, { x: 40, width: 320 }, 40, 220, 40),
      text: "Combo Photostrip",
      textY: 1050,
      comboGroupId: COMBO_GROUP_ID
    }),
    makeDesign({
      designId: 802,
      versionId: 80201,
      productId: 8,
      templateId: 8,
      templateCode: "TPL-FR-01",
      physicalSize: "10x15cm",
      imageTransforms: makeTransforms(1, { x: 60, width: 680 }, 60, 820, 0),
      text: "Combo Khung ảnh",
      textY: 1040,
      comboGroupId: COMBO_GROUP_ID
    })
  ]
};

let currentState = null;
let savedSnapshot = null;
let activeComboIndex = null;
let comboDraftStates = [];
let comboHistories = [];
let undoStack = [];
let redoStack = [];

const canvas = document.getElementById("studioCanvas");
const ctx = canvas.getContext("2d");
const jsonViewer = document.getElementById("jsonViewer");
const statusLog = document.getElementById("statusLog");
const btnUndo = document.getElementById("btnUndo");
const btnRedo = document.getElementById("btnRedo");
const comboSelect = document.getElementById("comboSlotSelect");
const txtInput = document.getElementById("txtInput");
const zoneSelect = document.getElementById("layerZoneSelect");
const fontSelect = document.getElementById("fontSelect");
const fontSizeInput = document.getElementById("fontSizeInput");
const colorInput = document.getElementById("colorInput");
const slotSelect = document.getElementById("slotSelect");
const filterSelect = document.getElementById("filterSelect");

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function log(message) {
  statusLog.textContent = `Trạng thái: ${message}`;
}

function getHistory() {
  return activeComboIndex === null
    ? { undoStack, redoStack }
    : comboHistories[activeComboIndex];
}

function updateHistoryButtons() {
  const history = getHistory();
  btnUndo.disabled = !history || history.undoStack.length <= 1;
  btnRedo.disabled = !history || history.redoStack.length === 0;
}

function pushHistory(state) {
  const history = getHistory();
  history.undoStack.push(JSON.stringify(state));
  if (history.undoStack.length > MAX_HISTORY + 1) history.undoStack.shift();
  history.redoStack.length = 0;
  updateHistoryButtons();
}

function updateJsonViewer() {
  if (!currentState) {
    jsonViewer.value = "";
    return;
  }
  if (activeComboIndex === null) {
    jsonViewer.value = JSON.stringify(currentState, null, 2);
    return;
  }
  const items = comboDraftStates.map((state, index) =>
    index === activeComboIndex ? clone(currentState) : clone(state)
  );
  jsonViewer.value = JSON.stringify({
    combo_group_id: COMBO_GROUP_ID,
    product_id: 8,
    items
  }, null, 2);
}

function syncInputsFromState() {
  if (!currentState) return;
  const layer = currentState.text_layers[0];
  txtInput.value = layer.content;
  txtInput.maxLength = layer.zone === "caption" ? 60 : 300;
  zoneSelect.value = layer.zone;
  fontSelect.value = layer.font_family;
  fontSizeInput.value = String(layer.font_size);
  colorInput.value = layer.color;
  const selectedSlot = Number(slotSelect.value);
  const image = currentState.source_images.find((source) => source.slot_index === selectedSlot)
    || currentState.source_images[0];
  if (image) {
    slotSelect.value = String(image.slot_index);
    filterSelect.value = image.filter;
  }
  const availableSlots = new Set(currentState.source_images.map((source) => String(source.slot_index)));
  Array.from(slotSelect.options).forEach((option) => {
    option.hidden = !availableSlots.has(option.value);
  });
  updateJsonViewer();
}

function syncStateFromInputs() {
  if (!currentState) return false;
  const limit = zoneSelect.value === "caption" ? 60 : 300;
  if (txtInput.value.length > limit) {
    log(`Nội dung ${zoneSelect.value === "caption" ? "caption" : "lớp chữ"} vượt giới hạn ${limit} ký tự.`);
    return false;
  }
  const layer = currentState.text_layers[0];
  layer.content = txtInput.value;
  layer.zone = zoneSelect.value;
  layer.font_family = fontSelect.value;
  layer.font_size = Number(fontSizeInput.value);
  layer.color = colorInput.value;
  const source = currentState.source_images.find((image) =>
    image.slot_index === Number(slotSelect.value)
  );
  if (source) source.filter = filterSelect.value;
  return true;
}

function getPrintSize(state) {
  const size = PRINT_SIZE[state.physical_size];
  if (!size) throw new Error(`Chưa cấu hình kích thước in cho ${state.physical_size}.`);
  return size;
}

function getPreviewSize(state) {
  return state.physical_size === "10x15cm" ? PREVIEW_SIZE.frame : PREVIEW_SIZE.strip;
}

function applyFilterColor(color, filter) {
  if (filter === "grayscale") return "#AAA39F";
  if (filter === "sepia") return "#C9A987";
  return color;
}

function renderQRCode(context, state, scaleX, scaleY) {
  const zone = state.qr_zone;
  if (state.product_id !== 7 || !zone?.enabled) return;
  if (typeof window.qrcode !== "function") {
    throw new Error("Không tải được thư viện QR; hãy kiểm tra kết nối rồi thử lại.");
  }
  const code = window.qrcode(0, "M");
  code.addData(QR_SHARE_URL);
  code.make();

  const moduleCount = code.getModuleCount();
  const quietModules = 4;
  const totalModules = moduleCount + quietModules * 2;
  const boxWidth = Math.floor(zone.width * scaleX);
  const boxHeight = Math.floor(zone.height * scaleY);
  const moduleSize = Math.floor(Math.min(boxWidth, boxHeight) / totalModules);
  if ((scaleX > 1 || scaleY > 1) && moduleSize * totalModules < 296) {
    throw new Error("Vùng QR phải rộng ít nhất 296 px ở kích thước in.");
  }
  const qrSize = moduleSize * totalModules;
  const x = Math.round(zone.x * scaleX + (boxWidth - qrSize) / 2);
  const y = Math.round(zone.y * scaleY + (boxHeight - qrSize) / 2);

  context.fillStyle = "#FFFFFF";
  context.fillRect(x, y, qrSize, qrSize);
  context.fillStyle = "#000000";
  for (let row = 0; row < moduleCount; row += 1) {
    for (let column = 0; column < moduleCount; column += 1) {
      if (code.isDark(row, column)) {
        context.fillRect(
          x + (column + quietModules) * moduleSize,
          y + (row + quietModules) * moduleSize,
          moduleSize,
          moduleSize
        );
      }
    }
  }
}

function renderDesign(context, state, width, height, showSafeArea) {
  const previewSize = getPreviewSize(state);
  const scaleX = width / previewSize.width;
  const scaleY = height / previewSize.height;
  context.fillStyle = state.background.value;
  context.fillRect(0, 0, width, height);

  state.image_transforms.forEach((transform, index) => {
    const source = state.source_images.find((image) => image.slot_index === transform.slot_index);
    const x = transform.x * scaleX;
    const y = transform.y * scaleY;
    const w = transform.width * scaleX;
    const h = transform.height * scaleY;
    context.save();
    context.translate(x + w / 2, y + h / 2);
    context.rotate((transform.rotation * Math.PI) / 180);
    context.fillStyle = applyFilterColor(["#D8C3B8", "#C9B1A6", "#B89F94"][index % 3], source?.filter);
    context.fillRect(-w / 2, -h / 2, w, h);
    context.fillStyle = "#392F32";
    context.font = `600 ${Math.max(12, 16 * scaleY)}px 'Be Vietnam Pro', sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(`Ảnh ${transform.slot_index}${source?.file_id ? ` · ${source.file_id}` : ""}`, 0, 0, w - 20);
    context.restore();
  });

  state.text_layers.forEach((layer) => {
    context.save();
    context.translate(layer.x * scaleX, layer.y * scaleY);
    context.rotate((layer.rotation * Math.PI) / 180);
    context.fillStyle = layer.color;
    context.font = `600 ${layer.font_size * scaleY}px '${layer.font_family}', sans-serif`;
    context.textAlign = "left";
    context.textBaseline = "alphabetic";
    context.fillText(layer.content, 0, 0, width - layer.x * scaleX - 36);
    context.restore();
  });

  renderQRCode(context, state, scaleX, scaleY);

  if (showSafeArea) {
    context.save();
    context.strokeStyle = "#D9534F";
    context.lineWidth = 2;
    context.setLineDash([6, 4]);
    const marginX = 36 * width / getPrintSize(state).width;
    const marginY = 36 * height / getPrintSize(state).height;
    context.strokeRect(marginX, marginY, width - 2 * marginX, height - 2 * marginY);
    context.restore();
  }
}

function renderCanvas(state, isExportMode = false) {
  if (!state) return;
  const { width, height } = getPreviewSize(state);
  canvas.width = width;
  canvas.height = height;
  renderDesign(ctx, state, width, height, !isExportMode);
  updateJsonViewer();
}

function renderAndSync() {
  syncInputsFromState();
  renderCanvas(currentState, false);
}

function resetHistory() {
  undoStack = [];
  redoStack = [];
  pushHistory(currentState);
}

function loadDesign(design, label) {
  activeComboIndex = null;
  comboDraftStates = [];
  comboHistories = [];
  comboSelect.style.display = "none";
  currentState = clone(design);
  resetHistory();
  renderAndSync();
  log(`Đã nạp ${label}`);
}

document.getElementById("btnLoadPhotostrip").onclick = () => {
  loadDesign(SAMPLES.photostrip, "mẫu Photostrip 3 ô (SP 1)");
};

document.getElementById("btnLoadQR").onclick = () => {
  loadDesign(SAMPLES.qr, "mẫu Dải ảnh QR 3 ô (SP 7)");
};

document.getElementById("btnLoadCombo").onclick = () => {
  comboDraftStates = clone(COMBO_SAMPLE.items);
  comboHistories = comboDraftStates.map((state) => ({
    undoStack: [JSON.stringify(state)],
    redoStack: []
  }));
  activeComboIndex = 0;
  comboSelect.style.display = "inline-block";
  comboSelect.value = "0";
  currentState = clone(comboDraftStates[0]);
  renderAndSync();
  updateHistoryButtons();
  log("Đã nạp Combo SP 8 gồm dải ảnh 3 ô và khung ảnh 1 ô.");
};

comboSelect.onchange = (event) => {
  if (activeComboIndex !== null && !syncStateFromInputs()) {
    comboSelect.value = String(activeComboIndex);
    return;
  }
  if (activeComboIndex !== null) {
    comboDraftStates[activeComboIndex] = clone(currentState);
  }
  activeComboIndex = Number(event.target.value);
  currentState = clone(comboDraftStates[activeComboIndex]);
  renderAndSync();
  updateHistoryButtons();
  log(`Đã chuyển sang thành phần Combo ${activeComboIndex + 1}; thay đổi của từng thành phần được giữ riêng.`);
};

zoneSelect.onchange = () => {
  txtInput.maxLength = zoneSelect.value === "caption" ? 60 : 300;
};

slotSelect.onchange = () => {
  const source = currentState?.source_images.find((image) =>
    image.slot_index === Number(slotSelect.value)
  );
  if (source) filterSelect.value = source.filter;
};

document.getElementById("btnUpdateText").onclick = () => {
  if (!currentState || !syncStateFromInputs()) return;
  pushHistory(currentState);
  renderCanvas(currentState, false);
  if (activeComboIndex !== null) comboDraftStates[activeComboIndex] = clone(currentState);
  log("Đã cập nhật cấu hình và lưu trạng thái vào lịch sử Undo.");
};

btnUndo.onclick = () => {
  const history = getHistory();
  if (!history || history.undoStack.length <= 1) return;
  history.redoStack.push(history.undoStack.pop());
  currentState = JSON.parse(history.undoStack[history.undoStack.length - 1]);
  if (activeComboIndex !== null) comboDraftStates[activeComboIndex] = clone(currentState);
  renderAndSync();
  updateHistoryButtons();
  log("Đã hoàn tác; canvas và toàn bộ ô nhập đã được đồng bộ.");
};

btnRedo.onclick = () => {
  const history = getHistory();
  if (!history || history.redoStack.length === 0) return;
  const next = history.redoStack.pop();
  history.undoStack.push(next);
  currentState = JSON.parse(next);
  if (activeComboIndex !== null) comboDraftStates[activeComboIndex] = clone(currentState);
  renderAndSync();
  updateHistoryButtons();
  log("Đã làm lại; canvas và toàn bộ ô nhập đã được đồng bộ.");
};

function getSavePayload() {
  if (activeComboIndex === null) return clone(currentState);
  comboDraftStates[activeComboIndex] = clone(currentState);
  return {
    combo_group_id: COMBO_GROUP_ID,
    product_id: 8,
    items: clone(comboDraftStates)
  };
}

document.getElementById("btnSaveJson").onclick = () => {
  if (!currentState || !syncStateFromInputs()) return;
  const payload = getSavePayload();
  savedSnapshot = JSON.stringify(payload);
  localStorage.setItem("memoria_studio_proto_save_v3", savedSnapshot);
  updateJsonViewer();
  log(activeComboIndex === null
    ? "Đã lưu cấu hình JSON."
    : `Đã lưu Combo ${COMBO_GROUP_ID} với design_id/version_id độc lập cho từng thành phần.`);
};

document.getElementById("btnReloadJson").onclick = () => {
  const raw = localStorage.getItem("memoria_studio_proto_save_v3") || savedSnapshot;
  if (!raw) {
    log("Chưa có bản lưu nào để mở lại.");
    return;
  }
  let parsed;
  try { parsed = JSON.parse(raw); } catch {
    log("Bản lưu JSON bị lỗi; hãy nạp mẫu để thử lại.");
    return;
  }
  if (parsed.product_id === 8 && Array.isArray(parsed.items)) {
    comboDraftStates = clone(parsed.items);
    comboHistories = comboDraftStates.map((state) => ({
      undoStack: [JSON.stringify(state)],
      redoStack: []
    }));
    activeComboIndex = 0;
    comboSelect.style.display = "inline-block";
    comboSelect.value = "0";
    currentState = clone(comboDraftStates[0]);
    updateHistoryButtons();
  } else {
    currentState = parsed;
    activeComboIndex = null;
    comboDraftStates = [];
    comboHistories = [];
    comboSelect.style.display = "none";
    resetHistory();
  }
  renderAndSync();
  log("Đã khôi phục cấu hình JSON đã lưu.");
};

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.download = filename;
  link.href = url;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function crc32(bytes) {
  let crc = 0xFFFFFFFF;
  bytes.forEach((byte) => {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ ((crc & 1) ? 0xEDB88320 : 0);
    }
  });
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function makePngChunk(type, data) {
  const chunk = new Uint8Array(12 + data.length);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.length);
  for (let index = 0; index < 4; index += 1) {
    chunk[index + 4] = type.charCodeAt(index);
  }
  chunk.set(data, 8);
  view.setUint32(8 + data.length, crc32(chunk.subarray(4, 8 + data.length)));
  return chunk;
}

async function setPngResolution300Ppi(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const signature = [137, 80, 78, 71, 13, 10, 26, 10];
  if (!signature.every((byte, index) => bytes[index] === byte)) {
    throw new Error("Trình duyệt không tạo được PNG hợp lệ.");
  }

  const pixelsPerMeter = 11811;
  const physicalData = new Uint8Array(9);
  const physicalView = new DataView(physicalData.buffer);
  physicalView.setUint32(0, pixelsPerMeter);
  physicalView.setUint32(4, pixelsPerMeter);
  physicalData[8] = 1;
  const physicalChunk = makePngChunk("pHYs", physicalData);
  const chunks = [bytes.subarray(0, 8)];
  let offset = 8;
  let foundHeader = false;

  while (offset + 12 <= bytes.length) {
    const length = new DataView(bytes.buffer, bytes.byteOffset + offset, 4).getUint32(0);
    const end = offset + length + 12;
    if (end > bytes.length) throw new Error("PNG không hợp lệ: chunk bị cắt cụt.");
    const type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
    if (type !== "pHYs") chunks.push(bytes.subarray(offset, end));
    if (type === "IHDR") {
      foundHeader = true;
      chunks.push(physicalChunk);
    }
    offset = end;
    if (type === "IEND") break;
  }

  if (!foundHeader) throw new Error("PNG không hợp lệ: thiếu chunk IHDR.");
  return new Blob(chunks, { type: "image/png" });
}

function canvasToBlob(printCanvas) {
  return new Promise((resolve, reject) => {
    printCanvas.toBlob(async (blob) => {
      try {
        if (!blob) throw new Error("Trình duyệt không tạo được PNG.");
        const printBlob = await setPngResolution300Ppi(blob);
        if (printBlob.size > MAX_FILE_SIZE) {
          throw new Error(`File PNG vượt giới hạn 20 MiB (${printBlob.size} byte); không thể tải xuống.`);
        }
        resolve(printBlob);
      } catch (error) {
        reject(error);
      }
    }, "image/png");
  });
}

async function exportDesign(state, filename) {
  const size = getPrintSize(state);
  const printCanvas = document.createElement("canvas");
  printCanvas.width = size.width;
  printCanvas.height = size.height;
  const printContext = printCanvas.getContext("2d");
  renderDesign(printContext, state, size.width, size.height, false);
  const blob = await canvasToBlob(printCanvas);
  downloadBlob(blob, filename);
  return { filename, design_id: state.design_id, version_id: state.version_id, size };
}

document.getElementById("btnExportPng").onclick = async () => {
  if (!currentState || !syncStateFromInputs()) return;
  try {
    const exported = [];
    if (activeComboIndex === null) {
      const state = clone(currentState);
      const filename = `design_${state.design_id}_v${state.version_no}_print.png`;
      exported.push(await exportDesign(state, filename));
      // Tải xuống chưa tạo files.file_id; không ghi tên file vào trường ID.
    } else {
      comboDraftStates[activeComboIndex] = clone(currentState);
      for (let index = 0; index < comboDraftStates.length; index += 1) {
        const state = comboDraftStates[index];
        const filename = `order_demo_combo_item${index + 1}_v${state.version_no}.png`;
        exported.push(await exportDesign(state, filename));
        // Chỉ backend upload mới cấp print_file_id.
      }
      localStorage.setItem("memoria_studio_proto_save_v3", JSON.stringify({
        combo_group_id: COMBO_GROUP_ID,
        product_id: 8,
        items: clone(comboDraftStates)
      }));
    }
    renderAndSync();
    log(`Đã xuất PNG: ${exported.map((file) =>
      `${file.filename} → ${file.design_id}/${file.version_id} (${file.size.width}×${file.size.height} px)`
    ).join("; ")}.`);
  } catch (error) {
    log(`Lỗi xuất PNG: ${error.message}`);
    window.alert(`Không thể xuất PNG: ${error.message}`);
  }
};

loadDesign(SAMPLES.qr, "mẫu Dải ảnh QR 3 ô (SP 7)");
