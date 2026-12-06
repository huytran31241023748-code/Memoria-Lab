const SAMPLES = {
  photostrip: {
    design_id: 101,
    version_id: 501,
    version_no: 1,
    product_id: 1,
    template_id: "tpl_strip_4_01",
    physical_size: "5x15cm",
    canvas: { width: 400, height: 1200 },
    background: { type: "color", value: "#F7EEE8" },
    slots: [
      { slot_index: 1, x: 30, y: 40, width: 340, height: 240, color: "#D8C3B8", label: "Ảnh 1" },
      { slot_index: 2, x: 30, y: 300, width: 340, height: 240, color: "#C9B1A6", label: "Ảnh 2" },
      { slot_index: 3, x: 30, y: 560, width: 340, height: 240, color: "#B89F94", label: "Ảnh 3" },
      { slot_index: 4, x: 30, y: 820, width: 340, height: 240, color: "#A68D82", label: "Ảnh 4" }
    ],
    text_layer: { content: "Memoria Photostrip 2026", font_family: "Be Vietnam Pro", font_size: 20, color: "#392F32", x: 30, y: 1120 },
    qr_zone: null
  },
  qr: {
    design_id: 102,
    version_id: 502,
    version_no: 1,
    product_id: 7,
    template_id: "tpl_qr_01",
    physical_size: "13x18cm",
    canvas: { width: 600, height: 840 },
    background: { type: "color", value: "#FFFDFB" },
    slots: [
      { slot_index: 1, x: 40, y: 40, width: 520, height: 580, color: "#E2D2C8", label: "Ảnh chính SP 7" }
    ],
    text_layer: { content: "Kỷ niệm Đà Lạt - Tiếng Việt ă â ê ô ơ ư đ", font_family: "Playfair Display", font_size: 22, color: "#392F32", x: 40, y: 680 },
    qr_zone: { enabled: true, x: 450, y: 690, width: 110, height: 110, locked: true }
  }
};

// Mẫu Combo (SP 8) gồm 2 cấu hình thiết kế tách rời chung combo_group_id
const COMBO_SAMPLE = {
  combo_group_id: "cmb_20261203_01",
  product_id: 8,
  items: [
    JSON.parse(JSON.stringify(SAMPLES.photostrip)),
    JSON.parse(JSON.stringify(SAMPLES.qr))
  ]
};

let currentState = null;
let savedSnapshot = null;
let undoStack = [];
let redoStack = [];
const MAX_HISTORY = 30;

const canvas = document.getElementById("studioCanvas");
const ctx = canvas.getContext("2d");
const jsonViewer = document.getElementById("jsonViewer");
const statusLog = document.getElementById("statusLog");
const btnUndo = document.getElementById("btnUndo");
const btnRedo = document.getElementById("btnRedo");
const comboSelect = document.getElementById("comboSlotSelect");

function log(msg) {
  statusLog.textContent = "Trạng thái: " + msg;
}

function pushHistory(state) {
  undoStack.push(JSON.stringify(state));
  if (undoStack.length > MAX_HISTORY) undoStack.shift();
  redoStack = [];
  updateHistoryButtons();
}

function updateHistoryButtons() {
  btnUndo.disabled = undoStack.length <= 1;
  btnRedo.disabled = redoStack.length === 0;
}

function renderCanvas(state, isExportMode = false) {
  if (!state) return;
  canvas.width = state.canvas.width;
  canvas.height = state.canvas.height;

  // 1. Nền
  ctx.fillStyle = state.background.value;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // 2. Viền an toàn (chỉ hiện khi chỉnh sửa, ẩn khi xuất PNG)
  if (!isExportMode) {
    ctx.save();
    ctx.strokeStyle = "#D9534F";
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(16, 16, canvas.width - 32, canvas.height - 32);
    ctx.restore();
  }

  // 3. Các ô ảnh nguồn
  state.slots.forEach((slot) => {
    ctx.fillStyle = slot.color;
    ctx.fillRect(slot.x, slot.y, slot.width, slot.height);
    ctx.fillStyle = "#392F32";
    ctx.font = "600 16px 'Be Vietnam Pro', sans-serif";
    ctx.fillText(slot.label, slot.x + 14, slot.y + 30);
  });

  // 4. Chữ tiếng Việt
  const t = state.text_layer;
  ctx.fillStyle = t.color;
  ctx.font = `600 ${t.font_size}px '${t.font_family}', sans-serif`;
  ctx.fillText(t.content, t.x, t.y);

  // 5. Vùng khóa QR (nếu là SP 7)
  if (state.qr_zone && state.qr_zone.enabled) {
    const q = state.qr_zone;
    ctx.fillStyle = "#392F32";
    ctx.fillRect(q.x, q.y, q.width, q.height);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "600 14px 'Be Vietnam Pro', sans-serif";
    ctx.fillText("QR ZONE", q.x + 20, q.y + 60);
  }

  jsonViewer.value = JSON.stringify(state, null, 2);
}

