// Đường dẫn nguồn chưa đủ để xác nhận giấy phép. Nếu thiếu minh chứng, giữ tài nguyên ở trạng thái chờ.
function templateSeedLicense(template) {
  const licenseSource = typeof template.license_source === 'string' && template.license_source.trim()
    ? template.license_source.trim() : null;
  return { source: licenseSource, status: template.license_status === 'confirmed' && licenseSource ? 'confirmed' : 'pending' };
}
module.exports = { templateSeedLicense };
