import { mapStudioApiProduct } from "./state.js";

export async function loadStudioTemplateProduct(productId, productApi = globalThis.MemoriaProductApi) {
  if (!productApi?.detail) throw new Error("Product API is not available.");
  const product = await productApi.detail(productId);
  return mapStudioApiProduct(productId, product);
}
