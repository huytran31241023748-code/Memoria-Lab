// Bảo vệ phạm vi Studio được kiểm thử: màu nền mặc định và điều kiện thanh toán khi tải file in.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const { createPersistenceService } = require('../src/services/designs/persistence.service');
test('cấu hình nền Studio dùng mã màu theo hợp đồng',async()=>{
 const state=await import(pathToFileURL(path.join(__dirname,'../../js/studio/state.js')).href);
 assert.equal(state.createStudioState({productId:1}).config.background.value,'#F7EEE8');
});
test('file in chưa có đơn paid không được đọc từ API thiết kế',async()=>{
 let reads=0;
 const service=createPersistenceService({designs:{ getOwnedDesign:async()=>({design_id:2,version_id:3,product_id:1,print_file_id:4}) },
 versions:{findPaidOrderReference:async()=>false},files:{findOwnedFile:async()=>{reads++;}},fileStorage:{}});
 await assert.rejects(()=>service.getDesignAsset({user:{id:1},params:{designId:'2',versionId:'3',kind:'print'}}),e=>e.code==='DESIGN_DOWNLOAD_NOT_PAID');
 assert.equal(reads,0);
});
