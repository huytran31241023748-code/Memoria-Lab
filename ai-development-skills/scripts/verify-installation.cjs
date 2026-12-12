// Check the pinned upstream snapshot and the native discovery copies.
// No network, package installation, hooks, website changes, or SQL execution.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const projectRoot = path.resolve(__dirname, '../..');
const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '../upstream.json'), 'utf8'));
const sourceRoot = path.join(__dirname, '../superpowers');
const write = process.argv.includes('--sync');
const unknown = process.argv.slice(2).filter(arg => arg !== '--sync');
if (unknown.length) throw new Error(`Unknown arguments: ${unknown.join(', ')}`);
const errors = [];
// Git stores the pinned snapshot with LF, while Windows checkouts may expose
// CRLF bytes. Hash the canonical text form so verification is portable.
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

// Validate every source byte against the provenance manifest BEFORE syncing copies.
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
for (const relativeRoot of manifest.nativeRoots) {
  const nativeRoot = path.resolve(projectRoot, relativeRoot);
  if (!nativeRoot.startsWith(projectRoot + path.sep)) throw new Error('Invalid native root');
  for (const file of regularFiles(nativeRoot)) {
    const relative = path.relative(nativeRoot, file).split(path.sep).join('/');
    // Preserve custom skills; never overwrite/delete a separately authored skill.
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
console.log(`Superpowers ${manifest.version}: ${manifest.skills.length} skills; upstream hashes and ${manifest.nativeRoots.length} native discovery copies verified.`);
