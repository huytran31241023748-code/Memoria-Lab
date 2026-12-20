// Kiểm tra truy vấn liên kết ảnh nguồn, sticker và nền của phiên bản, gồm cả trường hợp truy vấn lỗi.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const database=require('../src/config/database');
const model=require('../src/models/designs/version.model');
const config=JSON.stringify({source_images:[{file_id:31,slot_index:1,filter:'none'},{file_id:null,slot_index:2,filter:'none'}],text_layers:[{content:'[[sticker:heart-pink]]'}],sticker_layers:[{asset_id:93}]});
const data={designId:11,userId:21,versionNo:2,templateId:3,physicalSize:'5x15',canvasConfigJson:config,previewFileId:null,printFileId:null};
function capture(t,fail){
 const calls=[],tx={};
 t.mock.method(database.sql,'Request',function(actualTx){
   assert.equal(actualTx,tx); const values={};
   return {input(k,type,v){values[k]=v;return this;},async query(text){
     const stage=text.includes('INSERT INTO dbo.design_versions')?'version':text.includes('design_version_files')?'source':text.includes('candidates AS')?'background':'sticker';
     calls.push({stage,values}); if(stage===fail)throw Error('linked record failed');
     return {recordset:[{version_id:42}]};
   }};
 });
 return {tx,calls};
}
test('version saves owned source links and sticker links using the same transaction and canvas',async t=>{
 const {tx,calls}=capture(t);assert.equal((await model.insertVersion(data,tx)).version_id,42);
 assert.deepEqual(calls.map(c=>c.stage),['version','source','sticker']);
 assert.equal(calls[0].values.user_id,21);assert.equal(calls[0].values.canvas_config_json,config);
 assert.deepEqual(calls[1].values,{design_id:11,user_id:21,version_id:42,file_id:31,slot_index:1,filter_name:'none'});
 assert.deepEqual(JSON.parse(calls[2].values.codes),['stk_heart_pink']);assert.deepEqual(JSON.parse(calls[2].values.ids),[93]);
});
for(const stage of ['source','sticker'])test('link failure '+stage+' propagates to the transaction owner',async t=>{
 const {tx,calls}=capture(t,stage);await assert.rejects(model.insertVersion(data,tx),e=>e.code==='DESIGN_STORAGE_UNAVAILABLE');
 assert.equal(calls.at(-1).stage,stage);
});

for (const value of ['/api/assets/asset/900/media', '/assets/studio/backgrounds/bg-01-5x15.png']) {
  test('background uses the same version transaction: ' + value, async t => {
    const {tx, calls} = capture(t);
    const canvas = {...JSON.parse(config), background:{type:'image',value}};
    await model.insertVersion({...data,canvasConfigJson:JSON.stringify(canvas)},tx);
    assert.deepEqual(calls.map(call=>call.stage), ['version','source','sticker','background']);
    assert.equal(calls.at(-1).values.version_id,42);
  });
}
test('failed background link aborts save and invalid paths never resolve', async t => {
  const {tx} = capture(t,'background');
  const save = value => model.insertVersion({...data,canvasConfigJson:JSON.stringify({
    background:{type:'image',value}
  })}, tx);
  await assert.rejects(save('/api/assets/asset/900/media'), {code:'DESIGN_STORAGE_UNAVAILABLE'});
  for (const value of ['https://example.org/bg.png','/assets/studio/../bg.png','/api/assets/template/1/media','900']) {
    await assert.rejects(save(value),{code:'BACKGROUND_INVALID'});
  }
});
