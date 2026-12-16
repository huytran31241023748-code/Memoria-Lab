// Dùng lại bộ dựng Studio cho bản nháp chưa xuất tệp. Không lưu ảnh vào bộ nhớ trình duyệt lâu dài.
import '../vendor/konva.min.js';
import '../studio/frame-options.js';
import { mountStudioCanvas } from '../studio/canvas.js';
import { loadStudioDesign } from '../studio/persistence.js';
import { STUDIO_PRODUCTS, createCanvasConfig, normalizePhysicalSize } from '../studio/state.js';
import { registerHistoricalStickers } from '../studio/catalog.js';
import { registerFonts } from '../studio/fonts.js';
import { apiRequest } from '../core/api-client.js';

const fonts = ['Be Vietnam Pro', 'Playfair Display', 'Montserrat', 'Quicksand', 'Nunito',
  'Lora', 'Merriweather', 'Pacifico', 'Dancing Script', 'Roboto'];
registerFonts([], fonts);

export async function renderDraft(card, signal) {
  const { design_id: id, version_id: version } = card;
  if (![id, version].every(value => Number.isSafeInteger(value) && value > 0)) throw Error('INVALID_DRAFT');
  const request = (path, options) => apiRequest(path, {...options, signal});
  const design = await loadStudioDesign(id, request, version);
  if (design.design_id !== id || design.version_id !== version || design.product_id !== card.product_id) {
    throw Error('INVALID_DRAFT');
  }
  const config = design.canvas_config;
  // Studio vẽ từng lớp theo thứ tự. Xin URL các ảnh nguồn song song, chỉ dùng trong lần dựng này.
  const sources = new Map();
  for (const {file_id: fileId} of config.source_images) {
    if (!Number.isSafeInteger(fileId) || fileId < 1) continue;
    const path = 'uploads/' + fileId;
    if (!sources.has(path)) sources.set(path, request(path, {cache:'no-store'}).catch(() => null));
  }
  const productId = design.product_id === 8
    ? (normalizePhysicalSize(design.physical_size) === '5x15' ? 1 : 4) : design.product_id;
  const product = STUDIO_PRODUCTS[productId];
  const defaults = createCanvasConfig(productId).image_transforms;
  const slotBounds = design.slotBounds ?? (defaults.length === config.source_images.length
    ? defaults : config.image_transforms);
  const families = [...new Set(config.text_layers.map(layer => layer.font_family))]
    .filter(name => fonts.includes(name) && name !== 'Playfair Display');
  if (families.length) {
    const sheet = document.createElement('link');
    sheet.rel = 'stylesheet';
    sheet.href = 'https://fonts.googleapis.com/css2?' + new URLSearchParams([
      ...families.sort().map(name => ['family', name]), ['display', 'swap'],
    ]);
    if (![...document.styleSheets].some(style => style.href === sheet.href)) {
      await new Promise(resolve => {
        sheet.onload = sheet.onerror = resolve;
        document.head.append(sheet);
      });
    }
  }
  await registerHistoricalStickers(config);
  signal.throwIfAborted();
  let failed = false;
  const canvas = await mountStudioCanvas({
    container: document.createElement('div'), product: {...product, id:productId, slots:config.source_images.length},
    config, slotBounds, request: (path, options) => sources.get(path) ?? request(path, options),
    onImageLoadError: () => { failed = true; },
  });
  try {
    signal.throwIfAborted();
    if (failed) throw Error('DRAFT_IMAGE_UNAVAILABLE');
    return await canvas.exportDataUrl(1);
  } finally {
    canvas.destroy();
  }
}
