const fs=require('fs'),assert=require('assert/strict'),{createHash}=require('crypto');
// Chạy có chủ đích trên cơ sở dữ liệu local riêng, dùng thông tin thử và máy chủ có bản PR67 kèm bản sửa tìm kiếm.
assert.equal(process.env.SQL_SERVER,'127.0.0.1');
assert.match(process.env.SQL_DATABASE,/^MemoriaLab_CuongGD3_PR69Integration_[a-f0-9]{8}$/);
assert.equal(process.env.ADMIN_PR69_TEST_BUCKET_CONFIRMED,'true');
const root=require('path').resolve(__dirname,'../..'),req=require('module').createRequire(root+'/package.json');
const db=req('./backend/src/config/database'),storage=req('./backend/src/services/uploads/r2-storage.service');
const credentials=JSON.parse(fs.readFileSync(process.env.ADMIN_PR69_TEST_AUTH,'utf8'));
const base=process.env.APP_BASE_URL;assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);const cookies=[];let pool,createdItem,reviewId,fileId;
const report={database:process.env.SQL_DATABASE,dependencyPR67:'5a061bb6',usersSearchPatch:true,cases:[]};
async function call(resource,cookie,options={}){
 const response=await fetch(base+'/api/'+resource,{...options,headers:{Origin:base,...(cookie?{Cookie:cookie}:{}),...(options.body?{'Content-Type':'application/json'}:{}),...options.headers}});
 const payload=await response.json();if(!response.ok)throw Error(resource+': '+response.status+' '+payload.error?.code);
 return payload.data??payload;
}
async function login(account){const response=await fetch(base+'/api/auth/login',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({email:account.email,password:account.password})});assert.equal(response.status,200);const cookie=response.headers.getSetCookie()[0].split(';')[0];cookies.push(cookie);return cookie;}
(async()=>{
 pool=await db.getPool();const identity=(await pool.request().query("SELECT DB_NAME() db,CONVERT(INT,SERVERPROPERTY('EngineEdition')) edition")).recordset[0];assert.equal(identity.db,process.env.SQL_DATABASE);assert.equal(identity.edition,4);
 const admin=await login(credentials.admin),customer=await login(credentials.customer);
 const all=await call('admin/users?page=1&limit=20',admin);
 const sqlTotal=(await pool.request().query('SELECT COUNT(*) count FROM users')).recordset[0].count;
 assert.equal(all.total,sqlTotal);assert.equal(all.total_all,sqlTotal);assert.ok(sqlTotal>20);
 const second=await call('admin/users?page=2&limit=20',admin);assert.ok(second.users.length);
 const found=second.users.at(-1);assert.ok(!all.users.some(u=>u.user_id===found.user_id));
 const match=await call('admin/users?page=1&limit=20&q='+encodeURIComponent(found.email),admin);
 assert.equal(match.total,1);assert.equal(match.total_all,sqlTotal);assert.equal(match.users[0].user_id,found.user_id);
 const none=await call('admin/users?q=PR69_NO_MATCH_8a12c69e',admin);assert.equal(none.total,0);assert.equal(none.total_all,sqlTotal);
 report.cases.push({name:'q searches beyond first page; total matched; total_all global',passed:true,total_all:sqlTotal,matched:match.total});
 const {PNG}=req('pngjs');const png=new PNG({width:2,height:2});png.data.fill(255);const bytes=PNG.sync.write(png);
 const upload=await call('uploads',customer,{method:'POST',body:JSON.stringify({purpose:'source',mime_type:'image/png',size_bytes:bytes.length})});fileId=upload.file_id;
 const put=await fetch(upload.upload_url,{method:'PUT',headers:{'Content-Type':'image/png'},body:bytes});assert.ok(put.ok,'R2 test upload');
 const complete=await call('uploads/'+fileId+'/complete',customer,{method:'POST',body:'{}'});assert.equal(complete.status,'ready');
 const purchase=(await pool.request().input('order',db.sql.Int,credentials.completedOrderId).query('SELECT TOP(1) i.* FROM order_items i JOIN orders o ON o.order_id=i.order_id WHERE o.order_id=@order AND o.order_status=\'completed\' ORDER BY i.order_item_id')).recordset[0];assert.ok(purchase);
 createdItem=(await pool.request().input('id',db.sql.Int,purchase.order_item_id).query(`INSERT order_items(order_id,product_id,product_name_snapshot,spec_snapshot,options_snapshot,unit_price,surcharge_per_unit,quantity,line_total,design_id,version_id,combo_group_id,memory_id)
 OUTPUT INSERTED.order_item_id SELECT order_id,product_id,product_name_snapshot,spec_snapshot,options_snapshot,unit_price,surcharge_per_unit,quantity,line_total,design_id,version_id,combo_group_id,memory_id FROM order_items WHERE order_item_id=@id;`)).recordset[0].order_item_id;
 const submitted=await call('reviews/products/'+purchase.product_id,customer,{method:'POST',body:JSON.stringify({order_item_id:createdItem,rating:5,comment:'PR69 synthetic review',file_ids:[fileId]})});
 reviewId=submitted.review_id;assert.ok(reviewId);
 const read=async()=>{const rows=await call('admin/reviews?limit=50',admin);const row=rows.reviews.find(r=>r.review_id===reviewId);assert.ok(row);return row;};
 assert.ok((await read()).image_ids.includes(fileId));
 for(const reply of ['Phản hồi thử PR69','Phản hồi đã sửa PR69']){await call('admin/reviews/'+reviewId+'/reply',admin,{method:'PUT',body:JSON.stringify({reply})});assert.equal((await read()).admin_reply,reply);}
 for(const status of ['hidden','visible']){await call('admin/reviews/'+reviewId+'/status',admin,{method:'PATCH',body:JSON.stringify({status})});const row=await read();assert.equal(row.status,status);assert.equal(row.admin_reply,'Phản hồi đã sửa PR69');}
 const image=await fetch(base+'/api/admin/reviews/images/'+fileId,{headers:{Cookie:admin}});assert.equal(image.status,200);
 const returned=Buffer.from(await image.arrayBuffer());assert.equal(createHash('sha256').update(returned).digest('hex'),createHash('sha256').update(bytes).digest('hex'));
 const row=(await pool.request().input('id',db.sql.Int,reviewId).query('SELECT admin_reply,status FROM reviews WHERE review_id=@id; SELECT file_id FROM review_images WHERE review_id=@id;')).recordsets;
 assert.equal(row[0][0].admin_reply,'Phản hồi đã sửa PR69');assert.equal(row[0][0].status,'visible');assert.equal(row[1][0].file_id,fileId);
 report.cases.push({name:'new source image upload/verification → submit review → add/edit reply → hide/show → image read; SQL matched',passed:true,pngBytes:bytes.length});
 console.log(JSON.stringify(report));
})().catch(e=>{report.error=e.message;console.error(e.message);process.exitCode=1}).finally(async()=>{
 try{
  if(pool){
   if(reviewId)await pool.request().input('id',db.sql.Int,reviewId).query('DELETE review_images WHERE review_id=@id; DELETE reviews WHERE review_id=@id;');
   if(createdItem)await pool.request().input('id',db.sql.Int,createdItem).query('DELETE order_items WHERE order_item_id=@id;');
   if(fileId){const file=(await pool.request().input('id',db.sql.Int,fileId).query('SELECT storage_key FROM files WHERE file_id=@id')).recordset[0];if(file)await storage.deleteObject({storageKey:file.storage_key});await pool.request().input('id',db.sql.Int,fileId).query('DELETE files WHERE file_id=@id;');}
  }
  for(const cookie of cookies)await call('auth/logout',cookie,{method:'POST',body:'{}'});
  report.syntheticReviewCleaned=true;
 }catch(e){report.cleanupError=e.code||e.message;process.exitCode=1;}
 if(process.env.ADMIN_PR69_REPORT)fs.writeFileSync(process.env.ADMIN_PR69_REPORT,JSON.stringify(report,null,2));await db.closePool();
});
