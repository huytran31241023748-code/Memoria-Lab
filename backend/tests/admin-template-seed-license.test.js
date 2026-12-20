// Kiểm tra mẫu chỉ được xác nhận license khi có quyết định rõ ràng và bằng chứng nguồn tương ứng.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {templateSeedLicense}=require('../src/services/assets/template-seed-license');
test('a source URL or declaration without evidence never auto-publishes a template',()=>{
 for(const item of [{source:'https://example.test/source'},{source:'https://example.test/source',license_status:'confirmed'},{license_status:'confirmed',license_source:'  '}]) assert.deepEqual(templateSeedLicense(item),{source:null,status:'pending'});
});
test('license confirmation requires both an explicit decision and recorded evidence',()=>{
 assert.deepEqual(templateSeedLicense({license_status:'pending',license_source:'approved evidence'}),{source:'approved evidence',status:'pending'});
 assert.deepEqual(templateSeedLicense({license_status:'confirmed',license_source:'approved evidence'}),{source:'approved evidence',status:'confirmed'});
});
test('all seven bootstrap templates remain pending until evidence is provided',()=>{
 const {templates}=require('../../assets/studio/manifest.json');assert.equal(templates.length,7);
 assert.ok(templates.every(item=>templateSeedLicense(item).status==='pending'));
});
