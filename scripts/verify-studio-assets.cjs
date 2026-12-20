// Kiểm tra manifest tài nguyên bằng tệp cục bộ: quy cách, mapping, nguồn/license và phiên bản lịch sử.
"use strict";

const fs = require("node:fs");
const path = require("node:path");

const PROJECT_ROOT = path.resolve(__dirname, "..");
const DEFAULT_MANIFEST = path.join(PROJECT_ROOT, "assets", "studio", "manifest.json");
const EXPECTED_CURRENT_TEMPLATES = {
  "TPL-PS-01": { version: 1, physicalSize: "5x15", mappings: ["1:1", "8:1"] },
  "TPL-PS-02": { version: 1, physicalSize: "5x15", mappings: ["2:1"] },
  "TPL-PC-01": { version: 1, physicalSize: "10x15", mappings: ["3:1"] },
  "TPL-FR-01": { version: 1, physicalSize: "10x15", mappings: ["4:1", "8:2"] },
  "TPL-CD-01": { version: 1, physicalSize: "A5", mappings: ["5:1"] },
  "TPL-SB-01": {
    version: 2,
    physicalSize: "A5",
    configPath: "assets/studio/templates/sb-01-v2.json",
    previewPath: "assets/studio/templates/sb-01-v2.preview.svg",
    mappings: ["6:1"],
  },
  "TPL-QR-01": { version: 1, physicalSize: "5x15", mappings: ["7:1"] },
};
const EXPECTED_CURRENT_TEMPLATE_COUNT = Object.keys(EXPECTED_CURRENT_TEMPLATES).length;
const EXPECTED_CURRENT_MAPPING_COUNT = Object.values(EXPECTED_CURRENT_TEMPLATES)
  .reduce((total, template) => total + template.mappings.length, 0);
const EXPECTED_ASSET_COUNT = 29;
const EXPECTED_HISTORICAL_SP6 = {
  configPath: "assets/studio/templates/sb-01.json",
  previewPath: "assets/studio/templates/sb-01.preview.png",
  photoCount: 4,
};
const EXPECTED_COMPONENTS = {
  "1:1": { physicalSize: "5x15", layout: "strip-3", minPhotos: 3, maxPhotos: 3, hasQr: false },
  "2:1": { physicalSize: "5x15", layout: "strip-4", minPhotos: 4, maxPhotos: 4, hasQr: false },
  "3:1": { physicalSize: "10x15", layout: "grid-2", minPhotos: 4, maxPhotos: 4, hasQr: false },
  "4:1": { physicalSize: "10x15", layout: "single", minPhotos: 1, maxPhotos: 1, hasQr: false },
  "5:1": { physicalSize: "A5", layout: "single", minPhotos: 1, maxPhotos: 1, hasQr: false },
  "6:1": { physicalSize: "A5", layout: "stack-3", minPhotos: 3, maxPhotos: 3, hasQr: false },
  "7:1": { physicalSize: "5x15", layout: "strip-3", minPhotos: 3, maxPhotos: 3, hasQr: true },
  "8:1": { physicalSize: "5x15", layout: "strip-3", minPhotos: 3, maxPhotos: 3, hasQr: false },
  "8:2": { physicalSize: "10x15", layout: "single", minPhotos: 1, maxPhotos: 1, hasQr: false },
};
const EXPECTED_BACKGROUND = "#F7EEE8";
const EXPECTED_ASSET_TYPES = { sticker: 24, background: 3, font: 2 };
const LICENSE_READMES = {
  sticker: "assets/studio/stickers/README.md",
  background: "assets/studio/backgrounds/README.md",
  font: "assets/studio/fonts/README.md",
};
const PRINT_SIZES_MM = {
  "5x15": [50, 150],
  "10x15": [100, 150],
  A5: [148, 210],
};

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function normalizePhysicalSize(value) {
  return typeof value === "string" ? value.trim().replace(/\s*cm$/i, "").toLowerCase() : "";
}

function addError(errors, code, location, message) {
  errors.push({ code, location, message });
}

function toRelativePath(root, absolutePath) {
  const relative = path.relative(root, absolutePath);
  return relative && !relative.startsWith("..") && !path.isAbsolute(relative)
    ? relative.split(path.sep).join("/")
    : ".";
}

