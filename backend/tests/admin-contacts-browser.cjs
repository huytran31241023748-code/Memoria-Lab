// Máy chủ dữ liệu mô phỏng cho trình duyệt; dùng phiên, email và dữ liệu thử riêng, không gọi Azure.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const root = path.resolve(__dirname, '../..');
const output = fs.mkdtempSync(path.join(os.tmpdir(), 'memoria-contacts-ui-'));
const items = Array.from({ length: 31 }, (_, i) => {
  const id = 31 - i;
  return { contact_id: id, full_name: `Khách thử ${String.fromCharCode(65 + i % 26)}`, email: `customer${id}@example.test`,
    phone: id % 2 ? '0901234567' : null, order_code: id % 2 ? `ML20261216-${String(id).padStart(6,'0')}` : null,
    topic: ['product','order','feedback','other'][(id - 1) % 4], status: id % 3 ? 'new' : 'resolved',
    message: id === 31 ? 'Mình muốn hỏi thêm về chất liệu và thời gian chuẩn bị sản phẩm.\nCảm ơn Memoria Lab đã hỗ trợ!' : `Nội dung yêu cầu thử ${id}.`,
    created_at: '2026-12-16T14:01:00Z', resolved_at: null };
});
let mode = 'normal', readCount = 0;
const reads = [];
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/admin/contacts' && req.method === 'GET') {
    readCount++;reads.push(url.search);
    if (mode === 'loading') await new Promise(resolve => setTimeout(resolve, 800));
    res.setHeader('Content-Type', 'application/json');
    if (['error','denied','login'].includes(mode) || mode === 'partial' && url.searchParams.has('before')) {
      res.writeHead(mode === 'denied' ? 403 : mode === 'login' ? 401 : 503);
      return res.end(JSON.stringify({ success: false, error: { code: 'TEST_FAILURE', message: 'Synthetic failure' } }));
    }
    const before = url.searchParams.get('before');
    const remaining = mode === 'empty' ? [] : items.filter(row => !before || row.contact_id < Number(before));
    const page = remaining.slice(0,25);
    return res.end(JSON.stringify({ success: true, data: { items: page, next_before: remaining.length > 25 ? page.at(-1).contact_id : null } }));
  }
  const mutation = url.pathname.match(/^\/api\/admin\/contacts\/(\d+)\/status$/);
  if (mutation && req.method === 'PATCH') {
    let body = '';for await (const chunk of req) body += chunk;
    const input = JSON.parse(body), item = items.find(row => row.contact_id === Number(mutation[1]));
    res.setHeader('Content-Type', 'application/json');
    if (mode === 'mutation-error') { res.writeHead(503);return res.end(JSON.stringify({ success:false })); }
    await new Promise(resolve => setTimeout(resolve, 120));
    item.status = input.status;item.resolved_at = input.status === 'resolved' ? '2026-12-18T10:00:00Z' : null;
    return res.end(JSON.stringify({ success:true,data:{contact_id:item.contact_id,status:item.status,resolved_at:item.resolved_at} }));
  }
  if (req.method !== 'GET' || !/^\/(admin\.html|css\/|js\/|assets\/studio\/fonts\/|images\/|favicon\.ico)/.test(url.pathname)) {res.writeHead(404);return res.end();}
  const filename = path.resolve(root, '.' + decodeURIComponent(url.pathname));
  if (!filename.startsWith(root + path.sep) || !fs.existsSync(filename) || !fs.statSync(filename).isFile()) {res.writeHead(404);return res.end();}
  res.setHeader('Content-Type', ({'.html':'text/html','.css':'text/css','.js':'text/javascript','.png':'image/png','.svg':'image/svg+xml','.ttf':'font/ttf'})[path.extname(filename)] || 'application/octet-stream');
  if (url.pathname === '/admin.html') {
    const html = fs.readFileSync(filename,'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
    return res.end(html.replace('</body>','<script type="module" src="/js/admin/shell.js"></script><script type="module" src="/js/admin/contacts.js"></script></body>'));
  }
  fs.createReadStream(filename).pipe(res);
});
async function connect(url) {
  const socket = new WebSocket(url);let id = 0;const pending = new Map();
  await new Promise((resolve,reject) => {socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true});});
  socket.addEventListener('message',event => {
    const result = JSON.parse(event.data), entry = pending.get(result.id);
    if (entry) {pending.delete(result.id);clearTimeout(entry.timer);result.error ? entry.reject(Error(result.error.message)) : entry.resolve(result.result);}
  });
  return {socket,call(method,params={}) {return new Promise((resolve,reject) => {
    const current = ++id, timer = setTimeout(() => {pending.delete(current);reject(Error('CDP timeout: ' + method));},20000);
    pending.set(current,{resolve,reject,timer});socket.send(JSON.stringify({id:current,method,params}));
  });}};
}
async function main() {
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const child = spawn(process.env.EDGE_BINARY || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    ['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=0',`--user-data-dir=${path.join(output,'profile')}`,'about:blank'],
    {windowsHide:true,stdio:['ignore','ignore','pipe']});
  let browser, page;
  try {
    const debug = await new Promise((resolve,reject) => {
      let text = '';const timer = setTimeout(() => reject(Error('Edge did not start')),20000);
      child.once('error',error => {clearTimeout(timer);reject(error);});
      child.stderr.on('data',chunk => {text += chunk;const match = text.match(/DevTools listening on (ws:\/\/[^\s]+)/);if (match) {clearTimeout(timer);resolve(match[1]);}});
    });
    browser = await connect(debug);const {targetId} = await browser.call('Target.createTarget',{url:'about:blank'});
    await browser.call('Target.activateTarget',{targetId});
    const tabs = await (await fetch(`http://${new URL(debug).host}/json/list`)).json();page = await connect(tabs.find(tab => tab.id === targetId).webSocketDebuggerUrl);
    const evaluate = async expression => {
      const result = await page.call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
      if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
      return result.result.value;
    };
    const wait = condition => evaluate(`new Promise((resolve,reject)=>{const start=Date.now();const timer=setInterval(()=>{if(${condition}){clearInterval(timer);resolve(true);}else if(Date.now()-start>10000){clearInterval(timer);reject(Error('Condition timed out'));}},30);})`);
    let navigation = 0;
    const navigate = async () => {
      const query = '?browser_case=' + ++navigation;
      await page.call('Page.navigate',{url:`http://127.0.0.1:${server.address().port}/admin.html${query}#contacts`});
      await wait(`location.search===${JSON.stringify(query)} && document.readyState==='complete' && !!document.querySelector('.admin-contacts')`);
    };
    const ready = () => wait(`!!document.querySelector('[data-contact-select]') && !document.querySelector('.admin-contacts').hasAttribute('aria-busy')`);
    const shot = async name => {
      await evaluate('new Promise(resolve=>setTimeout(resolve,350))');
      await evaluate(`document.getAnimations().forEach(animation=>{if(Number.isFinite(animation.effect.getComputedTiming().endTime))animation.finish();})`);
      await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
      const image = await page.call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});fs.writeFileSync(path.join(output,name+'.png'),Buffer.from(image.data,'base64'));
    };
    const results = [];
    for (const width of [1672,1366,1101,1024,768,390,320]) {
      await page.call('Emulation.setDeviceMetricsOverride',{width,height:1400,deviceScaleFactor:1,mobile:false});await navigate();await ready();await evaluate('document.fonts.ready');
      if (width > 1100) await wait(`getComputedStyle(document.querySelector('.ac-detail-content')).opacity==='1'`);
      const measure = await evaluate(`(()=>{const list=document.querySelector('.ac-list-panel').getBoundingClientRect(),detail=document.querySelector('.ac-detail').getBoundingClientRect();return {width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth,ratio:list.width/(list.width+detail.width),top:Math.abs(list.top-detail.top),bottom:Math.abs(list.bottom-detail.bottom)};})()`);
      assert.equal(measure.overflow,false,`No overflow at ${width}`);
      assert.equal(await evaluate(`document.querySelector('[data-contact-stat="total"]').textContent`),'31');
      if (width > 1100) {assert.ok(Math.abs(measure.ratio-.45)<.002,`45:55 at ${width}`);assert.ok(measure.top<2 && measure.bottom<2,`Aligned panes at ${width}`);}
      else {
        await evaluate(`document.querySelector('[data-contact-select]').click()`);
        assert.equal(await evaluate(`getComputedStyle(document.querySelector('.ac-detail')).display`),'flex');
        assert.equal(await evaluate(`getComputedStyle(document.querySelector('.ac-list-panel')).display`),'none');
        assert.equal(await evaluate(`document.documentElement.scrollWidth>innerWidth`),false);
        await shot('contacts-detail-'+width);await evaluate(`document.querySelector('[data-contact-back]').click()`);
      }
      assert.equal(await evaluate(`document.querySelectorAll('.admin-contacts details').length`),0);
      await shot('contacts-'+width);results.push(measure);
    }
    await page.call('Emulation.setDeviceMetricsOverride',{width:1672,height:1400,deviceScaleFactor:1,mobile:false});await navigate();await ready();
    const beforeFilter = readCount;
    await evaluate(`document.querySelector('[data-contact-status]').value='new';document.querySelector('[data-contact-status]').dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('[data-contact-topic]').value='order';document.querySelector('[data-contact-topic]').dispatchEvent(new Event('change',{bubbles:true}));`);
    assert.equal(readCount,beforeFilter);assert.equal(await evaluate(`document.querySelector('[data-contact-list-count]').textContent`),'5 yêu cầu');
    assert.equal(await evaluate(`document.querySelector('[data-contact-stat="total"]').textContent`),'31');
    await evaluate(`document.querySelector('[data-contact-topic]').value='';document.querySelector('[data-contact-topic]').dispatchEvent(new Event('change',{bubbles:true}));`);
    await evaluate(`document.querySelector('[data-contact-action]').click()`);
    assert.equal(await evaluate(`document.querySelector('[data-contact-action]').disabled`),true);
    await wait(`!document.querySelector('[data-contact-toast]').hidden`);
    assert.equal(await evaluate(`document.querySelector('[data-contact-stat="new"]').textContent`),'20');
    assert.equal(await evaluate(`document.querySelector('[data-contact-stat="resolved"]').textContent`),'11');
    assert.equal(await evaluate(`document.querySelectorAll('[data-contact-select]').length`),6);
    await shot('contacts-resolved-toast');
    await evaluate(`document.querySelector('[data-contact-status]').value='resolved';document.querySelector('[data-contact-status]').dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('[data-contact-action]').click()`);
    await wait(`document.querySelector('[data-contact-stat="new"]').textContent==='21'`);
    mode='mutation-error';
    const beforeError = await evaluate(`document.querySelector('[data-contact-stat="resolved"]').textContent`);
    await evaluate(`document.querySelector('[data-contact-action]').click()`);await wait(`!document.querySelector('[data-contact-action-notice]').hidden`);
    assert.equal(await evaluate(`document.querySelector('[data-contact-stat="resolved"]').textContent`),beforeError);
    assert.equal(await evaluate(`document.querySelector('[data-contact-toast]').hidden`),true);
    for (const state of ['loading','empty','error','denied','login','partial']) {
      mode=state;await navigate();await wait(`!!document.querySelector('.ac-state')`);
      if (state!=='loading') await wait(`!document.querySelector('.admin-contacts').hasAttribute('aria-busy')`);
      if (state==='empty') assert.equal(await evaluate(`document.querySelector('[data-contact-stat="total"]').textContent`),'0');
      else assert.equal(await evaluate(`document.querySelector('[data-contact-stat="total"]').textContent`),'—');
      if (state==='login') assert.equal(await evaluate(`document.querySelector('[data-contact-login]').hidden`),false);
      if (state!=='loading' && state!=='empty') assert.equal(await evaluate(`document.querySelectorAll('[data-contact-select]').length`),0);
      await shot('contacts-'+state);
    }
    mode='normal';await evaluate(`document.querySelector('[data-contact-retry]').click()`);await ready();
    await page.call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
    await evaluate(`document.querySelectorAll('[data-contact-select]')[1].click()`);
    assert.equal(await evaluate(`getComputedStyle(document.querySelector('.ac-detail-content')).animationName`),'none');
    assert.ok(reads.every(query=>[...new URLSearchParams(query).keys()].every(key=>key==='before')),'Existing cursor API contract is unchanged');
    console.log(JSON.stringify({passed:true,output,results,states:['loading','empty','503','403','401','partial read failure','retry'],actions:['topic/status filters','resolve','reopen','failed PATCH','toast','reduced motion'],environment:'Edge headless with isolated fixture server; no real writes'},null,2));
  } finally {
    page?.socket.close();if (browser) {await browser.call('Browser.close').catch(()=>{});browser.socket.close();}
    child.kill();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;server.close();});
