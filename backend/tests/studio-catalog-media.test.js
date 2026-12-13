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
