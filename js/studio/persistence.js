import { apiRequest } from "../core/api-client.js";
import { uploadStudioArtifact } from "./images.js";
import { createCanvasConfig, mapStudioImageTransform, normalizePhysicalSize, isSupportedStudioProduct, STUDIO_PRODUCTS } from "./state.js";

export async function loadStudioDesign(designId, request = apiRequest, versionId = null) {
  const response = await request(`designs/${encodeURIComponent(designId)}${versionId ? `?version_id=${encodeURIComponent(versionId)}` : ""}`, { cache: "no-store" });
  const design = response?.data;
  if (!design || !Number.isSafeInteger(design.design_id) || !Number.isSafeInteger(design.version_id)
    || !Number.isSafeInteger(design.product_id) || !Number.isSafeInteger(design.template_id)
    || typeof design.canvas_config_json !== "string") {
    throw new Error("API không trả về phiên bản thiết kế hợp lệ.");
  }
  if (!isSupportedStudioProduct(design.product_id)) {
    throw new Error(`Sản phẩm SP${design.product_id} chưa nằm trong phạm vi Studio hiện tại (SP1–SP8).`);
  }
  const product = STUDIO_PRODUCTS[design.product_id];
  let config;
  try { config = JSON.parse(design.canvas_config_json); }
  catch { throw new Error("Cấu hình canvas đã lưu không phải JSON hợp lệ."); }
  const slotCount = config?.source_images?.length;
  const comboSlots = ({ "5x15": 3, "10x15": 1 })[normalizePhysicalSize(design.physical_size)];
  const expectedSlots = Array.from({ length: slotCount }, (_, index) => index + 1);
  let templateConfig;
  try { templateConfig = JSON.parse(design.template_config_json); } catch { /* API cũ chưa trả cấu hình mẫu. */ }
  const templateBounds = templateConfig?.image_transforms;
  const slotBounds = Array.isArray(templateBounds) && templateBounds.length === slotCount
    && templateBounds.every((item, index) => item?.slot_index === expectedSlots[index]) ? templateBounds : null;
  const validCount = design.product_id === 8 ? comboSlots === slotCount : Boolean(slotBounds) || product.slots === slotCount;
  if (!slotCount || !validCount || !Array.isArray(config.source_images) || !Array.isArray(config.image_transforms)
    || config.source_images.length !== slotCount
    || config.image_transforms.length !== slotCount
    || config.source_images.some((item, index) => item?.slot_index !== expectedSlots[index])
    || config.image_transforms.some((item, index) => item?.slot_index !== expectedSlots[index])
    || (design.product_id === 7
      ? !(config.qr_zone?.enabled === true && config.qr_zone?.locked === true)
      : config.qr_zone !== null)) {
    throw new Error(`Cấu hình thiết kế không khớp bố cục ${product.name}; không thể nạp lên canvas này.`);
  }
  return { ...design, canvas_config: config, slotBounds };
}

export async function loadStudioDesigns(request = apiRequest) {
  const response = await request("designs", { cache: "no-store" });
  if (!Array.isArray(response?.data)) {
    throw new Error("API không trả về danh sách thiết kế hợp lệ.");
  }
  return response.data.filter((design) => (
    Number.isSafeInteger(design.design_id)
    && Number.isSafeInteger(design.version_no)
    && design.version_no > 0
    && Number.isSafeInteger(design.product_id)
    && design.product_id > 0
  ));
}

export async function loadStudioCombo(groupId, entries, request = apiRequest) {
  if (!Number.isSafeInteger(groupId) || !entries.length) throw new Error("Không tìm thấy nhóm thiết kế combo.");
  const designs = await Promise.all(entries.map(({ design_id, version_id }) => loadStudioDesign(design_id, request, version_id)));
  const config = createCanvasConfig(8);
  const components = [];
  for (const [index, design] of designs.entries()) {
    const frame = normalizePhysicalSize(design.physical_size) === "10x15";
    const componentNo = frame ? 2 : 1;
    if (design.product_id !== 8 || design.combo_group_id !== groupId
      || (entries[index].component_no && entries[index].component_no !== componentNo)
      || components.some((item) => item.componentNo === componentNo)) {
      throw new Error("Thành phần không khớp nhóm thiết kế combo.");
    }
    const slots = frame ? [4] : [1, 2, 3];
    const slotBounds = design.slotBounds ?? createCanvasConfig(frame ? 4 : 1).image_transforms;
    slots.forEach((slot, position) => {
      config.source_images[slot - 1] = { ...design.canvas_config.source_images[position], slot_index: slot };
      if (config.source_images[slot - 1].file_id) {
        config.image_transforms[slot - 1] = mapStudioImageTransform(
          design.canvas_config.image_transforms[position],
          slotBounds[position],
          config.image_transforms[slot - 1],
          { inverse: true },
        );
      }
    });
    if (componentNo === 1) config.background = structuredClone(design.canvas_config.background);
    components.push({ componentNo, slots, designId: design.design_id, versionId: design.version_id,
      templateId: design.template_id, templateVersion: design.template_version, templateCode: design.template_code,
      slotBounds, config: design.canvas_config });
  }
  return { ...designs[0], canvas_config: config, comboComponents: components };
}

