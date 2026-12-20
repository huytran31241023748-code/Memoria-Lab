// Kiểm tra manifest, quy cách và CLI bằng bản sao dữ liệu/tệp tạm, không sửa catalog nguồn.
"use strict";

const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const {
  validateConfigData,
  validateManifestData,
} = require("../../scripts/verify-studio-assets.cjs");

const root = path.resolve(__dirname, "../..");
const scriptPath = path.join(root, "scripts", "verify-studio-assets.cjs");
const manifestPath = path.join(root, "assets", "studio", "manifest.json");
const originalManifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

function cloneManifest() {
  return JSON.parse(JSON.stringify(originalManifest));
}

function validate(manifest, projectRoot = root) {
  return validateManifestData(manifest, { projectRoot });
}

function errorCodes(result) {
  return new Set(result.errors.map((error) => error.code));
}

// Dùng thư mục tạm để tạo đường dẫn/cấu hình sai; luôn dọn bản sao sau ca kiểm tra.
function withTempProject(callback) {
  const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), "memoria-studio-verify-"));
  try {
    callback(projectRoot);
  } finally {
    fs.rmSync(projectRoot, { recursive: true, force: true });
  }
}

test("manifest hiện hành có đủ template, asset và mapping; SP6 v1 chỉ còn là lịch sử", () => {
  const result = validate(cloneManifest());
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.stats, { templates: 7, assets: 29, mappings: 9 });
  const manifest = cloneManifest();
  const sp6 = manifest.templates.find((item) => item.template_code === "TPL-SB-01");
  assert.equal(sp6.template_version, 2);
  assert.equal(sp6.config_path, "assets/studio/templates/sb-01-v2.json");
  assert.equal(fs.existsSync(path.join(root, "assets/studio/templates/sb-01.json")), true);
  assert.equal(fs.existsSync(path.join(root, "assets/studio/templates/sb-01.preview.png")), true);
});

test("báo mã template trùng", () => {
  const manifest = cloneManifest();
  manifest.templates[1].template_code = manifest.templates[0].template_code;
  assert.ok(errorCodes(validate(manifest)).has("SVA-TEMPLATE-DUPLICATE"));
});

test("báo SP6 hiện hành sai version hoặc sai đường dẫn", () => {
  const manifest = cloneManifest();
  const sp6 = manifest.templates.find((item) => item.template_code === "TPL-SB-01");
  sp6.template_version = 1;
  sp6.config_path = "assets/studio/templates/sb-01.json";
  sp6.preview_path = "assets/studio/templates/sb-01.preview.png";
  const codes = errorCodes(validate(manifest));
  assert.ok(codes.has("SVA-CATALOG-VERSION"));
  assert.ok(codes.has("SVA-SP6-V2-PATH"));
  assert.ok(codes.has("SVA-CONFIG-PHOTO-COUNT"));
});

test("báo mã asset trùng và thiếu provenance/quyền", () => {
  const manifest = cloneManifest();
  manifest.assets[1].code = manifest.assets[0].code;
  delete manifest.assets[0].source;
  delete manifest.assets[0].license_source;
  const codes = errorCodes(validate(manifest));
  assert.ok(codes.has("SVA-ASSET-DUPLICATE"));
  assert.ok(codes.has("SVA-SOURCE-REQUIRED"));
  assert.ok(codes.has("SVA-LICENSE-SOURCE"));
});

test("báo khổ in/canvas sai với hợp đồng", () => {
  const manifest = cloneManifest();
  manifest.templates[0].canvas.width += 1;
  assert.ok(errorCodes(validate(manifest)).has("SVA-CANVAS-SIZE"));
});

test("báo cấu hình SP6 v2 không còn đúng ba vùng migration 012", () => {
  const template = originalManifest.templates.find((item) => item.template_code === "TPL-SB-01");
  const config = JSON.parse(fs.readFileSync(path.join(root, template.config_path), "utf8"));
  config.image_transforms[1].y += 1;
  const errors = [];
  validateConfigData(config, template, root, "test.TPL-SB-01", errors, 3);
  assert.ok(errors.some((error) => error.code === "SVA-SP6-V2-GEOMETRY"));
});

test("báo SP6 v2 thiếu vùng ảnh theo mapping hiện hành", () => {
  const template = originalManifest.templates.find((item) => item.template_code === "TPL-SB-01");
  const config = JSON.parse(fs.readFileSync(path.join(root, template.config_path), "utf8"));
  config.source_images.pop();
  const errors = [];
  validateConfigData(config, template, root, "test.TPL-SB-01", errors, 3);
  assert.ok(errors.some((error) => error.code === "SVA-CONFIG-PHOTO-COUNT"));
});

test("báo màu nền template lệch quy cách", () => {
  const template = originalManifest.templates.find((item) => item.template_code === "TPL-SB-01");
  const config = JSON.parse(fs.readFileSync(path.join(root, template.config_path), "utf8"));
  config.background.value = "#FFFFFF";
  const errors = [];
  validateConfigData(config, template, root, "test.TPL-SB-01", errors, 3);
  assert.ok(errors.some((error) => error.code === "SVA-BACKGROUND-VALUE"));
});

