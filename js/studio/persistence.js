import { apiRequest } from "../core/api-client.js";
import { STUDIO_PRODUCTS } from "./state.js";

export async function loadStudioDesign(designId, request = apiRequest) {
  const response = await request(`designs/${encodeURIComponent(designId)}`, { cache: "no-store" });
  const design = response?.data;
  if (!design || !Number.isSafeInteger(design.design_id) || !Number.isSafeInteger(design.version_id)
    || typeof design.canvas_config_json !== "string") {
    throw new Error("API không trả về phiên bản thiết kế hợp lệ.");
  }
  let config;
  try { config = JSON.parse(design.canvas_config_json); }
  catch { throw new Error("Cấu hình canvas đã lưu không phải JSON hợp lệ."); }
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
  ));
}

export async function saveStudioDesign(state, config, request = apiRequest) {
  const product = STUDIO_PRODUCTS[state.productId];
  if (!product) throw new RangeError("Không xác định được sản phẩm thiết kế.");
  const templateCode = state.templateCode || product.templateCode;
  if (!state.templateId && !templateCode) throw new Error("Chưa có mẫu khung được ánh xạ cho sản phẩm này.");
  const body = {
    ...(Number.isSafeInteger(state.templateId)
      ? { template_id: state.templateId }
      : { template_code: state.productId === 8 && state.component === "frame" ? "TPL-FR-01" : templateCode }),
    canvas_config_json: config,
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

export function persistStudioDesign(context) {
  return saveStudioDesign(context.state, context.config, context.request);
}
