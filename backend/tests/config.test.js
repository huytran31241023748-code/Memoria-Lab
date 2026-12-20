// Dùng cấu hình và phiên giả để kiểm tra mặc định, lỗi biến môi trường và quyền truy cập mà không cần SQL thật.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readConfig } = require('../src/config/env');
const { requireAuth } = require('../src/middlewares/auth.middleware');
const { requireRole } = require('../src/middlewares/role.middleware');
test('không dùng cấu hình SQL thiếu, mặc định bật mã hóa',()=>{
  const config=readConfig({});
  assert.equal(config.databaseConfigured,false);
  assert.equal(config.database.options.encrypt,true);
  assert.equal(config.database.options.trustServerCertificate,false);
});
test('từ chối cổng và cấu hình boolean sai',()=>{
  for(const env of [{PORT:'abc'},{SQL_PORT:'70000'},{SQL_ENCRYPT:'yes'}]) assert.throws(()=>readConfig(env));
});
test('phân biệt chưa đăng nhập, sai vai trò và đúng vai trò',()=>{
  let result;
  requireAuth({},null,error=>{result=error;}); assert.equal(result.status,401);
  requireRole('admin')({user:{role:'customer'}},null,error=>{result=error;}); assert.equal(result.status,403);
  requireRole('admin')({user:{role:'admin'}},null,error=>{result=error;}); assert.equal(result,undefined);
});
