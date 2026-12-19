import { mapStudioApiProduct } from "./state.js";

// Đọc chi tiết sản phẩm từ API rồi chuyển dữ liệu sang cấu trúc sản phẩm Studio.
export async function loadStudioTemplateProduct(productId, productApi = globalThis.MemoriaProductApi) {
  if (!productApi?.detail) throw new Error("Product API is not available.");
  const product = await productApi.detail(productId);
  return mapStudioApiProduct(productId, product);
}