function resolveLocalFile(projectRoot, inputPath, location, errors) {
  if (typeof inputPath !== "string" || !inputPath.trim()) {
    addError(errors, "SVA-PATH-REQUIRED", location, "required local file path is missing");
    return null;
  }

  const portablePath = inputPath.replace(/\\/g, "/");
  if (
    portablePath.startsWith("/") ||
    /^[a-z]:\//i.test(portablePath) ||
    portablePath.split("/").some((part) => part === "..")
  ) {
    addError(errors, "SVA-PATH-LOCAL", location, `path must stay inside the project: ${inputPath}`);
    return null;
  }

  const absolutePath = path.resolve(projectRoot, ...portablePath.split("/"));
  const relative = path.relative(projectRoot, absolutePath);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    addError(errors, "SVA-PATH-LOCAL", location, `path resolves outside the project: ${inputPath}`);
    return null;
  }

  if (!fs.existsSync(absolutePath)) {
    addError(errors, "SVA-PATH-MISSING", location, `file does not exist: ${inputPath}`);
    return null;
  }

  let realPath;
  try {
    realPath = fs.realpathSync(absolutePath);
  } catch (error) {
    addError(errors, "SVA-PATH-READ", location, `cannot resolve ${inputPath}: ${error.message}`);
    return null;
  }
  const realRelative = path.relative(projectRoot, realPath);
  if (realRelative.startsWith("..") || path.isAbsolute(realRelative)) {
    addError(errors, "SVA-PATH-LOCAL", location, `file resolves outside the project: ${inputPath}`);
    return null;
  }
  if (!fs.statSync(realPath).isFile()) {
    addError(errors, "SVA-PATH-FILE", location, `expected a file: ${inputPath}`);
    return null;
  }

  return absolutePath;
}

function validateSource(value, location, errors) {
  if (typeof value !== "string" || !value.trim()) {
    addError(errors, "SVA-SOURCE-REQUIRED", location, "source is required");
    return;
  }
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") {
      addError(errors, "SVA-SOURCE-URL", location, "source URL must use HTTPS");
    }
  } catch {
    addError(errors, "SVA-SOURCE-URL", location, `source must be an HTTPS URL: ${value}`);
  }
}

function validateLicense(asset, projectRoot, location, errors) {
  if (asset.license_status !== "confirmed") {
    addError(errors, "SVA-LICENSE-STATUS", `${location}.license_status`, "must be confirmed");
  }
  if (typeof asset.license_source !== "string" || !asset.license_source.trim()) {
    addError(errors, "SVA-LICENSE-SOURCE", `${location}.license_source`, "license source is required");
  } else if (/^https:\/\//i.test(asset.license_source)) {
    validateSource(asset.license_source, `${location}.license_source`, errors);
  } else if (/^assets\//i.test(asset.license_source) || /^\.{0,2}\//.test(asset.license_source)) {
    resolveLocalFile(projectRoot, asset.license_source, `${location}.license_source`, errors);
  }

  if (asset.license_path !== undefined) {
    resolveLocalFile(projectRoot, asset.license_path, `${location}.license_path`, errors);
  }
  if (asset.type === "font") {
    if (typeof asset.license !== "string" || !asset.license.trim()) {
      addError(errors, "SVA-LICENSE-TYPE", `${location}.license`, "font license identifier is required");
    }
    if (typeof asset.license_path !== "string" || !asset.license_path.trim()) {
      addError(errors, "SVA-LICENSE-PATH", `${location}.license_path`, "font license file is required");
    }
  }
}

function parseSeedComponents(projectRoot, errors) {
  const seedPath = path.join(projectRoot, "backend", "database", "seed.sql");
  let seedSql;
  try {
    seedSql = fs.readFileSync(seedPath, "utf8");
  } catch (error) {
    addError(errors, "SVA-SEED-READ", "backend/database/seed.sql", error.message);
    return new Map();
  }

  const block = /INSERT\s+INTO\s+@seed_product_components\s+VALUES([\s\S]*?);/i.exec(seedSql);
  if (!block) {
    addError(errors, "SVA-SEED-PARSE", "backend/database/seed.sql", "cannot locate product component seed block");
    return new Map();
  }

  const components = new Map();
  const rowPattern =
    /\(\s*(\d+)\s*,\s*(\d+)\s*,\s*N?'(?:''|[^'])*'\s*,\s*N?'([^']+)'\s*,\s*N?'([^']+)'\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([01])\s*\)/g;
  let match;
  while ((match = rowPattern.exec(block[1])) !== null) {
    const key = `${Number(match[1])}:${Number(match[2])}`;
    if (components.has(key)) {
      addError(errors, "SVA-SEED-DUPLICATE", "backend/database/seed.sql", `duplicate product/component ${key}`);
    }
    components.set(key, {
      physicalSize: match[3],
      layout: match[4],
      minPhotos: Number(match[5]),
      maxPhotos: Number(match[6]),
      hasQr: match[7] === "1",
    });
  }
  if (components.size === 0) {
    addError(errors, "SVA-SEED-PARSE", "backend/database/seed.sql", "product component seed has no rows");
  }
  for (const [key, expected] of Object.entries(EXPECTED_COMPONENTS)) {
    const actual = components.get(key);
    if (!actual) {
      addError(errors, "SVA-SEED-COMPONENT-MISSING", "backend/database/seed.sql", `missing product/component ${key}`);
      continue;
    }
    if (
      normalizePhysicalSize(actual.physicalSize) !== normalizePhysicalSize(expected.physicalSize) ||
      actual.layout !== expected.layout ||
      actual.minPhotos !== expected.minPhotos ||
      actual.maxPhotos !== expected.maxPhotos ||
      actual.hasQr !== expected.hasQr
    ) {
      addError(errors, "SVA-SEED-COMPONENT-CONTRACT", "backend/database/seed.sql", `product/component ${key} differs from the Studio contract`);
    }
  }
  for (const key of components.keys()) {
    if (!Object.hasOwn(EXPECTED_COMPONENTS, key)) {
      addError(errors, "SVA-SEED-COMPONENT-UNEXPECTED", "backend/database/seed.sql", `unexpected product/component ${key}`);
    }
  }

  return components;
}

