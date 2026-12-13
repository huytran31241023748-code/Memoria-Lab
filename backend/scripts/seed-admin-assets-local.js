// Chỉ dùng trên DB thử riêng. Manifest là đầu vào seed, SQL là nguồn sau khi seed.
const fs = require('node:fs');
const path = require('node:path');
const { getPool, closePool, sql } = require('../src/config/database');

const { templateSeedLicense } = require('../src/services/assets/template-seed-license');

const expectedDatabase = 'MemoriaLab_CuongGD3_AdminAssets';
const root = path.resolve(__dirname, '../..');
const manifest = require('../../assets/studio/manifest.json');

function request(transaction) { return new sql.Request(transaction); }

async function main() {
  const pool = await getPool();
  const identity = (await pool.request().query('SELECT DB_NAME() AS database_name, CONVERT(INT, SERVERPROPERTY(\'EngineEdition\')) AS engine_edition')).recordset[0];
  if (identity.database_name !== expectedDatabase || [5, 8].includes(identity.engine_edition)) {
    throw new Error('ADMIN_ASSETS_LOCAL_DATABASE_REQUIRED');
  }
  const transaction = new sql.Transaction(pool);
  await transaction.begin();
  const counts = { templates: 0, assets: 0, mappings: 0 };
  try {
    for (const item of manifest.templates) {
      const config = fs.readFileSync(path.join(root, item.config_path), 'utf8');
      JSON.parse(config);
      const result = await request(transaction)
        .input('code', sql.VarChar(64), item.template_code)
        .input('version', sql.Int, item.template_version)
        .input('name', sql.NVarChar(200), item.name || item.template_code)
        .input('size', sql.VarChar(20), item.physical_size)
        .input('config', sql.NVarChar(sql.MAX), config)
        .input('preview', sql.NVarChar(512), item.preview_path)
        .input('configPath', sql.NVarChar(512), item.config_path)
        .input('source', sql.NVarChar(1000), item.source)
        .input('license', sql.NVarChar(1000), templateSeedLicense(item).source)
        .input('licenseStatus', sql.VarChar(16), templateSeedLicense(item).status)
        .query(`
          IF NOT EXISTS (SELECT 1 FROM dbo.templates WITH (UPDLOCK,HOLDLOCK) WHERE template_code=@code AND template_version=@version)
          BEGIN
            INSERT dbo.templates (template_code,template_version,name,physical_size,config_json,preview_path,config_path,source_url,license_source,license_status,is_active)
            VALUES (@code,@version,@name,@size,@config,@preview,@configPath,@source,@license,@licenseStatus,1);
            SELECT CAST(1 AS INT) AS inserted;
          END
          ELSE
          BEGIN
            UPDATE dbo.templates SET preview_path=@preview,config_path=@configPath,source_url=@source,license_source=@license,license_status=@licenseStatus
            WHERE template_code=@code AND template_version=@version AND source_url IS NULL AND license_status='pending';
            SELECT CAST(0 AS INT) AS inserted;
          END;
          SELECT template_id FROM dbo.templates WHERE template_code=@code AND template_version=@version;
        `);
      counts.templates += result.recordsets[0][0].inserted;
      const templateId = result.recordsets[1][0].template_id;
      for (const product of item.products) {
        const mapped = await request(transaction)
          .input('id', sql.Int, templateId)
          .input('product', sql.Int, product.product_id)
          .input('component', sql.TinyInt, product.component_no)
          .query(`
            IF NOT EXISTS (SELECT 1 FROM dbo.product_components WHERE product_id=@product AND component_no=@component)
              THROW 51810, N'Thiếu sản phẩm/thành phần phụ thuộc.', 1;
            IF NOT EXISTS (SELECT 1 FROM dbo.template_products WITH (UPDLOCK,HOLDLOCK) WHERE template_id=@id AND product_id=@product AND component_no=@component)
            BEGIN INSERT dbo.template_products VALUES (@id,@product,@component); SELECT CAST(1 AS INT) AS inserted; END
            ELSE SELECT CAST(0 AS INT) AS inserted;
          `);
        counts.mappings += mapped.recordset[0].inserted;
      }
    }
    for (const item of manifest.assets) {
      if (!fs.existsSync(path.join(root, item.path))) throw new Error('MANIFEST_FILE_MISSING');
      const result = await request(transaction)
        .input('code', sql.VarChar(64), item.code)
        .input('type', sql.VarChar(20), item.type)
        .input('name', sql.NVarChar(200), item.name)
        .input('publicPath', sql.NVarChar(512), item.path)
        .input('source', sql.NVarChar(1000), item.source)
        .input('license', sql.NVarChar(1000), item.license_source)
        .input('status', sql.VarChar(16), item.license_status)
        .query(`
          IF NOT EXISTS (SELECT 1 FROM dbo.assets WITH (UPDLOCK,HOLDLOCK) WHERE code=@code)
          BEGIN
            INSERT dbo.assets (code,type,name,file_id,public_path,source_url,license_source,license_status,is_active)
            VALUES (@code,@type,@name,NULL,@publicPath,@source,@license,@status,1);
            SELECT CAST(1 AS INT) AS inserted;
          END ELSE SELECT CAST(0 AS INT) AS inserted;
        `);
      counts.assets += result.recordset[0].inserted;
    }
    await transaction.commit();
    console.log(JSON.stringify({ database: expectedDatabase, inserted: counts }));
  } catch (error) {
    await transaction.rollback().catch(() => {});
    throw error;
  }
}

main().catch(error => {
  console.error('ADMIN_ASSETS_SEED_FAILED:', error.code || error.message);
  process.exitCode = 1;
}).finally(closePool);
