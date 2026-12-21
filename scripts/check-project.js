const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const root = path.resolve(__dirname, "..");
// Ví dụ và liên kết của công cụ bên thứ ba giữ nguyên theo nguồn. Tính toàn vẹn của phiên bản đã chốt được kiểm tra riêng.
const upstreamSkillRoots = new Set([
  path.join(root, "docs/ai-development-skills/superpowers"),
  path.join(root, ".agents/skills"),
  path.join(root, ".claude/skills"),
]);
// Chỉ quét tệp thuộc phạm vi dự án để đối chiếu mã và liên kết. Các thư mục được loại nằm ngoài tài nguyên do nhóm duy trì.
function walk(dir) {
  if (upstreamSkillRoots.has(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if ([".git", ".vercel", "node_modules", "storage", "public"].includes(entry.name)) return [];
    const file = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(file) : [file];
  });
}
const errors = [];
const files = walk(root);
const skillCheck = spawnSync(process.execPath, [
  path.join(root, "docs/ai-development-skills/scripts/verify-installation.cjs"),
], { encoding: "utf8" });
if (skillCheck.status !== 0) {
  errors.push(`Bộ skill AI: ${skillCheck.stderr || skillCheck.stdout || "Không chạy được kiểm tra"}`);
}
const javascript = files.filter((file) => file.endsWith(".js"));
for (const file of javascript) {
  const result = spawnSync(process.execPath, ["--check", file], {
    encoding: "utf8",
  });
  if (result.status !== 0)
    errors.push(`Cú pháp ${path.relative(root, file)}: ${result.stderr}`);
}
let links = 0;
for (const file of files.filter(
  (file) =>
    file.endsWith(".md") && !file.includes(`${path.sep}lich-su${path.sep}`),
)) {
  const text = fs.readFileSync(file, "utf8");
  for (const match of text.matchAll(/!?\[[^\]]*\]\(([^)]+)\)/g)) {
    let target = match[1].trim().split(/\s+"/)[0].replace(/^<|>$/g, "");
    if (/^(?:[a-z][a-z0-9+.-]*:|#)/i.test(target)) continue;
    target = target
      .split("#")[0]
      .split("?")[0]
      .replace(/\\([._-])/g, "$1");
    if (!target) continue;
    links += 1;
    if (
      !fs.existsSync(
        path.resolve(path.dirname(file), decodeURIComponent(target)),
      )
    ) {
      errors.push(`Liên kết hỏng ${path.relative(root, file)} -> ${target}`);
    }
  }
}
const plan = JSON.parse(
  fs.readFileSync(
    path.join(root, "docs/ke-hoach/danh-muc-ban-giao.json"),
    "utf8",
  ),
);
const owners = [
  "Huy",
  "Quang",
  "Kim Anh",
  "Quyên",
  "Vanh",
  "Yến",
  "Vũ Huy",
  "Cường",
];
for (let stage = 1; stage <= 6; stage += 1) {
  const rows = plan.filter((row) => row.stage === stage);
  if (
    rows.length !== 8 ||
    owners.some(
      (owner) => rows.filter((row) => row.owner === owner).length !== 1,
    )
  ) {
    errors.push(`Giai đoạn ${stage} thiếu hoặc trùng thành viên.`);
  }
}
for (const row of plan) {
  if (
    !row.deadlineByDeliverable ||
    !row.report.sections ||
    row.report.classification !== "Báo cáo"
  ) {
    errors.push(`Thiếu hạn hoặc phần báo cáo: GĐ${row.stage} ${row.owner}`);
  }
  for (const file of row.github.locations) {
    if (!fs.existsSync(path.join(root, file)))
      errors.push(`Chưa có nơi bàn giao: ${file}`);
  }
}
const reportLines = fs
  .readFileSync(path.join(root, "docs/bao-cao/phan-cong-muc-luc.csv"), "utf8")
  .trim()
  .split(/\r?\n/)
  .slice(1);
const headings = reportLines.map((line) => line.split(",")[0]);
// 156 mục lá theo mục lục Word và một dòng tham chiếu Bảng 2.13.
const reportAssignmentCount = 157;
if (headings.length !== reportAssignmentCount || new Set(headings).size !== reportAssignmentCount)
  errors.push(`Bảng báo cáo thiếu hoặc trùng mục so với bản đối chiếu ${reportAssignmentCount} mục.`);
const responsibilities = ["backend-files.json", "frontend-files.json"].flatMap(
  (file) =>
    JSON.parse(
      fs.readFileSync(path.join(root, "docs/architecture", file), "utf8"),
    ),
);
const seenPaths = new Set();
for (const entry of responsibilities) {
  if (seenPaths.has(entry.path))
    errors.push(`Trùng nơi xử lý trong bản đồ: ${entry.path}`);
  seenPaths.add(entry.path);
  if (!owners.includes(entry.owner) || !entry.responsibility || !entry.status)
    errors.push(`Thiếu người/trách nhiệm/trạng thái: ${entry.path}`);
  for (const target of [entry.path, ...(entry.dependsOn || [])]) {
    if (!fs.existsSync(path.join(root, target)))
      errors.push(`Bản đồ trỏ tệp chưa có: ${target}`);
  }
}
const manifest = require("../backend/src/module-manifest.json");
for (const module of manifest) {
  const controller = require(
    path.join(root, `backend/src/controllers/${module.name}.controller.js`),
  );
  for (const route of module.routes) {
    if (typeof controller[route.operation] !== "function")
      errors.push(`Handler chưa nối: ${module.name}/${route.operation}`);
    if (!fs.existsSync(path.join(root, route.implementationFile)))
      errors.push(`Thiếu nơi triển khai endpoint: ${route.implementationFile}`);
  }
}
// Đối chiếu thứ tự nạp script trên từng trang với danh mục phụ thuộc trong tài liệu kiến trúc.
const loadOrder = JSON.parse(
  fs.readFileSync(
    path.join(root, "docs/architecture/script-load-order.json"),
    "utf8",
  ),
);
for (const file of fs
  .readdirSync(root)
  .filter((file) => file.endsWith(".html"))) {
  const html = fs.readFileSync(path.join(root, file), "utf8");
  const scripts = [
    ...html.matchAll(/<script\s+src="([^"?]+)(?:\?[^\"]*)?"\s+defer>/g),
  ].map((match) => match[1]);
  for (const [entry, dependencies] of Object.entries(loadOrder)) {
    const index = scripts.indexOf(entry);
    if (index === -1) continue;
    for (const dependency of dependencies) {
      if (
        !fs.existsSync(path.join(root, dependency)) ||
        scripts.indexOf(dependency) < 0 ||
        scripts.indexOf(dependency) >= index
      ) {
        errors.push(
          `Sai thứ tự script ${file}: ${dependency} phải trước ${entry}`,
        );
      }
    }
  }
}
for (const file of ["js/product-detail.js", "js/cart.js", "js/cart-ui.js"]) {
  if (fs.readFileSync(path.join(root, file), "utf8").split("\n").length > 100)
    errors.push(`Điểm nối đang bị dồn xử lý: ${file}`);
}
for (const row of plan) {
  for (const file of [
    ...(row.github.moduleMaps || []),
    ...(row.github.focusedEntryFiles || []),
  ]) {
    if (!fs.existsSync(path.join(root, file)))
      errors.push(`Phân công trỏ tệp chưa có: ${file}`);
  }
}
if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
} else {
  console.log(
    `Đạt: ${javascript.length} tệp JavaScript; ${links} liên kết; ${responsibilities.length} tệp có trách nhiệm; 48 dòng thành viên/giai đoạn; ${reportAssignmentCount} mục phân công báo cáo.`,
  );
}
