const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    if (['.git', 'node_modules', 'storage'].includes(entry.name)) return [];
    const file = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(file) : [file];
  });
}
const errors = [];
const files = walk(root);
const javascript = files.filter(file => file.endsWith('.js'));
for (const file of javascript) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) errors.push(`Cú pháp ${path.relative(root, file)}: ${result.stderr}`);
}
let links = 0;
for (const file of files.filter(file => file.endsWith('.md') && !file.includes(`${path.sep}lich-su${path.sep}`))) {
  const text = fs.readFileSync(file, 'utf8');
  for (const match of text.matchAll(/!?\[[^\]]*\]\(([^)]+)\)/g)) {
    let target = match[1].trim().split(/\s+"/)[0].replace(/^<|>$/g, '');
    if (/^(?:[a-z][a-z0-9+.-]*:|#)/i.test(target)) continue;
    target = target.split('#')[0].split('?')[0].replace(/\\([._-])/g, '$1');
    if (!target) continue;
    links += 1;
    if (!fs.existsSync(path.resolve(path.dirname(file), decodeURIComponent(target)))) {
      errors.push(`Liên kết hỏng ${path.relative(root, file)} -> ${target}`);
    }
  }
}
const plan = JSON.parse(fs.readFileSync(path.join(root, 'docs/ke-hoach/danh-muc-ban-giao.json'), 'utf8'));
const owners = ['Huy','Quang','Kim Anh','Quyên','Vanh','Yến','Vũ Huy','Cường'];
for (let stage = 1; stage <= 6; stage += 1) {
  const rows = plan.filter(row => row.stage === stage);
  if (rows.length !== 8 || owners.some(owner => rows.filter(row => row.owner === owner).length !== 1)) {
    errors.push(`Giai đoạn ${stage} thiếu hoặc trùng thành viên.`);
  }
}
for (const row of plan) {
  if (!row.deadlineByDeliverable || !row.report.sections || row.report.classification !== 'Báo cáo') {
    errors.push(`Thiếu hạn hoặc phần báo cáo: GĐ${row.stage} ${row.owner}`);
  }
  for (const file of row.github.locations) {
    if (!fs.existsSync(path.join(root, file))) errors.push(`Chưa có nơi bàn giao: ${file}`);
  }
}
const reportLines = fs.readFileSync(path.join(root, 'docs/bao-cao/phan-cong-muc-luc.csv'), 'utf8').trim().split(/\r?\n/).slice(1);
const headings = reportLines.map(line => line.split(',')[0]);
if (headings.length !== 230 || new Set(headings).size !== 230) errors.push('Bảng báo cáo thiếu/trùng mục lá so với bản đối chiếu 230 mục.');
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Đạt: ${javascript.length} tệp JavaScript; ${links} liên kết tài liệu; 48 dòng thành viên/giai đoạn; 230 mục báo cáo.`);
}
