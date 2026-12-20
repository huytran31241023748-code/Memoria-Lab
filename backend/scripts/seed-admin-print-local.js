// Chỉ tạo dữ liệu kiểm thử đã định rõ; giữ nguyên schema, giao dịch thật và kho tệp đang vận hành.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const zlib = require('node:zlib');
const { randomUUID, randomBytes, createHash } = require('node:crypto');
const { getPool, closePool, sql } = require('../src/config/database');
const { readConfig } = require('../src/config/env');
const { hashPassword } = require('../src/utils/auth/password');
const storage = require('../src/services/uploads/r2-storage.service');

const fixturePath = path.join(os.tmpdir(), 'memoria-admin-print-qa.json');
function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) { crc ^= byte; for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0); }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const name = Buffer.from(type), out = Buffer.alloc(data.length + 12);
  out.writeUInt32BE(data.length); name.copy(out, 4); data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([name, data])), data.length + 8); return out;
}
function makePng(width, height, color) {
  const rows = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const at = y * (width * 3 + 1) + 1 + x * 3;
    const inside = x > 36 && x < width - 36 && y > 36 && y < height - 36;
    const stripe = Math.floor(y / Math.max(1, Math.floor(height / 6))) % 2 === 0;
    for (let c = 0; c < 3; c++) rows[at + c] = inside && stripe ? color[c] : 248;
  }
  const header = Buffer.alloc(13); header.writeUInt32BE(width); header.writeUInt32BE(height, 4); header[8] = 8; header[9] = 2;
  const dpi = Buffer.alloc(9); dpi.writeUInt32BE(11811); dpi.writeUInt32BE(11811, 4); dpi[8] = 1;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk('IHDR', header), chunk('pHYs', dpi),
    chunk('tEXt', Buffer.from('Comment\0QA local fixture - not a customer design')), chunk('IDAT', zlib.deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}
