// Dùng model giả lập để kiểm tra tài nguyên lịch sử giữ đúng file, định danh và liên kết thiết kế.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const database = require('../src/config/database');
const db = require('../src/models/payments/db-session.model');
const versions = require('../src/models/designs/version.model');
const assets = require('../src/models/assets/asset.model');
const management = require('../src/services/assets/management.service');

test('version persistence binds canonical seeded sticker codes without changing stored markers or custom codes', async t => {
  const calls = [];
  t.mock.method(database, 'getPool', async () => ({ request() {
    const values = {};
    return {
      input(key, type, value) { values[key] = value; return this; },
      async query(text) { calls.push({ text, values }); return { recordset: [{ version_id: 42 }] }; },
    };
  } }));
  const config = JSON.stringify({ text_layers: [
    { content: '[[sticker:heart-pink]]' }, { content: '[[sticker:bow-ribbon]]' },
    { content: '[[sticker:stk_heart_pink]]' }, { content: '[[sticker:STK_CUSTOM]]' },
  ], sticker_layers: [{ asset_id: 93 }, { asset_id: 93 }] });
  await versions.insertVersion({ designId: 1, userId: 21, versionNo: 1, templateId: 1,
    physicalSize: '5x15', canvasConfigJson: config, previewFileId: null, printFileId: null });
  assert.equal(calls[0].values.canvas_config_json, config);
  assert.deepEqual(JSON.parse(calls[1].values.codes), ['stk_heart_pink', 'stk_bow_ribbon', 'STK_CUSTOM']);
  assert.deepEqual(JSON.parse(calls[1].values.ids), [93]);
});

// Giả lập dữ liệu trong bộ nhớ và dùng t.mock để phục hồi hàm sau từng ca, không ghi SQL thật.
function fakeAssetStore(t, { history, fileId = 11 }) {
  const stored = { asset_id: 8, code: 'STK_CUSTOM', type: 'sticker', name: 'Ảnh cũ',
    file_id: 11, in_history: history, updated_at: '2026-12-12T10:00:00Z', products: [] };
  const updates = [];
  t.mock.method(db, 'runInTransaction', async (_, work) => work({}));
  t.mock.method(db, 'createRequest', async () => {
    const inputs = {};
    return { input(key, type, value) { inputs[key] = value; return this; }, async query(text) {
      if (text.includes('SELECT x.*')) return { recordsets: [[{ ...stored }], []] };
      if (text.includes('UPDATE dbo.assets')) {
        updates.push(inputs); return { recordset: [{ id: 8, created: false }] };
      }
      throw Error('Unexpected SQL');
    } };
  });
  const input = { kind: 'asset', id: 8, code: stored.code, type: 'sticker', name: 'Tên mới',
    expectedUpdatedAt: stored.updated_at, fileId, products: [], isActive: false,
    sourceUrl: 'https://example.test', licenseSource: 'Own work', licenseStatus: 'confirmed' };
  return { input, updates };
}

test('file replacement is refused for an asset referenced by a saved version', async t => {
  const { input, updates } = fakeAssetStore(t, { history: true, fileId: 22 });
  const result = await assets.write(input);
  assert.equal(result.fileInHistory, true);
  assert.equal(updates.length, 0);
});

for (const fileId of [null, 11]) {
  test(`historical asset metadata remains editable with file_id=${fileId}`, async t => {
    const { input, updates } = fakeAssetStore(t, { history: true, fileId });
    assert.equal((await assets.write(input)).id, 8);
    assert.equal(updates[0].name, 'Tên mới');
    assert.equal(updates[0].file, fileId);
  });
}

test('an unreferenced asset can still receive a replacement file', async t => {
  const { input, updates } = fakeAssetStore(t, { history: false, fileId: 22 });
  assert.equal((await assets.write(input)).id, 8);
  assert.equal(updates[0].file, 22);
});

