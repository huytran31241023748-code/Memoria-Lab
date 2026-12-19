import { finalizeStudioExport, saveCartDesignVersion } from "./persistence.js";
import { accessPreviewFiles } from "./preview-files.js";

// Chỉ mở cấu hình thành phần khi ngữ cảnh thuộc sản phẩm combo SP8.
export function editComboDesigns(context) {
  if (context?.productId !== 8) return null;
  return {
    components: ["strip", "frame"],
    groupId: Number.isSafeInteger(context.comboGroupId) ? context.comboGroupId : null,
    current: context.component === "frame" ? "frame" : "strip",
  };
}

// Tạo bản nháp mới hoặc cập nhật phiên bản hiện có qua API Designs.
async function saveDraftRemote(product, data, comboGroupId = null) {
  const designId = Number(data.designId);
  const hasDesign = Number.isSafeInteger(designId) && designId > 0;
  const response = await fetch(hasDesign ? "/api/designs/" + designId : "/api/designs", {
    method: hasDesign ? "PUT" : "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      ...(hasDesign ? { version_id: Number(data.versionId) } : { product_id: product.id, ...(comboGroupId ? { combo_group_id: comboGroupId } : {}) }),
      ...(Number.isSafeInteger(data.templateId) ? { template_id: data.templateId } : { template_code: data.templateCode || data.product?.templateCode }),
      canvas_config_json: data.config,
      preview_file_id: null,
      print_file_id: null,
    }),
  });
  if (response.status === 401) return { unauthorized: true };
  const envelope = await response.json().catch(() => null);
  if (!response.ok) {
    throw Object.assign(new Error(envelope?.error?.message || "Không thể lưu thiết kế."), { code: envelope?.error?.code });
  }
  const result = envelope?.success === true ? envelope.data : null;
  if (!Number.isSafeInteger(result?.design_id) || !Number.isSafeInteger(result?.version_id)) {
    throw new Error("API chưa xác nhận lưu bản nháp.");
  }
  data.designId = result.design_id;
  data.versionId = result.version_id;
  return result;
}

// Thử lưu theo liên kết hiện tại; khi xung đột cart, bỏ ID cũ và tạo bản độc lập.
export function persistPreview(product, data, finalize, onSaved = () => {}) {
  return saveCartDesignVersion(
    () => persistVersions(product, data, finalize, onSaved),
    () => {
      delete data.comboGroupId;
      for (const draft of data.components ?? [data]) {
        delete draft.designId;
        delete draft.versionId;
      }
      return persistVersions(product, data, finalize, onSaved);
    },
    Boolean(data.cartItemId || data.query?.cart_item_id || data.query?.guest_cart_item_id),
  );
}

// Lưu từng thiết kế thành phần và chỉ gắn file xuất khi chế độ hoàn tất yêu cầu.
async function persistVersions(product, data, finalize, onSaved) {
  const combo = product.id === 8;
  const drafts = combo ? data.components : [data];
  if (!drafts?.length) throw new Error("Vui lòng tạo lại bản xem trước.");
  let comboGroupId = data.comboGroupId;
  const components = [];
  for (const [index, draft] of drafts.entries()) {
    if (combo) {
      draft.config.source_images.forEach((image, slot) => {
        image.file_id = data.config.source_images.find((source) => source.slot_index === draft.slots[slot]).file_id;
      });
      if (finalize && !draft.config.source_images.some((image) => image.file_id)) continue;
    }
    const design = await saveDraftRemote(product, draft, comboGroupId);
    if (design.unauthorized) return design;
    comboGroupId = design.combo_group_id ?? comboGroupId;
    if (combo) data.comboGroupId = comboGroupId;
    onSaved(data);
    if (finalize && draft.config.source_images.every((slot) => Number.isSafeInteger(slot.file_id))) {
      const files = draft.exportKey && await accessPreviewFiles(draft.exportKey);
      if (!files && (!combo || data.config.source_images.every((slot) => slot.file_id))) {
        throw new Error("Thiếu file thành phẩm. Vui lòng quay lại Studio và tạo lại bản xem trước.");
      }
      if (files) await finalizeStudioExport({ designId: design.design_id }, design.version_id, files);
    }
    components.push({ component_no: index + 1, design_id: design.design_id, version_id: design.version_id });
  }
  if (combo && !components.length) throw new Error("Hãy thêm ảnh trước khi lưu combo.");
  if (combo) return { combo_group_id: comboGroupId, components };
  const [{ design_id, version_id }] = components;
  return { design_id, version_id };
}