async function verifyLocal() {
  const config = readConfig();
  if (config.port !== 3114 || config.database.server !== '127.0.0.1' || !config.storage.configured ||
      process.env.ADMIN_PRINT_TEST_BUCKET_CONFIRMED !== 'true') throw Error('LOCAL_TEST_BUCKET_CONFIRMATION_REQUIRED');
  const pool = await getPool();
  const identity = (await pool.request().query("SELECT DB_NAME() db,@@SERVERNAME server_name,CONVERT(INT,SERVERPROPERTY('EngineEdition')) edition")).recordset[0];
  if (identity.db !== 'MemoriaLab_CuongGD3_AdminAssets' || identity.server_name !== 'PhuCuong\\SQLEXPRESS02' || identity.edition !== 4) throw Error('LOCAL_DATABASE_REQUIRED');
  return pool;
}
// Chỉ tạo dữ liệu thử sau khi xác nhận đúng môi trường. Các mẫu được gắn tiền tố định danh để dễ đối chiếu lượt chạy.
async function main() {
  if (!process.argv.includes('--create') || fs.existsSync(fixturePath)) throw Error('EXPLICIT_CREATE_OR_EXISTING_FIXTURE_REVIEW_REQUIRED');
  const pool = await verifyLocal();
  const run = randomUUID().slice(0, 8), prefix = `QA-PRINT-${run}`;
  const passwords = { admin: `Aa1!${randomBytes(6).toString('hex')}`, customer: `Bb2!${randomBytes(6).toString('hex')}` };
  for (const password of Object.values(passwords)) require('../src/validators/auth/input-rules').newPassword(password);
  const hashes = { admin: await hashPassword(passwords.admin), customer: await hashPassword(passwords.customer) };
  const assets = {}, uploaded = [], jobs = [];
  let committed = false, started = false;
  const tx = new sql.Transaction(pool);
  try {
    for (const [name, width, height, color] of [
      ['bought', 591, 1772, [230,150,175]], ['latest', 591, 1772, [100,165,215]],
      ['comboStrip', 591, 1772, [190,145,215]], ['comboFrame', 1181, 1772, [115,190,155]],
      ['qrNotComposited', 591, 1772, [225,185,100]],
    ]) {
      const buffer = makePng(width, height, color); assets[name] = { width, height, bytes: buffer.length,
        sha256: createHash('sha256').update(buffer).digest('hex') };
      for (const kind of ['preview', 'print']) {
        const key = `qa/admin-print/${run}/${name}-${kind}.png`; uploaded.push(key);
        await storage.putObject({ storageKey: key, contentType: 'image/png', buffer });
        const check = await storage.readObject({ storageKey: key, maxBytes: 20_971_520 });
        if (!check.equals(buffer)) throw Error('QA_R2_CONTENT_MISMATCH');
        assets[name][`${kind}Key`] = key;
      }
    }
    await tx.begin(); started = true;
    async function query(text, inputs = {}) {
      const request = new sql.Request(tx); for (const [key, value] of Object.entries(inputs)) request.input(key, value);
      return (await request.query(text)).recordset;
    }
    const accounts = {};
    for (const role of ['admin', 'customer']) {
      const email = `qa-print-${role}-${run}@example.test`;
      const [saved] = await query(`INSERT dbo.users(email,password_hash,role,display_name,status)
        OUTPUT INSERTED.user_id VALUES(@email,@hash,@role,N'QA Print Local','active');`, { email, hash: hashes[role], role });
      accounts[role] = { id: saved.user_id, email, password: passwords[role] };
    }
    const userId = accounts.customer.id;
    for (const asset of Object.values(assets)) for (const kind of ['preview', 'print']) {
      const [file] = await query(`INSERT dbo.files(user_id,purpose,storage_key,mime_type,size_bytes,width,height,status)
        OUTPUT INSERTED.file_id VALUES(@user,@purpose,@key,'image/png',@bytes,@width,@height,'ready');`,
      { user: userId, purpose: kind, key: asset[`${kind}Key`], bytes: asset.bytes, width: asset.width, height: asset.height });
      asset[`${kind}FileId`] = file.file_id;
    }
    // Tra mẫu thiết kế hiện có trước khi tạo fixture. Mỗi phiên bản tạo đúng tham chiếu mà màn sản xuất dùng để phân biệt tình trạng tệp.
    async function design(product, templateCode, assetName, group = null) {
      const [template] = await query(`SELECT TOP(1) template_id,physical_size,config_json FROM dbo.templates
        WHERE template_code=@code AND license_status='confirmed' ORDER BY template_version DESC;`, { code: templateCode });
      if (!template) throw Error('QA_TEMPLATE_DEPENDENCY_MISSING');
      const [design] = await query('INSERT dbo.designs(user_id,product_id,combo_group_id) OUTPUT INSERTED.design_id VALUES(@user,@product,@group);', { user: userId, product, group });
      async function version(number, name) {
        const asset = assets[name];
        const [version] = await query(`INSERT dbo.design_versions(design_id,version_no,template_id,physical_size,canvas_config_json,preview_file_id,print_file_id)
          OUTPUT INSERTED.version_id VALUES(@design,@number,@template,@size,@config,@preview,@print);`,
        { design: design.design_id, number, template: template.template_id, size: template.physical_size,
          config: template.config_json, preview: asset?.previewFileId ?? null, print: asset?.printFileId ?? null });
        return { designId: design.design_id, versionId: version.version_id, versionNo: number, assetName: name };
      }
      return { bought: await version(1, assetName), version };
    }
    const single = await design(1, 'TPL-PS-01', 'bought'); const latest = await single.version(2, 'latest');
    const [group] = await query('INSERT dbo.combo_groups(user_id) OUTPUT INSERTED.combo_group_id VALUES(@user);', { user: userId });
    const strip = await design(8, 'TPL-PS-01', 'comboStrip', group.combo_group_id);
    const frame = await design(8, 'TPL-FR-01', 'comboFrame', group.combo_group_id);
    const qr = await design(7, 'TPL-QR-01', 'qrNotComposited');
    const noFile = await design(5, 'TPL-CD-01', null);
    const [memory] = await query(`INSERT dbo.memories(owner_user_id,design_id,public_code,share_status)
      OUTPUT INSERTED.memory_id VALUES(@user,@design,@code,'draft');`,
    { user: userId, design: qr.bought.designId, code: `qa-print-${run}-${randomBytes(18).toString('hex')}` });
    for (const [tag, product, snapshot, payment, status] of [
      ['READY', 1, single.bought, 'paid', 'approved'], ['SP8', 8, null, 'paid', 'in_production'],
      ['UNPAID', 1, single.bought, 'unpaid', 'awaiting_payment'], ['CANCELLED', 1, single.bought, 'paid', 'cancelled'],
      ['SP7', 7, qr.bought, 'paid', 'approved'], ['NOFILE', 5, noFile.bought, 'paid', 'approved'],
      ['COMPLETED', 1, single.bought, 'paid', 'completed'],
    ]) {
      const code = `${prefix}-${tag}`;
      const [order] = await query(`INSERT dbo.orders(order_code,user_id,order_status,payment_method,payment_status,
        recipient_name,recipient_phone,province_code,province,ward,address_detail,subtotal,shipping_zone,rate_version,shipping_fee,grand_total)
        OUTPUT INSERTED.order_id VALUES(@code,@user,@status,'VNPAY',@payment,N'QA Local','0900000000','79',N'QA',N'QA',N'QA',100,'Z1','qa-local',0,100);`,
      { code, user: userId, status, payment });
      const [item] = await query(`INSERT dbo.order_items(order_id,product_id,product_name_snapshot,spec_snapshot,options_snapshot,
        unit_price,quantity,line_total,design_id,version_id,combo_group_id,memory_id)
        OUTPUT INSERTED.order_item_id VALUES(@order,@product,@name,N'{}',N'[]',100,1,100,@design,@version,@group,@memory);`,
      { order: order.order_id, product, name: `QA local ${tag} — PNG mẫu; không phải đơn khách`,
        design: snapshot?.designId ?? null, version: snapshot?.versionId ?? null,
        group: product === 8 ? group.combo_group_id : null, memory: product === 7 ? memory.memory_id : null });
      const job = { tag, orderId: order.order_id, orderCode: code, itemId: item.order_item_id,
        payment, status, snapshot, components: [] };
      if (product === 8) for (const [number, component] of [[1, strip.bought], [2, frame.bought]]) {
        await query('INSERT dbo.order_item_components(order_item_id,component_no,design_id,version_id) VALUES(@item,@component,@design,@version);',
          { item: item.order_item_id, component: number, design: component.designId, version: component.versionId });
        job.components.push({ componentNo: number, ...component });
      }
      await query(`INSERT dbo.order_status_history(order_id,to_status,actor_type,reason)
        VALUES(@order,@status,'system',N'QA local: trạng thái thanh toán giả lập; không thu tiền thật.');`, { order: order.order_id, status });
      jobs.push(job);
    }
    const report = { prefix, jobs, latest, assets, uploadedKeys: uploaded, accounts };
    fs.writeFileSync(fixturePath, JSON.stringify(report, null, 2), { flag: 'wx', mode: 0o600 });
    await tx.commit(); committed = true;
    console.log(JSON.stringify({ fixturePath, prefix, orders: jobs.map(({ tag, orderId, orderCode, itemId }) => ({ tag, orderId, orderCode, itemId })), objects: uploaded.length,
      syntheticPaidState: true, realPayments: false }));
  } catch (error) {
    if (started && !committed) await tx.rollback().catch(() => {});
    if (!committed) {
      for (const key of uploaded) await storage.deleteObject({ storageKey: key }).catch(() => {});
      if (fs.existsSync(fixturePath)) fs.unlinkSync(fixturePath);
    }
    throw error;
  }
}
if (require.main === module) main().catch(error => {
  console.error(JSON.stringify({ check: 'ADMIN_PRINT_FIXTURE_FAILED', code: error.code || 'LOCAL_SETUP_ERROR', type: error.name || 'Error', sqlNumber: error.number || null }));
  process.exitCode = 1;
}).finally(closePool);
module.exports = { makePng, verifyLocal, fixturePath };
