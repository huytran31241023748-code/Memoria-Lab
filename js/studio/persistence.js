import { apiRequest } from "../core/api-client.js";
import { uploadStudioArtifact } from "./images.js";
import { isSupportedStudioProduct, STUDIO_PRODUCTS } from "./state.js";

export async function loadStudioDesign(designId, request = apiRequest) {
  const response = await request(`designs/${encodeURIComponent(designId)}`, { cache: "no-store" });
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
  if (design.product_id !== 8 && design.physical_size !== product.physicalSize) {
    throw new Error(`Khổ thiết kế SP${design.product_id} không khớp khổ chuẩn ${product.physicalSize}.`);
  }
  let config;
  try { config = JSON.parse(design.canvas_config_json); }
  catch { throw new Error("Cấu hình canvas đã lưu không phải JSON hợp lệ."); }
  const expectedSlots = Array.from({ length: product.slots }, (_, index) => index + 1);
  if (!config || !Array.isArray(config.source_images) || !Array.isArray(config.image_transforms)
    || config.source_images.length !== product.slots
    || config.image_transforms.length !== product.slots
    || config.source_images.some((item, index) => item?.slot_index !== expectedSlots[index])
    || config.image_transforms.some((item, index) => item?.slot_index !== expectedSlots[index])
    || (design.product_id === 7
      ? !(config.qr_zone?.enabled === true && config.qr_zone?.locked === true)
      : config.qr_zone !== null)) {
    throw new Error(`Cấu hình thiết kế không khớp bố cục ${product.name}; không thể nạp lên canvas này.`);
  }
  return { ...design, canvas_config: config };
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
  const preview = await uploadArtifact(files.preview, "preview");
  const print = await uploadArtifact(files.print, "print");
  return attachStudioExportFiles(state, {
    versionId,
    previewFileId: preview.file_id,
    printFileId: print.file_id,
  }, request);
}

export function persistStudioDesign(context) {
  return saveStudioDesign(context.state, context.config, context.request);
}