function checkRect(rect, location, canvas, errors) {
  if (!isRecord(rect)) {
    addError(errors, "SVA-CONFIG-RECT", location, "expected a rectangle object");
    return;
  }
  const values = ["x", "y", "width", "height"].map((key) => rect[key]);
  if (!values.every((value) => Number.isFinite(value)) || rect.width <= 0 || rect.height <= 0) {
    addError(errors, "SVA-CONFIG-RECT", location, "x/y/width/height must be finite and width/height positive");
    return;
  }
  if (rect.x < 0 || rect.y < 0 || rect.x + rect.width > canvas.width || rect.y + rect.height > canvas.height) {
    addError(errors, "SVA-CONFIG-BOUNDS", location, "rectangle exceeds the manifest canvas bounds");
  }
}

function validateConfig(configPath, template, projectRoot, location, errors, expectedPhotoCount) {
  let config;
  try {
    config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  } catch (error) {
    addError(errors, "SVA-CONFIG-JSON", `${location}.config_path`, `invalid JSON: ${error.message}`);
    return null;
  }
  validateConfigData(config, template, projectRoot, location, errors, expectedPhotoCount);
  return config;
}

// Đối chiếu khổ, vùng ảnh, lớp khóa và QR theo sản phẩm; không sửa cấu hình để làm kiểm tra đạt.
// Đối chiếu cấu hình của mẫu với kích thước, số ô và vùng bắt buộc theo sản phẩm. Báo sai khác ở mục cụ thể để dễ sửa đầu vào.
function validateConfigData(config, template, projectRoot, location, errors, expectedPhotoCount) {
  if (!isRecord(config)) {
    addError(errors, "SVA-CONFIG-SHAPE", `${location}.config_path`, "config root must be an object");
    return;
  }

  if (config.physical_size !== undefined && config.physical_size !== template.physical_size) {
    addError(errors, "SVA-CONFIG-SIZE", `${location}.config_path`, "physical_size differs from manifest");
  }
  if (config.canvas !== undefined) {
    if (
      !isRecord(config.canvas) ||
      config.canvas.width !== template.canvas.width ||
      config.canvas.height !== template.canvas.height ||
      config.canvas.ppi !== template.canvas.ppi
    ) {
      addError(errors, "SVA-CONFIG-CANVAS", `${location}.config_path`, "canvas dimensions/PPI differ from manifest");
    }
  }

  if (!Array.isArray(config.source_images) || !Array.isArray(config.image_transforms)) {
    addError(errors, "SVA-CONFIG-LAYERS", `${location}.config_path`, "source_images and image_transforms must be arrays");
  } else {
    const sourceSlots = config.source_images.map((item) => item && item.slot_index);
    const transformSlots = config.image_transforms.map((item) => item && item.slot_index);
    if (
      Number.isInteger(expectedPhotoCount) &&
      (sourceSlots.length !== expectedPhotoCount || transformSlots.length !== expectedPhotoCount)
    ) {
      addError(
        errors,
        "SVA-CONFIG-PHOTO-COUNT",
        `${location}.config_path`,
        `expected ${expectedPhotoCount} source images and transforms, found ${sourceSlots.length} and ${transformSlots.length}`,
      );
    }
    if (
      sourceSlots.length !== transformSlots.length ||
      !sourceSlots.every((slot) => Number.isInteger(slot) && slot > 0) ||
      !transformSlots.every((slot) => Number.isInteger(slot) && slot > 0) ||
      new Set(sourceSlots).size !== sourceSlots.length ||
      new Set(transformSlots).size !== transformSlots.length ||
      sourceSlots.some((slot) => !transformSlots.includes(slot)) ||
      sourceSlots.some((slot, index) => !sourceSlots.includes(index + 1)) ||
      transformSlots.some((slot, index) => !transformSlots.includes(index + 1))
    ) {
      addError(errors, "SVA-CONFIG-SLOTS", `${location}.config_path`, "source and transform slot indices must match uniquely");
    }
    for (const [index, source] of config.source_images.entries()) {
      if (
        !isRecord(source) ||
        typeof source.filter !== "string" ||
        !(source.file_id === null || (Number.isInteger(source.file_id) && source.file_id > 0))
      ) {
        addError(errors, "SVA-CONFIG-SOURCE", `${location}.config_path:source_images[${index}]`, "filter and nullable positive file_id are required");
      }
    }
    const zIndices = new Set();
    for (const [index, transform] of config.image_transforms.entries()) {
      const transformLocation = `${location}.config_path:image_transforms[${index}]`;
      checkRect(transform, transformLocation, template.canvas, errors);
      if (!isRecord(transform) || !isRecord(transform.crop)) {
        addError(errors, "SVA-CONFIG-CROP", `${transformLocation}.crop`, "crop rectangle is required");
      } else {
        const crop = transform.crop;
        if (
          ![crop.x, crop.y, crop.width, crop.height].every(Number.isFinite) ||
          crop.x < 0 ||
          crop.y < 0 ||
          crop.width <= 0 ||
          crop.height <= 0 ||
          crop.x + crop.width > 1 ||
          crop.y + crop.height > 1
        ) {
          addError(errors, "SVA-CONFIG-CROP", `${transformLocation}.crop`, "crop must be a positive normalized rectangle within 0..1");
        }
      }
      if (!Number.isInteger(transform && transform.z_index) || transform.z_index < 1 || zIndices.has(transform.z_index)) {
        addError(errors, "SVA-CONFIG-Z-INDEX", `${transformLocation}.z_index`, "z_index must be a unique positive integer");
      } else {
        zIndices.add(transform.z_index);
      }
      if (!Number.isFinite(transform && transform.rotation)) {
        addError(errors, "SVA-CONFIG-ROTATION", `${transformLocation}.rotation`, "rotation must be finite");
      }
    }
  }

  for (const key of ["text_layers", "sticker_layers"]) {
    if (!Array.isArray(config[key])) {
      addError(errors, "SVA-CONFIG-LAYERS", `${location}.config_path:${key}`, "must be an array");
    }
  }

  if (!isRecord(config.background) || typeof config.background.type !== "string" || typeof config.background.value !== "string") {
    addError(errors, "SVA-BACKGROUND", `${location}.config_path:background`, "background type and value are required");
  } else if (config.background.type === "color") {
    if (!/^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(config.background.value)) {
      addError(errors, "SVA-BACKGROUND-COLOR", `${location}.config_path:background.value`, "expected a CSS hex color");
    } else if (config.background.value.toUpperCase() !== EXPECTED_BACKGROUND) {
      addError(errors, "SVA-BACKGROUND-VALUE", `${location}.config_path:background.value`, `expected ${EXPECTED_BACKGROUND}`);
    }
  } else if (config.background.type === "image" || config.background.type === "path") {
    resolveLocalFile(projectRoot, config.background.value, `${location}.config_path:background.value`, errors);
  } else {
    addError(errors, "SVA-BACKGROUND-TYPE", `${location}.config_path:background.type`, "must be color, image or path");
  }

  if (!Array.isArray(config.locked_zones)) {
    addError(errors, "SVA-CONFIG-ZONES", `${location}.config_path:locked_zones`, "must be an array");
  } else {
    for (const [index, zone] of config.locked_zones.entries()) {
      checkRect(zone, `${location}.config_path:locked_zones[${index}]`, template.canvas, errors);
    }
    const safeMargin = config.locked_zones.find((zone) => zone && zone.id === "safe-margin");
    if (!safeMargin) {
      addError(errors, "SVA-SAFE-MARGIN", `${location}.config_path:locked_zones`, "safe-margin zone is required");
    } else {
      const expected = (template.canvas.safe_margin_mm / 25.4) * template.canvas.ppi;
      const margins = [
        safeMargin.x,
        safeMargin.y,
        template.canvas.width - safeMargin.x - safeMargin.width,
        template.canvas.height - safeMargin.y - safeMargin.height,
      ];
      if (margins.some((margin) => Math.abs(margin - expected) > 1.5)) {
        addError(errors, "SVA-SAFE-MARGIN", `${location}.config_path:locked_zones`, "safe-margin geometry differs from manifest");
      }
    }
  }

  const expectsQr = template.template_code === "TPL-QR-01";
  if (!Object.hasOwn(config, "qr_zone") || (expectsQr ? !isRecord(config.qr_zone) : config.qr_zone !== null)) {
    addError(
      errors,
      expectsQr ? "SVA-QR-REQUIRED" : "SVA-QR-UNEXPECTED",
      `${location}.config_path:qr_zone`,
      expectsQr ? "SP7 requires a separate QR zone" : "only SP7 may define a QR zone",
    );
  }
  if (isRecord(config.qr_zone)) {
    checkRect(config.qr_zone, `${location}.config_path:qr_zone`, template.canvas, errors);
    if (config.qr_zone.enabled !== true || config.qr_zone.locked !== true) {
      addError(errors, "SVA-QR-CONTRACT", `${location}.config_path:qr_zone`, "QR zone must be enabled and locked");
    }
    if (Array.isArray(config.image_transforms)) {
      for (const [index, transform] of config.image_transforms.entries()) {
        if (
          isRecord(transform) &&
          [transform.x, transform.y, transform.width, transform.height, config.qr_zone.x, config.qr_zone.y, config.qr_zone.width, config.qr_zone.height].every(Number.isFinite) &&
          transform.x < config.qr_zone.x + config.qr_zone.width &&
          transform.x + transform.width > config.qr_zone.x &&
          transform.y < config.qr_zone.y + config.qr_zone.height &&
          transform.y + transform.height > config.qr_zone.y
        ) {
          addError(errors, "SVA-QR-OVERLAP", `${location}.config_path:qr_zone`, `QR zone overlaps image transform ${index + 1}`);
        }
      }

    }
  }

  if (template.template_code === "TPL-SB-01" && template.template_version === 2) {
    const expectedTransforms = [
      { slot_index: 1, x: 36, y: 36, width: 1676, height: 770, z_index: 1 },
      { slot_index: 2, x: 36, y: 855, width: 1676, height: 770, z_index: 2 },
      { slot_index: 3, x: 36, y: 1674, width: 1676, height: 770, z_index: 3 },
    ];
    if (
      !Array.isArray(config.image_transforms) ||
      config.image_transforms.length !== expectedTransforms.length ||
      expectedTransforms.some((expected, index) =>
        !isRecord(config.image_transforms[index]) ||
        Object.entries(expected).some(([key, value]) => config.image_transforms[index][key] !== value),
      )
    ) {
      addError(errors, "SVA-SP6-V2-GEOMETRY", `${location}.config_path:image_transforms`, "SP6 v2 must match migration 012's three A5 image regions");
    }
    const safeMargin = Array.isArray(config.locked_zones)
      ? config.locked_zones.find((zone) => zone && zone.id === "safe-margin")
      : null;
    if (
      !isRecord(safeMargin) ||
      safeMargin.x !== 36 ||
      safeMargin.y !== 36 ||
      safeMargin.width !== 1676 ||
      safeMargin.height !== 2408 ||
      safeMargin.locked !== true
    ) {
      addError(errors, "SVA-SP6-V2-GEOMETRY", `${location}.config_path:locked_zones`, "SP6 v2 safe margin must match migration 012");
    }
  }
}

