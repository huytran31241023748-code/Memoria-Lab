// Isolated Edge/CDP verification with synthetic responses; never uses a real session or database.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const root = path.resolve(__dirname, '../..');
const output = fs.mkdtempSync(path.join(os.tmpdir(), 'memoria-reviews-ui-'));
const reviews = [
  {review_id:1,product_id:7,product_name:'Dải ảnh + QR Digital Keepsake',display_name:'Khách hàng thử A',rating:5,comment:'Màu sắc đẹp, đóng gói cẩn thận.',status:'visible',created_at:'2026-12-16T08:00:00Z',admin_reply:null,image_ids:[1,2]},
  {review_id:2,product_id:7,product_name:'Dải ảnh + QR Digital Keepsake',display_name:'Khách hàng thử B',rating:4,comment:'Ảnh in rõ nét.',status:'hidden',created_at:'2026-12-15T08:00:00Z',admin_reply:'Cảm ơn bạn đã chia sẻ.',image_ids:[]},
  {review_id:3,product_id:2,product_name:'Photostrip 1×4 – Vintage',display_name:'Khách hàng thử C',rating:4,comment:'Món quà nhỏ lưu giữ kỷ niệm.',status:'visible',created_at:'2026-12-14T08:00:00Z',admin_reply:null,image_ids:[]},
];
let mode = 'normal';
const server = http.createServer(async (req,res) => {
  const url = new URL(req.url,'http://localhost');
  if (url.pathname === '/api/admin/reviews') {
    if (mode === 'loading') await new Promise(resolve=>setTimeout(resolve,700));
    res.setHeader('Content-Type','application/json');
    if (mode === 'error' || mode === 'denied') {res.writeHead(mode==='denied'?403:503);return res.end(JSON.stringify({success:false,error:{message:'Test failure'}}));}
    const filtered = mode==='empty'?[]:reviews.filter(row=>(!url.searchParams.get('status')||row.status===url.searchParams.get('status'))&&(!url.searchParams.get('product_id')||row.product_id===Number(url.searchParams.get('product_id'))));
    const page=Number(url.searchParams.get('page')||1),limit=Number(url.searchParams.get('limit')||6);
    return res.end(JSON.stringify({success:true,data:{reviews:filtered.slice((page-1)*limit,page*limit),total:filtered.length,page,limit}}));
  }
  const mutation=url.pathname.match(/^\/api\/admin\/reviews\/(\d+)\/(reply|status)$/);
  if(mutation && ['PUT','PATCH'].includes(req.method)) {
    let body='';for await(const chunk of req)body+=chunk;const input=JSON.parse(body);const review=reviews.find(row=>row.review_id===Number(mutation[1]));
    if(mutation[2]==='reply')review.admin_reply=input.reply;else review.status=input.status;
    res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({success:true,data:review}));
  }
  if(url.pathname==='/api/admin/reviews/images/1') {res.setHeader('Content-Type','image/svg+xml');return res.end('<svg xmlns="http://www.w3.org/2000/svg" width="360" height="280"><rect width="360" height="280" fill="#f7dfe9"/><rect x="100" y="20" width="160" height="240" rx="8" fill="#fff9ed"/><path d="M115 35h130v60H115zm0 75h130v60H115zm0 75h130v60H115z" fill="#c78ca2"/></svg>');}
  if(req.method!=='GET'||!/^\/(admin\.html|css\/|js\/|assets\/studio\/fonts\/|images\/|favicon\.ico)/.test(url.pathname)){res.writeHead(404);return res.end();}
  const filename=path.resolve(root,'.'+decodeURIComponent(url.pathname));
  if(!filename.startsWith(root+path.sep)||!fs.existsSync(filename)||!fs.statSync(filename).isFile()){res.writeHead(404);return res.end();}
  res.setHeader('Content-Type',({'.html':'text/html','.css':'text/css','.js':'text/javascript','.png':'image/png','.svg':'image/svg+xml','.ttf':'font/ttf'})[path.extname(filename)]||'application/octet-stream');
  if(url.pathname==='/admin.html') {
    const html=fs.readFileSync(filename,'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
    return res.end(html.replace('</body>','<script type="module" src="/js/admin/shell.js"></script><script type="module" src="/js/admin/reviews.js"></script></body>'));
  }
  fs.createReadStream(filename).pipe(res);
});
async function connect(url) {
  const socket=new WebSocket(url);let id=0;const pending=new Map();
  await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true});});
  socket.addEventListener('message',event=>{const result=JSON.parse(event.data),entry=pending.get(result.id);if(entry){pending.delete(result.id);clearTimeout(entry.timer);result.error?entry.reject(Error(result.error.message)):entry.resolve(result.result);}});
  return {socket,call(method,params={}){return new Promise((resolve,reject)=>{const current=++id,timer=setTimeout(()=>{pending.delete(current);reject(Error('CDP timeout: '+method));},20000);pending.set(current,{resolve,reject,timer});socket.send(JSON.stringify({id:current,method,params}));});}};
}
async function main() {
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const child=spawn(process.env.EDGE_BINARY||'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=0',`--user-data-dir=${path.join(output,'profile')}`,'about:blank'],{windowsHide:true,stdio:['ignore','ignore','pipe']});
  let browser,page;
  try {
    const debug=await new Promise((resolve,reject)=>{let text='';const timer=setTimeout(()=>reject(Error('Edge did not start')),20000);child.once('error',error=>{clearTimeout(timer);reject(error);});child.stderr.on('data',chunk=>{text+=chunk;const match=text.match(/DevTools listening on (ws:\/\/[^\s]+)/);if(match){clearTimeout(timer);resolve(match[1]);}});});
    browser=await connect(debug);const {targetId}=await browser.call('Target.createTarget',{url:'about:blank'});
    const tabs=await(await fetch(`http://${new URL(debug).host}/json/list`)).json();page=await connect(tabs.find(tab=>tab.id===targetId).webSocketDebuggerUrl);
    const evaluate=async expression=>{const result=await page.call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(result.exceptionDetails)throw Error(result.exceptionDetails.text+': '+result.exceptionDetails.exception?.description);return result.result.value;};
    const wait=condition=>evaluate(`new Promise((resolve,reject)=>{const start=Date.now();const timer=setInterval(()=>{if(${condition}){clearInterval(timer);resolve(true);}else if(Date.now()-start>8000){clearInterval(timer);reject(Error('Condition timed out'));}},30);})`);
    let navigation=0;
    const navigate=async()=>{const query='?browser_case='+ ++navigation;await page.call('Page.navigate',{url:`http://127.0.0.1:${server.address().port}/admin.html${query}#reviews`});await wait(`location.search===${JSON.stringify(query)} && document.readyState==='complete' && !!document.querySelector('.admin-reviews')`);};
    const shot=async name=>{await evaluate('new Promise(resolve=>setTimeout(resolve,350))');const image=await page.call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});fs.writeFileSync(path.join(output,name+'.png'),Buffer.from(image.data,'base64'));};
    const results=[];
    for(const width of [1672,1366,1024,768,390,320]) {
      await page.call('Emulation.setDeviceMetricsOverride',{width,height:1100,deviceScaleFactor:1,mobile:false});await navigate();
      await wait(`!!document.querySelector('[data-review-select]') && !document.querySelector('.admin-reviews').hasAttribute('aria-busy')`);
      await evaluate('document.fonts.ready');
      const measure=await evaluate(`(()=>{const list=document.querySelector('.ar-list').getBoundingClientRect(),detail=document.querySelector('.ar-detail').getBoundingClientRect();return {width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth,top:Math.abs(list.top-detail.top),bottom:Math.abs(list.bottom-detail.bottom),listWidth:list.width,detailWidth:detail.width,stats:document.querySelectorAll('.ar-stat').length};})()`);
      assert.equal(measure.overflow,false,`No overflow at ${width}`);assert.equal(measure.stats,4);
      if(width>1200){assert.ok(measure.top<2&&measure.bottom<2,`Aligned panes at ${width}`);assert.ok(Math.abs(measure.listWidth-measure.detailWidth)<40);}
      else {await evaluate(`document.querySelector('[data-review-select]').click()`);assert.equal(await evaluate(`getComputedStyle(document.querySelector('.ar-detail')).display`),'flex');assert.equal(await evaluate(`document.documentElement.scrollWidth>innerWidth`),false);await shot('reviews-detail-'+width);await evaluate(`document.querySelector('[data-review-back]').click()`);}
      await shot('reviews-'+width);results.push(measure);
    }
    await page.call('Emulation.setDeviceMetricsOverride',{width:1672,height:1100,deviceScaleFactor:1,mobile:false});await navigate();await wait(`!!document.querySelector('[data-review-select]')`);
    assert.equal(await evaluate(`document.querySelector('[data-review-stat="total"]').textContent`),'3');
    assert.equal(await evaluate(`document.querySelector('[data-review-stat="rating"]').textContent`),'4,5');
    await evaluate(`document.querySelector('.admin-reviews textarea').value='Cảm ơn bạn đã chia sẻ.';document.querySelector('.admin-reviews textarea').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-review-save]').click()`);
    await wait(`document.querySelector('.ar-feedback').textContent.includes('Đã lưu')`);assert.equal(await evaluate(`document.querySelector('[data-review-stat="replied"]').textContent`),'2');
    await evaluate(`document.querySelector('[data-review-toggle]').click()`);await wait(`document.querySelector('.ar-feedback').textContent.includes('Đã cập nhật')`);
    assert.equal(await evaluate(`document.querySelector('[data-review-stat="rating"]').textContent`),'4,0');
    for(const state of ['loading','empty','error','denied']) {
      mode=state;await navigate();await wait(`!!document.querySelector('.ar-state')`);
      if(state!=='loading')await wait(`!document.querySelector('.admin-reviews').hasAttribute('aria-busy')`);
      if(state==='empty')assert.equal(await evaluate(`document.querySelector('[data-review-stat="total"]').textContent`),'0');
      if(['error','denied'].includes(state)){assert.equal(await evaluate(`document.querySelector('[data-review-stat="total"]').textContent`),'—');assert.equal(await evaluate(`document.querySelectorAll('[data-review-select]').length`),0);}
      await shot('reviews-'+state);
    }
    mode='normal';await evaluate(`document.querySelector('[data-review-retry]').click()`);await wait(`!!document.querySelector('[data-review-select]')`);
    console.log(JSON.stringify({passed:true,output,results,states:['loading','empty','error','denied','retry'],mutations:'Only synthetic PUT/PATCH on isolated HTTP fixture server'},null,2));
  } finally {
    page?.socket.close();if(browser){await browser.call('Browser.close').catch(()=>{});browser.socket.close();}child.kill();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;server.close();});
