// Kiểm tra Studio nạp media hiện hành/lịch sử và chặn xuất khi ảnh hoặc font không tải được.
const test = require('node:test');
const assert = require('node:assert/strict');

test('catalog registers uploaded and static stickers and exposes normalized backgrounds', async () => {
  const { loadStudioCatalog } = await import('../../js/studio/catalog.js');
  const items = [
    {type:'sticker', code:'static_custom', name:'Static', public_path:'assets/studio/stickers/test.svg'},
    {type:'sticker', code:'uploaded_custom', name:'Uploaded', media_url:'/api/assets/asset/123/media'},
    {type:'background', code:'paper', name:'Paper', public_path:'assets/studio/backgrounds/paper.svg'},
    {type:'sticker', code:'invalid_custom', name:'Invalid', media_url:'/assets/studio/../private.svg'},
  ];
  const catalog = await loadStudioCatalog(async () => Response.json({success:true,data:{items,total:items.length}}));
  assert.deepEqual(catalog.stickers.map(x => x.dataUri), ['/assets/studio/stickers/test.svg','/api/assets/asset/123/media']);
  assert.equal(catalog.backgrounds[0].url, '/assets/studio/backgrounds/paper.svg');
});

test('picker filters product mappings and keeps retired saved backgrounds visible only on that design', async () => {
  const { JSDOM } = require('jsdom');
  const { renderBackgroundOptions } = await import('../../js/studio/background.js');
  const dom = new JSDOM('<select></select>');
  const select = dom.window.document.querySelector('select');
  const items = [
    {name:'Paper',url:'/api/assets/asset/21/media',product_labels:'SP1:1, SP8:1'},
    {name:'Global',url:'/assets/studio/backgrounds/bg-01-5x15.png'},
  ];
  const saved = {type:'image',value:items[0].url};
  renderBackgroundOptions(select, items, 1, saved);
  assert.equal(select.value, saved.value);
  assert.equal(select.selectedOptions[0].disabled, false);
  renderBackgroundOptions(select, items, 2, saved);
  assert.equal(select.value, saved.value);
  assert.equal(select.selectedOptions[0].disabled, true);
  renderBackgroundOptions(select, items.slice(1), 1, {type:'color',value:'#FFFFFF'});
  assert.deepEqual([...select.options].map(o=>o.value), ['',items[1].url]);
  dom.window.close();
});

// Dựng Studio và media giả để kiểm tra việc chờ font/ảnh trước khi cho xuất PNG.
async function studioFixture(t) {
  const { JSDOM } = require('jsdom');
  const fs = require('node:fs');
  const dom = new JSDOM('<div id="host"></div>', {runScripts:'outside-only'});
  const { window } = dom;
  const draws = [];
  window.HTMLCanvasElement.prototype.getContext = function () {
    return new Proxy({
      canvas:this,
      getImageData: () => ({data:new Uint8ClampedArray(4)}),
      measureText: () => ({width:10}),
      drawImage(image) { if (image.src) draws.push(image.src); },
    }, {get:(target,key) => target[key] ?? (()=>{})});
  };
  window.HTMLCanvasElement.prototype.toDataURL = () => 'data:image/png;base64,QA';
  window.eval(fs.readFileSync(require.resolve('../../js/vendor/konva.min.js'),'utf8'));
  globalThis.Konva = window.Konva;
  globalThis.Image = class {
    set src(url) {
      this.url = url;
      queueMicrotask(() => url.includes('missing') ? this.onerror() : this.onload());
    }
    get src() { return this.url; }
  };
  t.after(() => { delete globalThis.Konva; delete globalThis.Image; window.close(); });
  const {mountStudioCanvas} = await import('../../js/studio/canvas.js');
  const {createCanvasConfig, STUDIO_PRODUCTS} = await import('../../js/studio/state.js');
  return {window,draws,mountStudioCanvas,createCanvasConfig,STUDIO_PRODUCTS};
}

test('Studio renders both SP8 component backgrounds and blocks export on image failure', async t => {
  const {window,draws,mountStudioCanvas,createCanvasConfig,STUDIO_PRODUCTS} = await studioFixture(t);
  for (const [id,url] of [[1,'/api/assets/asset/900/media'],[4,'/assets/studio/backgrounds/bg-02-10x15.png']]) {
    const config = createCanvasConfig(id);
    config.background = {type:'image',value:url};
    const errors = [];
    const canvas = await mountStudioCanvas({
      container:window.document.querySelector('#host'),product:STUDIO_PRODUCTS[id],config,
      onImageLoadError:error=>errors.push(error),
    });
    draws.length=0;
    await canvas.exportDataUrl();
    assert.deepEqual(draws,[url]);
    config.background.value='/assets/studio/missing.png';
    await canvas.render(config);
    assert.equal(errors.length,1);
    assert.deepEqual(canvas.getConfig().background,config.background);
    await assert.rejects(canvas.exportDataUrl(),/Nền thiết kế chưa sẵn sàng/);
    canvas.destroy();
  }
});

test('retired font loads once before rendering and PNG export, failed loads block export', async t => {
  const {window,mountStudioCanvas,createCanvasConfig,STUDIO_PRODUCTS} = await studioFixture(t);
  const { registerFonts } = await import('../../js/studio/fonts.js');
  const options = registerFonts([{name:'QA',id:900,font_file_id:23,url:'/api/assets/asset/900/media'}], []);
  assert.equal(options[0].family,'MLFont_900_23');
  const config = createCanvasConfig(1);
  const canvas = await mountStudioCanvas({container:window.document.querySelector('#host'),product:STUDIO_PRODUCTS[1],config});
  let release, calls=0, exports=0;
  window.HTMLCanvasElement.prototype.toDataURL = () => { exports++; return 'data:image/png;base64,QA'; };
  globalThis.document = {fonts:{add(){}}};
  globalThis.FontFace = class {
    constructor(family,url) { this.family=family; this.url=url; }
    async load() {
      calls++;
      if (this.family==='MLFont_901_24') throw Error('offline');
      assert.equal(this.url,'url("/api/assets/asset/900/media?font_file_id=23")');
      await new Promise(resolve=>{release=resolve;});
      return this;
    }
  };
  t.after(()=>{delete globalThis.document;delete globalThis.FontFace;});
  registerFonts([], []); // Font đã ngừng sử dụng không còn trong danh mục đang hoạt động.
  const layer = {content:'QA',font_family:options[0].family,font_size:34,x:5,y:5,color:'#111111',zone:'free',rotation:0,z_index:1};
  config.text_layers=[layer,{...layer,z_index:2}];
  const rendering=canvas.render(config);
  const {captureStudioExportDataUrls} = await import('../../js/studio/export.js');
  const png=captureStudioExportDataUrls(canvas);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(exports,0);
  release();
  await rendering;
  await png;
  assert.equal(calls,1);
  assert.equal(exports,2);
  assert.equal(canvas.getConfig().text_layers[0].font_family,'MLFont_900_23');
  layer.font_family='MLFont_901_24';
  await assert.rejects(canvas.render(config),/phông chữ/);
  await assert.rejects(captureStudioExportDataUrls(canvas),/phông chữ/);
  await assert.rejects(canvas.render(config),/phông chữ/);
  assert.equal(calls,3);
  assert.equal(exports,2);
  canvas.destroy();
});
