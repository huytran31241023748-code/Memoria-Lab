import { readFile, writeFile, mkdir, readdir, lstat } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { PreviewError, previewOrigin, previewConfig, selectPullRequest, verifyEvent } from './pairing.mjs';
const exec = promisify(execFile);
const env = process.env;
const required = ['GH_TOKEN', 'VERCEL_TOKEN', 'VERCEL_ORG_ID', 'VERCEL_PROJECT_ID', 'RENDER_APP_SLUG'];
const event = JSON.parse(await readFile(env.GITHUB_EVENT_PATH, 'utf8'));
const repository = env.GITHUB_REPOSITORY;
let sha;
async function github(path, method = 'GET', body) {
  const response = await fetch(`https://api.github.com/repos/${repository}${path}`, {
    method, redirect: 'error', signal: AbortSignal.timeout(30000),
    headers: { Authorization: `Bearer ${env.GH_TOKEN}`, Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) throw new PreviewError(`GitHub ${method} ${response.status}`);
  return response.json();
}
async function status(state, description, targetUrl) {
  if (sha) await github(`/statuses/${sha}`, 'POST', {
    state, context: 'preview/paired-vercel-render', description,
    target_url: targetUrl || `${env.GITHUB_SERVER_URL}/${repository}/actions/runs/${env.GITHUB_RUN_ID}`,
  });
}
async function current(pr) {
  const fresh = await github(`/pulls/${pr.number}`);
  return selectPullRequest([fresh], event.deployment, repository);
}
async function noUnsafeFiles(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.name === '.git') continue;
    const path = join(directory, entry.name);
    const stats = await lstat(path);
    if (stats.isSymbolicLink()) throw new PreviewError('PR chứa symlink; dừng trước khi cấp token cho CLI.');
    if (stats.isDirectory()) await noUnsafeFiles(path);
    else if (!stats.isFile()) throw new PreviewError('PR có tệp đặc biệt không hỗ trợ.');
  }
}
async function main() {
  if (env.PAIRED_PREVIEWS_ENABLED !== 'true') {
    console.log('Preview pairing chưa bật; không tạo deployment hoặc thay Production.');
    return;
  }
  for (const key of required) if (!env[key]) throw new PreviewError(`Thiếu cấu hình ${key}`);
  if (env.PREVIEW_DATABASE_ISOLATED !== 'true') throw new PreviewError('Chưa xác nhận database thử của Render Preview được cách ly.');
  // Đối chiếu project thực tế trước khi deploy: không được dùng project Production memoria-lab.
  const projectResponse = await fetch(`https://api.vercel.com/v9/projects/${encodeURIComponent(env.VERCEL_PROJECT_ID)}?teamId=${encodeURIComponent(env.VERCEL_ORG_ID)}`, {
    redirect: 'error', signal: AbortSignal.timeout(30000), headers: { Authorization: `Bearer ${env.VERCEL_TOKEN}` },
  });
  if (!projectResponse.ok) throw new PreviewError('Không đọc được project preview với token đã cấp.');
  const project = await projectResponse.json();
  if (project.name === 'memoria-lab' || project.id !== env.VERCEL_PROJECT_ID
      || (project.accountId && project.accountId !== env.VERCEL_ORG_ID)) {
    throw new PreviewError('Project preview không hợp lệ hoặc là project Production; dừng triển khai.');
  }
  const origin = verifyEvent(event, env.RENDER_APP_SLUG);
  const deployment = event.deployment;
  // Lấy đủ trang, không mặc định PR mới nhất là PR cần thử.
  const prs = [];
  for (let page = 1; page <= 10; page++) {
    const batch = await github(`/pulls?state=open&per_page=100&page=${page}`);
    prs.push(...batch);
    if (batch.length < 100) break;
    if (page === 10) throw new PreviewError('Quá nhiều PR, cần thu hẹp tra cứu.');
  }
  const pr = selectPullRequest(prs, deployment, repository);
  sha = pr.head.sha;
  await status('pending', 'Đang ghép Vercel Preview với Render Preview đúng SHA');
  await current(pr);
  // Chỉ GET kiểm tra backend, không chạy migration, seed, đăng nhập hoặc ghi dữ liệu.
  const health = await fetch(`${origin}/api/ready`, { redirect: 'error', signal: AbortSignal.timeout(90000) });
  if (!health.ok || (await health.json())?.data?.database !== 'connected') throw new PreviewError('Render Preview chưa kết nối database thử.');
  const root = resolve(env.RUNNER_TEMP, `paired-preview-${pr.number}`);
  await mkdir(root, { recursive: true });
  // Checkout SHA qua git chỉ lấy mã nguồn; không npm install/build/start trong runner có secret.
  const withoutTokens = Object.fromEntries(Object.entries(env).filter(([key]) => !/TOKEN|SECRET|PASSWORD/i.test(key)));
  await exec('git', ['init', root], { env: withoutTokens });
  await exec('git', ['-C', root, 'fetch', '--depth=1', `https://github.com/${repository}.git`, sha], { env: withoutTokens });
  await exec('git', ['-C', root, 'checkout', '--detach', 'FETCH_HEAD'], { env: withoutTokens });
  await noUnsafeFiles(root);
  // Không cho .vercelignore/config do PR điều khiển bỏ file routing.
  const { rm } = await import('node:fs/promises');
  await rm(join(root, '.vercel'), { recursive: true, force: true });
  await rm(join(root, '.vercelignore'), { force: true });
  await writeFile(join(root, '.vercelignore'), '.git\nnode_modules\n.env\n.env.*\n');
  await writeFile(join(root, 'vercel.json'), JSON.stringify(previewConfig(origin), null, 2));
  await mkdir(join(root, '.vercel'), { recursive: true });
  await writeFile(join(root, '.vercel/project.json'), JSON.stringify({ orgId: env.VERCEL_ORG_ID, projectId: env.VERCEL_PROJECT_ID }));
  await current(pr);
  const cliEnv = { ...withoutTokens, VERCEL_ORG_ID: env.VERCEL_ORG_ID,
    VERCEL_PROJECT_ID: env.VERCEL_PROJECT_ID, VERCEL_TELEMETRY_DISABLED: '1' };
  // Không --prod, không promote, không alias tên miền; chỉ URL preview duy nhất.
  const result = await exec(env.VERCEL_CLI || 'vercel', ['deploy', '--yes', '--target=preview', '--skip-domain',
    '--token', env.VERCEL_TOKEN, '--meta', `githubCommitSha=${sha}`,
    '--meta', `githubPrId=${pr.number}`, '--meta', `githubCommitOrg=${repository.split('/')[0]}`,
    '--meta', `githubCommitRepo=${repository.split('/')[1]}`, '--meta', `githubCommitRef=${pr.head.ref}`,
    '--meta', `pairedRenderOrigin=${origin}`], {
    cwd: root, env: cliEnv, timeout: 12 * 60 * 1000, maxBuffer: 1024 * 1024,
  }).catch(() => { throw new PreviewError('Vercel deploy thất bại; không in stdout/stderr có thể chứa dữ liệu PR hoặc token.'); });
  const urls = result.stdout.trim().split(/\s+/).filter(line => /^https:\/\/[a-z0-9-]+\.vercel\.app\/?$/i.test(line));
  if (urls.length !== 1) throw new PreviewError('Không nhận đúng một URL Vercel Preview.');
  await current(pr); // PR đóng/đổi SHA trong lúc build thì không công bố link là kết quả hiện tại.
  const url = previewOriginVercel(urls[0]);
  await status('success', 'Frontend và backend preview cùng Pull Request', url);
  await writeFile(env.GITHUB_STEP_SUMMARY, `## Bản thử PR #${pr.number}\n\n[Vercel Preview](${url})\n\nBackend: ${origin}\n\nCommit: ${sha}\n\nChỉ dùng dữ liệu thử.\n`);
}
function previewOriginVercel(value) {
  const url = new URL(value);
  if (!/^[a-z0-9-]+\.vercel\.app$/.test(url.hostname) || url.protocol !== 'https:') throw new PreviewError('URL Vercel Preview sai.');
  return url.origin;
}
main().catch(async (error) => {
  // Tránh in error gốc chứa args của CLI và credential.
  if (error instanceof PreviewError) console.error(error.message);
  console.error('Ghép preview chưa đạt. Kiểm tra cấu hình, sự kiện Render, SHA, database thử và build. Không công bố link thành công.');
  await status('error', 'Ghép preview chưa đạt; xem hướng dẫn cấu hình').catch(() => {});
  process.exitCode = 1;
});
