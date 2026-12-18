// Kiểm tra trình duyệt riêng với phản hồi giả lập; không kết nối SQL, R2 hoặc phiên đăng nhập thật.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const root = path.resolve(__dirname, '../..');
const output = fs.mkdtempSync(path.join(os.tmpdir(), 'memoria-voucher-ui-'));
const baseVoucher = { voucher_id: 1, code: 'VELVET20', type: 'percent', value: 20, min_order: 500000, max_discount: 150000,
  scope: 'all', product_ids: [], usage_limit: 200, per_user_limit: 1, used_count: 142, remaining_count: 58, status: 'active',
  start_at: '2020-01-01T00:00:00Z', end_at: '2099-01-01T00:00:00Z' };
const fixtures = [baseVoucher, { ...baseVoucher, voucher_id: 2, code: 'MEMORIA50K', type: 'fixed', value: 50000, max_discount: null },
  { ...baseVoucher, voucher_id: 3, code: 'NOELGIFT30', start_at: '2098-12-01T00:00:00Z' },
  { ...baseVoucher, voucher_id: 4, code: 'SUMMER15', end_at: '2020-12-01T00:00:00Z' },
  { ...baseVoucher, voucher_id: 5, code: 'VIPBLOOM100', status: 'paused' },
  { ...baseVoucher, voucher_id: 6, code: 'FLASH50', used_count: 200, remaining_count: 0 }];
const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (pathname === '/api/admin/vouchers' && req.method === 'GET') {
    res.setHeader('Content-Type', 'application/json'); return res.end(JSON.stringify({ success: true, data: fixtures }));
  }
  if (req.method !== 'GET' || !/^\/(admin\.html|css\/|js\/|assets\/studio\/fonts\/|images\/|favicon\.ico)/.test(pathname)) { res.writeHead(404); return res.end(); }
  const filename = path.resolve(root, '.' + decodeURIComponent(pathname));
  if (!filename.startsWith(root + path.sep) || !fs.existsSync(filename) || !fs.statSync(filename).isFile()) { res.writeHead(404); return res.end(); }
  const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.svg': 'image/svg+xml', '.ttf': 'font/ttf' };
  res.setHeader('Content-Type', types[path.extname(filename)] || 'application/octet-stream');
  if (pathname === '/admin.html') {
    let html = fs.readFileSync(filename, 'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
    html = html.replace('</body>', '<script type="module" src="/js/admin/shell.js"></script><script type="module" src="/js/admin/vouchers.js"></script></body>');
    res.end(html);
  } else fs.createReadStream(filename).pipe(res);
});
async function connect(url) {
  const socket = new WebSocket(url); let id = 0; const pending = new Map();
  await new Promise((resolve, reject) => { socket.addEventListener('open', resolve, { once: true }); socket.addEventListener('error', reject, { once: true }); });
  socket.addEventListener('message', event => {
    const result = JSON.parse(event.data), entry = pending.get(result.id);
    if (entry) { pending.delete(result.id); clearTimeout(entry.timer); result.error ? entry.reject(Error(result.error.message)) : entry.resolve(result.result); }
  });
  return { socket, call(method, params = {}) { return new Promise((resolve, reject) => {
    const current = ++id, timer = setTimeout(() => { pending.delete(current); reject(Error(`CDP timeout: ${method}`)); }, 30000);
    pending.set(current, { resolve, reject, timer }); socket.send(JSON.stringify({ id: current, method, params }));
  }); } };
}
async function main() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const edge = process.env.EDGE_BINARY || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const child = spawn(edge, ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0',
    `--user-data-dir=${path.join(output, 'profile')}`, 'about:blank'], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
  let browser, page;
  try {
    const debugUrl = await new Promise((resolve, reject) => {
      let text = ''; const timer = setTimeout(() => reject(Error('Edge did not start')), 20000);
      child.once('error', error => { clearTimeout(timer); reject(error); });
      child.stderr.on('data', chunk => { text += chunk; const match = text.match(/DevTools listening on (ws:\/\/[^\s]+)/); if (match) { clearTimeout(timer); resolve(match[1]); } });
    });
    browser = await connect(debugUrl);
    const { targetId } = await browser.call('Target.createTarget', { url: 'about:blank' });
    const tabs = await (await fetch(`http://${new URL(debugUrl).host}/json/list`)).json();
    page = await connect(tabs.find(tab => tab.id === targetId).webSocketDebuggerUrl);
    await page.call('Page.enable'); await page.call('Runtime.enable');
    const evaluate = async expression => {
      const result = await page.call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || 'Browser exception');
      return result.result.value;
    };
    const results = [];
    for (const [width, columns] of [[1366, 3], [768, 2], [390, 1]]) {
      await page.call('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: 1, mobile: false });
      await page.call('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/admin.html#vouchers` });
      let ready = false;
      for (let attempt = 0; attempt < 60; attempt++) {
        if (await evaluate(`document.querySelectorAll('[data-voucher-card]').length===6`)) { ready = true; break; }
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      assert.equal(ready, true, 'Cards must load');
      await evaluate('document.fonts.ready');
      const measure = await evaluate(`(() => { const cards=document.querySelector('.av-cards');return {width:innerWidth,columns:getComputedStyle(cards).gridTemplateColumns.split(' ').length,overflow:document.documentElement.scrollWidth>innerWidth}; })()`);
      assert.equal(measure.columns, columns); assert.equal(measure.overflow, false);
      const headings = await evaluate(`Array.from(document.querySelectorAll('[data-admin-panel] h1')).map(el=>({text:el.textContent,color:getComputedStyle(el).color}))`);
      assert.ok(headings.every(heading => heading.color === 'rgb(168, 72, 104)'), 'All Admin page titles use the brand accent');
      assert.equal(await evaluate(`Array.from(document.querySelectorAll('[data-admin-panel]')).every(panel=>!!panel.querySelector('nav[aria-label="Đường dẫn"]'))`), true, 'Every page has breadcrumbs');
      const screenshot = await page.call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
      fs.writeFileSync(path.join(output, `vouchers-${width}.png`), Buffer.from(screenshot.data, 'base64'));
      for (const selector of ['[data-voucher-detail]', '[data-voucher-create]', '[data-voucher-toggle]']) {
        await evaluate(`document.querySelector('${selector}').click()`);
        assert.equal(await evaluate(`(() => {const d=document.querySelector('dialog[open]');return !!d && d.matches(':modal') && d.scrollWidth<=d.clientWidth && d.getBoundingClientRect().right<=innerWidth;})()`), true, `Dialog fits ${width}`);
        if (selector === '[data-voucher-create]') {
          const formShot = await page.call('Page.captureScreenshot', { format: 'png' });
          fs.writeFileSync(path.join(output, `vouchers-form-${width}.png`), Buffer.from(formShot.data, 'base64'));
        }
        await evaluate(`document.querySelector('dialog[open] [data-voucher-close]').click()`);
      }
      results.push({ ...measure, nativeDialogs: 3, pageTitlesWithBrandColor: headings.length, allPagesHaveBreadcrumbs: true });
    }
    console.log(JSON.stringify({ output, results, environment: 'Edge headless + synthetic GET; no writes', passed: true }, null, 2));
  } finally {
    page?.socket.close();
    if (browser) { await browser.call('Browser.close').catch(() => {}); browser.socket.close(); }
    child.kill(); server.closeAllConnections(); await new Promise(resolve => server.close(resolve));
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; server.close(); });