function loadDesign(designObj, label) {
  currentState = JSON.parse(JSON.stringify(designObj));
  undoStack = [];
  redoStack = [];
  pushHistory(currentState);
  document.getElementById("txtInput").value = currentState.text_layer.content;
  document.getElementById("fontSelect").value = currentState.text_layer.font_family;
  renderCanvas(currentState, false);
  log("Đã nạp " + label);
}

document.getElementById("btnLoadPhotostrip").onclick = () => {
  comboSelect.style.display = "none";
  loadDesign(SAMPLES.photostrip, "mẫu Photostrip 4 ô (SP 1)");
};

document.getElementById("btnLoadQR").onclick = () => {
  comboSelect.style.display = "none";
  loadDesign(SAMPLES.qr, "mẫu Khung QR (SP 7)");
};

document.getElementById("btnLoadCombo").onclick = () => {
  comboSelect.style.display = "inline-block";
  comboSelect.value = "0";
  loadDesign(COMBO_SAMPLE.items[0], "mẫu Combo (SP 8) - Thiết kế 1");
};

comboSelect.onchange = (e) => {
  const idx = Number(e.target.value);
  loadDesign(COMBO_SAMPLE.items[idx], `mẫu Combo (SP 8) - Thiết kế ${idx + 1}`);
};

document.getElementById("btnUpdateText").onclick = () => {
  if (!currentState) return;
  currentState.text_layer.content = document.getElementById("txtInput").value;
  currentState.text_layer.font_family = document.getElementById("fontSelect").value;
  pushHistory(currentState);
  renderCanvas(currentState, false);
  log("Đã cập nhật chữ tiếng Việt và đẩy vào lịch sử Undo.");
};

btnUndo.onclick = () => {
  if (undoStack.length <= 1) return;
  const current = undoStack.pop();
  redoStack.push(current);
  currentState = JSON.parse(undoStack[undoStack.length - 1]);
  renderCanvas(currentState, false);
  updateHistoryButtons();
  log("Đã hoàn tác (Undo) về trạng thái trước đó.");
};

btnRedo.onclick = () => {
  if (redoStack.length === 0) return;
  const next = redoStack.pop();
  undoStack.push(next);
  currentState = JSON.parse(next);
  renderCanvas(currentState, false);
  updateHistoryButtons();
  log("Đã làm lại (Redo) thao tác.");
};

document.getElementById("btnSaveJson").onclick = () => {
  if (!currentState) return;
  savedSnapshot = JSON.stringify(currentState);
  localStorage.setItem("memoria_studio_proto_save", savedSnapshot);
  log("Đã lưu cấu hình JSON vào bộ nhớ trình duyệt.");
};

document.getElementById("btnReloadJson").onclick = () => {
  const raw = localStorage.getItem("memoria_studio_proto_save") || savedSnapshot;
  if (!raw) {
    log("Chưa có bản lưu nào để mở lại.");
    return;
  }
  currentState = JSON.parse(raw);
  pushHistory(currentState);
  renderCanvas(currentState, false);
  log("Đã khôi phục đúng toàn bộ lớp từ cấu hình JSON đã lưu.");
};

document.getElementById("btnExportPng").onclick = () => {
  if (!currentState) return;
  renderCanvas(currentState, true); // Tắt viền hướng dẫn trước khi xuất
  const dataUrl = canvas.toDataURL("image/png");
  const link = document.createElement("a");
  link.download = `design_${currentState.design_id}_v${currentState.version_no}_print.png`;
  link.href = dataUrl;
  link.click();
  renderCanvas(currentState, false); // Bật lại viền hướng dẫn trên giao diện
  log("Đã xuất file PNG in (đã ẩn đường viền an toàn giao diện).");
};

// Tự động nạp mẫu QR khi mở trang
loadDesign(SAMPLES.qr, "mẫu Khung QR (SP 7)");