test('management reports a history conflict instead of claiming a replacement succeeded', async t => {
  t.mock.method(assets, 'detail', async () => ({ code: 'STK_CUSTOM', type: 'sticker', file_id: 11 }));
  t.mock.method(assets, 'write', async () => ({ fileInHistory: true }));
  t.mock.method(db, 'createRequest', async () => ({ input() { return this; }, async query() {
    return { recordset: [{ file_id: 22, mime_type: 'image/png' }] };
  } }));
  await assert.rejects(management.saveAsset({ params: { kind: 'asset', id: '8' }, user: { id: 1 }, body: {
    code: 'STK_CUSTOM', name: 'Ảnh mới', type: 'sticker', file_id: 22,
    request_id: 'c8af399b-25f7-40cb-b152-48480fed49c7', expected_updated_at: '2026-12-12T10:00:00Z',
    products: [], is_active: false,
  } }), error => error.code === 'ASSET_FILE_IN_HISTORY' && error.status === 409);
});

test('retired background media requires history and confirmed license', async t => {
  const {media} = require('../src/controllers/assets/media.controller');
  const storage = require('../src/services/uploads/r2-storage.service');
  const item = {type:'background',file_id:23,is_active:false,license_status:'confirmed',in_history:false};
  t.mock.method(assets,'detail',async()=>item);
  t.mock.method(database,'getPool',async()=>({request:()=>({
    input(key,type,id){assert.equal(id,23);},
    async query(){return {recordset:[{storage_key:'studio/assets/old.png',mime_type:'image/png'}]};}
  })}));
  let sent = false;
  t.mock.method(storage,'readObjectStream',async ({storageKey})=>{
    assert.equal(storageKey,'studio/assets/old.png');
    return {contentLength:1,body:{pipe(){sent=true;}}};
  });
  const read = ()=>media({params:{kind:'asset',id:'900'}},{set(){}});
  await assert.rejects(read(),{code:'ASSET_NOT_FOUND'});
  item.in_history=true;
  await read();
  assert.ok(sent);
  item.license_status='rejected';
  await assert.rejects(read(),{code:'ASSET_NOT_FOUND'});
});

test('uploaded font catalog and historical media pin the file even after rename and retirement', async t => {
  const {listAssets} = require('../src/services/assets/catalog.service');
  const {media} = require('../src/controllers/assets/media.controller');
  const storage = require('../src/services/uploads/r2-storage.service');
  const item = {id:900,type:'font',name:'QA',file_id:23,is_active:true,license_status:'confirmed',in_history:false};
  t.mock.method(assets,'list',async()=>({items:[item],total:1}));
  const {items} = await listAssets({query:{}});
  assert.equal(items[0].font_file_id,23);
  assert.equal(items[0].media_url,'/api/assets/asset/900/media');
  Object.assign(item,{name:'Renamed',is_active:false});
  t.mock.method(assets,'detail',async()=>item);
  t.mock.method(database,'getPool',async()=>({request:()=>({
    input(key,type,id){assert.equal(id,23);},
    async query(){return {recordset:[{storage_key:'studio/assets/font.ttf',mime_type:'font/ttf'}]};}
  })}));
  let sent = 0;
  t.mock.method(storage,'readObjectStream',async ({storageKey})=>{
    assert.equal(storageKey,'studio/assets/font.ttf');
    return {contentLength:1,body:{pipe(){sent++;}}};
  });
  const read = id=>media({params:{kind:'asset',id:'900'},query:{font_file_id:id}},{set(){}});
  await assert.rejects(read('23'),{code:'ASSET_NOT_FOUND'});
  item.in_history=true;
  await read('23');
  await assert.rejects(read('24'),{code:'ASSET_FILE_NOT_FOUND'});
  item.license_status='rejected';
  await assert.rejects(read('23'),{code:'ASSET_NOT_FOUND'});
  assert.equal(sent,1);
});

test('font links require an exact reference and the caller transaction', async () => {
  const save=font_family=>versions.insertVersion({canvasConfigJson:JSON.stringify({text_layers:[{font_family}]})});
  await assert.rejects(save('MLFont_900_23'),{code:'TRANSACTION_REQUIRED'});
  await assert.rejects(save('MLFont_900_0'),{code:'FONT_INVALID'});
  await assert.rejects(save('MLFont_900_2147483648'),{code:'FONT_INVALID'});
});
