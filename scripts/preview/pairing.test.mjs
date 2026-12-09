import { test } from 'node:test';
import assert from 'node:assert/strict';
import { previewOrigin, selectPullRequest, previewConfig, verifyEvent } from './pairing.mjs';
const repo = 'team/store';
const sha = 'a'.repeat(40);
const deployment = { sha, ref: 'feature/cart', creator: { login: 'render[bot]' } };
const pr = { number: 32, state: 'open', draft: false, base: { ref: 'main' },
  head: { sha, ref: 'feature/cart', repo: { full_name: repo } }, title: '[render preview] Cart', labels: [] };
test('chọn đúng PR, đúng SHA và có yêu cầu preview', () => {
  assert.equal(selectPullRequest([pr], deployment, repo).number, 32);
  assert.equal(selectPullRequest([{ ...pr, title: 'Cart', labels: [{ name: 'render-preview' }] }], deployment, repo).number, 32);
});
test('từ chối main, fork, SHA cũ, PR đóng, PR mơ hồ hoặc chưa chọn preview', () => {
  for (const item of [
    { ...pr, state: 'closed' }, { ...pr, draft: true }, { ...pr, title: 'Cart' },
    { ...pr, head: { ...pr.head, sha: 'b'.repeat(40) } },
    { ...pr, head: { ...pr.head, ref: 'main' } },
    { ...pr, head: { ...pr.head, repo: { full_name: 'outsider/fork' } } },
  ]) assert.throws(() => selectPullRequest([item], deployment, repo));
  assert.throws(() => selectPullRequest([pr, { ...pr, number: 33 }], deployment, repo));
});
test('không chấp nhận URL production, SSRF, redirect path, credential hoặc host giả', () => {
  for (const url of ['https://memoria-lab.onrender.com', 'http://cart-pr-32.onrender.com',
    'https://cart-pr-32.onrender.com.evil.test', 'https://user:pass@cart-pr-32.onrender.com',
    'https://cart-pr-32.onrender.com/api', 'https://cart-pr-32.onrender.com?token=abc',
    'https://127.0.0.1', 'https://cart-pr-32.onrender.com:444']) {
    assert.throws(() => previewOrigin(url), url);
  }
});
test('chỉ dùng sự kiện thành công từ cả deployment và status do Render app tạo', () => {
  const event = { deployment, deployment_status: { state: 'success', creator: { login: 'render[bot]' }, environment_url: 'https://cart-pr-32.onrender.com' } };
  assert.equal(verifyEvent(event, 'render'), 'https://cart-pr-32.onrender.com');
  for (const mutation of [
    { ...event, deployment_status: { ...event.deployment_status, state: 'pending' } },
    { ...event, deployment: { ...deployment, creator: { login: 'vercel[bot]' } } },
    { ...event, deployment_status: { ...event.deployment_status, creator: { login: 'user' } } },
  ]) assert.throws(() => verifyEvent(mutation, 'render'));
});
test('routing preview gọi backend riêng; không có route về app.js hoặc origin main', () => {
  const config = previewConfig('https://cart-pr-32.onrender.com');
  assert.equal(config.routes[1].dest, 'https://cart-pr-32.onrender.com/api/$1');
  assert.equal(config.routes.at(-1).status, 404);
  assert.doesNotMatch(JSON.stringify(config), /memoria-lab\.onrender|app\.js|production/);
});