// Kiểm tra ảnh xem trước theo cùng thông tin tài nguyên. Tách lỗi file khỏi lỗi mô tả mẫu.
function validatePreview(previewPath, manifest, projectRoot, location, errors) {
  if (path.extname(previewPath).toLowerCase() !== ".svg") return;
  let svg;
  try {
    svg = fs.readFileSync(previewPath, "utf8");
  } catch (error) {
    addError(errors, "SVA-PREVIEW-READ", `${location}.preview_path`, `cannot read preview: ${error.message}`);
    return;
  }

  const imageReferences = [...svg.matchAll(/(?:xlink:)?href\s*=\s*["']([^"']+)["']/gi)]
    .map((match) => match[1])
    .filter((reference) => !reference.startsWith("#"));
  const sourceReferences = [...svg.matchAll(/\bdata-source\s*=\s*["']([^"']+)["']/gi)]
    .map((match) => match[1]);
  if (imageReferences.length === 0 || sourceReferences.length !== imageReferences.length) {
    addError(errors, "SVA-PREVIEW-REFERENCES", `${location}.preview_path`, "SVG preview must pair embedded images with declared project asset sources");
  }
  for (const reference of imageReferences) {
    const dataImage = /^data:image\/(?:png|svg\+xml);base64,([A-Za-z0-9+/]+={0,2})$/i.exec(reference);
    if (!dataImage || Buffer.from(dataImage[1], "base64").toString("base64") !== dataImage[1]) {
      addError(errors, "SVA-PREVIEW-REFERENCE-LOCAL", `${location}.preview_path`, "preview image must be valid embedded PNG or SVG data");
      continue;
    }
  }
  for (const reference of sourceReferences) {
    const absolutePath = path.resolve(path.dirname(previewPath), reference);
    const relative = path.relative(projectRoot, absolutePath);
    if (relative.startsWith("..") || path.isAbsolute(relative) || !fs.existsSync(absolutePath) || !fs.statSync(absolutePath).isFile()) {
      addError(errors, "SVA-PREVIEW-REFERENCE-MISSING", `${location}.preview_path`, `referenced file does not exist inside the project: ${reference}`);
      continue;
    }
    const assetPath = relative.split(path.sep).join("/");
    const resolvedAssetPath = resolveLocalFile(projectRoot, assetPath, `${location}.preview_path`, errors);
    if (!resolvedAssetPath) continue;
    const asset = Array.isArray(manifest.assets)
      ? manifest.assets.find((item) => item && item.path === assetPath)
      : null;
    if (!asset || asset.license_status !== "confirmed") {
      addError(errors, "SVA-PREVIEW-ASSET-LICENSE", `${location}.preview_path`, `referenced asset is not declared with confirmed project rights: ${assetPath}`);
    }
  }
}