export async function saveCartDesignVersion(save, saveCopy, editingCart) {
  try {
    return await save();
  } catch (error) {
    if (!editingCart || error.code !== "DESIGN_VERSION_CONFLICT") throw error;
    return saveCopy();
  }
}

export async function saveStudioDesign(state, config, request = apiRequest) {
  const product = isSupportedStudioProduct(state.productId) ? STUDIO_PRODUCTS[state.productId] : null;
  if (!product) {
    throw new RangeError("Sản phẩm Studio chưa nằm trong phạm vi hỗ trợ (SP1, SP2, SP3, SP5).");
  }
  const templateCode = state.templateCode || product.templateCode;
  if (!state.templateId && !templateCode) throw new Error("Chưa có mẫu khung được ánh xạ cho sản phẩm này.");
  const configSnapshot = structuredClone(config);
  const body = {
    ...(Number.isSafeInteger(state.templateId)
      ? { template_id: state.templateId }
      : { template_code: templateCode }),
    canvas_config_json: configSnapshot,
    preview_file_id: null,
    print_file_id: null,
  };
  let response;
  if (state.designId) {
    response = await request(`designs/${state.designId}`, {
      method: "PUT",
      body: JSON.stringify({ ...body, version_id: state.versionId }),
    });
  } else {
    response = await request("designs", {
      method: "POST",
      body: JSON.stringify({
        ...body,
        product_id: state.productId,
        ...(state.productId === 8 && state.comboGroupId ? { combo_group_id: state.comboGroupId } : {}),
      }),
    });
  }
  const design = response?.data;
  if (!Number.isSafeInteger(design?.design_id) || !Number.isSafeInteger(design?.version_id)
    || !Number.isSafeInteger(design?.version_no)) {
    throw new Error("API không trả về mã thiết kế và phiên bản hợp lệ.");
  }
  return design;
}

export async function attachStudioExportFiles(
  state,
  { versionId, previewFileId, printFileId },
  request = apiRequest,
) {
  if (!Number.isSafeInteger(state.designId) || !Number.isSafeInteger(versionId)
    || !Number.isSafeInteger(previewFileId) || !Number.isSafeInteger(printFileId)
    || previewFileId === printFileId) {
    throw new TypeError("Thiếu mã thiết kế, phiên bản hoặc file xuất hợp lệ.");
  }
  const response = await request(`designs/${state.designId}/export`, {
    method: "POST",
    body: JSON.stringify({
      version_id: versionId,
      preview_file_id: previewFileId,
      print_file_id: printFileId,
    }),
  });
  const design = response?.data;
  if (design?.design_id !== state.designId || design?.version_id !== versionId
    || design?.preview_file_id !== previewFileId || design?.print_file_id !== printFileId
    || design?.cart_ready !== true) {
    throw new Error("API chưa xác nhận file cho đúng phiên bản thiết kế.");
  }
  return design;
}

export async function finalizeStudioExport(
  state,
  versionId,
  files,
  { uploadArtifact = uploadStudioArtifact, request = apiRequest } = {},
) {
  const [preview, print] = await Promise.allSettled([
    uploadArtifact(files.preview, "preview"),
    uploadArtifact(files.print, "print"),
  ]);
  if (preview.status === "rejected") throw preview.reason;
  if (print.status === "rejected") throw print.reason;
  return attachStudioExportFiles(state, {
    versionId,
    previewFileId: preview.value.file_id,
    printFileId: print.value.file_id,
  }, request);
}

export function persistStudioDesign(context) {
  return saveStudioDesign(context.state, context.config, context.request);
}


// Ảnh tải dở của luồng cũ vẫn được giữ khi đi thẳng từ giỏ vào màn upload cố định.
export async function restoreCartPendingPhotos({ storage, cartItemId, productId, canvas }) {
  const counts = { 4: [1], 6: [3], 7: [3], 8: [3, 1] }[productId];
  if (!counts) return false;
  const raw = storage.getItem(`memoria:product-pending-uploads:${cartItemId}`);
  if (!raw) return false;
  const saved = JSON.parse(raw);
  if (saved?.cart_item_id !== cartItemId || saved.product_id !== productId) return false;
  if (!Array.isArray(saved.groups) || saved.groups.length !== counts.length
    || saved.groups.some((group, index) => !Array.isArray(group.file_ids)
      || group.file_ids.length !== counts[index]
      || group.file_ids.some(id => id !== null && (!Number.isSafeInteger(id) || id < 1)))) {
    throw new Error("Ảnh tải dở không khớp bố cục sản phẩm; dữ liệu cũ vẫn được giữ trong phiên.");
  }
  const ids = saved.groups.flatMap(group => group.file_ids);
  for (const [index, id] of ids.entries()) {
    if (id !== null) await canvas.setImage(index + 1, id);
  }
  return ids.some(id => id !== null);
}
