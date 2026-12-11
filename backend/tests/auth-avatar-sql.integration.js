const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const db = require('../src/config/database');
const service = require('../src/services/auth/avatar.service');
const storage = require('../src/services/uploads/r2-storage.service');
const { hashPassword } = require('../src/utils/auth/password');

test('avatar SQL local: MIME thật, quyền sở hữu, tách source và đọc lại hồ sơ', async t => {
  assert.equal(process.env.SQL_SERVER, '127.0.0.1');
  assert.equal(process.env.SQL_DATABASE, 'MemoriaLab_AddressTest');
  assert.equal(process.env.AUTH_AVATAR_DATABASE_CONFIRM, 'MemoriaLab_AddressTest');
  const pool = await db.getPool();
  const info = (await pool.request().query("SELECT DB_NAME() AS name, CAST(SERVERPROPERTY('EngineEdition') AS INT) AS edition")).recordset[0];
  assert.equal(info.name, 'MemoriaLab_AddressTest'); assert.notEqual(info.edition, 5);
  const users = [];
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l2cAAAAASUVORK5CYII=', 'base64');
  let bytes = png;
  const reads = [];
  const deleted = [];
  t.mock.method(storage, 'createUploadUrl', async () => ({ url: 'https://storage.example.test/upload', expiresAt: new Date(Date.now()+300000) }));
  t.mock.method(storage, 'readObject', async () => bytes);
  t.mock.method(storage, 'createReadUrl', async input => { reads.push(input.storageKey); return { url: 'https://storage.example.test/read', expiresAt: new Date(Date.now()+300000) }; });
  t.mock.method(storage, 'deleteObject', async input => deleted.push(input.storageKey));
  const start = (id, body = { mime_type: 'image/png', size_bytes: png.length }) => service.startAvatarUpload({ user: { id }, body });
  const complete = (id, fileId) => service.completeAvatarUpload({ user: { id }, params: { fileId: String(fileId) }, body: {} });
  try {
    const hash = await hashPassword('Avatar!9Aa');
    for (let i=0;i<2;i++) {
      const result = await pool.request().input('email', db.sql.VarChar(254), `avatar-${randomUUID()}@example.test`)
        .input('hash', db.sql.VarChar(255), hash).query(`
          INSERT dbo.users(email,password_hash,role,display_name,status)
          OUTPUT INSERTED.user_id VALUES(@email,@hash,'customer',N'Avatar Test','active');
        `);
      users.push(result.recordset[0].user_id);
    }
    const [a,b] = users;
    assert.equal((await service.readAvatar({ user: { id: a } })).url, null);
    await assert.rejects(start(a,{mime_type:'text/html',size_bytes:100}),{code:'UPLOAD_TYPE_UNSUPPORTED'});
    await assert.rejects(start(a,{mime_type:'image/png',size_bytes:10000001}),{code:'UPLOAD_SIZE_INVALID'});
    await assert.rejects(start(a,{mime_type:'image/png',size_bytes:100,user_id:b}),{code:'UPLOAD_INPUT_INVALID'});
    const upload = await start(a);
    assert.equal(upload.purpose,'avatar');
    await assert.rejects(complete(b,upload.file_id),{code:'FILE_NOT_FOUND'});
    const finished = await complete(a,upload.file_id);
    assert.equal(finished.avatarChanged,true);
    assert.equal((await service.readAvatar({user:{id:a}})).file_id,upload.file_id);
    assert.equal((await service.readAvatar({user:{id:b}})).url,null);
    assert.ok(reads.every(key=>key.startsWith('avatar/')));
    // Ảnh thiết kế không thể được nhận làm avatar qua endpoint hoàn tất.
    const source = await require('../src/services/uploads/receive.service').receiveUpload({user:{id:a},body:{purpose:'source',mime_type:'image/png',size_bytes:png.length}});
    await assert.rejects(complete(a,source.file_id),{code:'FILE_NOT_FOUND'});
    const invalid = await start(a);
    bytes=Buffer.from('<script>bad</script>');
    await assert.rejects(complete(a,invalid.file_id),{code:'UPLOAD_TYPE_UNSUPPORTED'});
    assert.equal(deleted.length,1);
    assert.equal((await service.readAvatar({user:{id:a}})).file_id,upload.file_id);
    const row=(await pool.request().input('id',db.sql.Int,invalid.file_id).query('SELECT status FROM dbo.files WHERE file_id=@id')).recordset[0];
    assert.equal(row.status,'failed');
  } finally {
    for (const id of users) await pool.request().input('id',db.sql.Int,id).query(`
      UPDATE dbo.users SET avatar_file_id=NULL WHERE user_id=@id;
      DELETE dbo.files WHERE user_id=@id;
      DELETE dbo.users WHERE user_id=@id;
    `);
    await db.closePool();
  }
});