// SP6 v1 vẫn cần giữ bốn vùng ảnh để đọc thiết kế cũ; quy cách hiện hành v2 dùng ba vùng.
function validateHistoricalSp6(projectRoot, errors) {
  const configPath = resolveLocalFile(
    projectRoot,
    EXPECTED_HISTORICAL_SP6.configPath,
    "historical.TPL-SB-01.v1.config_path",
    errors,
  );
  resolveLocalFile(
    projectRoot,
    EXPECTED_HISTORICAL_SP6.previewPath,
    "historical.TPL-SB-01.v1.preview_path",
    errors,
  );
  if (!configPath) return;
  let config;
  try {
    config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  } catch (error) {
    addError(errors, "SVA-HISTORY-CONFIG-JSON", EXPECTED_HISTORICAL_SP6.configPath, `invalid historical SP6 v1 JSON: ${error.message}`);
    return;
  }
  if (
    !Array.isArray(config.source_images) ||
    !Array.isArray(config.image_transforms) ||
    config.source_images.length !== EXPECTED_HISTORICAL_SP6.photoCount ||
    config.image_transforms.length !== EXPECTED_HISTORICAL_SP6.photoCount
  ) {
    addError(errors, "SVA-HISTORY-CONFIG-SLOTS", EXPECTED_HISTORICAL_SP6.configPath, "historical SP6 v1 must retain its four image slots");
  }
}

