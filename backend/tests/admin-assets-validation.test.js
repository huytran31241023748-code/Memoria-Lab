// Kiểm tra quy cách mẫu, mapping SP8, quyền công bố và nội dung file thực mà không ghi database.
const test = require('node:test');
const assert = require('node:assert/strict');
const manifest = require('../../assets/studio/manifest.json');
const fs = require('node:fs');
const path = require('node:path');
const validator = require('../src/validators/assets/management.validator');
const {identify}=require('../src/controllers/assets/media.controller');
const assetModel=require('../src/models/assets/asset.model');
const publicCatalog=require('../src/services/assets/catalog.service');

function templateBody() {
  const item = manifest.templates.find(x => x.template_code === 'TPL-SB-01' && x.template_version === 2);
  return {
    code: item.template_code, name: 'Scrapbook A5', type: 'template',
    request_id: 'c8af399b-25f7-40cb-b152-48480fed49c7',
    source_url: item.source, license_source: item.source, license_status: 'confirmed',
    is_active: true, products: item.products, physical_size: item.physical_size,
    template_version: item.template_version,
    config_json: fs.readFileSync(path.join(__dirname, '../../', item.config_path), 'utf8'),
  };
}

test('catalog filters reject unknown fields and invalid pages', () => {
  assert.equal(validator.list({page:'2',type:'font'}).page,2);
  assert.throws(() => validator.list({page:'0'}), x => x.code === 'ASSET_FILTER_INVALID');
  assert.throws(() => validator.list({customer_id:'1'}), x => x.code === 'ASSET_FILTER_INVALID');
});

test('SP6 v2 accepts real config and keeps nullable QR zone', () => {
  const input = validator.write(templateBody());
  assert.equal(input.templateVersion,2);
  assert.equal(JSON.parse(input.configJson).source_images.length,3);
});

test('template rejects wrong slot count, duplicate mapping and unconfirmed publication', () => {
  const body = templateBody();
  const config = JSON.parse(body.config_json);
  config.source_images.pop(); body.config_json = config;
  assert.throws(() => validator.write(body), x => x.code === 'ASSET_CONFIG_INVALID');
  body.config_json = templateBody().config_json;
  body.products.push(body.products[0]);
  assert.throws(() => validator.write(body), x => x.code === 'ASSET_MAPPING_INVALID');
  body.products.pop(); body.license_status = 'pending';
  assert.throws(() => validator.write(body), x => x.code === 'ASSET_LICENSE_INCOMPLETE');
});

test('SP8 component mapping keeps 3+1 slot and physical size contract',()=>{
 const body=templateBody();body.products=[{product_id:8,component_no:1}];body.physical_size='5x15';
 const photostrip=manifest.templates.find(x=>x.template_code==='TPL-PS-01');
 body.config_json=fs.readFileSync(path.join(__dirname,'../../',photostrip.config_path),'utf8');
 assert.doesNotThrow(()=>validator.write(body));
 body.products=[{product_id:8,component_no:2}];body.physical_size='10x15';
 assert.throws(()=>validator.write(body),x=>x.code==='ASSET_CONFIG_INVALID');
});

test('updates require a valid version timestamp', () => {
  assert.throws(() => validator.write(templateBody(),{kind:'template',id:'1'}), x => x.code === 'ASSET_VERSION_REQUIRED');
});

test('template versions change only for real config or mapping edits', () => {
  const data=validator.write({...templateBody(),expected_updated_at:'2026-12-12T00:00:00.000Z'},
    {kind:'template',id:'1'});
  const old={config_json:JSON.stringify(JSON.parse(data.configJson),null,2),
    physical_size:data.physicalSize,products:[...data.products].reverse()};
  assert.equal(assetModel.templateChanged(old,data),false);
  assert.equal(assetModel.templateChanged({...old,physical_size:'10x15'},data),true);
});

test('upload checks real image and font content, not just header or MIME', async () => {
  const root=path.join(__dirname,'../..');
  const image=fs.readFileSync(path.join(root,manifest.templates[0].preview_path));
  const font=fs.readFileSync(path.join(root,manifest.assets.find(x=>x.type==='font').path));
  const imageInfo=await identify(image,'image/png');
  assert.equal(imageInfo.extension,'png');
  assert.ok(imageInfo.width>0 && imageInfo.height>0);
  const fontInfo=await identify(font,'font/ttf');
  assert.equal(fontInfo.extension,'ttf');
  assert.equal(fontInfo.width,null);
  assert.equal(fontInfo.height,null);
  await assert.rejects(identify(Buffer.concat([image.subarray(0,8),Buffer.alloc(64)]),'image/png'),x=>x.code==='ASSET_FILE_TYPE_INVALID');
  await assert.rejects(identify(font,'image/png'),x=>x.code==='ASSET_FILE_TYPE_INVALID');
});

test('public catalog requests only published rows and strips private metadata', async () => {
  const original=assetModel.list;
  let requested;
  assetModel.list=async input=>{requested=input;return {items:[{
    id:1,code:'STK_TEST',name:'Sticker',type:'sticker',public_path:null,file_id:42,
    source_url:'private source',license_source:'internal note',in_history:true,
  }],total:1,summary:{total:99,active:1,inactive:98},page:1,page_size:10};};
  try{
    const result=await publicCatalog.listAssets({query:{}});
    assert.equal(requested.publicOnly,true);
    assert.equal(requested.status,'active');
    assert.equal(result.items[0].source_url,undefined);
    assert.equal(result.items[0].license_source,undefined);
    assert.equal(result.items[0].file_id,undefined);
    assert.equal(result.items[0].media_url,'/api/assets/asset/1/media');
    assert.deepEqual(result.summary,{total:1});
  }finally{assetModel.list=original;}
});
