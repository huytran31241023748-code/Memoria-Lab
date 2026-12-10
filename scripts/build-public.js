// Huy: chỉ xuất tài nguyên frontend công khai; không đổi vị trí file nguồn.
const fs = require('node:fs');
const path = require('node:path');

const sourceFolders = ['css', 'js', 'images', 'assets'];
const publicExtensions = new Set([
  '.css', '.js', '.mjs', '.json', '.jpg', '.jpeg', '.png', '.gif',
  '.svg', '.webp', '.avif', '.ico', '.woff', '.woff2', '.ttf', '.otf',
  '.mp3', '.ogg', '.wav',
]);

function buildPublic(root = path.resolve(__dirname, '..')) {
  const output = path.join(root, 'public');
  // Không đi theo symlink, kể cả thư mục đầu ra, để tránh xuất nhầm file riêng.
  if (fs.existsSync(output) && fs.lstatSync(output).isSymbolicLink()) {
    throw new Error('public/ phải là thư mục sinh bởi build, không phải symlink.');
  }
  const entries = [];
  function collect(source, relative) {
    const stat = fs.lstatSync(source);
    if (stat.isSymbolicLink()) throw new Error(`Không xuất symlink: ${relative}`);
    if (stat.isDirectory()) {
      for (const name of fs.readdirSync(source).sort()) {
        if (name.startsWith('.') || name === 'node_modules') continue;
        collect(path.join(source, name), path.join(relative, name));
      }
<<<<<<< HEAD
    } else if (stat.isFile() && (
      publicExtensions.has(path.extname(source).toLowerCase())
      || path.basename(source) === 'KONVA-LICENSE.txt'
    ) && path.basename(source) !== 'package.json') {
      entries.push([source, relative]);
=======
        } else if (stat.isFile()) {
      const isStudioFontLicense =
        path.dirname(relative) === path.join('assets', 'studio', 'fonts') &&
        ['BeVietnamPro-OFL.txt', 'PlayfairDisplay-OFL.txt'].includes(path.basename(relative));

      const isPublicAsset =
        publicExtensions.has(path.extname(source).toLowerCase()) &&
        path.basename(source) !== 'package.json';

      if (isPublicAsset || isStudioFontLicense) {
        entries.push([source, relative]);
      }
>>>>>>> origin/main
    }
  }
  for (const name of fs.readdirSync(root).sort()) {
    if (!name.startsWith('.') && (name.endsWith('.html') || name === 'favicon.ico')) {
      const source = path.join(root, name);
      if (!fs.lstatSync(source).isFile() || fs.lstatSync(source).isSymbolicLink()) {
        throw new Error(`Trang hoặc favicon không phải file thông thường: ${name}`);
      }
      entries.push([source, name]);
    }
  }
  if (!entries.some(([, name]) => name === 'index.html')) {
    throw new Error('Thiếu index.html ở thư mục gốc.');
  }
  for (const folder of sourceFolders) {
    const source = path.join(root, folder);
    if (fs.existsSync(source)) collect(source, folder);
  }
  fs.rmSync(output, { recursive: true, force: true });
  fs.mkdirSync(output, { recursive: true });
  for (const [source, relative] of entries) {
    const destination = path.join(output, relative);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(source, destination);
  }
  return entries.length;
}

if (require.main === module) {
  console.log(`Đã tạo public/: ${buildPublic()} file công khai; giữ nguyên file nguồn.`);
}
module.exports = { buildPublic };