test("báo QR SP7 chồng lên một ô ảnh", () => {
  const template = originalManifest.templates.find((item) => item.template_code === "TPL-QR-01");
  const config = JSON.parse(fs.readFileSync(path.join(root, template.config_path), "utf8"));
  config.qr_zone.y = 1400;
  const errors = [];
  validateConfigData(config, template, root, "test.TPL-QR-01", errors, 3);
  assert.ok(errors.some((error) => error.code === "SVA-QR-OVERLAP"));
});

test("báo SP8 thiếu hoặc gán sai thành phần", () => {
  const manifest = cloneManifest();
  manifest.templates.find((item) => item.template_code === "TPL-FR-01").products =
    manifest.templates.find((item) => item.template_code === "TPL-FR-01").products
      .filter((item) => item.product_id !== 8);
  assert.ok(errorCodes(validate(manifest)).has("SVA-SP8-MAPPING"));
});

test("báo seed có quy cách SP6 không khớp", () => {
  const manifest = cloneManifest();
  withTempProject((projectRoot) => {
    const seedDirectory = path.join(projectRoot, "backend", "database");
    fs.mkdirSync(seedDirectory, { recursive: true });
    const seed = fs.readFileSync(path.join(root, "backend", "database", "seed.sql"), "utf8");
    fs.writeFileSync(path.join(seedDirectory, "seed.sql"), seed.replace("N'stack-3',3,3,0", "N'grid-2',4,4,0"));
    assert.ok(errorCodes(validate(manifest, projectRoot)).has("SVA-SEED-COMPONENT-CONTRACT"));
  });
});

test("báo preview SVG tham chiếu asset chưa xác nhận quyền trong catalog", () => {
  const manifest = cloneManifest();
  manifest.assets.find((asset) => asset.code === "BG-03").license_status = "pending";
  assert.ok(errorCodes(validate(manifest)).has("SVA-PREVIEW-ASSET-LICENSE"));
});

test("SP6 v2 preview tự nhúng ảnh và giữ provenance tới asset đã xác nhận", () => {
  const template = originalManifest.templates.find((item) => item.template_code === "TPL-SB-01");
  const preview = fs.readFileSync(path.join(root, template.preview_path), "utf8");
  const imageReferences = [...preview.matchAll(/(?:xlink:)?href\s*=\s*["']([^"']+)["']/gi)]
    .map((match) => match[1])
    .filter((reference) => !reference.startsWith("#"));
  const sourceReferences = [...preview.matchAll(/\bdata-source\s*=\s*["']([^"']+)["']/gi)]
    .map((match) => match[1]);
  assert.equal(imageReferences.length, 4);
  assert.equal(sourceReferences.length, imageReferences.length);
  assert.ok(imageReferences.every((reference) => /^data:image\/(?:png|svg\+xml);base64,/i.test(reference)));
  for (const source of sourceReferences) {
    const assetPath = path.posix.normalize(path.posix.join(path.posix.dirname(template.preview_path), source));
    assert.ok(originalManifest.assets.some((asset) => asset.path === assetPath && asset.license_status === "confirmed"));
  }
});

test("báo đường dẫn license cục bộ không tồn tại", () => {
  const manifest = cloneManifest();
  manifest.assets.find((item) => item.type === "font").license_path = "assets/studio/fonts/missing-license.txt";
  assert.ok(errorCodes(validate(manifest)).has("SVA-PATH-MISSING"));
});

test("báo lỗi parse JSON của template", () => {
  const manifest = cloneManifest();
  manifest.templates[0].config_path = "assets/studio/templates/invalid.json";
  withTempProject((projectRoot) => {
    const seedDirectory = path.join(projectRoot, "backend", "database");
    const templateDirectory = path.join(projectRoot, "assets", "studio", "templates");
    fs.mkdirSync(seedDirectory, { recursive: true });
    fs.mkdirSync(templateDirectory, { recursive: true });
    fs.copyFileSync(path.join(root, "backend", "database", "seed.sql"), path.join(seedDirectory, "seed.sql"));
    fs.writeFileSync(path.join(templateDirectory, "invalid.json"), "{not-json", "utf8");
    assert.ok(errorCodes(validate(manifest, projectRoot)).has("SVA-CONFIG-JSON"));
  });
});

test("CLI in lỗi theo mã và thoát khác 0 khi manifest sai", () => {
  const result = spawnSync(process.execPath, [scriptPath, ".gitattributes"], {
    cwd: root,
    encoding: "utf8",
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /\[SVA-MANIFEST-READ\].*\.gitattributes/);
});

test("SQL verifier chỉ đọc, phân biệt schema/dữ liệu và không giả định tổng DB", () => {
  const sqlPath = path.join(root, "backend", "database", "verify-studio-templates-assets.sql");
  const sql = fs.readFileSync(sqlPath, "utf8");
  assert.doesNotMatch(sql, /^\s*(?:INSERT|UPDATE|DELETE|MERGE|CREATE|ALTER|DROP|TRUNCATE)\b/im);
  for (const status of ["MISSING_TABLE", "MISSING_DATA", "MISMATCH", "NO_ASSET_DATA", "HISTORICAL_PRESENT"]) {
    assert.ok(sql.includes(status), `missing SQL status ${status}`);
  }
  assert.doesNotMatch(sql, /COUNT\s*\(\s*\*\s*\)\s*=\s*7/i);
  assert.doesNotMatch(sql, /COUNT\s*\(\s*\*\s*\)\s*=\s*9/i);
});