// Xác minh manifest theo các nhóm tệp nguồn, thể loại và liên kết mẫu, rồi gom lỗi trước khi quyết định kết quả.
function validateManifestData(manifest, options = {}) {
  const projectRoot = path.resolve(options.projectRoot || PROJECT_ROOT);
  const errors = [];
  if (!isRecord(manifest)) {
    addError(errors, "SVA-MANIFEST-SHAPE", "manifest.json", "manifest root must be an object");
    return { errors, stats: { templates: 0, assets: 0, mappings: 0 } };
  }

  if (!Number.isInteger(manifest.version) || manifest.version < 1) {
    addError(errors, "SVA-MANIFEST-VERSION", "manifest.json:version", "version must be a positive integer");
  }
  if (!/^[a-f0-9]{40}$/i.test(manifest.studio_revision || "")) {
    addError(errors, "SVA-REVISION", "manifest.json:studio_revision", "must be a 40-character Git commit hash");
  }
  if (!Array.isArray(manifest.templates) || !Array.isArray(manifest.assets)) {
    addError(errors, "SVA-MANIFEST-SHAPE", "manifest.json", "templates and assets must be arrays");
    return { errors, stats: { templates: 0, assets: 0, mappings: 0 } };
  }

  const templates = manifest.templates;
  const assets = manifest.assets;
  const mappings = [];
  const templateCodes = new Set();
  const assetCodes = new Set();
  const studioIds = new Set();
  const componentData = parseSeedComponents(projectRoot, errors);
  const currentTemplates = new Map();

  if (templates.length !== EXPECTED_CURRENT_TEMPLATE_COUNT) {
    addError(errors, "SVA-COUNT-TEMPLATES", "manifest.json:templates", `expected ${EXPECTED_CURRENT_TEMPLATE_COUNT} current templates, found ${templates.length}`);
  }
  if (assets.length !== EXPECTED_ASSET_COUNT) {
    addError(errors, "SVA-COUNT-ASSETS", "manifest.json:assets", `expected ${EXPECTED_ASSET_COUNT}, found ${assets.length}`);
  }

  for (const [index, template] of templates.entries()) {
    const location = `templates[${index}]`;
    if (!isRecord(template)) {
      addError(errors, "SVA-TEMPLATE-SHAPE", location, "template must be an object");
      continue;
    }
    if (typeof template.template_code !== "string" || !template.template_code.trim()) {
      addError(errors, "SVA-TEMPLATE-CODE", `${location}.template_code`, "template code is required");
    } else if (templateCodes.has(template.template_code)) {
      addError(errors, "SVA-TEMPLATE-DUPLICATE", `${location}.template_code`, `duplicate template code ${template.template_code}`);
    } else {
      templateCodes.add(template.template_code);
      currentTemplates.set(template.template_code, template);
    }
    const expectedTemplate = EXPECTED_CURRENT_TEMPLATES[template.template_code];
    if (!expectedTemplate) {
      addError(errors, "SVA-CATALOG-UNEXPECTED", `${location}.template_code`, `template is not in the current Studio catalog: ${template.template_code}`);
    } else {
      if (template.template_version !== expectedTemplate.version) {
        addError(
          errors,
          "SVA-CATALOG-VERSION",
          `${location}.template_version`,
          `${template.template_code} current version must be ${expectedTemplate.version}`,
        );
      }
      if (normalizePhysicalSize(template.physical_size) !== normalizePhysicalSize(expectedTemplate.physicalSize)) {
        addError(errors, "SVA-CATALOG-SIZE", `${location}.physical_size`, `${template.template_code} must use ${expectedTemplate.physicalSize}`);
      }
      if (expectedTemplate.configPath && template.config_path !== expectedTemplate.configPath) {
        addError(errors, "SVA-SP6-V2-PATH", `${location}.config_path`, `current SP6 must use ${expectedTemplate.configPath}`);
      }
      if (expectedTemplate.previewPath && template.preview_path !== expectedTemplate.previewPath) {
        addError(errors, "SVA-SP6-V2-PATH", `${location}.preview_path`, `current SP6 must use ${expectedTemplate.previewPath}`);
      }
    }
    if (!Number.isInteger(template.template_version) || template.template_version < 1) {
      addError(errors, "SVA-TEMPLATE-VERSION", `${location}.template_version`, "must be a positive integer");
    }
    if (!isRecord(template.canvas)) {
      addError(errors, "SVA-CANVAS", `${location}.canvas`, "canvas metadata is required");
    } else {
      const sizeMm = PRINT_SIZES_MM[template.physical_size];
      if (!sizeMm) {
        addError(errors, "SVA-PHYSICAL-SIZE", `${location}.physical_size`, `unsupported print size ${template.physical_size}`);
      } else {
        const [widthMm, heightMm] = sizeMm;
        const expectedWidth = Math.round((widthMm / 25.4) * template.canvas.ppi);
        const expectedHeight = Math.round((heightMm / 25.4) * template.canvas.ppi);
        if (
          !Number.isInteger(template.canvas.ppi) ||
          template.canvas.ppi !== 300 ||
          template.canvas.width !== expectedWidth ||
          template.canvas.height !== expectedHeight ||
          !Number.isFinite(template.canvas.safe_margin_mm) ||
          template.canvas.safe_margin_mm <= 0
        ) {
          addError(errors, "SVA-CANVAS-SIZE", `${location}.canvas`, "canvas dimensions/PPI do not match physical_size");
        }
      }
    }

    validateSource(template.source, `${location}.source`, errors);
    const configPath = resolveLocalFile(projectRoot, template.config_path, `${location}.config_path`, errors);
    const previewPath = resolveLocalFile(projectRoot, template.preview_path, `${location}.preview_path`, errors);
    if (previewPath) validatePreview(previewPath, manifest, projectRoot, location, errors);

    const mappedPhotoCounts = Array.isArray(template.products)
      ? template.products
        .map((mapping) => isRecord(mapping) && componentData.get(`${mapping.product_id}:${mapping.component_no}`))
        .filter(Boolean)
        .map((component) => component.maxPhotos)
      : [];
    const expectedPhotoCount =
      mappedPhotoCounts.length > 0 && new Set(mappedPhotoCounts).size === 1 ? mappedPhotoCounts[0] : undefined;
    if (configPath && isRecord(template.canvas)) {
      validateConfig(configPath, template, projectRoot, location, errors, expectedPhotoCount);
    }

    if (!Array.isArray(template.products) || template.products.length === 0) {
      addError(errors, "SVA-MAPPINGS", `${location}.products`, "at least one product/component mapping is required");
      continue;
    }
    for (const [mappingIndex, mapping] of template.products.entries()) {
      const mappingLocation = `${location}.products[${mappingIndex}]`;
      if (
        !isRecord(mapping) ||
        !Number.isInteger(mapping.product_id) ||
        !Number.isInteger(mapping.component_no) ||
        mapping.product_id < 1 ||
        mapping.component_no < 1
      ) {
        addError(errors, "SVA-MAPPING-SHAPE", mappingLocation, "product_id and component_no must be positive integers");
        continue;
      }
      const key = `${template.template_code}:${mapping.product_id}:${mapping.component_no}`;
      if (mappings.some((item) => item.key === key)) {
        addError(errors, "SVA-MAPPING-DUPLICATE", mappingLocation, `duplicate mapping ${key}`);
      }
      mappings.push({ key, templateCode: template.template_code, ...mapping });
      const component = componentData.get(`${mapping.product_id}:${mapping.component_no}`);
      if (component === undefined) {
        addError(errors, "SVA-MAPPING-COMPONENT", mappingLocation, `product/component is absent from backend/database/seed.sql`);
      } else if (normalizePhysicalSize(component.physicalSize) !== normalizePhysicalSize(template.physical_size)) {
        addError(errors, "SVA-MAPPING-SIZE", mappingLocation, `template size ${template.physical_size} differs from product component size ${component.physicalSize}`);
      }
    }
  }

  for (const templateCode of Object.keys(EXPECTED_CURRENT_TEMPLATES)) {
    if (!currentTemplates.has(templateCode)) {
      addError(errors, "SVA-CATALOG-MISSING", "manifest.json:templates", `missing current template ${templateCode}`);
    }
    const expectedMappings = EXPECTED_CURRENT_TEMPLATES[templateCode].mappings;
    const actualMappings = mappings
      .filter((mapping) => mapping.templateCode === templateCode)
      .map((mapping) => `${mapping.product_id}:${mapping.component_no}`)
      .sort();
    if (actualMappings.length !== expectedMappings.length || actualMappings.some((mapping, index) => mapping !== [...expectedMappings].sort()[index])) {
      const code = expectedMappings.some((mapping) => mapping.startsWith("8:")) ? "SVA-SP8-MAPPING" : "SVA-CURRENT-MAPPING";
      addError(errors, code, `manifest.json:${templateCode}.products`, `${templateCode} product/component mapping differs from the current catalog`);
    }
  }
  if (mappings.length !== EXPECTED_CURRENT_MAPPING_COUNT) {
    addError(
      errors,
      "SVA-COUNT-MAPPINGS",
      "manifest.json:templates[].products",
      `expected ${EXPECTED_CURRENT_MAPPING_COUNT} current mappings, found ${mappings.length}`,
    );
  }
  const sp8 = mappings.filter((mapping) => mapping.product_id === 8);
  const sp8Map = new Map(sp8.map((mapping) => [mapping.component_no, mapping.templateCode]));
  if (
    sp8.length !== 2 ||
    sp8Map.size !== 2 ||
    sp8Map.get(1) !== "TPL-PS-01" ||
    sp8Map.get(2) !== "TPL-FR-01"
  ) {
    addError(errors, "SVA-SP8-MAPPING", "manifest.json:templates[].products", "SP8 must map component 1 to TPL-PS-01 and component 2 to TPL-FR-01 exactly once");
  }
  validateHistoricalSp6(projectRoot, errors);

  const typeCounts = new Map();
  for (const [index, asset] of assets.entries()) {
    const location = `assets[${index}]`;
    if (!isRecord(asset)) {
      addError(errors, "SVA-ASSET-SHAPE", location, "asset must be an object");
      continue;
    }
    if (typeof asset.code !== "string" || !asset.code.trim()) {
      addError(errors, "SVA-ASSET-CODE", `${location}.code`, "asset code is required");
    } else if (assetCodes.has(asset.code)) {
      addError(errors, "SVA-ASSET-DUPLICATE", `${location}.code`, `duplicate asset code ${asset.code}`);
    } else {
      assetCodes.add(asset.code);
    }
    if (!["sticker", "background", "font"].includes(asset.type)) {
      addError(errors, "SVA-ASSET-TYPE", `${location}.type`, `unsupported asset type ${asset.type}`);
    } else {
      typeCounts.set(asset.type, (typeCounts.get(asset.type) || 0) + 1);
    }
    if (asset.type === "sticker") {
      if (typeof asset.studio_id !== "string" || !asset.studio_id.trim()) {
        addError(errors, "SVA-STUDIO-ID", `${location}.studio_id`, "sticker studio_id is required");
      } else if (studioIds.has(asset.studio_id)) {
        addError(errors, "SVA-STUDIO-ID-DUPLICATE", `${location}.studio_id`, `duplicate studio_id ${asset.studio_id}`);
      } else {
        studioIds.add(asset.studio_id);
      }
    }

    validateSource(asset.source, `${location}.source`, errors);
    resolveLocalFile(projectRoot, asset.path, `${location}.path`, errors);
    validateLicense(asset, projectRoot, location, errors);
    if (LICENSE_READMES[asset.type]) {
      resolveLocalFile(projectRoot, LICENSE_READMES[asset.type], `${location}.license_readme`, errors);
    }

    if (asset.type === "background") {
      const sizeMm = PRINT_SIZES_MM[asset.physical_size];
      if (
        !sizeMm ||
        !Number.isInteger(asset.ppi) ||
        asset.ppi !== 300 ||
        asset.width !== Math.round((sizeMm[0] / 25.4) * asset.ppi) ||
        asset.height !== Math.round((sizeMm[1] / 25.4) * asset.ppi)
      ) {
        addError(errors, "SVA-ASSET-DIMENSIONS", location, "background dimensions/PPI do not match physical_size");
      }
    }
  }

  for (const [type, expected] of Object.entries(EXPECTED_ASSET_TYPES)) {
    const actual = typeCounts.get(type) || 0;
    if (actual !== expected) {
      addError(errors, "SVA-ASSET-TYPE-COUNT", `manifest.json:assets.${type}`, `expected ${expected}, found ${actual}`);
    }
  }

  return {
    errors,
    stats: { templates: templates.length, assets: assets.length, mappings: mappings.length },
  };
}

