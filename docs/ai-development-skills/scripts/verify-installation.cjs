// Kiểm tra nguồn đã chốt. Chỉ --sync tạo bản nhận diện AI trên máy làm việc.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const projectRoot = path.resolve(__dirname, '../../..');
const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '../upstream.json'), 'utf8'));
const sourceRoot = path.join(__dirname, '../superpowers');
const args = process.argv.slice(2);
const write = args.includes('--sync');
const requireNative = write || args.includes('--check-native');
const unknown = args.filter(arg => arg !== '--sync' && arg !== '--check-native');
if (unknown.length) throw new Error(`Unknown arguments: ${unknown.join(', ')}`);
const errors = [];
// Git lưu phiên bản nguồn bằng LF, còn bản làm việc trên Windows có thể dùng CRLF.
// Chuẩn hóa dạng xuống dòng trước khi tính mã đối chiếu để kiểm tra được trên cả hai môi trường.
const canonicalBytes = bytes => Buffer.from(bytes.toString('utf8').replace(/\r\n/g, '\n'), 'utf8');
const hash = bytes => crypto.createHash('sha256').update(canonicalBytes(bytes)).digest('hex');

function regularFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`Unexpected symlink: ${file}`);
    return entry.isDirectory() ? regularFiles(file) : [file];
  });
}

// Kiểm tra nội dung nguồn theo danh mục xuất xứ trước khi đồng bộ bản sao.
const sourceFiles = regularFiles(sourceRoot);
for (const [relative, expected] of Object.entries(manifest.sha256)) {
  const file = path.resolve(sourceRoot, relative);
  if (!file.startsWith(sourceRoot + path.sep)) throw new Error('Invalid source path');
  if (!fs.existsSync(file) || hash(fs.readFileSync(file)) !== expected) {
    errors.push(`Upstream source missing/changed: ${relative}`);
  }
}
for (const file of sourceFiles) {
  const relative = path.relative(sourceRoot, file).split(path.sep).join('/');
  if (!Object.hasOwn(manifest.sha256, relative)) errors.push(`Untracked upstream file: ${relative}`);
}
for (const name of manifest.skills) {
  const text = fs.readFileSync(path.join(sourceRoot, 'skills', name, 'SKILL.md'), 'utf8').replace(/\r\n/g, '\n');
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1];
  if (!frontmatter || !frontmatter.includes(`name: ${name}\n`) || !/^description: .+/m.test(frontmatter)) {
    errors.push(`Invalid skill metadata: ${name}`);
  }
}
if (errors.length) throw new Error(errors.join('\n'));

const nativeFiles = Object.keys(manifest.sha256).filter(relative => relative.startsWith('skills/'));
const expectedNative = new Map(nativeFiles.map(relative => [relative.slice(7), relative]));
expectedNative.set('LICENSE', 'LICENSE');
let checkedNative = 0;
for (const relativeRoot of manifest.nativeRoots) {
  const nativeRoot = path.resolve(projectRoot, relativeRoot);
  if (!nativeRoot.startsWith(projectRoot + path.sep)) throw new Error('Invalid native root');
  // Clone mới chỉ cần nguồn chính. Nếu đã có bản local của bộ skill thì kiểm tra cả bản đó.
  const hasNativeCopy = ['LICENSE', ...manifest.skills].some(name => fs.existsSync(path.join(nativeRoot, name)));
  if (!requireNative && !hasNativeCopy) continue;
  const parent = path.dirname(nativeRoot);
  for (const directory of [parent, nativeRoot]) {
    if (fs.existsSync(directory) && fs.lstatSync(directory).isSymbolicLink()) {
      throw new Error(`Unexpected symlink in native skill path: ${directory}`);
    }
  }
  checkedNative += 1;
  for (const file of regularFiles(nativeRoot)) {
    const relative = path.relative(nativeRoot, file).split(path.sep).join('/');
    // Giữ các công cụ nhóm tự bổ sung; không ghi đè hoặc xóa tệp được tạo riêng.
    if (!expectedNative.has(relative) && manifest.skills.includes(relative.split('/')[0])) {
      errors.push(`Unexpected file inside imported native skill: ${relativeRoot}/${relative}`);
    }
  }
  for (const [relative, sourceRelative] of expectedNative) {
    const file = path.join(nativeRoot, relative);
    if (write && !errors.length) {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.copyFileSync(path.join(sourceRoot, sourceRelative), file);
    }
    if (!fs.existsSync(file) || hash(fs.readFileSync(file)) !== manifest.sha256[sourceRelative]) {
      errors.push(`Native skill missing/changed: ${relativeRoot}/${relative}`);
    }
  }
}
if (errors.length) throw new Error(errors.join('\n'));
if (write) {
  // Tạo tệp mặc định ở lần đầu. Giữ nội dung hướng dẫn riêng nếu thành viên đã có tệp local.
  for (const name of ['CLAUDE.md', 'GEMINI.md']) {
    const contextSource = path.join(__dirname, '../context', name);
    const contextTarget = path.join(projectRoot, name);
    try {
      fs.copyFileSync(contextSource, contextTarget, fs.constants.COPYFILE_EXCL);
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    }
  }
}
console.log(`Superpowers ${manifest.version}: ${manifest.skills.length} skills; upstream verified; ${checkedNative} native copies checked.`);
