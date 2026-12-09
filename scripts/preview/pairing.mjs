export class PreviewError extends Error {}
// Chỉ chạy từ workflow tin cậy trên nhánh mặc định; không import/chạy mã của PR.
export function previewOrigin(value, production = 'https://memoria-lab.onrender.com') {
  const url = new URL(value);
  if (url.protocol !== 'https:' || !/^[a-z0-9-]+\.onrender\.com$/.test(url.hostname)
      || url.username || url.password || url.port || url.pathname !== '/' || url.search || url.hash
      || url.origin === new URL(production).origin) throw new PreviewError('Không phải URL Render Preview hợp lệ.');
  return url.origin;
}
export function selectPullRequest(prs, deployment, repository, manual = true) {
  const eligible = prs.filter(pr => pr.state === 'open' && !pr.draft
    && pr.base.ref === 'main' && pr.head.repo?.full_name === repository
    && pr.head.ref !== 'main' && pr.head.sha === deployment.sha
    && (pr.head.ref === deployment.ref || pr.head.sha === deployment.ref)
    && (!manual || /\[render preview\]/i.test(pr.title)
      || pr.labels?.some(label => label.name === 'render-preview')));
  if (eligible.length !== 1) throw new PreviewError('Cần đúng một PR mở, cùng repository, đúng SHA/nhánh và được chọn preview.');
  return eligible[0];
}
export function previewConfig(origin) {
  return {
    version: 2,
    builds: [{ src: 'package.json', use: '@vercel/static-build', config: { distDir: 'public' } }],
    routes: [
      { src: '/(.*)', headers: { 'X-Content-Type-Options': 'nosniff' }, continue: true },
      { src: '/api/(.*)', dest: `${previewOrigin(origin)}/api/$1` },
      { handle: 'filesystem' },
      { src: '/(.*)', status: 404 },
    ],
  };
}
export function verifyEvent(event, appSlug) {
  if (event.deployment_status?.state !== 'success') throw new PreviewError('Render chưa báo success.');
  const creators = [event.deployment?.creator?.login, event.deployment_status?.creator?.login];
  if (!appSlug || !creators.every(login => login === `${appSlug}[bot]`)) {
    throw new PreviewError('Sự kiện không do ứng dụng Render đã cấu hình tạo.');
  }
  if (!/^[a-f0-9]{40}$/.test(event.deployment.sha)) throw new PreviewError('SHA không hợp lệ.');
  return previewOrigin(event.deployment_status.environment_url || event.deployment_status.target_url);
}