function verifyManifestFile(manifestPath = DEFAULT_MANIFEST, projectRoot = PROJECT_ROOT) {
  const errors = [];
  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  } catch (error) {
    addError(errors, "SVA-MANIFEST-READ", toRelativePath(projectRoot, manifestPath), `cannot parse/read manifest: ${error.message}`);
    return { errors, stats: { templates: 0, assets: 0, mappings: 0 } };
  }
  return validateManifestData(manifest, { projectRoot });
}

// Chỉ đọc tệp và in lỗi theo mã; exit khác 0 khi manifest hoặc tài nguyên không khớp.
function runCli() {
  const manifestPath = process.argv[2] ? path.resolve(process.cwd(), process.argv[2]) : DEFAULT_MANIFEST;
  const result = verifyManifestFile(manifestPath, PROJECT_ROOT);
  for (const error of result.errors) {
    console.error(`[${error.code}] ${error.location}: ${error.message}`);
  }
  if (result.errors.length > 0) {
    console.error(`FAIL: ${result.errors.length} issue(s)`);
    process.exitCode = 1;
    return;
  }
  console.log(
    `PASS: ${toRelativePath(PROJECT_ROOT, manifestPath)}; ` +
      `${result.stats.templates} templates, ${result.stats.assets} assets, ${result.stats.mappings} mappings`,
  );
}

if (require.main === module) runCli();

module.exports = { validateConfigData, validateManifestData, verifyManifestFile };
